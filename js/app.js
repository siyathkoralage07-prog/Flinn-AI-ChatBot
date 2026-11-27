/* === FEATURE 2: COLLAPSIBLE SIDEBAR === */
const sidebar = document.getElementById("sidebar");
const btnToggleSidebar = document.getElementById("btnToggleSidebar");

function toggleSidebar() {
    sidebar.classList.toggle("collapsed");
}

btnToggleSidebar.addEventListener("click", toggleSidebar);