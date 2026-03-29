/**
 * weeklyRollup -- Generates a one-row-per-student summary for the past week
 * and writes it to the "Weekly Rollup" tab. Sends teacher a summary email.
 *
 * Setup:
 *   Triggers > Add Trigger > weeklyRollup > Time-driven > Week timer > Sunday 8pm-9pm
 *
 * Requires:
 *   - "Roster" tab
 *   - "Form Responses 1" tab
 *   - Creates/updates "Weekly Rollup" tab automatically
 */

// *** CHANGE THIS to your email address ***
var TEACHER_EMAIL_ROLLUP = 'you@yourschool.edu';

// *** CHANGE THIS to your timezone ***
var TIMEZONE_ROLLUP = 'America/Chicago';

function weeklyRollup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var rosterSheet = ss.getSheetByName('Roster');
  var responsesSheet = ss.getSheetByName('Form Responses 1');

  if (!rosterSheet || !responsesSheet) {
    Logger.log('Missing required sheets');
    return;
  }

  // Determine the week range (Monday through Sunday)
  var now = new Date();
  var sunday = new Date(now);
  sunday.setDate(now.getDate() - now.getDay());
  var monday = new Date(sunday);
  monday.setDate(sunday.getDate() - 6);

  var weekLabel = Utilities.formatDate(monday, TIMEZONE_ROLLUP, 'MM/dd') +
    ' - ' + Utilities.formatDate(sunday, TIMEZONE_ROLLUP, 'MM/dd/yyyy');
  var weekEndingStr = Utilities.formatDate(sunday, TIMEZONE_ROLLUP, 'yyyy-MM-dd');

  // Get roster
  var rosterData = rosterSheet.getDataRange().getValues();
  var students = [];
  for (var i = 1; i < rosterData.length; i++) {
    if (rosterData[i][4] === true || String(rosterData[i][4]).toUpperCase() === 'TRUE') {
      students.push({
        name: rosterData[i][0],
        email: String(rosterData[i][1]).toLowerCase().trim(),
        course: rosterData[i][2],
        period: rosterData[i][3]
      });
    }
  }

  // Get all responses
  var responsesData = responsesSheet.getDataRange().getValues();

  // Build a map: email -> [rows for this week]
  var weekEntries = {};
  for (var j = 1; j < responsesData.length; j++) {
    var entryDate = responsesData[j][6];
    if (!(entryDate instanceof Date)) continue;

    var entryTime = entryDate.getTime();
    if (entryTime >= monday.getTime() && entryTime <= sunday.getTime() + 86400000) {
      var email = String(responsesData[j][1]).toLowerCase().trim();
      if (!weekEntries[email]) weekEntries[email] = [];
      weekEntries[email].push({
        date: entryDate,
        project: responsesData[j][5],
        timeIn: responsesData[j][7],
        timeOut: responsesData[j][8],
        skills: String(responsesData[j][10] || ''),
        rating: responsesData[j][13],
        goals: responsesData[j][15],
        duration: responsesData[j][16]
      });
    }
  }

  // Build rollup rows
  var rollupRows = [];
  var emailSummary = [];

  students.forEach(function(student) {
    var entries = weekEntries[student.email] || [];
    var entryCount = entries.length;
    var totalHours = 0;
    var ratingSum = 0;
    var ratingCount = 0;
    var skillCounts = {};
    var projects = {};
    var lastGoal = '';

    entries.forEach(function(entry) {
      if (entry.duration && !isNaN(entry.duration)) {
        totalHours += Number(entry.duration);
      }
      if (entry.rating && !isNaN(entry.rating)) {
        ratingSum += Number(entry.rating);
        ratingCount++;
      }
      String(entry.skills).split(',').forEach(function(s) {
        s = s.trim();
        if (s) skillCounts[s] = (skillCounts[s] || 0) + 1;
      });
      if (entry.project) projects[entry.project] = true;
      if (entry.goals) lastGoal = entry.goals;
    });

    var avgRating = ratingCount > 0 ? Math.round(ratingSum / ratingCount * 10) / 10 : '';
    var topSkills = Object.keys(skillCounts)
      .sort(function(a, b) { return skillCounts[b] - skillCounts[a]; })
      .slice(0, 5)
      .join(', ');
    var projectList = Object.keys(projects).join(', ');
    totalHours = Math.round(totalHours * 100) / 100;

    rollupRows.push([
      weekEndingStr, student.name, student.email, student.course,
      student.period, entryCount, totalHours, avgRating,
      topSkills, projectList, lastGoal, ''
    ]);

    emailSummary.push({
      name: student.name, course: student.course, period: student.period,
      entries: entryCount, hours: totalHours, avgRating: avgRating
    });
  });

  // Write to Weekly Rollup tab
  var rollupSheet = ss.getSheetByName('Weekly Rollup');
  if (!rollupSheet) {
    rollupSheet = ss.insertSheet('Weekly Rollup');
    rollupSheet.getRange(1, 1, 1, 12).setValues([[
      'Week Ending', 'Student Name', 'Email', 'Course', 'Period',
      'Entries', 'Total Hours', 'Avg Rating', 'Top Skills',
      'Projects', 'Last Goal', 'Teacher Notes'
    ]]);
    rollupSheet.getRange(1, 1, 1, 12)
      .setFontWeight('bold')
      .setBackground('#16213e')
      .setFontColor('#ffffff');
    rollupSheet.setFrozenRows(1);
  }

  if (rollupRows.length > 0) {
    var startRow = rollupSheet.getLastRow() + 1;
    rollupSheet.getRange(startRow, 1, rollupRows.length, 12).setValues(rollupRows);

    for (var k = 0; k < rollupRows.length; k++) {
      var ratingCell = rollupSheet.getRange(startRow + k, 8);
      var val = rollupRows[k][7];
      if (val !== '' && val <= 2) ratingCell.setBackground('#fef1f2');
      else if (val !== '' && val >= 4) ratingCell.setBackground('#edfaed');
    }
  }

  sendWeeklyEmail_(weekLabel, emailSummary);
  Logger.log('Weekly rollup complete. ' + rollupRows.length + ' students processed for week of ' + weekLabel);
}

function sendWeeklyEmail_(weekLabel, summaries) {
  var body = 'Engineering Log Weekly Rollup: ' + weekLabel + '\n\n';

  var byPeriod = {};
  summaries.forEach(function(s) {
    var key = 'Period ' + s.period + ' - ' + s.course;
    if (!byPeriod[key]) byPeriod[key] = [];
    byPeriod[key].push(s);
  });

  var sortedKeys = Object.keys(byPeriod).sort();
  var totalEntries = 0;
  var zeroEntryStudents = [];

  sortedKeys.forEach(function(key) {
    body += key + ':\n';
    byPeriod[key].sort(function(a, b) { return a.name.localeCompare(b.name); });
    byPeriod[key].forEach(function(s) {
      var ratingStr = s.avgRating !== '' ? s.avgRating : 'N/A';
      body += '  ' + s.name + ' -- ' + s.entries + ' entries, ' + s.hours + ' hrs, avg rating: ' + ratingStr + '\n';
      totalEntries += s.entries;
      if (s.entries === 0) zeroEntryStudents.push(s.name + ' (' + key + ')');
    });
    body += '\n';
  });

  body += '---\n';
  body += 'Total entries this week: ' + totalEntries + '\n';
  body += 'Students with ZERO entries: ' + zeroEntryStudents.length + '\n';

  if (zeroEntryStudents.length > 0) {
    body += '\nZero-entry students:\n';
    zeroEntryStudents.forEach(function(name) {
      body += '  - ' + name + '\n';
    });
  }

  MailApp.sendEmail({
    to: TEACHER_EMAIL_ROLLUP,
    subject: 'Engineering Log Weekly Rollup: ' + weekLabel,
    body: body
  });
}

/**
 * Manual trigger for testing.
 */
function testWeeklyRollup() {
  weeklyRollup();
}
