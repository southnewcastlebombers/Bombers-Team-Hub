
/* =========================================
   SOUTH NEWCASTLE BOMBERS AFC
   2027 TEAM HUB APPLICATION
   ========================================= */

"use strict";


/* API CONFIGURATION */

const API_URL =
  "https://script.google.com/macros/s/AKfycbwmlsH0I-xkY-6d_tKV3WFhsXzlOKX9pLnAjYIbEW2nBdNe3ezOhUqEOHYyeivpqbrI/exec";


/* FORMATION CONFIGURATION */

const FORMATION_GROUPS = {

  offence: [
    "11 Personnel",
    "12 Personnel",
    "21 Personnel",
    "22 Personnel"
  ],

  defence: [
    "2-3",
    "2-4",
    "3-2",
    "3-3"
  ],

  specialTeams: [
    "Kickoff",
    "Kick Return",
    "Punt",
    "Punt Return",
    "PATFG",
    "2PT"
  ]

};


/* STATISTICS CONFIGURATION */

const STATS_LABELS = {
  statsPassing: "Passing",
  statsRushing: "Rushing",
  statsReceiving: "Receiving",
  statsDefensive: "Defensive",
  statsSpecialTeams: "Special Teams"
};


/* APPLICATION STATE */

let teamData = null;
let activePage = "home";
let activeUnit = "offence";
let activeFormation = "11 Personnel";
let activeStats = "statsPassing";
let sortColumn = -1;
let sortDirection = "desc";
let loading = false;


/* =========================================
   HELPER FUNCTIONS
   ========================================= */

function byId(id) {
  return document.getElementById(id);
}

function hasValue(value) {
  return value !== null &&
    value !== undefined &&
    String(value).trim() !== "";
}

function escapeHTML(value) {

  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

}

function displayValue(value, fallback) {

  if (fallback === undefined) {
    fallback = "—";
  }

  return escapeHTML(
    hasValue(value) ? value : fallback
  );

}

function normalise(value) {

  return String(value == null ? "" : value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

}

function findColumn(headers, name) {

  return headers.findIndex(function(header) {
    return normalise(header) === normalise(name);
  });

}

function getCell(headers, row, name) {

  const index = findColumn(headers, name);

  return index >= 0 ? row[index] : "";

}

function readTable(data) {

  if (
    !Array.isArray(data) ||
    data.length === 0 ||
    !Array.isArray(data[0])
  ) {
    return {
      headers: [],
      rows: []
    };
  }

  return {

    headers: data[0].map(function(value) {
      return String(value == null ? "" : value).trim();
    }),

    rows: data.slice(1).filter(function(row) {
      return Array.isArray(row) && row.some(hasValue);
    })

  };

}

function emptyState(message) {

  return '<div class="empty-state">' +
    escapeHTML(message) +
    '</div>';

}

function formationLabel(name) {

  return name === "PATFG" ? "PAT/FG" : name;

}


/* =========================================
   MAIN NAVIGATION
   ========================================= */

function showPage() {

  const validPages = [
    "home",
    "schedule",
    "depth-chart",
    "roster",
    "statistics"
  ];

  const requestedPage =
    window.location.hash.substring(1);

  activePage = validPages.includes(requestedPage)
    ? requestedPage
    : "home";

  document.querySelectorAll(".page")
    .forEach(function(page) {

      page.classList.toggle(
        "active",
        page.id === activePage
      );

    });

  document.querySelectorAll(".nav-button")
    .forEach(function(link) {

      const selected =
        link.getAttribute("href") === "#" + activePage;

      link.classList.toggle("active", selected);

      if (selected) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }

    });

  document.body.classList.add("js-ready");

  window.scrollTo(0, 0);

}

window.addEventListener("hashchange", showPage);


/* =========================================
   CONNECTION STATUS
   ========================================= */

function setConnectionStatus(message, status) {

  byId("connection-status").textContent = message;

  byId("connection-dot").className =
    "status-dot " + status;

}

function showError(message) {

  const element = byId("error-message");

  element.textContent = message;
  element.hidden = false;

}

function clearError() {

  byId("error-message").hidden = true;
  byId("error-message").textContent = "";

}


/* =========================================
   API CONNECTION
   ========================================= */

async function loadTeamData() {

  if (loading) {
    return;
  }

  loading = true;

  const refreshButton = byId("refresh-button");

  refreshButton.disabled = true;
  refreshButton.textContent = "Loading...";

  clearError();

  setConnectionStatus(
    "Connecting to team database...",
    "loading"
  );

  const controller = new AbortController();

  const timeout = setTimeout(function() {
    controller.abort();
  }, 25000);

  try {

    const response = await fetch(
      API_URL + "?t=" + Date.now(),
      {
        method: "GET",
        cache: "no-store",
        redirect: "follow",
        signal: controller.signal
      }
    );

    if (!response.ok) {
      throw new Error(
        "HTTP error " + response.status
      );
    }

    const data = await response.json();

    if (
      !data ||
      typeof data !== "object" ||
      !data.formations ||
      typeof data.formations !== "object" ||
      data.success === false
    ) {
      throw new Error(
        "Unexpected response from Apps Script"
      );
    }

    teamData = data;

    console.log("Bombers database loaded", {
      season: data.season,
      status: data.status,
      timestamp: data.timestamp
    });

    if (data.season) {
      byId("season-label").textContent =
        data.season + " TEAM HUB";
    }

    updateTimestamp();
    populatePositionFilter();
    renderHome();
    renderSchedule();
    renderDepthChart();
    renderRoster();
    renderStatistics();

    const warnings = Array.isArray(data.warnings)
      ? data.warnings
      : [];

    const missingSheets = Array.isArray(data.missingSheets)
      ? data.missingSheets
      : [];

    if (warnings.length || missingSheets.length) {

      setConnectionStatus(
        "Connected — database warnings",
        "warning"
      );

      const messages = warnings.slice();

      if (missingSheets.length) {
        messages.push(
          "Missing sheets: " + missingSheets.join(", ")
        );
      }

      showError(messages.join(" | "));

    } else {

      setConnectionStatus(
        "Connected to team database",
        "connected"
      );

    }

  } catch (error) {

    console.error("Bombers Team Hub error:", error);

    setConnectionStatus(
      teamData
        ? "Refresh failed — showing previous data"
        : "Unable to load team database",
      "error"
    );

    showError(
      "Database error: " + error.message +
      ". Select Refresh to try again."
    );

    if (!teamData) {

      byId("next-game").innerHTML =
        "<h3>Database unavailable</h3>" +
        "<p>Please select Refresh to try again.</p>";

      [
        "schedule-content",
        "depth-chart-content",
        "roster-content",
        "stats-content"
      ].forEach(function(id) {

        byId(id).innerHTML = emptyState(
          "Team data could not be loaded. Select Refresh."
        );

      });

    }

  } finally {

    clearTimeout(timeout);

    loading = false;

    refreshButton.disabled = false;
    refreshButton.textContent = "Refresh";

  }

}


/* =========================================
   LAST RETRIEVED TIMESTAMP
   ========================================= */

function updateTimestamp() {

  if (!teamData) {
    return;
  }

  const date = new Date(teamData.timestamp);

  if (!Number.isNaN(date.getTime())) {

    const formatted = new Intl.DateTimeFormat(
      "en-AU",
      {
        timeZone: "Australia/Sydney",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true
      }
    ).format(date);

    byId("last-updated").textContent =
      "Last retrieved: " + formatted;

  } else {

    byId("last-updated").textContent =
      "Last retrieved: " +
      (teamData.lastRetrieved || "Unavailable");

  }

}


/* =========================================
   DATE HANDLING
   ========================================= */

function parseGameDate(value) {

  if (!hasValue(value)) {
    return null;
  }

  const text = String(value).trim();

  const australian = text.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
  );

  const iso = text.match(
    /^(\d{4})-(\d{2})-(\d{2})/
  );

  let year;
  let month;
  let day;

  if (australian) {

    day = Number(australian[1]);
    month = Number(australian[2]);
    year = Number(australian[3]);

  } else if (iso) {

    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);

  } else {
    return null;
  }

  const date = new Date(
    Date.UTC(year, month - 1, day)
  );

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;

}

function getSydneyToday() {

  const parts = new Intl.DateTimeFormat(
    "en-AU",
    {
      timeZone: "Australia/Sydney",
      year: "numeric",
      month: "numeric",
      day: "numeric"
    }
  ).formatToParts(new Date());

  function part(type) {

    return Number(
      parts.find(function(item) {
        return item.type === type;
      }).value
    );

  }

  return new Date(
    Date.UTC(
      part("year"),
      part("month") - 1,
      part("day")
    )
  );

}

function formatGameDate(value) {

  const date = parseGameDate(value);

  if (!date) {

    return hasValue(value)
      ? String(value)
      : "Date TBC";

  }

  return new Intl.DateTimeFormat(
    "en-AU",
    {
      timeZone: "UTC",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }
  ).format(date);

}


/* =========================================
   SCHEDULE DATA
   ========================================= */

function getSchedule() {

  const table = readTable(
    teamData ? teamData.schedule : []
  );

  return table.rows.map(function(row) {

    return {

      week: getCell(table.headers, row, "Week"),
      date: getCell(table.headers, row, "Date"),
      opponent: getCell(table.headers, row, "Opponent"),
      location: getCell(table.headers, row, "Location"),
      arrival: getCell(table.headers, row, "Arrival"),
      kickoff: getCell(table.headers, row, "Kickoff"),
      result: getCell(table.headers, row, "Result")

    };

  }).filter(function(game) {

    return hasValue(game.opponent) ||
      hasValue(game.date);

  }).sort(function(a, b) {

    const dateA = parseGameDate(a.date);
    const dateB = parseGameDate(b.date);

    if (dateA && dateB) {
      return dateA - dateB;
    }

    if (dateA) return -1;
    if (dateB) return 1;

    return String(a.week).localeCompare(
      String(b.week),
      undefined,
      { numeric: true }
    );

  });

}

function weekLabel(week) {

  if (!hasValue(week)) {
    return "Fixture";
  }

  const value = String(week).trim();

  return /^week\b/i.test(value)
    ? value
    : "Week " + value;

}


/* =========================================
   HOME PAGE
   ========================================= */

function renderHome() {

  if (!teamData) {
    return;
  }

  const schedule = getSchedule();
  const roster = getRosterPlayers();
  const today = getSydneyToday();

  const nextGame = schedule.find(function(game) {

    const date = parseGameDate(game.date);

    return date &&
      date >= today &&
      !hasValue(game.result);

  });

  byId("player-count").textContent = roster.length;

  byId("fixture-count").textContent = schedule.length;

  let formationCount = 0;

  Object.keys(FORMATION_GROUPS).forEach(function(unit) {

    FORMATION_GROUPS[unit].forEach(function(name) {

      if (readTable(getFormationData(name)).rows.length) {
        formationCount++;
      }

    });

  });

  byId("formation-count").textContent = formationCount;

  if (!nextGame) {

    byId("next-game").innerHTML = `
      <h3>No upcoming fixture</h3>
      <p>
        Upcoming game information will appear here
        when published in the club schedule.
      </p>
    `;

    return;

  }

  byId("next-game").innerHTML = `

    <h3>
      vs ${displayValue(nextGame.opponent, "Opponent TBC")}
    </h3>

    <p>
      ${escapeHTML(weekLabel(nextGame.week))}
      &middot;
      ${escapeHTML(formatGameDate(nextGame.date))}
    </p>

    <div class="next-game-details">

      <div class="next-game-detail">
        <span>Location</span>
        <strong>
          ${displayValue(nextGame.location, "TBC")}
        </strong>
      </div>

      <div class="next-game-detail">
        <span>Arrival</span>
        <strong>
          ${displayValue(nextGame.arrival, "TBC")}
        </strong>
      </div>

      <div class="next-game-detail">
        <span>Kickoff</span>
        <strong>
          ${displayValue(nextGame.kickoff, "TBC")}
        </strong>
      </div>

    </div>

  `;

}


/* =========================================
   SCHEDULE PAGE
   ========================================= */

function renderSchedule() {

  if (!teamData) return;

  const schedule = getSchedule();
  const container = byId("schedule-content");
  const today = getSydneyToday();

  if (!schedule.length) {

    container.innerHTML = emptyState(
      "No fixtures have been published yet."
    );

    return;

  }

  container.innerHTML = `

    <div class="schedule-grid">

      ${schedule.map(function(game) {

        const date = parseGameDate(game.date);
        const completed = hasValue(game.result);

        let status = "Date TBC";

        if (completed) {

          status = "Result published";

        } else if (date && date < today) {

          status = "Awaiting result";

        } else if (
          date &&
          date.getTime() === today.getTime()
        ) {

          status = "Game day";

        } else if (date) {

          status = "Upcoming";

        }

        return `

          <article class="schedule-card">

            <div class="schedule-card-header">

              <span class="week-label">
                ${escapeHTML(weekLabel(game.week))}
              </span>

              <span class="game-status ${completed ? "completed" : ""}">
                ${status}
              </span>

            </div>

            <h3>
              vs ${displayValue(game.opponent, "Opponent TBC")}
            </h3>

            <p>
              ${escapeHTML(formatGameDate(game.date))}
            </p>

            <p>
              <strong>Location:</strong>
              ${displayValue(game.location, "TBC")}
            </p>

            <div class="fixture-times">

              <div>
                <span>Arrival</span>
                <strong>
                  ${displayValue(game.arrival, "TBC")}
                </strong>
              </div>

              <div>
                <span>Kickoff</span>
                <strong>
                  ${displayValue(game.kickoff, "TBC")}
                </strong>
              </div>

            </div>

            ${completed
              ? '<div class="fixture-result">Result: ' +
                escapeHTML(game.result) + '</div>'
              : ""}

          </article>

        `;

      }).join("")}

    </div>

  `;

}


/* =========================================
   DEPTH CHART DATA
   ========================================= */

function getFormationData(name) {

  if (!teamData || !teamData.formations) {
    return [];
  }

  if (name === "PATFG") {

    const modern = teamData.formations.PATFG;

    if (Array.isArray(modern) && modern.length) {
      return modern;
    }

    return teamData.formations["PAT/FG"] || [];

  }

  return teamData.formations[name] || [];

}


/* =========================================
   UNIT SELECTION
   ========================================= */

function selectUnit(unit) {

  if (!Object.prototype.hasOwnProperty.call(
    FORMATION_GROUPS,
    unit
  )) {
    return;
  }

  activeUnit = unit;
  activeFormation = FORMATION_GROUPS[unit][0];

  document.querySelectorAll("[data-unit]")
    .forEach(function(button) {

      const selected = button.dataset.unit === unit;

      button.classList.toggle("active", selected);

      button.setAttribute(
        "aria-pressed",
        String(selected)
      );

    });

  renderFormationButtons();
  renderDepthChart();

}


/* =========================================
   FORMATION BUTTONS
   ========================================= */

function renderFormationButtons() {

  const formations = FORMATION_GROUPS[activeUnit];

  byId("formation-buttons").innerHTML =
    formations.map(function(name) {

      const selected = name === activeFormation;

      return `

        <button
          type="button"
          class="selector-button ${selected ? "active" : ""}"
          data-formation="${escapeHTML(name)}"
          aria-pressed="${selected}">

          ${escapeHTML(formationLabel(name))}

        </button>

      `;

    }).join("");

}

function selectFormation(name) {

  if (!FORMATION_GROUPS[activeUnit].includes(name)) {
    return;
  }

  activeFormation = name;

  renderFormationButtons();
  renderDepthChart();

}


/* =========================================
   RENDER DEPTH CHART
   ========================================= */

function renderDepthChart() {

  const container = byId("depth-chart-content");

  byId("formation-title").textContent =
    formationLabel(activeFormation);

  if (!teamData) return;

  const table = readTable(
    getFormationData(activeFormation)
  );

  const rows = table.rows.filter(function(row) {

    return hasValue(
      getCell(table.headers, row, "Position")
    );

  });

  if (!rows.length) {

    container.innerHTML = emptyState(
      "No depth chart has been published for this formation."
    );

    return;

  }

  function stringRow(label, value, className) {

    return `

      <div class="string-row ${className}">

        <span class="string-label">
          ${label}
        </span>

        <span class="player-name ${hasValue(value) ? "" : "unassigned"}">
          ${displayValue(value)}
        </span>

      </div>

    `;

  }

  container.innerHTML = rows.map(function(row) {

    const position = getCell(
      table.headers, row, "Position"
    );

    const first = getCell(
      table.headers, row, "1st String"
    );

    const second = getCell(
      table.headers, row, "2nd String"
    );

    const third = getCell(
      table.headers, row, "3rd String"
    );

    return `

      <article class="position-card">

        <div class="position-heading">
          ${displayValue(position)}
        </div>

        ${stringRow("1st String", first, "first-string")}

        ${stringRow("2nd String", second, "second-string")}

        ${stringRow("3rd String", third, "third-string")}

      </article>

    `;

  }).join("");

}


/* =========================================
   ROSTER DATA
   ========================================= */

function getRosterPlayers() {

  const table = readTable(
    teamData ? teamData.roster : []
  );

  return table.rows.map(function(row) {

    const firstName = getCell(
      table.headers, row, "First Name"
    );

    const lastName = getCell(
      table.headers, row, "Last Name"
    );

    return {

      name: [firstName, lastName]
        .filter(hasValue)
        .join(" "),

      jersey: getCell(
        table.headers, row, "Jersey"
      ),

      primary: String(
        getCell(table.headers, row, "Primary Position") || ""
      ).trim(),

      secondary: String(
        getCell(table.headers, row, "Secondary Position") || ""
      ).trim(),

      status: getCell(
        table.headers, row, "Status"
      )

    };

  }).filter(function(player) {

    return hasValue(player.name);

  }).sort(function(a, b) {

    if (hasValue(a.jersey) && !hasValue(b.jersey)) {
      return -1;
    }

    if (!hasValue(a.jersey) && hasValue(b.jersey)) {
      return 1;
    }

    return String(a.jersey).localeCompare(
      String(b.jersey),
      undefined,
      { numeric: true }
    ) || a.name.localeCompare(b.name);

  });

}


/* =========================================
   POSITION FILTER
   ========================================= */

function populatePositionFilter() {

  const select = byId("position-filter");
  const previousValue = select.value;

  const players = getRosterPlayers();
  const positions = [];

  players.forEach(function(player) {

    [player.primary, player.secondary]
      .forEach(function(position) {

        if (
          hasValue(position) &&
          !positions.includes(position)
        ) {

          positions.push(position);

        }

      });

  });

  positions.sort();

  select.innerHTML =
    '<option value="">All Positions</option>' +
    positions.map(function(position) {

      return '<option value="' +
        escapeHTML(position) +
        '">' +
        escapeHTML(position) +
        '</option>';

    }).join("");

  if (positions.includes(previousValue)) {
    select.value = previousValue;
  }

}


/* =========================================
   RENDER ROSTER
   ========================================= */

function renderRoster() {

  if (!teamData) return;

  const container = byId("roster-content");

  const search = byId("roster-search")
    .value.trim().toLowerCase();

  const selectedPosition =
    byId("position-filter").value;

  const allPlayers = getRosterPlayers();

  const players = allPlayers.filter(function(player) {

    const text = [

      player.name,
      player.jersey,
      player.primary,
      player.secondary,
      player.status

    ].join(" ").toLowerCase();

    const matchesSearch = text.includes(search);

    const matchesPosition =
      !selectedPosition ||
      player.primary === selectedPosition ||
      player.secondary === selectedPosition;

    return matchesSearch && matchesPosition;

  });

  byId("roster-result-count").textContent =
    players.length + " of " + allPlayers.length + " players";

  if (!players.length) {

    container.innerHTML = emptyState(
      allPlayers.length
        ? "No players match your search."
        : "No players have been added to the roster yet."
    );

    return;

  }

  container.innerHTML = players.map(function(player) {

    const active = normalise(player.status) === "active";

    return `

      <article class="roster-card">

        <div class="roster-card-header">

          <div class="jersey-number">

            ${hasValue(player.jersey)
              ? "#" + escapeHTML(player.jersey)
              : "—"}

          </div>

          <h3>
            ${escapeHTML(player.name)}
          </h3>

        </div>

        <p>Primary Position</p>

        <span class="position-tag">
          ${displayValue(player.primary, "TBC")}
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
          : ""}

        <div>

          <span class="player-status ${active ? "active" : ""}">
            ${displayValue(player.status, "Status TBC")}
          </span>

        </div>

      </article>

    `;

  }).join("");

}


/* =========================================
   STATISTICS SELECTION
   ========================================= */

function selectStatistics(category) {

  if (!Object.prototype.hasOwnProperty.call(
    STATS_LABELS,
    category
  )) {
    return;
  }

  activeStats = category;
  sortColumn = -1;
  sortDirection = "desc";

  document.querySelectorAll("[data-stats]")
    .forEach(function(button) {

      const selected =
        button.dataset.stats === category;

      button.classList.toggle("active", selected);

      button.setAttribute(
        "aria-pressed",
        String(selected)
      );

    });

  byId("stats-title").textContent =
    STATS_LABELS[activeStats] + " Statistics";

  renderStatistics();

}


/* =========================================
   STATISTICS SORTING
   ========================================= */

function sortStatistics(index) {

  if (sortColumn === index) {

    sortDirection =
      sortDirection === "asc" ? "desc" : "asc";

  } else {

    sortColumn = index;

    sortDirection = index === 0 ? "asc" : "desc";

  }

  renderStatistics();

}

function compareValues(a, b) {

  if (!hasValue(a) && !hasValue(b)) return 0;
  if (!hasValue(a)) return 1;
  if (!hasValue(b)) return -1;

  const numberA = Number(a);
  const numberB = Number(b);

  let result;

  if (
    Number.isFinite(numberA) &&
    Number.isFinite(numberB)
  ) {

    result = numberA - numberB;

  } else {

    result = String(a).localeCompare(
      String(b),
      undefined,
      {
        numeric: true,
        sensitivity: "base"
      }
    );

  }

  return sortDirection === "asc"
    ? result
    : -result;

}


/* =========================================
   RENDER STATISTICS
   ========================================= */

function renderStatistics() {

  if (!teamData) return;

  const container = byId("stats-content");

  const title = STATS_LABELS[activeStats];

  byId("stats-title").textContent =
    title + " Statistics";

  const table = readTable(
    teamData[activeStats]
  );

  const search = byId("stats-search")
    .value.trim().toLowerCase();

  const playerColumn = findColumn(
    table.headers,
    "Player"
  );

  let rows = table.rows.filter(function(row) {

    const player = row[playerColumn];

    return hasValue(player) &&
      String(player).toLowerCase().includes(search);

  });

  if (
    sortColumn >= 0 &&
    sortColumn < table.headers.length
  ) {

    rows.sort(function(a, b) {

      return compareValues(
        a[sortColumn],
        b[sortColumn]
      );

    });

  }

  if (!rows.length) {

    container.innerHTML = emptyState(
      search
        ? "No player statistics match your search."
        : "No " + title.toLowerCase() +
          " statistics have been published yet."
    );

    return;

  }

  const headers = table.headers.map(function(header, index) {

    const sorted = sortColumn === index;

    const arrow = sorted
      ? (sortDirection === "asc" ? " ▲" : " ▼")
      : " ↕";

    const ariaSort = sorted
      ? (sortDirection === "asc" ? "ascending" : "descending")
      : "none";

    return `

      <th scope="col" aria-sort="${ariaSort}">

        <button
          type="button"
          class="sort-button"
          data-sort="${index}">

          ${escapeHTML(header)}${arrow}

        </button>

      </th>

    `;

  }).join("");

  const body = rows.map(function(row) {

    return `

      <tr>

        ${table.headers.map(function(header, index) {

          return "<td>" +
            displayValue(row[index]) +
            "</td>";

        }).join("")}

      </tr>

    `;

  }).join("");

  container.innerHTML = `

    <div class="table-wrapper">

      <table class="stats-table"
        aria-label="${escapeHTML(title)} statistics">

        <thead>
          <tr>${headers}</tr>
        </thead>

        <tbody>
          ${body}
        </tbody>

      </table>

    </div>

  `;

}


/* =========================================
   BUTTON EVENT HANDLERS
   ========================================= */

function initialiseEvents() {

  document.querySelectorAll("[data-unit]")
    .forEach(function(button) {

      button.addEventListener("click", function() {
        selectUnit(button.dataset.unit);
      });

    });

  byId("formation-buttons")
    .addEventListener("click", function(event) {

      const button = event.target.closest(
        "[data-formation]"
      );

      if (button) {
        selectFormation(button.dataset.formation);
      }

    });

  document.querySelectorAll("[data-stats]")
    .forEach(function(button) {

      button.addEventListener("click", function() {
        selectStatistics(button.dataset.stats);
      });

    });

  byId("stats-content")
    .addEventListener("click", function(event) {

      const button = event.target.closest("[data-sort]");

      if (button) {
        sortStatistics(Number(button.dataset.sort));
      }

    });

  byId("refresh-button")
    .addEventListener("click", loadTeamData);

  byId("roster-search")
    .addEventListener("input", renderRoster);

  byId("position-filter")
    .addEventListener("change", renderRoster);

  byId("stats-search")
    .addEventListener("input", renderStatistics);

}


/* =========================================
   START APPLICATION
   ========================================= */

function initialiseApp() {

  console.log("Bombers Team Hub v2027.3 starting");

  try {

    // Navigation works before the API connects.
    showPage();

    // Connect all interactive buttons.
    initialiseEvents();

    // Display available formation buttons.
    renderFormationButtons();

    // Retrieve the Google Sheets database.
    loadTeamData();

  } catch (error) {

    console.error(
      "Team Hub initialisation error:",
      error
    );

    setConnectionStatus(
      "Website initialisation failed",
      "error"
    );

    showError(
      "Website error: " + error.message
    );

  }

}


/* Start immediately when the HTML is ready */

if (document.readyState === "loading") {

  document.addEventListener(
    "DOMContentLoaded",
    initialiseApp
  );

} else {

  initialiseApp();

}
