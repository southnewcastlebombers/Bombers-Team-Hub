
/* ==================================================
   SOUTH NEWCASTLE BOMBERS AFC
   2027 TEAM HUB
   COMPLETE APPLICATION
   VERSION 2027.7
   ================================================== */

'use strict';

/* ==================================================
   API CONFIGURATION
   ================================================== */

const API_URL =
  'https://script.google.com/macros/s/AKfycbwmlsH0I-xkY-6d_tKV3WFhsXzlOKX9pLnAjYIbEW2nBdNe3ezOhUqEOHYyeivpqbrI/exec';

/* FORMATIONS */

const FORMATION_GROUPS = {
  offence: [
    '11 Personnel',
    '12 Personnel',
    '21 Personnel',
    '22 Personnel'
  ],
  defence: [
    '2-3',
    '2-4',
    '3-2',
    '3-3'
  ],
  specialTeams: [
    'Kickoff',
    'Kick Return',
    'Punt',
    'Punt Return',
    'PATFG',
    '2PT'
  ]
};

const UNIT_LABELS = {
  offence: 'Offence',
  defence: 'Defence',
  specialTeams: 'Special Teams'
};

const STRING_LABELS = [
  '1st String',
  '2nd String',
  '3rd String'
];

const STRING_CLASSES = [
  'first-string',
  'second-string',
  'third-string'
];

const STATS_LABELS = {
  statsPassing: 'Passing',
  statsRushing: 'Rushing',
  statsReceiving: 'Receiving',
  statsDefensive: 'Defensive',
  statsSpecialTeams: 'Special Teams'
};

/* APPLICATION STATE */

let teamData = null;
let activeUnit = 'offence';
let activeFormation = '11 Personnel';
let activeStats = 'statsPassing';
let sortColumn = -1;
let sortDirection = 'desc';
let loading = false;

/* ==================================================
   GENERAL HELPER FUNCTIONS
   ================================================== */

const byId = id => document.getElementById(id);

const hasValue = value =>
  value !== null &&
  value !== undefined &&
  String(value).trim() !== '';

const escapeHTML = value =>
  String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[character]));

const displayValue = (value, fallback = '—') =>
  escapeHTML(hasValue(value) ? value : fallback);

const normalise = value =>
  String(value ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');

const findColumn = (headers, name) =>
  headers.findIndex(
    header => normalise(header) === normalise(name)
  );

const getCell = (headers, row, name) =>
  row[findColumn(headers, name)] ?? '';

const emptyState = message =>
  `<div class="empty-state">
    ${escapeHTML(message)}
  </div>`;

const formationLabel = name =>
  name === 'PATFG' ? 'PAT/FG' : name;

function readTable(data) {

  return Array.isArray(data) && Array.isArray(data[0])
    ? {
        headers: data[0].map(
          value => String(value ?? '').trim()
        ),
        rows: data.slice(1).filter(
          row => Array.isArray(row) && row.some(hasValue)
        )
      }
    : {
        headers: [],
        rows: []
      };

}

/* ==================================================
   ADDITIONAL WEBSITE STYLING
   ================================================== */

function installFeatureStyles() {

  if (byId('team-hub-feature-styles')) return;

  const style = document.createElement('style');

  style.id = 'team-hub-feature-styles';

  style.textContent = `

    /* SEASON RECORD */

    .season-record-card {
      background: #FFFFFF;
      border: 1px solid #DCE4EC;
      border-top: 4px solid #0080C6;
      border-radius: 12px;
      padding: 22px;
      margin-bottom: 24px;
      box-shadow: 0 3px 12px rgba(0,0,0,.07);
    }

    .season-record-card h3 {
      color: #0080C6;
      font-size: 20px;
      margin-bottom: 18px;
    }

    .season-record-grid {
      display: grid;
      grid-template-columns: repeat(4,minmax(0,1fr));
      gap: 12px;
    }

    .record-item {
      padding: 20px 10px;
      border-radius: 10px;
      text-align: center;
    }

    .record-number {
      display: block;
      font-size: 34px;
      font-weight: bold;
      line-height: 1.2;
      margin-bottom: 8px;
    }

    .record-label {
      display: block;
      font-size: 13px;
      font-weight: bold;
    }

    .record-wins {
      background: #DCFCE7;
      color: #166534;
    }

    .record-losses {
      background: #FEE2E2;
      color: #B91C1C;
    }

    .record-ties {
      background: #F1F5F9;
      color: #475569;
    }

    .record-positive {
      background: #E6F3FF;
      color: #0080C6;
    }

    .record-negative {
      background: #FEE2E2;
      color: #B91C1C;
    }

    .record-neutral {
      background: #F1F5F9;
      color: #475569;
    }

    .record-summary {
      color: #64748B;
      font-size: 13px;
      text-align: center;
      margin: 15px 0 0;
    }

    /* DEPTH CHART FILTERS */

    .depth-filter-grid {
      display: grid;
      grid-template-columns: repeat(2,minmax(0,1fr));
      gap: 12px;
      margin-top: 16px;
    }

    .depth-filter-field label {
      display: block;
      color: #64748B;
      font-size: 12px;
      font-weight: bold;
      margin-bottom: 6px;
    }

    .depth-filter-field select {
      width: 100%;
      min-width: 0;
    }

    .depth-filter-count {
      color: #64748B;
      font-size: 12px;
      margin: 12px 0 0;
    }

    /* PLAYER AVAILABILITY BADGES */

    .depth-player-status,
    .player-status {
      display: inline-block;
      margin-top: 6px;
      padding: 5px 10px;
      font-size: 11px;
      font-weight: bold;
      border: 1px solid #CBD5E1;
      border-radius: 20px;
      background: #F1F5F9;
      color: #475569;
    }

    .depth-player-status.active,
    .player-status.active {
      background: #DCFCE7;
      color: #166534;
      border-color: #86EFAC;
    }

    .depth-player-status.injured,
    .player-status.injured {
      background: #FEE2E2;
      color: #B91C1C;
      border-color: #FCA5A5;
    }

    .depth-player-status.unavailable,
    .player-status.unavailable {
      background: #FEF3C7;
      color: #A16207;
      border-color: #FCD34D;
    }

    .depth-player-status.unknown,
    .player-status.unknown {
      background: #F1F5F9;
      color: #475569;
      border-color: #CBD5E1;
    }

    /* GAME RESULT BADGES */

    .game-status.win {
      background: #DCFCE7;
      color: #166534;
    }

    .game-status.loss {
      background: #FEE2E2;
      color: #B91C1C;
    }

    .game-status.tie {
      background: #F1F5F9;
      color: #475569;
    }

    /* MOBILE RESPONSIVENESS */

    @media (max-width: 600px) {

      .season-record-card {
        padding: 15px;
      }

      .season-record-grid {
        grid-template-columns: repeat(2,minmax(0,1fr));
        gap: 10px;
      }

      .record-number {
        font-size: 28px;
      }

      .record-label {
        font-size: 12px;
      }

      .record-item {
        padding: 15px 8px;
      }

      .depth-filter-grid {
        gap: 8px;
      }

      .depth-filter-field select {
        font-size: 12px;
        padding: 10px 8px;
      }

    }

  `;

  document.head.appendChild(style);

}

/* ==================================================
   AUTOMATIC PAGE CONTROLS
   ================================================== */

function availabilityOptions() {

  return `
    <option value="">All Statuses</option>
    <option value="active">Available</option>
    <option value="unavailable">Unavailable</option>
    <option value="injured">Injured</option>
    <option value="unknown">Unknown</option>
  `;

}

function installNewControls() {

  /* SEASON RECORD */

  if (!byId('season-record')) {

    const record = document.createElement('div');

    record.id = 'season-record';
    record.className = 'season-record-card';

    record.innerHTML = `
      <h3>Season Record</h3>
      <p class="record-summary">
        Loading season record...
      </p>
    `;

    byId('schedule-content').before(record);

  }

  /* DEPTH CHART FILTERS */

  if (!byId('depth-position-filter')) {

    const filters = document.createElement('div');

    filters.className = 'depth-filter-grid';

    filters.innerHTML = `

      <div class="depth-filter-field">

        <label for="depth-position-filter">
          Position
        </label>

        <select
          id="depth-position-filter"
          class="filter-select">

          <option value="">All Positions</option>

        </select>

      </div>

      <div class="depth-filter-field">

        <label for="depth-availability-filter">
          Availability
        </label>

        <select
          id="depth-availability-filter"
          class="filter-select">

          ${availabilityOptions()}

        </select>

      </div>

    `;

    const count = document.createElement('p');

    count.id = 'depth-filter-count';
    count.className = 'depth-filter-count';

    const searchCard =
      document.querySelector('.depth-search-card');

    if (searchCard) {

      searchCard.appendChild(filters);
      searchCard.appendChild(count);

    } else {

      byId('formation-title').before(filters);
      filters.after(count);

    }

  }

  /* ROSTER AVAILABILITY FILTER */

  if (!byId('roster-availability-filter')) {

    const select = document.createElement('select');

    select.id = 'roster-availability-filter';
    select.className = 'filter-select';

    select.setAttribute(
      'aria-label',
      'Filter roster by availability'
    );

    select.innerHTML = availabilityOptions();

    byId('position-filter').after(select);

  }

}

/* ==================================================
   MAIN NAVIGATION
   ================================================== */

function showPage(name) {

  const pages = [
    'home',
    'schedule',
    'depth-chart',
    'roster',
    'statistics'
  ];

  const requested = typeof name === 'string'
    ? name
    : location.hash.slice(1);

  const page = pages.includes(requested)
    ? requested
    : 'home';

  document.querySelectorAll('.page').forEach(element => {

    element.classList.toggle(
      'active',
      element.id === page
    );

  });

  document.querySelectorAll('.nav-button').forEach(element => {

    const selected =
      (
        element.dataset.page ||
        element.getAttribute('href')?.slice(1)
      ) === page;

    element.classList.toggle('active', selected);

    if (selected) {

      element.setAttribute('aria-current', 'page');

    } else {

      element.removeAttribute('aria-current');

    }

  });

  document.body.classList.add('js-ready');

  window.scrollTo(0, 0);

}

/* ==================================================
   CONNECTION STATUS
   ================================================== */

function setConnectionStatus(message, status) {

  byId('connection-status').textContent = message;

  byId('connection-dot').className =
    'status-dot ' + status;

}

function showError(message) {

  byId('error-message').textContent = message;

  byId('error-message').hidden = !message;

}

/* LAST RETRIEVED TIMESTAMP */

function updateTimestamp() {

  const date = new Date(teamData.timestamp);

  byId('last-updated').textContent =
    'Last retrieved: ' +
    (
      Number.isFinite(date.getTime())
        ? new Intl.DateTimeFormat('en-AU', {
            timeZone: 'Australia/Sydney',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
          }).format(date)
        : teamData.lastRetrieved || 'Unavailable'
    );

}

/* ==================================================
   GOOGLE SHEETS DATABASE CONNECTION
   ================================================== */

async function loadTeamData() {

  if (loading) return;

  loading = true;

  const button = byId('refresh-button');

  button.disabled = true;
  button.textContent = 'Loading...';

  showError('');

  setConnectionStatus(
    'Connecting to team database...',
    'loading'
  );

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    25000
  );

  const previous = teamData;

  try {

    const response = await fetch(
      API_URL + '?t=' + Date.now(),
      {
        cache: 'no-store',
        redirect: 'follow',
        signal: controller.signal
      }
    );

    if (!response.ok) {

      throw new Error('HTTP ' + response.status);

    }

    const data = await response.json();

    if (
      !data ||
      !data.formations ||
      typeof data.formations !== 'object' ||
      data.success === false
    ) {

      throw new Error(
        data?.error ||
        'Unexpected response from Apps Script'
      );

    }

    teamData = data;

    if (data.season) {

      byId('season-label').textContent =
        data.season + ' TEAM HUB';

    }

    updateTimestamp();

    populatePositionFilter();
    populateDepthPositionFilter();

    renderHome();
    renderSchedule();
    renderDepthChart();
    renderDepthSearch();
    renderRoster();
    renderStatistics();

    const warnings = Array.isArray(data.warnings)
      ? data.warnings.slice()
      : [];

    if (
      Array.isArray(data.missingSheets) &&
      data.missingSheets.length
    ) {

      warnings.push(
        'Missing sheets: ' +
        data.missingSheets.join(', ')
      );

    }

    setConnectionStatus(
      warnings.length
        ? 'Connected — database warnings'
        : 'Connected to team database',

      warnings.length
        ? 'warning'
        : 'connected'
    );

    showError(warnings.join(' | '));

  } catch (error) {

    console.error('Bombers Team Hub error:', error);

    teamData = previous;

    setConnectionStatus(
      previous
        ? 'Refresh failed — previous data retained'
        : 'Unable to load team database',
      'error'
    );

    showError(
      'Database error: ' +
      error.message +
      '. Select Refresh to try again.'
    );

    if (!previous) {

      byId('next-game').innerHTML =
        '<h3>Database unavailable</h3>' +
        '<p>Please select Refresh to try again.</p>';

      [
        'schedule-content',
        'depth-chart-content',
        'roster-content',
        'stats-content',
        'depth-search-content'
      ].forEach(id => {

        if (byId(id)) {

          byId(id).innerHTML = emptyState(
            'Team data could not be loaded. Select Refresh.'
          );

        }

      });

      byId('season-record').innerHTML = `
        <h3>Season Record</h3>
        <p class="record-summary">
          Season record is currently unavailable.
        </p>
      `;

    }

  } finally {

    clearTimeout(timeout);

    loading = false;

    button.disabled = false;
    button.textContent = 'Refresh';

  }

}

/* ==================================================
   DATE HANDLING
   ================================================== */

function parseGameDate(value) {

  const text = String(value ?? '').trim();

  const au = text.match(
    /^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2}|\d{4})$/
  );

  const iso = text.match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})(?:T.*)?$/
  );

  let year;
  let month;
  let day;

  if (au) {

    day = Number(au[1]);
    month = Number(au[2]);
    year = Number(au[3]);

    if (year < 100) year += 2000;

  } else if (iso) {

    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);

  } else if (
    typeof value === 'number' &&
    value >= 30000 &&
    value <= 100000
  ) {

    return new Date(
      Date.UTC(1899, 11, 30) +
      Math.floor(value) * 86400000
    );

  } else {

    return null;

  }

  const date = new Date(
    Date.UTC(year, month - 1, day)
  );

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  ) ? date : null;

}

function getSydneyToday() {

  const parts = new Intl.DateTimeFormat(
    'en-AU',
    {
      timeZone: 'Australia/Sydney',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric'
    }
  ).formatToParts(new Date());

  const part = type =>
    Number(parts.find(item => item.type === type).value);

  return new Date(
    Date.UTC(
      part('year'),
      part('month') - 1,
      part('day')
    )
  );

}

function formatGameDate(value) {

  const date = parseGameDate(value);

  return date
    ? new Intl.DateTimeFormat('en-AU', {
        timeZone: 'UTC',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(date)
    : hasValue(value)
      ? String(value)
      : 'Date TBC';

}

/* ==================================================
   GAME RESULT PROCESSING
   ================================================== */

function isPendingResult(value) {

  const result = normalise(value);

  return [
    '',
    'tbc',
    'tbd',
    'tobeconfirmed',
    'tobedetermined',
    'pending',
    'upcoming',
    'notplayed',
    'notyetplayed',
    'awaitingresult',
    'na'
  ].includes(result);

}

function parseGameResult(value) {

  if (isPendingResult(value)) return null;

  const text = String(value ?? '').trim();

  const match = text.match(
    /^(?:(?:W|L|T|D|WIN|LOSS|TIE|DRAW)\s*[:\-]?\s*)?(\d+)\s*[-–—:]\s*(\d+)(?:\s*\(?(?:W|L|T|D|WIN|LOSS|TIE|DRAW)\)?)?$/i
  );

  if (!match) return null;

  const pointsFor = Number(match[1]);

  const pointsAgainst = Number(match[2]);

  if (
    !Number.isSafeInteger(pointsFor) ||
    !Number.isSafeInteger(pointsAgainst)
  ) return null;

  const differential =
    pointsFor - pointsAgainst;

  const outcome = differential > 0
    ? 'win'
    : differential < 0
      ? 'loss'
      : 'tie';

  return {
    pointsFor,
    pointsAgainst,
    differential,
    outcome
  };

}

/* ==================================================
   SCHEDULE DATA
   ================================================== */

function getSchedule() {

  const { headers, rows } =
    readTable(teamData?.schedule);

  return rows.map(row =>

    Object.fromEntries(
      [
        'Week',
        'Date',
        'Opponent',
        'Location',
        'Arrival',
        'Kickoff',
        'Result'
      ].map(header => [
        header.toLowerCase(),
        getCell(headers, row, header)
      ])
    )

  ).filter(game =>

    hasValue(game.opponent) ||
    hasValue(game.date)

  ).sort((a, b) => {

    const dateA = parseGameDate(a.date);
    const dateB = parseGameDate(b.date);

    return dateA && dateB
      ? dateA - dateB
      : dateA
        ? -1
        : dateB
          ? 1
          : String(a.week).localeCompare(
              String(b.week),
              undefined,
              { numeric: true }
            );

  });

}

function weekLabel(week) {

  if (!hasValue(week)) return 'Fixture';

  const value = String(week).trim();

  const key = normalise(value);

  if (key === 'gf' || key === 'grandfinal') {

    return 'Grand Final';

  }

  if (key === 'sf' || key === 'semifinal') {

    return 'Semi Final';

  }

  if (key === 'pf' || key === 'preliminaryfinal') {

    return 'Preliminary Final';

  }

  return /^week\b/i.test(value)
    ? value
    : 'Week ' + value;

}

/* ==================================================
   AUTOMATIC SEASON RECORD
   ================================================== */

function calculateSeasonRecord() {

  const record = {
    wins: 0,
    losses: 0,
    ties: 0,
    played: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    differential: 0,
    unrecognisedResults: 0
  };

  getSchedule().forEach(game => {

    const result = parseGameResult(game.result);

    if (!result) {

      if (!isPendingResult(game.result)) {

        record.unrecognisedResults++;

      }

      return;

    }

    record.played++;

    record.pointsFor += result.pointsFor;

    record.pointsAgainst += result.pointsAgainst;

    if (result.outcome === 'win') {

      record.wins++;

    } else if (result.outcome === 'loss') {

      record.losses++;

    } else {

      record.ties++;

    }

  });

  record.differential =
    record.pointsFor - record.pointsAgainst;

  return record;

}

function renderSeasonRecord() {

  if (!teamData) return;

  const record = calculateSeasonRecord();

  const pd = record.differential;

  const pdText = pd > 0
    ? '+' + pd
    : String(pd);

  const pdClass = pd > 0
    ? 'record-positive'
    : pd < 0
      ? 'record-negative'
      : 'record-neutral';

  byId('season-record').innerHTML = `

    <h3>
      ${escapeHTML(teamData.season || 2027)}
      Season Record
    </h3>

    <div class="season-record-grid">

      <div class="record-item record-wins">

        <strong class="record-number">
          ${record.wins}
        </strong>

        <span class="record-label">
          Wins
        </span>

      </div>

      <div class="record-item record-losses">

        <strong class="record-number">
          ${record.losses}
        </strong>

        <span class="record-label">
          Losses
        </span>

      </div>

      <div class="record-item record-ties">

        <strong class="record-number">
          ${record.ties}
        </strong>

        <span class="record-label">
          Ties
        </span>

      </div>

      <div class="record-item ${pdClass}">

        <strong class="record-number">
          ${pdText}
        </strong>

        <span class="record-label">
          Point Differential
        </span>

      </div>

    </div>

    <p class="record-summary">

      ${record.played}
      ${record.played === 1 ? 'game' : 'games'} played

      &middot;

      ${record.wins}-${record.losses}-${record.ties}
      record

      &middot;

      PF: ${record.pointsFor}

      &middot;

      PA: ${record.pointsAgainst}

    </p>

    ${record.unrecognisedResults
      ? `
        <p class="record-summary">
          ${record.unrecognisedResults}
          non-score result entries excluded.
        </p>
      `
      : ''}

  `;

}

/* ==================================================
   HOME PAGE
   ================================================== */

function renderHome() {

  if (!teamData) return;

  const schedule = getSchedule();

  const today = getSydneyToday();

  const next = schedule.find(game => {

    const date = parseGameDate(game.date);

    return date &&
      date >= today &&
      isPendingResult(game.result);

  });

  byId('player-count').textContent =
    getRosterPlayers().length;

  byId('fixture-count').textContent =
    schedule.length;

  byId('formation-count').textContent =
    Object.values(FORMATION_GROUPS)
      .flat()
      .filter(name =>
        readTable(getFormationData(name)).rows.length
      ).length;

  byId('next-game').innerHTML = next
    ? `
      <h3>
        vs ${displayValue(next.opponent, 'Opponent TBC')}
      </h3>

      <p>
        ${escapeHTML(weekLabel(next.week))}
        &middot;
        ${escapeHTML(formatGameDate(next.date))}
      </p>

      <div class="next-game-details">

        ${['Location', 'Arrival', 'Kickoff']
          .map(heading => `
            <div class="next-game-detail">

              <span>${heading}</span>

              <strong>
                ${displayValue(
                  next[heading.toLowerCase()],
                  'TBC'
                )}
              </strong>

            </div>
          `).join('')}

      </div>
    `
    : `
      <h3>No upcoming fixture</h3>
      <p>
        Upcoming game information will appear here
        when published in the club schedule.
      </p>
    `;

}

/* ==================================================
   SCHEDULE PAGE
   ================================================== */

function renderSchedule() {

  if (!teamData) return;

  renderSeasonRecord();

  const schedule = getSchedule();

  const today = getSydneyToday();

  byId('schedule-content').innerHTML =
    schedule.length
      ? `
        <div class="schedule-grid">

          ${schedule.map(game => {

            const date = parseGameDate(game.date);

            const result =
              parseGameResult(game.result);

            const pending =
              isPendingResult(game.result);

            let status = 'Date TBC';

            let resultClass = '';

            if (result) {

              resultClass = result.outcome;

              status = result.outcome === 'win'
                ? 'Win'
                : result.outcome === 'loss'
                  ? 'Loss'
                  : 'Tie';

            } else if (!pending) {

              status = 'Result / status entered';

            } else if (date && date < today) {

              status = 'Awaiting result';

            } else if (
              date &&
              +date === +today
            ) {

              status = 'Game day';

            } else if (date) {

              status = 'Upcoming';

            }

            return `

              <article class="schedule-card">

                <div class="schedule-card-header">

                  <span class="week-label">
                    ${escapeHTML(weekLabel(game.week))}
                  </span>

                  <span class="game-status ${resultClass}">
                    ${status}
                  </span>

                </div>

                <h3>
                  vs ${displayValue(
                    game.opponent,
                    'Opponent TBC'
                  )}
                </h3>

                <p>
                  ${escapeHTML(formatGameDate(game.date))}
                </p>

                <p>
                  <strong>Location:</strong>
                  ${displayValue(game.location, 'TBC')}
                </p>

                <div class="fixture-times">

                  <div>

                    <span>Arrival</span>

                    <strong>
                      ${displayValue(game.arrival, 'TBC')}
                    </strong>

                  </div>

                  <div>

                    <span>Kickoff</span>

                    <strong>
                      ${displayValue(game.kickoff, 'TBC')}
                    </strong>

                  </div>

                </div>

                ${result
                  ? `
                    <div class="fixture-result">

                      Result:
                      ${result.pointsFor}-${result.pointsAgainst}

                      &middot;

                      ${status}

                    </div>
                  `
                  : !pending
                    ? `
                      <div class="fixture-result">
                        ${escapeHTML(game.result)}
                      </div>
                    `
                    : ''}

              </article>

            `;

          }).join('')}

        </div>
      `
      : emptyState(
          'No fixtures have been published yet.'
        );

}

/* ==================================================
   ROSTER DATA
   ================================================== */

function getRosterPlayers() {

  const { headers, rows } =
    readTable(teamData?.roster);

  return rows.map(row => ({

    first: String(
      getCell(headers, row, 'First Name')
    ).trim(),

    last: String(
      getCell(headers, row, 'Last Name')
    ).trim(),

    name: [
      getCell(headers, row, 'First Name'),
      getCell(headers, row, 'Last Name')
    ].filter(hasValue).join(' ').trim(),

    jersey: getCell(headers, row, 'Jersey'),

    primary: String(
      getCell(headers, row, 'Primary Position')
    ).trim(),

    secondary: String(
      getCell(headers, row, 'Secondary Position')
    ).trim(),

    status: getCell(headers, row, 'Status')

  })).filter(player =>

    hasValue(player.name)

  ).sort((a, b) =>

    hasValue(a.jersey) !== hasValue(b.jersey)
      ? (hasValue(a.jersey) ? -1 : 1)
      : String(a.jersey).localeCompare(
          String(b.jersey),
          undefined,
          { numeric: true }
        ) || a.name.localeCompare(b.name)

  );

}

/* ==================================================
   PLAYER AVAILABILITY
   ================================================== */

function statusClass(value) {

  const status = normalise(value);

  if (
    status === 'active' ||
    status === 'available'
  ) {

    return 'active';

  }

  if (status === 'injured') {

    return 'injured';

  }

  if (status === 'unavailable') {

    return 'unavailable';

  }

  return 'unknown';

}

function availabilityLabel(status) {

  const labels = {
    active: 'Available',
    injured: 'Injured',
    unavailable: 'Unavailable',
    unknown: 'Unknown'
  };

  return labels[status] || 'Unknown';

}

function playerAliases(player) {

  const aliases = [player.name];

  if (player.first && player.last) {

    aliases.push(
      player.first.charAt(0) +
      '. ' +
      player.last
    );

  }

  return aliases
    .map(normalise)
    .filter(Boolean);

}

function findRosterPlayer(assignedName) {

  const name = normalise(assignedName);

  if (!name) return null;

  const roster = getRosterPlayers();

  const exactMatches = roster.filter(player =>
    normalise(player.name) === name
  );

  if (exactMatches.length === 1) {

    return exactMatches[0];

  }

  if (exactMatches.length > 1) {

    return null;

  }

  const aliases = roster.filter(player =>
    playerAliases(player).includes(name)
  );

  return aliases.length === 1
    ? aliases[0]
    : null;

}

function getAssignmentStatus(name) {

  const player = findRosterPlayer(name);

  return player
    ? statusClass(player.status)
    : 'unknown';

}

function availabilityMatches(status, selected) {

  return !selected || status === selected;

}

function renderAvailabilityBadge(status) {

  return `
    <span class="depth-player-status ${status}">
      ${availabilityLabel(status)}
    </span>
  `;

}

/* ==================================================
   DEPTH CHART CONFIGURATION
   ================================================== */

function getFormationData(name) {

  const formations =
    teamData?.formations || {};

  return name === 'PATFG'
    ? (
        formations.PATFG?.length
          ? formations.PATFG
          : formations['PAT/FG'] || []
      )
    : formations[name] || [];

}

function selectButtons(selector, key, value) {

  document.querySelectorAll(selector).forEach(button => {

    const selected = button.dataset[key] === value;

    button.classList.toggle('active', selected);

    button.setAttribute(
      'aria-pressed',
      String(selected)
    );

  });

}

function selectUnit(unit) {

  if (!Object.prototype.hasOwnProperty.call(
    FORMATION_GROUPS,
    unit
  )) return;

  activeUnit = unit;

  activeFormation =
    FORMATION_GROUPS[unit][0];

  selectButtons(
    '[data-unit]',
    'unit',
    unit
  );

  renderFormationButtons();

  renderDepthChart();

}

function renderFormationButtons() {

  byId('formation-buttons').innerHTML =
    FORMATION_GROUPS[activeUnit].map(name => `

      <button
        type="button"
        class="selector-button ${name === activeFormation ? 'active' : ''}"
        data-formation="${escapeHTML(name)}"
        aria-pressed="${name === activeFormation}">

        ${escapeHTML(formationLabel(name))}

      </button>

    `).join('');

}

function selectFormation(name) {

  if (!FORMATION_GROUPS[activeUnit].includes(name)) {

    return;

  }

  activeFormation = name;

  renderFormationButtons();

  renderDepthChart();

}

/* ==================================================
   DEPTH CHART POSITION FILTER
   ================================================== */

function populateDepthPositionFilter() {

  const select =
    byId('depth-position-filter');

  const previous = select.value;

  const positions = new Set();

  Object.values(FORMATION_GROUPS)
    .flat()
    .forEach(formation => {

      const { headers, rows } =
        readTable(getFormationData(formation));

      rows.forEach(row => {

        const position = String(
          getCell(headers, row, 'Position')
        ).trim();

        if (position) {

          positions.add(position);

        }

      });

    });

  const sorted = [...positions].sort((a, b) =>

    a.localeCompare(
      b,
      undefined,
      { numeric: true }
    )

  );

  select.innerHTML =
    '<option value="">All Positions</option>' +

    sorted.map(position => `

      <option value="${escapeHTML(position)}">

        ${escapeHTML(position)}

      </option>

    `).join('');

  if (sorted.includes(previous)) {

    select.value = previous;

  }

}

/* ==================================================
   RENDER DEPTH CHART
   ================================================== */

function renderDepthChart() {

  byId('formation-title').textContent =
    formationLabel(activeFormation);

  if (!teamData) return;

  const positionFilter =
    byId('depth-position-filter').value;

  const availabilityFilter =
    byId('depth-availability-filter').value;

  const { headers, rows } =
    readTable(getFormationData(activeFormation));

  let matchedAssignments = 0;

  const cards = rows.map(row => {

    const position = String(
      getCell(headers, row, 'Position')
    ).trim();

    if (!position) return '';

    if (
      positionFilter &&
      position !== positionFilter
    ) return '';

    const strings = STRING_LABELS.map((label, index) => {

      const player = getCell(headers, row, label);

      const assigned = hasValue(player);

      const status = assigned
        ? getAssignmentStatus(player)
        : 'unknown';

      if (
        availabilityFilter &&
        (
          !assigned ||
          !availabilityMatches(
            status,
            availabilityFilter
          )
        )
      ) return '';

      if (assigned) matchedAssignments++;

      return `

        <div class="string-row ${STRING_CLASSES[index]}">

          <span class="string-label">
            ${label}
          </span>

          <span class="player-name ${assigned ? '' : 'unassigned'}">
            ${displayValue(player)}
          </span>

          ${assigned
            ? renderAvailabilityBadge(status)
            : ''}

        </div>

      `;

    }).filter(Boolean);

    if (!strings.length) return '';

    return `

      <article class="position-card">

        <div class="position-heading">

          ${escapeHTML(position)}

        </div>

        ${strings.join('')}

      </article>

    `;

  }).filter(Boolean);

  byId('depth-chart-content').innerHTML =
    cards.length
      ? cards.join('')
      : emptyState(
          'No positions or players match the selected filters.'
        );

  byId('depth-filter-count').textContent =
    positionFilter || availabilityFilter
      ? matchedAssignments +
        ' matching assignments in ' +
        formationLabel(activeFormation)
      : '';

}

/* ==================================================
   PLAYER SEARCH ACROSS ALL FORMATIONS
   ================================================== */

function findMatchingPlayers(query) {

  const search = normalise(query);

  const jerseyQuery = String(query)
    .trim()
    .replace(/^#\s*/, '');

  const isJersey =
    /^\d+$/.test(jerseyQuery);

  if (!search) return [];

  return getRosterPlayers().filter(player => {

    if (isJersey) {

      const jersey = String(player.jersey)
        .trim()
        .replace(/^#\s*/, '');

      return hasValue(jersey) &&
        /^\d+$/.test(jersey) &&
        Number(jersey) === Number(jerseyQuery);

    }

    return playerAliases(player).some(alias =>
      alias.includes(search)
    );

  });

}

function getPlayerAssignments(query) {

  const search = normalise(query);

  if (!search) return [];

  const matchingPlayers =
    findMatchingPlayers(query);

  const isJersey =
    /^#?\s*\d+$/.test(String(query).trim());

  const positionFilter =
    byId('depth-position-filter').value;

  const availabilityFilter =
    byId('depth-availability-filter').value;

  const matches = [];

  Object.entries(FORMATION_GROUPS)
    .forEach(([unit, formations]) => {

      formations.forEach(formation => {

        const { headers, rows } =
          readTable(getFormationData(formation));

        rows.forEach(row => {

          const position = String(
            getCell(headers, row, 'Position')
          ).trim();

          if (!position) return;

          if (
            positionFilter &&
            position !== positionFilter
          ) return;

          STRING_LABELS.forEach((label, index) => {

            const player =
              getCell(headers, row, label);

            if (!hasValue(player)) return;

            const assignedName =
              normalise(player);

            if (!assignedName) return;

            const rosterPlayer =
              findRosterPlayer(player);

            const status = rosterPlayer
              ? statusClass(rosterPlayer.status)
              : 'unknown';

            if (!availabilityMatches(
              status,
              availabilityFilter
            )) return;

            const linkedPlayers =
              matchingPlayers.filter(player =>
                playerAliases(player).includes(
                  assignedName
                )
              );

            const directMatch = !isJersey &&
              assignedName.includes(search);

            if (
              !directMatch &&
              linkedPlayers.length === 0
            ) return;

            if (isJersey && !rosterPlayer) return;

            if (
              isJersey &&
              !linkedPlayers.some(player =>
                player.name === rosterPlayer.name &&
                String(player.jersey) ===
                  String(rosterPlayer.jersey)
              )
            ) return;

            matches.push({

              unit: unit,

              formation: formation,

              position: position,

              player: rosterPlayer
                ? rosterPlayer.name
                : player,

              status: status,

              string: label,

              stringClass:
                STRING_CLASSES[index]

            });

          });

        });

      });

    });

  return matches;

}

/* ==================================================
   RENDER PLAYER SEARCH
   ================================================== */

function renderDepthSearch() {

  const query =
    byId('depth-search').value.trim();

  const searching =
    query.length > 0;

  byId('formation-browser').hidden =
    searching;

  byId('depth-search-results').hidden =
    !searching;

  if (!searching) {

    byId('depth-search-content').innerHTML = '';

    byId('depth-search-count').textContent = '';

    return;

  }

  byId('depth-filter-count').textContent = '';

  if (!teamData) {

    byId('depth-search-count').textContent = '';

    byId('depth-search-content').innerHTML =
      emptyState(
        'Team data is not available yet. Select Refresh if needed.'
      );

    return;

  }

  const assignments =
    getPlayerAssignments(query);

  const formationCount = new Set(
    assignments.map(assignment => assignment.formation)
  ).size;

  byId('depth-search-count').textContent =
    assignments.length +
    (
      assignments.length === 1
        ? ' assignment found'
        : ' assignments found'
    ) +
    ' across ' +
    formationCount +
    (
      formationCount === 1
        ? ' formation'
        : ' formations'
    );

  if (!assignments.length) {

    byId('depth-search-content').innerHTML =
      emptyState(
        'No assignments match your search and filters.'
      );

    return;

  }

  byId('depth-search-content').innerHTML =
    Object.keys(FORMATION_GROUPS)
      .map(unit => {

        const results = assignments.filter(
          assignment => assignment.unit === unit
        );

        if (!results.length) return '';

        return `

          <div class="assignment-group">

            <h4 class="assignment-group-heading">

              ${UNIT_LABELS[unit]}

            </h4>

            ${results.map(assignment => `

              <div class="assignment-row">

                <div class="assignment-info">

                  <div class="assignment-formation">

                    ${escapeHTML(
                      formationLabel(
                        assignment.formation
                      )
                    )}

                  </div>

                  <div class="assignment-player">

                    ${escapeHTML(assignment.player)}

                  </div>

                  <div class="assignment-position">

                    Position:
                    ${displayValue(assignment.position)}

                  </div>

                  <div>

                    ${renderAvailabilityBadge(
                      assignment.status
                    )}

                  </div>

                  <button
                    type="button"
                    class="assignment-open"
                    data-open-unit="${escapeHTML(assignment.unit)}"
                    data-open-formation="${escapeHTML(assignment.formation)}">

                    View formation &rarr;

                  </button>

                </div>

                <span class="assignment-string ${assignment.stringClass}">

                  ${assignment.string}

                </span>

              </div>

            `).join('')}

          </div>

        `;

      }).join('');

}

function clearDepthSearch() {

  byId('depth-search').value = '';

  byId('depth-position-filter').value = '';

  byId('depth-availability-filter').value = '';

  renderDepthChart();

  renderDepthSearch();

}

function openAssignment(unit, formation) {

  clearDepthSearch();

  selectUnit(unit);

  selectFormation(formation);

  byId('formation-title').scrollIntoView({
    behavior: 'auto',
    block: 'center'
  });

}

function updateDepthFilters() {

  renderDepthChart();

  renderDepthSearch();

}

/* ==================================================
   ROSTER POSITION FILTER
   ================================================== */

function populatePositionFilter() {

  const select =
    byId('position-filter');

  const previous = select.value;

  const positions = [

    ...new Set(
      getRosterPlayers()
        .flatMap(player => [
          player.primary,
          player.secondary
        ])
        .filter(hasValue)
    )

  ].sort();

  select.innerHTML =
    '<option value="">All Positions</option>' +

    positions.map(position => `

      <option value="${escapeHTML(position)}">

        ${escapeHTML(position)}

      </option>

    `).join('');

  if (positions.includes(previous)) {

    select.value = previous;

  }

}

/* ==================================================
   RENDER ROSTER
   ================================================== */

function renderRoster() {

  if (!teamData) return;

  const search = byId('roster-search')
    .value.trim().toLowerCase();

  const position =
    byId('position-filter').value;

  const availability =
    byId('roster-availability-filter').value;

  const allPlayers =
    getRosterPlayers();

  const players = allPlayers.filter(player => {

    const searchableText = [

      player.name,
      player.jersey,
      player.primary,
      player.secondary,
      player.status,
      availabilityLabel(statusClass(player.status)),
      '#' + player.jersey

    ].join(' ').toLowerCase();

    const matchesSearch =
      searchableText.includes(search);

    const matchesPosition =
      !position ||
      player.primary === position ||
      player.secondary === position;

    const matchesAvailability =
      availabilityMatches(
        statusClass(player.status),
        availability
      );

    return matchesSearch &&
      matchesPosition &&
      matchesAvailability;

  });

  byId('roster-result-count').textContent =
    players.length +
    ' of ' +
    allPlayers.length +
    ' players';

  byId('roster-content').innerHTML =
    players.length
      ? players.map(player => `

        <article class="roster-card">

          <div class="roster-card-header">

            <div class="jersey-number">

              ${hasValue(player.jersey)
                ? '#' + escapeHTML(
                    String(player.jersey)
                      .replace(/^#/, '')
                  )
                : '—'}

            </div>

            <h3>

              ${escapeHTML(player.name)}

            </h3>

          </div>

          <p>Primary Position</p>

          <span class="position-tag">

            ${displayValue(player.primary, 'TBC')}

          </span>

          ${hasValue(player.secondary)
            ? `

              <p style="margin-top:10px">

                Secondary Position

              </p>

              <span class="position-tag">

                ${escapeHTML(player.secondary)}

              </span>

            `
            : ''}

          <div>

            <span class="player-status ${statusClass(player.status)}">

              ${displayValue(player.status, 'Status TBC')}

            </span>

          </div>

        </article>

      `).join('')
      : emptyState(
          allPlayers.length
            ? 'No players match your search and filters.'
            : 'No players have been added to the roster yet.'
        );

}

/* ==================================================
   STATISTICS
   ================================================== */

function selectStatistics(category) {

  if (!Object.prototype.hasOwnProperty.call(
    STATS_LABELS,
    category
  )) return;

  activeStats = category;

  sortColumn = -1;

  sortDirection = 'desc';

  selectButtons(
    '[data-stats]',
    'stats',
    category
  );

  byId('stats-title').textContent =
    STATS_LABELS[category] + ' Statistics';

  renderStatistics();

}

function sortStatistics(index) {

  if (sortColumn === index) {

    sortDirection = sortDirection === 'asc'
      ? 'desc'
      : 'asc';

  } else {

    sortColumn = index;

    sortDirection = index === 0
      ? 'asc'
      : 'desc';

  }

  renderStatistics();

}

function compareValues(a, b) {

  if (!hasValue(a) && !hasValue(b)) return 0;

  if (!hasValue(a)) return 1;

  if (!hasValue(b)) return -1;

  const x = Number(a);

  const y = Number(b);

  const result =
    Number.isFinite(x) &&
    Number.isFinite(y)
      ? x - y
      : String(a).localeCompare(
          String(b),
          undefined,
          {
            numeric: true,
            sensitivity: 'base'
          }
        );

  return sortDirection === 'asc'
    ? result
    : -result;

}

function renderStatistics() {

  const title =
    STATS_LABELS[activeStats];

  byId('stats-title').textContent =
    title + ' Statistics';

  if (!teamData) return;

  const { headers, rows } =
    readTable(teamData[activeStats]);

  const search = byId('stats-search')
    .value.trim().toLowerCase();

  const index =
    findColumn(headers, 'Player');

  const filtered = rows.filter(row =>

    hasValue(row[index]) &&
    String(row[index])
      .toLowerCase()
      .includes(search)

  );

  if (
    sortColumn >= 0 &&
    sortColumn < headers.length
  ) {

    filtered.sort((a, b) =>

      compareValues(
        a[sortColumn],
        b[sortColumn]
      )

    );

  }

  byId('stats-content').innerHTML =
    filtered.length
      ? `

        <div class="table-wrapper">

          <table class="stats-table"
            aria-label="${escapeHTML(title)} statistics">

            <thead>

              <tr>

                ${headers.map((header, index) => `

                  <th scope="col"
                    aria-sort="${sortColumn === index
                      ? (
                          sortDirection === 'asc'
                            ? 'ascending'
                            : 'descending'
                        )
                      : 'none'}">

                    <button
                      type="button"
                      class="sort-button"
                      data-sort="${index}">

                      ${escapeHTML(header)}

                      ${sortColumn === index
                        ? (
                            sortDirection === 'asc'
                              ? '▲'
                              : '▼'
                          )
                        : '↕'}

                    </button>

                  </th>

                `).join('')}

              </tr>

            </thead>

            <tbody>

              ${filtered.map(row => `

                <tr>

                  ${headers.map((_, index) => `

                    <td>

                      ${displayValue(row[index])}

                    </td>

                  `).join('')}

                </tr>

              `).join('')}

            </tbody>

          </table>

        </div>

      `
      : emptyState(
          search
            ? 'No player statistics match your search.'
            : 'No ' + title.toLowerCase() +
              ' statistics have been published yet.'
        );

}

/* ==================================================
   INITIALISE TEAM HUB
   ================================================== */

function initialiseApp() {

  console.log(
    'Bombers Team Hub v2027.7'
  );

  showPage();

  installFeatureStyles();

  installNewControls();

  window.addEventListener(
    'hashchange',
    showPage
  );

  document.addEventListener('click', event => {

    const button = event.target.closest('button');

    if (!button) return;

    if (button.dataset.openFormation) {

      openAssignment(
        button.dataset.openUnit,
        button.dataset.openFormation
      );

      return;

    }

    if (button.dataset.page) {

      location.hash = button.dataset.page;

      showPage(button.dataset.page);

    }

    if (button.dataset.unit) {

      selectUnit(button.dataset.unit);

    }

    if (button.dataset.formation) {

      selectFormation(button.dataset.formation);

    }

    if (button.dataset.stats) {

      selectStatistics(button.dataset.stats);

    }

    if (button.dataset.sort !== undefined) {

      sortStatistics(Number(button.dataset.sort));

    }

  });

  /* DATABASE REFRESH */

  byId('refresh-button').addEventListener(
    'click',
    loadTeamData
  );

  /* ROSTER SEARCH AND FILTERS */

  byId('roster-search').addEventListener(
    'input',
    renderRoster
  );

  byId('position-filter').addEventListener(
    'change',
    renderRoster
  );

  byId('roster-availability-filter').addEventListener(
    'change',
    renderRoster
  );

  /* STATISTICS SEARCH */

  byId('stats-search').addEventListener(
    'input',
    renderStatistics
  );

  /* DEPTH CHART SEARCH AND FILTERS */

  byId('depth-search').addEventListener(
    'input',
    updateDepthFilters
  );

  byId('clear-depth-search').addEventListener(
    'click',
    clearDepthSearch
  );

  byId('depth-position-filter').addEventListener(
    'change',
    updateDepthFilters
  );

  byId('depth-availability-filter').addEventListener(
    'change',
    updateDepthFilters
  );

  byId('depth-search').addEventListener(
    'keydown',
    event => {

      if (event.key === 'Escape') {

        clearDepthSearch();

      }

    }
  );

  renderFormationButtons();

  loadTeamData();

}

/* ==================================================
   START APPLICATION
   ================================================== */

if (document.readyState === 'loading') {

  document.addEventListener(
    'DOMContentLoaded',
    initialiseApp
  );

} else {

  initialiseApp();

}
