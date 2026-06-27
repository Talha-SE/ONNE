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

function clamp(value, min = 0, max = 100) {
  return Math.min(Math.max(Number(value) || 0, min), max);
}

function average(values = [], fallback = 0) {
  if (!Array.isArray(values) || values.length === 0) return fallback;
  const sum = values.reduce((acc, value) => acc + (Number(value) || 0), 0);
  return sum / values.length;
}

class BridgeService {
  calculateRelayReliability(event) {
    const success = Number(event?.stats?.relaySuccessCount || 0);
    const failure = Number(event?.stats?.relayFailureCount || 0);
    const attempts = success + failure;
    if (attempts <= 0) return 85;
    return clamp((success / attempts) * 100);
  }

  calculateEventQuality(event) {
    const reliability = this.calculateRelayReliability(event);
    const participation = clamp(
      safePercent(
        Number(event?.participatingGuilds?.length || 0),
        Number(event?.maxParticipants || 1)
      ),
      0,
      100
    );
    const completionBonus = event?.status === 'completed' ? 8 : -12;
    return clamp((reliability * 0.7) + (participation * 0.3) + completionBonus);
  }

  getProfileSafetyScore(profile) {
    const trust = clamp(profile?.trustScore ?? profile?.reputation?.overallScore ?? 50);
    const reliability = clamp(profile?.reputation?.reliabilityScore ?? trust);
    const partnerQuality = clamp(profile?.reputation?.partnerQualityScore ?? trust);
    const reportsPenalty = clamp(Number(profile?.reputation?.reportsReceived || 0) * 4, 0, 35);
    const verifiedBonus = profile?.isVerified ? 5 : 0;
    return clamp(((trust * 0.5) + (reliability * 0.25) + (partnerQuality * 0.25) + verifiedBonus) - reportsPenalty);
  }

  buildMatchAssessment(myProfile, candidate) {
    const reasons = [];
    const risks = [];

    const candidateSafety = this.getProfileSafetyScore(candidate);
    const candidateReliability = clamp(candidate?.reputation?.reliabilityScore ?? candidate?.trustScore ?? 50);
    const candidatePartnerQuality = clamp(candidate?.reputation?.partnerQualityScore ?? candidate?.trustScore ?? 50);

    let score = 0;

    // Core reputation quality.
    score += candidateSafety * 0.45;
    score += candidateReliability * 0.2;
    score += candidatePartnerQuality * 0.2;

    // Community fit.
    if (candidate.timezone === myProfile.timezone) {
      score += 8;
      reasons.push('Same timezone');
    }
    if (candidate.audienceSize === myProfile.audienceSize) {
      score += 8;
      reasons.push('Similar audience size');
    }
    if (candidate.isVerified) {
      score += 4;
      reasons.push('Verified bridge profile');
    }

    const mySafety = myProfile?.safetySettings || {};
    const candidateSafetySettings = candidate?.safetySettings || {};

    const accountAgeDelta = Math.abs(
      Number(mySafety.minAccountAgeDays || 0) - Number(candidateSafetySettings.minAccountAgeDays || 0)
    );
    if (accountAgeDelta <= 3) {
      score += 4;
      reasons.push('Similar safety thresholds');
    } else if (accountAgeDelta >= 14) {
      score -= 6;
      risks.push('Safety threshold mismatch');
    }

    const verifiedPhoneMismatch = Boolean(mySafety.requireVerifiedPhone) !== Boolean(candidateSafetySettings.requireVerifiedPhone);
    if (verifiedPhoneMismatch) {
      score -= 6;
      risks.push('Phone verification policy mismatch');
    }

    if (candidateSafety < 40) {
      score -= 15;
      risks.push('Low trust profile');
    }
    if (candidateReliability < 45) {
      score -= 12;
      risks.push('Low relay reliability');
    }

    const finalScore = clamp(Math.round(score));
    const riskLevel = finalScore < 35 ? 'high' : finalScore < 60 ? 'medium' : 'low';

    return {
      matchScore: finalScore,
      riskLevel,
      reasons: reasons.slice(0, 3),
      riskFlags: risks.slice(0, 3),
      partnerQualityScore: Math.round(candidatePartnerQuality),
      reliabilityScore: Math.round(candidateReliability),
      safetyScore: Math.round(candidateSafety),
    };
  }

  async finalizeEventReputation(event) {
    if (!event?.participatingGuilds?.length) return;

    const now = new Date();
    const reliability = this.calculateRelayReliability(event);
    const eventQuality = this.calculateEventQuality(event);
    const participantGuildIds = event.participatingGuilds.map((p) => String(p.guildId));

    for (const participant of event.participatingGuilds) {
      const guildId = String(participant.guildId);
      const profile = await BridgeProfile.findOne({ guildId });
      if (!profile) continue;

      if (!profile.reputation) {
        profile.reputation = {};
      }
      if (!Array.isArray(profile.partnerStats)) {
        profile.partnerStats = [];
      }

      const reputation = profile.reputation;
      const previousReliability = clamp(reputation.reliabilityScore ?? profile.trustScore ?? 100);
      const previousPartnerQuality = clamp(reputation.partnerQualityScore ?? profile.trustScore ?? 100);
      const previousOverall = clamp(reputation.overallScore ?? profile.trustScore ?? 100);

      // Reputation updates.
      reputation.reliabilityScore = clamp(Math.round((previousReliability * 0.7) + (reliability * 0.3)));
      reputation.partnerQualityScore = clamp(Math.round((previousPartnerQuality * 0.7) + (eventQuality * 0.3)));
      reputation.completedEvents = Number(reputation.completedEvents || 0) + (event.status === 'completed' ? 1 : 0);
      reputation.cancelledEvents = Number(reputation.cancelledEvents || 0) + (event.status === 'cancelled' ? 1 : 0);
      reputation.safetyScore = this.getProfileSafetyScore(profile);
      reputation.overallScore = clamp(Math.round(average([
        profile.trustScore,
        reputation.reliabilityScore,
        reputation.partnerQualityScore,
        reputation.safetyScore,
        previousOverall,
      ], profile.trustScore || 100)));
      reputation.lastCalculatedAt = now;

      // Keep top-level trustScore in sync for backward compatibility.
      profile.trustScore = clamp(Math.round(average([profile.trustScore, reputation.overallScore], 100)));

      // Per-partner quality updates.
      const otherParticipants = participantGuildIds
        .filter((id) => id !== guildId)
        .map((id) => event.participatingGuilds.find((p) => String(p.guildId) === id))
        .filter(Boolean);

      for (const partner of otherParticipants) {
        const partnerGuildId = String(partner.guildId);
        const existing = profile.partnerStats.find((entry) => String(entry.guildId) === partnerGuildId);
        if (!existing) {
          profile.partnerStats.push({
            guildId: partnerGuildId,
            guildName: partner.guildName || '',
            eventsTogether: 1,
            successfulEvents: event.status === 'completed' ? 1 : 0,
            avgQualityScore: eventQuality,
            lastEventAt: now,
          });
        } else {
          const previousEvents = Number(existing.eventsTogether || 0);
          const nextEvents = previousEvents + 1;
          const currentAvg = Number(existing.avgQualityScore || 50);
          existing.eventsTogether = nextEvents;
          if (event.status === 'completed') {
            existing.successfulEvents = Number(existing.successfulEvents || 0) + 1;
          }
          existing.avgQualityScore = ((currentAvg * previousEvents) + eventQuality) / Math.max(nextEvents, 1);
          existing.lastEventAt = now;
          existing.guildName = partner.guildName || existing.guildName;
        }
      }

      profile.partnerStats = profile.partnerStats
        .sort((a, b) => new Date(b.lastEventAt).getTime() - new Date(a.lastEventAt).getTime())
        .slice(0, 50);

      await profile.save();
    }
  }

  async getReputationReport(guildId) {
    const profile = await BridgeProfile.findOne({ guildId });
    if (!profile) {
      throw new BridgeServiceError('Opt in first to view bridge reputation.', 400, 'PROFILE_REQUIRED');
    }

    const reputation = profile.reputation || {};
    const safetyScore = this.getProfileSafetyScore(profile);
    const topPartners = (profile.partnerStats || [])
      .sort((a, b) => Number(b.avgQualityScore || 0) - Number(a.avgQualityScore || 0))
      .slice(0, 8)
      .map((item) => ({
        guildId: item.guildId,
        guildName: item.guildName,
        eventsTogether: Number(item.eventsTogether || 0),
        successfulEvents: Number(item.successfulEvents || 0),
        avgQualityScore: Math.round(Number(item.avgQualityScore || 0)),
        successRatePct: Number(item.eventsTogether || 0) > 0
          ? Math.round((Number(item.successfulEvents || 0) / Number(item.eventsTogether || 1)) * 100)
          : 0,
        lastEventAt: item.lastEventAt || null,
      }));

    const overall = clamp(reputation.overallScore ?? profile.trustScore ?? 100);
    return {
      guildId: profile.guildId,
      guildName: profile.guildName,
      trustScore: Math.round(clamp(profile.trustScore ?? overall)),
      overallScore: Math.round(overall),
      reliabilityScore: Math.round(clamp(reputation.reliabilityScore ?? overall)),
      partnerQualityScore: Math.round(clamp(reputation.partnerQualityScore ?? overall)),
      safetyScore: Math.round(clamp(reputation.safetyScore ?? safetyScore)),
      completedEvents: Number(reputation.completedEvents || 0),
      cancelledEvents: Number(reputation.cancelledEvents || 0),
      reportsReceived: Number(reputation.reportsReceived || 0),
      lastCalculatedAt: reputation.lastCalculatedAt || null,
      topPartners,
    };
  }

  async resolveGuild(guildId) {
    const client = getClient();
    if (!client) {
      throw new BridgeServiceError('Bridge service is not ready yet. Please try again.', 503, 'BRIDGE_NOT_READY');
    }

    const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId).catch(() => null);
    if (!guild) {
      throw new BridgeServiceError('Bot is not in this server. Invite Saya to both servers before bridging.', 400, 'BOT_NOT_IN_GUILD');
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
        reputation: {
          overallScore: 100,
          reliabilityScore: 100,
          partnerQualityScore: 100,
          safetyScore: 100,
          completedEvents: 0,
          cancelledEvents: 0,
          reportsReceived: 0,
          lastCalculatedAt: null,
        },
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
        const assessment = this.buildMatchAssessment(myProfile, profile);
        return {
          guildId: profile.guildId,
          guildName: profile.guildName,
          category: profile.category,
          audienceSize: profile.audienceSize,
          timezone: profile.timezone,
          trustScore: Math.round(clamp(profile.trustScore ?? assessment.safetyScore)),
          isVerified: Boolean(profile.isVerified),
          ...assessment,
        };
      })
      .filter((item) => item.matchScore >= 20)
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 10);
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

    const hostProfile = await BridgeProfile.findOne({ guildId: event.hostGuildId });
    const joinerSafety = this.getProfileSafetyScore(profile);
    const hostSafety = this.getProfileSafetyScore(hostProfile);
    if (joinerSafety < 30 || hostSafety < 30) {
      throw new BridgeServiceError(
        'Bridge reputation is too low for safe matchmaking. Improve trust before joining.',
        403,
        'TRUST_SCORE_TOO_LOW'
      );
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

function safePercent(numerator, denominator) {
  if (!denominator || denominator <= 0) return 0;
  return (numerator / denominator) * 100;
}

export default new BridgeService();
