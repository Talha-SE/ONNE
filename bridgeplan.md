# Bridge Feature Hardening Plan

## Summary
Keep ONNE’s bridge as an **event-based cross-server network**: servers opt in, get matched by category and safety profile, create a temporary bridge event, relay messages through webhooks, and clean up when the event ends.

The current code already has the right building blocks, but it needs tightening before we can call it reliable:
- the UI, slash command, and schema do not all agree on categories and audience-size values
- the backend trusts client-provided guild data too much
- relay/channel lifecycle is close, but not hardened for failures and edge cases
- the dashboard needs clearer status and safer event management

## Key Changes
- **Unify bridge config**
  - Create one shared bridge config for categories, audience sizes, and safety rules.
  - Make the dashboard, slash command, and Mongo schema use the same values.
  - Fix current mismatches, especially category labels like `Art & Design` / `Education` and audience-size labels.

- **Harden auth and ownership**
  - Keep using the user token, but add a server-side permission check before opt-in or event creation.
  - Stop trusting `guildId` and `guildName` from the client alone.
  - Resolve guild identity from the bot/cache or a verified guild lookup before saving bridge data.

- **Stabilize event lifecycle**
  - Treat bridge events as the source of truth in MongoDB.
  - Make event creation, join, start, and cleanup idempotent.
  - Persist channel/webhook IDs safely and prevent duplicate channel creation.
  - Add a cancellation/rollback path for failed setup so partially created bridges do not linger.

- **Improve relay safety**
  - Keep the current webhook relay model, but add stronger guards:
    - ignore bots/webhooks
    - enforce minimum account age / trust rules
    - rate-limit relay bursts
    - log delivery failures per guild
  - Make sure relay only runs when a channel is actually bound to an active event.

- **Upgrade dashboard UX**
  - Show a clear bridge status state:
    - not opted in
    - opted in / waiting
    - event scheduled
    - active bridge live
    - completed / cleaned up
  - Surface trust score, category, audience size, and safety settings in one place.
  - Add a clean event list with join/start timing and a safer “create event” flow.

- **Add trust + moderation controls**
  - Require clearer safety agreement before joining.
  - Add manual approval or verification for new servers if needed.
  - Allow optional stricter settings for large or public bridge events.

## Test Plan
- Verify opt-in saves the profile and the dashboard reflects it correctly.
- Verify category and audience-size values are identical across:
  - dashboard
  - slash command
  - Mongo schema
- Verify event creation, join, and live start all work for a valid opted-in guild.
- Verify scheduled start creates exactly one bridge channel per participating guild.
- Verify message relay forwards to the correct webhooks and ignores bot/webhook messages.
- Verify cleanup deletes bridge channels after the event ends.
- Verify invalid or missing permission scenarios return clear errors instead of half-created events.
- Verify relay still behaves correctly if one guild webhook fails.

## Assumptions
- Bridge stays **temporary and event-based** for now, not a permanent always-on shared chat.
- The current goal is reliability and safety, not redesigning it into a separate Matrix-style system.
- We should keep the existing webhook relay approach, because it fits Discord well and is already implemented.
- Any v2 “always-on bridge” should be treated as a separate feature, not folded into this cleanup.

## Notes From Review
- The current bridge flow is:
  - `/bridge opt-in` saves a `BridgeProfile`
  - `/bridge create` creates a `BridgeEvent`
  - `SchedulerService` starts and ends bridge channels
  - `RelayService` forwards messages across participating guilds
- The main issues are consistency and safety, not missing core logic.
- Public bridge-style systems generally use the same pattern ONNE is already using: opt-in matching, temporary channels, and webhook relaying, so this architecture is the right base to harden.
