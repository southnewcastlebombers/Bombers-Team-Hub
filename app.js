const API_URL = "https://script.google.com/macros/s/AKfycbwmlsH0I-xkY-6d_tKV3WFhsXzlOKX9pLnAjYIbEW2nBdNe3ezOhUqEOHYyeivpqbrI/exec";

let bombersData = {};

async function fetchData() {

    const response = await fetch(API_URL);

    bombersData = await response.json();

    const updated = new Date(
        bombersData.timestamp
    );

    const formatted =
        updated.toLocaleTimeString(
            "en-AU",
            {
                timeZone: "Australia/Sydney",
                hour: "numeric",
                minute: "2-digit",
                hour12: true
            }
        );

    const element =
        document.getElementById(
            "lastUpdated"
        );

    if (element) {
        element.textContent =
            `Last Updated: ${formatted}`;
    }
}

async function loadFormation(name) {

    if (!bombersData.formations) {
        await fetchData();
    }

    const formation =
        bombersData.formations[name];

    if (!formation) {
        alert("Formation not found");
        return;
    }

    const container =
        document.getElementById(
            "formationContainer"
        );

    container.innerHTML =
        `<h2 class="formation-title">${name}</h2>`;

    formation.slice(1).forEach(row => {

        const position = row[0];
        const first = row[1];
        const second = row[2];
        const third = row[3];

        const card =
            document.createElement("div");

        card.className = "depth-card";

        card.innerHTML = `
            <div class="depth-position">${position}</div>

            <div class="starter">
                <strong>Starter</strong><br>
                ${first || "-"}
            </div>

            <div class="second">
                <strong>2nd String</strong><br>
                ${second || "-"}
            </div>

            <div class="third">
                <strong>3rd String</strong><br>
                ${third || "-"}
            </div>
        `;

        container.appendChild(card);

    });

}

window.loadFormation = loadFormation;

fetchData();
