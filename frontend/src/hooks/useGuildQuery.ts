import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchGuildSettings,
  updateGuildSettings,
  fetchGuildStats,
  fetchGuild,
  fetchHealthReport,
  fetchGuildChannels,
  fetchGuildRoles,
  fetchEntitlements,
  fetchTranslationSettings,
  fetchMaintenanceSettings,
  fetchCleanupSettings,
  fetchBirthdays,
  fetchAutoTasks,
  fetchTicketPanels,
  fetchPolls,
  fetchRoleRules,
  fetchBrandingSettings,
  fetchLevelSettings,
} from '@/utils/api';

export function useGuildQuery(guildId: string | null | undefined) {
  const queryClient = useQueryClient();

  const settings = useQuery({
    queryKey: ['guildSettings', guildId],
    queryFn: () => fetchGuildSettings(guildId!),
    enabled: !!guildId,
    staleTime: 30_000,
    gcTime: 60_000,
  });

  const updateSettings = useMutation({
    mutationFn: (updates: any) => updateGuildSettings(guildId!, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guildSettings', guildId] });
    },
  });

  const stats = useQuery({
    queryKey: ['guildStats', guildId],
    queryFn: () => fetchGuildStats(guildId!),
    enabled: !!guildId,
    staleTime: 60_000,
    gcTime: 120_000,
  });

  const guild = useQuery({
    queryKey: ['guild', guildId],
    queryFn: () => fetchGuild(guildId!),
    enabled: !!guildId,
    staleTime: 60_000,
    gcTime: 120_000,
  });

  const healthReport = useQuery({
    queryKey: ['healthReport', guildId],
    queryFn: () => fetchHealthReport(guildId!),
    enabled: !!guildId,
    staleTime: 120_000,
    gcTime: 300_000,
  });

  const channels = useQuery({
    queryKey: ['guildChannels', guildId],
    queryFn: () => fetchGuildChannels(guildId!),
    enabled: !!guildId,
    staleTime: 60_000,
    gcTime: 120_000,
  });

  const roles = useQuery({
    queryKey: ['guildRoles', guildId],
    queryFn: () => fetchGuildRoles(guildId!),
    enabled: !!guildId,
    staleTime: 60_000,
    gcTime: 120_000,
  });

  const entitlements = useQuery({
    queryKey: ['entitlements', guildId],
    queryFn: () => fetchEntitlements(guildId!),
    enabled: !!guildId,
    staleTime: 30_000,
    gcTime: 60_000,
  });

  const translationSettings = useQuery({
    queryKey: ['translationSettings', guildId],
    queryFn: () => fetchTranslationSettings(guildId!),
    enabled: !!guildId,
    staleTime: 30_000,
    gcTime: 60_000,
  });

  const maintenanceSettings = useQuery({
    queryKey: ['maintenanceSettings', guildId],
    queryFn: () => fetchMaintenanceSettings(guildId!),
    enabled: !!guildId,
    staleTime: 30_000,
    gcTime: 60_000,
  });

  const cleanupSettings = useQuery({
    queryKey: ['cleanupSettings', guildId],
    queryFn: () => fetchCleanupSettings(guildId!),
    enabled: !!guildId,
    staleTime: 30_000,
    gcTime: 60_000,
  });

  const levelSettings = useQuery({
    queryKey: ['levelSettings', guildId],
    queryFn: () => fetchLevelSettings(guildId!),
    enabled: !!guildId,
    staleTime: 30_000,
    gcTime: 60_000,
  });

  const birthdays = useQuery({
    queryKey: ['birthdays', guildId],
    queryFn: () => fetchBirthdays(guildId!),
    enabled: !!guildId,
    staleTime: 30_000,
    gcTime: 60_000,
  });

  const autoTasks = useQuery({
    queryKey: ['autoTasks', guildId],
    queryFn: () => fetchAutoTasks(guildId!),
    enabled: !!guildId,
    staleTime: 30_000,
    gcTime: 60_000,
  });

  const ticketPanels = useQuery({
    queryKey: ['ticketPanels', guildId],
    queryFn: () => fetchTicketPanels(guildId!),
    enabled: !!guildId,
    staleTime: 30_000,
    gcTime: 60_000,
  });

  const polls = useQuery({
    queryKey: ['polls', guildId],
    queryFn: () => fetchPolls(guildId!),
    enabled: !!guildId,
    staleTime: 30_000,
    gcTime: 60_000,
  });

  const roleRules = useQuery({
    queryKey: ['roleRules', guildId],
    queryFn: () => fetchRoleRules(guildId!),
    enabled: !!guildId,
    staleTime: 30_000,
    gcTime: 60_000,
  });

  const branding = useQuery({
    queryKey: ['branding', guildId],
    queryFn: () => fetchBrandingSettings(guildId!),
    enabled: !!guildId,
    staleTime: 30_000,
    gcTime: 60_000,
  });

  return {
    settings,
    updateSettings,
    stats,
    guild,
    healthReport,
    channels,
    roles,
    entitlements,
    translationSettings,
    maintenanceSettings,
    cleanupSettings,
    levelSettings,
    birthdays,
    autoTasks,
    ticketPanels,
    polls,
    roleRules,
    branding,
    queryClient,
  };
}
