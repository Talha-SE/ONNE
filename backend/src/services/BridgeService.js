import BridgeProfile from '../models/BridgeProfile.js';
import BridgeEvent from '../models/BridgeEvent.js';

class BridgeService {
  /**
   * Register or update a guild's bridge profile
   */
  async optIn(guildId, guildName, data) {
    try {
      const profile = await BridgeProfile.findOneAndUpdate(
        { guildId },
        {
          guildId,
          guildName,
          category: data.category,
          audienceSize: data.audienceSize,
          tags: data.tags || [],
          safetySettings: data.safetySettings || {},
          isVerified: false // Requires manual or automated verification logic later
        },
        { new: true, upsert: true }
      );
      return profile;
    } catch (error) {
      console.error('Bridge Opt-In Error:', error);
      throw error;
    }
  }

  /**
   * Get a guild's profile
   */
  async getProfile(guildId) {
    return await BridgeProfile.findOne({ guildId });
  }

  /**
   * Create a new cross-server event
   */
  async createEvent(guildId, guildName, eventData) {
    try {
      const event = new BridgeEvent({
        hostGuildId: guildId,
        hostGuildName: guildName,
        ...eventData,
        status: 'scheduled',
        participatingGuilds: [{ guildId, guildName }] // Host always participates
      });
      
      await event.save();
      
      // Update host stats
      await BridgeProfile.findOneAndUpdate(
        { guildId },
        { $inc: { 'stats.eventsHosted': 1 } }
      );

      return event;
    } catch (error) {
      console.error('Create Event Error:', error);
      throw error;
    }
  }

  /**
   * Find matches for a server/event
   * Improved algorithm: Category > Timezone > Size > Trust Score
   */
  async findMatches(guildId, category) {
    try {
      // Get requester profile
      const myProfile = await BridgeProfile.findOne({ guildId });
      if (!myProfile) return [];

      const searchCategory = category || myProfile.category;

      // Find potential matches
      const candidates = await BridgeProfile.find({
        category: searchCategory,
        guildId: { $ne: guildId }
      }).limit(50); // Fetch more candidates to sort in memory

      // Scoring
      const scoredCandidates = candidates.map(profile => {
        let score = profile.trustScore || 50;

        // Timezone match (+20)
        if (profile.timezone === myProfile.timezone) score += 20;

        // Size match (+20)
        if (profile.audienceSize === myProfile.audienceSize) score += 20;

        // Verification bonus (+10)
        if (profile.isVerified) score += 10;

        return { profile, score };
      });

      // Sort by score desc
      scoredCandidates.sort((a, b) => b.score - a.score);

      // Return top 5 profiles
      return scoredCandidates.slice(0, 5).map(item => item.profile);
    } catch (error) {
      console.error('Find Matches Error:', error);
      throw error;
    }
  }

  /**
   * Get discoverable events
   */
  async getEvents(guildId, filters = {}) {
    const query = {
      status: { $in: ['scheduled', 'active'] },
      'settings.isPublic': true
    };

    if (filters.category && filters.category !== 'All') {
      query.category = filters.category;
    }

    // Exclude own events if needed, or show all
    // query.hostGuildId = { $ne: guildId }; 

    return await BridgeEvent.find(query).sort({ startTime: 1 });
  }

  /**
   * Join an event
   */
  async joinEvent(guildId, guildName, eventId) {
    const event = await BridgeEvent.findById(eventId);
    if (!event) throw new Error('Event not found');
    
    if (event.participatingGuilds.some(g => g.guildId === guildId)) {
      throw new Error('Already joined');
    }

    if (event.currentParticipants >= event.maxParticipants) {
      throw new Error('Event is full');
    }

    event.participatingGuilds.push({ guildId, guildName });
    event.currentParticipants += 1; // Basic count, normally would be member count but for now 1 guild = ?
    
    await event.save();

    await BridgeProfile.findOneAndUpdate(
      { guildId },
      { $inc: { 'stats.eventsJoined': 1 } }
    );

    return event;
  }
}

export default new BridgeService();
