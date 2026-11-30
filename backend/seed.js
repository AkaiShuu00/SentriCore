// seed.js — SentriCore demo data seeder (RESIDENTS + VISITS + DELIVERIES + GUARD SHIFT LOGS + COMPLAINTS + REPORTS)
// Patakbuhin: node seed.js   (nasa backend folder, katabi ng config/db.js)
//
// ⚠️ HINDI ginagawa ang ADMIN. Guards: hinahanap sa table by full name, at shift lang ang itatakda.
//
//   Residents : 500 (RES001–RES500 mula sa listahan)  → login: resident1..resident500 / resident123
//   Visitors  : Nov 17–24, 2026, per-day counts (batch 2–3 tao, single, delivery)
//   Guards    : EDWIN KARL LADIA  10:00 PM – 6:00 AM
//               PATER FORBES      2:00 PM – 10:00 PM
//               ROBERTO PALMA     6:00 AM – 2:00 PM
//               Bawat entry/exit ay nasa loob ng shift ng guard na naka-duty sa oras na iyon.
//               Bawat shift ay may GuardShifts record (time in / time out).
//
// Iba pang seed (complaints, guard reports, expected, active) ay nasa Nov 3–26 range.

const pool = require('./config/db');
const bcrypt = require('bcrypt');

// Phone ay naka-encrypt sa DB (standing rule). Email ay plain text.
// Kung iba ang export name sa config/crypto.js, palitan ang "encrypt" dito.
const cryptoMod = require('./config/crypto');
const encPhone = (v) => (typeof cryptoMod.encrypt === 'function' ? cryptoMod.encrypt(v) : v);

// ---- DATE HELPERS ----
const YEAR = 2026, MONTH = 11;
const DAY_MIN = 3, DAY_MAX = 26;
const ACTIVE_DAY = 26; // "ngayon" sa demo para sa Active at Expected
const pad = (n) => String(n).padStart(3, '0');
const pad2 = (n) => String(n).padStart(2, '0');
const clampDay = (d) => Math.max(DAY_MIN, Math.min(DAY_MAX, d));
const dayFrom = (seed) => DAY_MIN + (((seed % 24) + 24) % 24);
// UTC arithmetic lang — format lang ang ginagawa, walang timezone shift
function makeDate(day, h = 0, m = 0) { return new Date(Date.UTC(YEAR, MONTH - 1, day, h, m, 0)); }
function fmt(d) {
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:00`;
}
const addMin = (d, m) => new Date(d.getTime() + m * 60000);
const dateOnly = (d) => fmt(d).slice(0, 10);
function dt(d, hh = 9, mm = 0) { return fmt(makeDate(clampDay(d), hh, mm)); }
const dateISO = (d) => `${YEAR}-${pad2(MONTH)}-${pad2(clampDay(d))}`;

// ---- DETERMINISTIC RANDOM (para pareho ang resulta tuwing seed) ----
let _seed = 20261117;
const rnd = () => { _seed = (_seed * 1664525 + 1013904223) % 4294967296; return _seed / 4294967296; };
const randInt = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (arr) => arr[randInt(0, arr.length - 1)];

// ---- RESIDENTS (500) — galing sa listahan ng client ----
// Format: ID \t Name \t Email \t Phone \t Address
const RESIDENT_TSV = `RES001\tBeatrice Marie Diaz\tbeatricemdiaz@gmail.com\t9063327866\tBlock 19 Ruth Street
RES002\tChristine Joy Francisco\tfranciscocj@gmail.com\t9056078369\tBlock 10 Hosea Street
RES003\tJohn Grace Diaz\tjohngdiaz@gmail.com\t9050331823\tBlock 22 1 Kings Street
RES004\tDaniel Claire Diaz\tdanielclairediaz76@gmail.com\t9362109643\tBlock 4 1 Chronicles Street
RES005\tEthan Nicole Cruz\tcruzethan@gmail.com\t9560427816\tBlock 24 Lamentations Street
RES006\tJanelle Garcia Torres\ttorresjanelle892@gmail.com\t9150977461\tBlock 11 Deuteronomy Street
RES007\tIsaiah Bautista Estrada\tibestrada@gmail.com\t9458158207\tBlock 1 Nahum Street
RES008\tEthan Santos Gonzales\tegonzalessantos@gmail.com\t9560896846\tBlock 10 Amos Street
RES009\tCarlo Domingo Delos Reyes\tcarloreyes@gmail.com\t9759640434\tBlock 6 Malachi Street
RES010\tChristine Garcia Lopez\tchristinegarcialopez@gmail.com\t9613405245\tBlock 7 2 Chronicles Street
RES011\tDaniel Ramos Pascual\tdanielramospascual21@gmail.com\t9173161373\tBlock 19 Obadiah Street
RES012\tMark Bautista Diaz\tmarkdiaz747@gmail.com\t9151624109\tBlock 24 Ecclesiastes Street
RES013\tSamuel Mae Aquino\tsamuelmaquino@gmail.com\t9270514577\tBlock 6 Psalms Street
RES014\tAngela Navarro Valdez\tangelavaldez446@gmail.com\t9275687455\tBlock 16 Daniel Street
RES015\tMiriam Ramos Lim\tlimmiriam357@gmail.com\t9054598301\tBlock 13 Zechariah Street
RES016\tJeremiah Faith Santiago\tjeremiahsantiago@gmail.com\t9061234045\tBlock 23 Zephaniah Street
RES017\tPaolo Bautista Padilla\tpadillapaolo2931@gmail.com\t9452597546\tBlock 8 Hosea Street
RES018\tJanelle Louise Bautista\tbautistajanellelouise@gmail.com\t9560625162\tBlock 5 Genesis Street
RES019\tMark Navarro Mendoza\tmarknavarromendoza15@gmail.com\t9366921479\tBlock 6 Amos Street
RES020\tCaleb Marie Rivera\triveracaleb4710@gmail.com\t9069494858\tBlock 25 Malachi Street
RES021\tNoah Reyes Santos\tsantosnoahreyes@gmail.com\t9350292806\tBlock 19 Psalms Street
RES022\tAndrei Mercado Santiago\tamsantiago29@gmail.com\t9953908102\tBlock 16 Daniel Street
RES023\tLuis Torres Lim\tluistorreslim@gmail.com\t9200231105\tBlock 10 Judges Street
RES024\tTrisha Gonzales Flores\ttrishagonzalesflores24@gmail.com\t9151585058\tBlock 19 Nehemiah Street
RES025\tMaria Cruz Villanueva\tvillanuevamariacruz@gmail.com\t9567643602\tBlock 24 Psalms Street
RES026\tNathan Rivera Torres\ttorresnathan@gmail.com\t9619637677\tBlock 18 Jonah Street
RES027\tAndrea Domingo Macapagal\tadmacapagal52@gmail.com\t9162933453\tBlock 1 Ruth Street
RES028\tMikaela Rivera Gonzales\tgonzalesmikaelarivera@gmail.com\t9057846798\tBlock 7 1 Kings Street
RES029\tJeremiah Rose Tolentino\tjeremiahrosetolentino40@gmail.com\t9056829298\tBlock 6 1 Chronicles Street
RES030\tBeatrice Marie Chua\tbeatricemchua@gmail.com\t9350595614\tBlock 2 Esther Street
RES031\tMaureen Bautista Salazar\tmbsalazar72@gmail.com\t9956257234\tBlock 16 Ecclesiastes Street
RES032\tMatthew Flores Mendoza\tmatthewfloresmendoza24@gmail.com\t9068534227\tBlock 3 1 Samuel Street
RES033\tMiguel Aquino Mendoza\tmiguelmendoza@gmail.com\t9178022811\tBlock 16 Genesis Street
RES034\tFrancis Domingo Navarro\tnavarrofd92@gmail.com\t9359350299\tBlock 24 Genesis Street
RES035\tGabriel Claire Chua\tgabrielchua433@gmail.com\t9165557957\tBlock 12 Joshua Street
RES036\tChristian Nicole Valdez\tvaldezchristian@gmail.com\t9350272608\tBlock 4 Haggai Street
RES037\tJohn Louise Reyes\tjohnlreyes@gmail.com\t9217091409\tBlock 5 Psalms Street
RES038\tGabrielle Louise Dela Cruz\tgabriellelcruz@gmail.com\t9958304819\tBlock 25 Exodus Street
RES039\tJasmine Aquino Villanueva\tjasmineavillanueva@gmail.com\t9612576666\tBlock 16 2 Kings Street
RES040\tBeatrice Mendoza Santos\tbmsantos@gmail.com\t9209381437\tBlock 18 Isaiah Street
RES041\tErika Claire Ferrer\tferrererika@gmail.com\t9662143760\tBlock 14 Esther Street
RES042\tNicole Aquino Abad\tabadnicole@gmail.com\t9615126012\tBlock 13 Job Street
RES043\tAlyssa Claire Castillo\talyssaclairecastillo@gmail.com\t9163981433\tBlock 5 Jeremiah Street
RES044\tAngela Mercado Santos\tangelamercadosantos@gmail.com\t9455008048\tBlock 24 1 Samuel Street
RES045\tEnzo Grace Villanueva\tvillanuevaenzo970@gmail.com\t9959306493\tBlock 3 Micah Street
RES046\tJoshua Ramos Navarro\tjrnavarro29@gmail.com\t9170100113\tBlock 4 Zechariah Street
RES047\tLorenzo Anne Lopez\tlorenzolopez280@gmail.com\t9666648456\tBlock 7 Exodus Street
RES048\tGabrielle Santos David\tgabriellesdavid@gmail.com\t9368012843\tBlock 18 Ezra Street
RES049\tGabriel Navarro Soriano\tsorianogabriel5043@gmail.com\t9368275570\tBlock 3 Malachi Street
RES050\tFaith Castillo Soriano\tfaithsoriano@gmail.com\t9569593680\tBlock 5 Genesis Street
RES051\tJoy Santos Gonzales\tjsgonzales46@gmail.com\t9174050003\tBlock 15 Jeremiah Street
RES052\tRica Grace Mendoza\tricagracemendoza@gmail.com\t9759661780\tBlock 18 Ezra Street
RES053\tRafael Rivera Garcia\tgarciarafaelrivera@gmail.com\t9564991928\tBlock 16 Psalms Street
RES054\tMiguel Rivera Abad\tabadmr@gmail.com\t9274206156\tBlock 6 Amos Street
RES055\tBeatrice Gonzales Cruz\tcruzbeatricegonzales@gmail.com\t9617333957\tBlock 7 Isaiah Street
RES056\tRafael Mae Mendoza\tmendozarafael12@gmail.com\t9275872785\tBlock 5 Micah Street
RES057\tNathan Soriano Fernandez\tfernandezns32@gmail.com\t9212974432\tBlock 1 Nahum Street
RES058\tAndrei Faith Chua\tchuaandrei@gmail.com\t9357112308\tBlock 24 Malachi Street
RES059\tBianca Faith Tolentino\tbiancafaithtolentino91@gmail.com\t9751948450\tBlock 8 2 Kings Street
RES060\tNoah Mae Soriano\tsorianonoah611@gmail.com\t9058160026\tBlock 22 Deuteronomy Street
RES061\tCamille Rose Cruz\tcrcruz31@gmail.com\t9666872114\tBlock 10 Numbers Street
RES062\tRafael Bautista Ocampo\trafaelbocampo@gmail.com\t9153818563\tBlock 1 Ezra Street
RES063\tRica Joy Ocampo\tocamporj84@gmail.com\t9217990012\tBlock 17 1 Samuel Street
RES064\tKristine Ramos Aquino\tkraquino@gmail.com\t9279676880\tBlock 6 Joshua Street
RES065\tMatthew Lim Diaz\tmatthewdiaz319@gmail.com\t9951115416\tBlock 2 Habakkuk Street
RES066\tPaolo Flores Santiago\tpaolosantiago@gmail.com\t9362733753\tBlock 10 Proverbs Street
RES067\tAdrian Ramos Perez\tperezadrian@gmail.com\t9157370695\tBlock 1 1 Kings Street
RES068\tJoy Dela Cruz Panganiban\tjdpanganiban@gmail.com\t9755023946\tBlock 5 Jeremiah Street
RES069\tLuis Marie Salazar\tluissalazar@gmail.com\t9274076634\tBlock 25 Isaiah Street
RES070\tErika Nicole Tolentino\terikantolentino@gmail.com\t9450344613\tBlock 10 Jeremiah Street
RES071\tJanelle Joy Abad\tjanellejoyabad@gmail.com\t9279168068\tBlock 21 2 Kings Street
RES072\tMaria Soriano Ocampo\tocampomaria12@gmail.com\t9052109182\tBlock 11 Joshua Street
RES073\tGabriel Joy Macapagal\tgjmacapagal29@gmail.com\t9959944001\tBlock 20 Numbers Street
RES074\tAdrian Cruz Castillo\tcastilloadriancruz@gmail.com\t9458614795\tBlock 21 Genesis Street
RES075\tMiguel Cruz Torres\ttorresmiguel45@gmail.com\t9662710222\tBlock 12 Exodus Street
RES076\tIsaiah Claire Reyes\ticreyes@gmail.com\t9361923563\tBlock 20 Ezra Street
RES077\tAdrian Castillo Aquino\tadrianaquino@gmail.com\t9050074775\tBlock 7 2 Samuel Street
RES078\tAlyssa Reyes Salazar\tsalazaralyssa21@gmail.com\t9270567138\tBlock 25 Genesis Street
RES079\tLeah Villanueva Estrada\testradaleah@gmail.com\t9353525762\tBlock 3 Daniel Street
RES080\tJasmine Villanueva Salazar\tsalazarjasmine538@gmail.com\t9170450324\tBlock 17 Deuteronomy Street
RES081\tMiriam Bautista Soriano\tmiriambautistasoriano64@gmail.com\t9560485383\tBlock 15 Numbers Street
RES082\tJoshua Flores David\tdavidjoshua@gmail.com\t9359644328\tBlock 6 Psalms Street
RES083\tEthan Marie Tolentino\temtolentino@gmail.com\t9365546277\tBlock 8 Malachi Street
RES084\tAlyssa Bautista Salazar\tsalazaralyssa767@gmail.com\t9209068443\tBlock 13 Esther Street
RES085\tSofia Faith Flores\tsfflores81@gmail.com\t9619968442\tBlock 5 Zechariah Street
RES086\tMiguel Mercado Francisco\tmmfrancisco@gmail.com\t9364975516\tBlock 25 Deuteronomy Street
RES087\tMatthew Bautista Salazar\tmsalazarbautista@gmail.com\t9756641719\tBlock 19 Haggai Street
RES088\tMatthew Castillo Lim\tmatthewlim@gmail.com\t9218176404\tBlock 7 Nahum Street
RES089\tDanica Claire Ramos\tdanicaclaireramos92@gmail.com\t9155607137\tBlock 6 Malachi Street
RES090\tFrancis Castillo Aguilar\tfaguilarcastillo@gmail.com\t9179673689\tBlock 13 Nehemiah Street
RES091\tAngela Castillo Flores\tangelaflores869@gmail.com\t9959399000\tBlock 18 1 Samuel Street
RES092\tLeah Faith Villanueva\tvillanuevaleahfaith@gmail.com\t9352574609\tBlock 17 Jeremiah Street
RES093\tLeah Mercado Bautista\tleahmercadobautista55@gmail.com\t9173994929\tBlock 7 2 Chronicles Street
RES094\tElijah Anne Santos\tsantoselijah404@gmail.com\t9064856952\tBlock 6 Judges Street
RES095\tGabrielle Mendoza Delos Reyes\treyesgabrielle875@gmail.com\t9957916646\tBlock 18 Numbers Street
RES096\tCamille Ramos Rivera\triveracamille388@gmail.com\t9610379701\tBlock 7 2 Samuel Street
RES097\tIsaiah Gonzales Fernandez\tisaiahgfernandez@gmail.com\t9153116931\tBlock 11 1 Samuel Street
RES098\tNoah Soriano Soriano\tsorianonoahsoriano@gmail.com\t9459861227\tBlock 10 Joel Street
RES099\tJanelle Marie Soriano\tjmsoriano35@gmail.com\t9050867830\tBlock 3 Joshua Street
RES100\tMikaela Reyes Tolentino\tmrtolentino16@gmail.com\t9270910626\tBlock 6 Ruth Street
RES101\tIsaiah Mercado Ocampo\tocampoisaiahmercado@gmail.com\t9758955400\tBlock 3 Exodus Street
RES102\tFaith Castillo Delos Reyes\tfaithreyes@gmail.com\t9660639827\tBlock 11 Ezekiel Street
RES103\tJoshua Reyes Tolentino\tjoshuartolentino@gmail.com\t9451601259\tBlock 16 Zephaniah Street
RES104\tPatricia Grace Rivera\tpatriciarivera@gmail.com\t9279646734\tBlock 1 Exodus Street
RES105\tDanica Navarro Valdez\tdanicanvaldez@gmail.com\t9214529659\tBlock 8 1 Kings Street
RES106\tPatricia Soriano Lim\tlimps91@gmail.com\t9361722341\tBlock 21 Proverbs Street
RES107\tSamuel Rose Pascual\tsamuelpascual932@gmail.com\t9619212716\tBlock 24 Job Street
RES108\tAngela Domingo Valdez\tadvaldez31@gmail.com\t9062860418\tBlock 20 Malachi Street
RES109\tClarisse Ramos Soriano\tcrsoriano94@gmail.com\t9954113236\tBlock 8 Nahum Street
RES110\tGabrielle Ramos Fernandez\tfernandezgabrielle476@gmail.com\t9219705623\tBlock 14 Malachi Street
RES111\tLuke Dela Cruz Ocampo\tocampold92@gmail.com\t9170766402\tBlock 25 Zechariah Street
RES112\tJasmine Villanueva Aguilar\taguilarjasmine115@gmail.com\t9210646168\tBlock 12 Deuteronomy Street
RES113\tTrisha Joy Ocampo\tocampotrisha@gmail.com\t9209734419\tBlock 25 Leviticus Street
RES114\tNoah Navarro Dela Cruz\tcruznoahnavarro@gmail.com\t9166906428\tBlock 17 Nahum Street
RES115\tLeah Castillo Panganiban\tleahcpanganiban@gmail.com\t9356019067\tBlock 12 Exodus Street
RES116\tGabriel Ramos Garcia\tgabrielramosgarcia@gmail.com\t9151993002\tBlock 12 Ruth Street
RES117\tGabrielle Garcia Padilla\tgabriellegpadilla@gmail.com\t9170529265\tBlock 12 Habakkuk Street
RES118\tKristine Cruz Padilla\tpadillakristine49@gmail.com\t9668841080\tBlock 22 Hosea Street
RES119\tLuke Garcia Padilla\tpadillalukegarcia@gmail.com\t9953003554\tBlock 25 1 Kings Street
RES120\tChristine Anne Santiago\tcsantiagoanne@gmail.com\t9561431614\tBlock 23 Ecclesiastes Street
RES121\tCarlo Ramos Mendoza\tcarloramosmendoza83@gmail.com\t9278749973\tBlock 12 Haggai Street
RES122\tSofia Santos Bernardo\tsbernardosantos@gmail.com\t9162935317\tBlock 20 Jeremiah Street
RES123\tPaolo Grace Delos Reyes\tpreyesgrace@gmail.com\t9452404070\tBlock 12 Obadiah Street
RES124\tDanica Nicole Aguilar\taguilardanica7865@gmail.com\t9451268035\tBlock 17 Amos Street
RES125\tDaniel Villanueva Tolentino\tdvtolentino88@gmail.com\t9169019729\tBlock 13 Esther Street
RES126\tAngel Mercado Reyes\treyesangel760@gmail.com\t9562952350\tBlock 13 Zechariah Street
RES127\tLeah Torres Sy\tltsy88@gmail.com\t9209303077\tBlock 7 Amos Street
RES128\tJohn Rose Castillo\tjohnrosecastillo@gmail.com\t9610271592\tBlock 4 Judges Street
RES129\tBeatrice Santos Cruz\tbeatricesantoscruz75@gmail.com\t9158688135\tBlock 12 Obadiah Street
RES130\tChristian Navarro Tolentino\ttolentinochristian8511@gmail.com\t9055707309\tBlock 3 Psalms Street
RES131\tPaolo Aquino Perez\tpaoloperez@gmail.com\t9951419779\tBlock 12 Haggai Street
RES132\tMark Soriano Lopez\tmslopez@gmail.com\t9352544032\tBlock 1 Jonah Street
RES133\tJoshua Garcia Bautista\tjoshuagarciabautista@gmail.com\t9213231877\tBlock 19 Jonah Street
RES134\tAngela Ramos Francisco\tangelaramosfrancisco68@gmail.com\t9171624089\tBlock 21 Amos Street
RES135\tDaniel Dela Cruz Ramos\tramosdaniel@gmail.com\t9354488669\tBlock 16 Ecclesiastes Street
RES136\tFrancis Grace Santos\tfrancisgsantos@gmail.com\t9566091027\tBlock 14 2 Kings Street
RES137\tJoaquin Mercado Panganiban\tpanganibanjm14@gmail.com\t9958829231\tBlock 18 Zephaniah Street
RES138\tAndrei Marie Soriano\tsorianoandreimarie@gmail.com\t9207070124\tBlock 16 Proverbs Street
RES139\tAngel Soriano Tan\ttanas@gmail.com\t9212469830\tBlock 13 Joshua Street
RES140\tJoshua Flores Reyes\treyesjoshuaflores@gmail.com\t9271499991\tBlock 11 2 Chronicles Street
RES141\tMatthew Flores Legaspi\tmatthewlegaspi@gmail.com\t9755537179\tBlock 13 Habakkuk Street
RES142\tTrisha Domingo Panganiban\ttrishadomingopanganiban@gmail.com\t9211685403\tBlock 19 Joshua Street
RES143\tJanelle Navarro Macapagal\tjanellenavarromacapagal@gmail.com\t9063501843\tBlock 4 Nehemiah Street
RES144\tAbigail Bautista Bernardo\tabbernardo40@gmail.com\t9150530006\tBlock 12 Genesis Street
RES145\tFaith Ramos Bernardo\tbernardofaith@gmail.com\t9065707781\tBlock 8 1 Kings Street
RES146\tMikaela Villanueva Perez\tperezmikaela42@gmail.com\t9203258109\tBlock 7 Isaiah Street
RES147\tDanica Joy Perez\tdanicajperez@gmail.com\t9155760132\tBlock 4 Numbers Street
RES148\tMiguel Louise Santos\tmiguellouisesantos@gmail.com\t9055756551\tBlock 24 Jonah Street
RES149\tBeatrice Castillo Abad\tabadbeatrice73@gmail.com\t9359171582\tBlock 15 Zechariah Street
RES150\tMark Faith Flores\tfloresmf13@gmail.com\t9562335575\tBlock 21 Leviticus Street
RES151\tCarlo Domingo Aquino\tcarlodaquino@gmail.com\t9060017799\tBlock 19 2 Samuel Street
RES152\tCaleb Reyes Sy\tcalebreyessy@gmail.com\t9178716779\tBlock 8 Judges Street
RES153\tNicole Torres Bernardo\tnicoletorresbernardo65@gmail.com\t9161686884\tBlock 7 Ezekiel Street
RES154\tCamille Domingo Soriano\tcamilledsoriano@gmail.com\t9172971505\tBlock 25 Ruth Street
RES155\tMark Anne Ramos\tmarkramos@gmail.com\t9215177713\tBlock 23 Exodus Street
RES156\tCarlo Joy Navarro\tcjnavarro@gmail.com\t9560002306\tBlock 19 Amos Street
RES157\tSofia Gonzales Torres\ttorressofiagonzales@gmail.com\t9615721757\tBlock 17 Malachi Street
RES158\tKristine Faith Villanueva\tkvillanuevafaith@gmail.com\t9065354889\tBlock 9 2 Samuel Street
RES159\tFrancis Navarro Villanueva\tvillanuevafn88@gmail.com\t9204885873\tBlock 13 Lamentations Street
RES160\tHannah Mae Ramos\thannahramos318@gmail.com\t9354784605\tBlock 1 Hosea Street
RES161\tAdrian Castillo Tan\tadriantan434@gmail.com\t9354443862\tBlock 23 Habakkuk Street
RES162\tJohn Joy Estrada\testradajohn697@gmail.com\t9619987699\tBlock 9 Habakkuk Street
RES163\tGabriel Dela Cruz Lim\tlimgabrieldela@gmail.com\t9660934029\tBlock 2 Proverbs Street
RES164\tJeremiah Louise Bautista\tjeremiahlouisebautista50@gmail.com\t9063411901\tBlock 7 Ezekiel Street
RES165\tClarisse Castillo Lopez\tlopezcc@gmail.com\t9565570243\tBlock 13 Malachi Street
RES166\tAndrei Claire Dela Cruz\tacruzclaire@gmail.com\t9168689205\tBlock 13 2 Kings Street
RES167\tChristian Villanueva Reyes\treyescv@gmail.com\t9361429148\tBlock 17 Micah Street
RES168\tJasmine Grace Santos\tsantosjg93@gmail.com\t9753208147\tBlock 14 Ecclesiastes Street
RES169\tJoshua Grace Perez\tjoshuagperez@gmail.com\t9756224762\tBlock 4 2 Chronicles Street
RES170\tRica Mendoza Manalo\tmanalorica680@gmail.com\t9458719794\tBlock 25 Ezra Street
RES171\tCamille Dela Cruz Diaz\tdiazcamille5042@gmail.com\t9205992528\tBlock 20 Isaiah Street
RES172\tPaolo Mercado Mercado\tpaolomercado227@gmail.com\t9351981863\tBlock 5 Job Street
RES173\tEthan Ramos Mercado\tmercadoethan63@gmail.com\t9066959800\tBlock 12 Zephaniah Street
RES174\tIsabella Rose David\tdavidir@gmail.com\t9063347250\tBlock 15 Malachi Street
RES175\tDanica Navarro Macapagal\tmacapagaldanicanavarro@gmail.com\t9062151145\tBlock 14 Ecclesiastes Street
RES176\tGabrielle Mendoza Domingo\tdomingogabrielle90@gmail.com\t9754137431\tBlock 23 Nahum Street
RES177\tMatthew Flores Bautista\tmatthewbautista913@gmail.com\t9952464776\tBlock 1 2 Kings Street
RES178\tNicole Rivera Bernardo\tbernardonr@gmail.com\t9219752553\tBlock 10 1 Kings Street
RES179\tClarisse Faith Lopez\tclarisseflopez@gmail.com\t9619855549\tBlock 21 Daniel Street
RES180\tSofia Anne Villanueva\tvillanuevasofia7584@gmail.com\t9353835183\tBlock 20 Amos Street
RES181\tElijah Reyes Ferrer\tferrerelijahreyes@gmail.com\t9207765939\tBlock 24 Daniel Street
RES182\tMiguel Domingo Perez\tperezmiguel4317@gmail.com\t9068464257\tBlock 14 Ezra Street
RES183\tDanica Cruz Torres\ttorresdanicacruz@gmail.com\t9617732192\tBlock 9 Leviticus Street
RES184\tJoy Flores Bautista\tjoyfloresbautista92@gmail.com\t9669599537\tBlock 17 Micah Street
RES185\tTrisha Cruz Flores\ttcflores@gmail.com\t9158523350\tBlock 16 Malachi Street
RES186\tJeremiah Villanueva Torres\ttorresjv42@gmail.com\t9209154052\tBlock 25 Nehemiah Street
RES187\tJohn Mae Ocampo\tjmocampo57@gmail.com\t9200969136\tBlock 21 Exodus Street
RES188\tJasmine Aquino Chua\tchuajasmineaquino@gmail.com\t9355753048\tBlock 14 Habakkuk Street
RES189\tAlyssa Nicole Perez\talyssanperez@gmail.com\t9368801972\tBlock 20 Habakkuk Street
RES190\tAndrei Faith Valdez\tandreifvaldez@gmail.com\t9173547157\tBlock 25 Esther Street
RES191\tAaron Ramos Fernandez\taaronrfernandez@gmail.com\t9356239568\tBlock 1 Psalms Street
RES192\tMaria Mae Domingo\tmariamdomingo@gmail.com\t9456809856\tBlock 24 Psalms Street
RES193\tRafael Claire Diaz\tdiazrc@gmail.com\t9665909303\tBlock 13 Isaiah Street
RES194\tPaolo Louise Diaz\tpaololouisediaz70@gmail.com\t9272834102\tBlock 14 Obadiah Street
RES195\tBianca Faith Soriano\tsorianobianca703@gmail.com\t9278807479\tBlock 6 Exodus Street
RES196\tAngel Villanueva Rivera\triveraangel733@gmail.com\t9205738005\tBlock 2 1 Kings Street
RES197\tErika Claire Ramos\tramoserika6855@gmail.com\t9566891344\tBlock 4 Ezekiel Street
RES198\tRafael Flores Gonzales\trafaelfloresgonzales72@gmail.com\t9954329377\tBlock 22 Joel Street
RES199\tClarisse Flores Francisco\tclarissefloresfrancisco10@gmail.com\t9272462428\tBlock 10 Jonah Street
RES200\tGabriel Reyes Valdez\tvaldezgabriel60@gmail.com\t9051887714\tBlock 5 Nahum Street
RES201\tCaleb Domingo Macapagal\tcalebmacapagal380@gmail.com\t9204516912\tBlock 18 Micah Street
RES202\tHannah Domingo Francisco\tfranciscohannah766@gmail.com\t9058529334\tBlock 24 Judges Street
RES203\tLuis Santos David\tdavidls31@gmail.com\t9274819187\tBlock 4 Hosea Street
RES204\tDanica Cruz Lopez\tdanicacruzlopez@gmail.com\t9611225829\tBlock 2 2 Kings Street
RES205\tSamuel Castillo Castillo\tscastillocastillo@gmail.com\t9067498114\tBlock 1 Judges Street
RES206\tCarlo Bautista Tolentino\tcarlotolentino616@gmail.com\t9366708060\tBlock 17 Joel Street
RES207\tGabriel Gonzales Salazar\tgsalazargonzales@gmail.com\t9276038824\tBlock 25 2 Chronicles Street
RES208\tMiriam Rivera Valdez\tvaldezmiriam@gmail.com\t9363833804\tBlock 6 1 Kings Street
RES209\tMark Dela Cruz Lopez\tlopezmark298@gmail.com\t9059935907\tBlock 14 Psalms Street
RES210\tEthan Faith Panganiban\tethanfaithpanganiban@gmail.com\t9158404321\tBlock 24 Exodus Street
RES211\tJoy Villanueva Santiago\tjoyvsantiago@gmail.com\t9208691685\tBlock 17 Zephaniah Street
RES212\tCamille Aquino Reyes\treyescamille7183@gmail.com\t9757484240\tBlock 23 2 Samuel Street
RES213\tNicole Flores Domingo\tnicolefloresdomingo34@gmail.com\t9277041683\tBlock 1 Amos Street
RES214\tIsaiah Torres Villanueva\tisaiahtorresvillanueva@gmail.com\t9562533243\tBlock 18 Ezra Street
RES215\tJeremiah Gonzales Mendoza\tmendozajg34@gmail.com\t9205810108\tBlock 25 Nahum Street
RES216\tMaria Rivera Manalo\tmariamanalo906@gmail.com\t9616868405\tBlock 11 Ecclesiastes Street
RES217\tRica Mercado Tan\ttanrm@gmail.com\t9217896642\tBlock 20 Esther Street
RES218\tBianca Claire Castillo\tbiancaccastillo@gmail.com\t9357309817\tBlock 9 Lamentations Street
RES219\tPaolo Mercado Sy\tpaolomercadosy42@gmail.com\t9161496643\tBlock 21 Leviticus Street
RES220\tSamantha Ramos Panganiban\tpanganibansamantharamos@gmail.com\t9169460827\tBlock 12 Proverbs Street
RES221\tRica Aquino Garcia\tricagarcia389@gmail.com\t9569889113\tBlock 21 Joel Street
RES222\tErika Reyes Mendoza\terikarmendoza@gmail.com\t9170305288\tBlock 21 Daniel Street
RES223\tMaureen Soriano Bautista\tbautistamaureensoriano@gmail.com\t9209452073\tBlock 8 Hosea Street
RES224\tEnzo Navarro Torres\tenzonavarrotorres13@gmail.com\t9758835012\tBlock 14 Proverbs Street
RES225\tRafael Claire Valdez\tvaldezrafael321@gmail.com\t9270631074\tBlock 3 Numbers Street
RES226\tLuis Cruz Soriano\tsorianoluis289@gmail.com\t9455359975\tBlock 5 Nahum Street
RES227\tGabriel Gonzales Ocampo\tgabrielgocampo@gmail.com\t9214047784\tBlock 7 1 Chronicles Street
RES228\tMiguel Santos Bautista\tmiguelbautista@gmail.com\t9758371002\tBlock 4 Daniel Street
RES229\tAdrian Rivera Ocampo\tocampoadrianrivera@gmail.com\t9956941025\tBlock 19 Habakkuk Street
RES230\tHannah Lim Legaspi\tlegaspihannahlim@gmail.com\t9068995679\tBlock 23 Numbers Street
RES231\tMiguel Mae Santiago\tsantiagomiguel5407@gmail.com\t9215374677\tBlock 18 Ezra Street
RES232\tJasmine Domingo Reyes\treyesjd39@gmail.com\t9057282088\tBlock 1 Obadiah Street
RES233\tMatthew Torres Ocampo\tmocampotorres@gmail.com\t9669084694\tBlock 20 Psalms Street
RES234\tChristine Soriano Ramos\tchristinesramos@gmail.com\t9357953310\tBlock 19 Micah Street
RES235\tJoaquin Cruz Fernandez\tfernandezjc35@gmail.com\t9174822713\tBlock 23 Joshua Street
RES236\tClarisse Claire Lim\tclarisseclim@gmail.com\t9056658824\tBlock 6 Amos Street
RES237\tNicole Garcia Ocampo\tnicoleocampo406@gmail.com\t9068480721\tBlock 19 Daniel Street
RES238\tChristine Castillo Estrada\tchristinecastilloestrada@gmail.com\t9664568297\tBlock 9 Esther Street
RES239\tAbigail Aquino Flores\tabigailaflores@gmail.com\t9055446183\tBlock 14 Haggai Street
RES240\tJanelle Claire Lopez\tlopezjanelleclaire@gmail.com\t9156743860\tBlock 23 Numbers Street
RES241\tAbigail Mae Reyes\tareyesmae@gmail.com\t9450403941\tBlock 20 Proverbs Street
RES242\tKristine Garcia Perez\tperezkristine35@gmail.com\t9752268599\tBlock 15 Job Street
RES243\tIsabella Garcia Legaspi\tlegaspiisabella113@gmail.com\t9065673823\tBlock 6 Malachi Street
RES244\tIsabella Aquino Tan\ttanisabellaaquino@gmail.com\t9204190333\tBlock 11 Isaiah Street
RES245\tBeatrice Anne Pascual\tpascualba@gmail.com\t9356780370\tBlock 12 Psalms Street
RES246\tBeatrice Santos Navarro\tnavarrobeatrice29@gmail.com\t9066171255\tBlock 9 Ruth Street
RES247\tCarlo Cruz Aquino\taquinocarlo309@gmail.com\t9666161590\tBlock 11 Leviticus Street
RES248\tGabriel Lim Ferrer\tgabriellferrer@gmail.com\t9611515126\tBlock 23 Hosea Street
RES249\tDanica Gonzales Mercado\tmercadodanica29@gmail.com\t9364310159\tBlock 14 Proverbs Street
RES250\tHannah Lim Aquino\thaquinolim@gmail.com\t9279085191\tBlock 3 Haggai Street
RES251\tSamuel Grace Cruz\tcruzsamuel@gmail.com\t9067818950\tBlock 7 Nehemiah Street
RES252\tKristine Villanueva Gonzales\tgonzaleskv@gmail.com\t9454241270\tBlock 12 Leviticus Street
RES253\tSofia Faith David\tdavidsofiafaith@gmail.com\t9165063333\tBlock 23 1 Kings Street
RES254\tNoah Anne Mercado\tnoahannemercado@gmail.com\t9173121646\tBlock 6 Deuteronomy Street
RES255\tSamantha Joy Bautista\tbautistasamantha2007@gmail.com\t9952795388\tBlock 19 Nehemiah Street
RES256\tMaria Rose Chua\tchuamaria28@gmail.com\t9052441229\tBlock 3 Exodus Street
RES257\tLorenzo Reyes Lopez\tlopezlorenzoreyes@gmail.com\t9455304143\tBlock 23 Hosea Street
RES258\tIsabella Mae Soriano\tsorianoisabella8249@gmail.com\t9154362579\tBlock 21 Ezra Street
RES259\tBianca Aquino Estrada\tbaestrada52@gmail.com\t9151484537\tBlock 13 1 Chronicles Street
RES260\tJohn Soriano Legaspi\tlegaspijs@gmail.com\t9164509729\tBlock 13 Nehemiah Street
RES261\tSamantha Joy Dela Cruz\tcruzsj@gmail.com\t9150586764\tBlock 18 2 Samuel Street
RES262\tAngel Villanueva Perez\tperezangel595@gmail.com\t9279943178\tBlock 2 Micah Street
RES263\tLeah Flores Navarro\tleahfnavarro@gmail.com\t9355846225\tBlock 18 Habakkuk Street
RES264\tFrancis Castillo Cruz\tfranciscruz504@gmail.com\t9162984806\tBlock 7 2 Samuel Street
RES265\tAbigail Dela Cruz Legaspi\tlegaspiabigaildela@gmail.com\t9953731589\tBlock 8 Jonah Street
RES266\tEnzo Rose Gonzales\tgonzaleser@gmail.com\t9278957043\tBlock 25 Jonah Street
RES267\tJoshua Nicole Delos Reyes\tjoshuareyes@gmail.com\t9363898182\tBlock 7 Joel Street
RES268\tSofia Anne Delos Reyes\tsofiareyes@gmail.com\t9063753088\tBlock 8 Joshua Street
RES269\tRica Castillo Lim\tricacastillolim@gmail.com\t9276629497\tBlock 14 Leviticus Street
RES270\tSofia Garcia Tan\tsofiagarciatan21@gmail.com\t9365039564\tBlock 24 Joel Street
RES271\tIsabella Aquino Valdez\tisabellaavaldez@gmail.com\t9277190121\tBlock 20 Proverbs Street
RES272\tHannah Domingo Delos Reyes\thannahdreyes@gmail.com\t9359913168\tBlock 4 2 Kings Street
RES273\tLuke Mae Ferrer\tlukemferrer@gmail.com\t9215020662\tBlock 15 2 Chronicles Street
RES274\tSamuel Mendoza Soriano\tsorianosm@gmail.com\t9202154540\tBlock 22 Judges Street
RES275\tPatricia Faith Cruz\tcruzpatriciafaith@gmail.com\t9216209515\tBlock 7 Daniel Street
RES276\tElijah Castillo Delos Reyes\treyesec@gmail.com\t9213460304\tBlock 2 Amos Street
RES277\tJoaquin Castillo Lim\tjoaquinclim@gmail.com\t9751446345\tBlock 14 2 Kings Street
RES278\tElijah Soriano Abad\telijahsabad@gmail.com\t9958147254\tBlock 20 Malachi Street
RES279\tAbigail Ramos Gonzales\tagonzalesramos@gmail.com\t9750523585\tBlock 1 Jonah Street
RES280\tMaureen Faith Garcia\tmgarciafaith@gmail.com\t9669304435\tBlock 10 Job Street
RES281\tMiguel Marie Bautista\tbautistamiguel12@gmail.com\t9150872226\tBlock 12 Leviticus Street
RES282\tMiriam Gonzales Tolentino\ttolentinomiriam394@gmail.com\t9360524271\tBlock 6 Proverbs Street
RES283\tAbigail Rose Reyes\treyesabigail@gmail.com\t9165306644\tBlock 18 1 Samuel Street
RES284\tPatricia Reyes Sy\tsypatriciareyes@gmail.com\t9667393257\tBlock 19 Isaiah Street
RES285\tIsaiah Lim Padilla\tpadillaisaiah@gmail.com\t9661909247\tBlock 18 1 Kings Street
RES286\tSamantha Rivera Aguilar\taguilarsamantha72@gmail.com\t9356313410\tBlock 22 1 Kings Street
RES287\tJoshua Mae Villanueva\tjoshuamvillanueva@gmail.com\t9664799551\tBlock 17 1 Chronicles Street
RES288\tAdrian Bautista de Guzman\tguzmanadrian9262@gmail.com\t9458582345\tBlock 6 Proverbs Street
RES289\tRica Faith Abad\tricafabad@gmail.com\t9560139141\tBlock 13 Ezekiel Street
RES290\tMaureen Rose Padilla\tmaureenrpadilla@gmail.com\t9567679967\tBlock 6 Habakkuk Street
RES291\tEnzo Villanueva Tan\tenzotan@gmail.com\t9171353519\tBlock 11 Lamentations Street
RES292\tClarisse Faith Macapagal\tmacapagalclarissefaith@gmail.com\t9175232534\tBlock 2 Ruth Street
RES293\tGabrielle Torres Soriano\tgsorianotorres@gmail.com\t9452755922\tBlock 12 Esther Street
RES294\tIsaiah Mae Fernandez\tisaiahfernandez@gmail.com\t9056182968\tBlock 5 Esther Street
RES295\tAbigail Rivera Aquino\taquinoabigailrivera@gmail.com\t9450966473\tBlock 14 Micah Street
RES296\tMark Torres Santos\tmtsantos@gmail.com\t9057083284\tBlock 16 2 Chronicles Street
RES297\tClarisse Mercado Ferrer\tclarissemercadoferrer34@gmail.com\t9668328831\tBlock 25 Deuteronomy Street
RES298\tJoaquin Dela Cruz Salazar\tjoaquinsalazar@gmail.com\t9560170461\tBlock 12 2 Kings Street
RES299\tCarlo Domingo Bernardo\tcarlodbernardo@gmail.com\t9458346737\tBlock 9 Job Street
RES300\tGabrielle Mendoza Bautista\tgabriellemendozabautista@gmail.com\t9755937783\tBlock 12 Habakkuk Street
RES301\tSamuel Mae Mendoza\tsmendozamae@gmail.com\t9953950580\tBlock 20 Numbers Street
RES302\tDaniel Nicole Manalo\tdanielmanalo@gmail.com\t9953287992\tBlock 20 Micah Street
RES303\tAbigail Mercado Rivera\tamrivera@gmail.com\t9354252316\tBlock 23 1 Samuel Street
RES304\tMarco Nicole Francisco\tmarconicolefrancisco@gmail.com\t9612016588\tBlock 6 Zephaniah Street
RES305\tJanelle Mercado Salazar\tsalazarjanelle38@gmail.com\t9214952092\tBlock 20 Exodus Street
RES306\tCaleb Lim Cruz\tcaleblcruz@gmail.com\t9661335608\tBlock 5 Ezra Street
RES307\tIsaiah Claire Pascual\tipascualclaire@gmail.com\t9563082467\tBlock 7 Hosea Street
RES308\tAndrei Navarro Legaspi\tandreinavarrolegaspi84@gmail.com\t9169406515\tBlock 8 Ezekiel Street
RES309\tMaria Mae Abad\tmariamaeabad36@gmail.com\t9061717356\tBlock 23 Psalms Street
RES310\tEthan Marie Perez\tethanperez@gmail.com\t9458733936\tBlock 1 Nahum Street
RES311\tFrancis Gonzales Domingo\tfrancisgonzalesdomingo35@gmail.com\t9067517717\tBlock 12 Numbers Street
RES312\tChristian Reyes Reyes\tchristianreyesreyes55@gmail.com\t9272021583\tBlock 7 Obadiah Street
RES313\tJoy Santos Villanueva\tvillanuevajoysantos@gmail.com\t9064406046\tBlock 10 Lamentations Street
RES314\tMiguel Domingo Cruz\tmigueldomingocruz@gmail.com\t9669094285\tBlock 8 Jonah Street
RES315\tGabrielle Rose Rivera\triveragabrielle876@gmail.com\t9161826974\tBlock 15 Micah Street
RES316\tMiguel Villanueva Bautista\tmiguelbautista682@gmail.com\t9162591373\tBlock 2 Ezekiel Street
RES317\tClarisse Villanueva Garcia\tclarissegarcia359@gmail.com\t9610571796\tBlock 20 2 Kings Street
RES318\tEnzo Cruz Tan\tenzocruztan69@gmail.com\t9362559834\tBlock 3 Zechariah Street
RES319\tErika Dela Cruz Aquino\terikaaquino724@gmail.com\t9753508453\tBlock 6 Judges Street
RES320\tMark Mae Cruz\tcruzmm55@gmail.com\t9274796555\tBlock 20 Proverbs Street
RES321\tMaureen Garcia Ramos\tmaureengarciaramos@gmail.com\t9759739271\tBlock 22 Exodus Street
RES322\tAbigail Reyes Delos Reyes\treyesabigailreyes@gmail.com\t9200944246\tBlock 2 Amos Street
RES323\tIsabella Ramos Francisco\tisabellafrancisco@gmail.com\t9212054076\tBlock 1 Zephaniah Street
RES324\tEthan Mendoza Salazar\tsalazarethan773@gmail.com\t9354704091\tBlock 4 2 Kings Street
RES325\tBeatrice Bautista Aquino\tbeatricebautistaaquino@gmail.com\t9751731998\tBlock 13 Judges Street
RES326\tCarlo Cruz Aguilar\taguilarcc@gmail.com\t9272894293\tBlock 20 Numbers Street
RES327\tLeah Louise Sy\tleahlouisesy@gmail.com\t9213414221\tBlock 17 Numbers Street
RES328\tSamuel Aquino Garcia\tsgarciaaquino@gmail.com\t9217370617\tBlock 13 Proverbs Street
RES329\tErika Louise Bernardo\tbernardoerika1667@gmail.com\t9660282880\tBlock 19 Ruth Street
RES330\tLuke Gonzales Ocampo\tlukegonzalesocampo30@gmail.com\t9361575436\tBlock 19 Job Street
RES331\tBeatrice Claire Estrada\tbeatriceclaireestrada65@gmail.com\t9667363733\tBlock 14 Numbers Street
RES332\tTrisha Santos Diaz\tdiazts50@gmail.com\t9369179338\tBlock 19 Genesis Street
RES333\tEthan Domingo Torres\ttorresethan6399@gmail.com\t9202861472\tBlock 10 Micah Street
RES334\tHannah Joy Soriano\thannahjsoriano@gmail.com\t9358294241\tBlock 16 1 Chronicles Street
RES335\tCaleb Aquino Mendoza\tcalebaquinomendoza43@gmail.com\t9155296822\tBlock 25 Amos Street
RES336\tLorenzo Aquino Sy\tlasy@gmail.com\t9660219907\tBlock 21 Amos Street
RES337\tMark Louise Ocampo\tmarklouiseocampo48@gmail.com\t9351908604\tBlock 4 Amos Street
RES338\tLorenzo Villanueva Fernandez\tlfernandezvillanueva@gmail.com\t9167871401\tBlock 18 Esther Street
RES339\tChristian Ramos Panganiban\tchristianramospanganiban@gmail.com\t9563533858\tBlock 11 Joel Street
RES340\tClarisse Bautista Delos Reyes\tclarissereyes839@gmail.com\t9366623736\tBlock 8 1 Kings Street
RES341\tEnzo Navarro Pascual\tpascualenzonavarro@gmail.com\t9952367211\tBlock 18 Ecclesiastes Street
RES342\tJasmine Mendoza Garcia\tjmgarcia13@gmail.com\t9560435896\tBlock 7 Ezra Street
RES343\tLorenzo Marie Soriano\tlmsoriano19@gmail.com\t9564013990\tBlock 3 1 Kings Street
RES344\tAngela Lim Delos Reyes\tangelalreyes@gmail.com\t9201867735\tBlock 23 Numbers Street
RES345\tBeatrice Flores Soriano\tbfsoriano@gmail.com\t9567141127\tBlock 6 2 Samuel Street
RES346\tPatricia Soriano Valdez\tvaldezpatricia50@gmail.com\t9758217116\tBlock 23 Ezekiel Street
RES347\tPaolo Aquino Ramos\tpaoloaquinoramos@gmail.com\t9754003771\tBlock 5 Zechariah Street
RES348\tAaron Marie Lim\taaronmlim@gmail.com\t9562123943\tBlock 17 Habakkuk Street
RES349\tMaureen Gonzales Ocampo\tocampomaureen@gmail.com\t9354338607\tBlock 14 Nahum Street
RES350\tJohn Soriano de Guzman\tjohnsguzman@gmail.com\t9958695688\tBlock 20 Nehemiah Street
RES351\tAngela Mae Villanueva\tvillanuevaangelamae@gmail.com\t9058395970\tBlock 9 Zechariah Street
RES352\tAndrea Nicole Lim\tlimandrea13@gmail.com\t9208048849\tBlock 13 Psalms Street
RES353\tNoah Flores Dela Cruz\tnfcruz56@gmail.com\t9365813735\tBlock 10 Zephaniah Street
RES354\tMarco Aquino Abad\tabadmarcoaquino@gmail.com\t9362819735\tBlock 25 Deuteronomy Street
RES355\tPaolo Reyes Bernardo\tbernardopaoloreyes@gmail.com\t9366955031\tBlock 15 Malachi Street
RES356\tLorenzo Rivera Manalo\tlorenzormanalo@gmail.com\t9665709178\tBlock 3 2 Samuel Street
RES357\tMatthew Castillo Francisco\tfranciscomatthew49@gmail.com\t9562230117\tBlock 25 Judges Street
RES358\tMaureen Navarro Flores\tfloresmn@gmail.com\t9151993642\tBlock 7 Habakkuk Street
RES359\tCarlo Anne Tolentino\ttolentinocarlo98@gmail.com\t9061184844\tBlock 1 Job Street
RES360\tLuke Cruz Padilla\tpadillalukecruz@gmail.com\t9668615643\tBlock 4 Hosea Street
RES361\tLorenzo Faith Legaspi\tlegaspilorenzo537@gmail.com\t9458221968\tBlock 25 Esther Street
RES362\tJoshua Flores de Guzman\tjoshuafloresguzman@gmail.com\t9368179573\tBlock 22 1 Samuel Street
RES363\tIsaiah Castillo Estrada\tisaiahestrada752@gmail.com\t9669994667\tBlock 16 Hosea Street
RES364\tClarisse Domingo Diaz\tclarissediaz156@gmail.com\t9270459861\tBlock 3 Joshua Street
RES365\tJoaquin Marie Rivera\tjoaquinrivera481@gmail.com\t9153808899\tBlock 17 Micah Street
RES366\tJohn Rose Chua\tchuajohn376@gmail.com\t9069868224\tBlock 8 Esther Street
RES367\tIsabella Rivera Pascual\tisabellarpascual@gmail.com\t9165492423\tBlock 15 Nahum Street
RES368\tPaolo Dela Cruz Rivera\tpdrivera@gmail.com\t9567387759\tBlock 25 Genesis Street
RES369\tGabrielle Navarro Panganiban\tgabriellenpanganiban@gmail.com\t9617002589\tBlock 9 Habakkuk Street
RES370\tTrisha Joy Cruz\ttrishajoycruz56@gmail.com\t9751506509\tBlock 22 1 Samuel Street
RES371\tAngela Garcia Flores\tfloresangela32@gmail.com\t9366617019\tBlock 11 Job Street
RES372\tMiguel Ramos Pascual\tmpascualramos@gmail.com\t9359575548\tBlock 17 Malachi Street
RES373\tEnzo Reyes Aquino\taquinoer@gmail.com\t9151019726\tBlock 25 Job Street
RES374\tJanelle Gonzales Dela Cruz\tcruzjanellegonzales@gmail.com\t9456069260\tBlock 25 Jonah Street
RES375\tAndrei Dela Cruz Padilla\tpadillaandrei3202@gmail.com\t9750029833\tBlock 15 Proverbs Street
RES376\tJeremiah Castillo Navarro\tjeremiahcnavarro@gmail.com\t9363983023\tBlock 20 Micah Street
RES377\tAdrian Domingo Castillo\tadriancastillo409@gmail.com\t9166794145\tBlock 25 Isaiah Street
RES378\tRica Mendoza Abad\tabadrm17@gmail.com\t9214244968\tBlock 1 Nehemiah Street
RES379\tTrisha Santos Cruz\ttscruz70@gmail.com\t9202745235\tBlock 16 Hosea Street
RES380\tJasmine Torres Bautista\tjtbautista@gmail.com\t9164449480\tBlock 21 Isaiah Street
RES381\tNoah Gonzales Soriano\tnoahsoriano@gmail.com\t9350194366\tBlock 15 Haggai Street
RES382\tMiriam Dela Cruz Gonzales\tmiriamdelagonzales34@gmail.com\t9753308169\tBlock 4 Malachi Street
RES383\tDaniel Anne Cruz\tcruzdaniel@gmail.com\t9060439108\tBlock 21 Habakkuk Street
RES384\tPaolo Reyes Bautista\tpbautistareyes@gmail.com\t9619441943\tBlock 17 Nehemiah Street
RES385\tJeremiah Lim Diaz\tjeremiahldiaz@gmail.com\t9352391256\tBlock 21 Daniel Street
RES386\tAngela Reyes Ferrer\tferrerangela2236@gmail.com\t9359418141\tBlock 9 Malachi Street
RES387\tMatthew Ramos Pascual\tmatthewramospascual54@gmail.com\t9153776093\tBlock 2 Micah Street
RES388\tEthan Bautista Pascual\tebpascual@gmail.com\t9156392313\tBlock 9 2 Chronicles Street
RES389\tMaureen Villanueva Chua\tmvchua@gmail.com\t9209773582\tBlock 15 Joshua Street
RES390\tJeremiah Nicole Tan\ttanjeremiah28@gmail.com\t9053688379\tBlock 20 Joshua Street
RES391\tAngel Louise Castillo\tangellouisecastillo@gmail.com\t9569176572\tBlock 25 2 Chronicles Street
RES392\tMiguel Santos Mendoza\tmendozamiguelsantos@gmail.com\t9951789444\tBlock 12 Hosea Street
RES393\tMiguel Gonzales Fernandez\tfernandezmiguelgonzales@gmail.com\t9202341503\tBlock 10 Joshua Street
RES394\tLeah Dela Cruz Bautista\tleahdelabautista@gmail.com\t9278062318\tBlock 9 2 Kings Street
RES395\tChristian Dela Cruz Rivera\triverachristian7464@gmail.com\t9561641920\tBlock 3 2 Chronicles Street
RES396\tJasmine Navarro Soriano\tjasminenavarrosoriano45@gmail.com\t9618364001\tBlock 7 Micah Street
RES397\tGabrielle Mercado David\tgmdavid74@gmail.com\t9050542853\tBlock 16 2 Chronicles Street
RES398\tAlyssa Anne Lopez\tlopezaa30@gmail.com\t9152882703\tBlock 12 Joshua Street
RES399\tSamantha Santos Fernandez\tsamanthasantosfernandez98@gmail.com\t9151760821\tBlock 8 Exodus Street
RES400\tJoshua Bautista Cruz\tcruzjoshua93@gmail.com\t9156577400\tBlock 25 Micah Street
RES401\tTrisha Louise Santos\tsantostl@gmail.com\t9276235017\tBlock 4 Job Street
RES402\tMiguel Villanueva de Guzman\tmiguelvguzman@gmail.com\t9154974907\tBlock 5 Nehemiah Street
RES403\tElijah Santos Panganiban\telijahpanganiban611@gmail.com\t9357850923\tBlock 23 2 Samuel Street
RES404\tPatricia Mendoza Domingo\tdomingopm@gmail.com\t9452478302\tBlock 9 Proverbs Street
RES405\tMaureen Grace Flores\tfloresmaureengrace@gmail.com\t9061423342\tBlock 7 Zephaniah Street
RES406\tMatthew Joy Gonzales\tmatthewjoygonzales@gmail.com\t9214979231\tBlock 12 Lamentations Street
RES407\tBeatrice Rose Bernardo\tbeatricerosebernardo@gmail.com\t9062977353\tBlock 11 Haggai Street
RES408\tMaria Garcia Diaz\tmariagdiaz@gmail.com\t9363936221\tBlock 8 Genesis Street
RES409\tJoshua Mendoza de Guzman\tguzmanjm@gmail.com\t9212222792\tBlock 13 2 Samuel Street
RES410\tMark Bautista Sy\tsymark@gmail.com\t9158575016\tBlock 6 Psalms Street
RES411\tNicole Faith Ferrer\tferrernicolefaith@gmail.com\t9362476046\tBlock 13 Zechariah Street
RES412\tMiguel Garcia Dela Cruz\tcruzmg@gmail.com\t9661072934\tBlock 9 Habakkuk Street
RES413\tPaolo Torres Chua\tchuapaolotorres@gmail.com\t9363735884\tBlock 8 Nehemiah Street
RES414\tBianca Garcia Soriano\tsorianobianca@gmail.com\t9951661300\tBlock 4 Nehemiah Street
RES415\tAdrian Cruz Abad\tacabad@gmail.com\t9565210072\tBlock 16 Zephaniah Street
RES416\tRafael Mae Lim\trmlim@gmail.com\t9954045873\tBlock 9 Jonah Street
RES417\tCarlo Rose Lopez\tlopezcr83@gmail.com\t9359950394\tBlock 4 Hosea Street
RES418\tBeatrice Torres Macapagal\tmacapagalbt@gmail.com\t9957536567\tBlock 12 Nahum Street
RES419\tJohn Garcia Panganiban\tjohngarciapanganiban83@gmail.com\t9356977333\tBlock 2 Ecclesiastes Street
RES420\tIsaiah Rivera Lopez\tisaiahriveralopez93@gmail.com\t9202709061\tBlock 9 Judges Street
RES421\tMarco Faith Perez\tperezmarcofaith@gmail.com\t9054308101\tBlock 9 Zechariah Street
RES422\tCarlo Louise Salazar\tsalazarcarlo30@gmail.com\t9664039165\tBlock 9 Numbers Street
RES423\tRafael Bautista Fernandez\trafaelfernandez@gmail.com\t9619847811\tBlock 4 Ezekiel Street
RES424\tDaniel Lim Dela Cruz\tdcruzlim@gmail.com\t9154910885\tBlock 9 Isaiah Street
RES425\tMiguel Castillo Ocampo\tocampomiguelcastillo@gmail.com\t9215405158\tBlock 4 Genesis Street
RES426\tAbigail Bautista Rivera\tabrivera@gmail.com\t9216465370\tBlock 18 Jonah Street
RES427\tClarisse Mae Francisco\tclarissemaefrancisco@gmail.com\t9153851414\tBlock 17 Ruth Street
RES428\tElijah Mercado Soriano\telijahsoriano869@gmail.com\t9214931111\tBlock 15 1 Kings Street
RES429\tHannah Bautista Manalo\thbmanalo@gmail.com\t9563549355\tBlock 4 Numbers Street
RES430\tMark Anne Reyes\tmarkannereyes@gmail.com\t9562378189\tBlock 9 Lamentations Street
RES431\tAlyssa Marie Dela Cruz\tcruzalyssa@gmail.com\t9564780102\tBlock 13 Judges Street
RES432\tIsaiah Castillo Bernardo\tisaiahcbernardo@gmail.com\t9055982415\tBlock 1 Esther Street
RES433\tRafael Flores Estrada\testradarafael17@gmail.com\t9616423545\tBlock 16 Genesis Street
RES434\tClarisse Castillo Mercado\tclarissecmercado@gmail.com\t9172349314\tBlock 12 Genesis Street
RES435\tAaron Garcia Macapagal\tmacapagalaaron427@gmail.com\t9455929730\tBlock 10 Malachi Street
RES436\tSamuel Aquino Sy\tsysa@gmail.com\t9451110150\tBlock 5 Leviticus Street
RES437\tAlyssa Grace Tan\tagtan88@gmail.com\t9757845552\tBlock 22 Ezekiel Street
RES438\tAbigail Rivera Santiago\tasantiagorivera@gmail.com\t9959121880\tBlock 3 Ecclesiastes Street
RES439\tElijah Mae Ramos\temramos95@gmail.com\t9355987370\tBlock 25 Nehemiah Street
RES440\tMatthew Nicole Torres\ttorresmatthew9611@gmail.com\t9616974138\tBlock 13 Amos Street
RES441\tDanica Rivera Manalo\tdanicarmanalo@gmail.com\t9369382885\tBlock 19 Joshua Street
RES442\tHannah Lim Ferrer\thlferrer@gmail.com\t9278624453\tBlock 7 Ecclesiastes Street
RES443\tBeatrice Mendoza Garcia\tbeatricemgarcia@gmail.com\t9066700738\tBlock 6 Zephaniah Street
RES444\tAndrea Torres Chua\tchuaat40@gmail.com\t9209697668\tBlock 5 Ecclesiastes Street
RES445\tSofia Faith Legaspi\tlegaspisofia@gmail.com\t9169706742\tBlock 3 Jonah Street
RES446\tSamuel Aquino Gonzales\tsamuelaquinogonzales45@gmail.com\t9207222496\tBlock 19 Nahum Street
RES447\tLuke Ramos Reyes\tlukereyes@gmail.com\t9150669241\tBlock 22 Ecclesiastes Street
RES448\tEnzo Reyes Sy\tenzosy@gmail.com\t9358148960\tBlock 6 Genesis Street
RES449\tAndrei Marie Sy\tsyandreimarie@gmail.com\t9662941077\tBlock 9 2 Samuel Street
RES450\tChristian Reyes Soriano\tsorianocr49@gmail.com\t9059210680\tBlock 17 Zechariah Street
RES451\tIsaiah Bautista Sy\tisaiahsy632@gmail.com\t9458822438\tBlock 7 Job Street
RES452\tAbigail Aquino Santos\tabigailsantos497@gmail.com\t9179282815\tBlock 9 Nehemiah Street
RES453\tPatricia Lim Panganiban\tpatricialimpanganiban@gmail.com\t9272663724\tBlock 22 Hosea Street
RES454\tSofia Domingo Ferrer\tsofiadomingoferrer@gmail.com\t9567850181\tBlock 9 Esther Street
RES455\tMatthew Bautista Diaz\tmatthewbautistadiaz40@gmail.com\t9153648469\tBlock 4 Jonah Street
RES456\tAndrei Reyes Lopez\tlopezandreireyes@gmail.com\t9561689450\tBlock 22 Psalms Street
RES457\tJanelle Castillo Perez\tperezjanelle428@gmail.com\t9618705442\tBlock 22 Jonah Street
RES458\tAaron Garcia Sy\tsyaarongarcia@gmail.com\t9156286438\tBlock 4 Deuteronomy Street
RES459\tIsabella Ramos Navarro\tnavarroir@gmail.com\t9176543072\tBlock 7 Zephaniah Street
RES460\tElijah Castillo Aquino\taquinoec@gmail.com\t9277873275\tBlock 21 2 Samuel Street
RES461\tBianca Flores Padilla\tpadillabianca@gmail.com\t9162845373\tBlock 14 Psalms Street
RES462\tLuke Grace Salazar\tsalazarluke9850@gmail.com\t9274715023\tBlock 7 Micah Street
RES463\tMikaela Dela Cruz Padilla\tmikaelapadilla@gmail.com\t9617586753\tBlock 2 Daniel Street
RES464\tJoaquin Nicole Dela Cruz\tcruzjoaquin92@gmail.com\t9062928654\tBlock 2 Job Street
RES465\tJoshua Villanueva Mercado\tjoshuavmercado@gmail.com\t9951750105\tBlock 20 Isaiah Street
RES466\tRafael Lim Soriano\trafaelsoriano@gmail.com\t9217439757\tBlock 16 Psalms Street
RES467\tLorenzo Ramos Bernardo\tlorenzobernardo244@gmail.com\t9954949782\tBlock 17 Genesis Street
RES468\tAngela Mendoza Delos Reyes\treyesangelamendoza@gmail.com\t9052273962\tBlock 25 Amos Street
RES469\tClarisse Rose Lim\tcrlim@gmail.com\t9200819216\tBlock 10 Lamentations Street
RES470\tFrancis Louise Perez\tperezfrancis281@gmail.com\t9163930040\tBlock 11 1 Chronicles Street
RES471\tErika Cruz Soriano\tecsoriano@gmail.com\t9067260278\tBlock 14 1 Chronicles Street
RES472\tJasmine Mendoza Delos Reyes\tjreyesmendoza@gmail.com\t9062228744\tBlock 22 Esther Street
RES473\tFrancis Anne Navarro\tfrancisannenavarro@gmail.com\t9057953332\tBlock 10 Psalms Street
RES474\tGabrielle Dela Cruz Salazar\tgabrielledsalazar@gmail.com\t9352886894\tBlock 24 1 Samuel Street
RES475\tJoaquin Rose Domingo\tdomingojoaquin@gmail.com\t9755379376\tBlock 23 Jonah Street
RES476\tAlyssa Anne Villanueva\taavillanueva84@gmail.com\t9458149092\tBlock 19 1 Kings Street
RES477\tErika Garcia Ocampo\terikagocampo@gmail.com\t9166481464\tBlock 13 1 Samuel Street
RES478\tMarco Torres Bautista\tmtbautista69@gmail.com\t9068782180\tBlock 13 1 Kings Street
RES479\tNathan Domingo Ramos\tndramos@gmail.com\t9064892058\tBlock 10 Ezekiel Street
RES480\tPatricia Lim Torres\ttorrespatricia1789@gmail.com\t9177078039\tBlock 11 Jeremiah Street
RES481\tLorenzo Flores Tolentino\tlorenzoftolentino@gmail.com\t9205878528\tBlock 10 Nahum Street
RES482\tMaureen Rivera Villanueva\tvillanuevamaureen82@gmail.com\t9568468596\tBlock 5 Amos Street
RES483\tFrancis Dela Cruz Perez\tfrancisdelaperez34@gmail.com\t9172972212\tBlock 24 Jeremiah Street
RES484\tLorenzo Domingo Reyes\tlorenzoreyes@gmail.com\t9454940300\tBlock 23 2 Chronicles Street
RES485\tAndrea Cruz Santos\tandreasantos@gmail.com\t9153336269\tBlock 15 Judges Street
RES486\tAlyssa Claire Mercado\talyssacmercado@gmail.com\t9352420369\tBlock 2 Deuteronomy Street
RES487\tAbigail Mercado Navarro\tabigailmnavarro@gmail.com\t9216103991\tBlock 5 Obadiah Street
RES488\tTrisha Torres Bautista\tbautistatrisha115@gmail.com\t9163052482\tBlock 17 1 Samuel Street
RES489\tJoy Joy Ocampo\tjoyocampo@gmail.com\t9457195620\tBlock 21 Proverbs Street
RES490\tClarisse Soriano Dela Cruz\tcruzclarisse7266@gmail.com\t9564320536\tBlock 17 Leviticus Street
RES491\tCamille Anne Mercado\tcamilleannemercado@gmail.com\t9368692520\tBlock 5 Judges Street
RES492\tCaleb Mae Soriano\tsorianocaleb3424@gmail.com\t9353910163\tBlock 22 Daniel Street
RES493\tJoy Aquino Legaspi\tjoyaquinolegaspi@gmail.com\t9356639297\tBlock 6 Ecclesiastes Street
RES494\tJoy Joy Perez\tperezjj@gmail.com\t9359658903\tBlock 13 Obadiah Street
RES495\tIsaiah Mendoza Navarro\tisaiahnavarro@gmail.com\t9210405457\tBlock 18 Ruth Street
RES496\tCamille Domingo Macapagal\tmacapagalcamilledomingo@gmail.com\t9759788862\tBlock 16 1 Chronicles Street
RES497\tSamuel Faith Manalo\tmanalosamuel91@gmail.com\t9150489794\tBlock 14 Joshua Street
RES498\tIsabella Domingo Salazar\tidsalazar@gmail.com\t9066349390\tBlock 25 Zechariah Street
RES499\tRica Torres Soriano\trsorianotorres@gmail.com\t9177547547\tBlock 9 1 Kings Street
RES500\tAbigail Rose Soriano\tabigailrsoriano@gmail.com\t9205601828\tBlock 10 Ezra Street`;

const RESIDENTS = RESIDENT_TSV.trim().split('\n').map((line) => {
  const [id, name, email, phone, address] = line.split('\t').map((s) => s.trim());
  return { id, name, email, phone: `0${phone}`, address };
});
const RESIDENT_COUNT = RESIDENTS.length;
const RESIDENT_USERS = RESIDENTS.map((_, i) => `resident${i + 1}`);

// ---- GUARDS (hinahanap by full name; shift ang itatakda ayon sa listahan) ----
const GUARD_DEFS = [
  { key: 'L', name: 'EDWIN KARL LADIA', start: 22, end: 6, label: '10:00 PM - 6:00 AM' },
  { key: 'F', name: 'PATER FORBES', start: 14, end: 22, label: '2:00 PM - 10:00 PM' },
  { key: 'P', name: 'ROBERTO PALMA', start: 6, end: 14, label: '6:00 AM - 2:00 PM' },
];

// ---- DAILY COUNTS (Nov 17–24) — total visitors 220, deliveries 75 ----
const DAILY = [
  { day: 17, visitors: 25, deliveries: 9 },
  { day: 18, visitors: 28, deliveries: 8 },
  { day: 19, visitors: 30, deliveries: 10 },
  { day: 20, visitors: 32, deliveries: 11 },
  { day: 21, visitors: 35, deliveries: 13 },
  { day: 22, visitors: 27, deliveries: 10 },
  { day: 23, visitors: 23, deliveries: 7 },
  { day: 24, visitors: 20, deliveries: 7 },
];
// Hati ng grupo: singles at batch (2–3 tao). Ikot ng pattern.
const BATCH_PATTERN = [1, 2, 1, 1, 3, 1, 2, 1, 1, 1];
// Aling shift ang bawat grupo/delivery (P = Palma umaga, F = Forbes hapon, L = Ladia gabi)
const VSHIFT = ['P', 'F', 'P', 'F', 'P', 'L', 'F', 'P', 'F', 'L'];
const DSHIFT = ['P', 'F', 'P', 'F', 'P', 'F', 'L', 'P', 'F', 'P'];

const PURPOSES = ['Family visit', 'Tutor session', 'Friend visit', 'Visiting relatives', 'Home repair', 'Family gathering'];
const RIDERS = ['Lalamove Rider', 'J&T Express Rider', 'Shopee Express Rider', 'Grab Express Rider',
  'LBC Courier', 'Flash Express Rider', 'Ninja Van Rider'];
const PLATE_LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';
const plate = () => `${pick(PLATE_LETTERS)}${pick(PLATE_LETTERS)}${pick(PLATE_LETTERS)} ${randInt(1000, 9999)}`;

// ---- Bible-themed generators (deterministic) ----
const BIBLE_FIRST = ['Judith', 'Daniel', 'Esther', 'Ruth', 'Samuel', 'Isaiah', 'Noah', 'David', 'Solomon', 'Elijah',
  'Sarah', 'Rebecca', 'Rachel', 'Leah', 'Hannah', 'Miriam', 'Deborah', 'Naomi', 'Abigail', 'Mary',
  'Martha', 'Joanna', 'Lydia', 'Priscilla', 'Paul', 'Peter', 'John', 'James', 'Andrew', 'Thomas',
  'Philip', 'Matthew', 'Luke', 'Mark', 'Stephen', 'Timothy', 'Titus', 'Silas', 'Barnabas', 'Aaron',
  'Moses', 'Joshua', 'Caleb', 'Gideon', 'Jacob', 'Joseph', 'Benjamin', 'Levi', 'Judah', 'Simeon'];
const BIBLE_LAST = ['Canaan', 'Jordan', 'Hebron', 'Zion', 'Carmel', 'Tabor', 'Sinai', 'Nazareth', 'Galilee', 'Judea',
  'Samaria', 'Bethany', 'Jericho', 'Gilead', 'Sharon', 'Eden', 'Moriah', 'Horeb', 'Bashan', 'Shiloh',
  'Gibeon', 'Ramah', 'Ophir', 'Tarshish', 'Cana', 'Emmaus', 'Capernaum', 'Bethel', 'Magdala', 'Kedar'];
const visitorName = (n) => `${BIBLE_FIRST[(n * 7 + 3) % BIBLE_FIRST.length]} ${BIBLE_LAST[(n * 5 + 11) % BIBLE_LAST.length]}`;

// ---- Complaint + report samples ----
const COMP = [
  ['Visitor', 'Visitor refused to show ID', 'Unregistered visitor', 'Pending', null],
  ['Visitor', 'Visitor overstayed past curfew', 'Curfew violation', 'Acknowledged', 'Visitor was reminded of the 10 PM curfew.'],
  ['Guard', 'Guard was rude at the gate', 'Staff conduct', 'Acknowledged', 'Guard verbally reminded on proper conduct.'],
  ['Guard', 'Slow entry processing', 'Service delay', 'Resolved', 'Added a second lane during peak hours.'],
  ['Security', 'Broken CCTV near Block 3', 'CCTV / equipment', 'Pending', null],
  ['Security', 'Suspicious person loitering', 'Security concern', 'Resolved', 'Patrol increased; area cleared.'],
  ['HOA', 'Street light not working', 'Maintenance', 'Acknowledged', 'Maintenance request scheduled.'],
  ['HOA', 'Garbage not collected on time', 'Sanitation', 'Resolved', 'Collection schedule corrected.'],
  ['Visitor', 'Delivery rider used wrong gate', 'Gate misuse', 'Resolved', 'Rider redirected to the delivery gate.'],
  ['Security', 'Tailgating vehicle at entry', 'Security concern', 'Pending', null],
  ['HOA', 'Clogged drainage after rain', 'Maintenance', 'Acknowledged', 'Drainage cleaning scheduled.'],
  ['Guard', 'No guard at gate during shift', 'Staffing', 'Resolved', 'Shift coverage reviewed and fixed.'],
  ['Visitor', 'Unverified contractor entered', 'Unregistered visitor', 'Acknowledged', 'Contractor list now required.'],
  ['Security', 'Perimeter fence damaged', 'Security concern', 'Pending', null],
  ['HOA', 'Noise complaint from event', 'Noise', 'Resolved', 'Homeowner advised on noise policy.'],
  ['Visitor', 'Visitor parked blocking driveway', 'Parking', 'Resolved', 'Visitor asked to transfer; towing policy shared.'],
  ['Guard', 'Logbook entry missing', 'Record keeping', 'Acknowledged', 'Digital log reinforced.'],
  ['Security', 'Gate left open at night', 'Security concern', 'Resolved', 'Night checklist updated.'],
];
const REP = [
  ['Security Concern', 'Suspicious vehicle', 'Main Gate', 'Unregistered vehicle circled the block twice.', 'Open'],
  ['Small Problem', 'Barrier malfunction', 'Gate 1', 'Boom barrier stuck halfway for 10 minutes.', 'Acknowledged'],
  ['Incident', 'Minor vehicle scratch', 'Parking Area', 'Two vehicles brushed while entering.', 'Resolved'],
  ['Security Concern', 'Tailgating attempt', 'Main Gate', 'Motorcycle tried to follow a resident in.', 'Open'],
  ['Small Problem', 'Flickering gate light', 'Gate 1', 'Entry light flickers at night.', 'Acknowledged'],
  ['Incident', 'Lost-and-found item', 'Guard House', 'Wallet turned over by a visitor.', 'Resolved'],
  ['Security Concern', 'Unattended package', 'Delivery Lane', 'Package left without a recipient.', 'Open'],
  ['Small Problem', 'Intercom static', 'Main Gate', 'Hard to hear residents on the intercom.', 'Acknowledged'],
  ['Incident', 'Slip near wet floor', 'Guard House', 'Visitor slipped; no injury.', 'Resolved'],
  ['Security Concern', 'Fence gap spotted', 'Perimeter', 'Small gap near Block 7 fence.', 'Open'],
  ['Small Problem', 'Logbook pen out', 'Gate 1', 'Backup supplies requested.', 'Resolved'],
  ['Incident', 'Noise disturbance', 'Clubhouse', 'Late event ran past allowed hours.', 'Acknowledged'],
];

// ---- Flexible insert/columns (iwas "unknown column") ----
const _colCache = {};
async function tableCols(table) {
  if (_colCache[table]) return _colCache[table];
  try { const [cols] = await pool.query(`SHOW COLUMNS FROM ${table}`); _colCache[table] = cols.map((c) => c.Field); }
  catch (e) { _colCache[table] = []; }
  return _colCache[table];
}
async function insertFlexible(table, data) {
  const names = await tableCols(table);
  const keys = Object.keys(data).filter((k) => names.includes(k));
  if (!keys.length) return false;
  await pool.query(`INSERT INTO ${table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`, keys.map((k) => data[k]));
  return true;
}

// ---- Hanapin ang tatlong guard sa database ----
async function findGuards() {
  const [rows] = await pool.query('SELECT * FROM Guards');
  const nameOf = (g) => String(g.full_name ?? g.guard_name ?? g.name ?? '').trim().toUpperCase();
  const out = {};
  for (const def of GUARD_DEFS) {
    const g = rows.find((r) => nameOf(r) === def.name);
    if (!g) throw new Error(`Walang guard na "${def.name}" sa Guards table. Available: ${rows.map(nameOf).join(', ')}`);
    out[def.key] = { guardId: g.guard_id, gateId: g.gate_id || 1, def };
  }
  return out;
}

// Itakda ang shift ng guard (shift_start/shift_end at schedule string, kung meron sa table)
async function setGuardShift(guardId, def) {
  const cols = await tableCols('Guards');
  const sets = [], vals = [];
  const st = `${pad2(def.start)}:00:00`, en = `${pad2(def.end)}:00:00`;
  if (cols.includes('shift_start')) { sets.push('shift_start = ?'); vals.push(st); }
  if (cols.includes('shift_end')) { sets.push('shift_end = ?'); vals.push(en); }
  if (cols.includes('shift_schedule')) { sets.push('shift_schedule = ?'); vals.push(def.label); }
  if (cols.includes('schedule')) { sets.push('schedule = ?'); vals.push(def.label); }
  if (sets.length) await pool.query(`UPDATE Guards SET ${sets.join(', ')} WHERE guard_id = ?`, [...vals, guardId]);
}

// Ginagawang UTC-based na Date ang time_in (string man o Date object galing sa driver)
function wallToDate(raw) {
  if (raw instanceof Date) return new Date(Date.UTC(raw.getFullYear(), raw.getMonth(), raw.getDate(), raw.getHours(), raw.getMinutes(), raw.getSeconds()));
  return new Date(String(raw).replace(' ', 'T') + 'Z');
}

async function cleanup(guardMap) {
  const guardIds = Object.values(guardMap).map((g) => g.guardId);
  const defById = Object.fromEntries(Object.values(guardMap).map((g) => [g.guardId, g.def]));
  console.log('🧹 Cleaning previous demo residents + their data (admin untouched)...');
  const [users] = await pool.query(
    `SELECT user_id FROM Users WHERE username IN (${RESIDENT_USERS.map(() => '?').join(',')})`,
    RESIDENT_USERS
  );
  const userIds = users.map((u) => u.user_id);
  if (userIds.length) {
    const inU = userIds.map(() => '?').join(',');
    const [resi] = await pool.query(`SELECT resident_id FROM Residents WHERE user_id IN (${inU})`, userIds);
    const resIds = resi.map((r) => r.resident_id);
    if (resIds.length) {
      const inR = resIds.map(() => '?').join(',');
      const [regs] = await pool.query(`SELECT registration_id FROM VisitorRegistrations WHERE resident_id IN (${inR})`, resIds);
      const regIds = regs.map((r) => r.registration_id);
      try { await pool.query(`DELETE FROM Complaints WHERE resident_id IN (${inR})`, resIds); } catch (e) {}
      try { await pool.query(`DELETE FROM GatePickups WHERE resident_id IN (${inR})`, resIds); } catch (e) {}
      await pool.query(`DELETE FROM VisitorTransactions WHERE resident_id IN (${inR})`, resIds);
      if (regIds.length) {
        const inReg = regIds.map(() => '?').join(',');
        await pool.query(`DELETE FROM VisitorRegistrationDetails WHERE registration_id IN (${inReg})`, regIds);
        await pool.query(`DELETE FROM VisitorRegistrations WHERE registration_id IN (${inReg})`, regIds);
      }
    }
    await pool.query(`DELETE FROM Residents WHERE user_id IN (${inU})`, userIds);
    await pool.query(`DELETE FROM Users WHERE user_id IN (${inU})`, userIds);
  }
  // Lumang guard shift logs ng tatlong guard sa seeded window lang (Nov 16–26)
  try {
    await pool.query(
      `DELETE FROM GuardShifts WHERE guard_id IN (?) AND time_in >= ? AND time_in < ?`,
      [guardIds, `${YEAR}-11-16 00:00:00`, `${YEAR}-11-27 00:00:00`]
    );
  } catch (e) { console.warn('   (GuardShifts cleanup skipped:', e.message, ')'); }
  // Isara ang lahat ng BUKAS pang shift ng tatlong guard (halimbawa galing sa naunang login/test),
  // ilagay ang time out sa oras ng shift end nila pagkatapos ng time in.
  try {
    const [open] = await pool.query(
      `SELECT shift_id, guard_id, time_in FROM GuardShifts WHERE guard_id IN (?) AND time_out IS NULL`, [guardIds]
    );
    for (const row of open) {
      const def = defById[row.guard_id];
      if (!def) continue;
      const tin = wallToDate(row.time_in);
      let end = Date.UTC(tin.getUTCFullYear(), tin.getUTCMonth(), tin.getUTCDate(), def.end, 0);
      if (end <= tin.getTime()) end += 24 * 60 * 60 * 1000;
      const shiftMs = ((def.end - def.start + 24) % 24) * 3600000;   // haba ng shift (oras)
      if (end - tin.getTime() > shiftMs) end = tin.getTime() + shiftMs; // hindi lalampas sa haba ng shift
      const ended = new Date(end + randInt(1, 12) * 60000);
      await pool.query(`UPDATE GuardShifts SET time_out = ? WHERE shift_id = ?`, [fmt(ended), row.shift_id]);
    }
    if (open.length) console.log(`   Closed ${open.length} open guard shift(s) left from earlier logins.`);
  } catch (e) { console.warn('   (open GuardShifts close skipped:', e.message, ')'); }
  // Tanggalin lang ang dating seeded guard reports (exact description match)
  try {
    const descs = REP.map((r) => r[3]);
    await pool.query(`DELETE FROM GuardReports WHERE description IN (${descs.map(() => '?').join(',')})`, descs);
  } catch (e) {}
}

async function seed() {
  try {
    const guardMap = await findGuards();
    const guardIds = Object.values(guardMap).map((g) => g.guardId);
    console.log('👮 Guards:', Object.values(guardMap).map((g) => `${g.def.name} (${g.def.label})`).join(' | '));

    await cleanup(guardMap);
    for (const g of Object.values(guardMap)) await setGuardShift(g.guardId, g.def);

    // ---- RESIDENTS (500) ----
    const residentPw = await bcrypt.hash('resident123', 10);
    console.log(`🌱 Seeding ${RESIDENT_COUNT} residents...`);
    const residentIds = [];
    for (let i = 0; i < RESIDENT_COUNT; i++) {
      const r = RESIDENTS[i];
      const [u] = await pool.query(`INSERT INTO Users (role_id, username, password_hash) VALUES (3, ?, ?)`, [RESIDENT_USERS[i], residentPw]);
      const [res] = await pool.query(
        `INSERT INTO Residents (user_id, full_name, unit_address, phone_number, email) VALUES (?, ?, ?, ?, ?)`,
        [u.insertId, r.name, r.address, encPhone(r.phone), r.email]
      );
      residentIds.push(res.insertId);
    }

    // ---- GUARD SHIFT INSTANCES (time in / time out) ----
    const instances = new Map(); // key: `${guardKey}|${startDay}`
    function getInst(key, day) {
      const k = `${key}|${day}`;
      if (!instances.has(k)) {
        const g = guardMap[key];
        const def = g.def;
        instances.set(k, {
          key, day, guardId: g.guardId, gateId: g.gateId, def,
          winStart: makeDate(day, def.start, 0),
          winEnd: makeDate(day + (def.end <= def.start ? 1 : 0), def.end, 0),
          firstIn: null, lastOut: null, open: false,
        });
      }
      return instances.get(k);
    }
    // Ibigay ang entry/exit na nasa loob ng shift. Ladia (gabi) ay may entry sa 22–23 ng araw (shift ng araw),
    // o sa 00–05 ng araw (tail ng shift kagabi).
    function pickSlot(key, day) {
      const def = guardMap[key].def;
      let instDay = day, h;
      if (key === 'L') {
        const tail = rnd() < 0.5;
        if (tail) { h = randInt(22, 23); } else { instDay = day - 1; h = randInt(0, 5); }
      } else {
        h = randInt(def.start, def.end - 1);
      }
      const inst = getInst(key, instDay);
      let entry = makeDate(day, h, randInt(0, 59));
      if (entry < addMin(inst.winStart, 5)) entry = addMin(inst.winStart, 5);
      const latestEntry = addMin(inst.winEnd, -40);
      if (entry > latestEntry) entry = latestEntry;
      const dur = randInt(20, 100);
      let exit = addMin(entry, dur);
      const latestExit = addMin(inst.winEnd, -5);
      if (exit > latestExit) exit = latestExit;
      return track(inst, entry, exit);
    }
    // Bawat miyembro ng batch: sariling oras ng pagpasok (0–4 min pagkatapos) at sariling tagal
    function memberSlot(slot) {
      const inst = slot.inst;
      const latestEntry = addMin(inst.winEnd, -40);
      let entry = addMin(slot.entry, randInt(0, 4));
      if (entry > latestEntry) entry = addMin(slot.entry, -randInt(1, 4));
      let exit = addMin(entry, randInt(20, 100));
      const latestExit = addMin(inst.winEnd, -5);
      if (exit > latestExit) exit = addMin(latestExit, -randInt(0, 10));
      return track(inst, entry, exit);
    }
    function track(inst, entry, exit) {
      if (!inst.firstIn || entry < inst.firstIn) inst.firstIn = entry;
      if (!inst.lastOut || exit > inst.lastOut) inst.lastOut = exit;
      return { inst, entry, exit };
    }
    // Tiyakin na may shift record ang bawat guard kada araw (kahit walang bisita)
    for (const { day } of DAILY) for (const k of ['L', 'F', 'P']) getInst(k, day);

    // ---- VISITS + DELIVERIES (Nov 17–24) ----
    let vCount = 0, dCount = 0, batchSeq = 0, pIdx = 0, nameIdx = 0;
    const vPass = () => `V-${pad(++vCount)}`;
    const dPass = () => `D-${pad(++dCount)}`;
    const resFor = () => residentIds[(pIdx++ * 37 + 11) % residentIds.length];
    const perDay = {};
    let guardCount = {};

    async function insertTx({ resId, slot, regId, arrivalId, name, vtype, purposeTxt, plateNo, pass }) {
      const { inst, entry, exit } = slot;
      guardCount[inst.key] = (guardCount[inst.key] || 0) + 1;
      await pool.query(
        `INSERT INTO VisitorTransactions
          (resident_id, guard_id, exit_guard_id, gate_id, registration_id, arrival_id, visitor_name, visitor_type, purpose, plate_number, pass_number, entry_time, exit_time, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Completed')`,
        [resId, inst.guardId, inst.guardId, inst.gateId, regId, arrivalId, name.toUpperCase(), vtype, purposeTxt,
         plateNo, pass, fmt(entry), fmt(exit)]
      );
    }

    async function seedSingle(resId, slot, day) {
      const name = visitorName(nameIdx++);
      const purposeTxt = pick(PURPOSES);
      const [reg] = await pool.query(
        `INSERT INTO VisitorRegistrations (resident_id, registration_type, order_id, purpose, expected_date, status)
         VALUES (?, 'Single', NULL, ?, ?, 'Departed')`, [resId, purposeTxt, dateOnly(slot.entry)]
      );
      await pool.query(`INSERT INTO VisitorRegistrationDetails (registration_id, visitor_name) VALUES (?, ?)`, [reg.insertId, name]);
      await insertTx({ resId, slot, regId: reg.insertId, arrivalId: null, name, vtype: 'Visitor', purposeTxt, plateNo: null, pass: vPass() });
    }

    async function seedBatch(resId, size, slot) {
      batchSeq++;
      const purposeTxt = pick(PURPOSES);
      const [reg] = await pool.query(
        `INSERT INTO VisitorRegistrations (resident_id, registration_type, batch_name, purpose, expected_date, status)
         VALUES (?, 'Batch', ?, ?, ?, 'Departed')`, [resId, String(700 + batchSeq), purposeTxt, dateOnly(slot.entry)]
      );
      const names = [];
      for (let m = 0; m < size; m++) names.push(visitorName(nameIdx++));
      for (const n of names) await pool.query(`INSERT INTO VisitorRegistrationDetails (registration_id, visitor_name) VALUES (?, ?)`, [reg.insertId, n]);
      const [arr] = await pool.query(`INSERT INTO Arrivals () VALUES ()`);
      const used = new Set();
      for (const n of names) {
        const ms = memberSlot(slot);
        while (used.has(fmt(ms.entry) + fmt(ms.exit))) ms.exit = addMin(ms.exit, 1);
        used.add(fmt(ms.entry) + fmt(ms.exit));
        await insertTx({ resId, slot: ms, regId: reg.insertId, arrivalId: arr.insertId, name: n, vtype: 'Visitor', purposeTxt, plateNo: null, pass: vPass() });
      }
      return names.length;
    }

    async function seedDelivery(resId, slot, day) {
      const rider = RIDERS[dCount % RIDERS.length];
      const purposeTxt = 'Package delivery';
      const [reg] = await pool.query(
        `INSERT INTO VisitorRegistrations (resident_id, registration_type, order_id, purpose, expected_date, status)
         VALUES (?, 'Delivery', ?, ?, ?, 'Departed')`,
        [resId, `PH-${YEAR}${pad2(MONTH)}${pad2(day)}-${dCount + 1}`, purposeTxt, dateOnly(slot.entry)]
      );
      await pool.query(`INSERT INTO VisitorRegistrationDetails (registration_id, visitor_name) VALUES (?, ?)`, [reg.insertId, rider]);
      await insertTx({ resId, slot, regId: reg.insertId, arrivalId: null, name: rider, vtype: 'Delivery', purposeTxt, plateNo: plate(), pass: dPass() });
    }

    for (const { day, visitors, deliveries } of DAILY) {
      perDay[day] = { visitors: 0, batches: 0, singles: 0, deliveries: 0 };
      let remain = visitors, gi = 0;
      while (remain > 0) {
        const size = Math.min(BATCH_PATTERN[gi % BATCH_PATTERN.length], remain);
        const key = VSHIFT[gi % VSHIFT.length];
        gi++; remain -= size;
        const resId = resFor();
        const slot = pickSlot(key, day);
        if (size >= 2) { await seedBatch(resId, size, slot); perDay[day].batches++; }
        else { await seedSingle(resId, slot, day); perDay[day].singles++; }
        perDay[day].visitors += size;
      }
      for (let j = 0; j < deliveries; j++) {
        const key = DSHIFT[j % DSHIFT.length];
        const slot = pickSlot(key, day);
        await seedDelivery(resFor(), slot, day);
        perDay[day].deliveries++;
      }
    }

    // ---- GUARD SHIFT LOGS (time in / time out) ----
    const gsCols = await tableCols('GuardShifts');
    if (!gsCols.length) console.warn('⚠️ GuardShifts table hindi nahanap — walang time in/out na na-seed.');
    let gsCount = 0;
    for (const inst of [...instances.values()].sort((a, b) => a.winStart - b.winStart)) {
      const timeIn = addMin(inst.winStart, -randInt(3, 12));                // log in ilang minuto bago mag-shift
      let timeOutD = addMin(inst.winEnd, randInt(1, 12));                   // log out pagkatapos ng shift
      if (inst.lastOut && timeOutD < addMin(inst.lastOut, 4)) timeOutD = addMin(inst.lastOut, randInt(4, 12));
      const timeOut = fmt(timeOutD);
      if (await insertFlexible('GuardShifts', { guard_id: inst.guardId, time_in: fmt(timeIn), time_out: timeOut })) gsCount++;
    }

    // ---- COMPLAINTS (Nov 3–26) ----
    console.log('🌱 Seeding complaints...');
    let compOk = 0;
    for (let i = 0; i < COMP.length; i++) {
      const [category, subject, ctype, status, resolution] = COMP[i];
      const day = dayFrom(i * 3 + 1);
      try {
        if (await insertFlexible('Complaints', {
          resident_id: residentIds[(i * 7) % residentIds.length],
          category, subject, complaint_type: ctype, description: subject + '.',
          incident_date: dateISO(day), status, resolution, blocklist: 0,
          created_at: dt(day, 10, 0),
        })) compOk++;
      } catch (e) { if (i === 0) console.warn('   (Complaints skipped:', e.message, ')'); }
    }

    // ---- GUARD REPORTS (Nov 3–26) ----
    console.log('🌱 Seeding guard reports...');
    let repOk = 0;
    for (let i = 0; i < REP.length; i++) {
      const [category, rtype, location, description, status] = REP[i];
      const day = dayFrom(i * 4 + 2);
      try {
        if (await insertFlexible('GuardReports', {
          guard_id: guardIds[i % guardIds.length], category, report_type: rtype, location, description, status,
          created_at: dt(day, 20, 0),
        })) repOk++;
      } catch (e) { if (i === 0) console.warn('   (GuardReports skipped:', e.message, ')'); }
    }

    console.log('✅ Seeding complete!');
    console.log(`   Residents : ${RESIDENT_COUNT}  (resident1..resident${RESIDENT_COUNT} / resident123)`);
    console.log('   Per day (Nov 17–24):');
    console.log('   Date   Visitors  Batches  Singles  Deliveries');
    for (const { day } of DAILY) {
      const p = perDay[day];
      console.log(`   Nov ${day}  ${String(p.visitors).padStart(8)}  ${String(p.batches).padStart(7)}  ${String(p.singles).padStart(7)}  ${String(p.deliveries).padStart(10)}`);
    }
    const tot = Object.values(perDay).reduce((a, p) => ({ v: a.v + p.visitors, d: a.d + p.deliveries }), { v: 0, d: 0 });
    console.log(`   Total   ${tot.v} visitors, ${tot.d} deliveries`);
    console.log(`   Guard shift logs: ${gsCount}   Entries per guard: ${JSON.stringify(guardCount)}`);
    console.log(`   Complaints: ${compOk}   Guard reports: ${repOk}`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
    process.exit(1);
  }
}

seed();