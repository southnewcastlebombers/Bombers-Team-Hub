async function fetchData() {

    const response = await fetch(API_URL);

    bombersData = await response.json();

    const updated =
        new Date(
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

    const updateElement =
        document.getElementById(
            "lastUpdated"
        );

    if (updateElement) {

        updateElement.textContent =
            `Last Updated: ${formatted}`;

    }

}
