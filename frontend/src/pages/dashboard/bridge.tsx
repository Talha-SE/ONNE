import { useState, useEffect } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import { 
  Globe, 
  Users, 
  MessageSquare, 
  Shield, 
  Zap, 
  Calendar, 
  Clock, 
  Search,
  Plus,
  ArrowRight,
  CheckCircle2,
  X,
  Star,
  Cpu,
  Coins,
  BookOpen,
  ChevronRight,
  AlertTriangle,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

// --- API Utils ---
// Ideally these would be in a separate file, but for self-containment in this task:
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const getAuthHeaders = () => {
  const token = localStorage.getItem('onne_token');
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
};

// --- Components ---

export default function Bridge() {
  const [profile, setProfile] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Load initial state
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const guildId = localStorage.getItem('onne_selected_guild');
        if (!guildId) return;

        const res = await fetch(`${API_URL}/api/bridge/profile/${guildId}`, {
          headers: getAuthHeaders()
        });
        
        if (res.ok) {
          const data = await res.json();
          if (data.optedIn) {
            setProfile(data.profile);
            fetchEvents(guildId);
          } else {
            setProfile(null);
          }
        }
      } catch (error) {
        console.error('Failed to fetch bridge status', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStatus();
  }, [refreshTrigger]);

  const fetchEvents = async (guildId: string) => {
    try {
      const res = await fetch(`${API_URL}/api/bridge/events?guildId=${guildId}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        setEvents(data);
      }
    } catch (error) {
      console.error('Failed to fetch events', error);
    }
  };

  const handleOptInComplete = () => {
    setRefreshTrigger(prev => prev + 1);
    toast.success('Welcome to the Network!');
  };

  const handleEventCreated = () => {
    setShowCreateModal(false);
    setRefreshTrigger(prev => prev + 1);
    toast.success('Event published successfully!');
  };

  return (
    <DashboardLayout>
      <Head>
        <title>Cross-Server Bridge | ServerIQ</title>
      </Head>
      
      <div className="p-6 max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
              <Globe className="w-8 h-8 text-blue-500" />
              Cross-Server Bridge
            </h1>
            <p className="mt-2 text-gray-500 dark:text-gray-400 max-w-2xl">
              Connect with trusted communities to co-host events and grow together.
            </p>
          </div>
          {profile && (
             <button
             onClick={() => setShowCreateModal(true)}
             className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition-all shadow-lg shadow-blue-500/20"
           >
             <Plus className="w-5 h-5" />
             Create Event
           </button>
          )}
        </div>

        <AnimatePresence mode="wait">
          {loading ? (
             <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
             </div>
          ) : !profile ? (
            <OptInWizard onComplete={handleOptInComplete} />
          ) : (
            <DashboardView events={events} profile={profile} />
          )}
        </AnimatePresence>

        {showCreateModal && (
          <CreateEventModal onClose={() => setShowCreateModal(false)} onSuccess={handleEventCreated} />
        )}
      </div>
    </DashboardLayout>
  );
}

// --- Opt-In Wizard ---

function OptInWizard({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    category: 'Gaming',
    audienceSize: 'Small (< 100)',
    agreedToRules: false
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!formData.agreedToRules) return toast.error('You must agree to the safety rules.');
    
    setSubmitting(true);
    try {
      const guildId = localStorage.getItem('onne_selected_guild');
      // Mock guild name fetching if not in storage, but usually we have it. 
      // For now we assume the backend might fetch it or we send a placeholder if missing.
      const guildName = "My Server"; // Ideally fetched from context

      const res = await fetch(`${API_URL}/api/bridge/opt-in`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          guildId,
          guildName,
          ...formData
        })
      });

      if (res.ok) {
        onComplete();
      } else {
        toast.error('Failed to opt-in. Try again.');
      }
    } catch (error) {
      toast.error('Network error.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-2 gap-12 items-center">
      <div className="space-y-8">
        {/* Progress Steps */}
        <div className="flex items-center gap-4 text-sm font-medium text-gray-500 dark:text-gray-400">
          <span className={`${step >= 1 ? 'text-blue-500' : ''}`}>1. Concept</span>
          <ChevronRight className="w-4 h-4" />
          <span className={`${step >= 2 ? 'text-blue-500' : ''}`}>2. Profile</span>
          <ChevronRight className="w-4 h-4" />
          <span className={`${step >= 3 ? 'text-blue-500' : ''}`}>3. Safety</span>
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div 
              key="step1"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <h2 className="text-4xl font-bold text-gray-900 dark:text-white leading-tight">
                Stop being a <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-purple-500">Ghost Town</span>.
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-300">
                Join the Event Hub Network to co-host events. We automatically bridge channels so your members can mingle safely during events.
              </p>
              <div className="grid gap-4">
                {[
                  { icon: Users, title: "Pool Audiences", desc: "Combine members for massive events." },
                  { icon: MessageSquare, title: "Bridge Channels", desc: "Auto-deleting shared chat channels." },
                  { icon: Shield, title: "Verified Only", desc: "Strict moderation and anti-raid tools." }
                ].map((item, i) => (
                  <div key={i} className="flex gap-4 p-4 rounded-xl bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10">
                    <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 h-fit">
                      <item.icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">{item.title}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={() => setStep(2)} className="w-full sm:w-auto px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2">
                Get Started <ArrowRight className="w-5 h-5" />
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div 
              key="step2"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Tell us about your server</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2 dark:text-gray-300">Primary Category</label>
                  <div className="grid grid-cols-2 gap-3">
                    {['Gaming', 'Anime', 'Technology', 'Study', 'Crypto', 'Art'].map(cat => (
                      <button
                        key={cat}
                        onClick={() => setFormData({...formData, category: cat})}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          formData.category === cat 
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400' 
                            : 'border-gray-200 dark:border-white/10 hover:border-blue-300 dark:hover:border-blue-500/50'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 dark:text-gray-300">Audience Size</label>
                  <select 
                    value={formData.audienceSize}
                    onChange={(e) => setFormData({...formData, audienceSize: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                  >
                    <option>Small ({'<'} 100)</option>
                    <option>Medium (100-1000)</option>
                    <option>Large (1000-5000)</option>
                    <option>Massive (5000+)</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(1)} className="px-6 py-3 text-gray-500 hover:text-gray-700 font-medium">Back</button>
                <button onClick={() => setStep(3)} className="flex-1 px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all">
                  Next Step
                </button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div 
              key="step3"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Safety Agreement</h2>
              <div className="p-4 rounded-xl bg-orange-50 dark:bg-orange-500/10 border border-orange-100 dark:border-orange-500/20 text-orange-800 dark:text-orange-200 text-sm space-y-2">
                <p className="font-bold flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> Important</p>
                <p>Cross-server bridges temporarily link your community with others. To ensure safety, you must agree to:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Enforce common sense moderation rules.</li>
                  <li>Not tolerate raids or harassment.</li>
                  <li>Allow the Bridge Bot to manage the temporary channel.</li>
                </ul>
              </div>
              
              <label className="flex items-start gap-3 p-4 rounded-xl border border-gray-200 dark:border-white/10 cursor-pointer hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                <div className={`mt-1 w-5 h-5 rounded border flex items-center justify-center transition-colors ${formData.agreedToRules ? 'bg-blue-500 border-blue-500' : 'border-gray-400'}`}>
                  {formData.agreedToRules && <Check className="w-3 h-3 text-white" />}
                </div>
                <input 
                  type="checkbox" 
                  className="hidden" 
                  checked={formData.agreedToRules} 
                  onChange={(e) => setFormData({...formData, agreedToRules: e.target.checked})} 
                />
                <div>
                  <span className="font-medium text-gray-900 dark:text-white">I agree to the Network Safety Guidelines</span>
                  <p className="text-sm text-gray-500">We reserve the right to ban servers that violate these rules.</p>
                </div>
              </label>

              <div className="flex gap-3">
                <button onClick={() => setStep(2)} className="px-6 py-3 text-gray-500 hover:text-gray-700 font-medium">Back</button>
                <button 
                  onClick={handleSubmit} 
                  disabled={submitting || !formData.agreedToRules}
                  className="flex-1 px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {submitting ? 'Joining...' : 'Confirm & Join Network'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Visual Side */}
      <div className="relative hidden lg:block h-full min-h-[500px]">
        <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/20 to-purple-500/20 blur-3xl rounded-full" />
        <div className="relative h-full flex items-center justify-center">
           {/* Dynamic Illustration based on step */}
           <div className="bg-gray-900 rounded-2xl border border-white/10 shadow-2xl p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-6 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                </div>
                <div className="text-xs font-mono text-gray-500">bridge-preview</div>
              </div>
              <div className="space-y-4">
                 <div className="flex gap-3">
                   <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-xs text-white">S1</div>
                   <div className="bg-white/10 p-3 rounded-r-xl rounded-bl-xl text-sm text-gray-300">
                     <span className="text-xs text-indigo-400 block mb-1">Server A • Gamer123</span>
                     Anyone up for the tournament?
                   </div>
                 </div>
                 <div className="flex gap-3 flex-row-reverse">
                   <div className="w-8 h-8 rounded-full bg-pink-500 flex items-center justify-center text-xs text-white">S2</div>
                   <div className="bg-blue-600/20 p-3 rounded-l-xl rounded-br-xl text-sm text-gray-300">
                     <span className="text-xs text-pink-400 block mb-1 text-right">Server B • AnimeFan</span>
                     Yeah! Our squad is ready! 🚀
                   </div>
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}

// --- Dashboard View ---

function DashboardView({ events, profile }: { events: any[], profile: any }) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-8"
    >
      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Trust Score', value: `${profile.trustScore}%`, sub: 'High Reputation', icon: CheckCircle2, color: 'text-green-500' },
          { label: 'Events Hosted', value: profile.stats.eventsHosted, sub: 'Lifetime', icon: Calendar, color: 'text-purple-500' },
          { label: 'Network Reach', value: 'Active', sub: profile.category, icon: Globe, color: 'text-blue-500' },
        ].map((stat, i) => (
          <div key={i} className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 p-6 rounded-2xl">
             <div className="flex justify-between items-start">
               <div>
                 <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{stat.label}</p>
                 <h3 className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{stat.value}</h3>
                 <p className="text-xs text-gray-500 mt-1">{stat.sub}</p>
               </div>
               <div className={`p-3 rounded-xl bg-white/5 ${stat.color}`}>
                 <stat.icon className="w-6 h-6" />
               </div>
             </div>
          </div>
        ))}
      </div>

      {/* Discover Events */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Discover Network Events</h2>
          <div className="flex gap-2">
            <button className="p-2 rounded-lg bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/10 transition-colors">
              <Search className="w-5 h-5 text-gray-500" />
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.length > 0 ? (
            events.map((event) => (
              <EventCard key={event._id} event={event} />
            ))
          ) : (
            <div className="col-span-full py-12 text-center text-gray-500">
              No active events found. Be the first to host one!
            </div>
          )}
          
          {/* Create New Placeholder */}
          {/* <button className="group relative flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed border-gray-300 dark:border-white/10 hover:border-blue-500 dark:hover:border-blue-500/50 transition-all bg-transparent hover:bg-blue-50 dark:hover:bg-blue-500/5 h-full min-h-[200px]">
             <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
               <Plus className="w-6 h-6" />
             </div>
             <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Host an Event</h3>
          </button> */}
        </div>
      </div>
    </motion.div>
  );
}

function EventCard({ event }: { event: any }) {
  return (
    <div className="group bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl overflow-hidden hover:shadow-lg hover:shadow-blue-500/5 transition-all">
      <div className="h-32 bg-gradient-to-br from-gray-800 to-gray-900 relative p-4">
        <div className="absolute top-4 right-4 px-2 py-1 rounded-full bg-black/50 backdrop-blur text-xs font-medium text-white border border-white/10">
          {event.category}
        </div>
        <div className="absolute bottom-4 left-4">
           <h3 className="text-lg font-bold text-white group-hover:text-blue-400 transition-colors">{event.title}</h3>
           <p className="text-sm text-gray-400 flex items-center gap-1">
             Hosted by {event.hostGuildName}
           </p>
        </div>
      </div>
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
           <div className="flex items-center gap-2">
             <Users className="w-4 h-4" />
             <span>{event.currentParticipants} / {event.maxParticipants}</span>
           </div>
           <div className="flex items-center gap-2">
             <Clock className="w-4 h-4" />
             <span>{new Date(event.startTime).toLocaleDateString()}</span>
           </div>
        </div>
        
        <button className="w-full py-2 rounded-lg bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:bg-blue-50 dark:hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-200 dark:hover:border-blue-500/30 transition-all font-medium text-sm">
          Join Event
        </button>
      </div>
    </div>
  );
}

function CreateEventModal({ onClose, onSuccess }: { onClose: () => void, onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Gaming',
    maxParticipants: 50,
    startTime: '',
    durationMinutes: 60,
    createBridgeChannel: true
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const guildId = localStorage.getItem('onne_selected_guild');
      const guildName = "My Server"; // Should be dynamic

      const res = await fetch(`${API_URL}/api/bridge/events`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          guildId,
          guildName,
          ...formData,
          startTime: new Date(formData.startTime) // Ensure date format
        })
      });

      if (res.ok) {
        onSuccess();
      } else {
        toast.error('Failed to create event');
      }
    } catch (error) {
      toast.error('Error creating event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white dark:bg-[#1a1b1e] w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className="p-6 border-b border-gray-200 dark:border-white/10 flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Create Cross-Server Event</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
            <X className="w-6 h-6" />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto custom-scrollbar space-y-6 flex-1">
          {/* Form Fields */}
          <div className="space-y-4">
             <div>
               <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Event Title</label>
               <input 
                 type="text" 
                 className="w-full px-4 py-2 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 focus:ring-2 focus:ring-blue-500 outline-none transition-all dark:text-white" 
                 placeholder="e.g. Saturday Night Gaming"
                 value={formData.title}
                 onChange={(e) => setFormData({...formData, title: e.target.value})}
               />
             </div>
             
             <div className="grid grid-cols-2 gap-4">
               <div>
                 <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
                 <select 
                   className="w-full px-4 py-2 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 focus:ring-2 focus:ring-blue-500 outline-none transition-all text-gray-900 dark:text-white"
                   value={formData.category}
                   onChange={(e) => setFormData({...formData, category: e.target.value})}
                 >
                   <option>Gaming</option>
                   <option>Anime</option>
                   <option>Technology</option>
                   <option>Study</option>
                 </select>
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Max Participants</label>
                 <input 
                   type="number" 
                   className="w-full px-4 py-2 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 focus:ring-2 focus:ring-blue-500 outline-none transition-all dark:text-white" 
                   placeholder="50"
                   value={formData.maxParticipants}
                   onChange={(e) => setFormData({...formData, maxParticipants: parseInt(e.target.value)})}
                 />
               </div>
             </div>

             <div className="grid grid-cols-2 gap-4">
               <div>
                 <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Time</label>
                 <input 
                   type="datetime-local" 
                   className="w-full px-4 py-2 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 focus:ring-2 focus:ring-blue-500 outline-none transition-all dark:text-white" 
                   value={formData.startTime}
                   onChange={(e) => setFormData({...formData, startTime: e.target.value})}
                 />
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Duration (Minutes)</label>
                 <input 
                   type="number" 
                   className="w-full px-4 py-2 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 focus:ring-2 focus:ring-blue-500 outline-none transition-all dark:text-white" 
                   value={formData.durationMinutes}
                   onChange={(e) => setFormData({...formData, durationMinutes: parseInt(e.target.value)})}
                 />
               </div>
             </div>

             <div>
               <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
               <textarea 
                 rows={3} 
                 className="w-full px-4 py-2 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none dark:text-white" 
                 placeholder="Describe your event..."
                 value={formData.description}
                 onChange={(e) => setFormData({...formData, description: e.target.value})}
               ></textarea>
             </div>

             <div className="bg-blue-50 dark:bg-blue-500/10 p-4 rounded-xl border border-blue-100 dark:border-blue-500/20">
               <h4 className="text-sm font-bold text-blue-700 dark:text-blue-300 mb-2 flex items-center gap-2">
                 <Zap className="w-4 h-4" />
                 Smart Matching Active
               </h4>
               <p className="text-xs text-blue-600 dark:text-blue-400">
                 We will automatically suggest your event to similar servers with high engagement scores.
               </p>
             </div>

             <div className="flex items-start gap-3">
               <div className="mt-1">
                 <input 
                   type="checkbox" 
                   className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500" 
                   checked={formData.createBridgeChannel}
                   onChange={(e) => setFormData({...formData, createBridgeChannel: e.target.checked})}
                 />
               </div>
               <div>
                 <label className="text-sm font-medium text-gray-900 dark:text-white">Create Temporary Bridge Channel</label>
                 <p className="text-xs text-gray-500">Automatically creates a shared channel for all participants when the event starts.</p>
               </div>
             </div>
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 dark:border-white/10 flex justify-end gap-3 bg-gray-50 dark:bg-[#1a1b1e]">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5 font-medium transition-colors">
            Cancel
          </button>
          <button 
            onClick={handleSubmit} 
            disabled={loading}
            className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-lg shadow-blue-500/20 transition-all disabled:opacity-50"
          >
            {loading ? 'Publishing...' : 'Publish Event'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
