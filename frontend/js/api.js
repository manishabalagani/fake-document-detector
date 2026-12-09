// =========================
// Backend client
// =========================
//
// The API base URL can be changed without editing this
// file by setting window.API_BASE_URL before this script
// loads, for example in a small config script.
// =========================

const API_BASE_URL =
    window.API_BASE_URL ||
    "http://127.0.0.1:3000/api";

const TOKEN_KEY = "docAnalyzerToken";
const USER_KEY = "docAnalyzerUser";


// =========================
// Session helpers
// =========================

function saveSession(token, user) {

    localStorage.setItem(TOKEN_KEY, token);

    localStorage.setItem(USER_KEY, JSON.stringify(user));
}


function getToken() {

    return localStorage.getItem(TOKEN_KEY);
}


function getCurrentUser() {

    try {

        return JSON.parse(localStorage.getItem(USER_KEY));

    } catch (error) {

        return null;
    }
}


function clearSession() {

    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
}


function requireAuth() {

    if (!getToken()) {

        window.location.href = "login.html";

        return false;
    }

    return true;
}


// =========================
// Request helper
// =========================

async function apiRequest(endpoint, options = {}) {

    const {
        method = "GET",
        body,
        isForm = false
    } = options;

    const headers = {};

    if (!isForm) {
        headers["Content-Type"] = "application/json";
    }

    const token = getToken();

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
            method,
            headers,
            body: isForm
                ? body
                : body
                    ? JSON.stringify(body)
                    : undefined
        }
    );


    const data = await response
        .json()
        .catch(() => ({}));


    if (response.status === 401 && token) {

        clearSession();

        window.location.href = "login.html";

        throw new Error("Your session expired. Please log in again.");
    }


    if (!response.ok) {

        throw new Error(
            data.message || "The request failed."
        );
    }


    return data;
}


// =========================
// Authentication
// =========================

async function registerUser(name, email, password) {

    return apiRequest(
        "/auth/register",
        {
            method: "POST",
            body: { name, email, password }
        }
    );
}


async function loginUser(email, password) {

    const data = await apiRequest(
        "/auth/login",
        {
            method: "POST",
            body: { email, password }
        }
    );

    saveSession(data.token, data.user);

    return data;
}


function logout() {

    clearSession();

    window.location.href = "index.html";
}


// =========================
// Documents and analysis
// =========================

async function uploadDocument(file) {

    const formData = new FormData();

    formData.append("document", file);

    return apiRequest(
        "/documents/upload",
        {
            method: "POST",
            body: formData,
            isForm: true
        }
    );
}


async function analyzeDocument(documentId) {

    return apiRequest(
        `/analysis/${documentId}`,
        { method: "POST" }
    );
}


async function getMyDocuments() {

    return apiRequest("/documents/my-documents");
}


async function getAnalysis(documentId) {

    return apiRequest(`/analysis/${documentId}`);
}


// =========================
// Upload then analyze
// =========================

async function analyzeUploadedFile(file) {

    const uploaded = await uploadDocument(file);

    const analysis = await analyzeDocument(uploaded.document.id);

    return {
        document: uploaded.document,
        analysis: analysis.analysis
    };
}
