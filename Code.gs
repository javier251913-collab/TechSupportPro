/**
 * TechSupport Pro – Google Apps Script Backend
 * ─────────────────────────────────────────────
 * INSTRUCCIONES DE CONFIGURACIÓN:
 *  1. Abre script.google.com y crea un nuevo proyecto.
 *  2. Pega TODO este contenido en el editor.
 *  3. Cambia SHEET_ID a tu ID real de Google Sheets.
 *  4. Ve a Implementar → Nueva implementación → Aplicación web.
 *     - Ejecutar como: Yo mismo
 *     - Quién puede acceder: Cualquier persona
 *  5. Copia la URL que te da y pégala en app.js donde dice GOOGLE_SCRIPT_URL.
 */

// ─── Configuración ─────────────────────────────────────────────────────────
const SHEET_ID   = '1USTxMIPqFf2eUzp_TbNsj_n5gnJ1hkrXnlJ-rAqKFu8';   // ID de tu Google Sheet
const SHEET_NAME = 'Turnos';   // Nombre de la hoja (pestaña)

// ─── Cabeceras de la hoja ───────────────────────────────────────────────────
const HEADERS = [
  'Turno', 'Nombre', 'Teléfono', 'Servicio', 'Descripción', 'Hora', 'Fecha', 'Estado'
];

// ─── GET: salud del servicio ─────────────────────────────────────────────────
function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({ status: 'ok', message: 'TechSupport Turnos API activa' }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ─── POST: guardar nuevo turno ───────────────────────────────────────────────
function doPost(e) {
  try {
    const data  = JSON.parse(e.postData.contents);
    const sheet = getOrCreateSheet();

    const now   = new Date();
    const fecha = Utilities.formatDate(now, Session.getScriptTimeZone(), 'dd/MM/yyyy');
    const hora  = Utilities.formatDate(now, Session.getScriptTimeZone(), 'HH:mm:ss');

    sheet.appendRow([
      data.turno       || '',
      data.nombre      || '',
      data.telefono    || '',
      data.servicio    || '',
      data.descripcion || '',
      hora,
      fecha,
      'Pendiente'
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'ok', turno: data.turno }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// ─── Helper: obtener o crear la hoja ────────────────────────────────────────
function getOrCreateSheet() {
  const ss    = SpreadsheetApp.openById(SHEET_ID);
  let   sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    // Añadir cabeceras con estilo
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setValues([HEADERS]);
    headerRange.setBackground('#1a73e8');
    headerRange.setFontColor('#ffffff');
    headerRange.setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidths(1, HEADERS.length, 160);
  }

  return sheet;
}
