# ONNE Bot - Feature Description

ONNE is a comprehensive, modern Discord bot designed to elevate server management, community engagement, and safety through advanced AI integration. Powered by Mistral AI, it offers human-like moderation, personalized interactions, and powerful utilities.

## 🤖 AI-Powered Features (Mistral AI)

### 1. Context-Aware Moderation
Unlike traditional bots that rely on keyword blacklists, ONNE understands nuance and intent.
- **Smart Detection**: Identifies toxicity, spam, harassment, and hate speech with high accuracy.
- **Rewrite Suggestions**: Instead of just punishing users, ONNE provides 3 constructive rewrite suggestions to help them communicate better.
- **Per-Channel Styles**: Configure moderation strictness per channel:
    - **Lenient**: For casual chat.
    - **Balanced**: Standard enforcement.
    - **Strict**: For professional or support channels.
- **Channel Context**: Understands if a channel is for "Gaming", "Support", or "General" chat to adjust its judgment.
- **Appeals System**: Built-in `/appeal` command for users to contest decisions, with a review workflow for moderators.

### 2. Intelligent Welcome Messages
- **Dynamic Content**: Generates unique, warm, and engaging welcome messages for every new member.
- **Multilingual Support**: Can welcome users in their native language (English, French, Spanish, Japanese, etc.).
- **Customizable**: Set specific channels and context for the AI to use.

### 3. Real-Time Translation
- **Batch Translation**: Instantly translate content into multiple languages simultaneously using `/translate`.
- **Context Preservation**: Maintains the original meaning and tone of the message.

---

## 🌐 Community & Engagement

### 1. Cross-Server Bridge
Connect your server with others to grow your community.
- **Network Opt-In**: Join a network of servers based on categories like Gaming, Technology, Art, or Education.
- **Shared Events**: Create and join cross-server events to host tournaments, AMAs, or collaborations.
- **Profile Management**: Customize how your server appears to the bridge network.

### 2. Leveling & Ranking
- **XP System**: Users earn XP for chatting and being active.
- **Rank Cards**: Beautiful, customizable image cards showing level, rank, and progress.
- **Leaderboard**: Web-based leaderboard to showcase top members.

### 3. Social Features
- **Birthdays**: Track member birthdays and automatically post celebrations.
- **Polls**: Create interactive polls to gather community feedback.

---

## 🛠️ Server Management & Utilities

### 1. Complete Server Backups
- **Full Snapshots**: Backup channels, categories, roles, permissions, and server settings.
- **Easy Restore**: Restore your server state from a previous backup with a single command.
- **Scheduled Backups**: Automate backups to ensure data safety.

### 2. Role Management
- **Auto-Roles**: Automatically assign specific roles to new members upon joining.
- **Self-Service**: Commands for users to view and manage their allowed roles.
- **Role Rules**: Set up complex requirements for role assignment.

### 3. Support & Tickets
- **Ticket Panels**: Create professional support ticket panels for users to reach staff.
- **Transcripts**: Log ticket conversations for future reference.

### 4. Announcements
- **Scheduled Posts**: Plan and schedule announcements for the future.
- **Embed Builder**: Create beautiful announcement embeds.

### 5. Analytics & Stats
- **Server Insights**: View active user counts, message trends, and "dead" channel detection.
- **Dashboard**: A full web dashboard to visualize server performance and manage settings.

---

## 📋 Key Commands

### General
- `/help`: View all available commands.
- `/leaderboard rank`: Check your level and rank card.
- `/appeal`: Submit a moderation appeal.

### Moderation
- `/moderation setchannel`: Configure AI moderation for a channel.
- `/moderation toggle`: Enable/disable moderation.
- `/reviewappeal`: Review user appeals (Mods only).
- `/setup toxicity`: Quick setup for toxicity detection.

### Management
- `/setup welcome`: Configure AI welcome messages.
- `/setup autorole`: Set up automatic role assignment.
- `/bridge opt-in`: Join the cross-server bridge network.
- `/bridge events`: View or create cross-server events.
- `/role add/remove`: Manage user roles.
