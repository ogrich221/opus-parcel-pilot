<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Application architecture

- Keep responsive logistics and account layouts in the shared stylesheets; constrain grid children and scroll wide tables locally so phone layouts do not clip content.

- Keep reusable logistics UI in src/components and content pages in TanStack leaf routes; this preserves shared navigation and independent page metadata.
- Restrict direct company_settings table access to admin RLS and serve public site settings through a server function; read exact-code tracking through publishable-client server functions, while private shipment lists and staff mutations use authenticated RLS.
- Store all incoming contact and support messages in the staff inbox, with explicit receipt rather than simulated live-agent replies.
- Store staff privileges only in user_roles, assigned out of band; account registration never grants administration.
- Derive sitemap URLs from the router using required staticData.sitemap decisions; exclude staff and account-recovery pages and omit lastmod without authoritative content timestamps so search discovery stays accurate.

- Keep shipment percentage, total distance, and ordered future connecting cities on the shipment row under existing staff RLS; exact-code public tracking reads them through track_shipment_details so devices share saved progress.
- Render the free city map through a lazy browser-only Leaflet module with a local GeoNames directory; never guess ambiguous city coordinates or present animated planned links as live GPS or road routing.
- Derive travelled and remaining kilometres from total journey distance and saved percentage using the shared travel helper; do not persist duplicate derived distances.

- Validate new booking contacts, weight, and fragile selection in both the booking form schema and a database trigger; keep personal contact columns out of public tracking responses.
- Append shipment travel history through a database trigger and read it by exact tracking code for customers; staff history is immutable so new updates cannot erase recorded movement.
