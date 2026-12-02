import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = config.url?.startsWith('/api/admin') 
      ? localStorage.getItem('admin_token') 
      : localStorage.getItem('saya_token');
      
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});


// Guild API
export const fetchGuilds = async () => {
  const response = await api.get('/api/auth/guilds');
  return response.data;
};

export const fetchGuild = async (guildId: string) => {
  const response = await api.get(`/api/guilds/${guildId}`);
  return response.data;
};

export const fetchGuildSettings = async (guildId: string) => {
  const response = await api.get(`/api/guilds/${guildId}/settings`);
  return response.data;
};

export const updateGuildSettings = async (guildId: string, settings: any) => {
  const response = await api.post(`/api/guilds/${guildId}/settings`, settings);
  return response.data;
};

export const fetchGuildStats = async (guildId: string, days: number = 30) => {
  const response = await api.get(`/api/guilds/${guildId}/stats`, {
    params: { days },
  });
  return response.data;
};

export const fetchHealthReport = async (guildId: string, days: number = 7) => {
  const response = await api.get(`/api/guilds/${guildId}/health-report`, {
    params: { days },
  });
  return response.data;
};

export const updateHealthReportSettings = async (
  guildId: string,
  payload: {
    weeklyHealthReportEnabled?: boolean;
    weeklyReportDmUserId?: string | null;
    weeklyReportDayOfWeek?: number;
    weeklyReportHourUtc?: number;
  }
) => {
  const response = await api.post(`/api/guilds/${guildId}/health-report/settings`, payload);
  return response.data;
};

export const sendHealthReportNow = async (guildId: string, payload: { days?: number } = {}) => {
  const response = await api.post(`/api/guilds/${guildId}/health-report/send`, payload);
  return response.data;
};

export const fetchGuildChannels = async (guildId: string) => {
  const response = await api.get(`/api/guilds/${guildId}/channels`);
  return response.data;
};

export const fetchGuildRoles = async (guildId: string) => {
  const response = await api.get(`/api/guilds/${guildId}/roles`);
  return response.data;
};

export const createGuildRole = async (guildId: string, data: { name: string, color?: string, permissions?: string, position?: number }) => {
  const response = await api.post(`/api/guilds/${guildId}/roles`, data);
  return response.data;
};

export const deleteGuildRole = async (guildId: string, roleId: string) => {
  const response = await api.delete(`/api/guilds/${guildId}/roles/${roleId}`);
  return response.data;
};

export const fetchGuildMembers = async (guildId: string, params: { page?: number, limit?: number, search?: string, type?: 'all' | 'members' | 'bots' | 'banned' | 'kicked' } = {}) => {
  const response = await api.get(`/api/guilds/${guildId}/members`, { params });
  return response.data;
};

export const kickMember = async (guildId: string, memberId: string, reason?: string) => {
  const response = await api.post(`/api/guilds/${guildId}/members/${memberId}/kick`, { reason });
  return response.data;
};

export const banMember = async (guildId: string, memberId: string, reason?: string) => {
  const response = await api.post(`/api/guilds/${guildId}/members/${memberId}/ban`, { reason });
  return response.data;
};

export const unbanMember = async (guildId: string, memberId: string) => {
  const response = await api.post(`/api/guilds/${guildId}/members/${memberId}/unban`);
  return response.data;
};

// Moderation
export const fetchModerationStats = async (guildId: string, days: number = 30) => {
  const response = await api.get(`/api/moderation/${guildId}/stats`, {
    params: { days },
  });
  return response.data;
};



export const fetchAppeals = async (guildId: string, status?: string) => {
  const response = await api.get(`/api/moderation/${guildId}/appeals`, {
    params: { status },
  });
  return response.data;
};

export const reviewAppeal = async (guildId: string, appealId: string, data: any) => {
  const response = await api.post(`/api/moderation/${guildId}/appeals/${appealId}/review`, data);
  return response.data;
};

// Announcements
export const fetchAnnouncements = async (guildId: string, params: { status?: string; type?: string; limit?: number; skip?: number } = {}) => {
  const response = await api.get(`/api/announcements/${guildId}`, { params });
  return response.data;
};

export const fetchAnnouncement = async (guildId: string, id: string) => {
  const response = await api.get(`/api/announcements/${guildId}/${id}`);
  return response.data;
};

export const createAnnouncement = async (guildId: string, data: any) => {
  const response = await api.post(`/api/announcements/${guildId}`, data);
  return response.data;
};

export const updateAnnouncement = async (guildId: string, id: string, data: any) => {
  const response = await api.put(`/api/announcements/${guildId}/${id}`, data);
  return response.data;
};

export const deleteAnnouncement = async (guildId: string, id: string) => {
  const response = await api.delete(`/api/announcements/${guildId}/${id}`);
  return response.data;
};

export const togglePauseAnnouncement = async (guildId: string, id: string) => {
  const response = await api.patch(`/api/announcements/${guildId}/${id}/toggle-pause`);
  return response.data;
};

export const skipNextOccurrence = async (guildId: string, id: string) => {
  const response = await api.patch(`/api/announcements/${guildId}/${id}/skip-next`);
  return response.data;
};

export const fetchAnnouncementStats = async (guildId: string, period: string = 'all') => {
  const response = await api.get(`/api/announcements/${guildId}/stats`, { params: { period } });
  return response.data;
};

export const fetchAnnouncementCalendar = async (guildId: string, start: string, end: string) => {
  const response = await api.get(`/api/announcements/${guildId}/calendar`, { params: { start, end } });
  return response.data;
};

export const fetchAnnouncementTemplates = async () => {
  const response = await api.get(`/api/announcements/templates/list`);
  return response.data;
};

export const generateAIContent = async (guildId: string, prompt: string, guildContext: any = {}) => {
  const response = await api.post(`/api/announcements/${guildId}/ai-generate`, { prompt, guildContext });
  return response.data;
};

export const fetchAnnouncementAudit = async (guildId: string, id: string) => {
  const response = await api.get(`/api/announcements/${guildId}/${id}/audit`);
  return response.data;
};

// Polls
export const fetchPolls = async (guildId: string) => {
  const response = await api.get(`/api/polls/${guildId}`);
  return response.data;
};

export const fetchPollLimits = async (guildId: string) => {
  const response = await api.get(`/api/polls/${guildId}/limits`);
  return response.data;
};

// Admin API
export const adminLogin = async (data: any) => {
  const response = await api.post('/api/admin/login', data);
  return response.data;
};

export const fetchAdminStats = async () => {
  const response = await api.get('/api/admin/stats');
  return response.data;
};

export const fetchAdminServers = async () => {
  const response = await api.get('/api/admin/servers');
  return response.data;
};

export const fetchAdminPricingServers = async () => {
  const response = await api.get('/api/admin/plans/servers');
  return response.data;
};

export const fetchAdminPaymentIntents = async (limit: number = 500) => {
  const response = await api.get('/api/admin/payments/intents', { params: { limit } });
  return response.data;
};

export const updateAdminServerPlan = async (
  guildId: string,
  payload: { plan: 'free' | 'starter' | 'growth' | 'pro'; status?: string; provider?: string; overrideReason?: string; patreonMemberId?: string }
) => {
  const response = await api.patch(`/api/admin/plans/${guildId}`, payload);
  return response.data;
};

export const resetAdminFeatureTrial = async (guildId: string, featureKey: string) => {
  const response = await api.patch(`/api/admin/plans/${guildId}/trials`, { featureKey });
  return response.data;
};

export const fetchAdminUsers = async () => {
  const response = await api.get('/api/admin/users');
  return response.data;
};

export const fetchServerMembers = async (guildId: string) => {
  const response = await api.get(`/api/admin/servers/${guildId}/members`);
  return response.data;
};

export const deleteAdminServer = async (guildId: string) => {
  const response = await api.delete(`/api/admin/servers/${guildId}`);
  return response.data;
};

export const deleteAdminUser = async (userId: string) => {
  const response = await api.delete(`/api/admin/users/${userId}`);
  return response.data;
};

export const fetchAdminBackups = async (limit: number = 100) => {
  const response = await api.get('/api/admin/backups', { params: { limit } });
  return response.data;
};

export const deleteAdminBackup = async (backupId: string) => {
  const response = await api.delete(`/api/admin/backups/${backupId}`);
  return response.data;
};

export const sendAdminBroadcast = async (message: string, targetGuildIds?: string[], type: 'channel' | 'dm' = 'channel') => {
  const response = await api.post('/api/admin/broadcast', { message, targetGuildIds, type });
  return response.data;
};

export const createPoll = async (guildId: string, data: any) => {
  const response = await api.post(`/api/polls/${guildId}`, data);
  return response.data;
};

export const deletePoll = async (guildId: string, id: string) => {
  const response = await api.delete(`/api/polls/${guildId}/${id}`);
  return response.data;
};

export const createPaymentIntent = async (data: {
  planId: 'free' | 'starter' | 'growth' | 'pro';
  planName: string;
  amount: number;
  billingCycle: 'monthly' | 'yearly';
  patreonUrl: string;
  selectedServers: { guildId: string; name: string; icon?: string | null }[];
}) => {
  const response = await api.post('/api/payments/intent', data);
  return response.data;
};

// Birthdays
export const fetchBirthdays = async (guildId: string) => {
  const response = await api.get(`/api/birthdays/${guildId}`);
  return response.data;
};

export const fetchUpcomingBirthdays = async (guildId: string) => {
  const response = await api.get(`/api/birthdays/${guildId}/upcoming`);
  return response.data;
};

export const saveBirthday = async (guildId: string, data: { userId: string, date: string }) => {
  const response = await api.post(`/api/birthdays/${guildId}`, data);
  return response.data;
};

export const deleteBirthday = async (guildId: string, userId: string) => {
  const response = await api.delete(`/api/birthdays/${guildId}/${userId}`);
  return response.data;
};

export const sendBirthdayCollection = async (guildId: string, data: { 
  channelId: string, 
  embedTitle: string, 
  embedDescription: string, 
  buttonText: string 
}) => {
  const response = await api.post(`/api/birthdays/${guildId}/collection`, data);
  return response.data;
};

// Roles
export const fetchRoleRules = async (guildId: string) => {
  const response = await api.get(`/api/roles/${guildId}`);
  return response.data;
};

export const createRoleRule = async (guildId: string, data: any) => {
  const response = await api.post(`/api/roles/${guildId}`, data);
  return response.data;
};

export const createReactionPanel = async (guildId: string, data: any) => {
  const response = await api.post(`/api/roles/${guildId}/reaction-panel`, data);
  return response.data;
};

export const deleteRoleRule = async (guildId: string, ruleId: string) => {
  const response = await api.delete(`/api/roles/${guildId}/${ruleId}`);
  return response.data;
};

// Maintenance
export const fetchMaintenanceSettings = async (guildId: string) => {
  const response = await api.get(`/api/maintenance/${guildId}`);
  return response.data;
};

export const updateMaintenanceSettings = async (guildId: string, settings: any) => {
  const response = await api.post(`/api/maintenance/${guildId}`, settings);
  return response.data;
};

export const scanMaintenance = async (guildId: string) => {
  const response = await api.get(`/api/maintenance/${guildId}/scan`);
  return response.data;
};

export const executeMaintenance = async (guildId: string, action: string, items: any[]) => {
  const response = await api.post(`/api/maintenance/${guildId}/execute`, { action, targets: items });
  return response.data;
};

// Cleanup
export const fetchCleanupSettings = async (guildId: string) => {
  const response = await api.get(`/api/cleanup/${guildId}`);
  return response.data;
};

export const updateCleanupSettings = async (guildId: string, settings: any) => {
  const response = await api.post(`/api/cleanup/${guildId}`, settings);
  return response.data;
};

// Translation
export const fetchTranslationSettings = async (guildId: string) => {
  const response = await api.get(`/api/translation/${guildId}`);
  return response.data;
};

export const updateTranslationSettings = async (guildId: string, settings: any) => {
  const response = await api.post(`/api/translation/${guildId}`, settings);
  return response.data;
};

// Feedback (User & Admin)
export const submitFeedback = async (data: any) => {
  const response = await api.post('/api/feedback', data);
  return response.data;
};

export const fetchUserFeedback = async (userId: string) => {
  const response = await api.get(`/api/feedback/user/${userId}`);
  return response.data;
};

export const fetchAllFeedback = async (filters: { status?: string; type?: string } = {}) => {
  const response = await api.get('/api/feedback/admin/all', { params: filters });
  return response.data;
};

export const updateFeedbackStatus = async (id: string, status: string, adminResponse?: string) => {
  const response = await api.patch(`/api/feedback/${id}/status`, { status, adminResponse });
  return response.data;
};

export const deleteFeedback = async (id: string) => {
  const response = await api.delete(`/api/feedback/${id}`);
  return response.data;
};

// Tickets
export const fetchTicketPanels = async (guildId: string) => {
  const response = await api.get(`/api/tickets/${guildId}`);
  return response.data;
};

export const createTicketPanel = async (guildId: string, data: any) => {
  const response = await api.post(`/api/tickets/${guildId}`, data);
  return response.data;
};

export const deleteTicketPanel = async (guildId: string, panelId: string) => {
  const response = await api.delete(`/api/tickets/${guildId}/${panelId}`);
  return response.data;
};

export const fetchActiveTickets = async (guildId: string) => {
  const response = await api.get(`/api/tickets/${guildId}/active`);
  return response.data;
};
export const closeTicket = async (guildId: string, ticketId: string) => {
  const response = await api.post(`/api/tickets/${guildId}/close/${ticketId}`);
  return response.data;
};

// Levels
export const fetchLevelSettings = async (guildId: string) => {
  const response = await api.get(`/api/levels/${guildId}/settings`);
  return response.data;
};

export const updateLevelSettings = async (guildId: string, settings: any) => {
  const response = await api.post(`/api/levels/${guildId}/settings`, settings);
  return response.data;
};

export const fetchLeaderboard = async (guildId: string, page: number = 1, limit: number = 100) => {
  const response = await api.get(`/api/levels/${guildId}/leaderboard`, {
    params: { page, limit }
  });
  return response.data;
};

// Backups
export const getGuildBackups = async (guildId: string) => {
  const response = await api.get(`/api/backups/${guildId}`);
  return response.data;
};

export const getBackupLimits = async (guildId: string) => {
  const response = await api.get(`/api/backups/${guildId}/limits`);
  return response.data;
};

export const createBackup = async (guildId: string, name: string) => {
  const response = await api.post(`/api/backups/${guildId}`, { name });
  return response.data;
};

export const deleteBackup = async (guildId: string, backupId: string) => {
  const response = await api.delete(`/api/backups/${guildId}/${backupId}`);
  return response.data;
};

export const restoreBackup = async (guildId: string, backupId: string, options: any) => {
  const response = await api.post(`/api/backups/${guildId}/restore/${backupId}`, options);
  return response.data;
};

export const getBackupSchedule = async (guildId: string) => {
  const response = await api.get(`/api/backups/${guildId}/schedule`);
  return response.data;
};

export const updateBackupSchedule = async (guildId: string, settings: any) => {
  const response = await api.post(`/api/backups/${guildId}/schedule`, settings);
  return response.data;
};

// Bridge
export const fetchBridgeOptions = async () => {
  const response = await api.get('/api/bridge/options');
  return response.data;
};

export const fetchBridgeProfile = async (guildId: string) => {
  const response = await api.get(`/api/bridge/profile/${guildId}`);
  return response.data;
};

export const fetchBridgeState = async (guildId: string) => {
  const response = await api.get(`/api/bridge/state/${guildId}`);
  return response.data;
};

export const fetchBridgeReputation = async (guildId: string) => {
  const response = await api.get(`/api/bridge/reputation/${guildId}`);
  return response.data;
};

export const bridgeOptIn = async (
  guildId: string,
  data: {
    category: string;
    audienceSize: string;
    safetySettings?: { minAccountAgeDays?: number; requireVerifiedPhone?: boolean };
    timezone?: string;
    tags?: string[];
  }
) => {
  const response = await api.post('/api/bridge/opt-in', { guildId, ...data });
  return response.data;
};

export const fetchBridgeEvents = async (guildId: string, category?: string) => {
  const response = await api.get('/api/bridge/events', { params: { guildId, category } });
  return response.data;
};

export const fetchBridgeMatches = async (guildId: string, category?: string) => {
  const response = await api.get('/api/bridge/matches', { params: { guildId, category } });
  return response.data;
};

export const createBridgeEvent = async (
  guildId: string,
  payload: {
    title: string;
    description: string;
    category: string;
    startTime: string | Date;
    durationMinutes: number;
    maxParticipants: number;
    settings?: { createBridgeChannel?: boolean; isPublic?: boolean };
  }
) => {
  const response = await api.post('/api/bridge/events', { guildId, ...payload });
  return response.data;
};

export const joinBridgeEvent = async (guildId: string, eventId: string) => {
  const response = await api.post(`/api/bridge/events/${eventId}/join`, { guildId });
  return response.data;
};

// Voting
export const fetchVotingDashboard = async (guildId: string) => {
  const response = await api.get(`/api/voting/${guildId}`);
  return response.data;
};

export const saveVotingCampaign = async (
  guildId: string,
  payload: {
    channelId?: string;
    reminderIntervalHours?: number;
    enabled?: boolean;
    sendNow?: boolean;
  }
) => {
  const response = await api.post(`/api/voting/${guildId}/campaign`, payload);
  return response.data;
};

export const sendVotingCardNow = async (guildId: string) => {
  const response = await api.post(`/api/voting/${guildId}/campaign/send`);
  return response.data;
};

export const redeemVotingPoints = async (guildId: string, optionId: string) => {
  const response = await api.post(`/api/voting/${guildId}/redeem`, { optionId });
  return response.data;
};

// Entitlements
export const fetchEntitlements = async (guildId: string, featureKey?: string) => {
  const response = await api.get(`/api/entitlements/${guildId}`, {
    params: featureKey ? { feature: featureKey } : undefined,
  });
  return response.data;
};

export const startFeatureTrial = async (guildId: string, featureKey: string) => {
  const response = await api.post(`/api/entitlements/${guildId}/trial/start`, { featureKey });
  return response.data;
};

// Branding
export const fetchBrandingSettings = async (guildId: string) => {
  const response = await api.get(`/api/branding/${guildId}`);
  return response.data;
};

export const updateBrandingSettings = async (guildId: string, branding: any) => {
  const response = await api.post(`/api/branding/${guildId}`, branding);
  return response.data;
};

// AI Character
export const fetchAICharacterSettings = async (guildId: string) => {
  const response = await api.get(`/api/ai-character/${guildId}`);
  return response.data;
};

export const updateAICharacterSettings = async (guildId: string, settings: any) => {
  const response = await api.post(`/api/ai-character/${guildId}`, settings);
  return response.data;
};

// Creator Business
export const fetchBusinessOverview = async (guildId: string) => {
  const response = await api.get(`/api/business/${guildId}/overview`);
  return response.data;
};

export const fetchBusinessLeads = async (guildId: string, params: { stage?: string; search?: string } = {}) => {
  const response = await api.get(`/api/business/${guildId}/leads`, { params });
  return response.data;
};

export const createBusinessLead = async (guildId: string, payload: any) => {
  const response = await api.post(`/api/business/${guildId}/leads`, payload);
  return response.data;
};

export const updateBusinessLead = async (guildId: string, leadId: string, payload: any) => {
  const response = await api.patch(`/api/business/${guildId}/leads/${leadId}`, payload);
  return response.data;
};

export const updateBusinessLeadStage = async (guildId: string, leadId: string, stage: string) => {
  const response = await api.patch(`/api/business/${guildId}/leads/${leadId}/stage`, { stage });
  return response.data;
};

export const fetchBusinessCampaigns = async (guildId: string, params: { status?: string } = {}) => {
  const response = await api.get(`/api/business/${guildId}/campaigns`, { params });
  return response.data;
};

export const createBusinessCampaign = async (guildId: string, payload: any) => {
  const response = await api.post(`/api/business/${guildId}/campaigns`, payload);
  return response.data;
};

export const updateBusinessCampaign = async (guildId: string, campaignId: string, payload: any) => {
  const response = await api.patch(`/api/business/${guildId}/campaigns/${campaignId}`, payload);
  return response.data;
};

export const fetchCampaignDeliverables = async (guildId: string, campaignId: string) => {
  const response = await api.get(`/api/business/${guildId}/campaigns/${campaignId}/deliverables`);
  return response.data;
};

export const createCampaignDeliverable = async (guildId: string, campaignId: string, payload: any) => {
  const response = await api.post(`/api/business/${guildId}/campaigns/${campaignId}/deliverables`, payload);
  return response.data;
};

export const updateCampaignDeliverable = async (guildId: string, deliverableId: string, payload: any) => {
  const response = await api.patch(`/api/business/${guildId}/deliverables/${deliverableId}`, payload);
  return response.data;
};

export const fetchBusinessLinks = async (guildId: string, params: { activeOnly?: boolean } = {}) => {
  const response = await api.get(`/api/business/${guildId}/links`, { params });
  return response.data;
};

export const createBusinessLink = async (guildId: string, payload: any) => {
  const response = await api.post(`/api/business/${guildId}/links`, payload);
  return response.data;
};

export const updateBusinessLink = async (guildId: string, linkId: string, payload: any) => {
  const response = await api.patch(`/api/business/${guildId}/links/${linkId}`, payload);
  return response.data;
};

export const addBusinessLinkManualConversion = async (guildId: string, linkId: string, payload: any) => {
  const response = await api.post(`/api/business/${guildId}/links/${linkId}/conversions/manual`, payload);
  return response.data;
};

export const fetchBusinessPayouts = async (guildId: string, params: { periodMonth?: string; status?: string } = {}) => {
  const response = await api.get(`/api/business/${guildId}/payouts`, { params });
  return response.data;
};

export const createBusinessPayout = async (guildId: string, payload: any) => {
  const response = await api.post(`/api/business/${guildId}/payouts`, payload);
  return response.data;
};

export const updateBusinessPayout = async (guildId: string, entryId: string, payload: any) => {
  const response = await api.patch(`/api/business/${guildId}/payouts/${entryId}`, payload);
  return response.data;
};

export const fetchBusinessReports = async (guildId: string) => {
  const response = await api.get(`/api/business/${guildId}/reports`);
  return response.data;
};

export const updateBusinessReportSettings = async (
  guildId: string,
  payload: {
    weeklyReportEnabled?: boolean;
    weeklyReportDmUserId?: string | null;
    weeklyReportDayOfWeek?: number;
    weeklyReportHourUtc?: number;
  }
) => {
  const response = await api.post(`/api/business/${guildId}/reports/settings`, payload);
  return response.data;
};

export const sendBusinessReportNow = async (guildId: string) => {
  const response = await api.post(`/api/business/${guildId}/reports/send`);
  return response.data;
};

// Automation Tasks
export const fetchAutoTasks = async (guildId: string) => {
  const response = await api.get(`/api/automation/${guildId}`);
  return response.data;
};

export const createAutoTask = async (guildId: string, data: {
  name: string;
  channelId: string;
  messageContent: string;
  cronExpression: string;
  timezone?: string;
  enabled?: boolean;
}) => {
  const response = await api.post(`/api/automation/${guildId}`, data);
  return response.data;
};

export const updateAutoTask = async (guildId: string, taskId: string, data: {
  name?: string;
  channelId?: string;
  messageContent?: string;
  cronExpression?: string;
  timezone?: string;
  enabled?: boolean;
}) => {
  const response = await api.put(`/api/automation/${guildId}/${taskId}`, data);
  return response.data;
};

export const deleteAutoTask = async (guildId: string, taskId: string) => {
  const response = await api.delete(`/api/automation/${guildId}/${taskId}`);
  return response.data;
};

export const toggleAutoTask = async (guildId: string, taskId: string) => {
  const response = await api.patch(`/api/automation/${guildId}/${taskId}/toggle`);
  return response.data;
};

export const testAutoTask = async (guildId: string, taskId: string) => {
  const response = await api.post(`/api/automation/${guildId}/${taskId}/test`);
  return response.data;
};

export const previewAutoPost = async (guildId: string, data: {
  taskType: string;
  aiConfig: {
    systemPrompt?: string;
    topic?: string;
    contextDetails?: string;
    tone?: string;
    targetRoleId?: string;
    maxResponseLength?: number;
    replyEnabled?: boolean;
  };
}) => {
  const response = await api.post(`/api/automation/${guildId}/preview`, data);
  return response.data;
};

export default api;
