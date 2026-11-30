const pool = require('../config/db');
const bcrypt = require('bcrypt');
// ⬇️ decrypt guard phone bago ipakita (safe passthrough kung plaintext)
const { decrypt } = require('../config/crypto');

// I-parse ang shift_schedule string ("6:00 AM - 6:00 PM") → { start:'06:00:00', end:'18:00:00' }
function parseShiftSchedule(s) {
  if (!s) return { start: null, end: null };
  const parts = String(s).split(/[-–—]/);
  const to24 = (t) => {
    const m = String(t).trim().match(/(\d{1,2}):?(\d{2})?\s*(AM|PM)?/i);
    if (!m) return null;
    let h = parseInt(m[1], 10);
    const min = m[2] ? parseInt(m[2], 10) : 0;
    const ap = (m[3] || '').toUpperCase();
    if (ap === 'PM' && h !== 12) h += 12;
    if (ap === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}:00`;
  };
  return { start: parts[0] ? to24(parts[0]) : null, end: parts[1] ? to24(parts[1]) : null };
}

// GET /api/guards  (Admin) - list all guards
async function getGuards(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT g.*, gt.gate_name, u.username, u.user_id
       FROM Guards g
       JOIN Users u ON u.user_id = g.user_id
       LEFT JOIN Gates gt ON gt.gate_id = g.gate_id
       ORDER BY g.guard_id`
    );
    res.json(rows.map((r) => ({ ...r, phone_number: decrypt(r.phone_number) })));
  } catch (err) {
    res.status(500).json({ message: 'Error fetching guards.', error: err.message });
  }
}

// POST /api/guards  (Admin) - create a guard account
async function createGuard(req, res) {
  const conn = await pool.getConnection();
  try {
    const { username, password, fullName, gateId, employeeId, phone, email, shiftStart, shiftEnd, dateHired } = req.body;

    if (!username || !password || !fullName) {
      return res.status(400).json({ message: 'Username, password, and full name are required.' });
    }

    const [existing] = await conn.query('SELECT user_id FROM Users WHERE username = ?', [username]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Username already taken.' });
    }

    await conn.beginTransaction();

    const hash = await bcrypt.hash(password, 10);
    const [u] = await conn.query(
      `INSERT INTO Users (role_id, username, password_hash) VALUES (2, ?, ?)`,
      [username, hash]
    );
    await conn.query(
      `INSERT INTO Guards (user_id, gate_id, full_name, employee_id, phone_number, email, shift_start, shift_end, date_hired)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [u.insertId, gateId || null, fullName, employeeId || null, phone || null, email || null,
       shiftStart || null, shiftEnd || null, dateHired || null]
    );

    await conn.commit();
    res.status(201).json({ message: 'Guard account created.' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: 'Error creating guard.', error: err.message });
  } finally {
    conn.release();
  }
}

// PUT /api/guards/:id  (Admin) - update a guard
async function updateGuard(req, res) {
  try {
    const { id } = req.params;
    const { fullName, gateId, employeeId, phone, email, shiftStart, shiftEnd, dateHired } = req.body;

    const [result] = await pool.query(
      `UPDATE Guards SET full_name = ?, gate_id = ?, employee_id = ?, phone_number = ?,
              email = ?, shift_start = ?, shift_end = ?, date_hired = ?
       WHERE guard_id = ?`,
      [fullName, gateId || null, employeeId || null, phone || null, email || null,
       shiftStart || null, shiftEnd || null, dateHired || null, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Guard not found.' });
    }
    res.json({ message: 'Guard updated.' });
  } catch (err) {
    res.status(500).json({ message: 'Error updating guard.', error: err.message });
  }
}

// GET /api/guards/me  (Guard) - own profile + shift
async function getMyProfile(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT g.*, gt.gate_name, u.username
       FROM Guards g
       JOIN Users u ON u.user_id = g.user_id
       LEFT JOIN Gates gt ON gt.gate_id = g.gate_id
       WHERE g.guard_id = ?`,
      [req.user.guardId]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Profile not found.' });
    res.json({ ...rows[0], phone_number: decrypt(rows[0].phone_number) });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching profile.', error: err.message });
  }
}

// GET /api/guards/on-duty  (Resident/Guard) - list active guards for "Contact Guard"
async function getOnDutyGuards(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT g.guard_id, g.full_name, g.phone_number, gt.gate_name
       FROM Guards g
       LEFT JOIN Gates gt ON gt.gate_id = g.gate_id
       WHERE g.guard_id IN (SELECT guard_id FROM GuardShifts WHERE time_out IS NULL)
       ORDER BY g.guard_id`
    );
    res.json(rows.map((r) => ({ ...r, phone_number: decrypt(r.phone_number) })));
  } catch (err) {
    res.status(500).json({ message: 'Error fetching guards.', error: err.message });
  }
}

// ─── shared helper: On/Off Duty base sa custom shift window (PH time, overnight-aware) ───
// Azure VM ay naka-UTC; ide-adjust sa PH (UTC+8). Ginagamit ng getGuardDirectory.
function dutyFromShift(g) {
  const nowPH = new Date(Date.now() + 8 * 60 * 60 * 1000);
  const cur = nowPH.getUTCHours() * 60 + nowPH.getUTCMinutes();
  const toMin = (v) => {
    const m = String(v || '').match(/(\d{1,2}):(\d{2})/);
    return m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : null;
  };
  let s = toMin(g.shift_start);
  let e = toMin(g.shift_end);
  // Fallback kung shift_schedule/schedule string lang ang meron
  if ((s == null || e == null) && (g.shift_schedule || g.schedule)) {
    const p = parseShiftSchedule(g.shift_schedule || g.schedule);
    if (s == null) s = toMin(p.start);
    if (e == null) e = toMin(p.end);
  }
  if (s == null || e == null || s === e) return 'OFF DUTY';
  const on = s < e ? (cur >= s && cur < e) : (cur >= s || cur < e);
  return on ? 'ON DUTY' : 'OFF DUTY';
}

// Mga guard na may BUKAS na shift (time_out IS NULL) = On Duty; wala = Off Duty.
async function openGuardIds() {
  const [rows] = await pool.query(`SELECT DISTINCT guard_id FROM GuardShifts WHERE time_out IS NULL`);
  return new Set(rows.map((r) => r.guard_id));
}

// GET /api/guards/directory  (Resident/Guard) - LAHAT ng guards + status para sa Contact Guard screen.
// Nagbabalik ng hugis na direktang nababasa ng ContactGuard.jsx (name/phone/email/gate/status).
// Status = AUTOMATIC base sa custom shift na itinakda ni admin (hindi na Guards.status),
// kaya kapag binago ni admin ang shift, agad sumusunod ang On/Off Duty dito.
async function getGuardDirectory(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT g.*, gt.gate_name
       FROM Guards g
       LEFT JOIN Gates gt ON gt.gate_id = g.gate_id
       ORDER BY g.guard_id`
    );
    const shiftLabel = (r) =>
      (r.shift_start && r.shift_end)
        ? `${String(r.shift_start).slice(0, 5)} - ${String(r.shift_end).slice(0, 5)}`
        : (r.shift_schedule || r.schedule || '-');
    const open = await openGuardIds();
    const guards = rows.map((r) => ({
      guardId: r.guard_id,
      name: r.full_name || 'Guard',
      phone: decrypt(r.phone_number) || '',
      email: r.email || '',
      gate: r.gate_name || (r.gate_id != null ? `Gate ${r.gate_id}` : '-'),
      shift: shiftLabel(r),
      status: open.has(r.guard_id) ? 'ON DUTY' : 'OFF DUTY',
    }));
    res.json(guards);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching guard directory.', error: err.message });
  }
}

// GET /api/guards/my-shift  (Guard) - kasalukuyang bukas na shift + naka-schedule na oras
async function getMyShift(req, res) {
  try {
    const guardId = req.user.guardId;
    const [[g]] = await pool.query('SELECT * FROM Guards WHERE guard_id = ?', [guardId]);
    let shiftStart = g && g.shift_start ? g.shift_start : null;
    let shiftEnd = g && g.shift_end ? g.shift_end : null;
    const schedStr = g && (g.shift_schedule || g.schedule);
    if ((!shiftStart || !shiftEnd) && schedStr) {
      const p = parseShiftSchedule(schedStr);
      shiftStart = shiftStart || p.start;
      shiftEnd = shiftEnd || p.end;
    }
    const [open] = await pool.query(
      `SELECT shift_id, time_in FROM GuardShifts WHERE guard_id = ? AND time_out IS NULL ORDER BY shift_id DESC LIMIT 1`,
      [guardId]
    );
    res.json({
      shiftStart, shiftEnd,
      timeIn: open.length ? open[0].time_in : null,
      shiftId: open.length ? open[0].shift_id : null,
    });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching shift.', error: err.message });
  }
}

// POST /api/guards/end-shift  (Guard) - itala ang time-out ng kasalukuyang bukas na shift
async function endShift(req, res) {
  try {
    const guardId = req.user.guardId;
    const [r] = await pool.query(
      `UPDATE GuardShifts SET time_out = NOW()
       WHERE guard_id = ? AND time_out IS NULL
       ORDER BY shift_id DESC LIMIT 1`,
      [guardId]
    );
    // I-set na Off Duty ang guard pag-end shift — mag-reflect agad sa admin.
    try { await pool.query(`UPDATE Guards SET status = 'Off Duty' WHERE guard_id = ?`, [guardId]); } catch (e) { /* ignore */ }
    res.json({ message: 'Shift ended.', ended: r.affectedRows > 0 });
  } catch (err) {
    res.status(500).json({ message: 'Error ending shift.', error: err.message });
  }
}

// GET /api/guards/shifts  (Admin) - TIME-IN at TIME-OUT records ng bawat guard.
// Kasama ang bukas pa (walang time_out) para makita kung naka-time-in ngayon.
async function getGuardShifts(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT gs.shift_id, gs.guard_id, gs.time_in, gs.time_out AS ended_at,
              g.full_name
       FROM GuardShifts gs
       JOIN Guards g ON g.guard_id = gs.guard_id
       ORDER BY gs.shift_id DESC
       LIMIT 500`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching guard shifts.', error: err.message });
  }
}

module.exports = { getGuards, createGuard, updateGuard, getMyProfile, getOnDutyGuards, getGuardDirectory, getMyShift, endShift, getGuardShifts };