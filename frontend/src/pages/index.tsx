import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { motion } from 'framer-motion';
import LanguageBanner from '@/components/LanguageBanner';
import { 
  Activity,
  Shield, 
  Users, 
  TrendingUp, 
  Sparkles,
  ChevronRight,
  CheckCircle,
  LayoutDashboard,
  MessageSquare,
  Settings,
  ArrowUpRight,
} from 'lucide-react';

const TopGGIcon = ({ className }: { className?: string }) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="currentColor" 
    className={className}
  >
    <path d="M12.44 3.73a1.5 1.5 0 0 0-1.5 0L3.5 8a1.5 1.5 0 0 0 0 2.6l7.44 4.27a1.5 1.5 0 0 0 1.5 0l7.44-4.27a1.5 1.5 0 0 0 0-2.6L12.44 3.73zM12 11.5L5.4 7.7 12 3.9l6.6 3.8L12 11.5zM3.5 13.4l7.44 4.27a1.5 1.5 0 0 0 1.5 0l7.44-4.27a1.5 1.5 0 0 0-.75-2.73l-6.69 3.84-6.69-3.84a1.5 1.5 0 0 0-.75 2.73z"/>
  </svg>
);

const DiscordIcon = ({ className }: { className?: string }) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="currentColor" 
    className={className}
  >
    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.419 0 1.334-.956 2.419-2.157 2.419zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.419 0 1.334-.946 2.419-2.157 2.419z"/>
  </svg>
);

export default function Home() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.3,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
    },
  };

  const slowPulse = {
    scale: [1, 1.02, 1],
    opacity: [0.3, 0.5, 0.3],
    transition: {
      duration: 8,
      repeat: Infinity,
      ease: "easeInOut"
    }
  };

  return (
    <>
      <Head>
        <title>ONNE | Premium Discord AI Management</title>
        <meta name="description" content="Elevate your Discord server with AI-powered moderation, deep analytics, and professional automation." />
      </Head>

      <div className="relative min-h-screen bg-[#04060b] text-white selection:bg-blue-500/30 selection:text-blue-200 overflow-x-hidden">
        {/* Animated Background Layers */}
        <div className="fixed inset-0 z-0 pointer-events-none">
          <motion.div 
            animate={slowPulse}
            className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-blue-600/10 rounded-full blur-[120px] opacity-40" 
          />
          <motion.div 
            animate={slowPulse}
            className="absolute bottom-[-10%] right-[-10%] w-[70%] h-[70%] bg-indigo-600/10 rounded-full blur-[150px] opacity-30" 
            style={{ animationDelay: '3s' }} 
          />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.03)_0%,transparent_70%)]" />
        </div>

        {/* Grid Overlay with mask */}
        <div className="fixed inset-0 z-0 pointer-events-none opacity-[0.1]" 
             style={{ 
               backgroundImage: `linear-gradient(to right, #ffffff05 1px, transparent 1px), linear-gradient(to bottom, #ffffff05 1px, transparent 1px)`,
               backgroundSize: '60px 60px',
               maskImage: 'radial-gradient(circle at center, black, transparent 80%)'
             }} />

        {/* Navigation Wrapper */}
        <div className="fixed top-0 left-0 right-0 z-[100] flex flex-col">
          <LanguageBanner />
          <nav className="w-full border-b border-white/5 bg-[#04060b]/40 backdrop-blur-2xl transition-all duration-300">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
              <div className="flex items-center justify-between h-20">
                <Link href="/" className="flex items-center space-x-3 sm:space-x-4 group cursor-pointer">
                  <div className="relative">
                    <img src="/ONNElogo.png" alt="ONNE" className="relative w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16 object-contain scale-110" />
                  </div>
                  <span className="notranslate text-xl sm:text-2xl md:text-3xl font-black tracking-tighter bg-gradient-to-r from-blue-300 via-blue-400 to-blue-500 bg-clip-text text-transparent whitespace-nowrap group-hover:opacity-80 transition-opacity duration-300">
                    ONNE
                  </span>
                </Link>
                
                <div className="hidden lg:flex items-center space-x-10 text-[13px] font-bold uppercase tracking-widest text-gray-500">
                  <Link href="/commands" className="hover:text-blue-400 transition-all duration-300 hover:scale-105">Commands</Link>
                  <a href="#features" className="hover:text-blue-400 transition-all duration-300 hover:scale-105">Features</a>
                  <a href="#ai" className="hover:text-blue-400 transition-all duration-300 hover:scale-105">AI Moderation</a>
                  <a href="#stats" className="hover:text-blue-400 transition-all duration-300 hover:scale-105">Analytics</a>
                </div>

                <div className="flex items-center space-x-3 sm:space-x-6">
                  <Link 
                    href="/login"
                    className="text-[11px] sm:text-[13px] font-bold uppercase tracking-widest text-gray-400 hover:text-white transition-all duration-300 hidden sm:block"
                  >
                    Log In
                  </Link>
                  <Link 
                    href="/dashboard"
                    className="relative group px-5 sm:px-8 py-2.5 sm:py-3 bg-white text-black text-[11px] sm:text-[13px] font-black uppercase tracking-widest rounded-full overflow-hidden transition-all duration-500 hover:shadow-[0_0_30px_rgba(255,255,255,0.2)] hover:scale-105 active:scale-95"
                  >
                    <span className="relative z-10 flex items-center">
                      Dashboard <ChevronRight className="ml-1.5 sm:ml-2 w-3.5 sm:w-4 h-3.5 sm:h-4 group-hover:translate-x-1 transition-transform duration-300" />
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </nav>
        </div>

        {/* Hero Section */}
        <section className="relative pt-40 sm:pt-48 md:pt-56 pb-20 sm:pb-32 px-4 sm:px-6 lg:px-12">
          <div className="max-w-7xl mx-auto">
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="text-center"
            >
              <motion.div variants={itemVariants} className="inline-flex items-center px-4 sm:px-5 py-2 mb-8 sm:mb-10 rounded-full bg-blue-500/5 border border-blue-500/10 text-blue-400 text-[9px] sm:text-[10px] font-black tracking-[0.25em] uppercase">
                <span className="relative flex h-2 w-2 mr-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                </span>
                Intelligence Redefined
              </motion.div>

              <motion.h1 variants={itemVariants} className="text-5xl sm:text-7xl md:text-8xl lg:text-9xl font-black tracking-tighter mb-8 sm:mb-10 leading-[0.9] sm:leading-[0.85] uppercase">
                Dominate Your <br />
                <span className="bg-gradient-to-b from-blue-400 via-blue-600 to-indigo-600 bg-clip-text text-transparent drop-shadow-[0_10px_30px_rgba(37,99,235,0.2)]">
                  Community
                </span>
              </motion.h1>

              <motion.p variants={itemVariants} className="text-base sm:text-lg md:text-xl text-gray-400 mb-10 sm:mb-14 max-w-2xl mx-auto leading-relaxed font-medium px-4">
                The ultimate platform for professional Discord management. AI moderation, 
                deep-core analytics, and seamless automation for the elite.
              </motion.p>
              
              <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center items-center w-full max-w-lg mx-auto sm:max-w-none">
                <Link
                  href="/dashboard"
                  className="group relative w-full sm:w-auto px-8 sm:px-12 py-5 sm:py-6 bg-blue-600 rounded-2xl sm:rounded-[2rem] font-black text-base sm:text-lg transition-all duration-500 hover:bg-blue-500 hover:scale-105 active:scale-95 shadow-[0_20px_50px_-15px_rgba(37,99,235,0.5)]"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-400/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl sm:rounded-[2rem]" />
                  <span className="relative z-10 flex items-center justify-center tracking-tight">
                    Start Managing
                    <ChevronRight className="ml-2 w-5 sm:w-6 h-5 sm:h-6 group-hover:translate-x-1 transition-transform duration-300" />
                  </span>
                </Link>
                <a
                  href="https://discord.com/api/oauth2/authorize?client_id=1469661728190234736&permissions=8&scope=bot%20applications.commands"
                  className="group w-full sm:w-auto px-8 sm:px-12 py-5 sm:py-6 bg-white/5 border border-white/10 rounded-2xl sm:rounded-[2rem] font-black text-base sm:text-lg backdrop-blur-md transition-all duration-500 hover:bg-white/10 hover:border-white/20 hover:scale-105 active:scale-95 flex items-center justify-center"
                >
                  Add to Discord
                </a>
              </motion.div>
            </motion.div>

            {/* Premium Dashboard Preview */}
            <motion.div
              initial={{ opacity: 0, y: 60, scale: 0.95 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
              viewport={{ once: true }}
              className="relative mt-20 sm:mt-32 max-w-6xl mx-auto w-full group"
            >
              <div className="absolute -inset-2 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-3xl sm:rounded-[2.5rem] blur-2xl opacity-10 group-hover:opacity-20 transition-all duration-1000"></div>
              <div className="relative rounded-3xl sm:rounded-[2.5rem] border border-white/10 bg-[#080b14] overflow-hidden shadow-[0_40px_100px_-20px_rgba(0,0,0,0.8)]">
                <div className="h-10 sm:h-12 border-b border-white/5 bg-white/5 flex items-center px-4 sm:px-6 justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-2.5 h-2.5 sm:w-3 h-3 sm:h-3 rounded-full bg-[#ff5f57]" />
                    <div className="w-2.5 h-2.5 sm:w-3 h-3 sm:h-3 rounded-full bg-[#ffbd2e]" />
                    <div className="w-2.5 h-2.5 sm:w-3 h-3 sm:h-3 rounded-full bg-[#27c93f]" />
                  </div>
                  <div className="px-3 sm:px-4 py-0.5 sm:py-1 bg-white/5 rounded-full text-[8px] sm:text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">
                    onne.app / dashboard
                  </div>
                  <div className="w-12 sm:w-16" />
                </div>
                <div className="p-3 sm:p-8 flex flex-col md:grid md:grid-cols-12 gap-3 sm:gap-6 min-h-[400px] md:h-[650px]">
                  {/* Sidebar - Hidden on mobile for cleaner look */}
                  <div className="hidden md:block col-span-3 space-y-6">
                    <div className="h-24 bg-gradient-to-br from-blue-600/20 to-indigo-600/10 rounded-3xl border border-blue-500/10 p-5 flex flex-col justify-center">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center">
                          <LayoutDashboard className="w-5 h-5 text-blue-400" />
                        </div>
                        <div className="space-y-1.5">
                          <div className="h-2 w-16 bg-white/20 rounded-full" />
                          <div className="h-1.5 w-10 bg-white/10 rounded-full" />
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {[
                        { icon: Shield, label: 'Moderation' },
                        { icon: Users, label: 'Members' },
                        { icon: MessageSquare, label: 'Auto-Mod' },
                        { icon: TrendingUp, label: 'Analytics' },
                        { icon: Settings, label: 'Settings' }
                      ].map((item, i) => (
                        <div key={i} className={`h-11 rounded-xl flex items-center px-4 transition-colors ${i === 0 ? 'bg-blue-500/10 text-blue-400' : 'bg-white/[0.02] text-gray-500'}`}>
                          <item.icon className="w-4 h-4 mr-3" />
                          <span className="text-[10px] font-black uppercase tracking-widest">{item.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Main Content */}
                  <div className="col-span-12 md:col-span-9 space-y-4 sm:space-y-6">
                    <div className="h-full bg-white/[0.02] rounded-2xl sm:rounded-[2rem] border border-white/5 p-3 sm:p-8">
                       <div className="flex items-center justify-between mb-8 sm:mb-10">
                         <div className="space-y-2 sm:space-y-3">
                            <div className="flex items-center space-x-2">
                              <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                              <div className="h-2 sm:h-2 w-24 sm:w-32 bg-blue-500/20 rounded-full" />
                            </div>
                            <div className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight">System Overview</div>
                         </div>
                         <div className="h-10 sm:h-12 w-10 sm:w-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl sm:rounded-xl shadow-lg shadow-blue-500/20 flex items-center justify-center">
                            <Sparkles className="w-5 sm:w-6 h-5 sm:h-6 text-white" />
                         </div>
                       </div>
                       
                       {/* Stats Grid */}
                       <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-6 mb-8">
                          {[
                            { label: 'Active Users', value: '12.4k', growth: '+14%', color: 'blue' },
                            { label: 'Threats Blocked', value: '1,284', growth: '+8%', color: 'emerald' },
                            { label: 'AI Responses', value: '45.2k', growth: '+22%', color: 'indigo' }
                          ].map((stat, i) => (
                            <div key={i} className={`h-28 sm:h-32 bg-white/[0.03] border border-white/5 rounded-2xl sm:rounded-2xl p-3 sm:p-5 relative overflow-hidden group/card ${i === 2 ? 'hidden sm:block' : ''}`}>
                              <div className="relative z-10 flex flex-col justify-between h-full">
                                <div className="text-[9px] font-black text-gray-500 uppercase tracking-widest">{stat.label}</div>
                                <div>
                                  <div className="text-xl sm:text-2xl font-black text-white mb-1">{stat.value}</div>
                                  <div className="text-[9px] font-bold text-emerald-400">{stat.growth} this week</div>
                                </div>
                              </div>
                              <div className={`absolute -right-4 -bottom-4 w-16 h-16 bg-${stat.color}-500/5 blur-2xl group-hover/card:bg-${stat.color}-500/10 transition-all duration-700`} />
                            </div>
                          ))}
                       </div>

                       {/* Chart Area */}
                       <div className="mt-4 sm:mt-6 bg-[#0c101b] border border-white/5 rounded-2xl sm:rounded-2xl p-4 sm:p-6 relative overflow-hidden">
                          <div className="flex items-center justify-between mb-6">
                            <div className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Network Activity</div>
                            <div className="flex gap-2">
                              <div className="w-2 h-2 rounded-full bg-blue-500" />
                              <div className="w-2 h-2 rounded-full bg-white/10" />
                            </div>
                          </div>
                          <div className="h-32 sm:h-44 flex items-end justify-between gap-1.5 sm:gap-3">
                            {[35, 55, 42, 68, 85, 45, 60, 75, 50, 90, 65, 80].map((h, i) => (
                              <motion.div
                                key={i}
                                initial={{ height: 0 }}
                                whileInView={{ height: `${h}%` }}
                                transition={{ delay: i * 0.05, duration: 1 }}
                                className={`flex-1 rounded-t-lg bg-gradient-to-t from-blue-600/20 to-blue-400/40 relative group/bar`}
                              >
                                <div className="absolute -top-6 left-1/2 -translate-x-1/2 opacity-0 group-hover/bar:opacity-100 transition-opacity bg-white/10 px-1.5 py-0.5 rounded text-[8px] text-white">
                                  {h}%
                                </div>
                              </motion.div>
                            ))}
                          </div>
                          <div className="absolute inset-0 bg-gradient-to-t from-blue-500/[0.02] to-transparent pointer-events-none" />
                       </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Features Bento Grid */}
        <section id="features" className="py-24 sm:py-32 md:py-40 px-4 sm:px-6 lg:px-12 relative">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 sm:mb-24 gap-8">
              <div className="max-w-2xl">
                <div className="inline-block px-4 py-1.5 mb-6 rounded-full bg-blue-500/5 border border-blue-500/10 text-blue-400 text-[10px] font-black tracking-[0.2em] uppercase">
                  Feature Set 2026
                </div>
                <h2 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tighter uppercase leading-[1.1] sm:leading-[0.9]">
                  Engineered for <br />
                  <span className="text-blue-500">Peak Performance.</span>
                </h2>
              </div>
              <p className="text-gray-500 font-bold text-base sm:text-lg max-w-sm leading-relaxed">
                A specialized toolkit designed to scale communities from dozens to millions without compromise.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
              {/* AI Moderation - Large Card */}
              <motion.div 
                whileHover={{ y: -10 }}
                className="md:col-span-2 p-8 sm:p-12 rounded-[2rem] sm:rounded-[3rem] bg-gradient-to-br from-blue-600 to-indigo-800 border border-white/10 group overflow-hidden relative"
              >
                <div className="relative z-10 h-full flex flex-col justify-between">
                  <div>
                    <div className="w-12 sm:w-16 h-12 sm:h-16 bg-white/10 rounded-xl sm:rounded-2xl flex items-center justify-center mb-8 sm:mb-10 backdrop-blur-2xl border border-white/10">
                      <Shield className="w-6 sm:w-8 h-6 sm:h-8 text-white" />
                    </div>
                    <h3 className="text-2xl sm:text-4xl font-black mb-4 sm:mb-6 uppercase tracking-tight">Mistral AI Moderation</h3>
                    <p className="text-blue-100/70 font-bold text-base sm:text-xl leading-relaxed max-w-lg">
                      Go beyond simple keyword filters. Our AI understands context, intent, and toxicity, providing human-level moderation 24/7 with zero fatigue.
                    </p>
                  </div>
                  <div className="mt-10 sm:mt-16 flex flex-wrap gap-2 sm:gap-4">
                    {['Natural Language', 'Sentiment Analysis', 'Context Awareness'].map(tag => (
                      <div key={tag} className="px-3 sm:px-5 py-1.5 sm:py-2.5 bg-white/10 rounded-full text-[8px] sm:text-[10px] font-black uppercase tracking-widest backdrop-blur-md border border-white/5">
                        {tag}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="absolute top-0 right-0 w-1/2 h-full bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.1),transparent)] opacity-50 pointer-events-none" />
                <div className="absolute -bottom-20 -right-20 w-64 sm:w-96 h-64 sm:h-96 bg-white/10 rounded-full blur-[80px] sm:blur-[100px]" />
              </motion.div>

              {/* Real-time Analytics */}
              <motion.div 
                whileHover={{ y: -10 }}
                className="p-8 sm:p-12 rounded-[2rem] sm:rounded-[3rem] bg-[#0b0e1a] border border-white/5 group flex flex-col justify-between relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 p-6 sm:p-8 opacity-10 group-hover:opacity-30 transition-opacity duration-700">
                   <TrendingUp className="w-20 sm:w-32 h-20 sm:h-32 text-emerald-500" />
                </div>
                <div className="relative z-10">
                  <div className="w-10 sm:w-14 h-10 sm:h-14 bg-emerald-500/10 rounded-xl sm:rounded-2xl flex items-center justify-center mb-8 sm:mb-10 border border-emerald-500/10">
                    <TrendingUp className="w-5 sm:w-7 h-5 sm:h-7 text-emerald-500" />
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-black mb-4 uppercase tracking-tight">Deep Core <br />Analytics</h3>
                  <p className="text-gray-500 font-bold text-sm sm:text-base leading-relaxed">
                    Growth vectors, engagement heatmaps, and trend forecasting at your fingertips.
                  </p>
                </div>
                <div className="mt-8 sm:mt-12 relative h-10 sm:h-16 flex items-end gap-1">
                   {[40, 70, 45, 90, 65, 80, 55, 95, 75].map((h, i) => (
                     <motion.div 
                      key={i}
                      initial={{ height: 0 }}
                      whileInView={{ height: `${h}%` }}
                      transition={{ delay: i * 0.05, duration: 1 }}
                      viewport={{ once: true }}
                      className="flex-1 bg-emerald-500/20 rounded-t-sm" 
                     />
                   ))}
                </div>
              </motion.div>

              {/* Onboarding */}
              <motion.div 
                whileHover={{ y: -10 }}
                className="p-8 sm:p-12 rounded-[2rem] sm:rounded-[3rem] bg-[#0b0e1a] border border-white/5 group flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 sm:w-14 h-10 sm:h-14 bg-purple-500/10 rounded-xl sm:rounded-2xl flex items-center justify-center mb-8 sm:mb-10 border border-purple-500/10">
                    <Users className="w-5 sm:w-7 h-5 sm:h-7 text-purple-500" />
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-black mb-4 uppercase tracking-tight">Seamless <br />Onboarding</h3>
                  <p className="text-gray-500 font-bold text-sm sm:text-base leading-relaxed">
                    Automated welcome sequences and intelligent role distribution systems.
                  </p>
                </div>
                <div className="mt-8 sm:mt-12 flex -space-x-3 sm:-space-x-4">
                  {[1,2,3,4,5].map(i => (
                    <div key={i} className="w-8 sm:w-12 h-8 sm:h-12 rounded-lg sm:rounded-2xl bg-gradient-to-br from-white/10 to-transparent border-2 border-[#0b0e1a] flex items-center justify-center text-[7px] sm:text-[10px] font-black backdrop-blur-xl">
                      U{i}
                    </div>
                  ))}
                  <div className="w-8 sm:w-12 h-8 sm:h-12 rounded-lg sm:rounded-2xl bg-blue-600 border-2 border-[#0b0e1a] flex items-center justify-center text-[7px] sm:text-[10px] font-black shadow-lg shadow-blue-500/20">+99</div>
                </div>
              </motion.div>

              {/* Smart Insights - Wide Card */}
              <motion.div 
                whileHover={{ y: -10 }}
                className="md:col-span-2 p-8 sm:p-12 rounded-[2rem] sm:rounded-[3rem] bg-white/[0.02] border border-white/10 group overflow-hidden relative"
              >
                <div className="relative z-10 h-full flex flex-col md:flex-row items-center justify-between gap-8 sm:gap-12">
                  <div className="max-w-md">
                    <div className="w-10 sm:w-14 h-10 sm:h-14 bg-blue-500/10 rounded-xl sm:rounded-2xl flex items-center justify-center mb-8 sm:mb-10 border border-blue-500/10">
                      <Activity className="w-5 sm:w-7 h-5 sm:h-7 text-blue-400" />
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black mb-4 sm:mb-6 uppercase tracking-tight">Predictive Server Health</h3>
                    <p className="text-gray-500 font-bold text-base sm:text-lg leading-relaxed">
                      Our system identifies stagnation patterns, dead-channel risks, and provides actionable intelligence to keep your community thriving.
                    </p>
                  </div>
                  <div className="relative">
                    <div className="w-40 sm:w-64 h-40 sm:h-64 rounded-full border border-blue-500/10 flex items-center justify-center animate-spin-slow">
                      <div className="w-32 sm:w-48 h-32 sm:h-48 rounded-full border border-blue-500/20 flex items-center justify-center">
                         <div className="w-20 sm:w-32 h-20 sm:h-32 rounded-full border border-blue-500/40 flex items-center justify-center">
                            <div className="w-6 sm:w-12 h-6 sm:h-12 bg-blue-500 rounded-full blur-xl sm:blur-3xl opacity-40" />
                         </div>
                      </div>
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center">
                       <Sparkles className="w-6 sm:w-12 h-6 sm:h-12 text-blue-400 animate-pulse" />
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section id="stats" className="py-24 sm:py-32 md:py-48 px-4 sm:px-6 lg:px-12 relative overflow-hidden">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-8 md:gap-12">
              {[
                { label: 'Total Servers', value: '12K+', color: 'from-blue-400 to-blue-600' },
                { label: 'Active Users', value: '2.4M', color: 'from-indigo-400 to-indigo-600' },
                { label: 'AI Actions/Day', value: '850K', color: 'from-purple-400 to-purple-600' },
                { label: 'Uptime', value: '99.9%', color: 'from-emerald-400 to-emerald-600' }
              ].map((stat, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1, duration: 0.8 }}
                  viewport={{ once: true }}
                  className="relative group p-6 sm:p-10 rounded-[2rem] sm:rounded-[3rem] bg-white/[0.02] border border-white/5 overflow-hidden text-center"
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${stat.color} opacity-0 group-hover:opacity-5 transition-opacity duration-700`} />
                  <div className="relative z-10">
                    <div className={`text-2xl sm:text-5xl md:text-6xl font-black tracking-tighter mb-2 sm:mb-4 bg-gradient-to-br ${stat.color} bg-clip-text text-transparent`}>
                      {stat.value}
                    </div>
                    <div className="text-[10px] sm:text-xs md:text-sm font-black uppercase tracking-[0.2em] text-gray-500 group-hover:text-gray-400 transition-colors">
                      {stat.label}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* AI Highlight Section */}
        <section id="ai" className="py-24 sm:py-32 md:py-48 px-4 sm:px-6 lg:px-12 bg-blue-600/[0.02] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_100%_0%,rgba(37,99,235,0.05)_0%,transparent_50%)]" />
          <div className="max-w-7xl mx-auto relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 sm:gap-16 lg:gap-24 items-center">
              <div>
                <div className="inline-flex items-center px-4 sm:px-5 py-2 mb-6 sm:mb-8 rounded-full bg-blue-500/10 border border-blue-500/10 text-blue-400 text-[9px] sm:text-[10px] font-black uppercase tracking-[0.25em]">
                  Mistral AI Integration
                </div>
                <h2 className="text-4xl sm:text-6xl md:text-8xl font-black tracking-tighter mb-8 sm:mb-12 uppercase leading-[1.1] sm:leading-[0.85]">
                  Moderation with <br />
                  <span className="text-blue-500">True Context.</span>
                </h2>
                <div className="space-y-6 sm:space-y-10">
                  {[
                    { title: "Nuance Detection", desc: "Our AI understands sarcasm, cultural nuances, and hidden toxicity that bypass standard filters." },
                    { title: "Intelligent Rewriting", desc: "Don't just ban. Our AI suggests positive rephrasing to maintain community standards while educating users." },
                    { title: "Transparent Appeals", desc: "Automated, fair, and logic-driven appeal systems that reduce moderator workload by 80%." }
                  ].map((item, i) => (
                    <div key={i} className="flex items-start space-x-4 sm:space-x-6 group/item">
                      <div className="mt-1 flex-shrink-0 w-6 sm:w-8 h-6 sm:h-8 rounded-lg sm:rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400 group-hover/item:bg-blue-500 group-hover/item:text-white transition-all duration-300 border border-blue-500/10">
                        <CheckCircle className="w-4 h-4 sm:w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-black text-white text-lg sm:text-2xl uppercase tracking-tight mb-1 sm:mb-2">{item.title}</h4>
                        <p className="text-gray-500 font-bold text-sm sm:text-lg leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative">
                <div className="absolute -inset-6 sm:-inset-10 bg-blue-600 blur-[80px] sm:blur-[120px] opacity-10 animate-pulse" />
                <div className="relative bg-[#080b14] border border-white/10 rounded-3xl sm:rounded-[3.5rem] p-6 sm:p-10 shadow-[0_50px_100px_-30px_rgba(0,0,0,0.9)] font-mono text-[11px] sm:text-sm overflow-hidden">
                  <div className="flex items-center justify-between mb-8 sm:mb-10">
                    <div className="flex space-x-2">
                      <div className="w-2.5 h-2.5 sm:w-3.5 h-3.5 rounded-full bg-red-500/20" />
                      <div className="w-2.5 h-2.5 sm:w-3.5 h-3.5 rounded-full bg-amber-500/20" />
                      <div className="w-2.5 h-2.5 sm:w-3.5 h-3.5 rounded-full bg-emerald-500/20" />
                    </div>
                    <div className="text-[8px] sm:text-[10px] text-blue-400 font-black tracking-[0.3em] uppercase">Core Engine 4.0</div>
                  </div>
                  <div className="space-y-4 sm:space-y-6 text-[11px] sm:text-[13px]">
                    <div className="text-gray-600 font-bold tracking-tight">{'['}SYSTEM{']'} SCANNING MESSAGE...</div>
                    <div className="p-4 sm:p-6 bg-red-500/5 border border-red-500/10 rounded-2xl sm:rounded-[2rem] text-red-300 font-medium leading-relaxed">
                       "This update is trash, honestly you guys should just give up on this bot."
                    </div>
                    <div className="flex items-center space-x-3 text-blue-400 font-black">
                       <Activity className="w-4 h-4 sm:w-5 h-5 animate-pulse" />
                       <span className="tracking-widest uppercase text-[9px] sm:text-[11px]">Processing Intent Vectors</span>
                    </div>
                    <div className="p-4 sm:p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl sm:rounded-[2rem] text-emerald-300 font-medium leading-relaxed relative overflow-hidden">
                       <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500/40" />
                       <div className="font-black mb-2 sm:mb-3 uppercase text-[8px] sm:text-[10px] tracking-[0.2em] text-emerald-500/60">Suggested Alternative:</div>
                       "I'm disappointed with this update and have some specific feedback on how to make it better."
                    </div>
                    <div className="pt-4 sm:pt-6 border-t border-white/5 flex flex-col sm:flex-row justify-between gap-2 text-[9px] sm:text-[11px] font-black uppercase tracking-[0.2em]">
                      <span className="text-gray-600">Sentiment: <span className="text-red-400">Negative (98%)</span></span>
                      <span className="text-gray-600">Action: <span className="text-blue-400">Educate</span></span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-32 sm:py-48 md:py-60 px-4 sm:px-6 relative overflow-hidden">
           <div className="absolute inset-0 bg-gradient-to-b from-transparent via-blue-600/[0.03] to-transparent" />
           <div className="max-w-5xl mx-auto relative z-10 text-center">
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
                viewport={{ once: true }}
              >
                <h2 className="text-4xl sm:text-7xl md:text-9xl font-black tracking-tighter mb-8 sm:mb-12 uppercase leading-[1.1] sm:leading-[0.85]">
                  Ready for the <br />
                  <span className="text-blue-500">Next Level?</span>
                </h2>
                <p className="text-lg sm:text-2xl text-gray-500 mb-10 sm:mb-16 font-bold max-w-2xl mx-auto leading-relaxed px-4">
                  Join the elite circle of servers utilizing ONNE to redefine community standards.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 sm:gap-8 justify-center items-center w-full max-w-md mx-auto sm:max-w-none">
                  <Link
                    href="/dashboard"
                    className="w-full sm:w-auto px-10 sm:px-16 py-5 sm:py-7 bg-white text-black font-black text-lg sm:text-xl rounded-2xl sm:rounded-[2.5rem] hover:bg-gray-100 hover:scale-105 sm:hover:scale-110 active:scale-95 transition-all duration-500 shadow-[0_20px_40px_-10px_rgba(255,255,255,0.2)]"
                  >
                    Launch Dashboard
                  </Link>
                  <a
                    href="https://discord.com/api/oauth2/authorize?client_id=1469661728190234736&permissions=8&scope=bot%20applications.commands"
                    className="w-full sm:w-auto px-10 sm:px-16 py-5 sm:py-7 bg-transparent border-2 border-white/10 text-white font-black text-lg sm:text-xl rounded-2xl sm:rounded-[2.5rem] hover:bg-white/5 hover:border-white/20 hover:scale-105 sm:hover:scale-110 active:scale-95 transition-all duration-500 flex items-center justify-center"
                  >
                    Add to Discord
                  </a>
                </div>
              </motion.div>
           </div>
        </section>

        {/* Footer */}
        <footer className="py-24 sm:py-32 px-4 sm:px-6 border-t border-white/5 relative z-10 bg-[#04060b] overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-px bg-gradient-to-r from-transparent via-blue-500/20 to-transparent" />
          
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-16 md:gap-20 mb-20 sm:mb-28">
              <div className="md:col-span-4">
                <Link href="/" className="flex items-center space-x-3 mb-8 group">
                  <div className="relative">
                    <div className="absolute -inset-2 bg-blue-500/20 rounded-full blur-md opacity-0 group-hover:opacity-100 transition-opacity" />
                    <img src="/ONNElogo.png" alt="ONNE" className="w-10 h-10 sm:w-12 sm:h-12 relative z-10" />
                  </div>
                  <span className="notranslate text-2xl sm:text-3xl font-black tracking-tighter uppercase bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">ONNE</span>
                </Link>
                <p className="text-gray-500 font-bold text-base leading-relaxed max-w-sm mb-10">
                  Elevating community management through advanced AI orchestration and real-time performance analytics.
                </p>
                <div className="flex items-center space-x-4">
                  {[
                    { icon: TopGGIcon, href: "#", label: "Top.gg" },
                    { icon: DiscordIcon, href: "#", label: "Discord" }
                  ].map((social, i) => (
                    <a 
                      key={i} 
                      href={social.href} 
                      className="h-10 px-4 rounded-xl bg-white/5 border border-white/10 flex items-center space-x-2 text-gray-400 hover:text-white hover:bg-blue-500/10 hover:border-blue-500/20 transition-all duration-300 active:scale-95"
                    >
                      <social.icon className="w-5 h-5" />
                      <span className="text-[10px] font-black uppercase tracking-widest">{social.label}</span>
                    </a>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:col-span-8 gap-12 sm:gap-16">
                <div className="col-span-1">
                  <h4 className="font-black mb-8 uppercase text-[10px] tracking-[0.3em] text-white/40">Platform</h4>
                  <ul className="space-y-4 text-sm font-bold text-gray-500">
                    {['Features', 'AI Engine', 'Analytics', 'Enterprise'].map(item => (
                      <li key={item}>
                        <a href="#" className="flex items-center group hover:text-blue-400 transition-all duration-300">
                          {item}
                          <ArrowUpRight className="w-3 h-3 ml-1 opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="col-span-1">
                  <h4 className="font-black mb-8 uppercase text-[10px] tracking-[0.3em] text-white/40">Resources</h4>
                  <ul className="space-y-4 text-sm font-bold text-gray-500">
                    <li><Link href="/commands" className="hover:text-blue-400 transition-all duration-300">Commands</Link></li>
                    {['Documentation', 'Community', 'Status'].map(item => (
                      <li key={item}><a href="#" className="hover:text-blue-400 transition-all duration-300">{item}</a></li>
                    ))}
                  </ul>
                </div>
                <div className="col-span-1 sm:col-span-1">
                  <h4 className="font-black mb-8 uppercase text-[10px] tracking-[0.3em] text-white/40">Company</h4>
                  <ul className="space-y-4 text-sm font-bold text-gray-500">
                    {['About Us', 'Contact', 'Terms', 'Privacy'].map(item => (
                      <li key={item}><a href="#" className="hover:text-blue-400 transition-all duration-300">{item}</a></li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
            
            <div className="pt-10 sm:pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-8">
              <div className="flex flex-col md:flex-row items-center gap-4 md:gap-8">
                <p className="text-gray-600 text-[10px] font-black tracking-[0.2em] uppercase">© 2026 ONNE LABS INC.</p>
                <div className="h-4 w-px bg-white/5 hidden md:block" />
                <div className="flex gap-6 text-[10px] font-black tracking-[0.2em] uppercase text-gray-600">
                  <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
                  <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
                </div>
              </div>
              <div className="flex items-center space-x-2 text-[10px] font-black tracking-[0.2em] uppercase text-gray-600">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                <span>All Systems Operational</span>
              </div>
            </div>
          </div>
        </footer>
      </div>

      <style jsx global>{`
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 20s linear infinite;
        }
        html {
          scroll-behavior: smooth;
          background: #04060b;
        }
        ::-webkit-scrollbar {
          width: 10px;
        }
        ::-webkit-scrollbar-track {
          background: #04060b;
        }
        ::-webkit-scrollbar-thumb {
          background: #1e293b;
          border-radius: 5px;
          border: 3px solid #04060b;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: #334155;
        }
      `}</style>
    </>
  );
}
