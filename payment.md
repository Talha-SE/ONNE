Payment / Billing Design — Server-scoped Plans

Goal
- Provide a modern, secure, and automated way to track purchases/subscriptions and grant plan entitlements per Discord server (guild). When a user purchases a plan, the backend should detect the purchase automatically (webhook), persist billing state, and enable the purchased package for the target server.

Recommended providers
- Stripe (primary recommendation): flexible, programmable Checkout, strong webhooks, metadata support, customer portal, subscriptions, test tooling (Stripe CLI). Excellent for per-server purchases via Checkout `metadata` or using OAuth linking.
- Patreon (optional): good for creator memberships. Memberships are tied to patrons (people), not servers — mapping to a guild requires an extra verification step. Patreon has webhooks and API but is less flexible for server-scoped purchases.
- Top.gg / BotList integrations: can be used for complementary perks (vote-based grants) but not as a primary billing provider.

High-level flow (preferred)
1. Frontend creates a Stripe Checkout session (or Stripe Billing subscription). Include `metadata` with: purchaserDiscordId, targetGuildId (if known), and an idempotency key.
2. User completes payment on Stripe. Stripe emits `checkout.session.completed` and `invoice.payment_succeeded` webhook events.
3. Backend webhook `/api/webhooks/stripe` verifies signature, reads metadata, creates/updates billing records and `GuildSettings.billing` with plan, provider, subscriptionId, customerId, current_period_end, status.
4. Backend triggers post-processing: notify the bot (via internal event, Redis pub/sub, or bot HTTP endpoint) to enable features for the guild, send confirmation to purchaser, and schedule renewal handling.
5. On subscription updates/cancellations, Stripe webhooks update DB and revoke/adjust entitlements.

Mapping a purchase to a server (guild)
- Preferred: require the buyer to initiate purchase from within the dashboard while authenticated and selecting the server. Save `selectedGuildId` in Checkout `metadata`. Because the buyer is already logged-in and has permission to manage the server, this reliably maps purchase→guild.
- Alternative (if buyer purchases externally): accept `guildId` as input and require verification: the bot posts a verification code to the target guild (via a slash command or DM to server admin) and the purchaser confirms it — this proves control of that guild.
- Avoid using server *name* as canonical identifier; use immutable `guildId` (Discord Snowflake). Server name is ambiguous.

Data model (MongoDB example)
- Store billing info per guild in `GuildSettings` or a separate `Billing` collection. Example `GuildSettings` additions:

{
  _id: ObjectId,
  guildId: "123456789012345678",
  name: "My Server",
  billing: {
    plan: "growth",               // plan key used by app
    provider: "stripe",
    status: "active" | "past_due" | "canceled" | "none",
    subscriptionId: "sub_...",   // provider subscription id
    customerId: "cus_...",
    providerMetadata: { },         // raw provider data if useful
    purchasedBy: "9876543210",   // Discord user id who purchased
    currentPeriodEnd: ISODate(...),
    entitlement: {                 // computed entitlements/limits
      backupsPerMonth: 50,
      translationQuota: 100000
    },
    lastSyncedAt: ISODate(...)
  }
}

Also keep an `Invoices`/`BillingAudit` collection for audit and reconciliation.

Webhook endpoints & handlers
- `POST /api/webhooks/stripe`:
  - Verify `stripe-signature` header via `STRIPE_WEBHOOK_SECRET`.
  - Handle events: `checkout.session.completed`, `invoice.payment_succeeded`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`.
  - Use `event.id` as idempotency key to avoid double-processing.
  - Extract `metadata`: `purchaserDiscordId`, `guildId`, `planKey`, `idempotencyKey`.
  - Update DB: create or update subscription/customer and set `GuildSettings.billing` accordingly.
  - Emit internal event (e.g., `billing:updated`) so bot process can react.

- `POST /api/webhooks/patreon` (optional): verify Patreon signature and map patron -> discord id (if available). For guild-scoped grants, require manual verification step described above.

- `POST /api/billing/sync` (admin): background endpoint to reconcile provider state with DB (safe idempotent sync for subscription status). Schedule nightly reconciliation to catch missed webhooks.

Bot integration (enable features for the server)
- When backend writes `GuildSettings.billing.status = 'active'`, it should notify the bot (one of):
  - Publish a message on Redis / RabbitMQ / or internal pubsub channel consumed by the bot process.
  - Call an internal bot HTTP endpoint protected by a shared secret (e.g., `POST /internal/bot/billing-update`) containing `guildId` and new billing state.
  - Or the bot periodically fetches updated guilds via a `GET /internal/billing/changed-since?ts=...` endpoint.
- Bot actions after receiving update:
  - Enable premium features for the guild (set in-memory cache and persist to DB), send a confirmation message to the server owner or purchaser, optionally assign a role.
  - For downgrades/cancellations, gracefully revert features and warn admins ahead of time.

Verification flow (if not initiated from dashboard)
- Buyer provides `guildId` and purchases. Backend queues a verification token.
- Bot receives token via an internal API and posts a verification message into the `guildId` channels where server admins can confirm (e.g., `!onne-verify <token>`). The bot checks the command issuer has `Manage Guild` and marks billing as verified.

Security & reliability
- Always verify webhook signatures.
- Store secrets in environment variables (e.g., `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PATREON_TOKEN`).
- Use idempotency: store processed `event.id` and skip duplicates.
- Implement retry/backoff for transient errors; reconcile with provider periodically.
- Rate-limit any endpoints that accept `guildId` input to avoid abuse.

Testing & local development
- Stripe CLI: `stripe listen --forward-to localhost:3001/api/webhooks/stripe` to test webhook flows locally.
- Use ngrok for Patreon webhook testing or their webhooks simulator.

UI/UX and admin features
- In the dashboard, require the purchaser to be authenticated with Discord and to select the target server (list only servers they manage). That makes mapping trivial.
- Provide a billing page per server showing status, next renewal, billing provider link, and a `Sync` button for admins.
- Provide admin override: a site-admin panel where team can set `billing.status` manually for emergency support.

Why Stripe first?
- Stripe Checkout allows passing `metadata` (safe for mapping), has a customer portal, firm webhooks, good SDKs, subscription lifecycle events, and test tooling. Per-server purchases are straightforward: the dashboard initiates Checkout with `metadata.guildId` and `metadata.purchaserDiscordId`.

Patreon notes
- Patreon membership is patron-centric; mapping to a guild is manual. Patreon offers webhooks and an API (OAuth). If you want Patreon as an alternative revenue stream, implement a sync job that maps Patreon membership tiers to in-app entitlements by matching verified Discord accounts (Patreon API can provide social links if the patron linked Discord) or ask patrons to claim their guild via a verification step.

Implementation roadmap (minimal viable)
1. Add billing fields to `GuildSettings` and create `BillingAudit` collection.
2. Implement Stripe Checkout flow in frontend: create Checkout session on backend, pass `metadata` (purchaserDiscordId, guildId, planKey).
3. Implement `/api/webhooks/stripe` with signature verification and idempotency.
4. On billing update write to DB and notify bot via internal endpoint or pub/sub.
5. Add dashboard UI for selecting server and showing billing status + link to invoices/portal.
6. Add reconciliation job and admin-synchronization endpoints.

Next steps I can take for you
- Generate a concrete MongoDB schema patch and an example webhook handler implementation (Node/Express) for Stripe.
- Implement frontend Checkout flow (backend route + frontend button) and show code snippets for the dashboard flow that selects server.
- Add verification command for the bot to claim purchases where needed.

Which next step would you like? Options: implement webhook handler, add DB schema patch, add dashboard Checkout flow code, or end session.
