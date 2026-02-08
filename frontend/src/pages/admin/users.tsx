import { useState, useEffect, useMemo } from 'react';
import AdminLayout from '../../components/AdminLayout';
import Modal from '../../components/Modal';
import { fetchAdminUsers, deleteAdminUser } from '../../utils/api';
import { RotateCcw, Search, User, Calendar, Database } from 'lucide-react';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

export default function AdminUsers() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const data = await fetchAdminUsers();
      setUsers(data);
    } catch (error) {
      toast.error('Failed to load users');
      console.error('Failed to load users', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter(user => 
      user._id.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [users, searchQuery]);

  const handleResetConfirm = async () => {
    if (!selectedUserId) return;

    setProcessingId(selectedUserId);
    const toastId = toast.loading('Resetting user data...');
    try {
      await deleteAdminUser(selectedUserId);
      setUsers(users.filter(u => u._id !== selectedUserId));
      toast.success('User data reset successfully', { id: toastId });
    } catch (error) {
      toast.error('Failed to reset user data', { id: toastId });
      console.error(error);
    } finally {
      setProcessingId(null);
      setSelectedUserId(null);
    }
  };

  const openResetModal = (userId: string) => {
    setSelectedUserId(userId);
    setIsModalOpen(true);
  };

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-foreground mb-1 sm:mb-2 flex items-center space-x-3">
            <User className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
            <span>Users</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground font-medium">Monitor and manage global user activity and data.</p>
        </div>

        <div className="relative group max-w-sm w-full">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            placeholder="Search by User ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-card border border-border/50 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-foreground"
          />
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="grid grid-cols-1 gap-4 lg:hidden">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-card/50 border border-border/50 rounded-3xl p-6 animate-pulse space-y-4">
              <div className="h-4 bg-muted rounded w-3/4" />
              <div className="h-3 bg-muted rounded w-1/2" />
              <div className="flex justify-end pt-2">
                <div className="h-10 bg-muted rounded w-10" />
              </div>
            </div>
          ))
        ) : filteredUsers.length === 0 ? (
          <div className="bg-card/50 border border-border/50 rounded-3xl p-12 text-center">
             <Search className="w-10 h-10 text-muted-foreground mx-auto mb-4 opacity-20" />
             <p className="font-bold">No users found</p>
          </div>
        ) : (
          filteredUsers.map((user) => (
            <motion.div
              layout
              key={user._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card/50 backdrop-blur-xl border border-border/50 rounded-3xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20">
                    <Database className="w-5 h-5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-black text-foreground truncate">{user._id}</p>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Global Identity</p>
                  </div>
                </div>
                <button
                  onClick={() => openResetModal(user._id)}
                  className="p-2.5 bg-red-500/10 text-red-500 rounded-xl"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-between pt-2 px-1">
                <div className="flex items-center text-muted-foreground">
                  <Calendar className="w-3.5 h-3.5 mr-2" />
                  <span className="text-[10px] font-black uppercase tracking-widest">Last Active</span>
                </div>
                <span className="text-[10px] font-bold text-foreground">
                  {user.lastActive ? new Date(user.lastActive).toLocaleDateString() : 'Never'}
                </span>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Desktop Table View */}
      <div className="hidden lg:block bg-white dark:bg-card/20 backdrop-blur-xl rounded-3xl border border-border/50 overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-500">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-muted/30 border-b border-border/50">
                <th className="px-6 py-5 text-xs font-black text-muted-foreground uppercase tracking-widest">
                  <div className="flex items-center space-x-2">
                    <User className="w-3.5 h-3.5" />
                    <span>User ID</span>
                  </div>
                </th>
                <th className="px-6 py-5 text-xs font-black text-muted-foreground uppercase tracking-widest text-center">Last Active</th>
                <th className="px-6 py-5 text-xs font-black text-muted-foreground uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-6 py-6"><div className="h-4 bg-muted rounded w-48"></div></td>
                    <td className="px-6 py-6"><div className="h-4 bg-muted rounded w-32 mx-auto"></div></td>
                    <td className="px-6 py-6 text-right"><div className="h-10 bg-muted rounded w-10 ml-auto"></div></td>
                  </tr>
                ))
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center justify-center text-muted-foreground">
                      <div className="w-20 h-20 bg-muted/30 rounded-full flex items-center justify-center mb-4">
                        <Search className="w-10 h-10 opacity-20" />
                      </div>
                      <p className="text-xl font-bold text-foreground">No users found</p>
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
                  {filteredUsers.map((user, index) => (
                    <motion.tr
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: index * 0.05 }}
                      key={user._id} 
                      className="group hover:bg-primary/[0.03] transition-all duration-500 border-l-4 border-transparent hover:border-primary"
                    >
                      <td className="px-6 py-6">
                        <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary/10 to-indigo-500/10 flex items-center justify-center border border-primary/20 group-hover:scale-110 transition-transform duration-500">
                            <Database className="w-6 h-6 text-primary" />
                          </div>
                          <div className="flex flex-col">
                            <span className="font-mono text-foreground font-black tracking-tight group-hover:text-primary transition-colors">{user._id}</span>
                            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Global User Identity</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-6 text-center">
                        <div className="inline-flex items-center px-4 py-2 rounded-2xl bg-muted/50 text-muted-foreground border border-border/50 group-hover:border-primary/20 group-hover:text-foreground transition-all duration-300">
                          <Calendar className="w-3.5 h-3.5 mr-2" />
                          <span className="text-xs font-black uppercase tracking-widest">
                            {user.lastActive ? new Date(user.lastActive).toLocaleDateString('en-US', { 
                              month: 'short', 
                              day: 'numeric', 
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            }) : 'Never'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-6 text-right">
                        <button
                          onClick={() => openResetModal(user._id)}
                          disabled={processingId === user._id}
                          className="p-3 text-red-500 hover:bg-red-500/10 rounded-2xl transition-all duration-300 disabled:opacity-50 active:scale-95 group/btn border border-transparent hover:border-red-500/20"
                          title="Reset User Data"
                        >
                          <RotateCcw className={`w-5 h-5 transition-all duration-300 ${processingId === user._id ? 'animate-spin' : 'group-hover/btn:rotate-180'}`} />
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConfirm={handleResetConfirm}
        title="Reset User Data"
        variant="danger"
        confirmText="Reset Now"
        description="Are you sure you want to reset this user's data (XP, Levels)? This action is permanent and cannot be undone."
      >
        <div className="p-4 bg-red-500/5 rounded-xl border border-red-500/10 mb-4">
          <div className="flex items-center space-x-3 text-red-600 dark:text-red-400">
            <User className="w-5 h-5" />
            <span className="font-mono text-sm font-bold">{selectedUserId}</span>
          </div>
        </div>
      </Modal>
    </AdminLayout>
  );
}
