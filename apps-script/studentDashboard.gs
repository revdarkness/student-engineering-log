/**
 * studentDashboard -- Apps Script Web App that shows students their own
 * engineering log data. Identifies the student by their Google account email.
 *
 * Deploy:
 *   Deploy > New deployment > Web app
 *   Execute as: Me (teacher)
 *   Who has access: Anyone within your organization
 *
 * Students visit the deployed URL. The app reads their email from the
 * Google session and shows only their entries + stats.
 */

// *** CHANGE THIS to your timezone ***
var TIMEZONE_DASHBOARD = 'America/Chicago';

function doGet(e) {
  return HtmlService.createHtmlOutputFromFile('studentDashboard')
    .setTitle('My Engineering Log')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Called from the client-side HTML to get the current student's data.
 */
function getStudentData() {
  var email = Session.getActiveUser().getEmail().toLowerCase().trim();

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var responsesSheet = ss.getSheetByName('Form Responses 1');
  if (!responsesSheet) return { error: 'No data found.', entries: [], stats: {} };

  var data = responsesSheet.getDataRange().getValues();
  var entries = [];

  for (var i = 1; i < data.length; i++) {
    var rowEmail = String(data[i][1]).toLowerCase().trim();
    if (rowEmail !== email) continue;

    entries.push({
      date: data[i][6] instanceof Date
        ? Utilities.formatDate(data[i][6], TIMEZONE_DASHBOARD, 'MM/dd/yyyy')
        : String(data[i][6]),
      timeIn: formatTime_(data[i][7]),
      timeOut: formatTime_(data[i][8]),
      task: data[i][9],
      skills: String(data[i][10] || ''),
      progress: data[i][11],
      evidence: data[i][12],
      rating: data[i][13],
      reflection: data[i][14],
      goals: data[i][15],
      duration: data[i][16] || 0,
      project: data[i][5]
    });
  }

  // Compute stats
  var totalHours = 0;
  var ratingSum = 0;
  var ratingCount = 0;
  var skillCounts = {};

  var sorted = entries.slice().sort(function(a, b) {
    return new Date(b.date) - new Date(a.date);
  });

  sorted.forEach(function(entry) {
    totalHours += Number(entry.duration) || 0;

    if (entry.rating && !isNaN(entry.rating)) {
      ratingSum += Number(entry.rating);
      ratingCount++;
    }

    String(entry.skills).split(',').forEach(function(s) {
      s = s.trim();
      if (s) skillCounts[s] = (skillCounts[s] || 0) + 1;
    });
  });

  var avgRating = ratingCount > 0 ? Math.round(ratingSum / ratingCount * 10) / 10 : null;

  var topSkills = Object.keys(skillCounts)
    .map(function(s) { return { name: s, count: skillCounts[s] }; })
    .sort(function(a, b) { return b.count - a.count; });

  entries.reverse();

  return {
    email: email,
    entries: entries,
    stats: {
      totalEntries: entries.length,
      totalHours: Math.round(totalHours * 100) / 100,
      avgRating: avgRating,
      topSkills: topSkills
    }
  };
}

function formatTime_(val) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, TIMEZONE_DASHBOARD, 'h:mm a');
  }
  return String(val || '');
}
