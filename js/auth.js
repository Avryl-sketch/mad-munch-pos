
document.addEventListener("DOMContentLoaded", async () => {
    const db = window.db;

    if (!db) {
        console.error("Supabase client was not initialized.");
        return;
    }

    // ==========================================
    // LOGIN FORM
    // ==========================================
    const loginForm = document.getElementById("loginForm");

    if (loginForm) {
        loginForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            const email = document.getElementById("email").value.trim();
            const password = document.getElementById("password").value;
            const message = document.getElementById("loginMessage");
            const submitButton = loginForm.querySelector(
                'button[type="submit"]'
            );

            message.textContent = "";
            message.style.color = "#D9534F";
            submitButton.disabled = true;
            submitButton.textContent = "Signing in...";

            try {
                const { data, error } = await db.auth.signInWithPassword({
                    email,
                    password
                });

                if (error) throw error;

                const { data: profile, error: profileError } = await db
                    .from("profiles")
                    .select("role, full_name")
                    .eq("id", data.user.id)
                    .single();

                if (profileError || !profile) {
                    await db.auth.signOut();
                    throw new Error(
                        "Your profile could not be loaded. Check your Supabase profiles table and policies."
                    );
                }

                // Redirect according to the account's actual role.
                if (profile.role === "admin") {
                    window.location.replace("index.html");
                } else if (profile.role === "guest") {
                    const requestedNext = new URLSearchParams(
                        window.location.search
                    ).get("next");

                    // Only allow known guest pages as post-login destinations.
                    const allowedNext = [
                        "guest/checkout.html",
                        "guest/home.html",
                        "guest/menu.html",
                        "guest/cart.html"
                    ];

                    const destination = allowedNext.includes(requestedNext)
                        ? requestedNext
                        : "guest/home.html";

                    window.location.replace(destination);
                } else {
                    await db.auth.signOut();
                    throw new Error(
                        "Your account has an unrecognized role."
                    );
                }
            } catch (error) {
                console.error("Login failed:", error);
                message.textContent =
                    error.message || "Unable to sign in. Please try again.";

                submitButton.disabled = false;
                submitButton.textContent = "Sign In";
            }
        });
    }

    // ==========================================
    // PROTECT ADMIN PAGES
    // ==========================================
    if (document.body.dataset.protected === "admin") {
        document.body.style.visibility = "hidden";

        try {
            const { data, error } = await db.auth.getSession();

            if (error) throw error;

            const session = data.session;

            if (!session) {
                window.location.replace("login.html");
                return;
            }

            const { data: profile, error: profileError } = await db
                .from("profiles")
                .select("role, full_name")
                .eq("id", session.user.id)
                .single();

            if (profileError || !profile) {
                await db.auth.signOut();
                window.location.replace("login.html");
                return;
            }

            if (profile.role !== "admin") {
                if (profile.role === "guest") {
                    window.location.replace("guest/home.html");
                } else {
                    await db.auth.signOut();
                    window.location.replace("login.html");
                }

                return;
            }

            // Display the logged-in administrator's information.
            const accountName = document.querySelector(
                ".account-info strong"
            );
            const accountRole = document.querySelector(
                ".account-info span"
            );
            const avatar = document.querySelector(
                ".account-box .avatar"
            );

            if (accountName) {
                accountName.textContent =
                    profile.full_name || session.user.email;
            }

            if (accountRole) {
                accountRole.textContent = "Administrator";
            }

            if (avatar) {
                const name =
                    profile.full_name || session.user.email || "A";

                avatar.textContent = name.charAt(0).toUpperCase();
            }

            document.body.style.visibility = "visible";
        } catch (error) {
            console.error("Authentication check failed:", error);
            window.location.replace("login.html");
        }
    }

    // ==========================================
    // LOGOUT BUTTONS
    // ==========================================
    document.querySelectorAll("[data-logout]").forEach((button) => {
        button.addEventListener("click", async () => {
            button.disabled = true;

            const { error } = await db.auth.signOut();

            if (error) {
                console.error("Logout failed:", error);
                button.disabled = false;
                alert("Could not sign out. Please try again.");
                return;
            }

            window.location.replace("login.html");
        });
    });
});
