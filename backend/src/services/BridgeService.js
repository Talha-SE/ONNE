import BridgeProfile from '../models/BridgeProfile.js';
import BridgeEvent from '../models/BridgeEvent.js';
import { getClient } from '../bot/index.js';
import {
  BRIDGE_DEFAULT_SAFETY_SETTINGS,
  BRIDGE_EVENT_LIMITS,
  normalizeBridgeAudienceSize,
  normalizeBridgeCategory,
} from '../config/bridge.js';

export class BridgeServiceError extends Error {
  constructor(message, status = 400, code = 'BRIDGE_ERROR') {
    super(message);
    this.name = 'BridgeServiceError';
    this.status = status;
    this.code = code;
  }
}

class BridgeService {
  async resolveGuild(guildId) {
    const client = getClient();
    if (!client) {
      throw new BridgeServiceError('Bridge service is not ready yet. Please try again.', 503, 'BRIDGE_NOT_READY');
    }

    const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
    if (!guild) {
      throw new BridgeServiceError('Bot is not in this server. Invite ONNE to both servers before bridging.', 400, 'BOT_NOT_IN_GUILD');
    }

    return guild;
  }

  normalizeSafetySettings(input = {}) {
    const minAccountAgeDays = Number(input.minAccountAgeDays);
    return {
      minAccountAgeDays: Number.isFinite(minAccountAgeDays)
        ? Math.min(Math.max(Math.floor(minAccountAgeDays), 0), 3650)
        : BRIDGE_DEFAULT_SAFETY_SETTINGS.minAccountAgeDays,
      requireVerifiedPhone: Boolean(input.requireVerifiedPhone),
    };
  }

  async optIn(guildId, data = {}) {
    const guild = await this.resolveGuild(guildId);
    const category = normalizeBridgeCategory(data.category);
    const audienceSize = normalizeBridgeAudienceSize(data.audienceSize);

    if (!category) {
      throw new BridgeServiceError('Invalid bridge category.', 400, 'INVALID_CATEGORY');
    }

    if (!audienceSize) {
      throw new BridgeServiceError('Invalid audience size.', 400, 'INVALID_AUDIENCE_SIZE');
    }

    const profile = await BridgeProfile.findOneAndUpdate(
      { guildId },
      {
        guildId,
        guildName: guild.name,
        category,
        audienceSize,
        timezone: data.timezone || 'UTC',
        tags: Array.isArray(data.tags) ? data.tags.slice(0, 10) : [],
        safetySettings: this.normalizeSafetySettings(data.safetySettings),
        isVerified: false,
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return profile;
  }

  async getProfile(guildId) {
    return BridgeProfile.findOne({ guildId });
  }

  async createEvent(guildId, eventData = {}) {
    const guild = await this.resolveGuild(guildId);
    const profile = await BridgeProfile.findOne({ guildId });

    if (!profile) {
      throw new BridgeServiceError('Server must opt in to Bridge before creating an event.', 400, 'PROFILE_REQUIRED');
    }

    const category = normalizeBridgeCategory(eventData.category || profile.category);
    if (!category) {
      throw new BridgeServiceError('Invalid event category.', 400, 'INVALID_CATEGORY');
    }

    const startTime = new Date(eventData.startTime);
    if (Number.isNaN(startTime.getTime())) {
      throw new BridgeServiceError('Invalid start time.', 400, 'INVALID_START_TIME');
    }

    const minStart = new Date(Date.now() + BRIDGE_EVENT_LIMITS.minStartBufferMinutes * 60000);
    if (startTime < minStart) {
      throw new BridgeServiceError(
        `Start time must be at least ${BRIDGE_EVENT_LIMITS.minStartBufferMinutes} minute in the future.`,
        400,
        'START_TIME_TOO_SOON'
      );
    }

    const durationMinutes = Number(eventData.durationMinutes);
    if (!Number.isFinite(durationMinutes)
      || durationMinutes < BRIDGE_EVENT_LIMITS.minDurationMinutes
      || durationMinutes > BRIDGE_EVENT_LIMITS.maxDurationMinutes) {
      throw new BridgeServiceError(
        `Duration must be between ${BRIDGE_EVENT_LIMITS.minDurationMinutes} and ${BRIDGE_EVENT_LIMITS.maxDurationMinutes} minutes.`,
        400,
        'INVALID_DURATION'
      );
    }

    const maxParticipants = Number(eventData.maxParticipants);
    if (!Number.isFinite(maxParticipants)
      || maxParticipants < BRIDGE_EVENT_LIMITS.minParticipants
      || maxParticipants > BRIDGE_EVENT_LIMITS.maxParticipants) {
      throw new BridgeServiceError(
        `Participants must be between ${BRIDGE_EVENT_LIMITS.minParticipants} and ${BRIDGE_EVENT_LIMITS.maxParticipants}.`,
        400,
        'INVALID_MAX_PARTICIPANTS'
      );
    }

    const title = String(eventData.title || '').trim();
    const description = String(eventData.description || '').trim();

    if (!title) {
      throw new BridgeServiceError('Event title is required.', 400, 'TITLE_REQUIRED');
    }
    if (!description) {
      throw new BridgeServiceError('Event description is required.', 400, 'DESCRIPTION_REQUIRED');
    }
    if (title.length > 100) {
      throw new BridgeServiceError('Event title must be 100 characters or less.', 400, 'TITLE_TOO_LONG');
    }
    if (description.length > 2000) {
      throw new BridgeServiceError('Event description must be 2000 characters or less.', 400, 'DESCRIPTION_TOO_LONG');
    }

    const event = new BridgeEvent({
      hostGuildId: guildId,
      hostGuildName: guild.name,
      title,
      description,
      category,
      startTime,
      durationMinutes,
      maxParticipants,
      currentParticipants: 1,
      status: 'scheduled',
      participatingGuilds: [{ guildId, guildName: guild.name }],
      settings: {
        createBridgeChannel: eventData.settings?.createBridgeChannel !== false,
        channelType: 'text',
        isPublic: eventData.settings?.isPublic !== false,
      },
    });

    await event.save();
    await BridgeProfile.findOneAndUpdate({ guildId }, { $inc: { 'stats.eventsHosted': 1 } });

    return event;
  }

  async findMatches(guildId, category) {
    const myProfile = await BridgeProfile.findOne({ guildId });
    if (!myProfile) {
      throw new BridgeServiceError('Opt in first to view smart matches.', 400, 'PROFILE_REQUIRED');
    }

    const searchCategory = normalizeBridgeCategory(category) || myProfile.category;
    const candidates = await BridgeProfile.find({
      category: searchCategory,
      guildId: { $ne: guildId },
    }).limit(50);

    return candidates
      .map((profile) => {
        let score = profile.trustScore || 50;
        if (profile.timezone === myProfile.timezone) score += 20;
        if (profile.audienceSize === myProfile.audienceSize) score += 20;
        if (profile.isVerified) score += 10;
        return { profile, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((item) => item.profile);
  }

  async getEvents(guildId, filters = {}) {
    const query = {
      status: { $in: ['scheduled', 'active'] },
      'settings.isPublic': true,
    };

    const normalizedCategory = normalizeBridgeCategory(filters.category);
    if (normalizedCategory) {
      query.category = normalizedCategory;
    }

    const events = await BridgeEvent.find(query).sort({ startTime: 1 });
    return events.map((event) => {
      const plain = event.toObject();
      const joined = plain.participatingGuilds?.some((g) => g.guildId === guildId) || false;
      const isHost = plain.hostGuildId === guildId;
      return {
        ...plain,
        joined,
        isHost,
        canJoin: !joined && !['completed', 'cancelled'].includes(plain.status),
      };
    });
  }

  async joinEvent(guildId, eventId) {
    const guild = await this.resolveGuild(guildId);
    const profile = await BridgeProfile.findOne({ guildId });
    if (!profile) {
      throw new BridgeServiceError('This server must opt in before joining events.', 400, 'PROFILE_REQUIRED');
    }

    const event = await BridgeEvent.findById(eventId).catch(() => null);
    if (!event) {
      throw new BridgeServiceError('Event not found.', 404, 'EVENT_NOT_FOUND');
    }

    if (['completed', 'cancelled'].includes(event.status)) {
      throw new BridgeServiceError('This event is no longer joinable.', 400, 'EVENT_NOT_JOINABLE');
    }

    if (event.participatingGuilds.some((g) => g.guildId === guildId)) {
      throw new BridgeServiceError('This server has already joined this event.', 400, 'ALREADY_JOINED');
    }

    if (event.participatingGuilds.length >= event.maxParticipants) {
      throw new BridgeServiceError('Event is full.', 400, 'EVENT_FULL');
    }

    event.participatingGuilds.push({ guildId, guildName: guild.name });
    event.currentParticipants = event.participatingGuilds.length;
    await event.save();

    await BridgeProfile.findOneAndUpdate(
      { guildId },
      { $inc: { 'stats.eventsJoined': 1 } }
    );

    return event;
  }

  async getGuildBridgeState(guildId) {
    const profile = await BridgeProfile.findOne({ guildId });
    if (!profile) {
      return { phase: 'not_opted_in', message: 'Server is not opted into Bridge yet.' };
    }

    const activeEvent = await BridgeEvent.findOne({
      status: 'active',
      'participatingGuilds.guildId': guildId,
    }).sort({ startedAt: -1, startTime: -1 });

    if (activeEvent) {
      return {
        phase: 'active',
        eventId: activeEvent._id,
        message: 'Bridge is live.',
      };
    }

    const scheduledEvent = await BridgeEvent.findOne({
      status: 'scheduled',
      'participatingGuilds.guildId': guildId,
    }).sort({ startTime: 1 });

    if (scheduledEvent) {
      return {
        phase: 'scheduled',
        eventId: scheduledEvent._id,
        startsAt: scheduledEvent.startTime,
        message: 'Bridge event is scheduled.',
      };
    }

    const recentCompleted = await BridgeEvent.findOne({
      status: 'completed',
      'participatingGuilds.guildId': guildId,
    }).sort({ completedAt: -1, updatedAt: -1 });

    if (recentCompleted) {
      return {
        phase: 'completed',
        eventId: recentCompleted._id,
        endedAt: recentCompleted.completedAt || recentCompleted.updatedAt,
        message: 'Most recent bridge event has ended.',
      };
    }

    return { phase: 'ready', message: 'Opted in and ready to create or join events.' };
  }
}

export default new BridgeService();
