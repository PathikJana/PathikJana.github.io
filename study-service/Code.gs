/**
 * Study material for signed-in students.
 * This program belongs in a Google Sheet: Extensions > Apps Script.
 * It runs in the teacher's own Google account. The notes stay private in Google Drive.
 *
 * Sheets: Students (who may read), Log (who did what, and when), Summary, Subjects (the Drive folders), Settings.
 */
var HOURS = 12;          // a student stays signed in for this long
var LIST_MINUTES = 10;   // new files appear in the list after this time at the latest
var MAX_MB = 30;         // largest file that can be shown

// ---------- menu and first setup ----------
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Study material')
    .addItem('1. Set up this sheet', 'setup')
    .addItem('2. Check the settings', 'check')
    .addSeparator()
    .addItem('Approve everybody who is waiting', 'approveAll')
    .addItem('Show new files now', 'forgetList')
    .addItem('Sign everybody out', 'signOutAll')
    .addToUi();
}

var HEADS = {
  Students: ['E-mail', 'Name', 'Roll number', 'Class', 'Status', 'Asked on', 'Google number'],
  Log: ['Time', 'E-mail', 'Name', 'Class', 'What', 'Subject', 'Note'],
  Subjects: ['Subject', 'Link of the Drive folder', 'Classes that may read it (comma between them; All = everybody; empty = nobody)'],
  Settings: ['Setting', 'Value']
};

function setup() {
  var book = SpreadsheetApp.getActive();
  Object.keys(HEADS).forEach(function (name) {
    var s = book.getSheetByName(name) || book.insertSheet(name);
    if (s.getLastRow() === 0) {
      s.appendRow(HEADS[name]);
      s.getRange(1, 1, 1, HEADS[name].length).setFontWeight('bold').setBackground('#0c4650').setFontColor('#ffffff');
      s.setFrozenRows(1);
    }
  });
  var st = book.getSheetByName('Students');
  st.getRange(2, 5, 998, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Approved', 'Waiting', 'Blocked'], true).build());
  refresh();
  var set = book.getSheetByName('Settings');
  if (set.getLastRow() === 1) {
    set.appendRow(['Client ID', '']);
    set.appendRow(['New students may ask for access', 'yes']);
  }
  book.getSheetByName('Log').getRange('A2:A').setNumberFormat('dd mmm yyyy, hh:mm');
  if (!book.getSheetByName('Summary')) {
    var u = book.insertSheet('Summary');
    u.getRange('A1').setValue('Students, the latest first').setFontWeight('bold');
    u.getRange('G1').setValue('Notes, the most opened first').setFontWeight('bold');
    u.getRange('A2').setFormula('=IFERROR(QUERY(Log!A2:G,"select B, C, D, count(A), max(A) where E = \'Opened\' group by B, C, D order by max(A) desc label B \'E-mail\', C \'Name\', D \'Class\', count(A) \'Notes opened\', max(A) \'Last time\' format max(A) \'dd mmm yyyy, hh:mm\'"),"Nobody has opened a note yet.")');
    u.getRange('G2').setFormula('=IFERROR(QUERY(Log!A2:G,"select F, G, count(A), max(A) where E = \'Opened\' group by F, G order by count(A) desc label F \'Subject\', G \'Note\', count(A) \'Times opened\', max(A) \'Last time\' format max(A) \'dd mmm yyyy, hh:mm\'"),"")');
  }
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SECRET')) p.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  book.toast('The sheets are ready. Now fill in Settings and Subjects.');
}

/** Brings the heading of Subjects and the list of classes in Students up to date. */
function refresh() {
  sheet('Subjects').getRange(1, 3).setValue(HEADS.Subjects[2]);
  var list = classes(), r = sheet('Students').getRange(2, 4, 998, 1);
  if (list.length) r.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(list, true).setAllowInvalid(true).build());
}

function check() {
  refresh();
  var out = [];
  out.push(setting('Client ID').indexOf('.apps.googleusercontent.com') > 0 ? 'Client ID: filled in.' : 'Client ID: MISSING or not complete (sheet Settings).');
  var subs = subjects();
  if (!subs.length) out.push('Subjects: NONE yet (sheet Subjects).');
  subs.forEach(function (s) {
    try { DriveApp.getFolderById(s.id); out.push(s.name + ': folder found. ' + (s.groups.indexOf('all') >= 0 ? 'EVERYBODY may read it.' : s.groups.length ? 'For: ' + s.labels.join(', ') + '.' : 'NOBODY may read it: write the classes in column C.')); } catch (e) { out.push(s.name + ': the folder CANNOT be opened. Check the link.'); }
  });
  forgetList();
  var files = library(); out.push('Files found: ' + files.length + '.');
  var n = sheet('Students').getLastRow() - 1, known = classes().map(tidyClass), lost = [];
  if (n > 0) sheet('Students').getRange(2, 1, n, 5).getValues().forEach(function (v) {
    if (v[0] && v[4] !== 'Blocked' && !groupsOf(v[3]).some(function (g) { return known.indexOf(g) >= 0; })) lost.push((v[1] || v[0]) + ' (' + (v[3] || 'no class') + ')');
  });
  if (lost.length) out.push('Students whose class is not in the sheet Subjects: ' + lost.slice(0, 15).join(', ') + (lost.length > 15 ? ' and ' + (lost.length - 15) + ' more' : '') + '. Choose their class in the sheet Students.');
  SpreadsheetApp.getUi().alert(out.join('\n'));
}

function approveAll() {
  var s = sheet('Students'), n = s.getLastRow() - 1, k = 0; if (n < 1) return;
  var r = s.getRange(2, 5, n, 1), v = r.getValues();
  v.forEach(function (x) { if (x[0] === 'Waiting') { x[0] = 'Approved'; k++; } });
  r.setValues(v); SpreadsheetApp.getActive().toast(k + ' approved.');
}
function signOutAll() { PropertiesService.getScriptProperties().setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid()); SpreadsheetApp.getActive().toast('Everybody has to sign in again.'); }
function forgetList() { CacheService.getScriptCache().remove('library'); }

// ---------- answers to the website ----------
function doGet() { return say({ ok: true, text: 'The study material service is running.' }); }

function doPost(e) {
  try {
    var q = JSON.parse(e.postData.contents);
    if (q.action === 'login') return say(login(q));
    var who = session(q.session);
    if (!who) return say({ ok: false, code: 'signin', text: 'Please sign in again.' });
    if (q.action === 'ask') return say(ask(who, q));
    var me = student(who.email);
    if (!me || me.status !== 'Approved' || (me.sub && me.sub !== who.sub)) return say(state(me, who));
    if (q.action === 'list') return say({ ok: true, files: allowed(me).map(publicFile) });
    if (q.action === 'open') return say(open(me, q.id));
    return say({ ok: false, code: 'unknown', text: 'Unknown request.' });
  } catch (err) {
    console.error(err && err.stack || err);
    return say({ ok: false, code: 'error', text: 'Something went wrong. Please try again in a minute.' });
  }
}
function say(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function login(q) {
  var t = readGoogleToken(String(q.credential || ''));
  if (!t) return { ok: false, code: 'signin', text: 'Google did not confirm this sign-in. Please try again.' };
  var who = { email: String(t.email).toLowerCase(), sub: String(t.sub), name: String(t.name || '') }, me = student(who.email);
  if (me && !me.sub) { sheet('Students').getRange(me.row, 7).setValue("'" + who.sub); me.sub = who.sub; if (!me.name) { sheet('Students').getRange(me.row, 2).setValue(safe(who.name)); me.name = who.name; } }
  log(who.email, me ? me.name : who.name, me ? me.group : '', me && me.status === 'Approved' ? 'Signed in' : 'Tried to sign in', '', '');
  var a = state(me, who); a.session = makeSession(who); a.email = who.email; a.name = me && me.name || who.name; return a;
}

function state(me, who) {
  if (me && me.sub && who && me.sub !== who.sub) return { ok: false, code: 'blocked', text: 'This e-mail address belongs to another Google account. Please write to your teacher.' };
  if (!me) return String(setting('New students may ask for access')).toLowerCase() === 'yes'
    ? { ok: false, code: 'ask', text: 'You are not on the list yet.', classes: classes() }
    : { ok: false, code: 'closed', text: 'You are not on the list of students. Please write to your teacher.' };
  if (me.status === 'Approved') return { ok: true, code: 'approved' };
  if (me.status === 'Blocked') return { ok: false, code: 'blocked', text: 'This account has no access. Please write to your teacher.' };
  return { ok: false, code: 'waiting', text: 'Your request has been sent. Your teacher has to approve it.' };
}

function ask(who, q) {
  var me = student(who.email); if (me) return state(me, who);
  if (state(null).code !== 'ask') return state(null);
  var name = short(q.name, 80), roll = short(q.roll, 40), group = short(q.group, 60);
  if (!name || !roll || !group) return { ok: false, code: 'ask', text: 'Please fill in all three fields.', classes: classes() };
  var list = classes(); if (list.length) {
    group = list.filter(function (c) { return tidyClass(c) === tidyClass(group); })[0];
    if (!group) return { ok: false, code: 'ask', text: 'Please choose your class from the list.', classes: list };
  }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { if (!student(who.email)) sheet('Students').appendRow([who.email, safe(name), safe(roll), safe(group), 'Waiting', new Date(), "'" + who.sub]); SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
  log(who.email, name, group, 'Asked for access', '', '');
  return state(student(who.email), who);
}

function open(me, id) {
  var f = allowed(me).filter(function (x) { return x.id === id; })[0];
  if (!f) { log(me.email, me.name, me.group, 'Refused', '', String(id || '').slice(0, 60)); return { ok: false, code: 'missing', text: 'This note is not available.' }; }
  var file = DriveApp.getFileById(f.id);
  if (f.kind !== 'google' && file.getSize() > MAX_MB * 1048576) return { ok: false, code: 'large', text: 'This file is larger than ' + MAX_MB + ' MB and cannot be shown here. Please tell your teacher.' };
  var blob = f.kind === 'google' ? file.getAs('application/pdf') : file.getBlob();
  log(me.email, me.name, me.group, 'Opened', f.subject, f.name);
  return { ok: true, name: f.name, type: f.kind === 'google' ? 'application/pdf' : f.mime, data: Utilities.base64Encode(blob.getBytes()) };
}

// ---------- the notes ----------
function subjects() {
  var s = sheet('Subjects'), n = s.getLastRow() - 1; if (n < 1) return [];
  return s.getRange(2, 1, n, 3).getValues().map(function (r) {
    var m = String(r[1]).match(/[-\w]{25,}/);
    return { name: String(r[0]).trim(), id: m ? m[0] : '', groups: groupsOf(r[2]), labels: String(r[2]).split(',').map(function (x) { return x.trim(); }).filter(tidyClass) };
  }).filter(function (x) { return x.name && x.id; });
}
/** All classes named in the sheet Subjects, each once. */
function classes() {
  var seen = {}, out = [];
  subjects().forEach(function (s) { s.labels.forEach(function (c) { var t = tidyClass(c); if (t !== 'all' && !seen[t]) { seen[t] = 1; out.push(c); } }); });
  return out.sort(function (a, b) { return a.localeCompare(b, undefined, { numeric: true }); });
}
function groupsOf(x) { return String(x).split(',').map(tidyClass).filter(String); }
/** "B.Sc. Semester-III", "BSc Sem 3" and "bsc sem3" are the same class. */
function tidyClass(x) {
  var roman = { i: '1', ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8' };
  var words = String(x).toLowerCase().replace(/\./g, '').replace(/semester/g, 'sem').match(/[\p{L}\p{M}]+|\p{N}+/gu) || [];
  return words.map(function (w) { return roman[w] || w; }).join(' ');
}
function library() {
  // The list of files is kept for some minutes. The classes are always read fresh, and a changed sheet Subjects counts at once.
  var subs = subjects(), key = subs.map(function (s) { return s.name + '>' + s.id; }).join('|'), box = CacheService.getScriptCache(), had = JSON.parse(box.get('library') || 'null');
  var fresh = function (list) { list.forEach(function (f) { f.groups = subs[f.row].groups; }); return list; };
  if (had && had.key === key) return fresh(had.files);
  var out = [];
  subs.forEach(function (s, i) { s.row = i; try { walk(DriveApp.getFolderById(s.id), s, '', 0, out); } catch (e) { console.warn('Folder of ' + s.name + ': ' + e); } });
  out.sort(function (a, b) { return a.part.localeCompare(b.part) || a.name.localeCompare(b.name, undefined, { numeric: true }); });
  try { box.put('library', JSON.stringify({ key: key, files: out }), LIST_MINUTES * 60); } catch (e) {} // a very long list is simply read again
  return fresh(out);
}
var KINDS = { 'application/pdf': 'pdf', 'image/jpeg': 'image', 'image/png': 'image', 'image/webp': 'image', 'application/vnd.google-apps.document': 'google', 'application/vnd.google-apps.presentation': 'google', 'application/vnd.google-apps.spreadsheet': 'google' };
function walk(folder, s, part, depth, out) {
  var it = folder.getFiles();
  while (it.hasNext()) { var f = it.next(), k = KINDS[f.getMimeType()]; if (k) out.push({ id: f.getId(), name: f.getName(), subject: s.name, part: part, kind: k, mime: f.getMimeType(), date: f.getLastUpdated().getTime(), row: s.row }); }
  if (depth < 4) { var d = folder.getFolders(); while (d.hasNext()) { var g = d.next(); walk(g, s, part ? part + ' / ' + g.getName() : g.getName(), depth + 1, out); } }
}
/** Only the notes of the student's own class. A subject without a class is shown to nobody. */
function allowed(me) {
  var mine = groupsOf(me.group).filter(function (g) { return g !== 'all'; });
  return library().filter(function (f) { return f.groups.indexOf('all') >= 0 || f.groups.some(function (g) { return mine.indexOf(g) >= 0; }); });
}
function publicFile(f) { return { id: f.id, name: f.name.replace(/\.(pdf|jpe?g|png|webp)$/i, ''), subject: f.subject, part: f.part, date: f.date }; }

// ---------- the sheets ----------
function sheet(name) { return SpreadsheetApp.getActive().getSheetByName(name); }
function setting(name) { var v = sheet('Settings').getDataRange().getValues().filter(function (r) { return r[0] === name; })[0]; return v ? String(v[1]).trim() : ''; }
function student(email) {
  var s = sheet('Students'), n = s.getLastRow() - 1; if (n < 1) return null;
  var v = s.getRange(2, 1, n, 7).getValues();
  for (var i = 0; i < n; i++) if (tidy(v[i][0]) === email) return { row: i + 2, email: email, name: String(v[i][1]), roll: String(v[i][2]), group: String(v[i][3]), status: String(v[i][4]), sub: String(v[i][6]).replace(/^'/, '') };
  return null;
}
function log(email, name, group, what, subject, note) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { sheet('Log').appendRow([new Date(), safe(email), safe(name), safe(group), what, safe(subject), safe(note)]); SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
}
function tidy(x) { return String(x).trim().toLowerCase(); }
function short(x, n) { return String(x || '').replace(/\s+/g, ' ').trim().slice(0, n); }
function safe(x) { x = String(x); return /^[=+\-@\t\r]/.test(x) ? "'" + x : x; } // a name must never become a formula

// ---------- sign-in ----------
function pad(s) { while (s.length % 4) s += '='; return s; }
function bytes64(s) { return Utilities.base64DecodeWebSafe(pad(s)); }
function text64(s) { return Utilities.newBlob(bytes64(s)).getDataAsString('UTF-8'); }
function web64(b) { return Utilities.base64EncodeWebSafe(b).replace(/=+$/, ''); }
function hex(b) { return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join(''); }

/** Checks the signature, the receiver, the sender and the time of a Google ID token. Returns its content, or null. */
function readGoogleToken(jwt) {
  var part = jwt.split('.'); if (part.length !== 3) return null;
  var head, body; try { head = JSON.parse(text64(part[0])); body = JSON.parse(text64(part[1])); } catch (e) { return null; }
  if (head.alg !== 'RS256') return null;
  var key = googleKey(head.kid); if (!key) return null;
  var size = key.n.length, sig = hex(bytes64(part[2])); if (sig.length !== size) return null;
  var n = BigInt('0x' + key.n), x = BigInt('0x' + sig), r = x; if (x >= n) return null;
  for (var i = 0; i < 16; i++) r = r * r % n; r = r * x % n; // x to the power of 65537
  var got = r.toString(16); while (got.length < size) got = '0' + got;
  var end = '003031300d060960864801650304020105000420' + hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, part[0] + '.' + part[1], Utilities.Charset.US_ASCII));
  var want = '0001' + new Array(size - 4 - end.length + 1).join('f') + end;
  if (got !== want) return null;
  var now = Date.now() / 1000, client = setting('Client ID');
  if (!client || body.aud !== client) return null;
  if (body.iss !== 'https://accounts.google.com' && body.iss !== 'accounts.google.com') return null;
  if (!(body.exp > now) || body.iat > now + 300 || !body.email || body.email_verified !== true || !body.sub) return null;
  return body;
}
function googleKey(kid) {
  var box = CacheService.getScriptCache(), had = box.get('keys'), all = had ? JSON.parse(had) : {};
  if (!all[kid]) {
    all = {}; JSON.parse(UrlFetchApp.fetch('https://www.googleapis.com/oauth2/v3/certs').getContentText()).keys.forEach(function (k) { if (k.kty === 'RSA' && k.e === 'AQAB') all[k.kid] = { n: hex(bytes64(k.n)) }; });
    box.put('keys', JSON.stringify(all), 3600);
  }
  return all[kid];
}
function sign(t) { return web64(Utilities.computeHmacSha256Signature(t, PropertiesService.getScriptProperties().getProperty('SECRET'))); }
function makeSession(who) { var t = web64(Utilities.newBlob(JSON.stringify({ email: who.email, sub: who.sub, until: Date.now() + HOURS * 3600000 })).getBytes()); return t + '.' + sign(t); }
function session(s) {
  var p = String(s || '').split('.'); if (p.length !== 2 || sign(p[0]) !== p[1]) return null;
  try { var w = JSON.parse(text64(p[0])); return w.until > Date.now() ? w : null; } catch (e) { return null; }
}
