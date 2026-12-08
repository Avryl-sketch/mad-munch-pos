# Mad Munch — Vercel prototype deployment

## What this prototype changes
- Adds 11 separate local food photos under `assets/menu-items/`.
- Uses one shared image resolver from Admin Menu Management, Admin POS and Guest Food Menu.
- The same image file is used for each matching menu item in both portals.
- Guest Home, Food Menu and Cart can be opened publicly without signing in.
- Checkout and personal pages still require a signed-in account. A visitor is sent to login from checkout and returned to checkout after a successful guest login.
- Vercel redirects the domain root to `/guest/home.html`, so Guest page relative links and assets resolve correctly.

## Deploy to Vercel
1. Extract this ZIP.
2. In Vercel, choose **Add New → Project** and import the Git repository containing this project (recommended), or use the Vercel CLI.
3. Set the **Root Directory** to `Mad-Munch-POS-Updated-Prototype/restaurant-pos` (the folder containing `index.html`, `guest/`, `css/`, `js/`, and `vercel.json`).
4. Framework Preset: **Other**. Build Command: leave empty. Output Directory: leave empty / `.`.
5. Deploy.
6. Open the generated domain. It should display the public Guest Home page.

## Supabase settings required for the public domain
1. In Supabase → Authentication → URL Configuration, set **Site URL** to your Vercel domain, e.g. `https://your-project.vercel.app`.
2. Add these Redirect URLs (use your actual domain):
   - `https://your-project.vercel.app/**`
   - `https://your-project.vercel.app/guest/checkout.html`
   - `https://your-project.vercel.app/reset-password.html`
3. Test guest registration, email confirmation, sign-in, checkout, order creation, invoice email, and guest order history on the deployed domain.
4. Confirm Row Level Security (RLS) is enabled and policies are correct for every exposed Supabase table and RPC. Public visitors must not be able to read private customer data, other guests' orders, payments, profiles, or invoice logs. Never put a Supabase service-role key or Apps Script invoice secret in browser JavaScript or Vercel frontend files.

## Important security and behavior notes
- The Supabase publishable/anon key in `js/config.js` is designed to be used in a browser, but it is safe only when RLS and RPC permissions are correctly configured.
- The Admin pages remain part of the deployed static site. Client-side role checks improve navigation but are not security by themselves; Supabase RLS and server-side authorization must enforce admin-only access.
- Guests can browse and add items to the cart publicly. Checkout still requires a guest account because the current order-creation flow associates orders with the authenticated Supabase user. The cart is stored in the browser and remains available through the login redirect.
- The AI/Ollama server is a separate local Node service and is not automatically deployed by this static-site configuration. The website's core static pages can be hosted on Vercel; the chatbot needs a separately hosted backend if it must work online.
- The current Vercel configuration is for static multi-page hosting. It does not deploy Supabase Edge Functions or Google Apps Script; keep those deployed in their existing services.
