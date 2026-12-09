// Logout links clear the stored session before leaving.
document.querySelectorAll('a[href="index.html"]').forEach((link) => {

    link.addEventListener("click", function () {

        if (typeof clearSession === "function") {
            clearSession();
        }
    });
});
