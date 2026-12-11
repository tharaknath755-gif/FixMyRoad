/* FixMyRoad - front-end prototype. Data: localStorage (reports) + IndexedDB (photos). */

/* ---------- Domain constants & micro-utilities ---------- */
const ST = ['Submitted', 'Verified', 'Acknowledged', 'In Progress', 'Resolved', 'Rejected'];
const NEXT = {
  Submitted: ['Verified', 'Rejected'],
  Verified: ['Acknowledged', 'Rejected'],
  Acknowledged: ['In Progress'],
  'In Progress': ['Resolved'],
  Resolved: [],
  Rejected: []
};
// All badge colors meet WCAG AA (>= 4.5:1) contrast with white text.
const COL = {
  Submitted: '#475569',
  Verified: '#1d5fa3',
  Acknowledged: '#6d4c9e',
  'In Progress': '#8a4b08',
  Resolved: '#166534',
  Rejected: '#b91c1c'
};
const CATS = ['Pothole', 'Crack', 'Broken edge', 'Waterlogged road', 'Missing manhole cover', 'Other'];
const SEV_RANK = { High: 3, Medium: 2, Low: 1 };

// Aggregate data from the community road-condition survey conducted on 07 Dec 2026 (n = 20).
const SURVEY = {
  total: 20,
  date: '07 Dec 2026',
  avgCondition: 3.0,
  avgLikelihood: 3.45,
  likelyCount: 11,
  affected: [
    ['Vehicle damage or delay', 10],
    ['Accident or injury', 6],
    ['Not affected', 4]
  ],
  commuters: [
    ['Two-wheeler rider', 12],
    ['Public transport user', 5],
    ['Pedestrian', 2],
    ['Car / auto driver', 1]
  ],
  travel: [
    ['Daily', 15],
    ['A few times a week', 4],
    ['Occasionally', 1]
  ],
  reportedBefore: [
    ['Yes', 5],
    ["No, felt it wouldn't help", 8],
    ["No, didn't know how", 5],
    ['No, other reason', 2]
  ],
  experience: [
    ['No response', 7],
    ['Acknowledged, no action', 5],
    ['Not applicable', 5],
    ['Problem resolved', 3]
  ],
  features: [
    ['Pin location on a map', 7],
    ['Track complaint status by ID', 4],
    ['Photo upload', 4],
    ['View all reported damage on a map', 4],
    ['Dashboard of resolved vs. pending', 1]
  ],
  barriers: [
    ['Doubt that action will be taken', 8],
    ['Takes too much time', 6],
    ['Nothing', 5],
    ['Privacy concerns', 1]
  ],
  notes: [
    'Maybe a voice assistant which avoids typing at crucial situations',
    'Recognised by a trusted gov or private corporation',
    'Take the potholes as an input and later inform the govt to fix it on priority'
  ]
};

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));
const fmt = d => new Date(d).toLocaleDateString('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Kolkata'
});
const badge = s => `<span class="badge" style="background:${COL[s] || '#475569'}">${esc(s)}</span>`;

/* ---------- Storage service (only place that touches browser storage) ---------- */
const Store = {
  all() {
    try { return JSON.parse(localStorage.getItem('fmr')); }
    catch { return null; }
  },
  save(list) {
    try { localStorage.setItem('fmr', JSON.stringify(list)); return true; }
    catch { return false; }
  },
  db() {
    return new Promise((ok, no) => {
      const req = indexedDB.open('fmr-photos', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('p');
      req.onsuccess = () => ok(req.result);
      req.onerror = no;
    });
  },
  async putPhoto(id, data) {
    const d = await this.db();
    return new Promise((ok, no) => {
      const t = d.transaction('p', 'readwrite');
      t.objectStore('p').put(data, id);
      t.oncomplete = ok;
      t.onerror = no;
    });
  },
  async getPhoto(id) {
    const d = await this.db();
    return new Promise(ok => {
      const q = d.transaction('p').objectStore('p').get(id);
      q.onsuccess = () => ok(q.result);
      q.onerror = () => ok(null);
    });
  },
  async delPhoto(id) {
    try {
      const d = await this.db();
      return new Promise(ok => {
        const t = d.transaction('p', 'readwrite');
        t.objectStore('p').delete(id);
        t.oncomplete = () => ok(true);
        t.onerror = () => ok(false);
      });
    } catch {
      return false;
    }
  },
  async clearPhotos() {
    try {
      const d = await this.db();
      return new Promise(ok => {
        const t = d.transaction('p', 'readwrite');
        t.objectStore('p').clear();
        t.oncomplete = () => ok(true);
        t.onerror = () => ok(false);
      });
    } catch {
      return false;
    }
  }
};

/* ---------- Seed (sample) data & initial state ---------- */
function seed() {
  const chain = ['Submitted', 'Verified', 'Acknowledged', 'In Progress', 'Resolved'];
  const rows = [
    ['Pothole', 'High', 'MG Road near Trinity Circle', 12.9756, 77.6068, 'Resolved', 20],
    ['Crack', 'Medium', 'Indiranagar 100 Feet Road', 12.9784, 77.6408, 'In Progress', 14],
    ['Waterlogged road', 'High', 'Silk Board Junction', 12.9177, 77.6233, 'Acknowledged', 9],
    ['Pothole', 'Medium', 'Bannerghatta Road, Jayanagar', 12.9299, 77.5838, 'Verified', 5],
    ['Missing manhole cover', 'High', 'Koramangala 80 Feet Road', 12.9352, 77.6245, 'Submitted', 2],
    ['Broken edge', 'Low', 'Hebbal service road', 13.0358, 77.597, 'Submitted', 1],
    ['Other', 'Low', 'Duplicate sample entry', 12.97, 77.59, 'Rejected', 6]
  ];
  return rows.map((r, i) => {
    const t0 = Date.now() - r[6] * 864e5;
    const path = r[5] === 'Rejected' ? ['Submitted', 'Rejected'] : chain.slice(0, chain.indexOf(r[5]) + 1);
    return {
      id: 'FMR-' + String(i + 1).padStart(5, '0'),
      category: r[0],
      severity: r[1],
      road: r[2],
      desc: 'Sample report for demonstration of the portal.',
      lat: r[3],
      lng: r[4],
      photos: [],
      name: '',
      contact: '',
      status: r[5],
      verified: !['Submitted', 'Rejected'].includes(r[5]),
      created: new Date(t0).toISOString(),
      updated: new Date(t0 + (path.length - 1) * 864e5 / 2).toISOString(),
      history: path.map((s, k) => ({
        from: k ? path[k - 1] : null,
        to: s,
        remarks: k ? 'Sample update' : '',
        by: k ? 'admin' : 'Citizen',
        at: new Date(t0 + k * 864e5 / 2).toISOString()
      }))
    };
  });
}

let storageWarn = false;
const loaded = Store.all();
let reports = Array.isArray(loaded) ? loaded : null;
// Fall back to in-memory seed data if localStorage is missing, blocked, or full.
if (!reports) {
  reports = seed();
  if (!Store.save(reports)) storageWarn = true;
}

/** Displays or hides the persistent storage warning banner outside #app. */
function showWarn() {
  const w = $('#warn');
  if (!w) return;
  w.hidden = !storageWarn;
  if (storageWarn) {
    w.textContent = 'Browser storage is unavailable or full. Changes are kept in memory for this session only.';
  }
}

/* ---------- Metrics (definitions as per SRS Section 7.3) ---------- */
function metrics() {
  const n = s => reports.filter(r => r.status === s).length;
  const total = reports.length;
  const rej = n('Rejected');
  const valid = total - rej;
  const ar = n('Acknowledged') + n('In Progress') + n('Resolved');
  return {
    total,
    rej,
    counts: ST.map(s => [s, n(s)]),
    verified: reports.filter(r => r.verified).length,
    pending: n('Submitted'),
    arPct: valid ? Math.round(ar / valid * 100) : 0,
    resPct: valid ? Math.round(n('Resolved') / valid * 100) : 0
  };
}

/* ---------- View state & templates ---------- */
let map = null;
let pics = [];
let pick = null;
let charts = [];
// Monotonic sequence counters prevent stale async IndexedDB reads from overwriting newer views.
let detailSeq = 0;
let adminSeq = 0;
let page = 1;
let admSession = false;
const getAdm = () => { try { return sessionStorage.getItem('adm') === '1' || admSession; } catch { return admSession; } };
const setAdm = v => { admSession = !!v; try { v ? sessionStorage.setItem('adm', '1') : sessionStorage.removeItem('adm'); } catch {} };

const views = {
  home() {
    const m = metrics();
    const pct = n => Math.round(n / SURVEY.total * 100);
    const affectedCount = SURVEY.affected[0][1] + SURVEY.affected[1][1];
    const neverReported = SURVEY.total - SURVEY.reportedBefore[0][1];
    return `<section class="hero">
      <div>
        <span class="eyebrow">Community Road Safety Portal</span>
        <h1>FixMyRoad</h1>
        <p>Report potholes, cracks, waterlogging, and road hazards in your neighbourhood and track repairs in real time.</p>
      </div>
      <div class="hero-actions">
        <a class="btn" href="#report">Report damage</a>
        <a class="btn btn-ghost" href="#survey">View survey</a>
      </div>
    </section>
    <div class="stats">
      <div class="stat"><b>${m.total}</b>Total reports</div><div class="stat"><b>${m.verified}</b>Verified reports</div>
      <div class="stat"><b>${m.arPct}%</b>Acknowledged or resolved</div><div class="stat"><b>${m.resPct}%</b>Resolved</div>
      <div class="stat"><b>${m.pending}</b>Pending review</div></div>
    ${m.total ? '' : '<p class="card">No reports submitted yet.</p>'}
    <div class="row" style="margin-top:14px">
      <div class="card"><b>Reports by status</b><div style="position:relative;height:240px;margin-top:8px"><canvas id="c-status" role="img" aria-label="Doughnut chart of reports by status"></canvas></div></div>
      <div class="card"><b>Reports by category</b><div style="position:relative;height:240px;margin-top:8px"><canvas id="c-cat" role="img" aria-label="Bar chart of reports by category"></canvas></div></div>
    </div>
    <div class="card"><b>Reports submitted (last 30 days)</b><div style="position:relative;height:240px;margin-top:8px"><canvas id="c-daily" role="img" aria-label="Line chart of reports submitted over the last 30 days"></canvas></div></div>
    <section aria-labelledby="survey-home-title">
      <div class="section-head">
        <h2 id="survey-home-title">Community Survey Highlights (${SURVEY.total} respondents, ${SURVEY.date})</h2>
        <a class="btn" href="#survey">View full survey</a>
      </div>
      <div class="stats">
        <div class="stat"><b>${pct(affectedCount)}%</b>Affected by potholes<small>${affectedCount} of ${SURVEY.total} respondents</small></div>
        <div class="stat"><b>${pct(neverReported)}%</b>Never reported before<small>Top reason: felt it wouldn't help</small></div>
        <div class="stat"><b>${SURVEY.avgLikelihood.toFixed(2)} / 5</b>Portal adoption score<small>${SURVEY.likelyCount} rated 4 or 5</small></div>
        <div class="stat"><b>${SURVEY.features[0][1]} / ${SURVEY.total}</b>Want map pinning<small>Most requested feature</small></div>
      </div>
    </section>`;
  },

  survey() {
    const pct = n => Math.round(n / SURVEY.total * 100);
    const affectedCount = SURVEY.affected[0][1] + SURVEY.affected[1][1];
    const neverReported = SURVEY.total - SURVEY.reportedBefore[0][1];
    const meter = items => items.map(([label, val]) => `
      <div class="meter-row"><span>${esc(label)}</span><b>${val} (${pct(val)}%)</b></div>
      <div class="meter-track"><div class="meter-fill" style="width:${pct(val)}%"></div></div>
    `).join('');
    return `<h1>Community Survey</h1>
      <p class="sub">Findings from ${SURVEY.total} local commuter responses collected on ${SURVEY.date} (anonymized).</p>
      <div class="stats">
        <div class="stat"><b>${SURVEY.total}</b>Respondents<small>${SURVEY.travel[0][1]} travel daily</small></div>
        <div class="stat"><b>${pct(affectedCount)}%</b>Affected by potholes<small>${SURVEY.affected[1][1]} had accidents/injuries</small></div>
        <div class="stat"><b>${SURVEY.avgCondition.toFixed(1)} / 5</b>Avg road rating<small>Local road condition</small></div>
        <div class="stat"><b>${SURVEY.avgLikelihood.toFixed(2)} / 5</b>Likely to use portal<small>${pct(SURVEY.likelyCount)}% rated 4 or 5</small></div>
        <div class="stat"><b>${pct(neverReported)}%</b>Never reported before<small>Only ${SURVEY.reportedBefore[0][1]} reported prior</small></div>
      </div>
      <div class="row">
        <div class="card"><b>Impact of potholes &amp; damaged roads</b><div style="position:relative;height:240px;margin-top:8px"><canvas id="s-impact" role="img" aria-label="Doughnut chart of survey respondents affected by potholes"></canvas></div></div>
        <div class="card"><b>Have you reported road damage before?</b><div style="position:relative;height:240px;margin-top:8px"><canvas id="s-reported" role="img" aria-label="Doughnut chart of prior road damage reporting"></canvas></div></div>
      </div>
      <div class="row">
        <div class="card"><b>Most useful portal features</b><div style="position:relative;height:250px;margin-top:8px"><canvas id="s-features" role="img" aria-label="Bar chart of most useful features requested in survey"></canvas></div></div>
        <div class="card"><b>What would stop users from reporting?</b><div style="position:relative;height:250px;margin-top:8px"><canvas id="s-barriers" role="img" aria-label="Bar chart of barriers to using the portal"></canvas></div></div>
      </div>
      <div class="row">
        <div class="card"><b>Commuter profile</b><div class="meter">${meter(SURVEY.commuters)}</div></div>
        <div class="card"><b>Past reporting experience</b><div class="meter">${meter(SURVEY.experience)}</div></div>
      </div>
      <div class="card">
        <b>Community suggestions</b>
        ${SURVEY.notes.map(q => `<blockquote class="quote">&ldquo;${esc(q)}&rdquo;</blockquote>`).join('')}
      </div>`;
  },

  report() {
    pics = [];
    pick = null;
    return `<h1>Report Road Damage</h1><div class="card"><div class="row">
      <div><label for="cat">Category *</label><select id="cat" aria-required="true">${CATS.map(c => `<option>${c}</option>`).join('')}</select></div>
      <div><label for="sev">Severity *</label><select id="sev" aria-required="true"><option>Low</option><option selected>Medium</option><option>High</option></select></div></div>
      <label for="road">Road name / landmark *</label><input id="road" maxlength="100" aria-required="true">
      <label for="desc">Description * (10 to 500 characters)</label><textarea id="desc" rows="3" maxlength="500" aria-required="true"></textarea>
      <label for="files">Photographs * (1 to 3 JPEG or PNG images, up to 5 MB each)</label><input type="file" id="files" accept="image/jpeg,image/png" capture="environment" multiple aria-required="true">
      <div class="thumbs" id="thumbs" aria-live="polite"></div>
      <label for="pick">Location * (click the map to place the marker)</label><div id="pick" class="map" role="application" aria-label="Interactive map to select damage location"></div>
      <p><button class="alt" data-act="geo" type="button">Use my current location</button> <span id="coords" aria-live="polite">No location selected</span></p>
      <div class="row">
        <div><label for="mlat">Latitude (optional manual entry)</label><input id="mlat" type="number" step="any" min="-90" max="90" placeholder="e.g. 12.971600"></div>
        <div><label for="mlng">Longitude (optional manual entry)</label><input id="mlng" type="number" step="any" min="-180" max="180" placeholder="e.g. 77.594600"></div>
      </div>
      <p id="dup" role="status" aria-live="polite" hidden style="background:#fff3cd;border:1px solid #e0a030;color:#664d03;padding:8px 10px;border-radius:5px;font-size:.9rem"></p>
      <div class="row"><div><label for="rname">Your name (optional)</label><input id="rname" maxlength="50" autocomplete="name"></div>
      <div><label for="rcon">Contact (optional, never shown publicly)</label><input id="rcon" maxlength="60"></div></div>
      <p class="err" id="err" role="alert" aria-live="assertive"></p><button data-act="submit" type="button">Submit report</button></div>`;
  },

  complaints() {
    page = 1;
    return `<h1>Complaints</h1><div class="card row">
      <label for="q" class="sr-only">Search complaints</label><input id="q" placeholder="Search ID, road or keyword">
      <label for="fs" class="sr-only">Filter by status</label><select id="fs"><option value="">All statuses</option>${ST.map(s => `<option>${s}</option>`).join('')}</select>
      <label for="fc" class="sr-only">Filter by category</label><select id="fc"><option value="">All categories</option>${CATS.map(c => `<option>${c}</option>`).join('')}</select>
      <label for="fv" class="sr-only">Filter by severity</label><select id="fv"><option value="">All severities</option><option>High</option><option>Medium</option><option>Low</option></select>
      <label for="sort" class="sr-only">Sort complaints</label><select id="sort"><option value="newest">Newest first</option><option value="sev">Severity (High to Low)</option></select></div>
      <div id="list" aria-live="polite"></div><nav id="pager" aria-label="Complaints pagination"></nav>`;
  },

  track(id) {
    return `<h1>Track a Complaint</h1><form class="card row" id="tform" novalidate><label for="tid" class="sr-only">Complaint ID</label><input id="tid" placeholder="FMR-00001" value="${esc(id || '')}">
      <button type="submit" style="flex:0 0 120px">Track</button></form><div id="detail" aria-live="polite"></div>`;
  },

  admin() {
    if (!getAdm()) {
      return `<h1>Administrator Login</h1><form id="lform" class="card" style="max-width:360px" novalidate>
        <label for="u">Username</label><input id="u" autocomplete="username"><label for="p">Password</label><input id="p" type="password" autocomplete="current-password">
        <p class="err" id="err" role="alert"></p><button type="submit">Log in</button><p><small>Demo login: admin / admin123</small></p></form>`;
    }
    const q = reports.filter(r => NEXT[r.status]?.length);
    const counts = ['Submitted', 'Verified', 'Acknowledged', 'In Progress']
      .map(s => `${badge(s)} ${q.filter(r => r.status === s).length}`)
      .join(' &nbsp; ');
    return `<h1>Admin Panel</h1>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:14px">
        <button type="button" class="alt" data-act="logout">Log out</button>
        <button type="button" class="bad" data-act="reset-ask">Reset demo data</button>
      </div>
      <div id="reset-box" class="card" role="alertdialog" aria-labelledby="reset-title" hidden style="border-color:#b91c1c;background:#fff5f5">
        <b id="reset-title">Reset demo data?</b> This will replace all current reports and remove uploaded photographs, restoring the sample dataset.
        <div style="display:flex;gap:8px;margin-top:8px">
          <button type="button" class="bad" data-act="reset-confirm">Yes, reset demo data</button>
          <button type="button" class="alt" data-act="reset-cancel">Cancel</button>
        </div>
      </div>
      <div class="card"><b>Waiting for review:</b> ${q.length} report${q.length === 1 ? '' : 's'}<div style="margin-top:6px">${counts}</div></div>
      ${q.map(r => `<div class="card"><b>${esc(r.id)}</b> ${badge(r.status)} ${esc(r.category)}, ${esc(r.severity)}<br>${esc(r.road)} - ${esc(r.desc)}
      <div class="thumbs" id="adm-ph-${esc(r.id)}">${r.photos?.length ? '<small>Loading photographs...</small>' : ''}</div>
      <div class="row" style="margin-top:8px"><label for="rm-${esc(r.id)}" class="sr-only">Remarks for ${esc(r.id)}</label><input id="rm-${esc(r.id)}" placeholder="Remarks (required for reject)">
      <div>${NEXT[r.status].map(s => `<button type="button" class="${s === 'Rejected' ? 'bad' : ''}" data-act="set" data-id="${esc(r.id)}" data-to="${esc(s)}">${s === 'Rejected' ? 'Reject' : 'Mark ' + esc(s)}</button> `).join('')}</div></div></div>`).join('') || '<p>No reports need action.</p>'}`;
  }
};

/* ---------- Image, chart, map & list helpers ---------- */
/** Resizes an image to max 1280px and converts to JPEG over white (so transparent PNGs don't turn black). */
const compress = f => new Promise((ok, no) => {
  const url = URL.createObjectURL(f);
  const i = new Image();
  i.onload = () => {
    URL.revokeObjectURL(url);
    const k = Math.min(1, 1280 / Math.max(i.width, i.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(i.width * k));
    c.height = Math.max(1, Math.round(i.height * k));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(i, 0, 0, c.width, c.height);
    ok(c.toDataURL('image/jpeg', .7));
  };
  i.onerror = e => { URL.revokeObjectURL(url); no(e); };
  i.src = url;
});

function renderThumbs() {
  if (!$('#thumbs')) return;
  $('#thumbs').innerHTML = pics.map((s, i) =>
    `<span style="position:relative;display:inline-block"><img src="${s}" alt="Preview ${i + 1}"><button type="button" class="bad" data-act="rmpic" data-idx="${i}" aria-label="Remove photo ${i + 1}" style="position:absolute;top:0;right:0;min-width:44px;min-height:44px;padding:0;font-size:1.1rem;line-height:1">&times;</button></span>`
  ).join('');
}

function drawCharts() {
  charts.forEach(c => c.destroy());
  charts = [];
  if (typeof Chart === 'undefined') return;
  const m = metrics();
  const opts = { responsive: true, maintainAspectRatio: false };
  const sEl = $('#c-status');
  const cEl = $('#c-cat');
  const dEl = $('#c-daily');
  if (!sEl || !cEl || !dEl) return;

  charts.push(new Chart(sEl, {
    type: 'doughnut',
    data: {
      labels: m.counts.map(([s]) => s),
      datasets: [{ data: m.counts.map(([, c]) => c), backgroundColor: m.counts.map(([s]) => COL[s]) }]
    },
    options: { ...opts, plugins: { legend: { position: 'bottom' } } }
  }));

  charts.push(new Chart(cEl, {
    type: 'bar',
    data: {
      labels: CATS,
      datasets: [{ label: 'Reports', data: CATS.map(c => reports.filter(r => r.category === c).length), backgroundColor: '#1d4ed8' }]
    },
    options: { ...opts, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
  }));

  const days = Array.from({ length: 30 }, (_, i) => fmt(Date.now() - (29 - i) * 864e5));
  const countsByDay = {};
  reports.forEach(r => {
    const k = fmt(r.created);
    countsByDay[k] = (countsByDay[k] || 0) + 1;
  });
  charts.push(new Chart(dEl, {
    type: 'line',
    data: {
      labels: days.map(d => d.slice(0, 6)),
      datasets: [{ label: 'Submitted', data: days.map(d => countsByDay[d] || 0), borderColor: '#1f3a5f', backgroundColor: 'rgba(46,117,182,.15)', fill: true, tension: .25 }]
    },
    options: { ...opts, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
  }));
}

function drawSurveyCharts() {
  charts.forEach(c => c.destroy());
  charts = [];
  if (typeof Chart === 'undefined') return;
  const opts = { responsive: true, maintainAspectRatio: false };
  const iEl = $('#s-impact');
  const rEl = $('#s-reported');
  const fEl = $('#s-features');
  const bEl = $('#s-barriers');
  if (!iEl || !rEl || !fEl || !bEl) return;

  charts.push(new Chart(iEl, {
    type: 'doughnut',
    data: {
      labels: SURVEY.affected.map(([l]) => l),
      datasets: [{ data: SURVEY.affected.map(([, c]) => c), backgroundColor: ['#8a4b08', '#b91c1c', '#166534'] }]
    },
    options: { ...opts, plugins: { legend: { position: 'bottom' } } }
  }));

  charts.push(new Chart(rEl, {
    type: 'doughnut',
    data: {
      labels: SURVEY.reportedBefore.map(([l]) => l),
      datasets: [{ data: SURVEY.reportedBefore.map(([, c]) => c), backgroundColor: ['#1d5fa3', '#b91c1c', '#6d4c9e', '#475569'] }]
    },
    options: { ...opts, plugins: { legend: { position: 'bottom' } } }
  }));

  charts.push(new Chart(fEl, {
    type: 'bar',
    data: {
      labels: SURVEY.features.map(([l]) => l),
      datasets: [{ label: 'Responses', data: SURVEY.features.map(([, c]) => c), backgroundColor: '#1d4ed8' }]
    },
    options: { ...opts, indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } }
  }));

  charts.push(new Chart(bEl, {
    type: 'bar',
    data: {
      labels: SURVEY.barriers.map(([l]) => l),
      datasets: [{ label: 'Responses', data: SURVEY.barriers.map(([, c]) => c), backgroundColor: '#475569' }]
    },
    options: { ...opts, indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } }
  }));
}

/** Returns great-circle Haversine distance in metres between two coordinates. */
function distMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLng = (lng2 - lng1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Shows a non-blocking warning if an active same-category report exists within 50 m. */
function checkNearby(lat, lng) {
  const dupEl = $('#dup');
  const cat = $('#cat')?.value;
  if (!dupEl || !cat) return;
  let match = null;
  let best = Infinity;
  for (const r of reports) {
    if (r.status === 'Resolved' || r.status === 'Rejected' || r.category !== cat) continue;
    if (!Number.isFinite(r.lat) || !Number.isFinite(r.lng)) continue;
    const d = distMeters(lat, lng, r.lat, r.lng);
    if (d <= 50 && d < best) {
      best = d;
      match = r;
    }
  }
  if (match) {
    dupEl.hidden = false;
    dupEl.innerHTML = `Possible duplicate: an active ${esc(match.category)} report (<b>${esc(match.id)}</b>, ${Math.round(best)} m away) already exists nearby. <a href="#track/${encodeURIComponent(match.id)}">View existing complaint</a> (you can still submit if needed).`;
  } else {
    dupEl.hidden = true;
    dupEl.innerHTML = '';
  }
}

const newMap = (el, z = 12) => {
  if (map) { map.remove(); map = null; }
  const host = document.getElementById(el);
  if (!host) return false;
  if (typeof L === 'undefined') {
    host.innerHTML = '<p class="err" style="padding:16px">Map library failed to load. Use "Use my current location" or enter Latitude and Longitude below.</p>';
    return false;
  }
  map = L.map(host).setView([12.9716, 77.5946], z);
  const providers = [
    ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Tiles &copy; Esri &mdash; OpenStreetMap &amp; GIS Community' }],
    ['https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: 'Map data &copy; OpenStreetMap contributors, SRTM | Map style &copy; OpenTopoMap' }]
  ];

  // Try each tile provider in order before falling back to an offline coordinate grid.
  let idx = 0;
  let loadedAny = false;
  let currentLayer = null;
  const mountLayer = () => {
    if (!map) return;
    if (currentLayer) map.removeLayer(currentLayer);
    if (idx < providers.length) {
      const [url, opts] = providers[idx];
      currentLayer = L.tileLayer(url, opts).addTo(map);
      currentLayer.on('tileload', () => { loadedAny = true; });
      currentLayer.on('tileerror', () => {
        if (loadedAny || !map) return;
        idx++;
        mountLayer();
      });
    } else if (L.GridLayer) {
      const OfflineGrid = L.GridLayer.extend({
        createTile(coords) {
          const c = document.createElement('canvas');
          const sz = this.getTileSize();
          c.width = sz.x;
          c.height = sz.y;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(0, 0, sz.x, sz.y);
          ctx.strokeStyle = '#cbd5e1';
          ctx.strokeRect(0, 0, sz.x, sz.y);
          ctx.fillStyle = '#475569';
          ctx.font = '12px sans-serif';
          ctx.fillText(`z${coords.z} (${coords.x}, ${coords.y})`, 10, 22);
          return c;
        }
      });
      currentLayer = new OfflineGrid().addTo(map);
    }
  };
  mountLayer();

  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => map && map.invalidateSize());
  }
  setTimeout(() => map && map.invalidateSize(), 150);
  return true;
};

const pinIcon = () => (typeof L !== 'undefined' && L.divIcon)
  ? L.divIcon({
    className: '',
    iconSize: [28, 36],
    iconAnchor: [14, 36],
    html: '<svg width="28" height="36" viewBox="0 0 28 36" aria-hidden="true"><path d="M14 0C6.3 0 0 6.3 0 14c0 9.6 14 22 14 22s14-12.4 14-22C28 6.3 21.7 0 14 0z" fill="#1d4ed8" stroke="#fff" stroke-width="2"/><circle cx="14" cy="14" r="5" fill="#fff"/></svg>'
  })
  : undefined;

const setPick = (lat, lng, syncInputs = true) => {
  if (!$('#coords')) return;
  if (map && typeof L !== 'undefined') {
    if (pick && typeof pick.setLatLng === 'function') pick.setLatLng([lat, lng]);
    else {
      const icon = pinIcon();
      pick = L.marker([lat, lng], icon ? { icon } : undefined).addTo(map);
    }
  } else {
    pick = { coords: [lat, lng] };
  }
  pick.coords = [lat, lng];
  $('#coords').textContent = `Lat ${lat.toFixed(6)}, Long ${lng.toFixed(6)}`;
  if (syncInputs) {
    if ($('#mlat')) $('#mlat').value = lat.toFixed(6);
    if ($('#mlng')) $('#mlng').value = lng.toFixed(6);
  }
  checkNearby(lat, lng);
};

function setStatus(id, to, rem) {
  const r = reports.find(x => x.id === id);
  const cleanRem = String(rem ?? '').trim();
  if (!r || !NEXT[r.status]?.includes(to)) return 'Invalid status change.';
  if (to === 'Rejected' && !cleanRem) return 'A reason is required to reject a report.';
  r.history.push({ from: r.status, to, remarks: cleanRem, by: 'admin', at: new Date().toISOString() });
  r.status = to;
  r.updated = new Date().toISOString();
  r.verified = to !== 'Rejected';
  if (!Store.save(reports)) {
    storageWarn = true;
    showWarn();
    return 'Could not save (storage full).';
  }
  return '';
}

function drawList() {
  const q = $('#q').value.toLowerCase();
  const fs = $('#fs').value;
  const fc = $('#fc').value;
  const fv = $('#fv').value;
  const sort = $('#sort').value;

  const l = reports.filter(r =>
    (!fs || r.status === fs) &&
    (!fc || r.category === fc) &&
    (!fv || r.severity === fv) &&
    (r.id + r.road + r.desc + r.category).toLowerCase().includes(q)
  ).sort((a, b) => sort === 'sev'
    ? ((SEV_RANK[b.severity] || 0) - (SEV_RANK[a.severity] || 0)) || b.created.localeCompare(a.created)
    : b.created.localeCompare(a.created));

  const totalPages = Math.max(1, Math.ceil(l.length / 10));
  if (page > totalPages) page = totalPages;
  if (page < 1) page = 1;
  const slice = l.slice((page - 1) * 10, page * 10);

  $('#list').innerHTML = slice.map(r =>
    `<a class="item card" href="#track/${encodeURIComponent(r.id)}"><b>${esc(r.id)}</b> ${badge(r.status)} ${r.verified ? '<span class="badge" style="background:#1f3a5f">Verified</span>' : ''}<br>${esc(r.category)}, ${esc(r.severity)} - ${esc(r.road)}<br><small>${fmt(r.created)}</small></a>`
  ).join('') || '<p>No complaints found.</p>';

  if ($('#pager')) {
    $('#pager').innerHTML = l.length
      ? `<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-top:8px"><button type="button" class="alt" data-act="page" data-p="${page - 1}" ${page <= 1 ? 'disabled' : ''}>Previous</button><span>Page ${page} of ${totalPages} (${l.length} report${l.length === 1 ? '' : 's'})</span><button type="button" class="alt" data-act="page" data-p="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>Next</button></div>`
      : '';
  }
}

async function loadAdminPhotos(list) {
  const seq = ++adminSeq;
  await Promise.all(list.map(async r => {
    if (!r.photos?.length) return;
    const imgs = (await Promise.all(r.photos.map(p => Store.getPhoto(p)))).filter(Boolean);
    if (seq !== adminSeq) return;
    const el = document.getElementById('adm-ph-' + r.id);
    if (el) el.innerHTML = imgs.map((s, i) => `<img src="${s}" alt="Damage photograph ${i + 1} for ${esc(r.id)}">`).join('');
  }));
}

async function showDetail(id) {
  const seq = ++detailSeq;
  const clean = String(id ?? '').trim().toUpperCase();
  const d = $('#detail');
  if (!d) return;
  if (!/^FMR-\d{5}$/.test(clean)) {
    d.innerHTML = '<p class="err">Enter an ID in the format FMR-00001.</p>';
    return;
  }
  const r = reports.find(x => x.id === clean);
  if (!r) {
    d.innerHTML = '<p class="err">No complaint found with that ID.</p>';
    return;
  }
  const imgs = (await Promise.all(r.photos.map(p => Store.getPhoto(p)))).filter(Boolean);
  if (seq !== detailSeq || !$('#detail')) return;
  $('#detail').innerHTML = `<div class="card"><h2>${esc(r.id)} ${badge(r.status)}</h2><p>${esc(r.category)}, ${esc(r.severity)} severity<br><b>${esc(r.road)}</b><br>${esc(r.desc)}<br><small>Reported ${fmt(r.created)} | Location ${r.lat.toFixed(5)}, ${r.lng.toFixed(5)}</small></p>
    <div class="thumbs">${imgs.map((s, i) => `<img src="${s}" alt="Damage photograph ${i + 1} for ${esc(r.id)}">`).join('')}</div><h3>Status history</h3>
    <div class="tl">${r.history.map(h => `<div>${badge(h.to)} <small>${fmt(h.at)}</small>${h.remarks ? '<br>' + esc(h.remarks) : ''}</div>`).join('')}</div></div>`;
}

/* ---------- Router and events ---------- */
function route() {
  const [name, rawArg] = location.hash.slice(1).split('/');
  const v = views[name] ? name : 'home';
  let arg = rawArg;
  if (arg !== undefined) {
    try { arg = decodeURIComponent(arg); } catch {}
  }

  // Tear down Leaflet maps, Chart.js instances, and mobile menu state before replacing #app DOM.
  if (map) { map.remove(); map = null; }
  if (v !== 'home' && v !== 'survey' && charts.length) { charts.forEach(c => c.destroy()); charts = []; }
  if (v !== 'admin') adminSeq++;
  if ($('#nav')) $('#nav').classList.remove('open');
  if ($('#menu-btn')) $('#menu-btn').setAttribute('aria-expanded', 'false');
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + v));

  showWarn();
  $('#app').innerHTML = views[v](arg);

  if (v === 'home') drawCharts();
  if (v === 'survey') drawSurveyCharts();
  if (v === 'admin') {
    if (getAdm()) {
      loadAdminPhotos(reports.filter(r => NEXT[r.status]?.length));
    } else if ($('#lform')) {
      $('#lform').onsubmit = e => {
        e.preventDefault();
        if ($('#u').value === 'admin' && $('#p').value === 'admin123') {
          setAdm(true);
          route();
        } else {
          $('#err').textContent = 'Invalid username or password.';
        }
      };
    }
  }
  if (v === 'report') {
    if (newMap('pick')) {
      map.on('click', e => setPick(e.latlng.lat, e.latlng.lng));
    }
    const onCoordInput = () => {
      const lat = parseFloat($('#mlat')?.value);
      const lng = parseFloat($('#mlng')?.value);
      if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        setPick(lat, lng, false);
        if (map) map.setView([lat, lng], 16);
      }
    };
    if ($('#mlat') && $('#mlng')) $('#mlat').onchange = $('#mlng').onchange = onCoordInput;
    $('#cat').onchange = () => pick && checkNearby(pick.coords[0], pick.coords[1]);
    $('#files').onchange = async e => {
      for (const f of e.target.files) {
        if (pics.length >= 3) { $('#err').textContent = 'Maximum 3 photographs.'; break; }
        if (!/^image\/(jpeg|png)$/.test(f.type) || f.size > 5 * 1024 * 1024) {
          $('#err').textContent = 'Only JPEG or PNG files up to 5 MB are allowed.';
          continue;
        }
        try {
          pics.push(await compress(f));
          $('#err').textContent = '';
        } catch {
          $('#err').textContent = 'Could not read image file. Please try another JPEG or PNG.';
        }
      }
      e.target.value = '';
      renderThumbs();
    };
  }
  if (v === 'complaints') {
    drawList();
    const resetAndDraw = () => { page = 1; drawList(); };
    $('#q').oninput = $('#fs').onchange = $('#fc').onchange = $('#fv').onchange = $('#sort').onchange = resetAndDraw;
  }
  if (v === 'track') {
    $('#tform').onsubmit = e => {
      e.preventDefault();
      const raw = $('#tid').value.trim().toUpperCase();
      if (!/^FMR-\d{5}$/.test(raw)) { showDetail(raw); return; }
      const target = 'track/' + raw;
      if (location.hash.slice(1) === target) showDetail(raw);
      else location.hash = target;
    };
    if (arg !== undefined) showDetail(arg);
  }
}

addEventListener('hashchange', route);
addEventListener('DOMContentLoaded', route);

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#nav')?.classList.contains('open')) {
    $('#nav').classList.remove('open');
    $('#menu-btn')?.setAttribute('aria-expanded', 'false');
    $('#menu-btn')?.focus();
  }
});

document.addEventListener('click', async e => {
  if (e.target.closest('#menu-btn')) {
    const nav = $('#nav');
    const btn = $('#menu-btn');
    if (nav && btn) {
      const open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    }
    return;
  }

  const b = e.target.closest('[data-act]');
  if (!b) return;
  const a = b.dataset.act;

  if (a === 'geo') {
    if (!navigator.geolocation) {
      if ($('#err')) $('#err').textContent = 'Geolocation is not supported by your browser.';
      return;
    }
    navigator.geolocation.getCurrentPosition(p => {
      if (!$('#pick') || !$('#coords')) return;
      if ($('#err')) $('#err').textContent = '';
      setPick(p.coords.latitude, p.coords.longitude);
      if (map) map.setView([p.coords.latitude, p.coords.longitude], 16);
    }, err => {
      if ($('#pick') && $('#err')) {
        $('#err').textContent = err?.code === 1
          ? 'Location permission denied. Click the map or enter coordinates manually.'
          : 'Location unavailable. Click the map or enter coordinates manually.';
      }
    }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 });
  }

  if (a === 'rmpic') {
    const idx = +b.dataset.idx;
    if (Number.isInteger(idx) && idx >= 0 && idx < pics.length) {
      pics.splice(idx, 1);
      renderThumbs();
    }
  }

  if (a === 'submit') {
    const f = {
      category: $('#cat').value,
      severity: $('#sev').value,
      road: $('#road').value.trim(),
      desc: $('#desc').value.trim()
    };
    const er = [];
    if (f.road.length < 3 || f.road.length > 100) er.push('Enter the road name or landmark.');
    if (f.desc.length < 10 || f.desc.length > 500) er.push('Description must be 10 to 500 characters.');
    if (!pics.length) er.push('Attach at least one photograph.');
    if (!pick) er.push('Click the map to mark the location.');
    if (er.length) { $('#err').textContent = er.join(' '); return; }

    const maxNum = reports.reduce((max, r) => {
      const m = typeof r?.id === 'string' && /^FMR-(\d{5})$/.exec(r.id);
      return m ? Math.max(max, +m[1]) : max;
    }, 0);
    const id = 'FMR-' + String(maxNum + 1).padStart(5, '0');
    const now = new Date().toISOString();
    const savedKeys = [];

    // Persist photos first, rolling back any written keys if IndexedDB or localStorage fails.
    try {
      for (let i = 0; i < pics.length; i++) {
        const key = id + '-' + i;
        await Store.putPhoto(key, pics[i]);
        savedKeys.push(key);
      }
    } catch {
      await Promise.all(savedKeys.map(k => Store.delPhoto(k)));
      $('#err').textContent = 'Could not store photographs. Try fewer or smaller images.';
      return;
    }

    reports.push({
      id,
      ...f,
      lat: +pick.coords[0].toFixed(6),
      lng: +pick.coords[1].toFixed(6),
      photos: savedKeys,
      name: $('#rname').value.trim(),
      contact: $('#rcon').value.trim(),
      status: 'Submitted',
      verified: false,
      created: now,
      updated: now,
      history: [{ from: null, to: 'Submitted', remarks: '', by: 'Citizen', at: now }]
    });

    if (!Store.save(reports)) {
      reports.pop();
      await Promise.all(savedKeys.map(k => Store.delPhoto(k)));
      storageWarn = true;
      showWarn();
      $('#err').textContent = 'Browser storage is full. Nothing was saved.';
      return;
    }

    $('#app').innerHTML = `<div class="card"><h1 class="ok">Report submitted</h1><p>Your complaint ID is <b>${esc(id)}</b>. Keep it to track progress.</p><a href="#track/${encodeURIComponent(id)}">View complaint</a></div>`;
    if (map) { map.remove(); map = null; }
  }

  if (a === 'page') {
    page = +b.dataset.p || 1;
    drawList();
  }

  if (a === 'logout') {
    setAdm(false);
    route();
  }

  if (a === 'reset-ask') {
    if ($('#reset-box')) {
      $('#reset-box').hidden = false;
      $('#reset-box').querySelector('button')?.focus();
    }
  }

  if (a === 'reset-cancel') {
    if ($('#reset-box')) {
      $('#reset-box').hidden = true;
      $('[data-act="reset-ask"]')?.focus();
    }
  }

  if (a === 'reset-confirm') {
    await Store.clearPhotos();
    reports = seed();
    storageWarn = !Store.save(reports);
    showWarn();
    route();
  }

  if (a === 'set') {
    const rm = document.getElementById('rm-' + b.dataset.id);
    const m = setStatus(b.dataset.id, b.dataset.to, rm ? rm.value : '');
    if (m) alert(m);
    else route();
  }
});
