# 🤖 Mistral AI Integration - Smart Auto-Moderation

Onne now includes **human-friendly, AI-powered moderation** using Mistral AI's `mistral-small-latest` model.

## ✨ What's New

### 1. **AI-Powered Content Analysis**
- Context-aware message analysis
- Understands nuance and intent, not just keywords
- Provides clear, human-readable explanations
- Detects: toxicity, spam, harassment, hate speech, etc.

### 2. **Rewrite Suggestions (Instead of Instant Punishment)**
- When a message is flagged, users get **3 AI-generated rewrite suggestions**
- Helps users learn better communication
- More constructive than just deleting messages

### 3. **Per-Channel Moderation Styles**
Choose how strict you want moderation to be per channel:

| Style | Description | Use Case |
|-------|-------------|----------|
| **Lenient** | Relaxed, focuses on severe issues | Casual/social channels |
| **Balanced** | Standard moderation (default) | General channels |
| **Strict** | Lower tolerance, stricter enforcement | Professional/support channels |

### 4. **Channel Type Context**
Moderation understands the context of different channel types:
- General
- Casual
- Professional
- Gaming
- Support

### 5. **Appeals System**
- Users can appeal moderation actions with `/appeal`
- Moderators review appeals with `/reviewappeal`
- Full audit trail of appeals and decisions
- Users get notified of appeal outcomes via DM

### 6. **Comprehensive Logging**
- All moderation actions logged to MongoDB
- 90-day retention with auto-expiry
- Track AI effectiveness and moderation trends
- Dashboard analytics (API endpoints ready)

## 📋 Commands

### For All Users
```
/appeal <reason>
```
Contest a moderation action you believe was incorrect.

### For Moderators
```
/moderation setchannel <channel> <style> <type>
```
Configure moderation for a specific channel.
- **style**: lenient, balanced, or strict
- **type**: general, casual, professional, gaming, or support

```
/moderation viewchannel <channel>
```
View current moderation settings for a channel.

```
/moderation toggle <channel> <enabled>
```
Enable or disable moderation for a channel.

```
/moderation list
```
List all channels with moderation configured.

```
/reviewappeal <appealid> <decision> <notes>
```
Review a user's appeal.
- **decision**: approved, rejected, or under_review
- **notes**: Explanation of your decision (sent to user)

## 🎯 User Experience Flow

1. **User posts potentially problematic message**
2. **AI analyzes** the message with full context
3. **If flagged:**
   - Message is deleted
   - User receives a **rich embed** with:
     - Severity level (🟢 Low, 🟡 Medium, 🟠 High, 🔴 Critical)
     - Detection score (0.0 - 1.0)
     - Categories flagged
     - Clear explanation of why it was flagged
     - **3 AI-generated rewrite suggestions**
     - Instructions on how to appeal
   - Moderators notified in mod-log channel with full context
4. **User can appeal** with `/appeal "reason"`
5. **Moderators review** with `/reviewappeal`
6. **User notified** of appeal decision via DM

## ⚙️ Setup Required

### 1. Get Mistral AI API Key
1. Go to https://console.mistral.ai
2. Sign up or log in
3. Navigate to API Keys section
4. Create a new API key
5. Copy the key

### 2. Update Environment Variables
Add to `backend/.env`:
```env
MISTRAL_API_KEY=your_mistral_api_key_here
MISTRAL_MODEL=mistral-small-latest
```

### 3. Install Package (Already Done ✅)
```bash
npm install @mistralai/mistralai
```

## 🔧 Configuration

### Default Settings
- **Moderation Style**: Balanced
- **Channel Type**: General
- **Auto-Actions**: Delete message, send rewrite suggestions, notify moderators
- **Threshold**: Medium (0.5)

### Customize Per Channel
Use `/moderation setchannel` to customize:
```
/moderation setchannel #general style:lenient type:casual
/moderation setchannel #support style:strict type:support
```

## 📊 API Endpoints (For Dashboard)

All endpoints are under `/api/moderation/:guildId/`:

- `GET /stats` - Moderation statistics and AI effectiveness
- `GET /logs` - Paginated moderation logs
- `GET /appeals` - List of appeals
- `GET /channels` - Channel moderation settings
- `POST /channels/:channelId` - Update channel settings

## 🛡️ Fallback System

If Mistral AI is unavailable:
- Bot falls back to **basic keyword detection** (bad-words, sentiment analysis)
- Logs indicate `aiPowered: false`
- Users still get explanations and can appeal
- **No downtime** - moderation continues working

## 🎨 Embed Colors

Severity levels use color-coding:
- 🟢 **Low** (0.3-0.5): #43B581 (Green)
- 🟡 **Medium** (0.5-0.7): #FAA61A (Yellow)
- 🟠 **High** (0.7-0.85): #F26522 (Orange)
- 🔴 **Critical** (0.85+): #F04747 (Red)

## 📈 Analytics Ready

The API provides rich analytics:
- Actions by type (deleted, warned, flagged)
- Actions by category (toxicity, spam, etc.)
- Top flagged users
- Appeal statistics (approval rate, pending count)
- AI effectiveness metrics

## 🚀 Next Steps

1. ✅ Get Mistral AI API key from https://console.mistral.ai
2. ✅ Add `MISTRAL_API_KEY` to `backend/.env`
3. ✅ Start the bot: `.\start-backend.ps1`
4. ✅ Deploy commands: `.\deploy-commands.ps1`
5. ✅ Configure channels: `/moderation setchannel`
6. ✅ Test it out!

## 💡 Tips

- Start with **balanced** style and adjust based on your community
- Use **lenient** for casual/gaming channels where friendly banter is common
- Use **strict** for professional/support channels
- Review appeals regularly to improve moderation accuracy
- Check dashboard analytics to track moderation effectiveness

## 🎉 Benefits Over Traditional Moderation

Traditional keyword filters:
- ❌ Miss context and nuance
- ❌ High false positives
- ❌ Punitive, not educational
- ❌ One-size-fits-all

Onne with Mistral AI:
- ✅ Understands context and intent
- ✅ Provides clear explanations
- ✅ Offers rewrite suggestions
- ✅ Per-channel customization
- ✅ User appeals system
- ✅ Human-friendly approach

---

**Need help?** Check the other documentation files or test the commands in Discord!

