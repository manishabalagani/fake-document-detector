// =========================
// History page
// =========================

const historyList = document.getElementById("historyList");


function formatDate(value) {

    if (!value) {
        return "--";
    }

    return new Date(value).toLocaleDateString(
        "en-GB",
        { day: "2-digit", month: "short", year: "numeric" }
    );
}


function createHistoryItem(document_) {

    const item = document.createElement("div");

    item.className = "history-item";

    // Document block
    const documentBlock = document.createElement("div");

    documentBlock.className = "history-document";

    const icon = document.createElement("div");

    icon.className = "history-file-icon";
    icon.textContent = "📄";

    const details = document.createElement("div");

    details.className = "history-file-details";

    const title = document.createElement("h3");

    title.textContent = document_.originalName;

    const meta = document.createElement("p");

    meta.textContent = `${document_.fileTypeLabel} • ${document_.status}`;

    const date = document.createElement("span");

    date.textContent = `Analyzed on ${formatDate(document_.createdAt)}`;

    details.appendChild(title);
    details.appendChild(meta);
    details.appendChild(date);

    documentBlock.appendChild(icon);
    documentBlock.appendChild(details);

    // Result block
    const isSuspicious = document_.analysis &&
        document_.analysis.result === "suspicious";

    const resultBlock = document.createElement("div");

    resultBlock.className = `history-result ${
        isSuspicious ? "suspicious-result" : "safe-result"
    }`;

    const score = document.createElement("strong");

    score.textContent = document_.analysis
        ? `${document_.analysis.confidence}%`
        : "--";

    const label = document.createElement("span");

    label.textContent = document_.analysis
        ? isSuspicious ? "Suspicious" : "Low Risk"
        : "Pending";

    resultBlock.appendChild(score);
    resultBlock.appendChild(label);

    item.appendChild(documentBlock);
    item.appendChild(resultBlock);

    return item;
}


async function loadHistory() {

    if (!requireAuth()) {
        return;
    }

    try {

        const data = await getMyDocuments();

        const documents = data.documents || [];

        historyList.innerHTML = "";

        if (documents.length === 0) {

            const empty = document.createElement("p");

            empty.className = "history-note";
            empty.textContent =
                "No documents yet. Analyze one to build your history.";

            historyList.appendChild(empty);

            return;
        }

        documents.forEach((document_) => {

            historyList.appendChild(createHistoryItem(document_));
        });

    } catch (error) {

        console.error("History load failed:", error);

        historyList.innerHTML = "";

        const message = document.createElement("p");

        message.className = "history-note";
        message.textContent = error.message;

        historyList.appendChild(message);
    }
}


loadHistory();
