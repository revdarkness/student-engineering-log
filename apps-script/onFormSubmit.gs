/**
 * onFormSubmit -- Runs on every form submission.
 *
 * Responsibilities:
 * 1. Compute duration (hours) from Time In / Time Out
 * 2. Compute ISO week number from session date
 * 3. Normalize email to lowercase for reliable lookups
 * 4. Flag rows with self-rating 1 or 2 (red background)
 *
 * Setup:
 *   Triggers > Add Trigger > onFormSubmit > From spreadsheet > On form submit
 *
 * Expected Sheet columns (Form Responses 1):
 *   A: Timestamp
 *   B: Email Address
 *   C: Student Name
 *   D: Course
 *   E: Period
 *   F: Project Name
 *   G: Date
 *   H: Time In
 *   I: Time Out
 *   J: Task Description
 *   K: Skills Used
 *   L: Progress Made
 *   M: Evidence / Artifacts
 *   N: Self-Rating
 *   O: Reflection
 *   P: Goals for Next Session
 *   --- Computed ---
 *   Q: Duration (hours)
 *   R: Week Number
 *   S: Student Key (lowercase email)
 */

// Column indices (1-based)
var COL = {
  EMAIL: 2,
  DATE: 7,
  TIME_IN: 8,
  TIME_OUT: 9,
  SELF_RATING: 14,
  DURATION: 17,
  WEEK_NUM: 18,
  STUDENT_KEY: 19
};

function onFormSubmit(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Form Responses 1');
  if (!sheet) return;

  var row = sheet.getLastRow();

  // -- Duration --
  var timeIn = sheet.getRange(row, COL.TIME_IN).getValue();
  var timeOut = sheet.getRange(row, COL.TIME_OUT).getValue();
  var duration = computeDuration_(timeIn, timeOut);
  sheet.getRange(row, COL.DURATION).setValue(duration).setNumberFormat('0.00');

  // -- Week Number --
  var sessionDate = sheet.getRange(row, COL.DATE).getValue();
  var weekNum = getISOWeek_(new Date(sessionDate));
  sheet.getRange(row, COL.WEEK_NUM).setValue(weekNum);

  // -- Student Key --
  var email = sheet.getRange(row, COL.EMAIL).getValue();
  sheet.getRange(row, COL.STUDENT_KEY).setValue(String(email).toLowerCase().trim());

  // -- Flag low ratings --
  var rating = sheet.getRange(row, COL.SELF_RATING).getValue();
  if (rating && rating <= 2) {
    sheet.getRange(row, 1, 1, sheet.getLastColumn()).setBackground('#fef1f2');
  }

  // -- Add headers if this is the first submission --
  if (row === 2) {
    addComputedHeaders_(sheet);
  }
}

/**
 * Compute duration in hours between two time values.
 * Google Sheets stores times as Date objects or fractional day numbers.
 */
function computeDuration_(timeIn, timeOut) {
  if (!timeIn || !timeOut) return 0;

  var msIn, msOut;

  if (timeIn instanceof Date) {
    msIn = timeIn.getHours() * 60 + timeIn.getMinutes();
  } else {
    // Fractional day (e.g., 0.5 = noon)
    msIn = Math.round(timeIn * 24 * 60);
  }

  if (timeOut instanceof Date) {
    msOut = timeOut.getHours() * 60 + timeOut.getMinutes();
  } else {
    msOut = Math.round(timeOut * 24 * 60);
  }

  var diffMinutes = msOut - msIn;
  if (diffMinutes <= 0) return 0;

  return Math.round(diffMinutes / 60 * 100) / 100;
}

/**
 * Get ISO week number for a date.
 */
function getISOWeek_(date) {
  if (!date || isNaN(date.getTime())) return '';
  var d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  var dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

/**
 * Add headers for computed columns (runs once on first submission).
 */
function addComputedHeaders_(sheet) {
  sheet.getRange(1, COL.DURATION).setValue('Duration (hrs)');
  sheet.getRange(1, COL.WEEK_NUM).setValue('Week Number');
  sheet.getRange(1, COL.STUDENT_KEY).setValue('Student Key');
}
