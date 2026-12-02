import mongoose from 'mongoose';

const guildSettingsSchema = new mongoose.Schema({
  guildId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  // General Settings
  language: {
    type: String,
    enum: ['en', 'fr', 'es', 'de', 'tr', 'ar', 'pt', 'zh', 'ru', 'ko', 'ja'],
    default: 'en'
  },
  // Welcome settings
  welcomeEnabled: {
    type: Boolean,
    default: false,
  },
  aiWelcomeEnabled: {
    type: Boolean,
    default: false,
  },
  welcomeChannelId: String,
  welcomeMessage: {
    type: String,
    default: 'Welcome {user} to {server}! You are member #{memberCount}',
  },
  welcomeVariants: [{
    message: String,
    weight: { type: Number, default: 50 }, // For A/B testing
    sentCount: { type: Number, default: 0 },
    metrics: {
      d1: { type: Number, default: 0 },
      d7: { type: Number, default: 0 },
      d30: { type: Number, default: 0 },
      sampleSize: { type: Number, default: 0 }
    }
  }],
  // DM Welcome
  dmWelcomeEnabled: {
    type: Boolean,
    default: false,
  },
  dmWelcomeMessage: {
    type: String,
    default: 'Welcome to the server! Please read the rules.',
  },
  // Captcha Verification
  captchaEnabled: {
    type: Boolean,
    default: false,
  },
  captchaVerifiedRoleId: String, // Role to give after successful verification
  onboardingChecklist: [{
    task: String,
    link: String,
  }],
  
  // Goodbye settings
  goodbyeEnabled: {
    type: Boolean,
    default: false,
  },
  goodbyeChannelId: String,
  goodbyeMessage: {
    type: String,
    default: 'Goodbye {user}! We will miss you.',
  },

  // Auto-roles
  autoRoles: [{
    type: String,
  }],
  roleWorkflowsEnabled: {
    type: Boolean,
    default: false,
  },
  roleWorkflows: [{
    name: String,
    trigger: {
      type: { type: String, enum: ['join', 'message', 'reaction'] },
      value: String // channelId, emoji, amount, etc.
    },
    actions: [{
      type: { type: String, enum: ['add_role', 'remove_role', 'send_message'] },
      value: String // roleId, message content
    }],
    enabled: { type: Boolean, default: true }
  }],
  
  // Maintenance settings
  maintenance: {
    autoScan: { type: Boolean, default: false },
    scanInterval: { type: Number, default: 24 }, // hours
    autoArchive: { type: Boolean, default: false },
    autoDeleteRoles: { type: Boolean, default: false }
  },
  cleanup: {
    enabled: { type: Boolean, default: false },
    scope: { type: String, enum: ['all', 'selected'], default: 'selected' },
    channels: [{ type: String }],
    targets: {
      userMessages: { type: Boolean, default: true },
      botMessages: { type: Boolean, default: false }
    },
    contentTypes: {
      text: { type: Boolean, default: true },
      images: { type: Boolean, default: true },
      polls: { type: Boolean, default: true },
      other: { type: Boolean, default: true }
    },
    excludedRoleIds: [{ type: String }],
    age: {
      value: { type: Number, default: 15 },
      unit: { type: String, enum: ['minutes', 'hours', 'days'], default: 'minutes' }
    },
    lastRunAt: { type: Date, default: null },
    lastDeletedCount: { type: Number, default: 0 },
    lastError: { type: String, default: null }
  },

  // Leveling System
  leveling: {
    enabled: { type: Boolean, default: true },
    xpRate: { type: Number, default: 1.0 }, // Multiplier
    cooldown: { type: Number, default: 60 }, // Seconds between XP gains
    levelUpChannelId: { type: String, default: null }, // null=current, 'dm'=DM, or channelId
    levelUpMessage: { type: String, default: '🎉 {user}, you just advanced to Level {level}!' },
    noXpChannels: [String],
    noXpRoles: [String],
    rankCard: {
      template: { type: String, default: 'classic' },
      background: { type: String, default: '#23272a' },
      backgroundTexture: { type: String, default: null },
      overlayOpacity: { type: Number, default: 0.7 },
      textColor: { type: String, default: '#ffffff' },
      progressBarColor: { type: String, default: '#5865F2' }
    }
  },
  
  // Moderation settings
  moderation: {
    moderationScope: {
      type: String,
      enum: ['all', 'selected'],
      default: 'all'
    },
    monitoredChannels: [{
      type: String
    }],
    toxicity: {
      enabled: { type: Boolean, default: false },
      threshold: { type: Number, default: 0.8 }, // 0.0 to 1.0
      action: { type: String, enum: ['delete', 'warn', 'timeout', 'ban'], default: 'delete' },
      autoTimeoutDuration: { type: Number, default: 60 } // Minutes
    },
    imageAnalysis: {
      enabled: { type: Boolean, default: false },
      threshold: { type: Number, default: 0.8 }, // 0.0 to 1.0
      action: { type: String, enum: ['delete', 'warn', 'timeout', 'ban'], default: 'delete' },
      autoTimeoutDuration: { type: Number, default: 60 } // Minutes
    },
    antiRaid: {
      enabled: { type: Boolean, default: false },
      joinThreshold: { type: Number, default: 10 }, // Joins per minute
      riskThreshold: { type: Number, default: 60 }, // 0-100 risk score trigger
      action: { type: String, enum: ['lockdown', 'kick', 'ban', 'verify'], default: 'lockdown' },
      accountAgeDays: { type: Number, default: 7 }, // Min account age in days
      lockdownDuration: { type: Number, default: 30 }, // Minutes
      notifyStaff: { type: Boolean, default: true }
    },
    antiSpam: {
      enabled: { type: Boolean, default: false },
      maxMentions: { type: Number, default: 5 },
      maxLinks: { type: Number, default: 3 },
      action: { type: String, enum: ['delete', 'warn', 'timeout', 'ban'], default: 'warn' }
    },
    antiLink: {
      enabled: { type: Boolean, default: false },
      allowedDomains: [{ type: String }],
      action: { type: String, enum: ['delete', 'warn', 'timeout', 'ban'], default: 'delete' }
    },
    badWords: {
      enabled: { type: Boolean, default: false },
      words: [{ type: String }],
      action: { type: String, enum: ['delete', 'warn', 'timeout', 'ban'], default: 'delete' }
    },
    birthdays: {
      enabled: { type: Boolean, default: false },
      channelId: String,
      roleId: String,
      message: {
        type: String,
        default: 'Happy Birthday {user}! 🎂 Hope you have an amazing day!',
      },
      time: { type: String, default: '09:00' },
      timezone: { type: String, default: 'UTC' },
      includeGif: { type: Boolean, default: true },
      mentionRole: { type: Boolean, default: false }
    },
    translation: {
      enabled: { type: Boolean, default: false },
      targetLanguages: { type: [String], default: ['English'] },
      model: { type: String, enum: ['small', 'medium', 'large'], default: 'small' },
      channels: [{ type: String }], // empty means all if scope is all, but better to follow moderation pattern
      scope: { type: String, enum: ['all', 'selected'], default: 'selected' }
    }
  },
  modLogChannelId: String,
  voting: {
    enabled: {
      type: Boolean,
      default: false,
    },
    channelId: {
      type: String,
      default: null,
    },
    reminderIntervalHours: {
      type: Number,
      enum: [12, 24, 48],
      default: 24,
    },
    nextReminderAt: {
      type: Date,
      default: null,
    },
    lastReminderAt: {
      type: Date,
      default: null,
    },
    lastCardMessageId: {
      type: String,
      default: null,
    },
    pointBalance: {
      type: Number,
      default: 0,
      min: 0,
    },
    lifetimePoints: {
      type: Number,
      default: 0,
      min: 0,
    },
    pointsRedeemed: {
      type: Number,
      default: 0,
      min: 0,
    },
    lifetimeVotes: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastVoteAt: {
      type: Date,
      default: null,
    },
    redemptions: [{
      optionId: { type: String, required: true },
      pointsSpent: { type: Number, required: true },
      durationDays: { type: Number, required: true },
      redeemedBy: { type: String, default: null },
      redeemedAt: { type: Date, default: Date.now },
      grantedUntil: { type: Date, default: null },
    }],
  },
  growthEngine: {
    weeklyHealthReportEnabled: {
      type: Boolean,
      default: false,
    },
    weeklyReportDmUserId: {
      type: String,
      default: null,
    },
    weeklyReportDayOfWeek: {
      type: Number,
      min: 0,
      max: 6,
      default: 1,
    },
    weeklyReportHourUtc: {
      type: Number,
      min: 0,
      max: 23,
      default: 15,
    },
    lastWeeklyReportSentAt: {
      type: Date,
      default: null,
    },
  },
  businessEngine: {
    weeklyReportEnabled: {
      type: Boolean,
      default: true,
    },
    weeklyReportDmUserId: {
      type: String,
      default: null,
    },
    weeklyReportDayOfWeek: {
      type: Number,
      min: 0,
      max: 6,
      default: 1,
    },
    weeklyReportHourUtc: {
      type: Number,
      min: 0,
      max: 23,
      default: 15,
    },
    lastWeeklyReportSentAt: {
      type: Date,
      default: null,
    },
  },
  // Premium features
  premium: {
    type: Boolean,
    default: false,
  },
  branding: {
    enabled: { type: Boolean, default: false },
    botDisplayName: { type: String, default: '' },
    botAvatarUrl: { type: String, default: '' },
    accentColor: { type: String, default: '#5865F2' },
    headerTagline: { type: String, default: '' },
    footerText: { type: String, default: '' },
    buttonStyle: { type: String, enum: ['glass', 'solid', 'neon'], default: 'glass' },
    panelStyle: { type: String, enum: ['aurora', 'midnight', 'minimal'], default: 'aurora' },
  },
  billing: {
    plan: {
      type: String,
      enum: ['free', 'starter', 'growth', 'pro'],
      default: 'free',
      index: true
    },
    provider: {
      type: String,
      enum: ['none', 'patreon', 'manual'],
      default: 'none'
    },
    status: {
      type: String,
      enum: ['inactive', 'active', 'past_due', 'canceled', 'trial'],
      default: 'inactive'
    },
    patreonMemberId: { type: String, default: null },
    lastSyncAt: { type: Date, default: null },
    overrideBy: { type: String, default: null },
    overrideReason: { type: String, default: null },
    overrideAt: { type: Date, default: null },
    trials: {
      type: Map,
      of: new mongoose.Schema(
        {
          usedAt: { type: Date, default: null },
          expiresAt: { type: Date, default: null },
          usedByUserId: { type: String, default: null },
        },
        { _id: false }
      ),
      default: {}
    },
    voteBoost: {
      startedAt: { type: Date, default: null },
      expiresAt: { type: Date, default: null },
      lastRedeemedAt: { type: Date, default: null },
      totalDaysGranted: { type: Number, default: 0 },
    }
  },
  usage: {
    translation: {
      monthKey: { type: String, default: null },
      monthlyCount: { type: Number, default: 0 },
      limitNoticeAt: { type: Date, default: null }
    },
    backups: {
      monthKey: { type: String, default: null },
      monthlyCount: { type: Number, default: 0 }
    },
    aiMessages: {
      monthKey: { type: String, default: null },
      monthlyCount: { type: Number, default: 0 },
      limitNoticeAt: { type: Date, default: null }
    }
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

guildSettingsSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

guildSettingsSchema.index({ 'growthEngine.weeklyHealthReportEnabled': 1, 'growthEngine.weeklyReportDayOfWeek': 1, 'growthEngine.weeklyReportHourUtc': 1 });

export const GuildSettings = mongoose.model('GuildSettings', guildSettingsSchema);
