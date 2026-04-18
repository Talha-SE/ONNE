import { PayoutLedgerEntry } from '../models/PayoutLedgerEntry.js';
import { SponsorCampaign } from '../models/SponsorCampaign.js';
import { createHttpError } from './CreatorBusinessAccessService.js';

const VALID_STATUSES = ['draft', 'approved', 'paid', 'cancelled'];
const VALID_METHODS = ['manual_bank', 'paypal', 'crypto', 'other'];

function cleanText(value, maxLength = 200) {
  return String(value || '').trim().slice(0, maxLength);
}

function normalizeStatus(value) {
  const next = String(value || '').trim().toLowerCase();
  return VALID_STATUSES.includes(next) ? next : null;
}

function normalizeMethod(value) {
  const next = String(value || '').trim().toLowerCase();
  return VALID_METHODS.includes(next) ? next : 'other';
}

function resolvePeriodMonth(value, now = new Date()) {
  const text = String(value || '').trim();
  if (/^\d{4}-\d{2}$/.test(text)) return text;
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

function safeDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

class PayoutLedgerService {
  async listPayouts(guildId, options = {}) {
    const periodMonth = options.periodMonth ? resolvePeriodMonth(options.periodMonth) : null;
    const status = normalizeStatus(options.status);
    const limit = Math.min(Math.max(Number(options.limit) || 200, 1), 400);

    const query = { guildId };
    if (periodMonth) query.periodMonth = periodMonth;
    if (status) query.status = status;

    const rows = await PayoutLedgerEntry.find(query).sort({ createdAt: -1 }).limit(limit).lean();
    const summary = await this.getSummary(guildId, periodMonth || undefined);

    return { rows, summary };
  }

  async createEntry(guildId, payload = {}, userId = null) {
    const recipientLabel = cleanText(payload.recipientLabel, 120);
    if (!recipientLabel) {
      throw createHttpError(400, 'recipientLabel is required', 'RECIPIENT_REQUIRED');
    }

    const amount = Math.max(0, Number(payload.amount) || 0);
    if (amount <= 0) {
      throw createHttpError(400, 'amount must be greater than 0', 'INVALID_PAYOUT_AMOUNT');
    }

    const campaignId = payload.campaignId || null;
    if (campaignId) {
      const exists = await SponsorCampaign.exists({ _id: campaignId, guildId });
      if (!exists) throw createHttpError(404, 'Campaign not found', 'CAMPAIGN_NOT_FOUND');
    }

    const row = await PayoutLedgerEntry.create({
      guildId,
      campaignId,
      partnerId: cleanText(payload.partnerId, 40) || null,
      recipientLabel,
      amount,
      currency: cleanText(payload.currency || 'USD', 8).toUpperCase() || 'USD',
      payoutMethod: normalizeMethod(payload.payoutMethod),
      status: normalizeStatus(payload.status) || 'draft',
      periodMonth: resolvePeriodMonth(payload.periodMonth),
      notes: cleanText(payload.notes, 2000),
      paidAt: safeDate(payload.paidAt),
      createdByUserId: userId || null,
      approvedByUserId: cleanText(payload.approvedByUserId, 40) || null,
      paidByUserId: cleanText(payload.paidByUserId, 40) || null,
    });

    return row;
  }

  async updateEntry(guildId, entryId, payload = {}, userId = null) {
    const row = await PayoutLedgerEntry.findOne({ _id: entryId, guildId });
    if (!row) throw createHttpError(404, 'Payout entry not found', 'PAYOUT_ENTRY_NOT_FOUND');

    if (payload.recipientLabel !== undefined) {
      const label = cleanText(payload.recipientLabel, 120);
      if (!label) throw createHttpError(400, 'recipientLabel cannot be empty', 'INVALID_RECIPIENT');
      row.recipientLabel = label;
    }

    if (payload.amount !== undefined) {
      const amount = Math.max(0, Number(payload.amount) || 0);
      if (amount <= 0) throw createHttpError(400, 'amount must be greater than 0', 'INVALID_PAYOUT_AMOUNT');
      row.amount = amount;
    }

    if (payload.currency !== undefined) row.currency = cleanText(payload.currency, 8).toUpperCase() || 'USD';
    if (payload.payoutMethod !== undefined) row.payoutMethod = normalizeMethod(payload.payoutMethod);
    if (payload.periodMonth !== undefined) row.periodMonth = resolvePeriodMonth(payload.periodMonth);
    if (payload.notes !== undefined) row.notes = cleanText(payload.notes, 2000);
    if (payload.partnerId !== undefined) row.partnerId = cleanText(payload.partnerId, 40) || null;

    if (payload.status !== undefined) {
      const status = normalizeStatus(payload.status);
      if (!status) throw createHttpError(400, 'Invalid payout status', 'INVALID_PAYOUT_STATUS');
      row.status = status;

      if (status === 'approved' && !row.approvedByUserId) row.approvedByUserId = userId || row.approvedByUserId;
      if (status === 'paid') {
        row.paidAt = safeDate(payload.paidAt) || new Date();
        row.paidByUserId = userId || row.paidByUserId;
      }
    } else if (payload.paidAt !== undefined) {
      row.paidAt = safeDate(payload.paidAt);
    }

    await row.save();
    return row;
  }

  async getSummary(guildId, periodMonth = null) {
    const match = { guildId };
    if (periodMonth) match.periodMonth = resolvePeriodMonth(periodMonth);

    const summaryRaw = await PayoutLedgerEntry.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$status',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    const summary = {
      draft: { totalAmount: 0, count: 0 },
      approved: { totalAmount: 0, count: 0 },
      paid: { totalAmount: 0, count: 0 },
      cancelled: { totalAmount: 0, count: 0 },
    };

    summaryRaw.forEach((row) => {
      if (!summary[row._id]) return;
      summary[row._id] = {
        totalAmount: Number(row.totalAmount || 0),
        count: Number(row.count || 0),
      };
    });

    return summary;
  }
}

export default new PayoutLedgerService();
