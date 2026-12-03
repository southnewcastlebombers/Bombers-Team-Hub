const API_URL = "https://script.google.com/macros/s/AKfycbwmlsH0I-xkY-6d_tKV3WFhsXzlOKX9pLnAjYIbEW2nBdNe3ezOhUqEOHYyeivpqbrI/exec";

let bombersData = {};

async function fetchData() {

    const response = await fetch(API_URL);

    bombersData = await response.json();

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

    container.innerHTML = "";

    formation.slice(1).forEach(row => {

        const position = row[0];
        const x = row[1];
        const y = row[2];

        const first = row[3];
        const second = row[4];
        const third = row[5];

        const card =
            document.createElement("div");

        card.className =
            "player-card";

        card.style.left =
            x + "%";

        card.style.top =
            y + "%";

        card.innerHTML = `
            <div class="position-title">
                ${position}
            </div>

            <div class="player">
                ${first || ""}
            </div>

            <div class="player">
                ${second || ""}
            </div>

            <div class="player">
                ${third || ""}
            </div>
        `;

        container.appendChild(card);

    });

}

fetchData();
