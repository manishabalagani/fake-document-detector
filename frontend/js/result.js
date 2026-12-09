// =========================
// Result page
// =========================

const resultFileName = document.getElementById("resultFileName");
const riskScoreValue = document.querySelector(".risk-score");
const riskScoreLabel = document.querySelector(".risk-result strong");
const riskBarFill = document.querySelector(".risk-bar-fill");
const indicatorList = document.querySelector(".indicator-list");
const riskMeta = document.querySelector(".result-document p");

const stored = localStorage.getItem("analysisResult");

// Remove the placeholder indicators from the HTML.
if (indicatorList) {
    indicatorList.innerHTML = "";
}


function setIndicator(category, message) {

    const item = document.createElement("div");

    item.className = "indicator suspicious-indicator";

    const icon = document.createElement("div");

    icon.className = "indicator-icon";
    icon.textContent = "⚠";

    const text = document.createElement("div");

    const title = document.createElement("strong");

    title.textContent = category;

    const body = document.createElement("p");

    body.textContent = message;

    text.appendChild(title);
    text.appendChild(body);

    item.appendChild(icon);
    item.appendChild(text);

    if (indicatorList) {
        indicatorList.appendChild(item);
    }
}


function parseFindings(reason) {

    const lines = String(reason || "").split("\n");

    const findings = [];

    lines.forEach((line) => {

        const clean = line.trim();

        if (clean.startsWith("- ")) {
            findings.push(clean.slice(2));
        }
    });

    return findings;
}


if (!stored) {

    resultFileName.textContent = "No analysis found";

    riskScoreValue.textContent = "--";

    riskScoreLabel.textContent = "No result";

    setIndicator(
        "No stored result",
        "Open the Analyze Document page and upload a PDF document first."
    );

} else {

    const result = JSON.parse(stored);
    const analysis = result.analysis || {};
    const name = (result.document && result.document.originalName) ||
        sessionStorage.getItem("selectedDocument") ||
        "Document";

    resultFileName.textContent = name;

    const confidence = Number(analysis.confidence) || 0;
    const isSuspicious = analysis.result === "suspicious";

    riskScoreValue.textContent = `${confidence}%`;

    riskScoreLabel.textContent = isSuspicious
        ? "Suspicious indicators"
        : "Genuine characteristics";

    if (riskBarFill) {
        riskBarFill.style.width = `${confidence}%`;
    }

    riskBarFill.classList.toggle(
        "risk-bar-fill-suspicious",
        isSuspicious
    );

    if (riskMeta) {
        riskMeta.textContent = (analysis.reason || "").split("\n")[0] || "";
    }

    const findings = parseFindings(analysis.reason);

    if (findings.length === 0) {

        setIndicator(
            "No specific findings",
            "The analyzers did not report individual risk findings for this document."
        );

    } else {

        findings.forEach((finding) => {

            setIndicator("Finding", finding);
        });
    }
}
