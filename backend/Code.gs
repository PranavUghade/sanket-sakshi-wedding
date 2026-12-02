function getBlessingsSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName('Blessings') || ss.getSheets()[0];
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function sanitizeSheetText_(value, maxLength) {
  var cleaned = String(value || '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim()
    .slice(0, maxLength);

  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(cleaned)) {
    cleaned = "'" + cleaned;
  }
  return cleaned;
}

function doGet() {
  try {
    var allowedRelations = ['Family', 'Friend', 'Relative'];
    var sheet = getBlessingsSheet_();
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return jsonResponse_({ ok: true, blessings: [] });
    }

    var values = sheet.getRange(2, 1, lastRow - 1, 5).getDisplayValues();
    var blessings = [];

    for (var i = values.length - 1; i >= 0; i -= 1) {
      var row = values[i];
      var timestamp = String(row[0] || '').trim();
      var name = String(row[1] || '').trim().slice(0, 80);
      var rawRelation = String(row[2] || '').trim();
      var relation = allowedRelations.indexOf(rawRelation) !== -1 ? rawRelation : 'Family';
      var blessing = String(row[3] || '').trim().slice(0, 300);
      var status = String(row[4] || '').trim().toLowerCase();

      if (status === 'approved' && name && blessing) {
        blessings.push({
          timestamp: timestamp,
          name: name,
          relation: relation,
          blessing: blessing
        });
      }
    }

    return jsonResponse_({ ok: true, blessings: blessings });
  } catch (err) {
    return jsonResponse_({ ok: false, error: 'Unable to load blessings right now.' });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  var hasLock = false;

  try {
    var allowedRelations = ['Family', 'Friend', 'Relative'];
    var maxBlessingLength = 300;
    var data = {};

    if (e && e.postData && typeof e.postData.contents === 'string') {
      if (e.postData.contents.length > 4096) {
        return jsonResponse_({ ok: false, error: 'Request payload too large.' });
      }
      try {
        data = JSON.parse(e.postData.contents);
      } catch (parseErr) {
        data = (e && e.parameter) ? e.parameter : {};
      }
    } else if (e && e.parameter) {
      data = e.parameter;
    }

    if (!data || typeof data !== 'object') {
      return jsonResponse_({ ok: false, error: 'Invalid request format.' });
    }

    var rawName = String(data.name || data.Name || '').trim();
    var rawRelation = String(data.relation || data.Relation || '').trim();
    var rawBlessing = String(data.blessing || data.Blessing || '').trim();

    if (!rawName) {
      return jsonResponse_({ ok: false, error: 'Please enter your name.' });
    }
    if (allowedRelations.indexOf(rawRelation) === -1) {
      return jsonResponse_({ ok: false, error: 'Please select a valid relation.' });
    }
    if (!rawBlessing) {
      return jsonResponse_({ ok: false, error: 'Please write a blessing message.' });
    }
    if (rawBlessing.length > maxBlessingLength) {
      return jsonResponse_({
        ok: false,
        error: 'Blessing must be ' + maxBlessingLength + ' characters or fewer.'
      });
    }

    var name = sanitizeSheetText_(rawName, 80);
    var blessing = sanitizeSheetText_(rawBlessing, maxBlessingLength);

    // Serialize concurrent writes so simultaneous guests never collide
    hasLock = lock.tryLock(15000);
    if (!hasLock) {
      return jsonResponse_({
        ok: false,
        error: 'Server is busy with other blessings. Please tap Send again.'
      });
    }

    var sheet = getBlessingsSheet_();
    var formattedTimestamp = Utilities.formatDate(
      new Date(),
      'Asia/Kolkata',
      'dd MMM yyyy, hh:mm a'
    );

    sheet.appendRow([formattedTimestamp, name, rawRelation, blessing, 'Pending']);
    SpreadsheetApp.flush();

    return jsonResponse_({
      ok: true,
      message: 'Your blessing has been sent and will appear once approved.'
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: 'Unable to save blessing right now. Please try again.' });
  } finally {
    if (hasLock) {
      lock.releaseLock();
    }
  }
}
