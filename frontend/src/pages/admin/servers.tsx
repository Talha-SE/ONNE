import { useState, useEffect, useMemo } from 'react';
import AdminLayout from '../../components/AdminLayout';
import Modal from '../../components/Modal';
import { fetchAdminServers, deleteAdminServer, fetchServerMembers } from '../../utils/api';
import { 
  Shield, 
  MessageSquare, 
  Sparkles, 
  Search, 
  Server, 
  Power, 
  Activity, 
  Users, 
  Info,
  Calendar,
  Hash,
  Crown,
  Database
} from 'lucide-react';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

export default function AdminServers() {
  const [servers, setServers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedServer, setSelectedServer] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  useEffect(() => {
    loadServers();
  }, []);

  const loadServers = async () => {
    try {
      const data = await fetchAdminServers();
      setServers(data);
    } catch (error) {
      toast.error('Failed to load servers');
      console.error('Failed to load servers', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredServers = useMemo(() => {
    return servers.filter(server => 
      server.guildId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      server.name?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [servers, searchQuery]);

  const handleDeleteConfirm = async () => {
    if (!selectedServer) return;

    setProcessingId(selectedServer.guildId);
    const toastId = toast.loading('Removing server...');
    try {
      await deleteAdminServer(selectedServer.guildId);
      setServers(servers.filter(s => s.guildId !== selectedServer.guildId));
      toast.success('Server removed and bot left successfully', { id: toastId });
    } catch (error) {
      toast.error('Failed to remove server', { id: toastId });
      console.error(error);
    } finally {
      setProcessingId(null);
      setSelectedServer(null);
      setIsDeleteModalOpen(false);
    }
  };

  const openDeleteModal = (server: any) => {
    setSelectedServer(server);
    setIsDeleteModalOpen(true);
  };

  const openDetailsModal = async (server: any) => {
    setSelectedServer(server);
    setIsDetailsModalOpen(true);
    setLoadingMembers(true);
    try {
      const memberData = await fetchServerMembers(server.guildId);
      setMembers(memberData);
    } catch (error) {
      toast.error('Failed to load server members');
    } finally {
      setLoadingMembers(false);
    }
  };

  const FeatureBadge = ({ enabled, icon: Icon, activeColor, label }: any) => (
    <div className={`flex flex-col items-center space-y-1 group/badge cursor-default`}>
      <div className={`p-2 rounded-xl transition-all duration-500 shadow-sm ${
        enabled 
          ? `${activeColor} bg-white dark:bg-card border-2 border-current shadow-lg group-hover/badge:scale-110` 
          : 'bg-muted/30 text-muted-foreground border-2 border-transparent group-hover/badge:bg-muted/50'
      }`}>
        <Icon className={`w-4 h-4 ${enabled ? 'animate-pulse-slow' : ''}`} />
      </div>
      <span className={`text-[10px] font-black uppercase tracking-widest transition-colors ${enabled ? 'text-foreground' : 'text-muted-foreground'}`}>
        {label}
      </span>
    </div>
  );

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-foreground mb-1 sm:mb-2 flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-primary/10">
              <Server className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
            </div>
            <span>Servers</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground font-medium">Manage bot instances and configurations globally.</p>
        </div>

        <div className="relative group max-w-sm w-full">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            placeholder="Search by Server Name or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-card/50 backdrop-blur-xl border border-border/50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground font-medium"
          />
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="grid grid-cols-1 gap-4 lg:hidden">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-card/50 border border-border/50 rounded-3xl p-6 animate-pulse space-y-4">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-muted rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              </div>
              <div className="flex justify-between pt-4">
                <div className="h-8 bg-muted rounded w-20" />
                <div className="h-8 bg-muted rounded w-20" />
              </div>
            </div>
          ))
        ) : filteredServers.length === 0 ? (
          <div className="bg-card/50 border border-border/50 rounded-3xl p-12 text-center">
             <Search className="w-10 h-10 text-muted-foreground mx-auto mb-4 opacity-20" />
             <p className="font-bold">No servers found</p>
          </div>
        ) : (
          filteredServers.map((server) => (
            <motion.div
              layout
              key={server.guildId}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card/50 backdrop-blur-xl border border-border/50 rounded-3xl p-5 space-y-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  {server.icon ? (
                    <img src={server.icon} alt="" className="w-12 h-12 rounded-2xl object-cover" />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary font-bold">
                      {server.name?.[0] || '?'}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="font-black text-foreground truncate">{server.name || 'Unknown'}</h3>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{server.memberCount} Members</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                   <button
                    onClick={() => openDetailsModal(server)}
                    className="p-2.5 bg-primary/10 text-primary rounded-xl"
                  >
                    <Info className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => openDeleteModal(server)}
                    className="p-2.5 bg-red-500/10 text-red-500 rounded-xl"
                  >
                    <Power className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 pt-2">
                <div className={`flex flex-col items-center p-2 rounded-2xl border ${server.welcomeEnabled ? 'bg-blue-500/5 border-blue-500/20 text-blue-500' : 'bg-muted/20 border-transparent text-muted-foreground'}`}>
                  <MessageSquare className="w-4 h-4 mb-1" />
                  <span className="text-[8px] font-black uppercase">Welcome</span>
                </div>
                <div className={`flex flex-col items-center p-2 rounded-2xl border ${server.aiWelcomeEnabled ? 'bg-violet-500/5 border-violet-500/20 text-violet-500' : 'bg-muted/20 border-transparent text-muted-foreground'}`}>
                  <Sparkles className="w-4 h-4 mb-1" />
                  <span className="text-[8px] font-black uppercase">AI</span>
                </div>
                <div className={`flex flex-col items-center p-2 rounded-2xl border ${server.moderation?.enabled ? 'bg-amber-500/5 border-amber-500/20 text-amber-500' : 'bg-muted/20 border-transparent text-muted-foreground'}`}>
                  <Shield className="w-4 h-4 mb-1" />
                  <span className="text-[8px] font-black uppercase">Shield</span>
                </div>
                <div className={`flex flex-col items-center p-2 rounded-2xl border ${server.backupCount > 0 ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-500' : 'bg-muted/20 border-transparent text-muted-foreground'}`}>
                  <Database className="w-4 h-4 mb-1" />
                  <span className="text-[8px] font-black uppercase">{server.backupCount || 0}</span>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Desktop Table View */}
      <div className="hidden lg:block bg-white dark:bg-card/50 backdrop-blur-xl rounded-3xl border border-border/50 overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-500">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-muted/30 border-b border-border/50">
                <th className="px-6 py-5 text-xs font-black text-muted-foreground uppercase tracking-widest">
                  <div className="flex items-center space-x-2">
                    <Shield className="w-3.5 h-3.5" />
                    <span>Server Info</span>
                  </div>
                </th>
                <th className="px-6 py-5 text-xs font-black text-muted-foreground uppercase tracking-widest text-center">Modules Status</th>
                <th className="px-6 py-5 text-xs font-black text-muted-foreground uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-6 py-6">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-muted rounded-2xl"></div>
                        <div className="space-y-2">
                          <div className="h-4 bg-muted rounded w-32"></div>
                          <div className="h-3 bg-muted rounded w-48"></div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex justify-center space-x-4">
                        <div className="h-12 bg-muted rounded w-12"></div>
                        <div className="h-12 bg-muted rounded w-12"></div>
                        <div className="h-12 bg-muted rounded w-12"></div>
                      </div>
                    </td>
                    <td className="px-6 py-6 text-right"><div className="h-10 bg-muted rounded w-10 ml-auto"></div></td>
                  </tr>
                ))
              ) : filteredServers.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center justify-center text-muted-foreground">
                      <div className="w-20 h-20 bg-muted/30 rounded-full flex items-center justify-center mb-4">
                        <Search className="w-10 h-10 opacity-20" />
                      </div>
                      <p className="text-xl font-bold text-foreground">No servers found</p>
                      <p className="text-sm">Try searching with a different name or ID</p>
                      <button 
                        onClick={() => setSearchQuery('')}
                        className="mt-4 px-6 py-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-xl font-bold transition-all"
                      >
                        Clear search
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                <AnimatePresence mode="popLayout">
                  {filteredServers.map((server, index) => (
                    <motion.tr
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: index * 0.05 }}
                      key={server.guildId} 
                      className="group hover:bg-primary/[0.03] transition-all duration-500 border-l-4 border-transparent hover:border-primary"
                    >
                      <td className="px-6 py-6">
                        <div className="flex items-center space-x-4">
                          <div className="relative group/avatar">
                            {server.icon ? (
                              <img src={server.icon} alt="" className="w-14 h-14 rounded-2xl object-cover ring-2 ring-border/50 group-hover:ring-primary/30 transition-all duration-500 group-hover/avatar:scale-110" />
                            ) : (
                              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/20 to-indigo-500/20 flex items-center justify-center text-primary font-bold text-xl ring-2 ring-border/50 group-hover/avatar:scale-110 transition-transform duration-500">
                                {server.name?.[0] || '?'}
                              </div>
                            )}
                            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 border-4 border-background rounded-full shadow-[0_0_10px_rgba(34,197,94,0.5)]" title="CSayacted" />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-black text-foreground text-lg truncate group-hover:text-primary transition-colors">{server.name || 'Unknown Server'}</span>
                            <div className="flex items-center space-x-3 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                              <span className="flex items-center">
                                <Users className="w-3 h-3 mr-1" />
                                {server.memberCount || 0} Members
                              </span>
                              <span className="w-1 h-1 bg-border rounded-full" />
                              <span className="font-mono flex items-center"><Hash className="w-3 h-3 mr-1" /> {server.guildId}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-6">
                        <div className="flex items-center justify-center space-x-6">
                          <FeatureBadge 
                            enabled={server.welcomeEnabled} 
                            icon={MessageSquare} 
                            activeColor="bg-blue-500/10 text-blue-500" 
                            label="Welcome"
                          />
                          <FeatureBadge 
                            enabled={server.aiWelcomeEnabled} 
                            icon={Sparkles} 
                            activeColor="bg-violet-500/10 text-violet-500" 
                            label="AI Module"
                          />
                          <FeatureBadge 
                            enabled={server.moderation?.enabled} 
                            icon={Shield} 
                            activeColor="bg-amber-500/10 text-amber-500" 
                            label="Shield"
                          />
                          <div className="flex flex-col items-center space-y-1 group/badge cursor-default">
                            <div className={`p-2 rounded-xl transition-all duration-500 shadow-sm ${
                              server.backupCount > 0
                                ? 'bg-emerald-500/10 text-emerald-500 bg-white dark:bg-card border-2 border-emerald-500 shadow-lg group-hover/badge:scale-110' 
                                : 'bg-muted/30 text-muted-foreground border-2 border-transparent group-hover/badge:bg-muted/50'
                            }`}>
                              <Database className="w-4 h-4" />
                            </div>
                            <span className={`text-[10px] font-black uppercase tracking-widest transition-colors ${server.backupCount > 0 ? 'text-emerald-500' : 'text-muted-foreground'}`}>
                              {server.backupCount || 0} BKP
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-6 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => openDetailsModal(server)}
                            className="p-3 text-muted-foreground hover:bg-primary/10 hover:text-primary rounded-2xl transition-all duration-300 active:scale-95 group/btn border border-border/50 hover:border-primary/20"
                            title="View Details"
                          >
                            <Info className="w-5 h-5 group-hover/btn:scale-110 transition-transform" />
                          </button>
                          <button
                            onClick={() => openDeleteModal(server)}
                            disabled={processingId === server.guildId}
                            className="p-3 text-red-500 hover:bg-red-500/10 rounded-2xl transition-all duration-300 disabled:opacity-50 active:scale-95 group/btn border border-transparent hover:border-red-500/20"
                            title="Force Leave Server"
                          >
                            <Power className={`w-5 h-5 transition-all duration-300 ${processingId === server.guildId ? 'animate-pulse scale-110' : 'group-hover/btn:scale-110'}`} />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Remove Server"
        variant="danger"
        confirmText="Remove Server"
        description="Are you sure you want to remove this server? The bot will leave the server and all local configurations will be permanently deleted."
      >
        <div className="p-4 bg-red-500/5 rounded-2xl border border-red-500/10 mb-4">
          <div className="flex items-center space-x-4">
            {selectedServer?.icon ? (
              <img src={selectedServer.icon} alt="" className="w-12 h-12 rounded-xl" />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center text-red-500">
                <Server className="w-6 h-6" />
              </div>
            )}
            <div className="flex flex-col">
              <span className="font-black text-foreground">{selectedServer?.name}</span>
              <span className="font-mono text-xs text-muted-foreground">{selectedServer?.guildId}</span>
            </div>
          </div>
        </div>
      </Modal>

      {/* Server Details Modal */}
      <Modal
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        title="Server Details"
        confirmText="Close"
        onConfirm={() => setIsDetailsModalOpen(false)}
      >
        <div className="space-y-6">
          {/* Header Info */}
          <div className="flex items-center space-x-6 p-4 bg-muted/30 rounded-3xl border border-border/50">
            {selectedServer?.icon ? (
              <img src={selectedServer.icon} alt="" className="w-20 h-20 rounded-2xl ring-4 ring-background" />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-indigo-500/20 flex items-center justify-center text-primary font-black text-3xl">
                {selectedServer?.name?.[0] || '?'}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h3 className="text-2xl font-black text-foreground truncate">{selectedServer?.name}</h3>
              <div className="flex flex-wrap gap-2 mt-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                  <Crown className="w-3 h-3 mr-1" /> Owner ID: {selectedServer?.ownerId}
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-green-500/10 text-green-500 border border-green-500/20">
                  <Activity className="w-3 h-3 mr-1" /> Active
                </span>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-card border border-border/50">
              <div className="flex items-center text-muted-foreground mb-1">
                <Users className="w-4 h-4 mr-2" />
                <span className="text-xs font-black uppercase tracking-widest">Members</span>
              </div>
              <p className="text-2xl font-black text-foreground">{selectedServer?.memberCount}</p>
            </div>
            <div className="p-4 rounded-2xl bg-card border border-border/50">
              <div className="flex items-center text-muted-foreground mb-1">
                <Calendar className="w-4 h-4 mr-2" />
                <span className="text-xs font-black uppercase tracking-widest">Joined At</span>
              </div>
              <p className="text-sm font-bold text-foreground">
                {selectedServer?.joinedAt ? new Date(selectedServer.joinedAt).toLocaleDateString() : 'Unknown'}
              </p>
            </div>
          </div>

          {/* Members List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-black text-muted-foreground uppercase tracking-widest flex items-center">
                <Users className="w-4 h-4 mr-2" />
                Member List
              </h4>
              {loadingMembers && <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />}
            </div>
            
            <div className="bg-card border border-border/50 rounded-2xl overflow-hidden max-h-60 overflow-y-auto custom-scrollbar">
              {loadingMembers ? (
                <div className="p-8 text-center text-muted-foreground">
                  <Activity className="w-8 h-8 animate-pulse mx-auto mb-2" />
                  <p className="font-bold">Fetching live member data...</p>
                </div>
              ) : members.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <p>No members found or failed to load.</p>
                </div>
              ) : (
                <div className="divide-y divide-border/30">
                  {members.map((member) => (
                    <div key={member.id} className="flex items-center justify-between p-3 hover:bg-muted/50 transition-colors">
                      <div className="flex items-center space-x-3">
                        <img src={member.avatar} alt="" className="w-9 h-9 rounded-xl ring-2 ring-border/30" />
                        <div className="flex flex-col">
                          <div className="flex items-center space-x-1">
                            <span className="font-bold text-sm text-foreground">{member.displayName}</span>
                            {member.isOwner && <Crown className="w-3 h-3 text-amber-500" />}
                            {member.isBot && <span className="text-[8px] bg-primary/10 text-primary px-1 rounded font-black uppercase">Bot</span>}
                          </div>
                          <span className="text-[10px] text-muted-foreground font-medium">@{member.username}</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1 justify-end max-w-[150px]">
                        {member.roles.slice(0, 2).map((role: any) => (
                          <span 
                            key={role.id} 
                            className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase"
                            style={{ backgroundColor: `${role.color}20`, color: role.color === '#000000' ? 'inherit' : role.color }}
                          >
                            {role.name}
                          </span>
                        ))}
                        {member.roles.length > 2 && (
                          <span className="text-[8px] font-bold text-muted-foreground">+{member.roles.length - 2}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </Modal>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(var(--primary), 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(var(--primary), 0.2);
        }
      `}</style>
    </AdminLayout>
  );
}
