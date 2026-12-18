/* Configure SPREADSHEET_ID and SHARED_SECRET in Project Settings > Script properties. */
var RESPONSE_HEADERS = ['الاسم', 'حالة الحضور', 'تاريخ ووقت التسجيل', 'Response ID'];
var CAIRO_ZONE = 'Africa/Cairo';

function jsonResponse(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
function readConfig() {
  var properties = PropertiesService.getScriptProperties();
  var id = properties.getProperty('SPREADSHEET_ID');
  var secret = properties.getProperty('SHARED_SECRET');
  if (!id || !secret || secret.length < 32) throw new Error('NOT_CONFIGURED');
  return { id: id, secret: secret };
}
function sameSecret(a, b) {
  if (typeof a !== 'string' || a.length > 512) return false;
  var left = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, a);
  var right = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, b);
  var difference = 0;
  for (var i = 0; i < left.length; i++) difference |= left[i] ^ right[i];
  return difference === 0;
}
function safeName(name) {
  // Prefix potentially executable formulas with a literal-text apostrophe.
  return /^[=+\-@]/.test(name) ? "'" + name : name;
}
function responsesSheet(book) {
  var sheet = book.getSheetByName('Responses') || book.insertSheet('Responses');
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, 4).setValues([RESPONSE_HEADERS]);
    sheet.setFrozenRows(1);
    sheet.getRange('A1:D1').setFontWeight('bold').setBackground('#651d25').setFontColor('#e9d3a5');
    sheet.setColumnWidths(1, 4, 210);
  }
  if (sheet.getRange(1, 1, 1, 4).getValues()[0].join('|') !== RESPONSE_HEADERS.join('|')) throw new Error('INVALID_HEADERS');
  return sheet;
}
function configureDashboard(book) {
  var sheet = book.getSheetByName('Dashboard') || book.insertSheet('Dashboard');
  sheet.getRange('A1:A5').setValues([['الإحصائية'], ['إجمالي عدد الردود'], ['عدد الحاضرين'], ['عدد المعتذرين'], ['نسبة الحضور']]);
  sheet.getRange('B1').setValue('القيمة');
  sheet.getRange('B2:B5').setFormulas([
    ['=COUNTA(Responses!D2:D)'],
    ['=COUNTIF(Responses!B2:B,"هحضر")'],
    ['=COUNTIF(Responses!B2:B,"مش هقدر")'],
    ['=IFERROR(B3/B2,0)']
  ]);
  sheet.getRange('B5').setNumberFormat('0.0%');
  sheet.getRange('D1:E3').setValues([['حالة الحضور', 'العدد'], ['هحضر', ''], ['مش هقدر', '']]);
  sheet.getRange('E2:E3').setFormulas([['=B3'], ['=B4']]);
  sheet.getRange('A1:B1').setFontWeight('bold').setBackground('#651d25').setFontColor('#e9d3a5');
  sheet.setColumnWidths(1, 5, 190);
  // This sheet is dedicated to this dashboard; rerunning setup replaces its chart.
  sheet.getCharts().forEach(function(chart) { sheet.removeChart(chart); });
  sheet.insertChart(sheet.newChart().setChartType(Charts.ChartType.PIE).addRange(sheet.getRange('D1:E3'))
    .setPosition(7, 1, 0, 0).setOption('title', 'إحصائيات الحضور').setOption('colors', ['#c5a05a', '#651d25']).build());
}
function setupSpreadsheet() {
  var config = readConfig();
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var book = SpreadsheetApp.openById(config.id);
    book.setSpreadsheetTimeZone(CAIRO_ZONE);
    var responses = responsesSheet(book);
    responses.setRightToLeft(true);
    responses.setFrozenRows(1);
    responses.getRange('A:D').setHorizontalAlignment('right');
    if (!responses.getFilter()) responses.getRange(1, 1, responses.getMaxRows(), 4).createFilter();
    responses.setConditionalFormatRules([
      SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('هحضر').setBackground('#d9ead3').setFontColor('#274e13').setRanges([responses.getRange('B2:B')]).build(),
      SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('مش هقدر').setBackground('#f4cccc').setFontColor('#990000').setRanges([responses.getRange('B2:B')]).build()
    ]);
    responses.autoResizeColumns(1, 4);
    configureDashboard(book);
    var dashboard = book.getSheetByName('Dashboard');
    dashboard.setRightToLeft(true);
    dashboard.getRange('A1:B5').setFontSize(12).setVerticalAlignment('middle');
    dashboard.setRowHeights(1, 5, 34);
    dashboard.getRange('B2:B5').setFontWeight('bold').setBackground('#f3eee3');
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
}
function doPost(e) {
  var lock;
  var acquired = false;
  try {
    var config = readConfig();
    if (!e || !e.postData || !e.postData.contents || e.postData.contents.length > 4096) return jsonResponse({ ok: false, error: 'INVALID_BODY' });
    var data = JSON.parse(e.postData.contents);
    if (!data || !sameSecret(data.secret, config.secret)) return jsonResponse({ ok: false, error: 'UNAUTHORIZED' });
    var name = typeof data.name === 'string' ? data.name.trim().replace(/\s+/g, ' ') : '';
    if (!name || name.length > 100 || /[\u0000-\u001f\u007f]/.test(name) || (data.answer !== 'yes' && data.answer !== 'no')
      || typeof data.responseId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.responseId)) return jsonResponse({ ok: false, error: 'INVALID_RESPONSE' });
    lock = LockService.getScriptLock();
    acquired = lock.tryLock(10000);
    if (!acquired) return jsonResponse({ ok: false, error: 'BUSY' });
    var book = SpreadsheetApp.openById(config.id);
    var sheet = responsesSheet(book);
    if (!book.getSheetByName('Dashboard')) configureDashboard(book);
    var found = sheet.getLastRow() > 1 ? sheet.getRange(2, 4, sheet.getLastRow() - 1, 1).createTextFinder(data.responseId).matchEntireCell(true).matchCase(false).useRegularExpression(false).findNext() : null;
    var row = found ? found.getRow() : sheet.getLastRow() + 1;
    var timestamp = Utilities.formatDate(new Date(), CAIRO_ZONE, 'yyyy-MM-dd HH:mm:ss');
    sheet.getRange(row, 1, 1, 4).setNumberFormat('@').setValues([[safeName(name), data.answer === 'yes' ? 'هحضر' : 'مش هقدر', timestamp, data.responseId.toLowerCase()]]);
    SpreadsheetApp.flush(); // Acknowledge only after pending spreadsheet writes complete.
    return jsonResponse({ ok: true, responseId: data.responseId, answer: data.answer, timestamp: timestamp });
  } catch (error) {
    return jsonResponse({ ok: false, error: 'SAVE_FAILED' });
  } finally { if (lock && acquired) lock.releaseLock(); }
}
