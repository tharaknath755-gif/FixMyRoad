# FixMyRoad Test Cases

Manual and automated test cases for core validation, workflow rules, and edge cases.

---

## TC-01: Valid report submission
- **Preconditions:** Open the app on `#report`. Ensure browser storage (`localStorage` and `IndexedDB`) is available.
- **Steps:**
  1. Select a Category (e.g., `Pothole`) and Severity (e.g., `High`).
  2. Enter a Road name / landmark with at least 3 characters (e.g., `MG Road`).
  3. Enter a Description between 10 and 500 characters (e.g., `Deep pothole near the bus stop causing traffic slowdown.`).
  4. Attach 1 to 3 valid JPEG or PNG images, each `<= 5 MB` (`5 * 1024 * 1024` bytes).
  5. Click on the map to place a location marker (or click **Use my current location**).
  6. Click **Submit report**.
- **Expected Result:**
  - The form submits without errors.
  - A confirmation card displays **"Report submitted"** along with the newly generated complaint ID (`FMR-nnnnn`) and a **View complaint** link (`#track/FMR-nnnnn`).
  - The report is persisted in `localStorage` (`fmr`) with status `Submitted`, and its photos are stored in IndexedDB (`fmr-photos`).

---

## TC-02: Missing photo
- **Preconditions:** Open `#report`.
- **Steps:**
  1. Fill in a valid Category, Severity, Road name (`>= 3` chars), and Description (`10–500` chars).
  2. Click the map to place a location marker.
  3. Do not attach any photographs.
  4. Click **Submit report**.
- **Expected Result:**
  - Submission is blocked.
  - `#err` displays `Attach at least one photograph.`.
  - No new report is saved to `localStorage` or `IndexedDB`.

---

## TC-03: Wrong file type or file over 5 MB
- **Preconditions:** Open `#report`.
- **Steps:**
  1. In the **Photographs** file input, select a non-JPEG/PNG file (e.g., `.gif`, `.webp`, or `.pdf`).
  2. Next, select a JPEG or PNG file larger than `5 * 1024 * 1024` bytes (`5 MB`).
- **Expected Result:**
  - Both files are rejected and not added to the preview list (`#thumbs`).
  - `#err` displays `Only JPEG or PNG files up to 5 MB are allowed.`.

---

## TC-04: More than 3 photos
- **Preconditions:** Open `#report`.
- **Steps:**
  1. Attach 3 valid JPEG/PNG photographs (`<= 5 MB` each).
  2. Attempt to attach a 4th valid JPEG/PNG photograph (or select 4 valid files at once).
- **Expected Result:**
  - Only the first 3 photographs are accepted and shown in `#thumbs`.
  - The 4th photograph is ignored.
  - `#err` displays `Maximum 3 photographs.`.

---

## TC-05: Invalid complaint ID
- **Preconditions:** Open `#track`.
- **Steps:**
  1. Leave the tracking ID input empty and click **Track** (or press `Enter`).
  2. Enter a malformed ID (e.g., `ABC` or `FMR-12`) and click **Track** (or press `Enter`).
- **Expected Result:**
  - In both cases, `#detail` displays the error message `Enter an ID in the format FMR-00001.`.
  - Repeating the same invalid search refreshes the error display.

---

## TC-06: Non-existent complaint ID
- **Preconditions:** Open `#track`.
- **Steps:**
  1. Enter a properly formatted ID that does not exist in `reports` (e.g., `FMR-99999`).
  2. Click **Track** (or press `Enter`).
- **Expected Result:**
  - `#detail` displays `No complaint found with that ID.`.

---

## TC-07: Wrong admin login
- **Preconditions:** Open `#admin` while logged out.
- **Steps:**
  1. Enter an incorrect username and/or password (e.g., `admin` / `wrongpass`).
  2. Click **Log in** (or press `Enter`).
- **Expected Result:**
  - Login is denied and `sessionStorage.getItem('adm')` remains unset.
  - `#err` (`role="alert"`) displays `Invalid username or password.`.

---

## TC-08: Rejecting without a reason
- **Preconditions:** Log in to `#admin` with at least one report in `Submitted` or `Verified` status.
- **Steps:**
  1. Leave the **Remarks** input blank (or enter only whitespace) on an eligible report card.
  2. Click **Reject**.
- **Expected Result:**
  - An alert displays `A reason is required to reject a report.`.
  - The report's status and history remain unchanged.

---

## TC-09: Invalid status change
- **Preconditions:** Load the app with sample reports (e.g., `FMR-00001` in `Resolved` state, `FMR-00005` in `Submitted` state).
- **Steps:**
  1. Attempt an illegal transition via `setStatus` (e.g., `setStatus('FMR-00005', 'Resolved', 'skip')`, `setStatus('FMR-00001', 'Verified', 'reopen')`, or `setStatus('FMR-99999', 'Verified', '')`).
  2. Also verify in the `#admin` UI that only valid `NEXT[r.status]` action buttons are rendered and terminal reports (`Resolved`, `Rejected`) are excluded from the action queue.
- **Expected Result:**
  - `setStatus` returns `'Invalid status change.'` without modifying any report or saving to `localStorage`.
  - Disallowed transition buttons are not presented in the admin queue.

---

## TC-10: Empty dashboard
- **Preconditions:** Set `localStorage.setItem('fmr', '[]')` and load `#home` (reload the page).
- **Steps:**
  1. Navigate to `#home`.
  2. Inspect the stat cards, empty-state notice, and the three Chart.js charts.
- **Expected Result:**
  - The page renders without JavaScript errors or `NaN` values (`0` Total reports, `0` Verified reports, `0%` Acknowledged or resolved, `0%` Resolved, `0` Pending review).
  - An empty-state message (`No reports submitted yet.`) is shown.
  - All three dashboard charts initialize cleanly with zeroed data arrays.

---

## Accessibility & Responsive Notes
- All form controls (`#cat`, `#sev`, `#road`, `#desc`, `#files`, `#rname`, `#rcon`, `#q`, `#fs`, `#fc`, `#fv`, `#sort`, `#tid`, `#u`, `#p`, and per-report `#rm-*`) have linked `<label for="...">` elements.
- Error containers (`#err`), status notices (`#warn`, `#dup`), and dynamic result regions (`#thumbs`, `#coords`, `#list`, `#detail`) expose `role="alert"` / `role="status"` / `aria-live` attributes.
- Pressing `Tab` shows `:focus-visible` outlines across all links, buttons, and inputs; pressing `Escape` closes the mobile navigation drawer and returns focus to `#menu-btn`; pressing `Enter` submits both `#tform` and `#lform`.
- Layouts were verified at `320`, `375`, `768`, and `1280` px widths with zero horizontal overflow and `>= 44px` control heights.
