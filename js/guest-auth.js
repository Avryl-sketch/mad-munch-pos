document.addEventListener("DOMContentLoaded", async () => {
    const db = window.db;
    const path = window.location.pathname.toLowerCase();

    // Public pages: visitors may browse the restaurant, view the menu,
    // and build a cart without signing in.
    const publicGuestPages = [
        "/guest/home.html",
        "/guest/menu.html",
        "/guest/cart.html"
    ];
    const isPublicGuestPage = publicGuestPages.some(page => path.endsWith(page));

    if (!db) {
        console.error("Supabase client was not initialized.");
        if (!isPublicGuestPage) {
            window.location.replace("../login.html");
        }
        return;
    }

    // Avoid flashing protected pages while checking the session.
    if (!isPublicGuestPage) {
        document.body.style.visibility = "hidden";
    }

    try {
        const { data, error } = await db.auth.getSession();
        if (error) throw error;

        const session = data.session;

        // Public browsing works without an account.
        if (!session) {
            if (isPublicGuestPage) {
                document.body.style.visibility = "visible";
                return;
            }

            const loginUrl = new URL("../login.html", window.location.href);
            loginUrl.searchParams.set(
                "next",
                path.endsWith("/guest/checkout.html")
                    ? "guest/checkout.html"
                    : "guest/home.html"
            );
            window.location.replace(loginUrl.href);
            return;
        }

        const { data: profile, error: profileError } = await db
            .from("profiles")
            .select("role, full_name")
            .eq("id", session.user.id)
            .single();

        if (profileError || !profile) {
            console.error("Could not verify user profile:", profileError);
            window.location.replace("../login.html");
            return;
        }

        if (!["admin", "guest"].includes(profile.role)) {
            window.location.replace("../login.html");
            return;
        }

        const accountName = document.querySelector("[data-guest-name]");
        if (accountName) {
            accountName.textContent =
                profile.full_name || session.user.email || "Guest";
        }

        document.body.style.visibility = "visible";

    } catch (error) {
        console.error("Guest authentication check failed:", error);
        if (isPublicGuestPage) {
            document.body.style.visibility = "visible";
        } else {
            window.location.replace("../login.html");
        }
    }
});
