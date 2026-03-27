# ONNE Pricing + Comparison Plan
## Summary
Keep the same overall pricing strategy, but switch the purchase flow to Patreon and add real usage tracking plus admin-level plan control. The goal stays the same: ONNE should feel like the better-value all-in-one Discord bot, while the site makes it easy to join on Patreon, monitor quotas, and override plans from the admin dashboard.

## Recommended Pricing Model
- Free: `$0`
- Starter: `$2.99/month` or `$29/year`
- Growth: `$5.99/month` or `$59/year`
- Pro: `$9.99/month` or `$99/year`
- Optional later: Agency/Enterprise bundle for multi-server teams

- Keep pricing per server/guild, because that matches Discord buying behavior and your current dashboard structure.
- Do not launch a lifetime plan. It is attractive, but it is risky for an AI-heavy product with ongoing translation, moderation, and backup costs.
- Use yearly pricing with a meaningful discount, not a deep cut, so annual feels like a good deal without underpricing the product.

## Updated Feature Packaging
- Free should be genuinely useful, but quota-limited:
  - core moderation
  - welcome/goodbye
  - basic analytics
  - translation capped at `50 messages/month`
  - limited backups
- Starter should be the first paid step:
  - more automation and moderation controls
  - translation capped at `2,000 messages/month`
  - expanded backup allowance
  - polls, announcements, birthdays, tickets
- Growth should be the main value plan:
  - unlimited translations
  - stronger AI moderation
  - deeper analytics
  - more automation, roles, bridge, and workflow tools
  - higher or effectively unlimited backup capacity
- Pro should be the top public tier:
  - unlimited translations
  - unlimited or highest backup allowance
  - priority support
  - branding/customization
  - best limits for larger communities

## Pages To Add
- `/pricing`
  - 3 to 4 clean plan cards
  - monthly/yearly toggle
  - “Join on Patreon” buttons that open the Patreon membership page directly
  - FAQ section
  - trust section for billing, cancellation, and refunds
- `/compare`
  - ONNE vs MEE6, Arcane, ProBot, and Dyno
  - feature matrix focused on real product value
  - highlight ONNE as “moderation + AI + translation + backups + dashboard” in one stack
- Homepage updates
  - add a Pricing nav link
  - add a Compare CTA near the hero
  - add a short pricing teaser below the feature blocks

## Implementation Plan
- Replace the checkout idea with Patreon membership links.
  - each plan card should open the correct Patreon membership page in a new tab
  - the button should not try to process payment inside ONNE
- Add a shared pricing config object so the frontend, dashboard, and backend all use the same plan names, prices, limits, and labels.
- Add plan entitlements to the data model instead of relying only on a boolean premium flag.
  - recommended structure: `billing.plan`, `billing.provider`, `billing.status`, `billing.patreonMemberId`, `billing.lastSyncAt`
  - keep the existing `premium` field only if needed for backward compatibility, but derive real access from plan/entitlement data
- Add a usage tracking model.
  - track monthly translation usage
  - track backup usage
  - optionally track moderation/automation events if you want future upgrade signals
  - reset quotas on a monthly cycle
- Add Patreon sync logic.
  - when a member joins or upgrades on Patreon, sync the Patreon tier to the ONNE guild plan
  - provide a manual “Sync Patreon status” action in the dashboard for fallback
- Add admin override controls.
  - the admin dashboard should let you force any guild into Free, Starter, Growth, or Pro
  - admin should be able to override Patreon state for trials, comp access, support cases, or testing
  - show current usage, quota remaining, last sync time, and override reason
- Add upgrade prompts inside the dashboard wherever a user hits a locked limit.
  - show remaining translation quota
  - show backup allowance remaining
  - show plan comparison CTA when limits are reached
- Add analytics for pricing page clicks, Patreon button clicks, upgrade conversions, and quota exhaustion so pricing can be tuned later.

## Competitive Benchmark
- Arcane: public docs show Premium at about `$7 per server`.
- ProBot: public pricing shows Tier 1 at about `$5/month` and Tier 2 at about `$10/month`, with cheaper annual billing.
- MEE6: current help docs confirm separate Premium/AI/Pro products, and recent public references/invoices indicate Premium is around `$11.95/month`, `$49.99/year`, and `$89.90 lifetime`.
- Dyno: public pages are visible, but a clean public price is not clearly exposed from the accessible official pages, so treat Dyno mainly as a feature-comparison point unless you want a login-gated lookup.

## Test Plan
- Verify pricing page renders correctly on desktop and mobile.
- Verify the monthly/yearly toggle updates all displayed prices consistently.
- Verify each plan card’s button opens the correct Patreon membership page.
- Verify the comparison table stays readable on narrow screens.
- Verify quota tracking works for `50` and `2,000` translation-message limits.
- Verify Growth and Pro are not blocked by translation limits.
- Verify admin overrides can set any guild to Free, Starter, Growth, or Pro.
- Verify monthly quota resets happen on schedule.
- Verify dashboard upgrade prompts appear when a plan limit is hit.

## Assumptions
- “pre-board” means ProBot.
- Patreon is the billing source of truth.
- No lifetime plan at launch.
- Free, Starter, Growth, and Pro are all per-guild entitlements.
- Exact backup limits can be finalized after you decide how aggressive you want the free and starter tiers to feel.
- ONNE should win on “more features for less money,” not just on being the cheapest bot.

## Sources Reviewed
- Arcane Premium docs: https://docs.arcane.bot/premium
- Arcane feature docs: https://docs.arcane.bot/get-started
- ProBot pricing: https://probot.io/pricing
- MEE6 service structure: https://help.mee6.xyz/support/solutions/articles/101000539351-understanding-mee6-services-from-premium-to-ai-to-pro
- MEE6 AI upgrade flow: https://help.mee6.xyz/support/solutions/articles/101000487293-how-to-upgrade-mee6-ai-plan
- MEE6 custom bot requirements: https://help.mee6.xyz/support/solutions/articles/101000442591-how-to-set-up-mee6-custom-bot
- Dyno home/premium access page: https://dyno.gg/ and https://dyno.gg/account/premium
