// =========================
// Document upload page
// =========================

const documentFile = document.getElementById("documentFile");
const fileInfo = document.getElementById("fileInfo");
const fileName = document.getElementById("fileName");
const fileSize = document.getElementById("fileSize");
const removeFile = document.getElementById("removeFile");
const analyzeButton = document.getElementById("analyzeButton");
const uploadError = document.getElementById("uploadError");

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPE = "application/pdf";


function showError(message) {

    uploadError.textContent = message;
}


function clearError() {

    uploadError.textContent = "";
}


function formatFileSize(bytes) {

    if (bytes < 1024) {
        return `${bytes} Bytes`;
    }

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(2)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}


function resetSelection() {

    documentFile.value = "";

    fileInfo.classList.add("hidden");

    analyzeButton.disabled = true;

    clearError();
}


function isValidPdf(file) {

    const hasPdfName = file.name.toLowerCase().endsWith(".pdf");

    return file.type === ALLOWED_TYPE || hasPdfName;
}


function handleFile(file) {

    clearError();

    if (!file) {
        return;
    }

    if (file.size === 0) {

        showError("This file is empty. Please choose the real document file.");

        analyzeButton.disabled = true;

        return;
    }

    if (!isValidPdf(file)) {

        showError("Unsupported file type. Please upload a PDF document.");

        analyzeButton.disabled = true;

        return;
    }

    if (file.size > MAX_FILE_SIZE) {

        showError("File is too large. The maximum allowed size is 10 MB.");

        analyzeButton.disabled = true;

        return;
    }

    fileName.textContent = file.name;

    fileSize.textContent = formatFileSize(file.size);

    fileInfo.classList.remove("hidden");

    analyzeButton.disabled = false;
}


// =========================
// Events
// =========================

documentFile.addEventListener("change", function () {

    handleFile(documentFile.files[0]);
});


removeFile.addEventListener("click", resetSelection);


analyzeButton.addEventListener("click", async function () {

    const file = documentFile.files[0];

    clearError();

    if (!file) {

        showError("Please select a document first.");

        return;
    }

    if (!requireAuth()) {
        return;
    }

    analyzeButton.disabled = true;
    analyzeButton.textContent = "Analyzing...";

    try {

        const result = await analyzeUploadedFile(file);

        localStorage.setItem(
            "analysisResult",
            JSON.stringify(result)
        );

        sessionStorage.setItem(
            "selectedDocument",
            file.name
        );

        window.location.href = "result.html";

    } catch (error) {

        console.error("Analysis failed:", error);

        showError(error.message);

        analyzeButton.disabled = false;
        analyzeButton.textContent = "Analyze Document";
    }
});


// Require a session when the page opens.
if (document.body.dataset.requireAuth === "true") {
    requireAuth();
}
