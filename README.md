# FixMyRoad

FixMyRoad is a front-end-only community road damage reporting portal. Citizens can report potholes, cracks, waterlogging, and other road hazards with photos and map coordinates, browse and filter existing complaints, track report progress by ID, and review submissions through a built-in demo administrator panel.

## Features

- **Dashboard (`#home`)**: Hero banner with **Report damage** and **View survey** actions, five summary stat cards (`metrics()`), empty-state notice, three Chart.js visualizations (status doughnut chart, category bar chart, and 30-day daily submissions line chart), and **Community Survey Highlights**.
- **Community Survey (`#survey`)**: Dedicated results section presenting anonymized findings from the 20-respondent commuter survey (`07 Dec 2026`), including summary KPIs, 4 Chart.js charts (pothole impact, prior reporting, most useful features, adoption barriers), commuter profile/experience progress bars, and anonymized community suggestions.
- **Report Damage (`#report`)**: Guided submission form with category, severity, road/landmark, description (`10–500` characters), up to 3 JPEG/PNG photographs (`<= 5 MB` each, `capture="environment"` for mobile cameras, canvas-compressed with white background fill, and removable previews), an interactive Leaflet location picker (with multi-provider tile fallback, offline grid fallback, geolocation, and manual Latitude/Longitude inputs), and a non-blocking duplicate warning if an active same-category report exists within 50 metres.
- **Complaints (`#complaints`)**: Searchable, filterable (status, category, severity), sortable (`Newest first` or `Severity (High to Low)`), and 10-per-page paginated list of submitted complaints.
- **Track (`#track`)**: Form lookup by complaint ID (`FMR-00001`), showing location, stored photographs from IndexedDB, and the status history timeline.
- **Admin (`#admin`)**: Session-gated review panel showing a queue summary of reports waiting for review, attached photographs loaded from IndexedDB, remark-validated status transitions (`Verified`, `Acknowledged`, `In Progress`, `Resolved`, `Rejected`), and an in-page confirmed **Reset demo data** action.
- **Resilient Storage**: Falls back to in-memory seed data with a visible warning banner (`#warn`) if `localStorage` is blocked or full, and cleans up saved IndexedDB photos if a submission fails.
- **Responsive Layout**: Adapts across mobile (`320 px`+), tablet, and desktop widths with a collapsible hamburger menu and `>= 44 px` touch targets.

## How to Run

No build step or backend server is required (internet access is needed to load Leaflet, Chart.js, and OpenStreetMap map tiles):

1. Open `index.html` directly in a modern browser, **or** serve the directory with any static HTTP server:
   ```sh
   npx serve .
   ```
   *(Alternatively, run `python -m http.server 8000` and open `http://localhost:8000`.)*
2. See [TESTING.md](TESTING.md) for manual and automated test cases.

## Demo Admin Login

Open `#admin` from the navigation bar and sign in with:

- **Username:** `admin`
- **Password:** `admin123`

*(Prototype note: authentication is stored in `sessionStorage` on the client for demonstration purposes only.)*

## Technology Used

- **HTML5 & CSS3**: Semantic markup, CSS custom properties, Flexbox/Grid responsive layout, and media queries.
- **Vanilla JavaScript (ES6+)**: Hash-based SPA routing, form validation, Haversine distance calculation, and HTML escaping.
- **Leaflet `1.9.4`** (via cdnjs with jsDelivr/unpkg fallbacks) & **Esri World Street Map / OpenTopoMap** tiles: Interactive report location picker map with offline grid fallback.
- **Chart.js `4.4.1`** (via cdnjs): Dashboard doughnut, bar, and line charts.
- **Browser APIs**: `localStorage` (reports), `sessionStorage` (demo admin session), `IndexedDB` (compressed photo storage), Geolocation API, and HTML5 `<canvas>` (image resizing/compression).

## Project Structure

```text
FIX/
├── index.html   # SPA shell, navigation header, warning banner, and CDN scripts
├── style.css    # Responsive styles, theme variables, focus rings, and 44px touch targets
├── app.js       # Storage service, seed data, views, charts, maps, router, and handlers
├── TESTING.md   # Test cases (TC-01 to TC-10) and accessibility/responsive verification notes
└── README.md    # Project overview, features, setup, demo login, and accessibility summary
```

## Accessibility

- **Linked form labels**: Every form input, select, and textarea across Report, Complaints, Track, Admin Login, and Admin Remarks has a matching `<label for="...">` (using `.sr-only` where inputs are inline).
- **Alt text & ARIA semantics**: Descriptive `alt` text on uploaded previews, complaint detail photos, and admin review photos; `role="img"` and `aria-label` on dashboard charts; `role="application"` / `role="region"` on maps; `role="alert"` / `role="status"` / `aria-live` on errors, warnings, duplicate notices, coordinates, and dynamic lists; `role="alertdialog"` on the in-page reset confirmation; and `aria-label` / `aria-expanded` / `aria-controls` on navigation landmarks and the mobile menu toggle.
- **Keyboard navigation & focus**: Includes a **Skip to main content** link (`.skip-link`), `<form>` submission on both Track (`#tform`) and Admin Login (`#lform`) so `Enter` submits, `Escape` key handling to close the mobile menu and return focus to `#menu-btn`, focus management on the reset confirmation dialog, `>= 44 px` touch/click targets for buttons and inputs, and high-contrast `:focus-visible` outlines.
- **Color contrast (`>= 4.5:1`)**: Status badge colors (`COL`), muted footer text (`#475569`), primary/secondary/danger buttons, links, and disabled button styling (`#334155` on `#cbd5e1`) meet WCAG AA contrast ratios.
