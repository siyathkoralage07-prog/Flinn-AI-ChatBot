/* === FEATURE 2: COLLAPSIBLE SIDEBAR === */
const sidebar = document.getElementById("sidebar");
const btnToggleSidebar = document.getElementById("btnToggleSidebar");
const btnThemeToggle = document.getElementById("btnThemeToggle");
const themeIcon = document.getElementById("themeIcon");

function toggleSidebar() {
    sidebar.classList.toggle("collapsed");
}

btnToggleSidebar.addEventListener("click", toggleSidebar);

function applySavedTheme() {
    const savedTheme = localStorage.getItem("flinn_theme");
    if (savedTheme === "light") {
        document.body.classList.add("light-mode");
        themeIcon.className = "bi bi-sun-fill";
    }
}

function toggleTheme() {
    document.body.classList.toggle("light-mode");
    const isLight = document.body.classList.contains("light-mode");

    if (isLight) {
        themeIcon.className = "bi bi-sun-fill";
        localStorage.setItem("flinn_theme", "light");
    } else {
        themeIcon.className = "bi bi-moon-stars-fill";
        localStorage.setItem("flinn_theme", "dark");
    }
}

btnThemeToggle.addEventListener("click", toggleTheme);
applySavedTheme();