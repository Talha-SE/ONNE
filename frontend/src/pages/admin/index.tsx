import { useState, useEffect } from 'react';
import AdminLayout from '../../components/AdminLayout';
import StatsCard from '../../components/StatsCard';
import ActivityChart from '../../components/ActivityChart';
import { fetchAdminStats } from '../../utils/api';
import { Users, Server, TrendingUp, Shield, Activity, ArrowUpRight, Zap, Globe, Database, HardDrive } from 'lucide-react';
import { motion } from 'framer-motion';

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const data = await fetchAdminStats();
      setStats(data);
    } catch (error) {
      console.error('Failed to load stats', error);
    } finally {
      setLoading(false);
    }
  };

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 sm:mb-8">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <h1 className="text-2xl sm:text-4xl font-black text-foreground mb-2 flex items-center space-x-3">
            <Globe className="w-8 h-8 sm:w-10 sm:h-10 text-primary animate-pulse" />
            <span>Global Overview</span>
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground flex items-center">
            <Activity className="w-4 h-4 mr-2 text-green-500" />
            System is operational. <span className="hidden sm:inline">Real-time metrics across all clusters.</span>
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="px-4 py-2 bg-card border border-border/50 rounded-2xl shadow-sm flex items-center space-x-3"
        >
          <div className="w-2 h-2 rounded-full bg-green-500 animate-ping" />
          <span className="text-sm font-bold text-foreground uppercase tracking-wider">Live Metrics</span>
        </motion.div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-pulse">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-32 bg-card border border-border/50 rounded-2xl" />
          ))}
        </div>
      ) : (
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="space-y-8"
        >
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <motion.div variants={item}>
              <StatsCard
                title="Total Servers"
                value={stats?.totalServers?.toLocaleString() || '0'}
                icon={Server}
                color="blue"
                trend={stats?.serverTrend || 'Stable'}
              />
            </motion.div>
            <motion.div variants={item}>
              <StatsCard
                title="Global Users"
                value={stats?.totalUsers?.toLocaleString() || '0'}
                icon={Users}
                color="indigo"
                trend={stats?.userTrend || 'Stable'}
              />
            </motion.div>
            <motion.div variants={item}>
              <StatsCard
                title="Active Modules"
                value={stats?.activeModules || '0'}
                icon={Zap}
                color="amber"
                trend="All healthy"
              />
            </motion.div>
            <motion.div variants={item}>
              <StatsCard
                title="System Status"
                value={stats?.systemStatus || '100%'}
                icon={Shield}
                color="green"
                trend="Uptime last 30d"
              />
            </motion.div>
          </div>

          {/* Backup Stats Grid */}
          <motion.div variants={container} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <motion.div variants={item}>
              <StatsCard
                title="Total Backups"
                value={stats?.backups?.total?.toLocaleString() || '0'}
                icon={Database}
                color="purple"
                trend={`${stats?.backups?.recent || 0} in last 7 days`}
              />
            </motion.div>
            <motion.div variants={item}>
              <StatsCard
                title="Manual Backups"
                value={stats?.backups?.byType?.manual?.toLocaleString() || '0'}
                icon={HardDrive}
                color="cyan"
                trend={`${stats?.backups?.byType?.scheduled || 0} scheduled`}
              />
            </motion.div>
            <motion.div variants={item}>
              <StatsCard
                title="Backup Storage"
                value={stats?.backups?.totalSize ? `${(stats.backups.totalSize / (1024 * 1024)).toFixed(1)} MB` : '0 MB'}
                icon={Database}
                color="emerald"
                trend="Stored in Supabase"
              />
            </motion.div>
          </motion.div>

          {/* Activity Chart */}
          <motion.div variants={item} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <ActivityChart data={stats?.activity || []} />
            </div>
            
            <div className="bg-card rounded-2xl p-6 border border-border/50 flex flex-col justify-between">
              <div>
                <h3 className="text-xl font-black text-foreground mb-2 flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2 text-primary" />
                  Growth Insights
                </h3>
                <p className="text-sm text-muted-foreground mb-6">Global interaction trends across the ecosystem.</p>
                
                <div className="space-y-6">
                  <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border/50">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-blue-500/10 text-blue-500 rounded-lg">
                        <Users className="w-4 h-4" />
                      </div>
                      <span className="text-sm font-bold">New Users</span>
                    </div>
                    <span className="text-green-500 font-black text-sm">+{stats?.newUsers || 0}</span>
                  </div>
                  
                  <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border/50">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-violet-500/10 text-violet-500 rounded-lg">
                        <Server className="w-4 h-4" />
                      </div>
                      <span className="text-sm font-bold">Server Adoptions</span>
                    </div>
                    <span className="text-green-500 font-black text-sm">+{stats?.newServers || 0}</span>
                  </div>
                </div>
              </div>

              <button className="w-full mt-6 py-3 bg-primary text-white rounded-xl font-bold flex items-center justify-center space-x-2 hover:bg-primary/90 transition-all active:scale-95 shadow-lg shadow-primary/20">
                <span>View Full Analytics</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AdminLayout>
  );
}
