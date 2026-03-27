# Plan-Gated Feature Overlay + One-Day Trial (Dashboard + Bot)

## Summary
Implement a centralized entitlement system so locked dashboard features show a modern blocking overlay (with `Upgrade` + `Try 1 Day`) while also enforcing access on backend APIs and bot runtime.  
This keeps UX clear for users and prevents bypass via direct API calls.

The plan uses your existing pricing tiers and adds trial support per server, per feature (one-time only).

## Key Changes

### 1. Central Entitlement Model (single source of truth)
- Add a backend plan-feature matrix (not spread across pages) with explicit `minPlan` per feature key.
- Add trial state per guild in MongoDB under billing/entitlements:
- `trials.<featureKey>.usedAt`
- `trials.<featureKey>.expiresAt`
- `trials.<featureKey>.usedByUserId` (optional but useful for audit)
- Add resolver logic:
- `hasFeature(guildSettings, featureKey, now)` returns `allowed`, `reason`, `requiredPlan`, `trialStatus`.
- Trial is valid if `expiresAt > now`, regardless of plan.
- Trial is one-time per guild per feature (cannot restart after expiration).

### 2. Feature Matrix (recommended and decision-complete)
- `free`:
- Dashboard, basic analytics view, welcome, members, settings, feedback
- Translation/backups with existing monthly quotas
- Cleanup tab fully free (as requested)
- `starter` unlocks:
- Birthdays
- Polls
- Announcements
- Tickets
- XP/Levels
- `growth` unlocks:
- Cross-Server Bridge
- Roles automation/workflows (if you want role tab itself locked, lock tab; otherwise lock advanced actions only)
- Advanced AI moderation controls (toxicity/image AI toggles)
- `pro`:
- Same feature access as Growth, with highest limits/support (no extra lock required unless you want future Pro-only features)

### 3. Enforcement Layer (frontend + backend + bot)
- Frontend:
- Build reusable `FeatureGateOverlay` component with:
- full-page dim/blur blocker
- two cards:
- `Upgrade` card: shows allowed plans for that feature and button to `/pricing`
- `Try 1 Day` card: states `Start Trial`, `Trial Active (time left)`, or `Already Used`
- Overlay appears on locked pages but page remains visible behind it (non-interactive).
- Backend API:
- Add middleware/guard `requireFeature(featureKey)` for relevant routes so direct calls are blocked with `403 FEATURE_LOCKED`.
- Add entitlement endpoints:
- `GET /api/entitlements/:guildId` (returns plan + all feature states for sidebar/page checks)
- `POST /api/entitlements/:guildId/trial/start` with `featureKey`
- returns updated entitlement state and expiry.
- Bot runtime:
- Enforce same feature checks where bot executes functionality (not just dashboard):
- birthdays scheduler/actions
- bridge create/join/activation
- levels/xp processing
- advanced moderation AI actions if gated
- If locked, safely no-op + optional notify in channel/log once per cooldown.

### 4. Dashboard Integration Flow
- Add feature key mapping for gated tabs:
- `birthdays`, `bridge`, `levels` (required by your request)
- plus optional additional gated tabs from matrix.
- On tab open:
- fetch entitlement state for selected guild
- if locked, show overlay immediately
- if trial active, unlock automatically
- Trial card behavior:
- First use: `Start 1-Day Trial`
- Active: show remaining time (`23h 10m`)
- Expired/used: show `Trial already used for this server`
- Upgrade card:
- show required plans (example for bridge: `Growth`, `Pro`)
- button goes to `/pricing`

### 5. Admin Controls
- In admin pricing area, add small trial management section per guild:
- view active/used trials by feature
- optional reset trial for support cases
- keeps support flexible without DB manual edits.

## Public/API/Type Additions
- New backend config map: `PLAN_FEATURE_ACCESS` keyed by feature.
- Guild settings additions: per-feature trial objects (usedAt/expiresAt/usedBy).
- New endpoints:
- `GET /api/entitlements/:guildId`
- `POST /api/entitlements/:guildId/trial/start`
- Standard error contract for lock:
- `403 { code: "FEATURE_LOCKED", featureKey, requiredPlan, pricingPath: "/pricing" }`

## Test Plan
- Entitlement resolution:
- Free guild cannot access `birthdays/levels/bridge` unless trial active.
- Starter can access `birthdays/levels` but not `bridge`.
- Growth/Pro can access all gated features.
- Trial lifecycle:
- start trial once -> access granted for 24h
- second start attempt rejected
- active trial expires correctly and re-locks feature
- UI overlay:
- locked page shows blurred blocker with two cards
- background controls are not clickable
- upgrade button always routes to `/pricing`
- trial card state transitions correctly (`Start` -> `Active` -> `Used`)
- Backend enforcement:
- direct API call to locked feature returns `403 FEATURE_LOCKED`
- bot runtime does not execute locked feature actions
- Compatibility:
- existing translation/backups quota logic continues unchanged
- cleanup remains available on all plans

## Assumptions / Defaults
- Trial is one-time per **feature per guild** (not global one-time for all features).
- Trial duration is fixed at 24 hours.
- Cleanup remains free on all plans.
- Required gated features from your request are `Birthdays`, `Cross-Server Bridge`, and `XP Levels`; additional gating follows matrix above.
- Existing guilds default to no trials used, and current billing plan remains source of truth.
