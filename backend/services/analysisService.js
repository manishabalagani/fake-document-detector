const fs = require("fs/promises");
const path = require("path");

const ML_TIMEOUT_MS = 120000;
const MAX_FINDINGS = 5;

const analyzeDocument = async (document) => {
    const serviceUrl = process.env.ML_SERVICE_URL;

    if (!serviceUrl) {
        throw new Error("ML_SERVICE_URL is not configured.");
    }

    if (path.extname(document.originalName).toLowerCase() !== ".pdf") {
        throw new Error("Analysis supports PDF documents only.");
    }

    let file;

    try {
        file = await fs.readFile(document.filePath);
    } catch (error) {
        throw new Error("The uploaded document could not be read.");
    }

    const form = new FormData();

    form.append(
        "document",
        new Blob([file], { type: document.fileType || "application/pdf" }),
        document.originalName
    );

    let response;

    try {
        response = await fetch(`${serviceUrl}/analyze`, {
            method: "POST",
            body: form,
            signal: AbortSignal.timeout(ML_TIMEOUT_MS)
        });
    } catch (error) {
        if (error.name === "TimeoutError") {
            throw new Error("The analysis service timed out.");
        }

        throw new Error("The analysis service is not reachable.");
    }

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            payload.detail || "The analysis service could not analyze this document."
        );
    }

    const prediction = payload.ml_analysis?.prediction || {};
    const risk = payload.risk_analysis || {};

    const isSuspicious = prediction.prediction === "SUSPICIOUS";
    const confidence = isSuspicious
        ? prediction.suspicious_probability
        : prediction.genuine_probability;

    const findings = Array.isArray(risk.findings)
        ? risk.findings
            .filter((finding) => finding && finding.message)
            .slice(0, MAX_FINDINGS)
            .map((finding) => `- ${finding.message}`)
        : [];

    const reason = [
        `Machine-learning verdict: ${prediction.prediction || "UNAVAILABLE"}.`,
        `Rule-based risk: ${risk.risk_level || "UNKNOWN"} (${Math.round(Number(risk.risk_score) || 0)}/100).`,
        `Analysis confidence: ${Math.round(Number(risk.analysis_confidence) || 0)}%.`,
        ...(findings.length > 0 ? ["Findings:", ...findings] : [])
    ].join("\n");

    return {
        result: isSuspicious ? "suspicious" : "genuine",
        confidence: Math.round(Number(confidence || 0) * 100),
        reason
    };
};

module.exports = {
    analyzeDocument
};
