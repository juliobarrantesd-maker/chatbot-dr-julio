// Puente de agenda del chatbot del Dr. Julio Barrantes.
// Guarda las horas ocupadas del próximo sábado en una hoja de Google
// ("Citas chatbot Dr. Julio") y se las dice al chatbot. No guarda nombres.
var TZ = 'America/Managua';
var SLOTS = ['8:30 a.m.', '9:00 a.m.', '9:30 a.m.', '10:00 a.m.', '10:30 a.m.', '11:00 a.m.', '11:30 a.m.'];

function hoja_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  if (id) return SpreadsheetApp.openById(id).getSheets()[0];
  var ss = SpreadsheetApp.create('Citas chatbot Dr. Julio');
  var sh = ss.getSheets()[0];
  sh.setName('Citas');
  sh.getRange('A:B').setNumberFormat('@');
  sh.appendRow(['Sábado', 'Hora', 'Estado', 'Registrado']);
  sh.appendRow(['(ejemplo) 2026-12-19', '8:30 a.m.', 'Ocupada', 'Para liberar una hora: cambie Estado a Libre o borre la fila']);
  props.setProperty('SHEET_ID', ss.getId());
  return sh;
}

function proximoSabado_() {
  var ahora = new Date();
  var dia = parseInt(Utilities.formatDate(ahora, TZ, 'u'), 10); // 1=lunes ... 7=domingo
  var hora = parseInt(Utilities.formatDate(ahora, TZ, 'H'), 10);
  var faltan = (6 - dia + 7) % 7;
  if (faltan === 0 && hora >= 12) faltan = 7;
  var f = new Date(ahora.getTime() + faltan * 86400000);
  return {
    clave: Utilities.formatDate(f, TZ, 'yyyy-MM-dd'),
    texto: Utilities.formatDate(f, TZ, 'd/M/yyyy')
  };
}

function ocupadas_(sh, clave) {
  var filas = sh.getDataRange().getDisplayValues();
  var out = [];
  for (var i = 1; i < filas.length; i++) {
    if (filas[i][0] === clave && String(filas[i][2]).toLowerCase() !== 'libre') {
      out.push(filas[i][1]);
    }
  }
  return out;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  var sab = proximoSabado_();
  var sh = hoja_();
  if (p.action === 'book') {
    var slot = p.slot || '';
    if (SLOTS.indexOf(slot) < 0) return json_({ ok: false, error: 'hora invalida', fecha: sab.texto, taken: ocupadas_(sh, sab.clave) });
    var lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      var taken = ocupadas_(sh, sab.clave);
      if (taken.indexOf(slot) >= 0) return json_({ ok: false, fecha: sab.texto, taken: taken });
      sh.appendRow([sab.clave, slot, 'Ocupada', Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm')]);
      taken.push(slot);
      return json_({ ok: true, fecha: sab.texto, taken: taken });
    } finally {
      lock.releaseLock();
    }
  }
  return json_({ ok: true, fecha: sab.texto, taken: ocupadas_(sh, sab.clave) });
}
