import crypto from 'crypto';
import { BusinessLink } from '../models/BusinessLink.js';
import { BusinessLinkEvent } from '../models/BusinessLinkEvent.js';
import { SponsorCampaign } from '../models/SponsorCampaign.js';
import { createHttpError } from './CreatorBusinessAccessService.js';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

function cleanText(value, maxLength = 200) {
  return String(value || '').trim().slice(0, maxLength);
}

function normalizeUrl(value) {
  const text = String(value || '').trim();
  if (!text) return null;

  try {
    const url = new URL(text);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

function randomCode(length = 7) {
  let out = '';
  const bytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i += 1) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

function sha(value) {
  if (!value) return null;
  return crypto.createHash('sha1').update(String(value)).digest('hex');
}

class LinkAttributionService {
  async generateUniqueCode() {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const code = randomCode(7);
      const exists = await BusinessLink.exists({ code });
      if (!exists) return code;
    }

    throw createHttpError(500, 'Unable to allocate short link code', 'LINK_CODE_GENERATION_FAILED');
  }

  async listLinks(guildId, options = {}) {
    const activeOnly = String(options.activeOnly || '').toLowerCase() === 'true';
    const limit = Math.min(Math.max(Number(options.limit) || 100, 1), 300);

    const query = { guildId };
    if (activeOnly) query.isActive = true;

    return BusinessLink.find(query).sort({ createdAt: -1 }).limit(limit).lean();
  }

  async createLink(guildId, payload = {}, userId = null) {
    const destinationUrl = normalizeUrl(payload.destinationUrl);
    if (!destinationUrl) {
      throw createHttpError(400, 'destinationUrl must be a valid http/https URL', 'INVALID_DESTINATION_URL');
    }

    const campaignId = payload.campaignId || null;
    if (campaignId) {
      const exists = await SponsorCampaign.exists({ _id: campaignId, guildId });
      if (!exists) throw createHttpError(404, 'Campaign not found', 'CAMPAIGN_NOT_FOUND');
    }

    const code = cleanText(payload.code, 24) || await this.generateUniqueCode();
    const safeCode = code.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
    if (safeCode.length < 5) {
      throw createHttpError(400, 'code must be at least 5 URL-safe characters', 'INVALID_LINK_CODE');
    }

    const duplicate = await BusinessLink.exists({ code: safeCode });
    if (duplicate) {
      throw createHttpError(409, 'Link code already exists', 'LINK_CODE_EXISTS');
    }

    const row = await BusinessLink.create({
      guildId,
      code: safeCode,
      destinationUrl,
      campaignId,
      channelId: cleanText(payload.channelId, 30) || null,
      ctaLabel: cleanText(payload.ctaLabel, 120),
      isActive: payload.isActive === undefined ? true : Boolean(payload.isActive),
      createdByUserId: userId || null,
    });

    return row;
  }

  async updateLink(guildId, linkId, payload = {}) {
    const link = await BusinessLink.findOne({ _id: linkId, guildId });
    if (!link) throw createHttpError(404, 'Link not found', 'LINK_NOT_FOUND');

    if (payload.destinationUrl !== undefined) {
      const destinationUrl = normalizeUrl(payload.destinationUrl);
      if (!destinationUrl) throw createHttpError(400, 'Invalid destinationUrl', 'INVALID_DESTINATION_URL');
      link.destinationUrl = destinationUrl;
    }

    if (payload.channelId !== undefined) link.channelId = cleanText(payload.channelId, 30) || null;
    if (payload.ctaLabel !== undefined) link.ctaLabel = cleanText(payload.ctaLabel, 120);
    if (payload.isActive !== undefined) link.isActive = Boolean(payload.isActive);

    if (payload.campaignId !== undefined) {
      const campaignId = payload.campaignId || null;
      if (campaignId) {
        const exists = await SponsorCampaign.exists({ _id: campaignId, guildId });
        if (!exists) throw createHttpError(404, 'Campaign not found', 'CAMPAIGN_NOT_FOUND');
      }
      link.campaignId = campaignId;
    }

    await link.save();
    return link;
  }

  async addManualConversion(guildId, linkId, payload = {}) {
    const link = await BusinessLink.findOne({ _id: linkId, guildId });
    if (!link) throw createHttpError(404, 'Link not found', 'LINK_NOT_FOUND');

    const conversions = Math.max(1, Math.floor(Number(payload.conversions) || 1));
    const revenue = Math.max(0, Number(payload.estimatedRevenue) || 0);

    link.manualConversions = Number(link.manualConversions || 0) + conversions;
    link.estimatedRevenue = Number(link.estimatedRevenue || 0) + revenue;
    await link.save();

    if (link.campaignId) {
      await SponsorCampaign.updateOne(
        { _id: link.campaignId, guildId },
        {
          $inc: {
            'metrics.manualConversions': conversions,
            'metrics.estimatedRevenue': revenue,
          },
        }
      );
    }

    return link;
  }

  async trackRedirect(code, req = null) {
    const normalizedCode = cleanText(code, 24);
    const link = await BusinessLink.findOne({ code: normalizedCode, isActive: true }).lean();
    if (!link) {
      throw createHttpError(404, 'Link not found or inactive', 'LINK_NOT_FOUND');
    }

    const userAgent = req?.get?.('user-agent') || '';
    const ip = req?.ip || req?.headers?.['x-forwarded-for'] || '';
    const refTag = cleanText(req?.query?.ref || req?.query?.utm_source || '', 120);
    const queryString = req?.originalUrl?.includes('?')
      ? req.originalUrl.slice(req.originalUrl.indexOf('?') + 1, req.originalUrl.length).slice(0, 800)
      : '';

    await Promise.all([
      BusinessLinkEvent.create({
        linkId: link._id,
        guildId: link.guildId,
        campaignId: link.campaignId || null,
        channelId: link.channelId || null,
        clickedAt: new Date(),
        refTag,
        query: queryString,
        userAgentHash: sha(userAgent),
        ipHash: sha(ip),
      }),
      BusinessLink.updateOne(
        { _id: link._id },
        {
          $inc: { clicksTotal: 1 },
          $set: { lastClickedAt: new Date() },
        }
      ),
      link.campaignId
        ? SponsorCampaign.updateOne({ _id: link.campaignId, guildId: link.guildId }, { $inc: { 'metrics.linkClicks': 1 } })
        : Promise.resolve(),
    ]);

    return link.destinationUrl;
  }

  async getTopLinks(guildId, limit = 5) {
    const rows = await BusinessLink.find({ guildId, isActive: true })
      .sort({ clicksTotal: -1, manualConversions: -1, estimatedRevenue: -1, updatedAt: -1 })
      .limit(Math.min(Math.max(Number(limit) || 5, 1), 20))
      .lean();

    return rows;
  }
}

export default new LinkAttributionService();
