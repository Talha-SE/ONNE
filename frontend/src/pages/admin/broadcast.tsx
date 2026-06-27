import { useState, useMemo, useEffect } from 'react';
import AdminLayout from '../../components/AdminLayout';
import Modal from '../../components/Modal';
import { sendAdminBroadcast, fetchAdminServers } from '../../utils/api';
import { 
  Megaphone, 
  Send, 
  AlertTriangle, 
  ShieldAlert, 
  Sparkles, 
  Globe, 
  Settings, 
  ShieldCheck, 
  Trophy,
  Eye,
  Type,
  Server,
  CheckCircle2,
  Circle,
  Search,
  Filter,
  Hash,
  MessageSquare
} from 'lucide-react';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

const TEMPLATES = [
  {
    id: 'maintenance',
    name: 'Maintenance',
    icon: Settings,
    color: 'text-amber-500',
    bgColor: 'bg-amber-500/10',
    description: 'Alert users about upcoming downtime.',
    content: '**[System Maintenance]**\n\nScheduled maintenance will occur on **[Date]** at **[Time]**. Some services may be unavailable for approximately **[Duration]**. We apologize for the inconvenience and appreciate your patience.'
  },
  {
    id: 'feature',
    name: 'New Feature',
    icon: Sparkles,
    color: 'text-blue-500',
    bgColor: 'bg-blue-500/10',
    description: 'Announce a new capability or update.',
    content: '**[New Feature Release]**\n\nWe\'ve just launched **[Feature Name]**! Ã°Å¸Å¡â‚¬\n\nYou can now **[Brief Description]**, helping you manage your server more efficiently. Check it out now in your dashboard!\n\n*Saya Team*'
  },
  {
    id: 'security',
    name: 'Security Alert',
    icon: ShieldCheck,
    color: 'text-red-500',
    bgColor: 'bg-red-500/10',
    description: 'Urgent security-related updates.',
    content: '**[Urgent: Security Update]**\n\nA critical security patch has been deployed to all clusters. Please ensure your server permissions are reviewed to prevent unauthorized access. \n\nSee our documentation for more details on recommended configurations.'
  },
  {
    id: 'milestone',
    name: 'Milestone',
    icon: Trophy,
    color: 'text-violet-500',
    bgColor: 'bg-violet-500/10',
    description: 'Celebrate community achievements.',
    content: '**[Community Milestone Reached!]** Ã°Å¸Ââ€ \n\nSaya has officially reached **[Number]** servers! \n\nThank you to our amazing community for the continued trust and support. We have massive updates coming soon to celebrate this journey together!'
  }
];

export default function AdminBroadcast() {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  
  // New state for server selection
  const [servers, setServers] = useState<any[]>([]);
  const [loadingServers, setLoadingServers] = useState(true);
  const [selectedServers, setSelectedServers] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [broadcastType, setBroadcastType] = useState<'all' | 'selected'>('all');
  const [deliveryType, setDeliveryType] = useState<'channel' | 'dm'>('channel');

  useEffect(() => {
    const loadServers = async () => {
      try {
        const data = await fetchAdminServers();
        setServers(data);
      } catch (error) {
        toast.error('Failed to load servers');
      } finally {
        setLoadingServers(false);
      }
    };
    loadServers();
  }, []);

  const filteredServers = useMemo(() => {
    return servers.filter(server => 
      server.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      server.guildId.includes(searchQuery)
    );
  }, [servers, searchQuery]);

  const toggleServer = (guildId: string) => {
    setSelectedServers(prev => 
      prev.includes(guildId) 
        ? prev.filter(id => id !== guildId)
        : [...prev, guildId]
    );
  };

  const handleSendRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    if (broadcastType === 'selected' && selectedServers.length === 0) {
      toast.error('Please select at least one server');
      return;
    }
    setIsModalOpen(true);
  };

  const applyTemplate = (template: any) => {
    setSelectedTemplate(template.id);
    setMessage(template.content);
    toast.success(`${template.name} template applied`);
  };

  const handleConfirmBroadcast = async () => {
    setSending(true);
    const targetCount = broadcastType === 'all' ? 'all' : selectedServers.length;
    const toastId = toast.loading(`Initiating broadcast to ${targetCount} server(s)...`);

    try {
      const data = await sendAdminBroadcast(
        message, 
        broadcastType === 'selected' ? selectedServers : undefined,
        deliveryType
      );
      toast.success(data.message || 'Broadcast delivered successfully!', { id: toastId });
      setMessage('');
      setSelectedTemplate(null);
      if (broadcastType === 'selected') setSelectedServers([]);
    } catch (error) {
      toast.error('Failed to deliver broadcast. Check system logs.', { id: toastId });
      console.error(error);
    } finally {
      setSending(false);
      setIsModalOpen(false);
    }
  };

  const formattedPreview = useMemo(() => {
    if (!message) return null;

    function escapeHtml(text: string) {
      return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    return escapeHtml(message)
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-black">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="italic">$1</em>')
      .replace(/\n/g, '<br />');
  }, [message]);

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 sm:mb-8">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <h1 className="text-2xl sm:text-4xl font-black text-foreground mb-1 sm:mb-2 flex items-center space-x-3">
            <Megaphone className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
            <span>Broadcast</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground flex items-center">
            <Globe className="w-3.5 h-3.5 mr-2 text-primary" />
            Publish announcements to your server clusters.
          </p>
        </motion.div>
      </div>

      {/* Templates Row - Always Visible */}
      <div className="mb-8">
        <div className="flex items-center space-x-2 mb-4 px-2">
          <Type className="w-4 h-4 text-primary" />
          <h2 className="text-xs font-black uppercase tracking-widest text-muted-foreground">Quick Templates</h2>
        </div>
        <div className="flex overflow-x-auto pb-4 gap-4 no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
          {TEMPLATES.map((template) => (
            <motion.button
              key={template.id}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => applyTemplate(template)}
              className={`flex-shrink-0 w-64 p-4 rounded-2xl border transition-all text-left relative overflow-hidden ${
                selectedTemplate === template.id 
                  ? 'bg-primary/10 border-primary shadow-lg shadow-primary/10' 
                  : 'bg-card/50 hover:bg-card border-border/50 hover:border-primary/30'
              }`}
            >
              <div className={`p-2 rounded-xl mb-3 w-fit ${template.bgColor} ${template.color}`}>
                <template.icon className="w-4 h-4" />
              </div>
              <h3 className="font-black text-foreground text-sm">{template.name}</h3>
              <p className="text-[10px] text-muted-foreground font-medium line-clamp-2 mt-1">
                {template.description}
              </p>
            </motion.button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Server Selection */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-card/50 border border-border/50 rounded-3xl p-4 sm:p-6 shadow-xl backdrop-blur-sm">
            <div className="flex items-center space-x-2 mb-6 px-2">
              <Filter className="w-4 h-4 text-primary" />
              <h2 className="text-xs font-black uppercase tracking-widest text-muted-foreground">Target Audience</h2>
            </div>
            
            <div className="grid grid-cols-2 gap-2 mb-6">
              <button
                onClick={() => setBroadcastType('all')}
                className={`flex items-center justify-center space-x-2 py-3 rounded-2xl border transition-all font-bold text-xs ${
                  broadcastType === 'all' 
                    ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20' 
                    : 'bg-muted/50 border-transparent text-muted-foreground hover:bg-muted'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>All</span>
              </button>
              <button
                onClick={() => setBroadcastType('selected')}
                className={`flex items-center justify-center space-x-2 py-3 rounded-2xl border transition-all font-bold text-xs ${
                  broadcastType === 'selected' 
                    ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20' 
                    : 'bg-muted/50 border-transparent text-muted-foreground hover:bg-muted'
                }`}
              >
                <Server className="w-3.5 h-3.5" />
                <span>Selected</span>
              </button>
            </div>

            <div className="flex items-center space-x-2 mb-4 px-2 pt-2 border-t border-border/50">
              <Megaphone className="w-4 h-4 text-primary" />
              <h2 className="text-xs font-black uppercase tracking-widest text-muted-foreground">Delivery Method</h2>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-6">
              <button
                onClick={() => setDeliveryType('channel')}
                className={`flex items-center justify-center space-x-2 py-3 rounded-2xl border transition-all font-bold text-xs ${
                  deliveryType === 'channel' 
                    ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20' 
                    : 'bg-muted/50 border-transparent text-muted-foreground hover:bg-muted'
                }`}
              >
                <Hash className="w-3.5 h-3.5" />
                <span>Channel</span>
              </button>
              <button
                onClick={() => setDeliveryType('dm')}
                className={`flex items-center justify-center space-x-2 py-3 rounded-2xl border transition-all font-bold text-xs ${
                  deliveryType === 'dm' 
                    ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20' 
                    : 'bg-muted/50 border-transparent text-muted-foreground hover:bg-muted'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Private</span>
              </button>
            </div>

            <AnimatePresence>
              {broadcastType === 'selected' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-4 overflow-hidden"
                >
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search servers..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-background border border-border/50 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:ring-2 ring-primary/20 transition-all outline-none"
                    />
                  </div>
                  
                  <div className="max-h-[400px] overflow-y-auto custom-scrollbar space-y-1 pr-2">
                    {loadingServers ? (
                      <div className="py-8 text-center space-y-2">
                        <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
                        <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Syncing...</p>
                      </div>
                    ) : filteredServers.map((server) => (
                      <button
                        key={server.guildId}
                        onClick={() => toggleServer(server.guildId)}
                        className={`w-full flex items-center justify-between p-3 rounded-xl transition-all group ${
                          selectedServers.includes(server.guildId)
                            ? 'bg-primary/10 text-primary'
                            : 'hover:bg-muted/50 text-foreground'
                        }`}
                      >
                        <div className="flex items-center space-x-3 min-w-0">
                          {server.icon ? (
                            <img src={server.icon} alt="" className="w-8 h-8 rounded-lg" />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center font-black text-[10px]">
                              {server.name.charAt(0)}
                            </div>
                          )}
                          <div className="text-left min-w-0">
                            <p className="text-xs font-black truncate">{server.name}</p>
                            <p className="text-[10px] font-bold text-muted-foreground opacity-60">{server.memberCount} members</p>
                          </div>
                        </div>
                        {selectedServers.includes(server.guildId) ? (
                          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 flex-shrink-0 opacity-20" />
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-border/50">
                    <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      {selectedServers.length} selected
                    </span>
                    <button
                      onClick={() => setSelectedServers([])}
                      className="text-[10px] font-black uppercase tracking-widest text-primary hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {broadcastType === 'all' && (
              <div className="py-8 text-center bg-muted/20 rounded-2xl border border-dashed border-border/50">
                <Globe className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-20" />
                <p className="text-xs font-bold text-muted-foreground">Broadcasting to all cSayacted servers</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Editor */}
        <div className="lg:col-span-8">
          <div className="bg-white dark:bg-card/50 border border-border/50 rounded-3xl shadow-sm hover:shadow-md transition-shadow duration-500 overflow-hidden backdrop-blur-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 sm:px-6 py-4 border-b border-border/50 bg-muted/20 gap-4">
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowPreview(false)}
                  className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                    !showPreview ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-muted-foreground hover:bg-muted'
                  }`}
                >
                  Editor
                </button>
                <button
                  onClick={() => setShowPreview(true)}
                  className={`flex items-center px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                    showPreview ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-muted-foreground hover:bg-muted'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 mr-2" />
                  Preview
                </button>
              </div>
              
              <div className={`text-[10px] font-bold px-3 py-1 rounded-full border w-fit ${
                message.length > 1800 ? 'bg-red-500/10 text-red-500 border-red-500/20' : 'bg-primary/10 text-primary border-primary/20'
              }`}>
                {message.length} / 2000
              </div>
            </div>

            <div className="p-4 sm:p-8">
              <AnimatePresence mode="wait">
                {!showPreview ? (
                  <motion.form
                    key="editor"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onSubmit={handleSendRequest}
                  >
                    <textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      maxLength={2000}
                      className="w-full h-[300px] sm:h-[400px] bg-transparent border-none p-0 text-foreground placeholder-muted-foreground focus:ring-0 transition-all resize-none font-medium text-base sm:text-lg leading-relaxed custom-scrollbar"
                      placeholder="Type your message or select a template..."
                      required
                    />

                    <div className="flex flex-col sm:flex-row items-center justify-between pt-6 border-t border-border/50 gap-4">
                      <div className="flex items-center space-x-2 text-muted-foreground">
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest">
                          {deliveryType === 'dm' ? 'Sending DMs to ' : 'Sending to '}
                          {broadcastType === 'all' ? 'all servers' : `${selectedServers.length} servers`}
                        </span>
                      </div>

                      <button
                        type="submit"
                        disabled={sending || !message.trim() || (broadcastType === 'selected' && selectedServers.length === 0)}
                        className="w-full sm:w-auto group flex items-center justify-center px-8 py-3.5 bg-primary text-white rounded-2xl font-black text-sm transition-all disabled:opacity-50 shadow-xl shadow-primary/30 hover:shadow-primary/40 active:scale-95"
                      >
                        <Send className={`w-4 h-4 mr-2.5 ${sending ? 'animate-ping' : ''}`} />
                        <span>{sending ? 'Dispatching...' : 'Execute Broadcast'}</span>
                      </button>
                    </div>
                  </motion.form>
                ) : (
                  <motion.div
                    key="preview"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="h-[365px] sm:h-[465px] flex flex-col"
                  >
                    <div className="flex-1 bg-muted/30 rounded-2xl border border-border/50 p-4 sm:p-8 overflow-y-auto custom-scrollbar">
                      <div className="max-w-2xl mx-auto bg-[#313338] rounded-lg p-4 shadow-xl">
                        <div className="flex items-start space-x-4">
                          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white flex-shrink-0">
                            <ShieldAlert className="w-6 h-6" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2 mb-1">
                              <span className="font-bold text-white text-sm">Saya</span>
                              <span className="bg-[#5865f2] text-white text-[10px] px-1 rounded font-medium uppercase">Bot</span>
                            </div>
                            <div 
                              className="text-gray-200 text-sm whitespace-pre-wrap break-words prose prose-invert prose-sm max-w-none"
                              dangerouslySetInnerHTML={{ __html: formattedPreview || '' }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConfirm={handleConfirmBroadcast}
        title={
          deliveryType === 'dm' 
            ? (broadcastType === 'all' ? "Global Private Dispatch" : "Targeted Private Dispatch")
            : (broadcastType === 'all' ? "Global Dispatch Confirmation" : "Targeted Dispatch Confirmation")
        }
        variant="info"
        confirmText="Confirm & Send"
        description={
          deliveryType === 'dm'
            ? (broadcastType === 'all' 
                ? "This will send a Private Message to the owners of ALL cSayacted servers." 
                : `This will send a Private Message to the owners of ${selectedServers.length} selected server(s).`)
            : (broadcastType === 'all' 
                ? "This will instantly broadcast your message to ALL cSayacted servers. This action cannot be revoked."
                : `This will broadcast your message to ${selectedServers.length} selected server(s).`)
        }
      >
        <div className="mt-4 p-6 bg-[#313338] rounded-2xl border border-white/5 max-h-60 overflow-y-auto custom-scrollbar shadow-inner">
          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white flex-shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-1">
                <span className="font-bold text-white text-xs">Saya System</span>
                <span className="text-[10px] text-[#949ba4]">Preview Mode</span>
              </div>
              <p 
                className="text-[#dbdee1] text-xs italic leading-relaxed whitespace-pre-wrap"
                dangerouslySetInnerHTML={{ __html: formattedPreview || '' }}
              />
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

