import { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import InfoPopover from '@/components/InfoPopover';
import { 
  Sparkles, 
  Trash2, 
  Archive, 
  Bot, 
  ShieldAlert,
  CheckCircle,
  RefreshCw,
  Search,
  MessageSquare
} from 'lucide-react';
import { scanMaintenance, executeMaintenance } from '@/utils/api';
import { motion } from 'framer-motion';

export default function Maintenance() {
  const [scanning, setScanning] = useState(false);
  const [data, setData] = useState<any>(null);
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('threads');
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [processing, setProcessing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = useCallback(async (guildId: string) => {
    setLoading(true);
    setScanning(true);
    try {
      const result = await scanMaintenance(guildId);
      setData(result);
    } catch (error) {
      console.error('Scan failed:', error);
    } finally {
      setScanning(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (savedGuildId) {
      setSelectedGuildId(savedGuildId);
      loadData(savedGuildId);
    }
    
    const handleGuildChange = (e: any) => {
      const guildId = e.detail?.guildId;
      if (guildId) {
        setSelectedGuildId(guildId);
        loadData(guildId);
      }
    };
    
    window.addEventListener('guildChanged', handleGuildChange);
    return () => window.removeEventListener('guildChanged', handleGuildChange);
  }, [loadData]);

  const handleToggleItem = (id: string) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedItems(newSelected);
  };

  const handleSelectAll = (items: any[]) => {
    if (selectedItems.size === items.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(items.map(i => i.id)));
    }
  };

  const handleExecute = async (action: string) => {
    if (!selectedGuildId || selectedItems.size === 0) return;
    if (!confirm(`Are you sure you want to ${action.replace('_', ' ')} for ${selectedItems.size} items?`)) return;

    setProcessing(true);
    try {
      await executeMaintenance(selectedGuildId, action, Array.from(selectedItems));
      setSelectedItems(new Set());
      await loadData(selectedGuildId);
    } catch (error) {
      console.error('Execution failed:', error);
      alert('Failed to execute maintenance action');
    } finally {
      setProcessing(false);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getActiveItems = () => {
    switch(activeTab) {
      case 'threads': return data?.inactiveThreads || [];
      case 'roles': return data?.unusedRoles || [];
      case 'bots': return data?.bots || [];
      default: return [];
    }
  };

  const activeItems = getActiveItems().filter((item: any) => {
    const searchLower = searchQuery.toLowerCase();
    return (item.name || item.username || '').toLowerCase().includes(searchLower);
  });

  return (
    <DashboardLayout>
      <Head>
        <title>Server Maintenance - Saya</title>
      </Head>

      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold flex items-center gap-3 dark:text-white">
              <div className="p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg">
                <Sparkles className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
              </div>
              Server Maintenance
            </h1>
            <p className="text-gray-500 dark:text-gray-400 max-w-2xl text-lg">
              Optimize your server by cleaning up inactive threads, removing unused roles, and managing bots.
            </p>
          </div>
          <button
            onClick={() => selectedGuildId && loadData(selectedGuildId)}
            disabled={scanning || loading}
            className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            <RefreshCw className={`w-5 h-5 ${scanning ? 'animate-spin' : ''}`} />
            {scanning ? 'Scanning Server...' : 'Rescan Server'}
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {/* Inactive Threads Card */}
          <motion.div 
            whileHover={{ y: -4 }}
            onClick={() => setActiveTab('threads')}
            className={`relative overflow-hidden p-4 sm:p-6 rounded-2xl border cursor-pointer transition-all duration-200 group ${
              activeTab === 'threads' 
                ? 'bg-white dark:bg-gray-800 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xl' 
                : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-700'
            }`}
          >
            <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
              <Archive className="w-24 h-24 text-blue-500" />
            </div>
            
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                <Archive className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <span className="text-3xl font-bold dark:text-white tracking-tight">
                {data?.inactiveThreads?.length || 0}
              </span>
            </div>
            
            <div className="relative z-10">
              <div className="flex items-center mb-1">
                <h3 className="font-semibold text-gray-900 dark:text-white text-lg">Inactive Threads</h3>
                <InfoPopover 
                  title="Inactive Threads" 
                  description="Public threads that haven't had any messages for more than 30 days. Archiving them helps keep your channel list clean." 
                />
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Threads with no activity for 30+ days
              </p>
            </div>
          </motion.div>

          {/* Unused Roles Card */}
          <motion.div 
            whileHover={{ y: -4 }}
            onClick={() => setActiveTab('roles')}
            className={`relative overflow-hidden p-4 sm:p-6 rounded-2xl border cursor-pointer transition-all duration-200 group ${
              activeTab === 'roles' 
                ? 'bg-white dark:bg-gray-800 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xl' 
                : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-700'
            }`}
          >
            <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
              <ShieldAlert className="w-24 h-24 text-purple-500" />
            </div>

            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-xl">
                <ShieldAlert className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <span className="text-3xl font-bold dark:text-white tracking-tight">
                {data?.unusedRoles?.length || 0}
              </span>
            </div>
            
            <div className="relative z-10">
              <div className="flex items-center mb-1">
                <h3 className="font-semibold text-gray-900 dark:text-white text-lg">Unused Roles</h3>
                <InfoPopover 
                  title="Unused Roles" 
                  description="Roles that are currently not assigned to any member in the server. Removing them reduces clutter in your role settings." 
                />
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Roles assigned to 0 members
              </p>
            </div>
          </motion.div>

          {/* Bots Detected Card */}
          <motion.div 
            whileHover={{ y: -4 }}
            onClick={() => setActiveTab('bots')}
            className={`relative overflow-hidden p-4 sm:p-6 rounded-2xl border cursor-pointer transition-all duration-200 group ${
              activeTab === 'bots' 
                ? 'bg-white dark:bg-gray-800 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xl' 
                : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-700'
            }`}
          >
            <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
              <Bot className="w-24 h-24 text-orange-500" />
            </div>

            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className="p-3 bg-orange-50 dark:bg-orange-900/20 rounded-xl">
                <Bot className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
              <span className="text-3xl font-bold dark:text-white tracking-tight">
                {data?.bots?.length || 0}
              </span>
            </div>
            
            <div className="relative z-10">
              <div className="flex items-center mb-1">
                <h3 className="font-semibold text-gray-900 dark:text-white text-lg">Bots Detected</h3>
                <InfoPopover 
                  title="Bots Detected" 
                  description="A list of all bots currently in your server. Review them periodically to ensure you only have trusted applications." 
                />
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Review bots for potential cleanup
              </p>
            </div>
          </motion.div>
        </div>

        {/* Action Area */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
          {/* Toolbar */}
          <div className="p-4 sm:p-6 border-b border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row justify-between items-center gap-4 bg-gray-50/50 dark:bg-gray-800/50 backdrop-blur-sm">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full sm:w-auto">
              <h2 className="text-xl font-bold capitalize dark:text-white flex items-center gap-2 whitespace-nowrap">
                {activeTab === 'threads' ? (
                  <>
                    <Archive className="w-5 h-5 text-blue-500" />
                    Inactive Threads
                  </>
                ) : activeTab === 'roles' ? (
                  <>
                    <ShieldAlert className="w-5 h-5 text-purple-500" />
                    Unused Roles
                  </>
                ) : (
                  <>
                    <Bot className="w-5 h-5 text-orange-500" />
                    Server Bots
                  </>
                )}
              </h2>
              {selectedItems.size > 0 && (
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/30 px-3 py-1 rounded-full border border-indigo-200 dark:border-indigo-800 whitespace-nowrap">
                  {selectedItems.size} SELECTED
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                />
              </div>
              
              {activeTab === 'threads' && (
                <button
                  onClick={() => handleExecute('archive_threads')}
                  disabled={selectedItems.size === 0 || processing}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-blue-500/20 font-medium"
                >
                  <Archive className="w-4 h-4" />
                  Archive Selected
                </button>
              )}
              {activeTab === 'roles' && (
                <button
                  onClick={() => handleExecute('delete_roles')}
                  disabled={selectedItems.size === 0 || processing}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-red-500/20 font-medium"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Selected
                </button>
              )}
            </div>
          </div>

          {/* List Content */}
          <div className="overflow-x-auto min-h-[400px]">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-[400px] space-y-4">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-500 border-t-transparent"></div>
                <p className="text-gray-500 dark:text-gray-400 animate-pulse">Scanning server contents...</p>
              </div>
            ) : activeItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[400px] text-center p-8">
                <div className="w-20 h-20 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mb-6">
                  <CheckCircle className="w-10 h-10 text-green-500" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Everything looks clean!</h3>
                <p className="text-gray-500 dark:text-gray-400 max-w-md">
                  {activeTab === 'threads' && "No inactive threads found older than 30 days."}
                  {activeTab === 'roles' && "All roles are currently assigned to at least one member."}
                  {activeTab === 'bots' && "No bots found (which is strange... is the bot in the server?)."}
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
                    <th className="p-3 sm:p-5 w-16">
                      {activeTab !== 'bots' && (
                        <input 
                          type="checkbox" 
                          className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          checked={selectedItems.size > 0 && selectedItems.size === activeItems.length}
                          onChange={() => handleSelectAll(activeItems)}
                        />
                      )}
                    </th>
                    <th className="p-3 sm:p-5 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Name</th>
                    <th className="p-3 sm:p-5 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Details</th>
                    <th className="p-3 sm:p-5 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      {activeTab === 'threads' ? 'Last Activity' : activeTab === 'roles' ? 'Created Date' : 'Joined Date'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {activeItems.map((item: any) => (
                    <tr 
                      key={item.id} 
                      className={`group transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/30 ${
                        selectedItems.has(item.id) ? 'bg-indigo-50/50 dark:bg-indigo-900/10' : ''
                      }`}
                    >
                      <td className="p-3 sm:p-5">
                        {activeTab !== 'bots' && (
                          <input 
                            type="checkbox" 
                            className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            checked={selectedItems.has(item.id)}
                            onChange={() => handleToggleItem(item.id)}
                          />
                        )}
                      </td>
                      <td className="p-3 sm:p-5">
                        <div className="flex items-center gap-3">
                          {activeTab === 'roles' && (
                            <div className="w-4 h-4 rounded-full shadow-sm ring-1 ring-black/5 dark:ring-white/10" style={{ backgroundColor: item.color }} />
                          )}
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {activeTab === 'threads' ? '#' : ''}{item.name || item.username}
                          </span>
                        </div>
                      </td>
                      <td className="p-3 sm:p-5">
                        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                          {activeTab === 'threads' && (
                            <>
                              <MessageSquare className="w-4 h-4 text-gray-400" />
                              {item.messageCount} messages
                            </>
                          )}
                          {activeTab === 'roles' && (
                            <span className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded text-xs font-medium">
                              0 members
                            </span>
                          )}
                          {activeTab === 'bots' && (
                            <span className="px-2 py-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded text-xs font-medium">
                              {item.roles} roles
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3 sm:p-5 text-sm text-gray-500 dark:text-gray-400 font-mono">
                        {formatDate(item.lastActivity || item.createdTimestamp || item.joinedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
