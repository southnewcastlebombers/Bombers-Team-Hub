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

    container.innerHTML = `
        <h2 class="formation-title">
            ${name}
        </h2>
    `;

    formation.slice(1).forEach(row => {

        const position = row[0];

        const first = row[3];

        const second = row[4];

        const third = row[5];

        const card =
            document.createElement("div");

        card.className =
            "depth-card";

        card.innerHTML = `
            <div class="depth-position">
                ${position}
            </div>

            <div class="starter">
                ${first || "-"}
            </div>

            <div class="second">
                ${second || "-"}
            </div>

            <div class="third">
                ${third || "-"}
            </div>
        `;

        container.appendChild(card);

    });

}

window.loadFormation = loadFormation;

fetchData();
