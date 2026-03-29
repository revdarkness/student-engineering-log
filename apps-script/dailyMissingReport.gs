/**
 * dailyMissingReport -- Sends the teacher an email listing students
 * who have NOT submitted an engineering log entry for today.
 *
 * Setup:
 *   Triggers > Add Trigger > dailyMissingReport > Time-driven > Day timer > 4pm to 5pm
 *
 * Requires:
 *   - "Roster" tab with columns: A=Name, B=Email, C=Course, D=Period, E=Active
 *   - "Form Responses 1" tab with column B=Email, G=Date
 */

// *** CHANGE THIS to your email address ***
var TEACHER_EMAIL = 'you@yourschool.edu';

// *** CHANGE THIS to your timezone ***
// Examples: 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles'
var TIMEZONE = 'America/Chicago';

function dailyMissingReport() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var rosterSheet = ss.getSheetByName('Roster');
  var responsesSheet = ss.getSheetByName('Form Responses 1');

  if (!rosterSheet || !responsesSheet) {
    Logger.log('Missing required sheets (Roster or Form Responses 1)');
    return;
  }

  var today = new Date();
  var todayStr = Utilities.formatDate(today, TIMEZONE, 'yyyy-MM-dd');
  var todayDisplay = Utilities.formatDate(today, TIMEZONE, 'EEEE, MMMM d, yyyy');

  // Get all active students from Roster
  var rosterData = rosterSheet.getDataRange().getValues();
  var activeStudents = [];
  for (var i = 1; i < rosterData.length; i++) {
    var name = rosterData[i][0];
    var email = String(rosterData[i][1]).toLowerCase().trim();
    var course = rosterData[i][2];
    var period = rosterData[i][3];
    var active = rosterData[i][4];

    if (active === true || String(active).toUpperCase() === 'TRUE') {
      activeStudents.push({
        name: name,
        email: email,
        course: course,
        period: period
      });
    }
  }

  // Get today's submissions (emails)
  var responsesData = responsesSheet.getDataRange().getValues();
  var submittedEmails = {};
  for (var j = 1; j < responsesData.length; j++) {
    var entryDate = responsesData[j][6]; // Column G: Date
    if (entryDate instanceof Date) {
      var entryDateStr = Utilities.formatDate(entryDate, TIMEZONE, 'yyyy-MM-dd');
      if (entryDateStr === todayStr) {
        var entryEmail = String(responsesData[j][1]).toLowerCase().trim(); // Column B: Email
        submittedEmails[entryEmail] = true;
      }
    }
  }

  // Find missing students, grouped by period
  var missingByPeriod = {};
  var totalMissing = 0;

  activeStudents.forEach(function(student) {
    if (!submittedEmails[student.email]) {
      var key = 'Period ' + student.period + ' - ' + student.course;
      if (!missingByPeriod[key]) {
        missingByPeriod[key] = [];
      }
      missingByPeriod[key].push(student.name);
      totalMissing++;
    }
  });

  // Build email
  if (totalMissing === 0) {
    MailApp.sendEmail({
      to: TEACHER_EMAIL,
      subject: 'Engineering Log: All students submitted (' + todayDisplay + ')',
      body: 'Every active student submitted an engineering log entry today. Nothing to flag.'
    });
    return;
  }

  var body = 'Missing Engineering Log Submissions for ' + todayDisplay + '\n';
  body += '(' + totalMissing + ' student' + (totalMissing !== 1 ? 's' : '') + ' missing)\n\n';

  var sortedKeys = Object.keys(missingByPeriod).sort();
  sortedKeys.forEach(function(key) {
    body += key + ':\n';
    missingByPeriod[key].sort().forEach(function(name) {
      body += '  - ' + name + '\n';
    });
    body += '\n';
  });

  body += '---\n';
  body += 'Total active students: ' + activeStudents.length + '\n';
  body += 'Submitted today: ' + (activeStudents.length - totalMissing) + '\n';
  body += 'Missing: ' + totalMissing + '\n';

  MailApp.sendEmail({
    to: TEACHER_EMAIL,
    subject: 'Engineering Log: ' + totalMissing + ' missing (' + todayDisplay + ')',
    body: body
  });

  Logger.log('Missing report sent. ' + totalMissing + ' students missing.');
}

/**
 * Manual trigger for testing. Run this from the script editor.
 */
function testDailyMissingReport() {
  dailyMissingReport();
}
