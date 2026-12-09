// =========================
// Login page
// =========================

const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");


if (loginForm) {

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        loginError.textContent = "";

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        if (!email || !password) {

            loginError.textContent = "Please enter your email and password.";

            return;
        }

        const loginButton = loginForm.querySelector("button[type='submit']");

        try {

            loginButton.disabled = true;
            loginButton.textContent = "Logging in...";

            await loginUser(email, password);

            window.location.href = "dashboard.html";

        } catch (error) {

            console.error("Login failed:", error);

            loginError.textContent = error.message;

            loginButton.disabled = false;
            loginButton.textContent = "Login";
        }
    });
}
