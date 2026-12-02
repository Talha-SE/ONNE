import { useEffect, useState, useCallback } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Link from 'next/link';
import DashboardLayout from '@/components/DashboardLayout';
import StatsCard from '@/components/StatsCard';
import ActivityChart from '@/components/ActivityChart';
import ChannelActivity from '@/components/ChannelActivity';
import TopUsers from '@/components/TopUsers';
import LoadingScreen from '@/components/LoadingScreen';
import { motion } from 'framer-motion';
import { 
  Users, 
  MessageSquare, 
  TrendingUp, 
  AlertTriangle,
  Bot,
  ExternalLink,
  LogIn,
  Zap,
  Shield,
  Megaphone,
  Settings,
  ArrowRight,
  Sparkles,
  Activity
} from 'lucide-react';
import { fetchGuildStats } from '@/utils/api';

export default function Dashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [greeting, setGreeting] = useState('Welcome back');

  useEffect(() => {
    const userData = localStorage.getItem('saya_user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
    
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 18) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  }, []);

  const loadStats = useCallback(async () => {
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (!savedGuildId) {
      setError('no-guild');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await fetchGuildStats(savedGuildId, 7);
      setStats(data);
    } catch (err: any) {
      console.error('Failed to load stats:', err);
      // If unauthorized, redirect to login state
      if (err.response && (err.response.status === 401 || err.response.status === 403)) {
        setError('not-logged-in');
      } else {
        setError('api-offline');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const checkAuth = useCallback(async () => {
    const token = localStorage.getItem('saya_token');
    const userData = localStorage.getItem('saya_user');
    
    if (!token || !userData) {
      setLoading(false);
      setError('not-logged-in');
      return;
    }

    try {
      await loadStats();
    } catch (err) {
      setError('not-logged-in');
      setLoading(false);
    }
  }, [loadStats]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    const handleGuildChange = () => {
      loadStats();
    };
    
    window.addEventListener('guildChanged', handleGuildChange);
    return () => window.removeEventListener('guildChanged', handleGuildChange);
  }, [loadStats]);

  // Loading State
  if (loading) {
    return (
      <DashboardLayout>
        <LoadingScreen message="Gathering server insights..." />
      </DashboardLayout>
    );
  }

  // Error/Empty States
  if (error) {
    return (
      <>
        <Head>
          <title>Dashboard - Saya</title>
        </Head>

        <DashboardLayout>
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4 max-w-2xl mx-auto">
            {error === 'not-logged-in' ? (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-card p-8 rounded-2xl shadow-xl border border-border/50 dark:border-white/5"
              >
                <div className="w-20 h-20 bg-primary/10 dark:bg-primary/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <LogIn className="w-10 h-10 text-primary" />
                </div>
                <h2 className="text-3xl font-bold mb-4 text-foreground">Login Required</h2>
                <p className="text-muted-foreground mb-8 text-lg">
                  Please sign in with Discord to access your server dashboard and analytics.
                </p>
                <button
                  onClick={() => router.push('/login')}
                  className="w-full px-8 py-4 bg-[#5865F2] hover:bg-[#4752C4] text-white rounded-xl font-bold transition-all duration-200 transform hover:scale-[1.02] hover:shadow-lg flex items-center justify-center space-x-3"
                >
                  <LogIn className="w-5 h-5" />
                  <span>Sign in with Discord</span>
                </button>
              </motion.div>
            ) : error === 'api-offline' ? (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-card p-8 rounded-2xl shadow-xl border border-border/50 dark:border-white/5"
              >
                <div className="w-20 h-20 bg-red-50 dark:bg-red-900/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Activity className="w-10 h-10 text-red-500" />
                </div>
                <h2 className="text-3xl font-bold mb-4 dark:text-white">System Offline</h2>
                <p className="text-gray-600 dark:text-gray-400 mb-8 text-lg">
                  The backend service is currently unreachable. Please ensure the server is running.
                </p>
                <div className="p-4 bg-slate-900 rounded-xl text-left border border-slate-700 shadow-inner">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-slate-400 uppercase tracking-wider font-bold">Terminal</span>
                    <div className="flex gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-500"></div>
                      <div className="w-2.5 h-2.5 rounded-full bg-yellow-500"></div>
                      <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>
                    </div>
                  </div>
                  <code className="text-sm text-green-400 font-mono block">
                    $ cd backend && npm start
                  </code>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-card p-8 rounded-2xl shadow-xl border border-border/50 dark:border-white/5"
              >
                <div className="w-20 h-20 bg-primary/10 dark:bg-primary/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Sparkles className="w-10 h-10 text-primary" />
                </div>
                <h2 className="text-3xl font-bold mb-4 text-foreground">Get Started with Saya</h2>
                <p className="text-muted-foreground mb-8 text-lg">
                  Add the Saya bot to your Discord server to unlock powerful analytics, moderation, and automation tools.
                </p>
                <a
                  href="https://discord.com/api/oauth2/authorize?client_id=1469661728190234736&permissions=8&scope=bot%20applications.commands"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center px-8 py-4 bg-primary hover:bg-primary/90 text-white rounded-xl font-bold transition-all duration-200 transform hover:scale-[1.02] hover:shadow-lg shadow-primary/20"
                >
                  <span>Add to Discord Server</span>
                  <ExternalLink className="ml-2 w-5 h-5" />
                </a>
              </motion.div>
            )}
          </div>
        </DashboardLayout>
      </>
    );
  }

  // Data Preparation
  const statsData = stats || {};
  const enrichedActiveUsers = statsData.activeUsers?.map((user: any) => ({
    ...user,
    username: `User ${user._id?.slice(0, 6)}`,
    messageCount: user.messageCount || 0,
  })) || [];
  
  const formattedMessagesPerDay = statsData.messagesPerDay || [];
  
  const deadChannels = statsData.channelActivity?.filter((ch: any) => ch.messageCount < 10) || [];

  return (
    <>
      <Head>
        <title>Dashboard - Saya</title>
      </Head>

      <DashboardLayout>
        <div className="space-y-4 sm:space-y-8">
          {/* Welcome Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
            <div className="min-w-0">
              <motion.h1 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-1.5 sm:mb-2 dark:bg-gradient-to-r dark:from-white dark:via-sky-100 dark:to-indigo-200 dark:bg-clip-text dark:text-transparent text-foreground break-words"
              >
                {greeting}, {user?.username || 'Admin'}
              </motion.h1>
              <motion.p 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="text-muted-foreground text-sm sm:text-base lg:text-lg"
              >
                Here's what's happening in your server today.
              </motion.p>
            </div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="self-start md:self-auto shrink-0 inline-flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 bg-green-100/50 dark:bg-green-500/[0.06] text-green-600 dark:text-green-400 rounded-full text-xs sm:text-sm font-medium border border-green-200 dark:border-green-500/15 dark:shadow-[0_0_12px_rgba(34,197,94,0.06)] whitespace-nowrap"
            >
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse dark:shadow-[0_0_6px_rgba(34,197,94,0.5)]"></div>
              System Operational
            </motion.div>
          </div>

          {stats ? (
            <>
              {/* Key Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
                <StatsCard
                  title="Total Messages"
                  value={statsData.totalMessages?.toLocaleString() || '0'}
                  icon={MessageSquare}
                  color="blue"
                  trend="+12% this week"
                  trendUp={true}
                />
                <StatsCard
                  title="Active Users"
                  value={enrichedActiveUsers?.length?.toString() || '0'}
                  icon={Users}
                  color="green"
                  trend="+5% new users"
                  trendUp={true}
                />
                <StatsCard
                  title="Active Channels"
                  value={statsData.channelActivity?.length?.toString() || '0'}
                  icon={TrendingUp}
                  color="purple"
                  trend="Stable activity"
                  trendUp={true}
                />
                <StatsCard
                  title="Low Activity"
                  value={deadChannels?.length?.toString() || '0'}
                  icon={AlertTriangle}
                  color="orange"
                  trend="Needs attention"
                  trendUp={false}
                />
              </div>

              {/* Main Content Grid */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                
                {/* Activity Chart (Takes 2 columns) */}
                <div className="xl:col-span-2 space-y-6">
                   <ActivityChart data={formattedMessagesPerDay} />
                   
                   {/* Channel Activity Table */}
                   <ChannelActivity channels={statsData.channelActivity || []} />
                </div>

                {/* Sidebar Column (Takes 1 column) */}
                <div className="space-y-4 sm:space-y-6">
                  {/* Quick Actions Card */}
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="bg-card rounded-xl border border-border/50 dark:border-white/[0.04] shadow-sm dark:shadow-[0_4px_20px_rgba(0,0,0,0.15)] overflow-hidden dark:bg-white/[0.02]"
                  >
                    <div className="p-4 sm:p-6 border-b border-border/50 dark:border-white/[0.04]">
                      <h3 className="font-bold text-lg flex items-center gap-2 dark:text-white">
                        <Zap className="w-5 h-5 text-amber-500 dark:text-amber-400" />
                        Quick Actions
                      </h3>
                    </div>
                    <div className="p-4 space-y-2">
                      <QuickActionLink 
                        href="/dashboard/announcements" 
                        icon={Megaphone} 
                        title="New Announcement" 
                        desc="Post to your server"
                        color="blue"
                      />
                      <QuickActionLink 
                        href="/dashboard/moderation" 
                        icon={Shield} 
                        title="Review Appeals" 
                        desc={`${statsData.appealStats?.pending || 0} pending requests`}
                        color="red"
                      />
                      <QuickActionLink 
                        href="/dashboard/settings" 
                        icon={Settings} 
                        title="Bot Settings" 
                        desc="Configure preferences"
                        color="gray"
                      />
                    </div>
                  </motion.div>

                  {/* Top Users Card */}
                  <div className="bg-card rounded-xl border border-border/50 dark:border-white/[0.04] shadow-sm dark:shadow-[0_4px_20px_rgba(0,0,0,0.15)] overflow-hidden dark:bg-white/[0.02]">
                    <TopUsers users={enrichedActiveUsers} />
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-96 text-center bg-muted/30 dark:bg-white/[0.01] rounded-2xl border-2 border-dashed border-border/50 dark:border-white/[0.04]">
              <Bot className="w-16 h-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-bold text-foreground">No Data Available</h3>
              <p className="text-muted-foreground max-w-md mt-2">
                Connect your bot to a server and start chatting to see analytics appear here.
              </p>
            </div>
          )}
        </div>
      </DashboardLayout>
    </>
  );
}

// Helper Component for Quick Actions
function QuickActionLink({ href, icon: Icon, title, desc, color }: any) {
  const colorClasses: any = {
    blue: "bg-primary/10 text-primary dark:bg-sky-500/10 dark:text-sky-400 group-hover:bg-primary group-hover:text-white dark:group-hover:bg-sky-500 dark:group-hover:text-white",
    red: "bg-destructive/10 text-destructive dark:bg-red-500/10 dark:text-red-400 group-hover:bg-destructive group-hover:text-white dark:group-hover:bg-red-500 dark:group-hover:text-white",
    gray: "bg-muted text-muted-foreground dark:bg-white/[0.04] dark:text-gray-400 group-hover:bg-muted-foreground group-hover:text-white",
  };

  return (
    <Link 
      href={href}
      className="group flex items-center justify-between p-4 rounded-xl hover:bg-card dark:hover:bg-white/[0.02] hover:shadow-md dark:hover:shadow-[0_4px_16px_rgba(0,0,0,0.15)] transition-all duration-300 border border-transparent hover:border-border/50 dark:hover:border-white/[0.04]"
    >
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-xl transition-all duration-300 ${colorClasses[color]} shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]`}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <h4 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors dark:group-hover:text-sky-400">{title}</h4>
          <p className="text-xs text-muted-foreground font-medium">{desc}</p>
        </div>
      </div>
      <ArrowRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-primary transform group-hover:translate-x-1 transition-all dark:group-hover:text-sky-400" />
    </Link>
  );
}