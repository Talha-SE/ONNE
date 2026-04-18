import { SponsorCampaign } from '../models/SponsorCampaign.js';
import { CampaignDeliverable } from '../models/CampaignDeliverable.js';
import { SponsorLead } from '../models/SponsorLead.js';
import { createHttpError } from './CreatorBusinessAccessService.js';

const CAMPAIGN_STATUSES = ['planning', 'active', 'delivered', 'cancelled'];
const DELIVERABLE_STATUSES = ['pending', 'in_progress', 'completed', 'approved', 'missed'];
const DELIVERABLE_TYPES = ['announcement', 'event', 'pinned_post', 'recap', 'video', 'custom'];

function cleanText(value, maxLength = 2000) {
  return String(value || '').trim().slice(0, maxLength);
}

function normalizeCampaignStatus(value) {
  const next = String(value || '').trim().toLowerCase();
  return CAMPAIGN_STATUSES.includes(next) ? next : null;
}

function normalizeDeliverableStatus(value) {
  const next = String(value || '').trim().toLowerCase();
  return DELIVERABLE_STATUSES.includes(next) ? next : null;
}

function normalizeDeliverableType(value) {
  const next = String(value || '').trim().toLowerCase();
  return DELIVERABLE_TYPES.includes(next) ? next : 'custom';
}

function safeDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

class CampaignOpsService {
  async listCampaigns(guildId, options = {}) {
    const status = normalizeCampaignStatus(options.status);
    const limit = Math.min(Math.max(Number(options.limit) || 100, 1), 200);

    const query = { guildId };
    if (status) query.status = status;

    const campaigns = await SponsorCampaign.find(query).sort({ updatedAt: -1 }).limit(limit).lean();
    const leadIds = campaigns.map((item) => item.sponsorLeadId).filter(Boolean);
    const leads = leadIds.length > 0
      ? await SponsorLead.find({ _id: { $in: leadIds } }).select('brandName').lean()
      : [];
    const leadMap = new Map(leads.map((lead) => [String(lead._id), lead]));

    return campaigns.map((campaign) => ({
      ...campaign,
      sponsorLead: campaign.sponsorLeadId ? leadMap.get(String(campaign.sponsorLeadId)) || null : null,
    }));
  }

  async createCampaign(guildId, payload = {}) {
    const name = cleanText(payload.name, 140);
    if (!name) {
      throw createHttpError(400, 'name is required', 'CAMPAIGN_NAME_REQUIRED');
    }

    const sponsorLeadId = payload.sponsorLeadId || null;
    if (sponsorLeadId) {
      const leadExists = await SponsorLead.exists({ _id: sponsorLeadId, guildId });
      if (!leadExists) {
        throw createHttpError(404, 'Sponsor lead not found', 'SPONSOR_LEAD_NOT_FOUND');
      }
    }

    const campaign = await SponsorCampaign.create({
      guildId,
      sponsorLeadId,
      name,
      status: normalizeCampaignStatus(payload.status) || 'planning',
      startDate: safeDate(payload.startDate),
      endDate: safeDate(payload.endDate),
      budget: Math.max(0, Number(payload.budget) || 0),
      goals: cleanText(payload.goals, 2000),
      notes: cleanText(payload.notes, 3000),
      renewalProbability: clamp(Number(payload.renewalProbability) || 50, 0, 100),
    });

    return campaign;
  }

  async updateCampaign(guildId, campaignId, payload = {}) {
    const campaign = await SponsorCampaign.findOne({ _id: campaignId, guildId });
    if (!campaign) {
      throw createHttpError(404, 'Campaign not found', 'CAMPAIGN_NOT_FOUND');
    }

    if (payload.name !== undefined) {
      const nextName = cleanText(payload.name, 140);
      if (!nextName) throw createHttpError(400, 'name cannot be empty', 'INVALID_CAMPAIGN_NAME');
      campaign.name = nextName;
    }

    if (payload.sponsorLeadId !== undefined) {
      const leadId = payload.sponsorLeadId || null;
      if (leadId) {
        const leadExists = await SponsorLead.exists({ _id: leadId, guildId });
        if (!leadExists) throw createHttpError(404, 'Sponsor lead not found', 'SPONSOR_LEAD_NOT_FOUND');
      }
      campaign.sponsorLeadId = leadId;
    }

    if (payload.status !== undefined) {
      const status = normalizeCampaignStatus(payload.status);
      if (!status) throw createHttpError(400, 'Invalid campaign status', 'INVALID_CAMPAIGN_STATUS');
      campaign.status = status;
    }

    if (payload.startDate !== undefined) campaign.startDate = safeDate(payload.startDate);
    if (payload.endDate !== undefined) campaign.endDate = safeDate(payload.endDate);
    if (payload.budget !== undefined) campaign.budget = Math.max(0, Number(payload.budget) || 0);
    if (payload.goals !== undefined) campaign.goals = cleanText(payload.goals, 2000);
    if (payload.notes !== undefined) campaign.notes = cleanText(payload.notes, 3000);
    if (payload.renewalProbability !== undefined) {
      campaign.renewalProbability = clamp(Number(payload.renewalProbability) || 0, 0, 100);
    }

    await campaign.save();
    return campaign;
  }

  async listDeliverables(guildId, campaignId) {
    const exists = await SponsorCampaign.exists({ _id: campaignId, guildId });
    if (!exists) {
      throw createHttpError(404, 'Campaign not found', 'CAMPAIGN_NOT_FOUND');
    }

    return CampaignDeliverable.find({ guildId, campaignId }).sort({ dueAt: 1 }).lean();
  }

  async addDeliverable(guildId, campaignId, payload = {}) {
    const campaign = await SponsorCampaign.findOne({ _id: campaignId, guildId });
    if (!campaign) {
      throw createHttpError(404, 'Campaign not found', 'CAMPAIGN_NOT_FOUND');
    }

    const title = cleanText(payload.title, 120);
    if (!title) {
      throw createHttpError(400, 'title is required', 'DELIVERABLE_TITLE_REQUIRED');
    }

    const dueAt = safeDate(payload.dueAt);
    if (!dueAt) {
      throw createHttpError(400, 'dueAt is required', 'DELIVERABLE_DUE_AT_REQUIRED');
    }

    const item = await CampaignDeliverable.create({
      guildId,
      campaignId,
      type: normalizeDeliverableType(payload.type),
      title,
      description: cleanText(payload.description, 1600),
      dueAt,
      status: normalizeDeliverableStatus(payload.status) || 'pending',
      proofMessageUrl: cleanText(payload.proofMessageUrl, 600),
      proofScreenshotUrl: cleanText(payload.proofScreenshotUrl, 600),
      reviewerUserId: cleanText(payload.reviewerUserId, 30) || null,
    });

    await this.recalculateCampaignScores(guildId, campaignId);
    return item;
  }

  async updateDeliverable(guildId, deliverableId, payload = {}, userId = null) {
    const item = await CampaignDeliverable.findOne({ _id: deliverableId, guildId });
    if (!item) {
      throw createHttpError(404, 'Deliverable not found', 'DELIVERABLE_NOT_FOUND');
    }

    if (payload.title !== undefined) {
      const nextTitle = cleanText(payload.title, 120);
      if (!nextTitle) throw createHttpError(400, 'title cannot be empty', 'INVALID_DELIVERABLE_TITLE');
      item.title = nextTitle;
    }

    if (payload.description !== undefined) item.description = cleanText(payload.description, 1600);
    if (payload.type !== undefined) item.type = normalizeDeliverableType(payload.type);
    if (payload.dueAt !== undefined) {
      const due = safeDate(payload.dueAt);
      if (!due) throw createHttpError(400, 'Invalid dueAt', 'INVALID_DUE_AT');
      item.dueAt = due;
    }

    if (payload.status !== undefined) {
      const status = normalizeDeliverableStatus(payload.status);
      if (!status) throw createHttpError(400, 'Invalid deliverable status', 'INVALID_DELIVERABLE_STATUS');
      item.status = status;

      const done = status === 'completed' || status === 'approved';
      if (done && !item.completedAt) {
        item.completedAt = new Date();
      }
      if (!done) {
        item.completedAt = null;
        item.onTime = null;
      }
    }

    if (payload.proofMessageUrl !== undefined) item.proofMessageUrl = cleanText(payload.proofMessageUrl, 600);
    if (payload.proofScreenshotUrl !== undefined) item.proofScreenshotUrl = cleanText(payload.proofScreenshotUrl, 600);
    if (payload.reviewerUserId !== undefined) item.reviewerUserId = cleanText(payload.reviewerUserId, 30) || null;

    if ((payload.status === 'completed' || payload.status === 'approved') && item.completedAt) {
      item.onTime = item.completedAt.getTime() <= item.dueAt.getTime();
      if (!item.reviewerUserId && userId) item.reviewerUserId = userId;
    }

    await item.save();
    await this.recalculateCampaignScores(guildId, item.campaignId);

    return item;
  }

  async recalculateCampaignScores(guildId, campaignId, now = new Date()) {
    const [campaign, deliverables] = await Promise.all([
      SponsorCampaign.findOne({ _id: campaignId, guildId }),
      CampaignDeliverable.find({ guildId, campaignId }).lean(),
    ]);

    if (!campaign) return null;

    const total = deliverables.length;
    let completed = 0;
    let onTime = 0;
    let overdue = 0;

    deliverables.forEach((item) => {
      const status = String(item.status || '');
      const done = status === 'completed' || status === 'approved';
      if (done) {
        completed += 1;
        if (item.onTime === true) onTime += 1;
      } else if (item.dueAt && new Date(item.dueAt).getTime() < now.getTime()) {
        overdue += 1;
      }
    });

    const completionRate = total > 0 ? (completed / total) : 0;
    const onTimeRate = completed > 0 ? (onTime / completed) : 0;
    const quality = clamp(Math.round((completionRate * 65 + onTimeRate * 35) * 100), 0, 100);

    campaign.deliverablesSummary = {
      total,
      completed,
      onTime,
      overdue,
    };
    campaign.qualityScore = quality;

    // A lightweight heuristic that keeps renewal probability aligned with delivery quality.
    const baselineRenewal = campaign.renewalProbability || 50;
    const adjustedRenewal = Math.round((baselineRenewal * 0.6) + (quality * 0.4));
    campaign.renewalProbability = clamp(adjustedRenewal, 0, 100);

    await campaign.save();
    return campaign;
  }
}

export default new CampaignOpsService();
