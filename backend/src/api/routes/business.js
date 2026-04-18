import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { ensureGuildManagerAccess } from '../middleware/guildAccess.js';
import { BusinessReportSnapshot } from '../../models/BusinessReportSnapshot.js';
import { getClient } from '../../bot/index.js';
import creatorBusinessAccessService from '../../services/CreatorBusinessAccessService.js';
import SponsorshipPipelineService from '../../services/SponsorshipPipelineService.js';
import CampaignOpsService from '../../services/CampaignOpsService.js';
import LinkAttributionService from '../../services/LinkAttributionService.js';
import PayoutLedgerService from '../../services/PayoutLedgerService.js';
import BusinessReportService from '../../services/BusinessReportService.js';

const router = Router();
const gate = [authenticateToken, ensureGuildManagerAccess({ source: 'params', key: 'guildId' })];

function handleError(res, error, fallbackMessage) {
  console.error(fallbackMessage, error);
  res.status(error.status || 500).json({
    error: error.message || fallbackMessage,
    code: error.code || null,
    details: error.details || null,
  });
}

function shapeAccess(access) {
  return {
    tier: access.tier,
    plan: access.planMeta?.plan || 'free',
    basePlan: access.planMeta?.basePlan || 'free',
    feature: access.featureAccess,
    limits: access.limits,
    isTrialActive: access.isTrialActive,
  };
}

router.get('/:guildId/overview', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    const [pipeline, overview, settingsPayload] = await Promise.all([
      SponsorshipPipelineService.getPipelineSummary(guildId),
      BusinessReportService.buildOverview(guildId, access),
      BusinessReportService.getSettingsForGuild(guildId),
    ]);

    res.json({
      access: shapeAccess(access),
      pipeline,
      overview,
      reportSettings: settingsPayload.businessEngine,
    });
  } catch (error) {
    handleError(res, error, 'Failed to fetch business overview');
  }
});

router.get('/:guildId/leads', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    const rows = await SponsorshipPipelineService.listLeads(guildId, req.query || {});
    res.json({ access: shapeAccess(access), rows });
  } catch (error) {
    handleError(res, error, 'Failed to fetch leads');
  }
});

router.post('/:guildId/leads', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    await creatorBusinessAccessService.enforceLeadQuota(guildId, access);
    const row = await SponsorshipPipelineService.createLead(guildId, req.body || {}, req.user?.id || null);
    res.json({ access: shapeAccess(access), row });
  } catch (error) {
    handleError(res, error, 'Failed to create lead');
  }
});

router.patch('/:guildId/leads/:leadId', ...gate, async (req, res) => {
  try {
    const { guildId, leadId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    const row = await SponsorshipPipelineService.updateLead(guildId, leadId, req.body || {});
    res.json({ access: shapeAccess(access), row });
  } catch (error) {
    handleError(res, error, 'Failed to update lead');
  }
});

router.patch('/:guildId/leads/:leadId/stage', ...gate, async (req, res) => {
  try {
    const { guildId, leadId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    const row = await SponsorshipPipelineService.updateLeadStage(guildId, leadId, req.body?.stage);
    res.json({ access: shapeAccess(access), row });
  } catch (error) {
    handleError(res, error, 'Failed to update lead stage');
  }
});

router.get('/:guildId/campaigns', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    const rows = await CampaignOpsService.listCampaigns(guildId, req.query || {});
    res.json({ access: shapeAccess(access), rows });
  } catch (error) {
    handleError(res, error, 'Failed to fetch campaigns');
  }
});

router.post('/:guildId/campaigns', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    await creatorBusinessAccessService.enforceCampaignQuota(guildId, access);
    const row = await CampaignOpsService.createCampaign(guildId, req.body || {});
    res.json({ access: shapeAccess(access), row });
  } catch (error) {
    handleError(res, error, 'Failed to create campaign');
  }
});

router.patch('/:guildId/campaigns/:campaignId', ...gate, async (req, res) => {
  try {
    const { guildId, campaignId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    const row = await CampaignOpsService.updateCampaign(guildId, campaignId, req.body || {});
    res.json({ access: shapeAccess(access), row });
  } catch (error) {
    handleError(res, error, 'Failed to update campaign');
  }
});

router.get('/:guildId/campaigns/:campaignId/deliverables', ...gate, async (req, res) => {
  try {
    const { guildId, campaignId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    const rows = await CampaignOpsService.listDeliverables(guildId, campaignId);
    res.json({ access: shapeAccess(access), rows });
  } catch (error) {
    handleError(res, error, 'Failed to fetch deliverables');
  }
});

router.post('/:guildId/campaigns/:campaignId/deliverables', ...gate, async (req, res) => {
  try {
    const { guildId, campaignId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    const row = await CampaignOpsService.addDeliverable(guildId, campaignId, req.body || {});
    res.json({ access: shapeAccess(access), row });
  } catch (error) {
    handleError(res, error, 'Failed to create deliverable');
  }
});

router.patch('/:guildId/deliverables/:deliverableId', ...gate, async (req, res) => {
  try {
    const { guildId, deliverableId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    const row = await CampaignOpsService.updateDeliverable(guildId, deliverableId, req.body || {}, req.user?.id || null);
    res.json({ access: shapeAccess(access), row });
  } catch (error) {
    handleError(res, error, 'Failed to update deliverable');
  }
});

router.get('/:guildId/links', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    const rows = await LinkAttributionService.listLinks(guildId, req.query || {});
    res.json({ access: shapeAccess(access), rows });
  } catch (error) {
    handleError(res, error, 'Failed to fetch links');
  }
});

router.post('/:guildId/links', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    await creatorBusinessAccessService.enforceLinkQuota(guildId, access);
    const row = await LinkAttributionService.createLink(guildId, req.body || {}, req.user?.id || null);
    res.json({ access: shapeAccess(access), row });
  } catch (error) {
    handleError(res, error, 'Failed to create link');
  }
});

router.patch('/:guildId/links/:linkId', ...gate, async (req, res) => {
  try {
    const { guildId, linkId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    const row = await LinkAttributionService.updateLink(guildId, linkId, req.body || {});
    res.json({ access: shapeAccess(access), row });
  } catch (error) {
    handleError(res, error, 'Failed to update link');
  }
});

router.post('/:guildId/links/:linkId/conversions/manual', ...gate, async (req, res) => {
  try {
    const { guildId, linkId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    const row = await LinkAttributionService.addManualConversion(guildId, linkId, req.body || {});
    res.json({ access: shapeAccess(access), row });
  } catch (error) {
    handleError(res, error, 'Failed to add manual conversion');
  }
});

router.get('/:guildId/payouts', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    creatorBusinessAccessService.enforcePayoutAccess(access);
    const result = await PayoutLedgerService.listPayouts(guildId, req.query || {});
    res.json({ access: shapeAccess(access), ...result });
  } catch (error) {
    handleError(res, error, 'Failed to fetch payouts');
  }
});

router.post('/:guildId/payouts', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    creatorBusinessAccessService.enforcePayoutAccess(access);
    const row = await PayoutLedgerService.createEntry(guildId, req.body || {}, req.user?.id || null);
    res.json({ access: shapeAccess(access), row });
  } catch (error) {
    handleError(res, error, 'Failed to create payout entry');
  }
});

router.patch('/:guildId/payouts/:entryId', ...gate, async (req, res) => {
  try {
    const { guildId, entryId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    creatorBusinessAccessService.enforcePayoutAccess(access);
    const row = await PayoutLedgerService.updateEntry(guildId, entryId, req.body || {}, req.user?.id || null);
    res.json({ access: shapeAccess(access), row });
  } catch (error) {
    handleError(res, error, 'Failed to update payout entry');
  }
});

router.get('/:guildId/reports', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    const rows = await BusinessReportSnapshot.find({ guildId }).sort({ generatedAt: -1 }).limit(24).lean();
    res.json({ access: shapeAccess(access), rows });
  } catch (error) {
    handleError(res, error, 'Failed to fetch reports');
  }
});

router.post('/:guildId/reports/settings', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    const settings = await BusinessReportService.updateReportSettings(guildId, req.body || {});
    res.json({ access: shapeAccess(access), settings });
  } catch (error) {
    handleError(res, error, 'Failed to update report settings');
  }
});

router.post('/:guildId/reports/send', ...gate, async (req, res) => {
  try {
    const { guildId } = req.params;
    const access = await creatorBusinessAccessService.getGuildAccess(guildId);
    const result = await BusinessReportService.sendBusinessReportDM(getClient(), guildId, {
      requestedByUserId: req.user?.id || null,
      ignoreCadence: false,
    });
    res.json({ access: shapeAccess(access), ...result });
  } catch (error) {
    handleError(res, error, 'Failed to send business report');
  }
});

export default router;
