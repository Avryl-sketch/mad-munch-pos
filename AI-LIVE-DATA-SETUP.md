# Mad Munch AI — Live Supabase data integration

## What changed
- The existing chatbot now reads a small, read-only snapshot from the current Supabase session through `window.db` before each message.
- Admin context includes recent orders, payment records, menu items, inventory quantities, and feedback count, subject to Supabase Row Level Security (RLS).
- Guest context includes available menu items and only the signed-in guest's own orders and computed balances.
- The local Ollama backend includes that snapshot in the model prompt. The assistant cannot create/update/delete records.
- No Supabase service-role key was added. The existing publishable key and browser auth session are used.

## Run
1. Keep the project root open in VS Code.
2. Make sure Ollama is running and `gemma4:e2b` is installed (`ollama list`).
3. In the project root terminal, run `npm start` and leave it running.
4. Open the actual website pages with Live Server, sign in, and open the AI chat.
5. Ask something like `How many pending orders are in the current data?` (admin) or `What is my outstanding balance?` (guest).

## Important security and data notes
- Supabase RLS policies must correctly restrict `orders`, `payments`, `inventory`, `feedback`, `menu_items`, and `profiles`. Client-side filters are not a substitute for RLS.
- Guest order reads are additionally filtered to the authenticated user's `user_id`; Supabase RLS must enforce that restriction too.
- The assistant is read-only. It does not update payment statuses, send invoices, or perform other database actions. Continue using the existing trusted website workflows for those actions.
- Only a bounded snapshot is sent to the local Ollama process. Do not expose the local AI server publicly without adding authentication, origin restrictions, and rate limiting.
- If a table/column is blocked or differs from the schema, the chat status will indicate partial/unavailable live data; inspect the browser console and Supabase policies/schema.
