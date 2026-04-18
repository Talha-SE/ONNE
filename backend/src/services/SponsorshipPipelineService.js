import { SponsorLead } from '../models/SponsorLead.js';
import { createHttpError } from './CreatorBusinessAccessService.js';

const VALID_STAGES = ['new', 'contacted', 'negotiating', 'active', 'delivered', 'renewal', 'lost'];
const VALID_SOURCES = ['inbound', 'outbound', 'referral', 'discord', 'other'];

function cleanText(value, maxLength = 2000) {
  return String(value || '').trim().slice(0, maxLength);
}

function normalizeStage(stage) {
  const next = String(stage || '').trim().toLowerCase();
  return VALID_STAGES.includes(next) ? next : null;
}

function normalizeSource(source) {
  const next = String(source || '').trim().toLowerCase();
  return VALID_SOURCES.includes(next) ? next : 'other';
}

function safeDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

class SponsorshipPipelineService {
  async listLeads(guildId, options = {}) {
    const stage = normalizeStage(options.stage);
    const search = cleanText(options.search || '', 80);
    const limit = Math.min(Math.max(Number(options.limit) || 100, 1), 200);

    const query = { guildId };
    if (stage) query.stage = stage;
    if (search) {
      query.$or = [
        { brandName: new RegExp(search, 'i') },
        { contactName: new RegExp(search, 'i') },
        { contactEmail: new RegExp(search, 'i') },
      ];
    }

    const rows = await SponsorLead.find(query).sort({ updatedAt: -1 }).limit(limit).lean();
    return rows;
  }

  async createLead(guildId, payload = {}, userId = null) {
    const brandName = cleanText(payload.brandName, 120);
    if (!brandName) {
      throw createHttpError(400, 'brandName is required', 'BRAND_NAME_REQUIRED');
    }

    const lead = await SponsorLead.create({
      guildId,
      brandName,
      contactName: cleanText(payload.contactName, 120),
      contactEmail: cleanText(payload.contactEmail, 160),
      contactHandle: cleanText(payload.contactHandle, 120),
      source: normalizeSource(payload.source),
      stage: normalizeStage(payload.stage) || 'new',
      dealValueEstimate: Math.max(0, Number(payload.dealValueEstimate) || 0),
      nextActionAt: safeDate(payload.nextActionAt),
      ownerUserId: cleanText(payload.ownerUserId || userId || '', 30) || null,
      notes: cleanText(payload.notes, 3000),
      lastStageChangeAt: new Date(),
    });

    return lead;
  }

  async updateLead(guildId, leadId, payload = {}) {
    const lead = await SponsorLead.findOne({ _id: leadId, guildId });
    if (!lead) {
      throw createHttpError(404, 'Lead not found', 'LEAD_NOT_FOUND');
    }

    if (payload.brandName !== undefined) {
      const nextBrand = cleanText(payload.brandName, 120);
      if (!nextBrand) throw createHttpError(400, 'brandName cannot be empty', 'INVALID_BRAND_NAME');
      lead.brandName = nextBrand;
    }

    if (payload.contactName !== undefined) lead.contactName = cleanText(payload.contactName, 120);
    if (payload.contactEmail !== undefined) lead.contactEmail = cleanText(payload.contactEmail, 160);
    if (payload.contactHandle !== undefined) lead.contactHandle = cleanText(payload.contactHandle, 120);
    if (payload.source !== undefined) lead.source = normalizeSource(payload.source);
    if (payload.dealValueEstimate !== undefined) lead.dealValueEstimate = Math.max(0, Number(payload.dealValueEstimate) || 0);
    if (payload.nextActionAt !== undefined) lead.nextActionAt = safeDate(payload.nextActionAt);
    if (payload.ownerUserId !== undefined) lead.ownerUserId = cleanText(payload.ownerUserId, 30) || null;
    if (payload.notes !== undefined) lead.notes = cleanText(payload.notes, 3000);

    if (payload.stage !== undefined) {
      const stage = normalizeStage(payload.stage);
      if (!stage) throw createHttpError(400, 'Invalid lead stage', 'INVALID_LEAD_STAGE');
      if (stage !== lead.stage) {
        lead.stage = stage;
        lead.lastStageChangeAt = new Date();
      }
    }

    await lead.save();
    return lead;
  }

  async updateLeadStage(guildId, leadId, stage) {
    const nextStage = normalizeStage(stage);
    if (!nextStage) {
      throw createHttpError(400, 'Invalid lead stage', 'INVALID_LEAD_STAGE');
    }

    const lead = await SponsorLead.findOne({ _id: leadId, guildId });
    if (!lead) {
      throw createHttpError(404, 'Lead not found', 'LEAD_NOT_FOUND');
    }

    if (lead.stage !== nextStage) {
      lead.stage = nextStage;
      lead.lastStageChangeAt = new Date();
      await lead.save();
    }

    return lead;
  }

  async getPipelineSummary(guildId, now = new Date()) {
    const weekEnd = new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000));

    const [stageCountsRaw, totalValueRaw, dealsClosingThisWeek] = await Promise.all([
      SponsorLead.aggregate([
        { $match: { guildId } },
        { $group: { _id: '$stage', count: { $sum: 1 } } },
      ]),
      SponsorLead.aggregate([
        {
          $match: {
            guildId,
            stage: { $in: ['negotiating', 'active', 'renewal'] },
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: '$dealValueEstimate' },
          },
        },
      ]),
      SponsorLead.countDocuments({
        guildId,
        stage: { $in: ['contacted', 'negotiating', 'renewal'] },
        nextActionAt: { $gte: now, $lte: weekEnd },
      }),
    ]);

    const stageCounts = {};
    VALID_STAGES.forEach((stage) => {
      stageCounts[stage] = 0;
    });
    stageCountsRaw.forEach((row) => {
      stageCounts[row._id] = row.count;
    });

    return {
      stageCounts,
      pipelineValueEstimate: Number(totalValueRaw?.[0]?.total || 0),
      dealsClosingThisWeek: Number(dealsClosingThisWeek || 0),
    };
  }
}

export default new SponsorshipPipelineService();
