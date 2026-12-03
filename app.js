async function fetchData() {

    const response = await fetch(API_URL);

    bombersData = await response.json();

    if (bombersData.timestamp) {

        const updated =
            new Date(
                bombersData.timestamp
            );

        const formatted =
            updated.toLocaleString(
                "en-AU",
                {
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: true,
                    day: "numeric",
                    month: "short"
                }
            );

        document.getElementById(
            "lastUpdated"
        ).textContent =
            formatted;
    }

}
