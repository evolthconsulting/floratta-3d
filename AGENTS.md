<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

# Project rules

- Storefront data (categories, products, orders) is read/written from the browser Supabase client; RLS + `has_role` enforce admin-only writes. Why: simple CRUD, security lives in the database.
- The first account ever created becomes admin via the `handle_new_user_role` trigger. Why: owner bootstraps the panel without manual SQL.
- Product photos go to the private `product-images` bucket and are stored as 10-year signed URLs, because public buckets are blocked in this workspace.
- Store contact info lives in `src/lib/store.ts` (STORE). Visual tokens live in `src/styles.css`.
- Order totals are authoritative in the DB: the `orders_apply_pricing` BEFORE INSERT trigger recomputes subtotal from `products` and the shipping fee via `quote_shipping()`; client totals are display-only. Why: the browser inserts orders directly, so prices can't be trusted from it.
- Shipping zone matching exists twice and must stay identical: SQL `quote_shipping` (charges) and `matchZone` in `src/lib/shipping.ts` (instant quote, covered by `src/test/shipping.test.ts`). Rule: neighborhood match beats CEP range, then zone position. Why: instant client quote without a round-trip.
- Panel settings live in the single-row `store_settings` table (public read, admin write); `src/lib/settings.ts` holds the same defaults as the DB column defaults and is used when no row exists yet. Why: owner toggles work before the first save without seeding.
- Order-flow settings (immediate/scheduled mode, CPF validity, required reference point, Quadra/Lote) are enforced by the `orders_check_settings` BEFORE INSERT trigger; the checkout UI only mirrors them. Why: the browser inserts orders directly.
- Auto-finishing open orders after 24h runs in the DB (`complete_stale_orders()` on an hourly pg_cron job, gated by the setting). Why: must work with nobody on the site.
- Order rules shared by checkout/admin (modes, CPF, schedule slots, WhatsApp summary) live in `src/lib/order-rules.ts`, covered by `src/test/order-settings.test.ts`. Opening hours exist twice and must stay identical: `SLOT_HOURS_BY_WEEKDAY` there and SQL `is_store_slot()` used by `orders_check_settings`. Why: instant slot list in the browser, enforcement in the DB.
- Online payment uses Mercado Pago Checkout Pro with the owner's `MERCADOPAGO_ACCESS_TOKEN`: `createMpCheckout` (auth server fn) charges the DB order total; payment status is written only by `applyMpPayment` after re-fetching the payment from Mercado Pago (webhook `/api/public/mercadopago-webhook` or `syncMpPayment` on /pedidos). Why: the browser can't be trusted to report payment, and webhooks can't reach the preview.
