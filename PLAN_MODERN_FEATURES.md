# ONNE Next-Gen Feature Plan

## Goal
Make ONNE the most attractive all-in-one Discord growth and moderation platform by beating MEE6, Dyno, and ProBot in three areas:
- smarter AI automation
- better community growth loops
- stronger owner dashboard insights and control

## Product Positioning
Tagline direction:
"ONNE is the AI community operating system for Discord."

What ONNE should be known for:
- safer communities with less manual moderation
- faster server growth through built-in engagement systems
- premium value: multiple bots worth of features in one stack

## Competitive Gap Strategy (How to Beat MEE6, Dyno, ProBot)
- MEE6 strength: familiar leveling and premium brand. ONNE response: advanced AI automations + smarter analytics.
- Dyno strength: reliable moderation basics. ONNE response: moderation + anti-raid intelligence + automated recovery.
- ProBot strength: utility breadth and moderation. ONNE response: modern dashboard UX + AI workflows + retention and monetization features.

Win condition:
- ONNE should feel like "what serious server owners upgrade to" after outgrowing older bots.

## Feature Pillars
1. AI Community Intelligence
2. Growth and Retention Engine
3. Smart Moderation and Safety
4. Creator Monetization and Business Tools
5. Beautiful Admin Experience

## Pillar 1: AI Community Intelligence
### 1) Community Copilot (Natural Language Admin)
Owners type requests like:
- "Create a weekend event with reminders and role ping"
- "Increase anti-spam strictness for 48 hours"
- "Show why activity dropped this week"

Value:
- eliminates setup friction
- makes ONNE feel magical and modern

Implementation idea:
- backend: new service `backend/src/services/CommunityCopilotService.js`
- frontend: command palette in dashboard
- uses existing services for execution (scheduler, moderation, announcements)

### 2) AI Health Score
A live score (0-100) for community health using:
- engagement trends
- moderation incident rate
- retention cohort quality
- channel activity balance

Value:
- one metric owners can track weekly
- great for social proof and premium upsell

### 3) Predictive Churn Alerts
Detect users likely to leave based on behavior changes:
- message drop-off
- no response to pings
- voice inactivity

Actions:
- auto-send role-targeted re-engagement campaigns
- suggest events and polls

### 4) AI Content Suggestions
Generate high-performing:
- poll questions
- announcements
- event prompts
- welcome channel icebreakers

Value:
- keeps community active with less effort

### 5) Auto Incident Summaries for Staff
After moderation events, ONNE posts a concise summary:
- what happened
- who was affected
- what ONNE did
- suggested follow-up

## Pillar 2: Growth and Retention Engine
### 6) Smart Onboarding Journeys
New member journeys with branches:
- gamer path
- creator path
- dev path
- support path

Features:
- role quiz
- timed unlocks
- personalized first-week checklist

### 7) Dynamic XP 2.0 (Behavior-Based Leveling)
Not only message count. Include:
- helpful replies
- reaction quality
- event participation
- streak consistency

Value:
- harder to game than classic leveling
- better community quality

### 8) Quest System
Server quests like:
- "Welcome 3 new members"
- "Post one helpful answer"
- "Join Friday event"

Rewards:
- role perks
- points
- badge cosmetics

### 9) Streak and Habit Engine
Daily/weekly community habits:
- check-in streaks
- challenge streaks
- contribution streaks

### 10) Referral and Invite Conversion Tracking
Track invite links by member and campaign:
- who brings quality members
- 7-day retention of invites
- top referrers leaderboard

### 11) Event Growth Loop
Events with built-in:
- RSVP tracking
- reminders
- post-event recap and highlights
- auto "next event" suggestions

## Pillar 3: Smart Moderation and Safety
### 12) Trust Score for Members
Member reputation score based on:
- account age
- behavior quality
- moderation flags
- positive contributions

Usage:
- adaptive permissions
- stricter checks for risky users

### 13) Raid Early Warning System
Detect suspicious spikes in:
- joins
- duplicate message patterns
- account age anomalies

Action modes:
- alert only
- auto lock channels
- require verification

### 14) Explainable AI Moderation
Every moderated action includes:
- confidence level
- policy reason
- examples
- appeal button

Value:
- transparency reduces user frustration
- better than black-box moderation

### 15) Appeal Flow and Resolution SLA
Structured moderation appeal pipeline:
- user submits appeal
- staff queue with priority
- response SLA timer
- audit trail in dashboard

### 16) Auto Policy Packs
One-click preset packs:
- gaming server policy
- creator server policy
- study/community policy

## Pillar 4: Creator Revenue Ops and Business Intelligence (No Stripe)
### 17) Sponsorship CRM Pipeline
Track sponsor lifecycle in one place:
- lead intake form and source tracking
- stage pipeline (new, negotiating, active, delivered, renewal)
- owner notes and next-action reminders
- role-based visibility for managers and moderators
- contract status, payment status, and renewal reminders

Value:
- replaces spreadsheet-heavy sponsor management
- helps creators close and renew deals consistently

### 18) Sponsor Deal Room
Create one shared workspace for each sponsor deal:
- brief and audience fit notes
- approved assets and brand guidelines
- internal discussion and decision history
- approvals, revisions, and launch checklist

### 19) AI Proposal and Media Kit Generator
Generate sponsor-ready sales materials from live server data:
- audience demographics and engagement summary
- sponsor proposal draft with pricing notes
- one-page media kit export
- custom pitch copy for different brands

### 20) Campaign Deliverables Tracker
For each sponsor campaign manage:
- deliverables checklist (announcement, event, pinned post, recap)
- due dates and approval status
- evidence attachments (message links and screenshots)
- completed-on-time quality score

### 21) Auto Media Kit and Audience Reports
Generate shareable sponsor reports:
- monthly audience growth and engagement snapshots
- top-channel performance and audience behavior
- campaign performance summaries
- export to PDF or shareable dashboard link

### 22) Supporter Ops Center (Patreon/Manual)
Centralize supporter operations without Stripe:
- Patreon tier-to-role sync
- failed sync queue and retry actions
- grace period handling for canceled supporters
- manual override, audit log, and reason tracking

### 23) Link Commerce Hub
Create and track campaign links:
- Patreon, Ko-fi, Buy Me a Coffee, Gumroad, and merch stores
- short links with UTM tags and per-channel routing
- conversion funnel by channel, role, and campaign
- A/B testing for CTA copy

### 24) Affiliate and Partner Program Manager
Run partner referrals with:
- partner-specific links and codes
- commission rules and estimated payout ledger
- monthly partner leaderboard
- exportable payout report for manual transfer

### 25) Revenue Forecast and LTV Dashboard
Estimate creator business health using:
- supporter growth rate
- sponsor renewal probability
- campaign conversion trends
- 30/90-day forecast and churn risk bands

### 26) Multi-Server Client Workspace
For agencies and managers running many guilds:
- cross-server KPI rollups
- shared sponsor pipeline with server filters
- team permissions and action audit trails
- template cloning for campaigns and workflows

### 27) Weekly Owner Briefing
Deliver an automated executive summary by DM or email:
- growth changes and important alerts
- sponsorship pipeline updates
- supporter churn and win-back opportunities
- recommended next actions for the week

## Pillar 5: Beautiful Admin Experience
### 28) Command Center Dashboard
Single view with:
- live incidents
- growth KPI cards
- upcoming automations
- urgent recommendations

### 29) Scenario Simulator
"What happens if..." simulation:
- anti-spam strictness changes
- role gating changes
- cooldown changes

Value:
- safer configuration changes

### 30) Automation Builder (No-Code Flows)
Drag-and-drop workflows:
- trigger (join, message, keyword, role change)
- condition
- action (role, DM, log, announce, webhook)

### 31) Mobile-First Admin Panel
Fast moderation and quick controls optimized for phone use.

### 32) White-Label Bot Personality Kit
Custom tone and branding presets for:
- responses
- welcome messages
- event style

Great for creators and branded communities.

## Launch Priority (Execution Roadmap)
## Phase 1: Must-Have Differentiators (Weeks 1-6)
- Community Copilot (basic version)
- AI Health Score
- Smart Onboarding Journeys
- Trust Score + Raid Early Warning
- Command Center Dashboard (v1)

Success KPI:
- +25% weekly active guild admins
- -30% moderation response time

## Phase 2: Growth Engine (Weeks 7-12)
- Dynamic XP 2.0
- Quests + Streak engine
- Invite conversion tracking
- Event growth loop

Success KPI:
- +20% member 30-day retention in active guilds
- +15% event participation

## Phase 3: Premium Expansion (Weeks 13-18)
- Automation Builder
- Explainable moderation + appeal SLA
- Supporter Ops Center (Patreon/manual)
- Link Commerce Hub + Revenue Forecast dashboard

Success KPI:
- +12% free-to-paid conversion
- +18% premium plan retention

## Phase 4: Power Features (Weeks 19-24)
- Scenario simulator
- Sponsorship CRM pipeline + deliverables tracker
- Auto media kit reports + affiliate manager
- Multi-server client workspace
- White-label personality kit
- Predictive churn alerts advanced model

Success KPI:
- ONNE positioned as premium pro-level bot stack

## Packaging by Plan (Suggested)
Free:
- basic moderation
- limited onboarding templates
- basic analytics
- limited AI copilot requests

Starter:
- AI Health Score
- basic quests and streaks
- onboarding journeys
- trust score insights
- link commerce tracking (limited campaigns)

Growth:
- advanced automation builder
- predictive churn alerts
- invite conversion analytics
- explainable moderation
- supporter ops center
- revenue attribution and basic forecast
- weekly owner briefing

Pro:
- sponsorship CRM pipeline
- sponsor deal room
- AI proposal and media kit generator
- campaign deliverables tracker
- auto media kit reports
- affiliate and partner manager
- multi-server client workspace
- weekly owner briefing with export
- advanced white-label personality
- priority model limits and support

## Non-Stripe Monetization Rules
- no direct in-app payment processing required
- use Patreon tier sync as primary subscription source
- keep manual role assignment + admin override as fallback
- support Ko-fi and storefront links via outbound tracking, not payment custody
- keep partner commissions in a manual payout ledger with export support
- track all monetization through role events, link analytics, and sponsor lifecycle events

## Technical Architecture Notes
Backend additions:
- `backend/src/services/CommunityCopilotService.js`
- `backend/src/services/TrustScoreService.js`
- `backend/src/services/ChurnPredictionService.js`
- `backend/src/services/QuestService.js`
- `backend/src/services/ReferralAnalyticsService.js`
- `backend/src/services/AutomationFlowService.js`
- `backend/src/services/SupporterSyncService.js`
- `backend/src/services/LinkAttributionService.js`
- `backend/src/services/SponsorshipPipelineService.js`
- `backend/src/services/CampaignDeliverableService.js`
- `backend/src/services/MediaKitService.js`
- `backend/src/services/AffiliateProgramService.js`
- `backend/src/services/RevenueForecastService.js`
- `backend/src/services/ClientWorkspaceService.js`

Model additions:
- `backend/src/models/MemberTrustProfile.js`
- `backend/src/models/QuestProgress.js`
- `backend/src/models/ReferralAttribution.js`
- `backend/src/models/CommunityHealthSnapshot.js`
- `backend/src/models/AutomationFlow.js`
- `backend/src/models/SupporterSubscriptionProfile.js`
- `backend/src/models/CampaignLinkClick.js`
- `backend/src/models/SponsorLead.js`
- `backend/src/models/SponsorCampaign.js`
- `backend/src/models/CampaignDeliverable.js`
- `backend/src/models/AffiliatePartner.js`
- `backend/src/models/AffiliatePayoutLedger.js`
- `backend/src/models/RevenueForecastSnapshot.js`
- `backend/src/models/ClientWorkspaceProfile.js`

Frontend additions:
- `frontend/src/pages/command-center.tsx`
- `frontend/src/pages/automations.tsx`
- `frontend/src/pages/growth-lab.tsx`
- `frontend/src/pages/business/index.tsx`
- `frontend/src/pages/business/sponsors.tsx`
- `frontend/src/pages/business/supporters.tsx`
- `frontend/src/pages/business/reports.tsx`
- `frontend/src/components/CommunityHealthScoreCard.tsx`
- `frontend/src/components/ScenarioSimulator.tsx`
- `frontend/src/components/QuestBuilder.tsx`
- `frontend/src/components/SponsorPipelineBoard.tsx`
- `frontend/src/components/CampaignDeliverableTable.tsx`
- `frontend/src/components/SupporterOpsQueue.tsx`
- `frontend/src/components/RevenueForecastCard.tsx`

## Data and AI Requirements
- event stream for moderation, messages, joins, leaves, reactions
- nightly feature aggregation for scores and predictions
- explainability metadata for every AI moderation action
- per-guild model thresholds and policy presets
- sponsor lifecycle events and stage transitions
- campaign deliverable completion and proof links
- supporter sync results and cancellation grace-period events
- affiliate link, partner, and payout ledger events
- forecasting feature snapshots for supporter and sponsor revenue trends

## UX Principles
- speed first: every key admin action in under 3 clicks
- clear reasons: always explain bot actions
- human override always available
- premium feels powerful, not locked behind confusing menus

## Marketing Hooks
- "Your Discord has a Health Score now"
- "Run your server like a product team"
- "From moderation bot to community growth operating system"
- "Close sponsors and track delivery without leaving ONNE"
- "Real business dashboard for creators, not just bot settings"

## 90-Day Rollout Checklist
1. Ship Community Copilot beta to selected guilds.
2. Launch AI Health Score and publish benchmark dashboard screenshots.
3. Release growth engine bundle (quests, streaks, invite analytics).
4. Ship Supporter Ops Center + Link Commerce Hub (Patreon/manual first).
5. Launch Sponsorship CRM + Campaign Deliverables for Pro tier pilot guilds.
6. Release media kit reports, affiliate ledger exports, and creator case studies.

## Risks and Mitigation
- Risk: feature overload for small servers.
  Mitigation: starter presets and one-click setup modes.
- Risk: AI false positives.
  Mitigation: confidence threshold tuning + appeal flow + transparency.
- Risk: operational complexity.
  Mitigation: phase releases, usage telemetry, strict feature flags.

## Final Product Promise
ONNE should not feel like "another Discord utility bot."
It should feel like an intelligent community operating system that helps owners grow, protect, and monetize their servers with less effort and better outcomes.
