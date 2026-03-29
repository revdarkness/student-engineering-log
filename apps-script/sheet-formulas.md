# Google Sheet Formula Reference

Formulas for the Teacher Dashboard and Student Lookup tabs.
Copy these into the appropriate cells after creating the tabs.

---

## Teacher Dashboard Tab

### Setup
- Cell B1: Course filter (data validation from Roster!C:C unique values)
- Cell D1: Period filter (data validation from Roster!D:D unique values)

### A. Missing Submissions Today (starts at row 4)

**Header row 3:**
| A3 | B3 | C3 | D3 |
|----|----|----|-----|
| Student Name | Email | Course | Period |

**A4 (array formula -- fills down automatically):**
```
=IFERROR(QUERY(
  {Roster!A:A, Roster!B:B, Roster!C:C, Roster!D:D, Roster!E:E},
  "SELECT Col1, Col2, Col3, Col4
   WHERE Col5 = TRUE
   AND Col2 IS NOT NULL
   AND NOT Col2 MATCHES '"
   & TEXTJOIN("|", TRUE,
       FILTER('Form Responses 1'!B:B,
         'Form Responses 1'!G:G = TODAY()))
   & "'
   ORDER BY Col4, Col1",
  0
), "All students submitted today!")
```

If you need to filter by course/period, wrap with additional WHERE clauses referencing B1/D1.

### B. Weekly Heat Map (starts at row 20)

This is best built manually or with a script since QUERY can't easily pivot by day-of-week. The weeklyRollup.gs script generates the Weekly Rollup tab which serves the same purpose.

### C. Class Stats (row 16)

**Total entries today:**
```
=COUNTIF('Form Responses 1'!G:G, TODAY())
```

**Average rating today:**
```
=IFERROR(AVERAGEIF('Form Responses 1'!G:G, TODAY(), 'Form Responses 1'!N:N), "--")
```

**Total entries this week:**
```
=COUNTIFS('Form Responses 1'!G:G, ">="&(TODAY()-WEEKDAY(TODAY(),2)+1), 'Form Responses 1'!G:G, "<="&TODAY())
```

---

## Student Lookup Tab

### Setup
- Cell B1: Student dropdown (data validation from Roster!A:A)

### Student entries (starts at row 4)

**Header row 3:**
| A3 | B3 | C3 | D3 | E3 | F3 | G3 | H3 |
|----|----|----|----|----|----|----|-----|
| Date | Project | Time In | Time Out | Hours | Task | Skills | Rating |

**A4 (array formula):**
```
=IFERROR(QUERY(
  'Form Responses 1'!A:Q,
  "SELECT G, F, H, I, Q, J, K, N
   WHERE C = '" & B1 & "'
   ORDER BY G DESC",
  0
), "No entries found for this student.")
```

### Stats (row 1-2 area, to the right)

**Total hours (F1):**
```
=IFERROR(SUMPRODUCT(('Form Responses 1'!C:C=B1)*('Form Responses 1'!Q:Q)), 0)
```

**Average rating (F2):**
```
=IFERROR(AVERAGEIF('Form Responses 1'!C:C, B1, 'Form Responses 1'!N:N), "--")
```

**Total entries (H1):**
```
=COUNTIF('Form Responses 1'!C:C, B1)
```

**Most recent goal (H2):**
```
=IFERROR(INDEX('Form Responses 1'!P:P,
  MATCH(2, 1/('Form Responses 1'!C:C=B1), 1)), "")
```

---

## Roster Tab Notes

- Column E (Active) should be a checkbox (Data > Data validation > Checkbox)
- Freeze row 1
- Add conditional formatting: if E = FALSE, gray out the row

---

## Conditional Formatting Rules (Teacher Dashboard)

Apply to the missing submissions range:
- If cell is not empty: background #fef1f2 (light red) -- these are students who haven't submitted

Apply to rating cells in Student Lookup:
- Value = 1: background #fef1f2
- Value = 2: background #fff3e0
- Value = 3: background #fffde7
- Value = 4: background #e8f5e9
- Value = 5: background #c8e6c9
