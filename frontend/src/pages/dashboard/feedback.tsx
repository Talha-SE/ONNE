import { useState, useEffect } from 'react';
import Head from 'next/head';
import DashboardLayout from '@/components/DashboardLayout';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageSquarePlus, 
  Send, 
  History, 
  CheckCircle2, 
  Loader2, 
  Lightbulb, 
  Bug, 
  MessageSquare,
  Clock,
  Upload,
  X,
  Image as ImageIcon
} from 'lucide-react';
import { submitFeedback, fetchUserFeedback } from '@/utils/api';
import toast from 'react-hot-toast';

export default function FeedbackPage() {
  const [activeTab, setActiveTab] = useState<'new' | 'history'>('new');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [userFeedback, setUserFeedback] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    type: 'feature_request',
    title: '',
    description: '',
    priority: 'medium',
    category: 'general'
  });
  const [attachment, setAttachment] = useState<string | null>(null);

  const [user, setUser] = useState<any>(null);

  const handleFile = (file: File) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Invalid file type. Only JPG, PNG, GIF, and WEBP are allowed.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast.error('File size too large. Max 5MB allowed.');
        return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setAttachment(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    if (e.clipboardData.files && e.clipboardData.files[0]) {
      handleFile(e.clipboardData.files[0]);
    }
  };

  // Global paste handler
  useEffect(() => {
      const handleGlobalPaste = (e: ClipboardEvent) => {
          if (e.clipboardData?.files && e.clipboardData.files[0]) {
              handleFile(e.clipboardData.files[0]);
          }
      };
      window.addEventListener('paste', handleGlobalPaste);
      return () => window.removeEventListener('paste', handleGlobalPaste);
  }, []);

  useEffect(() => {
    // Decode user from token or get from localStorage
    // This is a simplified approach. Ideally use a context or proper auth hook.
    const token = localStorage.getItem('onne_token');
    if (token) {
      try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        setUser(JSON.parse(jsonPayload));
      } catch (e) {
        console.error('Error parsing token', e);
      }
    }
  }, []);

  const loadHistory = async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const data = await fetchUserFeedback(user.id);
      setUserFeedback(data);
    } catch (error) {
      console.error('Failed to load history', error);
      toast.error('Failed to load feedback history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'history') {
      loadHistory();
    }
  }, [activeTab, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('You must be logged in to submit feedback');
      return;
    }

    if (!attachment) {
      toast.error('Please upload an image (screenshot or reference) to continue.');
      return;
    }

    setSubmitting(true);
    try {
      await submitFeedback({
        ...formData,
        userId: user.id,
        userTag: user.username, // Assuming token has username
        guildId: 'global', // Or specific guild if context allows
        attachment
      });
      toast.success('Feedback submitted successfully!');
      setFormData({
        type: 'feature_request',
        title: '',
        description: '',
        priority: 'medium',
        category: 'general'
      });
      setAttachment(null);
      setActiveTab('history');
    } catch (error) {
      console.error('Submit error', error);
      toast.error('Failed to submit feedback');
    } finally {
      setSubmitting(false);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'feature_request': return <Lightbulb className="w-4 h-4 text-amber-500" />;
      case 'bug_report': return <Bug className="w-4 h-4 text-red-500" />;
      default: return <MessageSquare className="w-4 h-4 text-blue-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'in_progress': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'rejected': return 'bg-red-500/10 text-red-500 border-red-500/20';
      default: return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
    }
  };

  return (
    <DashboardLayout>
      <Head>
        <title>Feedback & Requests | Onne</title>
      </Head>

      <div className="p-6 max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-foreground tracking-tight mb-2">
              Feedback & Requests
            </h1>
            <p className="text-muted-foreground">
              Help us improve Onne by sharing your ideas or reporting issues.
            </p>
          </div>
          
          <div className="flex bg-card border border-border/50 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('new')}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                activeTab === 'new' 
                  ? 'bg-primary text-primary-foreground shadow-md' 
                  : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4" />
                <span>Submit New</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                activeTab === 'history' 
                  ? 'bg-primary text-primary-foreground shadow-md' 
                  : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              <div className="flex items-center gap-2">
                <History className="w-4 h-4" />
                <span>My History</span>
              </div>
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'new' ? (
            <motion.div
              key="new"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-8"
            >
              {/* Form Section */}
              <div className="lg:col-span-2">
                <div className="bg-card border border-border/50 rounded-3xl p-8 shadow-sm">
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-foreground">Type</label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { id: 'feature_request', icon: Lightbulb, label: 'Feature' },
                            { id: 'bug_report', icon: Bug, label: 'Bug' },
                            { id: 'feedback', icon: MessageSquare, label: 'General' }
                          ].map((type) => (
                            <button
                              key={type.id}
                              type="button"
                              onClick={() => setFormData({ ...formData, type: type.id })}
                              className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${
                                formData.type === type.id
                                  ? 'border-primary bg-primary/5 text-primary'
                                  : 'border-border/50 hover:border-primary/50 text-muted-foreground'
                              }`}
                            >
                              <type.icon className="w-5 h-5 mb-1" />
                              <span className="text-xs font-bold">{type.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-bold text-foreground">Priority</label>
                        <select
                          value={formData.priority}
                          onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                          className="w-full bg-background border border-border/50 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                        >
                          <option value="low">Low Priority</option>
                          <option value="medium">Medium Priority</option>
                          <option value="high">High Priority</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-bold text-foreground">Title</label>
                      <input
                        type="text"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        placeholder="Brief summary of your request..."
                        className="w-full bg-background border border-border/50 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                        required
                        maxLength={100}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-bold text-foreground">Category</label>
                      <select
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="w-full bg-background border border-border/50 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                      >
                        <option value="general">General</option>
                        <option value="dashboard">Dashboard</option>
                        <option value="moderation">Moderation</option>
                        <option value="analytics">Analytics</option>
                        <option value="automation">Automation</option>
                        <option value="other">Other</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-bold text-foreground">Description</label>
                      <textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Describe your idea or issue in detail..."
                        className="w-full bg-background border border-border/50 rounded-xl px-4 py-3 text-sm h-40 resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
                        required
                        maxLength={2000}
                      />
                      <div className="text-right text-xs text-muted-foreground">
                        {formData.description.length}/2000
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-bold text-foreground">
                        Attachment <span className="text-red-500">*</span>
                        <span className="text-xs font-normal text-muted-foreground ml-2">(Drag & drop, paste, or click to upload)</span>
                      </label>
                      
                      {!attachment ? (
                        <div 
                          className="border-2 border-dashed border-border/50 rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-muted/50 transition-all hover:border-primary/50 group"
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={handleDrop}
                          onClick={() => document.getElementById('file-upload')?.click()}
                        >
                          <input 
                            id="file-upload" 
                            type="file" 
                            accept="image/png, image/jpeg, image/gif, image/webp" 
                            className="hidden" 
                            onChange={(e) => e.target.files && handleFile(e.target.files[0])}
                          />
                          <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-4 group-hover:bg-primary/10 transition-colors">
                            <Upload className="w-6 h-6 text-muted-foreground group-hover:text-primary" />
                          </div>
                          <p className="text-sm font-bold text-foreground mb-1">Click to upload or drag and drop</p>
                          <p className="text-xs text-muted-foreground">PNG, JPG, GIF, WEBP (Max 5MB)</p>
                        </div>
                      ) : (
                        <div className="relative rounded-xl overflow-hidden border border-border/50 group">
                          <img src={attachment} alt="Preview" className="w-full h-48 object-cover" />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                             <button
                                type="button"
                                onClick={() => setAttachment(null)}
                                className="p-2 bg-red-500 rounded-full text-white hover:bg-red-600 transition-colors"
                             >
                               <X className="w-5 h-5" />
                             </button>
                          </div>
                          <div className="absolute top-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded-md flex items-center gap-1">
                             <ImageIcon className="w-3 h-3" />
                             Image Attached
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-4">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Sending...
                          </>
                        ) : (
                          <>
                            <Send className="w-5 h-5" />
                            Submit Request
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              {/* Sidebar Info */}
              <div className="space-y-6">
                <div className="bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 rounded-3xl p-6">
                  <div className="w-12 h-12 bg-indigo-500/20 rounded-2xl flex items-center justify-center mb-4 text-indigo-500">
                    <Lightbulb className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-black text-foreground mb-2">How we handle requests</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    We review every submission carefully. Feature requests are prioritized based on community demand and our roadmap. Bug reports are investigated immediately.
                  </p>
                </div>

                <div className="bg-card border border-border/50 rounded-3xl p-6">
                  <h3 className="font-bold text-foreground mb-4 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    Guidelines
                  </h3>
                  <ul className="space-y-3 text-sm text-muted-foreground">
                    <li className="flex gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                      Be specific and provide examples
                    </li>
                    <li className="flex gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                      Check if a similar request exists
                    </li>
                    <li className="flex gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                      One topic per submission
                    </li>
                    <li className="flex gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                      Keep it respectful and constructive
                    </li>
                  </ul>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              {loading ? (
                <div className="flex justify-center py-20">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : userFeedback.length === 0 ? (
                <div className="text-center py-20 bg-card border border-border/50 rounded-3xl">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4 text-muted-foreground">
                    <MessageSquarePlus className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-foreground mb-2">No feedback yet</h3>
                  <p className="text-muted-foreground mb-6">You haven't submitted any feedback or requests yet.</p>
                  <button
                    onClick={() => setActiveTab('new')}
                    className="px-6 py-2 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-all"
                  >
                    Submit First Request
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {userFeedback.map((item) => (
                    <motion.div
                      key={item._id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-card border border-border/50 rounded-2xl p-6 hover:border-primary/30 transition-all group"
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <div className={`p-3 rounded-xl ${
                            item.type === 'feature_request' ? 'bg-amber-500/10 text-amber-500' :
                            item.type === 'bug_report' ? 'bg-red-500/10 text-red-500' :
                            'bg-blue-500/10 text-blue-500'
                          }`}>
                            {getTypeIcon(item.type)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-bold text-foreground text-lg">{item.title}</h3>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${getStatusColor(item.status)}`}>
                                {item.status.replace('_', ' ')}
                              </span>
                            </div>
                            <p className="text-muted-foreground text-sm leading-relaxed mb-3">
                              {item.description}
                            </p>
                            
                            {item.adminResponse && (
                              <div className="mt-4 bg-muted/30 border border-border/50 rounded-xl p-4 text-sm relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-1 h-full bg-primary/50" />
                                <div className="flex items-center gap-2 mb-2 text-xs font-bold uppercase tracking-widest text-primary">
                                  <MessageSquare className="w-3 h-3" />
                                  Admin Response
                                </div>
                                <p className="text-foreground leading-relaxed">{item.adminResponse}</p>
                              </div>
                            )}

                            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground font-medium mt-3">
                              <span className="flex items-center gap-1" title={`Created on ${new Date(item.createdAt).toLocaleString()}`}>
                                <Clock className="w-3 h-3" />
                                Submitted {new Date(item.createdAt).toLocaleDateString()}
                              </span>
                              {item.updatedAt && item.updatedAt !== item.createdAt && (
                                <span className="flex items-center gap-1 text-primary/80" title={`Last updated on ${new Date(item.updatedAt).toLocaleString()}`}>
                                  <History className="w-3 h-3" />
                                  Updated {new Date(item.updatedAt).toLocaleDateString()}
                                </span>
                              )}
                              <span className="px-2 py-0.5 bg-muted rounded-md uppercase tracking-wider text-[10px]">
                                {item.category}
                              </span>
                              <span className="px-2 py-0.5 bg-muted rounded-md uppercase tracking-wider text-[10px]">
                                {item.priority} priority
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
}
