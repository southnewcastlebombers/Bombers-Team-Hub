
/* =========================================
   SOUTH NEWCASTLE BOMBERS AFC
   2027 TEAM HUB
   ========================================= */


/* =========================================
   API CONFIGURATION
   ========================================= */

const API_URL =
  "https://script.google.com/macros/s/AKfycbwmlsH0I-xkY-6d_tKV3WFhsXzlOKX9pLnAjYIbEW2nBdNe3ezOhUqEOHYyeivpqbrI/exec";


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


const STATS_LABELS = {

  statsPassing: "Passing",
  statsRushing: "Rushing",
  statsReceiving: "Receiving",
  statsDefensive: "Defensive",
  statsSpecialTeams: "Special Teams"

};


/* =========================================
   APPLICATION STATE
   ========================================= */

let teamData = null;

let activePage = "home";

let activeUnit = "offence";

let activeFormation = "11 Personnel";

let activeStats = "statsPassing";

let sortColumn = null;

let sortDirection = "asc";

let loading = false;


/* =========================================
   HELPER FUNCTIONS
   ========================================= */

function byId(id) {

  return document.getElementById(id);

}


function escapeHTML(value) {

  return String(value ?? "")

    .replace(/&/g, "&amp;")

    .replace(/</g, "&lt;")

    .replace(/>/g, "&gt;")

    .replace(/"/g, "&quot;")

    .replace(/'/g, "&#39;");

}


function hasValue(value) {

  return (

    value !== null &&

    value !== undefined &&

    String(value).trim() !== ""

  );

}


function displayValue(value, fallback = "—") {

  return hasValue(value)

    ? escapeHTML(value)

    : escapeHTML(fallback);

}


function normalise(value) {

  return String(value ?? "")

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

  const headers = data[0].map(function(header) {

    return String(header ?? "").trim();

  });

  const rows = data.slice(1).filter(function(row) {

    return Array.isArray(row) && row.some(hasValue);

  });

  return {

    headers,

    rows

  };

}


function emptyState(message) {

  return `

    <div class="empty-state">

      ${escapeHTML(message)}

    </div>

  `;

}


function formationLabel(name) {

  return name === "PATFG" ? "PAT/FG" : name;

}


/* =========================================
   PAGE NAVIGATION
   ========================================= */

function showPage(pageName, updateHash = true) {

  const validPages = [

    "home",

    "schedule",

    "depth-chart",

    "roster",

    "statistics"

  ];

  if (!validPages.includes(pageName)) {

    pageName = "home";

  }

  activePage = pageName;

  document.querySelectorAll(".page")

    .forEach(function(page) {

      page.classList.toggle(

        "active",

        page.id === pageName

      );

    });


  document.querySelectorAll(".nav-button")

    .forEach(function(button) {

      const selected =

        button.dataset.page === pageName;

      button.classList.toggle("active", selected);

      if (selected) {

        button.setAttribute("aria-current", "page");

      } else {

        button.removeAttribute("aria-current");

      }

    });


  if (updateHash) {

    const nextHash = "#" + pageName;

    if (window.location.hash !== nextHash) {

      window.location.hash = pageName;

    }

  }


  if (teamData) {

    renderCurrentPage();

  }

  window.scrollTo({

    top: 0,

    behavior: "auto"

  });

}


function renderCurrentPage() {

  switch (activePage) {

    case "home":

      renderHome();

      break;

    case "schedule":

      renderSchedule();

      break;

    case "depth-chart":

      renderDepthChart();

      break;

    case "roster":

      renderRoster();

      break;

    case "statistics":

      renderStatistics();

      break;

  }

}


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

  const element = byId("error-message");

  element.textContent = "";

  element.hidden = true;

}


/* =========================================
   LOAD GOOGLE SHEETS DATA
   ========================================= */

async function loadTeamData() {

  if (loading) {

    return;

  }

  loading = true;

  byId("refresh-button").disabled = true;

  byId("refresh-button").textContent = "Loading...";

  setConnectionStatus(

    "Connecting to team database...",

    "loading"

  );

  clearError();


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

        signal: controller.signal

      }

    );


    if (!response.ok) {

      throw new Error(

        "API returned HTTP " + response.status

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

        "Invalid response from team database."

      );

    }


    teamData = data;


    if (data.season) {

      byId("season-label").textContent =

        data.season + " TEAM HUB";

    }


    updateTimestamp();

    populatePositionFilter();

    renderFormationButtons();

    renderHome();

    renderCurrentPage();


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


      const messages = [...warnings];


      if (missingSheets.length) {

        messages.push(

          "Missing sheets: " +

          missingSheets.join(", ")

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

    console.error("Team Hub API error:", error);


    setConnectionStatus(

      teamData

        ? "Refresh failed — showing previous data"

        : "Unable to connect to database",

      "error"

    );


    showError(

      teamData

        ? "Could not refresh team data. Previously loaded information is still displayed. Please try again."

        : "Team data could not be loaded. Please check your internet connection and select Refresh."

    );


    if (!teamData) {

      byId("next-game").innerHTML =

        "<p>Team database is currently unavailable.</p>";


      [

        "schedule-content",

        "depth-chart-content",

        "roster-content",

        "stats-content"

      ].forEach(function(id) {

        byId(id).innerHTML = emptyState(

          "Unable to load team data. Select Refresh to try again."

        );

      });

    }


  } finally {

    clearTimeout(timeout);

    loading = false;

    byId("refresh-button").disabled = false;

    byId("refresh-button").textContent = "Refresh";

  }

}


/* =========================================
   LAST RETRIEVED TIMESTAMP
   ========================================= */

function updateTimestamp() {

  if (!teamData) {

    return;

  }

  if (teamData.timestamp) {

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

      return;

    }

  }


  byId("last-updated").textContent =

    "Last retrieved: " +

    (teamData.lastRetrieved || "Unavailable");

}


/* =========================================
   SCHEDULE DATE HANDLING
   ========================================= */

function parseGameDate(value) {

  if (!hasValue(value)) {

    return null;

  }

  const text = String(value).trim();


  // Australian date format: DD/MM/YYYY

  const australian = text.match(

    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/

  );


  let year;

  let month;

  let day;


  if (australian) {

    day = Number(australian[1]);

    month = Number(australian[2]);

    year = Number(australian[3]);

  } else {

    // ISO date format: YYYY-MM-DD

    const iso = text.match(

      /^(\d{4})-(\d{2})-(\d{2})/

    );


    if (!iso) {

      return null;

    }


    year = Number(iso[1]);

    month = Number(iso[2]);

    day = Number(iso[3]);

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


  const part = function(type) {

    return Number(

      parts.find(function(item) {

        return item.type === type;

      }).value

    );

  };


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
   PROCESS SCHEDULE DATA
   ========================================= */

function getSchedule() {

  const table = readTable(teamData?.schedule);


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

    // Ignore placeholder rows containing only a week number.

    return hasValue(game.opponent) || hasValue(game.date);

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


    return (

      date &&

      date >= today &&

      !hasValue(game.result)

    );

  });


  byId("player-count").textContent = roster.length;

  byId("fixture-count").textContent = schedule.length;


  const totalFormations = Object.values(

    FORMATION_GROUPS

  ).flat().filter(function(name) {

    return readTable(getFormationData(name)).rows.length > 0;

  }).length;


  byId("formation-count").textContent = totalFormations;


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

      ${hasValue(nextGame.week)

        ? "Week " + escapeHTML(nextGame.week) + " · "

        : ""}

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

                ${hasValue(game.week)

                  ? "Week " + escapeHTML(game.week)

                  : "Fixture"}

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

              ? `

                <div class="fixture-result">

                  Result: ${escapeHTML(game.result)}

                </div>

              `

              : ""}

          </article>

        `;

      }).join("")}

    </div>

  `;

}


/* =========================================
   DEPTH CHART
   ========================================= */

function getFormationData(name) {

  if (!teamData || !teamData.formations) {

    return [];

  }


  if (name === "PATFG") {

    const modern = teamData.formations.PATFG;

    const legacy = teamData.formations["PAT/FG"];


    if (Array.isArray(modern) && modern.length) {

      return modern;

    }

    return legacy || [];

  }


  return teamData.formations[name] || [];

}


function selectUnit(unit) {

  if (!FORMATION_GROUPS[unit]) {

    return;

  }

  activeUnit = unit;

  activeFormation = FORMATION_GROUPS[unit][0];


  document.querySelectorAll("[data-unit]")

    .forEach(function(button) {

      const selected = button.dataset.unit === unit;

      button.classList.toggle("active", selected);

      button.setAttribute("aria-pressed", String(selected));

    });


  renderFormationButtons();

  renderDepthChart();

}


function renderFormationButtons() {

  const container = byId("formation-buttons");

  const formations = FORMATION_GROUPS[activeUnit] || [];


  container.innerHTML = formations.map(function(name) {

    const selected = name === activeFormation;


    return `

      <button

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


function renderDepthChart() {

  const container = byId("depth-chart-content");


  byId("formation-title").textContent =

    formationLabel(activeFormation);


  if (!teamData) {

    return;

  }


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

      table.headers,

      row,

      "Position"

    );


    const first = getCell(

      table.headers,

      row,

      "1st String"

    );


    const second = getCell(

      table.headers,

      row,

      "2nd String"

    );


    const third = getCell(

      table.headers,

      row,

      "3rd String"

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

  const table = readTable(teamData?.roster);


  return table.rows.map(function(row) {

    const firstName = getCell(

      table.headers,

      row,

      "First Name"

    );


    const lastName = getCell(

      table.headers,

      row,

      "Last Name"

    );


    return {

      name: [firstName, lastName]

        .filter(hasValue)

        .join(" "),

      jersey: getCell(table.headers, row, "Jersey"),

      primary: getCell(table.headers, row, "Primary Position"),

      secondary: getCell(table.headers, row, "Secondary Position"),

      status: getCell(table.headers, row, "Status")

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


    const jerseyOrder = String(a.jersey).localeCompare(

      String(b.jersey),

      undefined,

      { numeric: true }

    );


    return jerseyOrder || a.name.localeCompare(b.name);

  });

}


/* =========================================
   ROSTER POSITION FILTER
   ========================================= */

function populatePositionFilter() {

  const select = byId("position-filter");

  const previousValue = select.value;

  const players = getRosterPlayers();


  const positions = [

    ...new Set(

      players.flatMap(function(player) {

        return [player.primary, player.secondary]

          .filter(hasValue)

          .map(function(position) {

            return String(position).trim();

          });

      })

    )

  ].sort();


  select.innerHTML =

    '<option value="">All Positions</option>' +

    positions.map(function(position) {

      return `

        <option value="${escapeHTML(position)}">

          ${escapeHTML(position)}

        </option>

      `;

    }).join("");


  if (positions.includes(previousValue)) {

    select.value = previousValue;

  }

}


/* =========================================
   ROSTER PAGE
   ========================================= */

function renderRoster() {

  const container = byId("roster-content");

  const search = byId("roster-search")

    .value.trim().toLowerCase();

  const selectedPosition = byId("position-filter").value;


  const allPlayers = getRosterPlayers();


  const players = allPlayers.filter(function(player) {

    const searchableText = [

      player.name,

      player.jersey,

      player.primary,

      player.secondary,

      player.status

    ].join(" ").toLowerCase();


    const matchesSearch =

      searchableText.includes(search);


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

    const isActive =

      normalise(player.status) === "active";


    return `

      <article class="roster-card">

        <div class="roster-card-header">

          <div class="jersey-number">

            ${hasValue(player.jersey)

              ? "#" + escapeHTML(player.jersey)

              : "—"}

          </div>

          <div>

            <h3>${escapeHTML(player.name)}</h3>

          </div>

        </div>

        <p>Primary Position</p>

        <span class="position-tag">

          ${displayValue(player.primary, "TBC")}

        </span>

        ${hasValue(player.secondary)

          ? `

            <p style="margin-top:10px;">

              Secondary Position

            </p>

            <span class="position-tag">

              ${escapeHTML(player.secondary)}

            </span>

          `

          : ""}

        <div>

          <span class="player-status ${isActive ? "active" : ""}">

            ${displayValue(player.status, "Status TBC")}

          </span>

        </div>

      </article>

    `;

  }).join("");

}


/* =========================================
   STATISTICS CATEGORY SELECTION
   ========================================= */

function selectStatistics(category) {

  if (!Object.prototype.hasOwnProperty.call(

    STATS_LABELS,

    category

  )) {

    return;

  }


  activeStats = category;

  sortColumn = null;

  sortDirection = "asc";


  document.querySelectorAll("[data-stats]")

    .forEach(function(button) {

      const selected = button.dataset.stats === category;

      button.classList.toggle("active", selected);

      button.setAttribute("aria-pressed", String(selected));

    });


  renderStatistics();

}


/* =========================================
   STATISTICS SORTING
   ========================================= */

function sortStatistics(columnIndex) {

  if (sortColumn === columnIndex) {

    sortDirection =

      sortDirection === "asc" ? "desc" : "asc";

  } else {

    sortColumn = columnIndex;

    // Player names A-Z; numeric statistics highest first.

    sortDirection = columnIndex === 0 ? "asc" : "desc";

  }


  renderStatistics();

}


function compareValues(a, b, direction) {

  // Keep empty cells at the bottom in either direction.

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


  return direction === "asc" ? result : -result;

}


/* =========================================
   STATISTICS PAGE
   ========================================= */

function renderStatistics() {

  const container = byId("stats-content");

  const title = STATS_LABELS[activeStats];


  byId("stats-title").textContent =

    title + " Statistics";


  if (!teamData) {

    return;

  }


  const table = readTable(teamData[activeStats]);

  const search = byId("stats-search")

    .value.trim().toLowerCase();


  const playerColumn = findColumn(

    table.headers,

    "Player"

  );


  let rows = table.rows.filter(function(row) {

    const name = row[playerColumn];

    return (

      hasValue(name) &&

      String(name).toLowerCase().includes(search)

    );

  });


  if (

    sortColumn !== null &&

    sortColumn < table.headers.length

  ) {

    rows.sort(function(a, b) {

      return compareValues(

        a[sortColumn],

        b[sortColumn],

        sortDirection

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


  const headerHTML = table.headers.map(function(header, index) {

    const sorted = sortColumn === index;

    const arrow = sorted

      ? (sortDirection === "asc" ? " ▲" : " ▼")

      : " ↕";


    const ariaSort = sorted

      ? (sortDirection === "asc" ? "ascending" : "descending")

      : "none";


    return `

      <th scope="col" aria-sort="${ariaSort}">

        <button class="sort-button"

                data-sort="${index}">

          ${escapeHTML(header)}${arrow}

        </button>

      </th>

    `;

  }).join("");


  const bodyHTML = rows.map(function(row) {

    return `

      <tr>

        ${table.headers.map(function(header, index) {

          return `

            <td>${displayValue(row[index])}</td>

          `;

        }).join("")}

      </tr>

    `;

  }).join("");


  container.innerHTML = `

    <div class="table-wrapper">

      <table class="stats-table"

             aria-label="${escapeHTML(title)} statistics">

        <thead>

          <tr>${headerHTML}</tr>

        </thead>

        <tbody>

          ${bodyHTML}

        </tbody>

      </table>

    </div>

  `;

}


/* =========================================
   EVENT HANDLERS
   ========================================= */

function initialiseEvents() {

  document.addEventListener("click", function(event) {

    const button = event.target.closest("button");


    if (!button) {

      return;

    }


    if (button.dataset.page) {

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


  byId("refresh-button").addEventListener(

    "click",

    loadTeamData

  );


  byId("roster-search").addEventListener(

    "input",

    renderRoster

  );


  byId("position-filter").addEventListener(

    "change",

    renderRoster

  );


  byId("stats-search").addEventListener(

    "input",

    renderStatistics

  );


  window.addEventListener("hashchange", function() {

    const page = window.location.hash.slice(1);

    if (page !== activePage) {

      showPage(page, false);

    }

  });

}


/* =========================================
   START TEAM HUB
   ========================================= */

document.addEventListener("DOMContentLoaded", function() {

  initialiseEvents();

  renderFormationButtons();


  const initialPage =

    window.location.hash.slice(1) || "home";


  showPage(initialPage, false);

  loadTeamData();

});
