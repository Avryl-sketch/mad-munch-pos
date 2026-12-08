
/* ==========================================
   Mad Munch — Shared Branding
========================================== */

window.MAD_MUNCH_BRAND = {
    name: "MAD MUNCH",
    subtitle: "Restaurant Management",
    logo: window.location.pathname.includes("/guest/")
    ? "../assets/mad-munch-logo.jpg"
    : "assets/mad-munch-logo.jpg"
};

window.applyMadMunchBranding = function () {
    const brand = window.MAD_MUNCH_BRAND;

    // Update the logo wherever the shared brand icon exists.
    document.querySelectorAll(".brand-icon").forEach(container => {
        let logo = container.querySelector("img");

        if (!logo) {
            logo = document.createElement("img");
            container.replaceChildren(logo);
        }

        logo.src = brand.logo;
        logo.alt = brand.name + " logo";
    });

    // Update the brand name and subtitle.
    document.querySelectorAll(".brand-text, .brand > div:not(.brand-icon)")
        .forEach(container => {
            const heading = container.querySelector("h2");
            const subtitle = container.querySelector("p");

            if (heading) heading.textContent = brand.name;
            if (subtitle) subtitle.textContent = brand.subtitle;
        });

    // Update page titles that use the existing page title format.
    document.querySelectorAll("[data-brand-title]").forEach(element => {
        element.textContent = brand.name;
    });

    // Replace the old brand name in the browser tab title.
    if (document.title.includes("RestoPOS")) {
        document.title = document.title.replace("RestoPOS", "Mad Munch");
    }
};

document.addEventListener("DOMContentLoaded", () => {
    window.applyMadMunchBranding();
});
