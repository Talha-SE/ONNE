import { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import LoadingScreen from '@/components/LoadingScreen';
import { fetchGuildMembers, kickMember, banMember, unbanMember } from '@/utils/api';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Users, 
  UserX, 
  UserMinus, 
  Calendar, 
  Copy, 
  Bot,
  AlertTriangle,
  UserCheck
} from 'lucide-react';

export default function Members() {
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'members' | 'bots' | 'banned' | 'kicked'>('all');
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 1 });
  
  // Action Modal State
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [actionType, setActionType] = useState<'kick' | 'ban' | 'unban' | null>(null);
  const [reason, setReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const loadMembers = useCallback(async (page = 1, searchQuery = '', filterType: 'all' | 'members' | 'bots' | 'banned' | 'kicked' = 'all') => {
    const savedGuildId = localStorage.getItem('onne_selected_guild');
    if (!savedGuildId) return;

    setLoading(true);
    try {
      const data = await fetchGuildMembers(savedGuildId, { 
        page, 
        limit: 20, 
        search: searchQuery,
        type: filterType
      });
      setMembers(data.members);
      setPagination(data.pagination);
    } catch (error) {
      console.error('Error loading members:', error);
      toast.error('Failed to load members');
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load and guild change listener
  useEffect(() => {
    loadMembers(1, '', filter);
    
    const handleGuildChange = () => loadMembers(1, '', filter);
    window.addEventListener('guildChanged', handleGuildChange);
    return () => window.removeEventListener('guildChanged', handleGuildChange);
  }, [loadMembers, filter]); // Added filter dependency

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      loadMembers(1, search, filter);
    }, 500);
    return () => clearTimeout(timer);
  }, [search, filter, loadMembers]); // Added filter dependency

  const handleAction = async () => {
    if (!selectedMember || !actionType) return;
    
    const savedGuildId = localStorage.getItem('onne_selected_guild');
    if (!savedGuildId) return;

    setProcessing(true);
    try {
      if (actionType === 'kick') {
        await kickMember(savedGuildId, selectedMember.id, reason);
        toast.success(`Kicked ${selectedMember.username}`);
      } else if (actionType === 'ban') {
        await banMember(savedGuildId, selectedMember.id, reason);
        toast.success(`Banned ${selectedMember.username}`);
      } else if (actionType === 'unban') {
        await unbanMember(savedGuildId, selectedMember.id);
        toast.success(`Unbanned ${selectedMember.username}`);
      }
      
      // Close modal and refresh list
      setActionType(null);
      setSelectedMember(null);
      setReason('');
      loadMembers(pagination.page, search, filter);
    } catch (error: any) {
      console.error(`Error ${actionType}ing member:`, error);
      toast.error(error.response?.data?.error || `Failed to ${actionType} member`);
    } finally {
      setProcessing(false);
    }
  };

  const copyId = (id: string) => {
    navigator.clipboard.writeText(id);
    toast.success('ID copied to clipboard');
  };

  if (loading && members.length === 0) return <LoadingScreen />;

  return (
    <DashboardLayout>
      <Head>
        <title>Members & Bots | ServerIQ</title>
      </Head>

      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Users className="w-6 h-6 text-indigo-500" />
              Members & Bots
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
              Manage your server members and bots efficiently
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
            <div className="flex overflow-x-auto max-w-full bg-white dark:bg-white/5 p-1 rounded-xl border border-gray-200 dark:border-white/10">
              <button
                onClick={() => setFilter('all')}
                className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-all whitespace-nowrap ${
                  filter === 'all' 
                    ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30' 
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilter('members')}
                className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-all whitespace-nowrap ${
                  filter === 'members' 
                    ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30' 
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Members
              </button>
              <button
                onClick={() => setFilter('bots')}
                className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-all whitespace-nowrap ${
                  filter === 'bots' 
                    ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30' 
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Bots
              </button>
              <button
                onClick={() => setFilter('banned')}
                className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-all whitespace-nowrap ${
                  filter === 'banned' 
                    ? 'bg-red-500 text-white shadow-lg shadow-red-500/30' 
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Banned
              </button>
              <button
                onClick={() => setFilter('kicked')}
                className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-all whitespace-nowrap ${
                  filter === 'kicked' 
                    ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30' 
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Kicked
              </button>
            </div>

            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search members..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 pr-4 py-2 w-full bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all text-sm"
              />
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            <div className="bg-white dark:bg-white/5 p-4 rounded-xl border border-gray-200 dark:border-white/10 flex items-center gap-4">
                <div className="p-3 bg-indigo-500/10 rounded-lg">
                    <Users className="w-6 h-6 text-indigo-500" />
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Total Members</p>
                    <p className="text-xl font-bold text-gray-900 dark:text-white">{pagination.total}</p>
                </div>
            </div>
            {/* We could calculate bots count if backend returned it separately, or just show list info */}
        </div>

        {/* Members List */}
        <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 dark:bg-white/5 border-b border-gray-200 dark:border-white/10">
                  <th className="px-4 sm:px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">User</th>
                  <th className="px-4 sm:px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">{filter === 'banned' ? 'Reason' : filter === 'kicked' ? 'Reason' : 'Roles'}</th>
                  <th className="px-4 sm:px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">{filter === 'banned' ? 'Status' : filter === 'kicked' ? 'Kicked By' : 'Joined'}</th>
                  <th className="px-4 sm:px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-white/5">
                {members.map((member) => (
                  <tr key={member.id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group">
                    <td className="px-4 sm:px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <img 
                            src={member.avatar || `https://ui-avatars.com/api/?name=${member.username}&background=random`} 
                            alt={member.username} 
                            className="w-10 h-10 rounded-full object-cover"
                          />
                          {member.isBot && (
                            <div className="absolute -bottom-1 -right-1 bg-blue-500 text-white text-[10px] px-1.5 rounded-full flex items-center gap-0.5 border-2 border-white dark:border-[#1e293b]">
                              <Bot className="w-3 h-3" />
                              Bot
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-900 dark:text-white">
                              {member.username}
                            </span>
                            {member.discriminator !== '0' && (
                                <span className="text-xs text-gray-400">#{member.discriminator}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <span className="font-mono">{member.id}</span>
                            <button 
                              onClick={() => copyId(member.id)}
                              className="opacity-0 group-hover:opacity-100 transition-opacity hover:text-indigo-500"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 sm:px-6 py-4">
                      {filter === 'banned' ? (
                        <div className="text-sm text-gray-500 dark:text-gray-400 max-w-xs truncate" title={member.banReason}>
                          {member.banReason || 'No reason provided'}
                        </div>
                      ) : filter === 'kicked' ? (
                        <div className="text-sm text-gray-500 dark:text-gray-400 max-w-xs truncate" title={member.kickReason}>
                            {member.kickReason || 'No reason provided'}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {member.roles.slice(0, 3).map((role: any) => (
                            <span 
                              key={role.id}
                              className="px-2 py-0.5 rounded text-xs font-medium bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-white/5"
                              style={{ color: role.color !== '#000000' ? role.color : undefined }}
                            >
                              {role.name}
                            </span>
                          ))}
                          {member.roles.length > 3 && (
                            <span className="px-2 py-0.5 rounded text-xs font-medium bg-gray-100 dark:bg-white/10 text-gray-500">
                              +{member.roles.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-4 sm:px-6 py-4">
                      {filter === 'banned' ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-500/10 dark:text-red-400">
                          Banned
                        </span>
                      ) : filter === 'kicked' ? (
                        <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-2 text-sm text-gray-500">
                                <span className="font-medium text-gray-700 dark:text-gray-300">{member.kickedBy?.username || 'Unknown'}</span>
                            </div>
                            <div className="text-xs text-gray-400">
                                {new Date(member.kickedAt).toLocaleDateString()}
                            </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <Calendar className="w-4 h-4" />
                          {new Date(member.joinedAt).toLocaleDateString()}
                        </div>
                      )}
                    </td>
                    <td className="px-4 sm:px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {filter === 'banned' ? (
                          <button 
                            onClick={() => {
                              setSelectedMember(member);
                              setActionType('unban');
                            }}
                            className="p-2 text-green-600 hover:bg-green-50 dark:hover:bg-green-500/10 rounded-lg transition-colors"
                            title="Unban Member"
                          >
                            <UserCheck className="w-4 h-4" />
                          </button>
                        ) : filter === 'kicked' ? (
                             <span className="text-xs text-gray-400 italic">No actions available</span>
                        ) : (
                          <>
                            <button 
                              onClick={() => {
                                setSelectedMember(member);
                                setActionType('kick');
                              }}
                              className="p-2 text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-500/10 rounded-lg transition-colors"
                              title="Kick Member"
                            >
                              <UserMinus className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => {
                                setSelectedMember(member);
                                setActionType('ban');
                              }}
                              className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                              title="Ban Member"
                            >
                              <UserX className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                
                {members.length === 0 && !loading && (
                  <tr>
                    <td colSpan={4} className="px-4 sm:px-6 py-12 text-center text-gray-500">
                      No members found matching your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          {/* Pagination */}
          <div className="px-4 sm:px-6 py-4 border-t border-gray-200 dark:border-white/10 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Showing {(pagination.page - 1) * pagination.limit + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} members
            </p>
            <div className="flex gap-2">
              <button
                disabled={pagination.page === 1}
                onClick={() => loadMembers(pagination.page - 1, search)}
                className="px-3 py-1 text-sm border border-gray-200 dark:border-white/10 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Previous
              </button>
              <button
                disabled={pagination.page === pagination.pages}
                onClick={() => loadMembers(pagination.page + 1, search)}
                className="px-3 py-1 text-sm border border-gray-200 dark:border-white/10 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Action Modal */}
      <AnimatePresence>
        {actionType && selectedMember && (
          <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!processing) {
                  setActionType(null);
                  setSelectedMember(null);
                  setReason('');
                }
              }}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white dark:bg-[#1e293b] rounded-2xl p-4 sm:p-6 w-full max-w-md shadow-2xl border border-gray-200 dark:border-white/10"
            >
              <div className="flex items-center gap-4 mb-6">
                <div className={`p-3 rounded-full ${
                  actionType === 'kick' ? 'bg-yellow-100 text-yellow-600' : 
                  actionType === 'unban' ? 'bg-green-100 text-green-600' : 
                  'bg-red-100 text-red-600'
                }`}>
                  {actionType === 'unban' ? <UserCheck className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white capitalize">
                    {actionType} Member
                  </h3>
                  <p className="text-sm text-gray-500">
                    Are you sure you want to {actionType} <span className="font-semibold text-gray-900 dark:text-white">{selectedMember.username}</span>?
                    {actionType !== 'unban' && ' This action cannot be undone immediately.'}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {actionType !== 'unban' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Reason (Optional)
                    </label>
                    <textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder={`Why are you ${actionType}ing this member?`}
                      className="w-full px-4 py-2 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none h-24 text-sm"
                    />
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => {
                      setActionType(null);
                      setSelectedMember(null);
                      setReason('');
                    }}
                    disabled={processing}
                    className="flex-1 px-4 py-2 border border-gray-200 dark:border-white/10 rounded-xl hover:bg-gray-50 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300 font-medium transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAction}
                    disabled={processing}
                    className={`flex-1 px-4 py-2 rounded-xl text-white font-medium shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
                      actionType === 'kick' 
                        ? 'bg-yellow-600 hover:bg-yellow-700 shadow-yellow-500/20' :
                      actionType === 'unban'
                        ? 'bg-green-600 hover:bg-green-700 shadow-green-500/20'
                        : 'bg-red-600 hover:bg-red-700 shadow-red-500/20'
                    }`}
                  >
                    {processing ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        {actionType === 'kick' ? <UserMinus className="w-4 h-4" /> : 
                         actionType === 'unban' ? <UserCheck className="w-4 h-4" /> : 
                         <UserX className="w-4 h-4" />}
                        Confirm {actionType ? actionType.charAt(0).toUpperCase() + actionType.slice(1) : ''}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
}
