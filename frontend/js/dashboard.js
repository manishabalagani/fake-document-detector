// =========================
// Dashboard page
// =========================

const statElements = {
    total: document.getElementById("statTotal"),
    genuine: document.getElementById("statGenuine"),
    suspicious: document.getElementById("statSuspicious"),
    pending: document.getElementById("statPending")
};

const recentTableBody = document.getElementById("recentTableBody");


function formatDate(value) {

    if (!value) {
        return "--";
    }

    return new Date(value).toLocaleDateString(
        "en-GB",
        { day: "2-digit", month: "short", year: "numeric" }
    );
}


function resultLabel(document_) {

    if (!document_.analysis) {
        return { text: "Pending", className: "suspicious" };
    }

    if (document_.analysis.result === "suspicious") {
        return { text: "Suspicious", className: "high" };
    }

    return { text: "Low Risk", className: "low" };
}


function renderRow(document_) {

    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    nameCell.textContent = document_.originalName;

    const resultCell = document.createElement("td");
    const badge = document.createElement("span");
    const label = resultLabel(document_);

    badge.className = `status ${label.className}`;
    badge.textContent = label.text;

    resultCell.appendChild(badge);

    const scoreCell = document.createElement("td");
    scoreCell.textContent = document_.analysis
        ? `${document_.analysis.confidence}%`
        : "--";

    const dateCell = document.createElement("td");
    dateCell.textContent = formatDate(document_.createdAt);

    row.appendChild(nameCell);
    row.appendChild(resultCell);
    row.appendChild(scoreCell);
    row.appendChild(dateCell);

    return row;
}


function render(documentList) {

    const analysed = documentList.filter((item) => item.analysis);

    if (statElements.total) {
        statElements.total.textContent = documentList.length;
    }

    if (statElements.genuine) {
        statElements.genuine.textContent = analysed.filter(
            (item) => item.analysis.result === "genuine"
        ).length;
    }

    if (statElements.suspicious) {
        statElements.suspicious.textContent = analysed.filter(
            (item) => item.analysis.result === "suspicious"
        ).length;
    }

    if (statElements.pending) {
        statElements.pending.textContent =
            documentList.length - analysed.length;
    }

    if (!recentTableBody) {
        return;
    }

    recentTableBody.innerHTML = "";

    if (documentList.length === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 4;
        cell.textContent = "No documents yet. Analyze one to see it here.";

        row.appendChild(cell);
        recentTableBody.appendChild(row);

        return;
    }

    documentList.slice(0, 5).forEach((item) => {

        recentTableBody.appendChild(renderRow(item));
    });
}


async function loadDashboard() {

    if (!requireAuth()) {
        return;
    }

    const user = getCurrentUser();

    const nameElement = document.getElementById("userName");

    if (user && nameElement) {
        nameElement.textContent = user.name;
    }

    try {

        const data = await getMyDocuments();

        render(data.documents || []);

    } catch (error) {

        console.error("Dashboard load failed:", error);

        if (recentTableBody) {

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 4;
            cell.textContent = error.message;

            row.appendChild(cell);
            recentTableBody.appendChild(row);
        }
    }
}


loadDashboard();
