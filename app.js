async function fetchData() {

    const response = await fetch(API_URL);

    bombersData = await response.json();

    if (
        bombersData.timestamp &&
        document.getElementById("lastUpdated")
    ) {

        const updated =
            new Date(
                bombersData.timestamp
            );

        const formatted =
            updated.toLocaleTimeString(
                "en-AU",
                {
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: true
                }
            );

        document.getElementById(
            "lastUpdated"
        ).textContent =
            `Last Updated: ${formatted}`;

    }

}
