import { useState, useEffect } from 'react';
import Head from 'next/head';
import AdminLayout from '@/components/AdminLayout';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Inbox, 
  Check, 
  X, 
  Clock, 
  Filter, 
  Loader2, 
  MessageSquare, 
  Bug,
  Lightbulb,
  Trash2,
  Image as ImageIcon,
  Download,
  ExternalLink
} from 'lucide-react';
import { fetchAllFeedback, updateFeedbackStatus, deleteFeedback } from '@/utils/api';
import toast from 'react-hot-toast';

export default function AdminFeedbackPage() {
  const [feedback, setFeedback] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [responseNote, setResponseNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

  const loadFeedback = async () => {
    setLoading(true);
    try {
      const filters: any = {};
      if (filterStatus !== 'all') filters.status = filterStatus;
      if (filterType !== 'all') filters.type = filterType;
      
      const data = await fetchAllFeedback(filters);
      setFeedback(data);
    } catch (error) {
      console.error('Failed to load feedback', error);
      toast.error('Failed to load feedback');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeedback();
  }, [filterStatus, filterType]);

  useEffect(() => {
    if (selectedItem) {
      setResponseNote(selectedItem.adminResponse || '');
    } else {
      setResponseNote('');
    }
  }, [selectedItem]);

  const handleStatusUpdate = async (id: string, status: string) => {
    setUpdatingStatus(status);
    try {
      await updateFeedbackStatus(id, status, responseNote);
      toast.success(`Status updated to ${status.replace('_', ' ')}`);
      await loadFeedback();
      setSelectedItem((prev: any) => ({ ...prev, status, adminResponse: responseNote }));
    } catch (error) {
      console.error('Update error', error);
      toast.error('Failed to update status');
    } finally {
      setUpdatingStatus(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this feedback?')) return;
    try {
      await deleteFeedback(id);
      toast.success('Feedback deleted');
      loadFeedback();
      if (selectedItem?._id === id) {
        setSelectedItem(null);
      }
    } catch (error) {
      console.error('Delete error', error);
      toast.error('Failed to delete feedback');
    }
  };

  const downloadAttachment = (base64Data: string, filename: string) => {
    const link = document.createElement('a');
    link.href = base64Data;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
    <AdminLayout>
      <Head>
        <title>Feedback Management | Saya Admin</title>
      </Head>

      <div className="p-6 max-w-7xl mx-auto h-[calc(100vh-80px)] flex flex-col">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 flex-shrink-0">
          <div>
            <h1 className="text-3xl font-black text-foreground tracking-tight flex items-center gap-3">
              <Inbox className="w-8 h-8 text-primary" />
              Feedback & Requests
            </h1>
            <p className="text-muted-foreground">
              Manage user feedback, feature requests, and bug reports.
            </p>
          </div>
          
          <div className="flex items-center gap-3 bg-card border border-border/50 p-1.5 rounded-xl shadow-sm">
            <div className="flex items-center gap-2 px-3 border-r border-border/50">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Filters</span>
            </div>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-transparent text-sm font-medium focus:outline-none text-foreground"
            >
              <option value="all">All Types</option>
              <option value="feature_request">Features</option>
              <option value="bug_report">Bugs</option>
              <option value="feedback">General</option>
            </select>
            <div className="w-px h-4 bg-border/50" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-transparent text-sm font-medium focus:outline-none text-foreground"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* List */}
          <div className="lg:col-span-1 bg-card/50 backdrop-blur-xl border border-border/50 rounded-3xl overflow-hidden flex flex-col">
            <div className="p-4 border-b border-border/50 bg-card/30">
              <h2 className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                Submissions ({feedback.length})
              </h2>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
              {loading ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : feedback.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  No feedback found
                </div>
              ) : (
                feedback.map((item) => (
                  <button
                    key={item._id}
                    onClick={() => setSelectedItem(item)}
                    className={`w-full text-left p-4 rounded-xl border transition-all group ${
                      selectedItem?._id === item._id
                        ? 'bg-primary/5 border-primary shadow-sm ring-1 ring-primary/20'
                        : 'bg-card border-border/50 hover:border-primary/30 hover:shadow-md'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className={`p-1.5 rounded-lg ${
                        item.type === 'feature_request' ? 'bg-amber-500/10 text-amber-500' :
                        item.type === 'bug_report' ? 'bg-red-500/10 text-red-500' :
                        'bg-blue-500/10 text-blue-500'
                      }`}>
                        {getTypeIcon(item.type)}
                      </div>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border ${getStatusColor(item.status)}`}>
                        {item.status.replace('_', ' ')}
                      </span>
                    </div>
                    <h3 className="font-bold text-foreground text-sm line-clamp-1 mb-1 group-hover:text-primary transition-colors">
                      {item.title}
                    </h3>
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground font-medium">
                      <span>{item.userTag}</span>
                      <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Detail View */}
          <div className="lg:col-span-2 bg-card border border-border/50 rounded-3xl p-8 overflow-y-auto shadow-sm relative">
            <AnimatePresence mode="wait">
              {selectedItem ? (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  key={selectedItem._id}
                  className="space-y-8"
                >
                {/* Actions Header */}
                <div className="flex items-center justify-between border-b border-border/50 pb-6">
                  <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-2xl ${
                      selectedItem.type === 'feature_request' ? 'bg-amber-500/10 text-amber-500' :
                      selectedItem.type === 'bug_report' ? 'bg-red-500/10 text-red-500' :
                      'bg-blue-500/10 text-blue-500'
                    }`}>
                      {getTypeIcon(selectedItem.type)}
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-foreground tracking-tight">
                        {selectedItem.type === 'feature_request' ? 'Feature Request' : 
                         selectedItem.type === 'bug_report' ? 'Bug Report' : 'Feedback'}
                      </h2>
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                        ID: {selectedItem._id}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDelete(selectedItem._id)}
                      className="p-2 text-red-500 hover:bg-red-500/10 rounded-xl transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Main Content */}
                <div className="space-y-6">
                  <div>
                    <h3 className="text-2xl font-bold text-foreground mb-4 leading-tight">
                      {selectedItem.title}
                    </h3>
                    <div className="bg-muted/30 p-6 rounded-2xl border border-border/50 text-foreground leading-relaxed whitespace-pre-wrap">
                      {selectedItem.description}
                    </div>
                  </div>

                  {selectedItem.attachment && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-primary" />
                        Attachment
                      </h4>
                      <div className="relative group rounded-xl overflow-hidden border border-border/50 bg-muted/20 w-full max-w-md">
                        <img 
                          src={selectedItem.attachment} 
                          alt="Attachment" 
                          className="w-full h-auto max-h-[300px] object-contain bg-black/5"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                          <button
                            onClick={() => {
                              const w = window.open("");
                              if (w) {
                                w.document.write(`<img src="${selectedItem.attachment}" style="max-width: 100%; height: auto;">`);
                                w.document.title = "Attachment Preview";
                              }
                            }}
                            className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-lg backdrop-blur-sm transition-colors"
                            title="Open Preview"
                          >
                            <ExternalLink className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => downloadAttachment(selectedItem.attachment, `attachment-${selectedItem._id}.png`)}
                            className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-lg backdrop-blur-sm transition-colors"
                            title="Download"
                          >
                            <Download className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Metadata Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-card border border-border/50 rounded-xl">
                      <div className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-1">User</div>
                      <div className="font-bold text-foreground">{selectedItem.userTag}</div>
                    </div>
                    <div className="p-4 bg-card border border-border/50 rounded-xl">
                      <div className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-1">Priority</div>
                      <div className={`font-bold capitalize ${
                        selectedItem.priority === 'high' ? 'text-red-500' : 
                        selectedItem.priority === 'medium' ? 'text-amber-500' : 
                        'text-green-500'
                      }`}>
                        {selectedItem.priority}
                      </div>
                    </div>
                    <div className="p-4 bg-card border border-border/50 rounded-xl">
                      <div className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-1">Category</div>
                      <div className="font-bold text-foreground capitalize">{selectedItem.category}</div>
                    </div>
                    <div className="p-4 bg-card border border-border/50 rounded-xl">
                      <div className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-1">Date</div>
                      <div className="font-bold text-foreground">
                        {new Date(selectedItem.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  {/* Status Control */}
                  <div className="border-t border-border/50 pt-6">
                    <h4 className="text-sm font-bold text-foreground mb-4">Admin Response & Status</h4>
                    
                    <div className="mb-4">
                      <label className="block text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2">
                        Response Note (Optional)
                      </label>
                      <textarea
                        value={responseNote}
                        onChange={(e) => setResponseNote(e.target.value)}
                        placeholder="Add a note for the user explaining the status change..."
                        className="w-full bg-muted/30 border border-border/50 rounded-xl p-3 text-sm focus:outline-none focus:border-primary/50 min-h-[80px] resize-none"
                      />
                    </div>

                    <div className="flex flex-wrap gap-3">
                      {[
                        { id: 'pending', label: 'Pending', icon: Clock, color: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20' },
                        { id: 'in_progress', label: 'In Progress', icon: Loader2, color: 'text-blue-500 bg-blue-500/10 border-blue-500/20' },
                        { id: 'completed', label: 'Completed', icon: Check, color: 'text-green-500 bg-green-500/10 border-green-500/20' },
                        { id: 'rejected', label: 'Rejected', icon: X, color: 'text-red-500 bg-red-500/10 border-red-500/20' }
                      ].map((status) => (
                        <button
                          key={status.id}
                          onClick={() => handleStatusUpdate(selectedItem._id, status.id)}
                          disabled={updatingStatus !== null}
                          className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 transition-all font-bold text-sm disabled:opacity-50 disabled:cursor-not-allowed ${
                            selectedItem.status === status.id
                              ? `${status.color} ring-2 ring-offset-2 ring-offset-background`
                              : 'bg-card border-border/50 text-muted-foreground hover:border-primary/30 hover:text-foreground'
                          }`}
                        >
                          {updatingStatus === status.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <status.icon className="w-4 h-4" />
                          )}
                          {status.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  key="empty"
                  className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50"
                >
                  <Inbox className="w-16 h-16 mb-4 stroke-1" />
                  <p className="text-lg font-medium">Select an item to view details</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
