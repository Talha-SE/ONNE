# Bridge Feature Implementation Tasks

- [x] Create 'backend/src/bot/commands/bridge.js' for Discord-side interaction
- [x] Update BridgeEvent model to support cross-server relay
- [x] Implement SchedulerService logic (Start/End events, Create Channels)
- [x] Implement RelayService logic (Message mirroring)
- [x] Update SchedulerService to auto-delete bridge channels
- [x] Refactor SchedulerService for Late Join (setupGuild method)
- [x] Refine BridgeService (Smart Matching with Timezone/Size scoring)
- [x] Integrate RelayService into messageCreate event
- [x] Verify Late Join flow in bot command
