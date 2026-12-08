
document.addEventListener("DOMContentLoaded", () => {
    const db = window.db;
    const form = document.getElementById("registerForm");
    const message = document.getElementById("registerMessage");
    const submitButton = form.querySelector('button[type="submit"]');

    if (!db) {
        message.style.color = "#D9534F";
        message.textContent =
            "Supabase could not initialize. Check js/config.js.";
        submitButton.disabled = true;
        return;
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const fullName = document.getElementById("full_name")
            .value.trim();

        const email = document.getElementById("email")
            .value.trim();

        const phone = document.getElementById("phone")
            .value.trim();

        const password = document.getElementById("password").value;
        const confirmPassword =
            document.getElementById("confirm_password").value;

        message.textContent = "";
        message.style.color = "#D9534F";

        if (!fullName || !email || !phone) {
            message.textContent =
                "Please complete all required fields.";
            return;
        }

        if (password.length < 8) {
            message.textContent =
                "Your password must contain at least 8 characters.";
            return;
        }

        if (password !== confirmPassword) {
            message.textContent = "Your passwords do not match.";
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "Creating account...";

        try {
            const emailRedirectTo =
                new URL("../login.html", window.location.href).href;

            const { data, error } = await db.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: fullName,
                        phone: phone
                    },
                    emailRedirectTo
                }
            });

            if (error) {
                throw error;
            }

            message.style.color = "#218838";

            if (data.session) {
                message.textContent =
                    "Your account was created. Redirecting to sign in...";

                form.reset();

                setTimeout(() => {
                    window.location.replace("../login.html");
                }, 1800);
            } else {
                message.textContent =
                    "Registration submitted! Please check your email " +
                    "and click the confirmation link before signing in. " +
                    "If you do not see it, check your spam folder.";

                form.reset();
            }
        } catch (error) {
            console.error("Guest registration failed:", error);

            message.style.color = "#D9534F";
            message.textContent =
                error.message || "Registration failed. Please try again.";
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Create Guest Account";
        }
    });
});
