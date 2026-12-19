// Puente de agenda del chatbot del Dr. Julio Barrantes.
// Guarda las horas ocupadas de los sábados (mes actual + 2 meses) en una hoja
// de Google ("Citas chatbot Dr. Julio") y se las dice al chatbot. No guarda nombres.
// Hoja: Sábado (yyyy-MM-dd) | Hora | Estado | Registrado
//   Estado "Ocupada" = hora tomada; "Libre" = se ignora; "Cerrado" = sábado sin atención.
var TZ = 'America/Managua';
var SLOTS = ['8:30 a.m.', '9:00 a.m.', '9:30 a.m.', '10:00 a.m.', '10:30 a.m.', '11:00 a.m.', '11:30 a.m.'];
var MESES_ADELANTE = 2;

function hoja_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  if (id) return SpreadsheetApp.openById(id).getSheets()[0];
  var ss = SpreadsheetApp.create('Citas chatbot Dr. Julio');
  var sh = ss.getSheets()[0];
  sh.setName('Citas');
  sh.getRange('A:B').setNumberFormat('@');
  sh.appendRow(['Sábado', 'Hora', 'Estado', 'Registrado']);
  props.setProperty('SHEET_ID', ss.getId());
  return sh;
}

function fmt_(d, f) {
  return Utilities.formatDate(d, TZ, f);
}

function sabados_() {
  var ahora = new Date();
  var dia = parseInt(fmt_(ahora, 'u'), 10);
  var hora = parseInt(fmt_(ahora, 'H'), 10);
  var faltan = (6 - dia + 7) % 7;
  if (faltan === 0 && hora >= 12) faltan = 7;
  var y = parseInt(fmt_(ahora, 'yyyy'), 10);
  var m = parseInt(fmt_(ahora, 'M'), 10) + MESES_ADELANTE;
  var tope = (y + Math.floor((m - 1) / 12)) * 100 + (((m - 1) % 12) + 1);
  var out = [];
  var f = new Date(ahora.getTime() + faltan * 86400000);
  for (var i = 0; i < 30; i++) {
    var clave = fmt_(f, 'yyyy-MM-dd');
    var n = parseInt(clave.substr(0, 4), 10) * 100 + parseInt(clave.substr(5, 2), 10);
    if (n > tope) break;
    out.push(clave);
    f = new Date(f.getTime() + 7 * 86400000);
  }
  return out;
}

function estado_(sh) {
  var filas = sh.getDataRange().getDisplayValues();
  var mapa = {};
  for (var i = 1; i < filas.length; i++) {
    var clave = filas[i][0];
    var est = String(filas[i][2]).toLowerCase();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clave) || est === 'libre') continue;
    if (!mapa[clave]) mapa[clave] = { taken: [], cerrado: false };
    if (est === 'cerrado') mapa[clave].cerrado = true;
    else mapa[clave].taken.push(filas[i][1]);
  }
  return mapa;
}

function entrada_(mapa, clave) {
  var e = mapa[clave] || { taken: [], cerrado: false };
  return { fecha: clave, taken: e.taken, cerrado: e.cerrado };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function registrarUso_(p) {
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  var ss = SpreadsheetApp.openById(id);
  var u = ss.getSheetByName('Uso');
  if (!u) {
    u = ss.insertSheet('Uso');
    u.getRange('A:D').setNumberFormat('@');
    u.appendRow(['Fecha y hora', 'Visita', 'Qué hizo', 'Detalle']);
  }
  u.appendRow([
    fmt_(new Date(), 'yyyy-MM-dd HH:mm'),
    String(p.v || '').slice(0, 12),
    String(p.ev || '').slice(0, 40),
    String(p.d || '').slice(0, 120)
  ]);
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'log') {
    try {
      registrarUso_(p);
      return json_({ ok: true });
    } catch (err) {
      return json_({ ok: false, error: String(err) });
    }
  }
  var lista = sabados_();
  var sh = hoja_();

  if (p.action === 'book') {
    var slot = p.slot || '';
    var legacy = !p.date;
    var fecha = p.date || lista[0];
    if (SLOTS.indexOf(slot) < 0 || lista.indexOf(fecha) < 0) {
      var m0 = estado_(sh);
      return json_({ ok: false, error: 'dato invalido', sabados: lista.map(function (c) { return entrada_(m0, c); }) });
    }
    var lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      var mapa = estado_(sh);
      var ent = entrada_(mapa, fecha);
      var okBook = !ent.cerrado && ent.taken.indexOf(slot) < 0;
      if (okBook) {
        sh.appendRow([fecha, slot, 'Ocupada', fmt_(new Date(), 'yyyy-MM-dd HH:mm')]);
        ent.taken.push(slot);
      }
      var res = { ok: okBook, fecha: ent.fecha, taken: ent.taken, cerrado: ent.cerrado };
      if (legacy) res.fecha = fmt_(new Date(fecha + 'T12:00:00-06:00'), 'd/M/yyyy');
      return json_(res);
    } finally {
      lock.releaseLock();
    }
  }

  var mapa2 = estado_(sh);
  if (p.action === 'slots') {
    var e0 = entrada_(mapa2, lista[0]);
    return json_({ ok: true, fecha: fmt_(new Date(lista[0] + 'T12:00:00-06:00'), 'd/M/yyyy'), taken: e0.taken });
  }
  return json_({ ok: true, sabados: lista.map(function (c) { return entrada_(mapa2, c); }) });
}
