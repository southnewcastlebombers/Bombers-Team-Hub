
/* =========================================
   SOUTH NEWCASTLE BOMBERS AFC
   2027 TEAM HUB
   ========================================= */

'use strict';

/* API CONFIGURATION */

const API_URL =
  'https://script.google.com/macros/s/AKfycbwmlsH0I-xkY-6d_tKV3WFhsXzlOKX9pLnAjYIbEW2nBdNe3ezOhUqEOHYyeivpqbrI/exec';

/* FORMATION CONFIGURATION */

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

/* STATISTICS CONFIGURATION */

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

/* HELPER FUNCTIONS */

const byId = id => document.getElementById(id);

const hasValue = v =>
  v !== null &&
  v !== undefined &&
  String(v).trim() !== '';

const escapeHTML = v =>
  String(v ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

const displayValue = (v, fallback = '—') =>
  escapeHTML(hasValue(v) ? v : fallback);

const normalise = v =>
  String(v ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const findColumn = (headers, name) =>
  headers.findIndex(
    h => normalise(h) === normalise(name)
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
          v => String(v ?? '').trim()
        ),
        rows: data.slice(1).filter(
          r => Array.isArray(r) && r.some(hasValue)
        )
      }
    : {
        headers: [],
        rows: []
      };

}

/* MAIN NAVIGATION */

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

  document.querySelectorAll('.page').forEach(el => {

    el.classList.toggle(
      'active',
      el.id === page
    );

  });

  document.querySelectorAll('.nav-button').forEach(el => {

    const selected =
      (el.dataset.page ||
        el.getAttribute('href')?.slice(1)) === page;

    el.classList.toggle('active', selected);

    if (selected) {
      el.setAttribute('aria-current', 'page');
    } else {
      el.removeAttribute('aria-current');
    }

  });

  document.body.classList.add('js-ready');

  window.scrollTo(0, 0);

}

/* CONNECTION STATUS */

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

/* GOOGLE SHEETS API CONNECTION */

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
      typeof data.formations !== 'object' ||
      !data.formations ||
      data.success === false
    ) {
      throw new Error(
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

        byId(id).innerHTML = emptyState(
          'Team data could not be loaded. Select Refresh.'
        );

      });

    }

  } finally {

    clearTimeout(timeout);

    loading = false;

    button.disabled = false;
    button.textContent = 'Refresh';

  }

}

/* DATE HANDLING */

function parseGameDate(value) {

  const text = String(value ?? '').trim();

  const au = text.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
  );

  const iso = text.match(
    /^(\d{4})-(\d{2})-(\d{2})/
  );

  if (!au && !iso) return null;

  const [y, m, d] = (
    au
      ? [au[3], au[2], au[1]]
      : iso.slice(1)
  ).map(Number);

  const date = new Date(
    Date.UTC(y, m - 1, d)
  );

  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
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

  const part = t =>
    Number(parts.find(p => p.type === t).value);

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

/* SCHEDULE DATA */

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
      ].map(h => [
        h.toLowerCase(),
        getCell(headers, row, h)
      ])
    )

  ).filter(g =>

    hasValue(g.opponent) ||
    hasValue(g.date)

  ).sort((a, b) => {

    const x = parseGameDate(a.date);
    const y = parseGameDate(b.date);

    return x && y
      ? x - y
      : x
        ? -1
        : y
          ? 1
          : String(a.week).localeCompare(
              String(b.week),
              undefined,
              { numeric: true }
            );

  });

}

function weekLabel(week) {

  return !hasValue(week)
    ? 'Fixture'
    : /^week\b/i.test(String(week))
      ? String(week)
      : 'Week ' + week;

}

/* HOME PAGE */

function renderHome() {

  if (!teamData) return;

  const schedule = getSchedule();
  const today = getSydneyToday();

  const next = schedule.find(g => {

    const d = parseGameDate(g.date);

    return d &&
      d >= today &&
      !hasValue(g.result);

  });

  byId('player-count').textContent =
    getRosterPlayers().length;

  byId('fixture-count').textContent =
    schedule.length;

  byId('formation-count').textContent =
    Object.values(FORMATION_GROUPS)
      .flat()
      .filter(n =>
        readTable(getFormationData(n)).rows.length
      ).length;

  byId('next-game').innerHTML = next
    ? `
      <h3>
        vs ${displayValue(next.opponent, 'Opponent TBC')}
      </h3>

      <p>
        ${escapeHTML(weekLabel(next.week))}
        ·
        ${escapeHTML(formatGameDate(next.date))}
      </p>

      <div class="next-game-details">

        ${['Location', 'Arrival', 'Kickoff']
          .map(h => `
            <div class="next-game-detail">
              <span>${h}</span>
              <strong>
                ${displayValue(next[h.toLowerCase()], 'TBC')}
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

/* SCHEDULE PAGE */

function renderSchedule() {

  if (!teamData) return;

  const schedule = getSchedule();
  const today = getSydneyToday();

  byId('schedule-content').innerHTML =
    schedule.length
      ? `
        <div class="schedule-grid">

          ${schedule.map(g => {

            const d = parseGameDate(g.date);

            const completed = hasValue(g.result);

            const status = completed
              ? 'Result published'
              : !d
                ? 'Date TBC'
                : d < today
                  ? 'Awaiting result'
                  : +d === +today
                    ? 'Game day'
                    : 'Upcoming';

            return `

              <article class="schedule-card">

                <div class="schedule-card-header">

                  <span class="week-label">
                    ${escapeHTML(weekLabel(g.week))}
                  </span>

                  <span class="game-status ${completed ? 'completed' : ''}">
                    ${status}
                  </span>

                </div>

                <h3>
                  vs ${displayValue(g.opponent, 'Opponent TBC')}
                </h3>

                <p>
                  ${escapeHTML(formatGameDate(g.date))}
                </p>

                <p>
                  <strong>Location:</strong>
                  ${displayValue(g.location, 'TBC')}
                </p>

                <div class="fixture-times">

                  <div>
                    <span>Arrival</span>
                    <strong>
                      ${displayValue(g.arrival, 'TBC')}
                    </strong>
                  </div>

                  <div>
                    <span>Kickoff</span>
                    <strong>
                      ${displayValue(g.kickoff, 'TBC')}
                    </strong>
                  </div>

                </div>

                ${completed
                  ? `
                    <div class="fixture-result">
                      Result: ${escapeHTML(g.result)}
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

/* DEPTH CHART DATA */

function getFormationData(name) {

  const f = teamData?.formations || {};

  return name === 'PATFG'
    ? (
        f.PATFG?.length
          ? f.PATFG
          : f['PAT/FG'] || []
      )
    : f[name] || [];

}

/* BUTTON SELECTION */

function selectButtons(selector, key, value) {

  document.querySelectorAll(selector).forEach(b => {

    const selected = b.dataset[key] === value;

    b.classList.toggle('active', selected);

    b.setAttribute(
      'aria-pressed',
      String(selected)
    );

  });

}

/* UNIT SELECTION */

function selectUnit(unit) {

  if (!Object.prototype.hasOwnProperty.call(
    FORMATION_GROUPS, unit
  )) return;

  activeUnit = unit;

  activeFormation = FORMATION_GROUPS[unit][0];

  selectButtons(
    '[data-unit]',
    'unit',
    unit
  );

  renderFormationButtons();
  renderDepthChart();

}

/* FORMATION BUTTONS */

function renderFormationButtons() {

  byId('formation-buttons').innerHTML =
    FORMATION_GROUPS[activeUnit].map(n => `

      <button
        type="button"
        class="selector-button ${n === activeFormation ? 'active' : ''}"
        data-formation="${escapeHTML(n)}"
        aria-pressed="${n === activeFormation}">

        ${escapeHTML(formationLabel(n))}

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

/* RENDER DEPTH CHART */

function renderDepthChart() {

  byId('formation-title').textContent =
    formationLabel(activeFormation);

  if (!teamData) return;

  const { headers, rows } =
    readTable(getFormationData(activeFormation));

  const positions = rows.filter(row =>

    hasValue(
      getCell(headers, row, 'Position')
    )

  );

  byId('depth-chart-content').innerHTML =
    positions.length
      ? positions.map(row => `

        <article class="position-card">

          <div class="position-heading">

            ${displayValue(
              getCell(headers, row, 'Position')
            )}

          </div>

          ${STRING_LABELS.map((h, i) => {

            const v = getCell(headers, row, h);

            return `

              <div class="string-row ${STRING_CLASSES[i]}">

                <span class="string-label">
                  ${h}
                </span>

                <span class="player-name ${hasValue(v) ? '' : 'unassigned'}">
                  ${displayValue(v)}
                </span>

              </div>

            `;

          }).join('')}

        </article>

      `).join('')
      : emptyState(
          'No depth chart has been published for this formation.'
        );

}

/* ROSTER DATA */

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

    jersey: getCell(
      headers, row, 'Jersey'
    ),

    primary: String(
      getCell(headers, row, 'Primary Position')
    ).trim(),

    secondary: String(
      getCell(headers, row, 'Secondary Position')
    ).trim(),

    status: getCell(
      headers, row, 'Status'
    )

  })).filter(p =>

    hasValue(p.name)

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

/* =========================================
   DEPTH CHART PLAYER SEARCH
   ========================================= */

/* Create full-name and abbreviated-name aliases */

function playerAliases(player) {

  const aliases = [player.name];

  if (player.first && player.last) {

    aliases.push(
      player.first.charAt(0) + '. ' + player.last
    );

  }

  return aliases
    .map(normalise)
    .filter(Boolean);

}

/* Find roster players matching a search */

function findMatchingPlayers(query) {

  const search = normalise(query);

  const jerseyQuery = String(query)
    .trim()
    .replace(/^#\s*/, '');

  const isJersey = /^\d+$/.test(jerseyQuery);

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

/* Search every formation and every string */

function getPlayerAssignments(query) {

  const search = normalise(query);

  if (!search) return [];

  const matchingPlayers =
    findMatchingPlayers(query);

  const isJersey =
    /^#?\s*\d+$/.test(String(query).trim());

  const matches = [];

  Object.entries(FORMATION_GROUPS)
    .forEach(([unit, formations]) => {

      formations.forEach(formation => {

        const { headers, rows } =
          readTable(getFormationData(formation));

        rows.forEach(row => {

          const position =
            getCell(headers, row, 'Position');

          if (!hasValue(position)) return;

          STRING_LABELS.forEach((label, index) => {

            const player =
              getCell(headers, row, label);

            if (!hasValue(player)) return;

            const assignedName =
              normalise(player);

            if (!assignedName) return;

            const linkedPlayers =
              matchingPlayers.filter(p =>
                playerAliases(p).includes(
                  assignedName
                )
              );

            const directMatch = !isJersey &&
              assignedName.includes(search);

            if (
              !directMatch &&
              linkedPlayers.length === 0
            ) return;

            const matchedPlayer =
              linkedPlayers.length === 1
                ? linkedPlayers[0]
                : null;

            matches.push({

              unit: unit,

              formation: formation,

              position: position,

              player: matchedPlayer
                ? matchedPlayer.name
                : player,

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

/* Render search results by unit */

function renderDepthSearch() {

  const query =
    byId('depth-search').value.trim();

  const searching = query.length > 0;

  byId('formation-browser').hidden =
    searching;

  byId('depth-search-results').hidden =
    !searching;

  if (!searching) {

    byId('depth-search-content').innerHTML = '';
    byId('depth-search-count').textContent = '';

    return;

  }

  if (!teamData) {

    byId('depth-search-count').textContent = '';

    byId('depth-search-content').innerHTML =
      emptyState(
        'Team data is not available yet. Select Refresh if needed.'
      );

    return;

  }

  if (!normalise(query)) {

    byId('depth-search-count').textContent = '';

    byId('depth-search-content').innerHTML =
      emptyState(
        'Enter a player name or jersey number.'
      );

    return;

  }

  const assignments =
    getPlayerAssignments(query);

  byId('depth-search-count').textContent =
    assignments.length +
    (
      assignments.length === 1
        ? ' assignment found'
        : ' assignments found'
    ) +
    ' across ' +
    new Set(
      assignments.map(a => a.formation)
    ).size +
    ' formations';

  if (!assignments.length) {

    byId('depth-search-content').innerHTML =
      emptyState(
        'No assignments found. Try your surname, abbreviated name or jersey number.'
      );

    return;

  }

  byId('depth-search-content').innerHTML =
    Object.keys(FORMATION_GROUPS)
      .map(unit => {

        const results = assignments.filter(
          a => a.unit === unit
        );

        if (!results.length) return '';

        return `

          <div class="assignment-group">

            <h4 class="assignment-group-heading">
              ${UNIT_LABELS[unit]}
            </h4>

            ${results.map(a => `

              <div class="assignment-row">

                <div class="assignment-info">

                  <div class="assignment-formation">
                    ${escapeHTML(
                      formationLabel(a.formation)
                    )}
                  </div>

                  <div class="assignment-player">
                    ${escapeHTML(a.player)}
                  </div>

                  <div class="assignment-position">
                    Position: ${displayValue(a.position)}
                  </div>

                  <button
                    type="button"
                    class="assignment-open"
                    data-open-unit="${escapeHTML(a.unit)}"
                    data-open-formation="${escapeHTML(a.formation)}">

                    View formation &rarr;

                  </button>

                </div>

                <span class="assignment-string ${a.stringClass}">
                  ${a.string}
                </span>

              </div>

            `).join('')}

          </div>

        `;

      }).join('');

}

/* Clear player search */

function clearDepthSearch() {

  byId('depth-search').value = '';

  renderDepthSearch();

}

/* Open a formation from search results */

function openAssignment(unit, formation) {

  clearDepthSearch();

  selectUnit(unit);

  selectFormation(formation);

  byId('formation-title').scrollIntoView({
    behavior: 'auto',
    block: 'center'
  });

}

/* ROSTER POSITION FILTER */

function populatePositionFilter() {

  const select = byId('position-filter');

  const previous = select.value;

  const positions = [

    ...new Set(
      getRosterPlayers()
        .flatMap(p => [
          p.primary,
          p.secondary
        ])
        .filter(hasValue)
    )

  ].sort();

  select.innerHTML =
    '<option value="">All Positions</option>' +

    positions.map(p => `

      <option value="${escapeHTML(p)}">
        ${escapeHTML(p)}
      </option>

    `).join('');

  if (positions.includes(previous)) {
    select.value = previous;
  }

}

/* ROSTER STATUS COLOURS */

function statusClass(value) {

  const status = normalise(value);

  return [
    'active',
    'injured',
    'unavailable'
  ].includes(status)
    ? status
    : '';

}

/* RENDER ROSTER */

function renderRoster() {

  if (!teamData) return;

  const search = byId('roster-search')
    .value.trim().toLowerCase();

  const position = byId('position-filter').value;

  const all = getRosterPlayers();

  const players = all.filter(p =>

    [
      p.name,
      p.jersey,
      p.primary,
      p.secondary,
      p.status,
      '#' + p.jersey
    ].join(' ').toLowerCase().includes(search)

    &&

    (
      !position ||
      p.primary === position ||
      p.secondary === position
    )

  );

  byId('roster-result-count').textContent =
    players.length + ' of ' + all.length + ' players';

  byId('roster-content').innerHTML =
    players.length
      ? players.map(p => `

        <article class="roster-card">

          <div class="roster-card-header">

            <div class="jersey-number">

              ${hasValue(p.jersey)
                ? '#' + escapeHTML(
                    String(p.jersey).replace(/^#/, '')
                  )
                : '—'}

            </div>

            <h3>
              ${escapeHTML(p.name)}
            </h3>

          </div>

          <p>Primary Position</p>

          <span class="position-tag">
            ${displayValue(p.primary, 'TBC')}
          </span>

          ${hasValue(p.secondary)
            ? `

              <p style="margin-top:10px">
                Secondary Position
              </p>

              <span class="position-tag">
                ${escapeHTML(p.secondary)}
              </span>

            `
            : ''}

          <div>

            <span class="player-status ${statusClass(p.status)}">
              ${displayValue(p.status, 'Status TBC')}
            </span>

          </div>

        </article>

      `).join('')
      : emptyState(
          all.length
            ? 'No players match your search.'
            : 'No players have been added to the roster yet.'
        );

}

/* STATISTICS SELECTION */

function selectStatistics(category) {

  if (!Object.prototype.hasOwnProperty.call(
    STATS_LABELS, category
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

/* STATISTICS SORTING */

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

/* RENDER STATISTICS */

function renderStatistics() {

  const title = STATS_LABELS[activeStats];

  byId('stats-title').textContent =
    title + ' Statistics';

  if (!teamData) return;

  const { headers, rows } =
    readTable(teamData[activeStats]);

  const search = byId('stats-search')
    .value.trim().toLowerCase();

  const index = findColumn(headers, 'Player');

  const filtered = rows.filter(r =>

    hasValue(r[index]) &&
    String(r[index]).toLowerCase().includes(search)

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

                ${headers.map((h, i) => `

                  <th scope="col"
                    aria-sort="${sortColumn === i
                      ? (
                          sortDirection === 'asc'
                            ? 'ascending'
                            : 'descending'
                        )
                      : 'none'}">

                    <button
                      type="button"
                      class="sort-button"
                      data-sort="${i}">

                      ${escapeHTML(h)}

                      ${sortColumn === i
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

              ${filtered.map(r => `

                <tr>

                  ${headers.map((_, i) => `

                    <td>
                      ${displayValue(r[i])}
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

/* INITIALISE TEAM HUB */

function initialiseApp() {

  console.log(
    'Bombers Team Hub — player search and sponsor update'
  );

  showPage();

  window.addEventListener(
    'hashchange',
    showPage
  );

  document.addEventListener('click', event => {

    const b = event.target.closest('button');

    if (!b) return;

    if (b.dataset.openFormation) {

      openAssignment(
        b.dataset.openUnit,
        b.dataset.openFormation
      );

      return;

    }

    if (b.dataset.page) {

      location.hash = b.dataset.page;

      showPage(b.dataset.page);

    }

    if (b.dataset.unit) {
      selectUnit(b.dataset.unit);
    }

    if (b.dataset.formation) {
      selectFormation(b.dataset.formation);
    }

    if (b.dataset.stats) {
      selectStatistics(b.dataset.stats);
    }

    if (b.dataset.sort !== undefined) {
      sortStatistics(Number(b.dataset.sort));
    }

  });

  byId('refresh-button').addEventListener(
    'click',
    loadTeamData
  );

  byId('roster-search').addEventListener(
    'input',
    renderRoster
  );

  byId('position-filter').addEventListener(
    'change',
    renderRoster
  );

  byId('stats-search').addEventListener(
    'input',
    renderStatistics
  );

  /* New depth chart search events */

  byId('depth-search').addEventListener(
    'input',
    renderDepthSearch
  );

  byId('clear-depth-search').addEventListener(
    'click',
    clearDepthSearch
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

/* START APPLICATION */

if (document.readyState === 'loading') {

  document.addEventListener(
    'DOMContentLoaded',
    initialiseApp
  );

} else {

  initialiseApp();

}
