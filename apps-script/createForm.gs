/**
 * createEngineeringLogForm -- Run this ONCE to create the Google Form
 * and link it to a new spreadsheet with dashboard tabs.
 *
 * How to run:
 *   1. Go to https://script.google.com and create a new project
 *   2. Paste this entire file into Code.gs
 *   3. Click Run > createEngineeringLogForm
 *   4. Authorize when prompted (needs Forms + Sheets + Drive scopes)
 *   5. Check the Execution Log for the Form URL and Sheet URL
 *
 * What it creates:
 *   - A Google Form with 3 sections, 14 questions, and validation
 *   - A linked Google Sheet with Roster, Teacher Dashboard, and Student Lookup tabs
 *   - Computed column headers on the responses tab
 *   - Pre-filled URLs per course/period (logged to console)
 *
 * Customize:
 *   - Change course names in the courseItem.setChoices() section
 *   - Change skills in the skillsItem.setChoices() section
 *   - Change period numbers in the periodItem.setChoices() section
 */

function createEngineeringLogForm() {

  // ── Create the Form ──────────────────────────────────────────────

  var form = FormApp.create('Engineering Activity Log');
  form.setDescription(
    'Daily engineering session log.\n\n' +
    'Fill this out at the END of each class session. Be specific and honest -- this is your engineering notebook.'
  );
  form.setConfirmationMessage('Entry logged. Keep building.');
  form.setCollectEmail(true);
  form.setAllowResponseEdits(false);
  form.setProgressBar(true);
  form.setPublishingSummary(false);

  // ── Section 1: Identity ──────────────────────────────────────────

  // Student Name
  var nameItem = form.addTextItem();
  nameItem.setTitle('Student Name')
    .setHelpText('Last, First')
    .setRequired(true);

  // Course -- CUSTOMIZE THESE for your school
  var courseItem = form.addListItem();
  courseItem.setTitle('Course')
    .setRequired(true)
    .setChoices([
      courseItem.createChoice('Engineering Design'),
      courseItem.createChoice('Robotics'),
      courseItem.createChoice('NASA HUNCH')
    ]);

  // Period -- CUSTOMIZE THESE for your schedule
  var periodItem = form.addListItem();
  periodItem.setTitle('Period')
    .setRequired(true)
    .setChoices([
      periodItem.createChoice('1'),
      periodItem.createChoice('2'),
      periodItem.createChoice('3'),
      periodItem.createChoice('4'),
      periodItem.createChoice('5'),
      periodItem.createChoice('6'),
      periodItem.createChoice('7'),
      periodItem.createChoice('8')
    ]);

  // Project Name
  var projectItem = form.addTextItem();
  projectItem.setTitle('Project Name')
    .setHelpText('Current project or unit name')
    .setRequired(true);

  // ── Section 2: Session Details ───────────────────────────────────

  form.addPageBreakItem()
    .setTitle('Session Details')
    .setHelpText('Log what you did today.');

  // Date
  var dateItem = form.addDateItem();
  dateItem.setTitle('Date')
    .setHelpText('Today\'s date')
    .setRequired(true);

  // Time In
  var timeInItem = form.addTimeItem();
  timeInItem.setTitle('Time In')
    .setHelpText('When did you start working?')
    .setRequired(true);

  // Time Out
  var timeOutItem = form.addTimeItem();
  timeOutItem.setTitle('Time Out')
    .setHelpText('When did you stop working?')
    .setRequired(true);

  // Task Description
  var taskItem = form.addParagraphTextItem();
  taskItem.setTitle('Task Description')
    .setHelpText('What did you work on today? Be specific.')
    .setRequired(true);
  taskItem.setValidation(
    FormApp.createParagraphTextValidation()
      .requireTextLengthGreaterThanOrEqualTo(20)
      .setHelpText('Please write at least 20 characters.')
      .build()
  );

  // Skills Used -- CUSTOMIZE THESE for your subject area
  var skillsItem = form.addCheckboxItem();
  skillsItem.setTitle('Skills Used')
    .setHelpText('Select all that apply.')
    .setRequired(true)
    .setChoices([
      skillsItem.createChoice('CAD'),
      skillsItem.createChoice('Programming'),
      skillsItem.createChoice('Fabrication'),
      skillsItem.createChoice('Testing'),
      skillsItem.createChoice('Research'),
      skillsItem.createChoice('Design'),
      skillsItem.createChoice('Collaboration'),
      skillsItem.createChoice('Presentation'),
      skillsItem.createChoice('Documentation'),
      skillsItem.createChoice('Other')
    ]);

  // Progress Made
  var progressItem = form.addParagraphTextItem();
  progressItem.setTitle('Progress Made')
    .setHelpText('What did you accomplish? What moved forward?')
    .setRequired(true);
  progressItem.setValidation(
    FormApp.createParagraphTextValidation()
      .requireTextLengthGreaterThanOrEqualTo(20)
      .setHelpText('Please write at least 20 characters.')
      .build()
  );

  // ── Section 3: Evidence & Reflection ─────────────────────────────

  form.addPageBreakItem()
    .setTitle('Evidence & Reflection')
    .setHelpText('Document your work and reflect on your session.');

  // Evidence / Artifacts
  var evidenceItem = form.addTextItem();
  evidenceItem.setTitle('Evidence / Artifacts')
    .setHelpText('Paste Google Drive share links, photo URLs, or file names. Leave blank if none today.')
    .setRequired(false);

  // Self-Rating
  var ratingItem = form.addScaleItem();
  ratingItem.setTitle('Self-Rating')
    .setHelpText('How productive was your session?')
    .setBounds(1, 5)
    .setLabels('Minimal effort', 'Exceptional')
    .setRequired(true);

  // Reflection
  var reflectionItem = form.addParagraphTextItem();
  reflectionItem.setTitle('Reflection')
    .setHelpText('Any thoughts on today\'s session? Challenges, wins, observations. (Optional but encouraged)')
    .setRequired(false);

  // Goals for Next Session
  var goalsItem = form.addParagraphTextItem();
  goalsItem.setTitle('Goals for Next Session')
    .setHelpText('What will you work on next time? What do you need?')
    .setRequired(true);
  goalsItem.setValidation(
    FormApp.createParagraphTextValidation()
      .requireTextLengthGreaterThanOrEqualTo(10)
      .setHelpText('Please write at least 10 characters.')
      .build()
  );

  // ── Link to Spreadsheet ──────────────────────────────────────────

  var ss = SpreadsheetApp.create('Engineering Activity Log - Responses');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());

  // Wait for the response sheet to be created
  SpreadsheetApp.flush();

  // ── Build Roster Tab ─────────────────────────────────────────────

  var rosterSheet = ss.insertSheet('Roster');
  rosterSheet.getRange('A1:F1').setValues([[
    'Student Name', 'Email', 'Course', 'Period', 'Active', 'Notes'
  ]]);
  rosterSheet.getRange('A1:F1')
    .setFontWeight('bold')
    .setBackground('#16213e')
    .setFontColor('#ffffff')
    .setHorizontalAlignment('center');
  rosterSheet.setFrozenRows(1);
  rosterSheet.setColumnWidth(1, 200);
  rosterSheet.setColumnWidth(2, 250);
  rosterSheet.setColumnWidth(3, 150);
  rosterSheet.setColumnWidth(4, 80);
  rosterSheet.setColumnWidth(5, 80);
  rosterSheet.setColumnWidth(6, 300);

  // Set Active column as checkboxes for first 100 rows
  var activeRange = rosterSheet.getRange('E2:E101');
  activeRange.insertCheckboxes();

  // ── Add Computed Column Headers to Responses Tab ─────────────────

  var sheets = ss.getSheets();
  var responsesSheet = null;
  for (var i = 0; i < sheets.length; i++) {
    if (sheets[i].getName().indexOf('Form Responses') === 0) {
      responsesSheet = sheets[i];
      break;
    }
  }

  if (responsesSheet) {
    responsesSheet.getRange('Q1').setValue('Duration (hrs)');
    responsesSheet.getRange('R1').setValue('Week Number');
    responsesSheet.getRange('S1').setValue('Student Key');
    responsesSheet.getRange('Q1:S1')
      .setFontWeight('bold')
      .setBackground('#16213e')
      .setFontColor('#ffffff');
  }

  // ── Build Teacher Dashboard Tab ──────────────────────────────────

  var dashSheet = ss.insertSheet('Teacher Dashboard');
  dashSheet.getRange('A1').setValue('ENGINEERING LOG DASHBOARD')
    .setFontSize(14).setFontWeight('bold').setFontColor('#16213e');

  dashSheet.getRange('A2').setValue('Course:').setFontWeight('bold');
  dashSheet.getRange('B2').setValue('All');
  dashSheet.getRange('C2').setValue('Period:').setFontWeight('bold');
  dashSheet.getRange('D2').setValue('All');

  dashSheet.getRange('A4').setValue('TODAY\'S STATS')
    .setFontWeight('bold').setFontColor('#4361ee');
  dashSheet.getRange('A5').setValue('Submissions today:');
  dashSheet.getRange('B5').setFormula('=COUNTIF(\'Form Responses 1\'!G:G, TODAY())');
  dashSheet.getRange('C5').setValue('Avg rating today:');
  dashSheet.getRange('D5').setFormula('=IFERROR(AVERAGEIF(\'Form Responses 1\'!G:G, TODAY(), \'Form Responses 1\'!N:N), "--")');

  dashSheet.getRange('A7').setValue('THIS WEEK')
    .setFontWeight('bold').setFontColor('#4361ee');
  dashSheet.getRange('A8').setValue('Entries this week:');
  dashSheet.getRange('B8').setFormula(
    '=COUNTIFS(\'Form Responses 1\'!G:G, ">="&(TODAY()-WEEKDAY(TODAY(),2)+1), \'Form Responses 1\'!G:G, "<="&TODAY())'
  );

  dashSheet.getRange('A10').setValue('MISSING SUBMISSIONS TODAY')
    .setFontWeight('bold').setFontColor('#e63946');
  dashSheet.getRange('A11:D11').setValues([['Student Name', 'Email', 'Course', 'Period']])
    .setFontWeight('bold').setBackground('#fef1f2');

  dashSheet.getRange('A12').setFormula(
    '=IFERROR(QUERY(' +
    '{Roster!A:A, Roster!B:B, Roster!C:C, Roster!D:D, Roster!E:E},' +
    '"SELECT Col1, Col2, Col3, Col4 ' +
    'WHERE Col5 = TRUE ' +
    'AND Col2 IS NOT NULL ' +
    'AND NOT Col2 MATCHES \'" & ' +
    'TEXTJOIN("|", TRUE, IFERROR(FILTER(\'Form Responses 1\'!S:S, \'Form Responses 1\'!G:G = TODAY()), "NOMATCH")) & ' +
    '"\' ORDER BY Col4, Col1", 0), "All students submitted today!")'
  );

  dashSheet.setColumnWidth(1, 200);
  dashSheet.setColumnWidth(2, 250);
  dashSheet.setColumnWidth(3, 150);
  dashSheet.setColumnWidth(4, 80);
  dashSheet.setFrozenRows(1);

  // ── Build Student Lookup Tab ─────────────────────────────────────

  var lookupSheet = ss.insertSheet('Student Lookup');
  lookupSheet.getRange('A1').setValue('Student:').setFontWeight('bold');
  lookupSheet.getRange('B1').setValue('Select from dropdown...');

  var nameRule = SpreadsheetApp.newDataValidation()
    .requireValueInRange(rosterSheet.getRange('A2:A101'), true)
    .setAllowInvalid(false)
    .build();
  lookupSheet.getRange('B1').setDataValidation(nameRule);

  lookupSheet.getRange('D1').setValue('Total Hours:').setFontWeight('bold');
  lookupSheet.getRange('E1').setFormula(
    '=IFERROR(SUMPRODUCT((\'Form Responses 1\'!C:C=B1)*(\'Form Responses 1\'!Q:Q)), 0)'
  ).setFontColor('#4361ee').setFontWeight('bold').setFontSize(12);

  lookupSheet.getRange('F1').setValue('Avg Rating:').setFontWeight('bold');
  lookupSheet.getRange('G1').setFormula(
    '=IFERROR(TEXT(AVERAGEIF(\'Form Responses 1\'!C:C, B1, \'Form Responses 1\'!N:N), "0.0"), "--")'
  ).setFontColor('#2d9c2d').setFontWeight('bold').setFontSize(12);

  lookupSheet.getRange('H1').setValue('Entries:').setFontWeight('bold');
  lookupSheet.getRange('I1').setFormula(
    '=COUNTIF(\'Form Responses 1\'!C:C, B1)'
  ).setFontWeight('bold').setFontSize(12);

  lookupSheet.getRange('A3:H3').setValues([[
    'Date', 'Project', 'Time In', 'Time Out', 'Hours', 'Task', 'Skills', 'Rating'
  ]]).setFontWeight('bold').setBackground('#16213e').setFontColor('#ffffff');
  lookupSheet.setFrozenRows(3);

  lookupSheet.getRange('A4').setFormula(
    '=IFERROR(QUERY(\'Form Responses 1\'!A:Q, ' +
    '"SELECT G, F, H, I, Q, J, K, N WHERE C = \'" & B1 & "\' ORDER BY G DESC", 0), ' +
    '"No entries found. Select a student above.")'
  );

  lookupSheet.setColumnWidth(1, 100);
  lookupSheet.setColumnWidth(2, 150);
  lookupSheet.setColumnWidth(3, 90);
  lookupSheet.setColumnWidth(4, 90);
  lookupSheet.setColumnWidth(5, 70);
  lookupSheet.setColumnWidth(6, 250);
  lookupSheet.setColumnWidth(7, 180);
  lookupSheet.setColumnWidth(8, 70);

  // ── Log URLs ─────────────────────────────────────────────────────

  var formUrl = form.getPublishedUrl();
  var editUrl = form.getEditUrl();
  var sheetUrl = ss.getUrl();

  Logger.log('=== ENGINEERING LOG SYSTEM CREATED ===');
  Logger.log('');
  Logger.log('Form URL (for students):  ' + formUrl);
  Logger.log('Form Edit URL (for you):  ' + editUrl);
  Logger.log('Sheet URL:                ' + sheetUrl);
  Logger.log('');
  Logger.log('Form ID: ' + form.getId());
  Logger.log('Sheet ID: ' + ss.getId());
  Logger.log('');
  Logger.log('NEXT STEPS:');
  Logger.log('1. Open the Sheet and add the other .gs files in Apps Script');
  Logger.log('2. Set up triggers: onFormSubmit, dailyMissingReport (4pm), weeklyRollup (Sunday 8pm)');
  Logger.log('3. Deploy studentDashboard as a web app');
  Logger.log('4. Populate the Roster tab with student info');
  Logger.log('5. Post the pre-filled URLs in your LMS (see below)');
  Logger.log('');

  // ── Generate Pre-filled URLs ─────────────────────────────────────

  var items = form.getItems();
  var courseItemId = null;
  var periodItemId = null;

  for (var j = 0; j < items.length; j++) {
    if (items[j].getTitle() === 'Course') {
      courseItemId = items[j].getId();
    }
    if (items[j].getTitle() === 'Period') {
      periodItemId = items[j].getId();
    }
  }

  if (courseItemId && periodItemId) {
    var courseChoices = form.getItemById(courseItemId).asListItem().getChoices();
    Logger.log('PRE-FILLED URLs (post in your LMS per course/period):');
    Logger.log('');

    courseChoices.forEach(function(choice) {
      var course = choice.getValue();
      for (var p = 1; p <= 8; p++) {
        var url = formUrl +
          '?entry.' + courseItemId + '=' + encodeURIComponent(course) +
          '&entry.' + periodItemId + '=' + p;
        Logger.log(course + ' Period ' + p + ': ' + url);
      }
    });
  }

  Logger.log('');
  Logger.log('Done. The form is live and accepting responses.');
}
