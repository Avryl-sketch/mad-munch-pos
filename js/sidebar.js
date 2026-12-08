
/* ==========================================
   RestoPOS — Shared Admin Sidebar
========================================== */

(() => {
    const navigation = document.getElementById("navigation");
    const navLabel = document.getElementById("nav-label");

    if (!navigation) return;

    const adminMenu = [
        { label: "Dashboard", icon: "▦", url: "index.html" },
        { label: "Point of Sale", icon: "▣", url: "pos.html" },
        { label: "Order History", icon: "☷", url: "orders.html" },
        { label: "Menu Management", icon: "♨", url: "menu.html" },
        { label: "Inventory", icon: "▤", url: "inventory.html" },
        { label: "Customers", icon: "♙", url: "customers.html" },
        { label: "Billing & Payments", icon: "₱", url: "billing.html" },
        { label: "Feedback", icon: "☆", url: "feedback.html" },
        { label: "Reports", icon: "▥", url: "reports.html" },
        { label: "Settings", icon: "⚙", url: "settings.html" }
    ];

    const currentPage =
        window.location.pathname.split("/").pop() || "index.html";

    navigation.innerHTML = adminMenu.map(item => {
        const active = item.url === currentPage;

        return `
            <a
                class="nav-link${active ? " active" : ""}"
                href="${item.url}"
                ${active ? 'aria-current="page"' : ""}
                title="${item.label}"
            >
                <span class="nav-icon" aria-hidden="true">${item.icon}</span>
                <span class="nav-text">${item.label}</span>
            </a>
        `;
    }).join("");

    if (navLabel) {
        navLabel.textContent = "ADMIN NAVIGATION";
    }

    document.querySelectorAll(".portal-btn").forEach(button => {
        if (button.dataset.sidebarInitialized === "true") return;

        button.dataset.sidebarInitialized = "true";

        button.addEventListener("click", () => {
            const portal = button.dataset.portal;

            if (portal === "guest") {
                window.location.href = "guest/home.html";
            } else if (portal === "admin") {
                window.location.href = "index.html";
            }
        });
    });
})();
