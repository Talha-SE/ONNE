# PLANPRICING Implementation Plan (Feature Gate + 1-Day Trial)

## Summary
Implement a unified entitlement system that gates dashboard features by plan, supports one-time 24h trial per feature per guild, enforces access on backend + bot runtime, and shows a modern overlay on locked tabs with two actions: `Upgrade` and `Try 1 Day`.

This plan is aligned to your current pricing stack (`free/starter/growth/pro`), existing quota system (translation/backups), and your requested locked features (`Birthdays`, `Cross-Server Bridge`) while keeping `Cleanup` and `XP Levels` free for all.

## Key Implementation Changes

### 1. Entitlement Core (Backend, single source of truth)
- Extend pricing config with feature access map:
- `featureKey -> minimumPlan`
- Add trial state in guild settings:
- `billing.trials.<featureKey>.usedAt`
- `billing.trials.<featureKey>.expiresAt`
- `billing.trials.<featureKey>.usedByUserId`
- Add resolver helpers in plan service:
- `getFeatureAccess(settings, featureKey, now)` → `allowed`, `requiredPlan`, `allowedPlans`, `trialStatus`, `expiresAt`
- `startFeatureTrial(settings, featureKey, userId, now)` with one-time rule and 24h expiry
- Keep existing translation/backups quota logic unchanged.

### 2. Feature Matrix (decision-complete)
- `free`:
- dashboard/home, analytics basic, welcome, members, settings, feedback
- translation quota, backup quota
- cleanup (fully free)
- `starter`:
- birthdays
- levels/xp
- tickets
- polls
- announcements
- `growth`:
- cross-server bridge
- advanced AI moderation controls (toxicity/image AI toggles)
- roles automation/workflows (advanced actions)
- `pro`:
- all growth features + existing higher limits/support positioning
- no additional hard lock unless future pro-only features are introduced

### 3. Enforcement Layer (must be server-side, not UI-only)
- Add middleware guard for gated routes:
- `requireFeature(featureKey)` returning `403 FEATURE_LOCKED` when blocked
- Apply guard to:
- birthdays routes (`starter`)
- levels routes (`free`)
- bridge routes (`growth`)
- targeted moderation advanced endpoints (`growth`)
- roles advanced workflow endpoints (`growth`) if action-level gating chosen
- Add entitlement endpoints:
- `GET /api/entitlements/:guildId` (all relevant feature statuses for UI)
- `POST /api/entitlements/:guildId/trial/start` body `{ featureKey }`
- Bot runtime checks:
- skip execution for locked features in schedulers/events/commands
- optional single cooldown notification pointing to `/pricing`
- keep behavior safe (no crash/no partial processing).

### 4. Dashboard UX Gate (modern overlay)
- Create reusable `FeatureGateOverlay` component:
- semi-transparent blur layer over tab content
- tab content visible but non-interactive
- two action cards:
- `Upgrade` card: required plan(s), CTA to `/pricing`
- `Try 1 Day` card: `Start Trial`, `Active (time left)`, or `Already Used`
- Integrate overlay on locked tabs:
- birthdays, bridge, levels first
- optional rollout to other gated tabs after validation
- Sidebar affordance:
- show tiny lock badge for tabs not currently allowed
- allow navigation to locked tab (so overlay explains why), do not hide tab.

### 5. Admin Pricing Enhancements
- In admin pricing screen, show trial summary per guild:
- active trials + expiry
- used trials history (lightweight view)
- Add admin actions:
- reset trial for a specific feature (support cases)
- force-start trial (optional)
- Keep plan override as current source of truth for paid access.

## Public/API/Interface Additions
- New backend feature access config in pricing module.
- Guild settings schema additions:
- `billing.trials` map/object by feature key.
- New APIs:
- `GET /api/entitlements/:guildId`
- `POST /api/entitlements/:guildId/trial/start`
- Lock error contract:
- `403 { code: "FEATURE_LOCKED", featureKey, requiredPlan, allowedPlans, pricingPath: "/pricing" }`
- Frontend API helpers for entitlement fetch and trial start.

## Test Plan
- Entitlements:
- free cannot use birthdays/levels/bridge unless trial active
- starter can use birthdays but not bridge; levels are free
- growth/pro can use all gated features
- Trial lifecycle:
- first start succeeds with 24h expiry
- second start rejected after use
- active trial grants access immediately
- expired trial relocks feature
- UI behavior:
- locked tab shows overlay and blocks inputs
- upgrade CTA opens `/pricing`
- trial card states transition correctly
- Backend enforcement:
- direct API call to locked feature returns `403 FEATURE_LOCKED`
- bot runtime does not execute locked feature actions when blocked
- Regression:
- translation/backups quota behavior unchanged
- cleanup remains accessible on free/starter/growth/pro.

## Assumptions / Defaults
- Trial is one-time per `feature + guild`.
- Trial duration is fixed 24 hours.
- Locked features in first rollout: `birthdays`, `levels`, `bridge`; matrix-ready support for additional features.
- Cleanup stays free for all plans.
- Existing Patreon/plan override flow remains unchanged; entitlement layer reads current `billing.plan`.
