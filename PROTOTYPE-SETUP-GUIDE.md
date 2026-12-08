# Mad Munch POS Prototype – Setup and Testing

This update keeps the existing Supabase URL/key, existing `menu_items`, `orders`, `order_items`, `payments`, `profiles` tables, the current `create_pos_order` RPC, and the Admin/Guest portal URLs.

## 1. Apply the additional Supabase migration

The ZIP includes `MAD-MUNCH-PROTOTYPE-MIGRATION.sql`.

1. Open the same Supabase project already used by this POS.
2. Open SQL Editor and create a new query.
3. Paste/run the complete migration file.
4. Confirm it completes without errors.

It adds `menu_items.food_cost`, an admin-only `app_settings` table, Realtime publication membership for reports, and a secure aggregate RPC used to rank guest-menu bestsellers. It does not rename or replace the existing order/menu tables or `create_pos_order` RPC.

## 2. Configure password recovery

In Supabase, open **Authentication → URL Configuration → Redirect URLs** and add the exact Live Server URL ending in `/reset-password.html`, for example:

`http://127.0.0.1:5500/reset-password.html`

If Live Server uses another port or hostname, use that exact URL instead. Supabase email provider settings must also be enabled and configured.

## 3. Test the portals

Open `index.html` using Live Server and test:

- Admin login and dashboard.
- Admin Settings: load, change a field, save, reload, and confirm the saved value remains.
- Menu Management: edit a menu item, enter its Food Cost, save, reopen and confirm it remains.
- Menu Management and POS food cards: database image URLs are used first; shared fallback photos are used when no image URL exists.
- Guest Food Menu: completed-order bestsellers appear first when aggregate sales data is available. The menu still loads if the aggregate RPC is unavailable.
- Reports: select a date range and verify Menu Engineering. Record food costs for menu items to complete margin classification. New orders, order items, and menu changes trigger a Realtime refresh when Supabase Realtime is enabled.
- Portal switch: use the existing Admin/Guest switch. Guest accounts remain restricted from Admin pages.

## 4. Password reset test

From Login, choose **Forgot my password?**, enter an account email, open the recovery email, and choose a new password. Use the new password to sign in.

## 5. Invoice email – server-side step still required

The guest checkout now calls the existing `send-paid-invoice` Edge Function immediately after `create_pos_order` confirms the new order. The Admin Billing page no longer calls that function again when payment is later recorded, preventing the intended second send.

However, the deployed Edge Function source was not included in the supplied ZIP. The existing function was originally built for fully paid orders, so it must be updated to accept a newly created unpaid order when `trigger` is `guest_checkout`, verify that the signed-in guest owns that order, and keep the existing `invoice_email_logs` duplicate protection. The exact existing function source is required to do this safely. Do not deploy a replacement with a guessed or changed Apps Script secret.

See `INVOICE-EDGE-FUNCTION-NEXT-STEP.txt`.

## Important notes

- Existing order totals are not recalculated when the Settings tax-rate field is changed. Checkout/POS still use the current 12% business rule until that is intentionally changed in both the client and database order-creation logic.
- Fallback food photos are remote Unsplash images and require an internet connection. A menu item's saved `image_url` always takes priority.
- This is a source-code prototype update; a real end-to-end test still requires your own Supabase project, Auth email configuration, Edge Function, and test accounts.
