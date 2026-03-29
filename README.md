# Student Engineering Log

A daily accountability and activity tracking system for project-based classes (engineering, robotics, CTE, maker labs, etc.). Students log their work at the end of each session via a Google Form. Teachers get a real-time dashboard, missing submission alerts, and weekly rollups -- all inside Google Sheets.

Built by a high school engineering teacher who got tired of chasing students for documentation.

## What It Does

- **Students** fill out a 2-minute Google Form at the end of each class
- **The form** captures: date, time in/out, task description, skills used, progress, evidence links, self-rating (1-5), reflection, and goals
- **Google Sheets** stores everything with auto-computed duration and week numbers
- **Teacher Dashboard** shows who submitted today, who's missing, and class stats
- **Student Lookup** tab lets you pull up any student's full history
- **Weekly Rollup** script generates a per-student summary every Sunday (great for grading)
- **Daily Missing Report** emails you at end of day with a list of students who didn't submit
- **Student Dashboard** (optional web app) lets students view their own data and stats
- **LMS Integration** -- includes a Canvas-safe HTML instruction page for students

## Architecture

```
Google Form  ──>  Google Sheet  ──>  Teacher Dashboard (Sheet tab)
(students)        (responses)        Student Lookup (Sheet tab)
                  + Roster tab       Weekly Rollup (Sheet tab)
                  + Auto-compute     Student Web App (Apps Script)
```

## Quick Start

### Step 1: Create the Form + Sheet (5 minutes)

1. Go to [script.google.com](https://script.google.com) and create a new project
2. Paste the contents of [`apps-script/createForm.gs`](apps-script/createForm.gs) into Code.gs
3. Click **Run > createEngineeringLogForm**
4. Authorize when prompted (needs Forms + Sheets + Drive scopes)
5. Check the Execution Log for your Form URL, Sheet URL, and pre-filled URLs

This creates everything: the form, the linked sheet, the Roster tab, the Teacher Dashboard, and the Student Lookup -- all in one click.

### Step 2: Add Automation Scripts (10 minutes)

Open the linked Google Sheet, go to **Extensions > Apps Script**, and add these as separate files:

| File | What It Does |
|------|-------------|
| [`onFormSubmit.gs`](apps-script/onFormSubmit.gs) | Auto-computes duration, week number, and flags low ratings on every submission |
| [`dailyMissingReport.gs`](apps-script/dailyMissingReport.gs) | Emails you a list of missing students daily |
| [`weeklyRollup.gs`](apps-script/weeklyRollup.gs) | Generates a weekly per-student summary |
| [`studentDashboard.gs`](apps-script/studentDashboard.gs) | Server code for the student-facing web app |
| [`studentDashboard.html`](apps-script/studentDashboard.html) | Client HTML for the student-facing web app |

**Important:** Update `TEACHER_EMAIL` in `dailyMissingReport.gs` and `weeklyRollup.gs` to your own email address.

### Step 3: Set Up Triggers

In the Apps Script editor, go to **Triggers** (clock icon) and add:

| Function | Event Source | Type |
|----------|-------------|------|
| `onFormSubmit` | From spreadsheet | On form submit |
| `dailyMissingReport` | Time-driven | Day timer, 4pm-5pm |
| `weeklyRollup` | Time-driven | Week timer, Sunday 8pm-9pm |

### Step 4: Populate the Roster

Open the **Roster** tab in the Sheet and add your students:

| Student Name | Email | Course | Period | Active | Notes |
|-------------|-------|--------|--------|--------|-------|
| Doe, Jane | jdoe@school.edu | Robotics | 3 | TRUE | |

The Active checkbox controls who shows up in missing reports. Uncheck students who transfer out.

### Step 5: Share with Students

- **Post the form URL** in your LMS (Canvas, Google Classroom, Schoology, etc.)
- **Use pre-filled URLs** per class section so Course and Period are already set (the setup script generates these)
- **Print QR codes** for the lab -- students scan and fill out on their phone or Chromebook
- **Optional:** Copy [`templates/student-instructions-lms.html`](templates/student-instructions-lms.html) into your LMS page editor (HTML mode) for a styled instruction page

### Step 6: Deploy the Student Dashboard (Optional)

In Apps Script: **Deploy > New deployment > Web app**
- Execute as: Me
- Who has access: Anyone within your organization

Students visit the URL and see only their own data -- entries, stats, top skills, and their latest goal.

## Customization

### Changing Courses

Edit the `createForm.gs` script before running it. Find the Course choices and replace with your own:

```javascript
courseItem.setChoices([
  courseItem.createChoice('Your Course 1'),
  courseItem.createChoice('Your Course 2'),
  courseItem.createChoice('Your Course 3')
]);
```

### Changing Skills

Find the Skills Used choices in `createForm.gs` and replace:

```javascript
skillsItem.setChoices([
  skillsItem.createChoice('Soldering'),
  skillsItem.createChoice('3D Printing'),
  // ... add your own
]);
```

Also update the `SKILL_COLORS` object in `studentDashboard.html` to match.

### Changing the Timezone

The scripts use `'America/Chicago'` (Central Time). Search and replace with your timezone:
- `America/New_York` (Eastern)
- `America/Denver` (Mountain)
- `America/Los_Angeles` (Pacific)

### Changing the Rating Scale

The form uses a 1-5 scale. To modify labels, edit the `ratingItem` in `createForm.gs`:

```javascript
ratingItem.setLabels('Not productive', 'Highly productive');
```

## File Reference

```
apps-script/
  createForm.gs              -- Run once to create the form + sheet + dashboard
  onFormSubmit.gs             -- Trigger: auto-compute on every submission
  dailyMissingReport.gs      -- Trigger: daily missing student email
  weeklyRollup.gs            -- Trigger: weekly per-student summary
  studentDashboard.gs        -- Web app server code (student view)
  studentDashboard.html      -- Web app client HTML (student view)
  sheet-formulas.md          -- Reference for all Sheet formulas used

templates/
  activity-log-standalone.html    -- Standalone HTML version (opens in browser, print to PDF)
  student-instructions-lms.html   -- LMS-safe instruction page (inline styles, no scripts)

supabase/
  001_engineering_logs.sql   -- Optional: Supabase table for archiving/querying
```

## LMS Compatibility

Canvas (and most LMS platforms) strip `<style>`, `<script>`, and `<form>` elements from page HTML. The `student-instructions-lms.html` template uses only inline styles and standard HTML -- no JavaScript, no form elements. Paste it directly into your LMS page editor in HTML mode.

The standalone `activity-log-standalone.html` is a fully interactive version that works when opened directly in a browser. You can upload it to your LMS as a file for students to download, but it won't render inline.

## Optional: Supabase Archive

If you want to archive data outside Google Sheets (for SQL queries, cross-semester analysis, or integration with other tools), the `supabase/001_engineering_logs.sql` migration creates a PostgreSQL table. Set up a nightly sync script on your machine to pull new rows from the Sheet and POST them to Supabase.

## Requirements

- Google Workspace (the kind schools already have)
- That's it

No servers, no API keys, no npm install, no Docker. Everything runs inside Google's infrastructure that your school already pays for.

## License

MIT. Use it, modify it, share it with other teachers.

## Credits

Built by [David Berry](https://github.com/txdbe), high school engineering teacher. Originally developed as part of a NASA HUNCH classroom workflow.

If you use this in your classroom, I'd love to hear about it -- open an issue or drop me a line.
