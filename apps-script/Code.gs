/**
 * Engine Failure Lab: saves survey and feedback answers in this Google Sheet.
 *
 * Setup (see README, "Survey storage"):
 *   1. In the Google Sheet: Extensions > Apps Script, delete the sample code, paste this file, save.
 *   2. Project Settings (gear) > Script Properties > Add: SHARED_SECRET = <the same value as SHEETS_SHARED_SECRET>.
 *   3. Deploy > New deployment > type "Web app" > Execute as: Me > Who has access: Anyone > Deploy.
 *      Copy the "/exec" URL into SHEETS_WEBAPP_URL.
 *   After changing this code: Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy.
 *
 * doPost appends one row to the "Survey" or "Feedback" tab and creates missing columns.
 * doGet returns the rows WITHOUT the "email" and "name" columns.
 * Both require the shared secret.
 */

var TABS = { survey: 'Survey', feedback: 'Feedback' };
var HIDDEN_COLUMNS = ['email', 'name'];

function doPost(e) {
  var body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false, error: 'bad_json' });
  }
  if (!secretMatches(body.secret)) return reply({ ok: false, error: 'forbidden' });
  var tab = TABS[body.kind];
  if (!tab || typeof body.row !== 'object' || body.row === null) return reply({ ok: false, error: 'bad_request' });

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = getTab(tab);
    var headers = readHeaders(sheet);
    Object.keys(body.row).forEach(function (key) {
      if (headers.indexOf(key) === -1) {
        headers.push(key);
        sheet.getRange(1, headers.length).setValue(key);
      }
    });
    var values = headers.map(function (h) {
      return safeCell(body.row[h]);
    });
    sheet.appendRow(values);
  } finally {
    lock.releaseLock();
  }
  return reply({ ok: true });
}

function doGet(e) {
  if (!secretMatches(e.parameter.secret)) return reply({ ok: false, error: 'forbidden' });
  var tab = TABS[e.parameter.kind];
  if (!tab) return reply({ ok: false, error: 'bad_request' });
  var data = getTab(tab).getDataRange().getValues();
  if (data.length < 2) return reply({ ok: true, rows: [] });
  var headers = data[0].map(String);
  var rows = data.slice(1).map(function (r) {
    var row = {};
    headers.forEach(function (h, i) {
      if (h && HIDDEN_COLUMNS.indexOf(h) === -1) row[h] = String(r[i]);
    });
    return row;
  });
  return reply({ ok: true, rows: rows });
}

function secretMatches(given) {
  var expected = PropertiesService.getScriptProperties().getProperty('SHARED_SECRET');
  return !!expected && typeof given === 'string' && given === expected;
}

function getTab(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function readHeaders(sheet) {
  if (sheet.getLastRow() === 0 || sheet.getLastColumn() === 0) return [];
  return sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
}

// Text that starts with = + - @ would become a formula in Sheets; store it as plain text instead.
function safeCell(value) {
  if (value === undefined || value === null) return '';
  var s = String(value);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
