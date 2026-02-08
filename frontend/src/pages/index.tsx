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
  Github,
  CheckCircle,
} from 'lucide-react';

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

  return (
    <>
      <Head>
        <title>ONNE | Premium Discord AI Management</title>
        <meta name="description" content="Elevate your Discord server with AI-powered moderation, deep analytics, and professional automation." />
      </Head>

      <div className="relative min-h-screen bg-[#04060b] text-white selection:bg-blue-500/30 selection:text-blue-200 overflow-x-hidden">
        {/* Animated Background Layers */}
        <div className="fixed inset-0 z-0 pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px] animate-pulse opacity-40" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-600/10 rounded-full blur-[150px] animate-pulse opacity-30" style={{ animationDelay: '3s' }} />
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
            <div className="max-w-7xl mx-auto px-6 lg:px-12">
              <div className="flex items-center justify-between h-20">
                <div className="flex items-center space-x-3 group cursor-pointer">
                  <div className="relative">
                    <div className="absolute inset-0 bg-blue-500 blur-xl opacity-20 group-hover:opacity-50 transition-all duration-500"></div>
                    <Sparkles className="relative w-8 h-8 text-blue-500 drop-shadow-[0_0_12px_rgba(59,130,246,0.6)]" />
                  </div>
                  <span className="notranslate text-xl font-black tracking-tighter bg-gradient-to-r from-white via-white to-blue-400 bg-[length:200%_auto] bg-clip-text text-transparent group-hover:bg-right transition-all duration-700">
                    ONNE
                  </span>
                </div>
                
                <div className="hidden md:flex items-center space-x-10 text-[13px] font-bold uppercase tracking-widest text-gray-500">
                  <a href="#features" className="hover:text-blue-400 transition-all duration-300 hover:scale-105">Features</a>
                  <a href="#ai" className="hover:text-blue-400 transition-all duration-300 hover:scale-105">AI Moderation</a>
                  <a href="#stats" className="hover:text-blue-400 transition-all duration-300 hover:scale-105">Analytics</a>
                </div>

                <div className="flex items-center space-x-6">
                  <Link 
                    href="/login"
                    className="text-[13px] font-bold uppercase tracking-widest text-gray-400 hover:text-white transition-all duration-300 hidden sm:block"
                  >
                    Log In
                  </Link>
                  <Link 
                    href="/dashboard"
                    className="relative group px-8 py-3 bg-white text-black text-[13px] font-black uppercase tracking-widest rounded-full overflow-hidden transition-all duration-500 hover:shadow-[0_0_30px_rgba(255,255,255,0.2)] hover:scale-105 active:scale-95"
                  >
                    <span className="relative z-10 flex items-center">
                      Dashboard <ChevronRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </nav>
        </div>

        {/* Hero Section */}
        <section className="relative pt-56 pb-32 px-6 lg:px-12">
          <div className="max-w-7xl mx-auto">
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="text-center"
            >
              <motion.div variants={itemVariants} className="inline-flex items-center px-5 py-2 mb-10 rounded-full bg-blue-500/5 border border-blue-500/10 text-blue-400 text-[10px] font-black tracking-[0.25em] uppercase">
                <span className="relative flex h-2 w-2 mr-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                </span>
                Intelligence Redefined
              </motion.div>

              <motion.h1 variants={itemVariants} className="text-7xl md:text-9xl font-black tracking-tighter mb-10 leading-[0.85] uppercase">
                Dominate Your <br />
                <span className="bg-gradient-to-b from-blue-400 via-blue-600 to-indigo-600 bg-clip-text text-transparent drop-shadow-[0_10px_30px_rgba(37,99,235,0.2)]">
                  Community
                </span>
              </motion.h1>

              <motion.p variants={itemVariants} className="text-lg md:text-xl text-gray-400 mb-14 max-w-2xl mx-auto leading-relaxed font-medium">
                The ultimate platform for professional Discord management. AI moderation, 
                deep-core analytics, and seamless automation for the elite.
              </motion.p>
              
              <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-6 justify-center items-center">
                <Link
                  href="/dashboard"
                  className="group relative px-12 py-6 bg-blue-600 rounded-[2rem] font-black text-lg transition-all duration-500 hover:bg-blue-500 hover:scale-105 active:scale-95 shadow-[0_20px_50px_-15px_rgba(37,99,235,0.5)]"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-400/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-[2rem]" />
                  <span className="relative z-10 flex items-center tracking-tight">
                    Start Managing
                    <ChevronRight className="ml-2 w-6 h-6 group-hover:translate-x-1 transition-transform duration-300" />
                  </span>
                </Link>
                <a
                  href="https://discord.com/api/oauth2/authorize?client_id=1469661728190234736&permissions=8&scope=bot%20applications.commands"
                  className="group px-12 py-6 bg-white/5 border border-white/10 rounded-[2rem] font-black text-lg backdrop-blur-md transition-all duration-500 hover:bg-white/10 hover:border-white/20 hover:scale-105 active:scale-95"
                >
                  Add to Discord
                </a>
              </motion.div>
            </motion.div>

            {/* Premium Dashboard Preview */}
            <motion.div
              initial={{ opacity: 0, y: 60, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.6, duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
              className="relative mt-32 max-w-6xl mx-auto group"
            >
              <div className="absolute -inset-2 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-[2.5rem] blur-2xl opacity-10 group-hover:opacity-20 transition-all duration-1000"></div>
              <div className="relative rounded-[2.5rem] border border-white/10 bg-[#080b14] overflow-hidden shadow-[0_40px_100px_-20px_rgba(0,0,0,0.8)]">
                <div className="h-12 border-b border-white/5 bg-white/5 flex items-center px-6 justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
                    <div className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
                    <div className="w-3 h-3 rounded-full bg-[#27c93f]" />
                  </div>
                  <div className="px-4 py-1 bg-white/5 rounded-full text-[10px] font-bold tracking-[0.2em] text-gray-500 uppercase">
                    onne.app / dashboard
                  </div>
                  <div className="w-16" />
                </div>
                <div className="p-8 grid grid-cols-12 gap-6 h-[450px] md:h-[600px]">
                  <div className="col-span-3 space-y-6">
                    <div className="h-24 bg-gradient-to-br from-blue-600/20 to-indigo-600/10 rounded-3xl border border-blue-500/10 p-4">
                      <div className="w-8 h-8 bg-blue-500/20 rounded-xl mb-3" />
                      <div className="h-3 w-20 bg-white/10 rounded" />
                    </div>
                    <div className="space-y-3">
                      {[1,2,3,4,5].map(i => (
                        <div key={i} className="h-10 bg-white/[0.03] rounded-xl flex items-center px-4">
                          <div className="w-4 h-4 bg-white/10 rounded mr-3" />
                          <div className="h-2 w-16 bg-white/5 rounded" />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="col-span-9 space-y-6">
                    <div className="h-full bg-white/[0.02] rounded-[2rem] border border-white/5 p-8">
                       <div className="flex items-center justify-between mb-12">
                         <div className="space-y-3">
                            <div className="h-3 w-32 bg-blue-500/20 rounded-full" />
                            <div className="h-10 w-64 bg-white/10 rounded-2xl" />
                         </div>
                         <div className="h-14 w-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-lg shadow-blue-500/20 flex items-center justify-center">
                            <Sparkles className="w-8 h-8 text-white" />
                         </div>
                       </div>
                       <div className="grid grid-cols-3 gap-6">
                          {[1,2,3].map(i => (
                            <div key={i} className="h-40 bg-white/[0.03] border border-white/5 rounded-3xl p-6 relative overflow-hidden group/card">
                              <div className="absolute top-0 right-0 w-20 h-20 bg-blue-500/5 blur-2xl group-hover/card:bg-blue-500/10 transition-colors" />
                              <div className="w-10 h-10 bg-white/5 rounded-xl mb-4" />
                              <div className="h-2 w-12 bg-white/20 rounded mb-2" />
                              <div className="h-4 w-24 bg-white/10 rounded" />
                            </div>
                          ))}
                       </div>
                       <div className="mt-8 h-48 bg-gradient-to-t from-blue-500/[0.02] to-transparent border border-white/5 rounded-[2rem] flex items-center justify-center relative group/chart">
                          <Activity className="w-16 h-16 text-blue-500/20 group-hover/chart:text-blue-500/40 transition-colors duration-700" />
                          <div className="absolute bottom-6 left-6 right-6 h-px bg-white/5" />
                          <div className="absolute left-6 top-6 bottom-6 w-px bg-white/5" />
                       </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Features Bento Grid */}
        <section id="features" className="py-40 px-6 lg:px-12 relative">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-24 gap-8">
              <div className="max-w-2xl">
                <div className="inline-block px-4 py-1.5 mb-6 rounded-full bg-blue-500/5 border border-blue-500/10 text-blue-400 text-[10px] font-black tracking-[0.2em] uppercase">
                  Feature Set 2026
                </div>
                <h2 className="text-5xl md:text-7xl font-black tracking-tighter uppercase leading-[0.9]">
                  Engineered for <br />
                  <span className="text-blue-500">Peak Performance.</span>
                </h2>
              </div>
              <p className="text-gray-500 font-bold text-lg max-w-sm leading-relaxed">
                A specialized toolkit designed to scale communities from dozens to millions without compromise.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* AI Moderation - Large Card */}
              <motion.div 
                whileHover={{ y: -10 }}
                className="md:col-span-2 p-12 rounded-[3rem] bg-gradient-to-br from-blue-600 to-indigo-800 border border-white/10 group overflow-hidden relative"
              >
                <div className="relative z-10 h-full flex flex-col justify-between">
                  <div>
                    <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mb-10 backdrop-blur-2xl border border-white/10">
                      <Shield className="w-8 h-8 text-white" />
                    </div>
                    <h3 className="text-4xl font-black mb-6 uppercase tracking-tight">Mistral AI Moderation</h3>
                    <p className="text-blue-100/70 font-bold text-xl leading-relaxed max-w-lg">
                      Go beyond simple keyword filters. Our AI understands context, intent, and toxicity, providing human-level moderation 24/7 with zero fatigue.
                    </p>
                  </div>
                  <div className="mt-16 flex flex-wrap gap-4">
                    {['Natural Language', 'Sentiment Analysis', 'Context Awareness'].map(tag => (
                      <div key={tag} className="px-5 py-2.5 bg-white/10 rounded-full text-[10px] font-black uppercase tracking-widest backdrop-blur-md border border-white/5">
                        {tag}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="absolute top-0 right-0 w-1/2 h-full bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.1),transparent)] opacity-50 pointer-events-none" />
                <div className="absolute -bottom-20 -right-20 w-96 h-96 bg-white/10 rounded-full blur-[100px]" />
              </motion.div>

              {/* Real-time Analytics */}
              <motion.div 
                whileHover={{ y: -10 }}
                className="p-12 rounded-[3rem] bg-[#0b0e1a] border border-white/5 group flex flex-col justify-between relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-30 transition-opacity duration-700">
                   <TrendingUp className="w-32 h-32 text-emerald-500" />
                </div>
                <div className="relative z-10">
                  <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-10 border border-emerald-500/10">
                    <TrendingUp className="w-7 h-7 text-emerald-500" />
                  </div>
                  <h3 className="text-3xl font-black mb-4 uppercase tracking-tight">Deep Core <br />Analytics</h3>
                  <p className="text-gray-500 font-bold leading-relaxed">
                    Growth vectors, engagement heatmaps, and trend forecasting at your fingertips.
                  </p>
                </div>
                <div className="mt-12 relative h-16 flex items-end gap-1">
                   {[40, 70, 45, 90, 65, 80, 55, 95, 75].map((h, i) => (
                     <motion.div 
                      key={i}
                      initial={{ height: 0 }}
                      whileInView={{ height: `${h}%` }}
                      transition={{ delay: i * 0.05, duration: 1 }}
                      className="flex-1 bg-emerald-500/20 rounded-t-sm" 
                     />
                   ))}
                </div>
              </motion.div>

              {/* Onboarding */}
              <motion.div 
                whileHover={{ y: -10 }}
                className="p-12 rounded-[3rem] bg-[#0b0e1a] border border-white/5 group flex flex-col justify-between"
              >
                <div>
                  <div className="w-14 h-14 bg-purple-500/10 rounded-2xl flex items-center justify-center mb-10 border border-purple-500/10">
                    <Users className="w-7 h-7 text-purple-500" />
                  </div>
                  <h3 className="text-3xl font-black mb-4 uppercase tracking-tight">Seamless <br />Onboarding</h3>
                  <p className="text-gray-500 font-bold leading-relaxed">
                    Automated welcome sequences and intelligent role distribution systems.
                  </p>
                </div>
                <div className="mt-12 flex -space-x-4">
                  {[1,2,3,4,5].map(i => (
                    <div key={i} className="w-12 h-12 rounded-2xl bg-gradient-to-br from-white/10 to-transparent border-2 border-[#0b0e1a] flex items-center justify-center text-[10px] font-black backdrop-blur-xl">
                      U{i}
                    </div>
                  ))}
                  <div className="w-12 h-12 rounded-2xl bg-blue-600 border-2 border-[#0b0e1a] flex items-center justify-center text-[10px] font-black shadow-lg shadow-blue-500/20">+99</div>
                </div>
              </motion.div>

              {/* Smart Insights - Wide Card */}
              <motion.div 
                whileHover={{ y: -10 }}
                className="md:col-span-2 p-12 rounded-[3rem] bg-white/[0.02] border border-white/10 group overflow-hidden relative"
              >
                <div className="relative z-10 h-full flex flex-col md:flex-row items-center justify-between gap-12">
                  <div className="max-w-md">
                    <div className="w-14 h-14 bg-blue-500/10 rounded-2xl flex items-center justify-center mb-10 border border-blue-500/10">
                      <Activity className="w-7 h-7 text-blue-400" />
                    </div>
                    <h3 className="text-3xl font-black mb-6 uppercase tracking-tight">Predictive Server Health</h3>
                    <p className="text-gray-500 font-bold text-lg leading-relaxed">
                      Our system identifies stagnation patterns, dead-channel risks, and provides actionable intelligence to keep your community thriving.
                    </p>
                  </div>
                  <div className="relative">
                    <div className="w-64 h-64 rounded-full border border-blue-500/10 flex items-center justify-center animate-spin-slow">
                      <div className="w-48 h-48 rounded-full border border-blue-500/20 flex items-center justify-center">
                         <div className="w-32 h-32 rounded-full border border-blue-500/40 flex items-center justify-center">
                            <div className="w-12 h-12 bg-blue-500 rounded-full blur-3xl opacity-40" />
                         </div>
                      </div>
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center">
                       <Sparkles className="w-10 h-10 text-blue-500 drop-shadow-[0_0_15px_rgba(59,130,246,0.5)]" />
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* AI Highlight Section */}
        <section id="ai" className="py-48 px-6 lg:px-12 bg-blue-600/[0.02] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_100%_0%,rgba(37,99,235,0.05)_0%,transparent_50%)]" />
          <div className="max-w-7xl mx-auto relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-24 items-center">
              <div>
                <div className="inline-flex items-center px-5 py-2 mb-8 rounded-full bg-blue-500/10 border border-blue-500/10 text-blue-400 text-[10px] font-black uppercase tracking-[0.25em]">
                  Mistral AI Integration
                </div>
                <h2 className="text-6xl md:text-8xl font-black tracking-tighter mb-12 uppercase leading-[0.85]">
                  Moderation with <br />
                  <span className="text-blue-500">True Context.</span>
                </h2>
                <div className="space-y-10">
                  {[
                    { title: "Nuance Detection", desc: "Our AI understands sarcasm, cultural nuances, and hidden toxicity that bypass standard filters." },
                    { title: "Intelligent Rewriting", desc: "Don't just ban. Our AI suggests positive rephrasing to maintain community standards while educating users." },
                    { title: "Transparent Appeals", desc: "Automated, fair, and logic-driven appeal systems that reduce moderator workload by 80%." }
                  ].map((item, i) => (
                    <div key={i} className="flex items-start space-x-6 group/item">
                      <div className="mt-1 flex-shrink-0 w-8 h-8 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400 group-hover/item:bg-blue-500 group-hover/item:text-white transition-all duration-300 border border-blue-500/10">
                        <CheckCircle className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-black text-white text-2xl uppercase tracking-tight mb-2">{item.title}</h4>
                        <p className="text-gray-500 font-bold text-lg leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative">
                <div className="absolute -inset-10 bg-blue-600 blur-[120px] opacity-10 animate-pulse" />
                <div className="relative bg-[#080b14] border border-white/10 rounded-[3.5rem] p-10 shadow-[0_50px_100px_-30px_rgba(0,0,0,0.9)] font-mono text-sm overflow-hidden">
                  <div className="flex items-center justify-between mb-10">
                    <div className="flex space-x-2.5">
                      <div className="w-3.5 h-3.5 rounded-full bg-red-500/20" />
                      <div className="w-3.5 h-3.5 rounded-full bg-amber-500/20" />
                      <div className="w-3.5 h-3.5 rounded-full bg-emerald-500/20" />
                    </div>
                    <div className="text-[10px] text-blue-400 font-black tracking-[0.3em] uppercase">Core Engine 4.0</div>
                  </div>
                  <div className="space-y-6 text-[13px]">
                    <div className="text-gray-600 font-bold tracking-tight">{'['}SYSTEM{']'} SCANNING MESSAGE...</div>
                    <div className="p-6 bg-red-500/5 border border-red-500/10 rounded-[2rem] text-red-300 font-medium leading-relaxed">
                       "This update is trash, honestly you guys should just give up on this bot."
                    </div>
                    <div className="flex items-center space-x-3 text-blue-400 font-black">
                       <Activity className="w-5 h-5 animate-pulse" />
                       <span className="tracking-widest uppercase text-[11px]">Processing Intent Vectors</span>
                    </div>
                    <div className="p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-[2rem] text-emerald-300 font-medium leading-relaxed relative overflow-hidden">
                       <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500/40" />
                       <div className="font-black mb-3 uppercase text-[10px] tracking-[0.2em] text-emerald-500/60">Suggested Alternative:</div>
                       "I'm disappointed with this update and have some specific feedback on how to make it better."
                    </div>
                    <div className="pt-6 border-t border-white/5 flex justify-between text-[11px] font-black uppercase tracking-[0.2em]">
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
        <section className="py-60 px-6 relative overflow-hidden">
           <div className="absolute inset-0 bg-gradient-to-b from-transparent via-blue-600/[0.03] to-transparent" />
           <div className="max-w-5xl mx-auto relative z-10 text-center">
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
                viewport={{ once: true }}
              >
                <h2 className="text-7xl md:text-9xl font-black tracking-tighter mb-12 uppercase leading-[0.85]">
                  Ready for the <br />
                  <span className="text-blue-500">Next Level?</span>
                </h2>
                <p className="text-2xl text-gray-500 mb-16 font-bold max-w-2xl mx-auto leading-relaxed">
                  Join the elite circle of servers utilizing ONNE to redefine community standards.
                </p>
                <div className="flex flex-col sm:flex-row gap-8 justify-center items-center">
                  <Link
                    href="/dashboard"
                    className="px-16 py-7 bg-white text-black font-black text-xl rounded-[2.5rem] hover:bg-gray-100 hover:scale-110 active:scale-95 transition-all duration-500 shadow-[0_30px_60px_-15px_rgba(255,255,255,0.2)]"
                  >
                    Launch Dashboard
                  </Link>
                  <a
                    href="https://discord.com/api/oauth2/authorize?client_id=1469661728190234736&permissions=8&scope=bot%20applications.commands"
                    className="px-16 py-7 bg-transparent border-2 border-white/10 text-white font-black text-xl rounded-[2.5rem] hover:bg-white/5 hover:border-white/20 hover:scale-110 active:scale-95 transition-all duration-500"
                  >
                    Add to Discord
                  </a>
                </div>
              </motion.div>
           </div>
        </section>

        {/* Footer */}
        <footer className="py-32 px-6 border-t border-white/5 relative z-10 bg-[#04060b]">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-16 mb-24">
              <div className="md:col-span-5">
                <div className="flex items-center space-x-3 mb-10">
                  <Sparkles className="w-8 h-8 text-blue-500" />
                  <span className="text-2xl font-black tracking-tighter uppercase">ONNE</span>
                </div>
                <p className="text-gray-500 font-bold text-lg leading-relaxed max-w-sm mb-10">
                  The professional standard for high-performance Discord communities and AI moderation.
                </p>
                <div className="flex space-x-6">
                   <a href="#" className="w-12 h-12 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center hover:bg-white/10 transition-colors">
                      <Github className="w-6 h-6 text-gray-400" />
                   </a>
                   <a href="#" className="w-12 h-12 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-center hover:bg-white/10 transition-colors">
                      <Activity className="w-6 h-6 text-gray-400" />
                   </a>
                </div>
              </div>
              <div className="md:col-span-2">
                <h4 className="font-black mb-8 uppercase text-[11px] tracking-[0.3em] text-white">Platform</h4>
                <ul className="space-y-5 text-sm font-bold text-gray-500">
                  <li><a href="#" className="hover:text-blue-500 transition-all duration-300">Features</a></li>
                  <li><a href="#" className="hover:text-blue-500 transition-all duration-300">AI Engine</a></li>
                  <li><a href="#" className="hover:text-blue-500 transition-all duration-300">Analytics</a></li>
                  <li><a href="#" className="hover:text-blue-500 transition-all duration-300">Pricing</a></li>
                </ul>
              </div>
              <div className="md:col-span-2">
                <h4 className="font-black mb-8 uppercase text-[11px] tracking-[0.3em] text-white">Resources</h4>
                <ul className="space-y-5 text-sm font-bold text-gray-500">
                  <li><a href="#" className="hover:text-blue-500 transition-all duration-300">Documentation</a></li>
                  <li><a href="#" className="hover:text-blue-500 transition-all duration-300">API Reference</a></li>
                  <li><a href="#" className="hover:text-blue-500 transition-all duration-300">Community</a></li>
                  <li><a href="#" className="hover:text-blue-500 transition-all duration-300">Status</a></li>
                </ul>
              </div>
              <div className="md:col-span-3">
                <h4 className="font-black mb-8 uppercase text-[11px] tracking-[0.3em] text-white">Newsletter</h4>
                <p className="text-gray-500 text-sm font-bold mb-6">Get the latest on AI community management.</p>
                <div className="relative">
                  <input 
                    type="email" 
                    placeholder="Email Address" 
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm font-bold focus:outline-none focus:border-blue-500 transition-colors"
                  />
                  <button className="absolute right-2 top-2 bottom-2 px-4 bg-blue-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-500 transition-colors">
                    Join
                  </button>
                </div>
              </div>
            </div>
            
            <div className="pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
              <p className="text-gray-600 text-[10px] font-black tracking-[0.2em] uppercase">© 2026 ONNE. All rights reserved.</p>
              <div className="flex space-x-10 text-[10px] font-black tracking-[0.2em] uppercase text-gray-600">
                <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
                <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
                <a href="#" className="hover:text-white transition-colors">Cookie Policy</a>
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
