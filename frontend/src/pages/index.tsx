import { useEffect, useState, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { motion, AnimatePresence, useInView } from 'framer-motion';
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
  Menu,
  X,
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

const getUserAvatarSrc = (user: any) => {
  if (!user) return 'https://cdn.discordapp.com/embed/avatars/0.png';

  if (typeof user.avatar === 'string') {
    if (user.avatar.startsWith('http')) {
      return user.avatar;
    }

    if (user.id) {
      return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`;
    }
  }

  if (typeof user.avatarUrl === 'string' && user.avatarUrl.startsWith('http')) {
    return user.avatarUrl;
  }

  return 'https://cdn.discordapp.com/embed/avatars/0.png';
};

function AnimatedCounter({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-50px' });
  const [displayed, setDisplayed] = useState('0');

  useEffect(() => {
    if (!inView) return;
    const match = value.match(/^([\d.]+)(.*)$/);
    if (!match) { setDisplayed(value); return; }
    const target = parseFloat(match[1]);
    const suffix = match[2] || '';
    const duration = 2000;
    const start = performance.now();
    let raf: number;
    function tick(now: number) {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - (1 - t) * (1 - t);
      const current = target * eased;
      const formatted = target % 1 === 0 ? Math.round(current).toString() : current.toFixed(1);
      setDisplayed(formatted + suffix);
      if (t < 1) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value]);

  return <span ref={ref} className={className}>{displayed}</span>;
}

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    const storedUser = localStorage.getItem('saya_user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error('Failed to parse user', e);
      }
    }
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
        <title>Saya | Advanced AI Moderation Bot</title>
        <meta name="description" content="The advanced all-in-one moderation bot. AI chat, Translation, Security, Backup, Auto roles, Announcements, XP leveling, Birthday & more." />
      </Head>

      <div className="relative min-h-screen bg-[#02040a] text-white selection:bg-blue-500/30 selection:text-blue-200 overflow-x-hidden font-sans">
        {/* Animated Background Layers */}
        <div className="fixed inset-0 z-0 pointer-events-none">
          {/* Top sweep Ã¢â‚¬â€ vibrant blend */}
          <div className="absolute top-0 left-0 right-0 h-[80vh] bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(59,130,246,0.2),rgba(99,102,241,0.12),transparent)]" />
          {/* Secondary bottom-right sweep */}
          <div className="absolute bottom-0 right-0 w-[70%] h-[60vh] bg-[radial-gradient(ellipse_60%_70%_at_80%_100%,rgba(99,102,241,0.1),rgba(139,92,246,0.06),transparent)]" />

          {/* Gradient orbs Ã¢â‚¬â€ enhanced blur, richer colors, phase-shifted */}
          <motion.div 
            animate={{ scale: [1, 1.04, 1], opacity: [0.2, 0.35, 0.2] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 0 }}
            className="absolute top-[5%] left-[5%] w-[55%] h-[55%] bg-gradient-to-br from-blue-600/15 via-cyan-500/8 to-transparent rounded-full blur-[180px]" 
          />
          <motion.div 
            animate={{ scale: [1, 1.05, 1], opacity: [0.18, 0.3, 0.18] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 4 }}
            className="absolute bottom-[5%] right-[5%] w-[65%] h-[65%] bg-gradient-to-tl from-indigo-600/15 via-violet-500/10 to-transparent rounded-full blur-[220px]" 
          />
          <motion.div 
            animate={{ scale: [1, 1.08, 1], opacity: [0.12, 0.22, 0.12] }}
            transition={{ duration: 14, repeat: Infinity, ease: "easeInOut", delay: 8 }}
            className="absolute top-1/3 right-[15%] w-[35%] h-[35%] bg-gradient-to-bl from-fuchsia-500/12 via-purple-500/8 to-transparent rounded-full blur-[140px]"
          />
          <motion.div 
            animate={{ scale: [1, 1.1, 1], opacity: [0.1, 0.18, 0.1] }}
            transition={{ duration: 11, repeat: Infinity, ease: "easeInOut", delay: 6 }}
            className="absolute bottom-1/4 left-[10%] w-[40%] h-[40%] bg-gradient-to-tr from-emerald-500/10 via-teal-500/6 to-transparent rounded-full blur-[180px]"
          />
          {/* Deep violet corner fill */}
          <motion.div 
            animate={{ scale: [1, 1.06, 1], opacity: [0.08, 0.16, 0.08] }}
            transition={{ duration: 13, repeat: Infinity, ease: "easeInOut", delay: 10 }}
            className="absolute top-[10%] right-[25%] w-[45%] h-[45%] bg-gradient-to-bl from-violet-600/10 via-fuchsia-500/5 to-transparent rounded-full blur-[200px]"
          />

          {/* Central ambient glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-[70%] bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.05)_0%,rgba(99,102,241,0.02)_40%,transparent_70%)]" />
        </div>

        {/* Grid Overlay with mask */}
        <div className="fixed inset-0 z-0 pointer-events-none opacity-[0.05]" 
             style={{ 
               backgroundImage: `linear-gradient(to right, #ffffff08 1px, transparent 1px), linear-gradient(to bottom, #ffffff08 1px, transparent 1px)`,
               backgroundSize: '60px 60px',
               maskImage: 'radial-gradient(ellipse at center, black 25%, transparent 70%)'
             }} />

        {/* Floating Geometric Decorations */}
        <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
          <motion.div
            animate={{ y: [0, -15, 0], rotate: [0, 10, 0], opacity: [0.08, 0.12, 0.08] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[15%] left-[8%] w-6 h-6 border border-blue-400/20 rounded-md"
          />
          <motion.div
            animate={{ y: [0, 20, 0], rotate: [0, -15, 0], opacity: [0.1, 0.15, 0.1] }}
            transition={{ duration: 15, repeat: Infinity, ease: "easeInOut", delay: 2 }}
            className="absolute top-[30%] right-[12%] w-3 h-3 bg-indigo-400/15 rounded-full"
          />
          <motion.div
            animate={{ x: [0, 15, 0], y: [0, -10, 0], opacity: [0.06, 0.12, 0.06] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 4 }}
            className="absolute top-[60%] left-[5%] w-4 h-4 border border-cyan-400/20 rounded-sm rotate-45"
          />
          <motion.div
            animate={{ x: [0, -12, 0], opacity: [0.07, 0.13, 0.07] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            className="absolute bottom-[25%] right-[8%] w-5 h-5 bg-violet-400/10 rounded-lg rotate-12"
          />
          <motion.div
            animate={{ scale: [1, 1.2, 1], opacity: [0.05, 0.1, 0.05] }}
            transition={{ duration: 14, repeat: Infinity, ease: "easeInOut", delay: 3 }}
            className="absolute top-[45%] left-[50%] w-8 h-8 border border-fuchsia-400/10 rounded-full"
          />
        </div>

        {/* Soft grain texture */}
        <div className="fixed inset-0 z-0 pointer-events-none opacity-[0.035] mix-blend-overlay" 
             style={{
               backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='5' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
               backgroundSize: '128px 128px'
             }} />

        {/* Navigation Wrapper */}
        <div className="fixed top-0 left-0 right-0 z-[100] flex flex-col">
          <LanguageBanner />
          <nav className="w-full border-b border-white/5 bg-[#04060b]/40 backdrop-blur-2xl transition-all duration-300">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
              <div className="flex items-center justify-between h-20">
                <Link href="/" className="flex items-center space-x-3 sm:space-x-4 group cursor-pointer">
                  <div className="relative">
                    <img src="/Sayalogo.png" alt="Saya" className="relative w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 object-contain rounded-full scale-110" />
                  </div>
                  <span className="notranslate text-lg sm:text-xl md:text-2xl font-black tracking-tighter bg-gradient-to-r from-blue-300 via-blue-400 to-blue-500 bg-clip-text text-transparent whitespace-nowrap group-hover:opacity-80 transition-opacity duration-300">
                    Saya
                  </span>
                </Link>
                
                <div className="hidden lg:flex items-center space-x-10 text-[13px] font-bold uppercase tracking-widest">
                  {['Commands','Pricing','Compare','Features'].map((label) => {
                    const href = label === 'Features' ? '#features' : `/${label.toLowerCase()}`;
                    return (
                      <Link key={label} href={href} className="group relative text-gray-300 hover:text-blue-400 transition-all duration-300">
                        {label}
                        <span className="absolute -bottom-1 left-0 w-0 h-[2px] bg-gradient-to-r from-blue-400 to-indigo-500 group-hover:w-full transition-all duration-500 ease-out rounded-full" />
                        <span className="absolute -bottom-1 left-0 w-0 h-[2px] bg-blue-400/30 blur-sm group-hover:w-full transition-all duration-500 ease-out rounded-full" />
                      </Link>
                    );
                  })}
                </div>

                <div className="flex items-center space-x-3 sm:space-x-6">
                  {user ? (
                    <Link href="/dashboard" className="hidden sm:block">
                      <img 
                        src={getUserAvatarSrc(user)} 
                        alt={user.username} 
                        className="w-8 h-8 rounded-full border border-white/10 hover:border-white/30 transition-all"
                        onError={(e) => {
                          e.currentTarget.src = 'https://cdn.discordapp.com/embed/avatars/0.png';
                        }}
                      />
                    </Link>
                  ) : (
                    <Link 
                      href="/login"
                      className="text-[11px] sm:text-[13px] font-bold uppercase tracking-widest text-gray-400 hover:text-white transition-all duration-300 hidden sm:block"
                    >
                      Log In
                    </Link>
                  )}
                  <Link 
                    href={user ? '/dashboard' : '/login'}
                    className="hidden sm:inline-flex relative group px-5 sm:px-8 py-2.5 sm:py-3 bg-white text-black text-[11px] sm:text-[13px] font-black uppercase tracking-widest rounded-full overflow-hidden transition-all duration-500 hover:shadow-[0_0_30px_rgba(255,255,255,0.2)] hover:scale-105 active:scale-95"
                  >
                    <span className="relative z-10 flex items-center">
                      {user ? 'Dashboard' : 'Get Started'} <ChevronRight className="ml-1.5 sm:ml-2 w-3.5 sm:w-4 h-3.5 sm:h-4 group-hover:translate-x-1 transition-transform duration-300" />
                    </span>
                  </Link>
                  {/* Mobile hamburger */}
                  <button
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    className="lg:hidden relative w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 border border-white/10 text-gray-300 hover:text-white hover:bg-white/10 transition-all duration-300 active:scale-90"
                    aria-label="Toggle menu"
                  >
                    {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                  </button>
                </div>
              </div>
            </div>
          </nav>

          {/* Mobile drawer */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setMobileMenuOpen(false)}
                  className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
                />
                <motion.div
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                  className="fixed top-0 right-0 bottom-0 z-[60] w-[280px] sm:w-[320px] bg-[#04060b] border-l border-white/10 lg:hidden flex flex-col"
                >
                  <div className="flex items-center justify-between px-6 h-20 border-b border-white/5">
                    <Link href="/" className="flex items-center space-x-3" onClick={() => setMobileMenuOpen(false)}>
                      <img src="/Sayalogo.png" alt="Saya" className="w-8 h-8 rounded-full" />
                      <span className="text-lg font-black tracking-tighter bg-gradient-to-r from-blue-300 to-blue-500 bg-clip-text text-transparent">Saya</span>
                    </Link>
                    <button
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 border border-white/10 text-gray-300 hover:text-white transition-all"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <nav className="flex-1 px-4 py-6 space-y-1">
                    {[
                      { label: 'Commands', href: '/commands' },
                      { label: 'Pricing', href: '/pricing' },
                      { label: 'Compare', href: '/compare' },
                      { label: 'Features', href: '#features' },
                    ].map((item) => (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center h-12 px-4 rounded-xl text-sm font-bold text-gray-300 hover:text-white hover:bg-white/5 transition-all duration-300"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </nav>
                  <div className="px-4 py-6 border-t border-white/5 space-y-3">
                    {user ? (
                      <div className="flex items-center space-x-3 px-4">
                        <img src={getUserAvatarSrc(user)} alt="" className="w-8 h-8 rounded-full border border-white/10" />
                        <span className="text-sm font-medium text-gray-300 truncate">{user.username}</span>
                      </div>
                    ) : (
                      <Link
                        href="/login"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center justify-center h-11 rounded-xl border border-white/10 text-sm font-bold text-gray-300 hover:text-white hover:bg-white/5 transition-all"
                      >
                        Log In
                      </Link>
                    )}
                    <Link
                      href={user ? '/dashboard' : '/login'}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-center h-11 rounded-xl bg-white text-black text-sm font-black uppercase tracking-wider hover:bg-gray-100 transition-all"
                    >
                      {user ? 'Dashboard' : 'Get Started'} <ChevronRight className="ml-2 w-4 h-4" />
                    </Link>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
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
              <motion.div variants={itemVariants} className="group inline-flex items-center px-3 py-1 mb-8 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-bold tracking-wider uppercase backdrop-blur-sm hover:bg-blue-500/20 transition-all duration-500">
                <span className="relative flex h-1.5 w-1.5 mr-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-blue-500"></span>
                </span>
                <span className="group-hover:animate-shimmer">Advanced AI Security</span>
              </motion.div>

              <motion.h1 variants={itemVariants} className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-tight mb-6 leading-[1.1] sm:leading-[1.05] text-white">
                Ultimate AI <br />
                <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-cyan-400 bg-clip-text text-transparent animate-gradient-x bg-[length:200%_200%] drop-shadow-[0_0_15px_rgba(59,130,246,0.3)]">
                  Moderation
                </span>
              </motion.h1>

              <motion.p variants={itemVariants} className="text-base sm:text-lg text-gray-400 mb-10 max-w-3xl mx-auto leading-relaxed font-medium px-4">
                The advanced all-in-one moderation bot. Featuring AI chat, Translation, Security, 
                Backup, Auto roles, Announcements, XP leveling, Birthdays, & more. 
                Professional tools to grow and protect your community.
              </motion.p>
              
              <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-4 justify-center items-center w-full max-w-md mx-auto sm:max-w-none mb-12">
                <Link
                  href={user ? '/dashboard' : '/login'}
                  className="group relative w-full sm:w-auto px-8 py-3.5 bg-blue-600 rounded-full font-bold text-sm text-white transition-all duration-300 hover:bg-blue-500 hover:shadow-[0_0_20px_rgba(37,99,235,0.4)] hover:-translate-y-0.5 active:translate-y-0"
                >
                  <span className="relative z-10 flex items-center justify-center">
                    {user ? 'Dashboard' : 'Start Managing'}
                    <ChevronRight className="ml-2 w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </Link>
                <a
                  href="https://discord.com/api/oauth2/authorize?client_id=1469661728190234736&permissions=8&scope=bot%20applications.commands"
                  className="group w-full sm:w-auto px-8 py-3.5 bg-white/5 border border-white/10 rounded-full font-bold text-sm text-white backdrop-blur-sm transition-all duration-300 hover:bg-white/10 hover:border-white/20 hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center"
                >
                  Add to Discord
                </a>
              </motion.div>

              <motion.div 
                variants={itemVariants} 
                className="flex flex-col items-center justify-center space-y-4 opacity-50"
              >
                 <div className="h-px w-12 bg-gradient-to-r from-transparent via-blue-500/50 to-transparent" />
                 <span className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-400/80">
                   Trusted by 12,000+ Communities
                 </span>
              </motion.div>
            </motion.div>

            {/* Premium Dashboard Preview */}
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.98 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 1.2, ease: [0.2, 0.8, 0.2, 1] }}
              viewport={{ once: true, margin: "-100px" }}
              className="relative mt-20 sm:mt-24 max-w-5xl mx-auto w-full group"
            >
              <div className="absolute -inset-1 bg-gradient-to-b from-blue-500/20 to-transparent rounded-2xl blur-xl opacity-20 group-hover:opacity-30 transition-all duration-700"></div>
              <div className="relative rounded-2xl border border-white/10 bg-[#080b14] overflow-hidden shadow-2xl">
                <div className="h-10 border-b border-white/5 bg-white/[0.02] flex items-center px-4 justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
                    <div className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]" />
                    <div className="w-2.5 h-2.5 rounded-full bg-[#27c93f]" />
                  </div>
                  <div className="px-3 py-1 bg-black/20 rounded-md text-[10px] font-medium text-gray-500 font-mono">
                    Saya.app/dashboard
                  </div>
                  <div className="w-10" />
                </div>
                <div className="p-4 sm:p-6 flex flex-col md:grid md:grid-cols-12 gap-4 md:gap-6 min-h-[400px] md:h-[600px]">
                  {/* Sidebar - Hidden on mobile for cleaner look */}
                  <div className="hidden md:block col-span-3 space-y-4">
                    <div className="h-20 bg-blue-600/5 rounded-xl border border-blue-500/10 p-4 flex flex-col justify-center">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                          <LayoutDashboard className="w-4 h-4 text-blue-400" />
                        </div>
                        <div className="space-y-1.5">
                          <div className="h-1.5 w-16 bg-white/10 rounded-full" />
                          <div className="h-1.5 w-10 bg-white/5 rounded-full" />
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1">
                      {[
                        { icon: Shield, label: 'Moderation' },
                        { icon: Users, label: 'Members' },
                        { icon: MessageSquare, label: 'Auto-Mod' },
                        { icon: TrendingUp, label: 'Analytics' },
                        { icon: Settings, label: 'Settings' }
                      ].map((item, i) => (
                        <div key={i} className={`h-10 rounded-lg flex items-center px-3 transition-colors ${i === 0 ? 'bg-white/5 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
                          <item.icon className="w-4 h-4 mr-3" />
                          <span className="text-[11px] font-medium">{item.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Main Content */}
                  <div className="col-span-12 md:col-span-9 space-y-4">
                    <div className="h-full bg-white/[0.02] rounded-xl border border-white/5 p-4 sm:p-6">
                       <div className="flex items-center justify-between mb-6">
                         <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              <div className="h-1.5 w-24 bg-white/10 rounded-full" />
                            </div>
                            <div className="text-lg font-bold text-white">System Overview</div>
                         </div>
                         <div className="w-8 h-8 bg-blue-500/10 rounded-lg flex items-center justify-center">
                            <Sparkles className="w-4 h-4 text-blue-400" />
                         </div>
                       </div>
                       
                       {/* Stats Grid */}
                       <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
                          {[
                            { label: 'Active Users', value: '12.4k', growth: '+14%', color: 'blue' },
                            { label: 'Threats Blocked', value: '1,284', growth: '+8%', color: 'emerald' },
                            { label: 'AI Responses', value: '45.2k', growth: '+22%', color: 'indigo' }
                          ].map((stat, i) => (
                            <div key={i} className={`h-24 bg-black/20 border border-white/5 rounded-xl p-4 relative overflow-hidden group/card ${i === 2 ? 'block' : ''}`}>
                              <div className="relative z-10 flex flex-col justify-between h-full">
                                <div className="text-[10px] font-medium text-gray-500">{stat.label}</div>
                                <div>
                                  <div className="text-xl font-bold text-white mb-0.5">{stat.value}</div>
                                  <div className="text-[10px] font-medium text-emerald-500">{stat.growth} this week</div>
                                </div>
                              </div>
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
        <section id="features" className="py-24 sm:py-32 px-4 sm:px-6 lg:px-8 relative">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-8">
              <div className="max-w-2xl">
                <div className="inline-block px-3 py-1 mb-6 rounded-full bg-blue-500/5 border border-blue-500/10 text-blue-400 text-[10px] font-bold tracking-wider uppercase">
                  Feature Set 2026
                </div>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white mb-2">
                  Engineered for <br />
                  <span className="text-blue-500">Peak Performance</span>
                </h2>
              </div>
              <p className="text-gray-400 font-medium text-sm sm:text-base max-w-sm leading-relaxed">
                A specialized toolkit designed to scale communities from dozens to millions without compromise.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* AI Moderation - Large Card */}
              <motion.div 
                whileHover={{ y: -6, boxShadow: '0 20px 60px -15px rgba(59,130,246,0.15)' }}
                className="md:col-span-2 p-8 rounded-3xl bg-gradient-to-br from-blue-900/20 to-indigo-900/20 border border-white/5 group overflow-hidden relative backdrop-blur-sm transition-all duration-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:border-blue-500/20"
              >
                {/* Gradient border glow on hover */}
                <div className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" 
                     style={{ 
                       background: 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(99,102,241,0.08), transparent 50%)',
                       mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                       maskComposite: 'exclude',
                       padding: '1px'
                     }} 
                />
                <div className="relative z-10 h-full flex flex-col justify-between">
                  <div>
                    <motion.div 
                      whileHover={{ rotate: [0, -10, 10, -5, 0], scale: 1.1 }}
                      transition={{ duration: 0.5 }}
                      className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center mb-6 border border-blue-500/20 group-hover:bg-blue-500/20 group-hover:border-blue-500/40 transition-all duration-300"
                    >
                      <Shield className="w-6 h-6 text-blue-400 group-hover:text-blue-300 transition-colors duration-300" />
                    </motion.div>
                    <h3 className="text-xl sm:text-2xl font-bold mb-3 text-white tracking-tight">Mistral AI Moderation</h3>
                    <p className="text-gray-400 text-sm leading-relaxed max-w-md">
                      Go beyond simple keyword filters. Our AI understands context, intent, and toxicity, providing human-level moderation 24/7.
                    </p>
                  </div>
                  <div className="mt-8 flex flex-wrap gap-2">
                    {['Natural Language', 'Sentiment Analysis', 'Context Awareness'].map(tag => (
                      <div key={tag} className="px-3 py-1.5 bg-white/5 rounded-full text-[10px] font-medium text-blue-200/70 border border-white/5 hover:bg-blue-500/15 hover:text-blue-200 hover:border-blue-500/30 transition-all duration-300 cursor-default">
                        {tag}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="absolute top-0 right-0 w-1/2 h-full bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.1),transparent)] opacity-50 pointer-events-none" />
              </motion.div>

              {/* Real-time Analytics */}
              <motion.div 
                whileHover={{ y: -6, boxShadow: '0 20px 60px -15px rgba(16,185,129,0.15)' }}
                className="p-8 rounded-3xl bg-white/[0.03] border border-white/5 group flex flex-col justify-between relative overflow-hidden backdrop-blur-sm transition-all duration-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:border-emerald-500/20"
              >
                <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-20 transition-opacity duration-500">
                   <TrendingUp className="w-24 h-24 text-emerald-500" />
                </div>
                <div className="relative z-10">
                  <motion.div 
                    whileHover={{ rotate: [0, -8, 8, -4, 0], scale: 1.1 }}
                    transition={{ duration: 0.5 }}
                    className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center mb-6 border border-emerald-500/20 group-hover:bg-emerald-500/20 group-hover:border-emerald-500/40 transition-all duration-300"
                  >
                    <TrendingUp className="w-6 h-6 text-emerald-500 group-hover:text-emerald-400 transition-colors duration-300" />
                  </motion.div>
                  <h3 className="text-xl font-bold mb-2 text-white tracking-tight">Deep Core Analytics</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">
                    Growth vectors, engagement heatmaps, and trend forecasting.
                  </p>
                </div>
                <div className="mt-8 relative h-12 flex items-end gap-1">
                   {[40, 70, 45, 90, 65, 80, 55, 95, 75].map((h, i) => (
                     <motion.div 
                      key={i}
                      initial={{ height: 0 }}
                      whileInView={{ height: `${h}%` }}
                      transition={{ delay: i * 0.05, duration: 1 }}
                      viewport={{ once: true }}
                      className="flex-1 bg-emerald-500/20 rounded-t-[2px]" 
                     />
                   ))}
                </div>
              </motion.div>

              {/* Onboarding */}
              <motion.div 
                whileHover={{ y: -6, boxShadow: '0 20px 60px -15px rgba(139,92,246,0.15)' }}
                className="p-8 rounded-3xl bg-white/[0.03] border border-white/5 group flex flex-col justify-between backdrop-blur-sm transition-all duration-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:border-purple-500/20"
              >
                <div>
                  <motion.div 
                    whileHover={{ rotate: [0, -10, 10, -5, 0], scale: 1.1 }}
                    transition={{ duration: 0.5 }}
                    className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center mb-6 border border-purple-500/20 group-hover:bg-purple-500/20 group-hover:border-purple-500/40 transition-all duration-300"
                  >
                    <Users className="w-6 h-6 text-purple-500 group-hover:text-purple-400 transition-colors duration-300" />
                  </motion.div>
                  <h3 className="text-xl font-bold mb-2 text-white tracking-tight">Seamless Onboarding</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">
                    Automated welcome sequences and intelligent role distribution.
                  </p>
                </div>
                <div className="mt-8 flex -space-x-3">
                  {[1,2,3,4,5].map(i => (
                    <div key={i} className="w-10 h-10 rounded-full bg-[#1a1d2d] border border-white/10 flex items-center justify-center text-[10px] text-gray-400 font-bold">
                      U{i}
                    </div>
                  ))}
                  <div className="w-10 h-10 rounded-full bg-blue-600 border border-blue-500 flex items-center justify-center text-[10px] text-white font-bold shadow-lg shadow-blue-500/20">+99</div>
                </div>
              </motion.div>

              {/* Smart Insights - Wide Card */}
              <motion.div 
                whileHover={{ y: -6, boxShadow: '0 20px 60px -15px rgba(59,130,246,0.12)' }}
                className="md:col-span-2 p-8 rounded-3xl bg-white/[0.03] border border-white/5 group overflow-hidden relative backdrop-blur-sm transition-all duration-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:border-blue-500/20"
              >
                <div className="relative z-10 h-full flex flex-col md:flex-row items-center justify-between gap-8">
                  <div className="max-w-md">
                    <motion.div 
                      whileHover={{ rotate: [0, -10, 10, -5, 0], scale: 1.1 }}
                      transition={{ duration: 0.5 }}
                      className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center mb-6 border border-blue-500/20 group-hover:bg-blue-500/20 group-hover:border-blue-500/40 transition-all duration-300"
                    >
                      <Activity className="w-6 h-6 text-blue-400 group-hover:text-blue-300 transition-colors duration-300" />
                    </motion.div>
                    <h3 className="text-xl font-bold mb-3 text-white tracking-tight">Predictive Server Health</h3>
                    <p className="text-gray-400 text-sm leading-relaxed">
                      Our system identifies stagnation patterns, dead-channel risks, and provides actionable intelligence to keep your community thriving.
                    </p>
                  </div>
                  <div className="relative scale-75 sm:scale-100">
                    <div className="w-48 h-48 rounded-full border border-blue-500/10 flex items-center justify-center animate-spin-slow">
                      <div className="w-36 h-36 rounded-full border border-blue-500/20 flex items-center justify-center">
                         <div className="w-24 h-24 rounded-full border border-blue-500/30 flex items-center justify-center">
                            <div className="w-12 h-12 bg-blue-500/50 rounded-full blur-2xl opacity-50" />
                         </div>
                      </div>
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center">
                       <Sparkles className="w-8 h-8 text-blue-400 animate-pulse" />
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section id="stats" className="py-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden border-y border-white/5 bg-white/[0.01]">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {[
                { label: 'Total Servers', value: '12K+', color: 'text-blue-400' },
                { label: 'Active Users', value: '2.4M', color: 'text-indigo-400' },
                { label: 'AI Actions/Day', value: '850K', color: 'text-purple-400' },
                { label: 'Uptime', value: '99.9%', color: 'text-emerald-400' }
              ].map((stat, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1, duration: 0.5 }}
                  viewport={{ once: true }}
                  className="relative group p-6 rounded-2xl bg-white/[0.02] border border-white/5 text-center hover:bg-white/[0.04] transition-colors"
                >
                  <AnimatedCounter value={stat.value} className={`text-3xl sm:text-4xl font-bold tracking-tight mb-1 ${stat.color}`} />
                  <div className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
                    {stat.label}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* AI Highlight Section */}
        <section id="ai" className="py-24 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_100%_0%,rgba(37,99,235,0.05)_0%,transparent_50%)] pointer-events-none" />
          <div className="max-w-7xl mx-auto relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                <div className="inline-flex items-center px-3 py-1 mb-6 rounded-full bg-blue-500/5 border border-blue-500/10 text-blue-400 text-[10px] font-bold uppercase tracking-widest">
                  Mistral AI Integration
                </div>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-8 text-white">
                  Moderation with <br />
                  <span className="text-blue-500">True Context</span>
                </h2>
                <div className="space-y-8">
                  {[
                    { title: "Nuance Detection", desc: "Our AI understands sarcasm, cultural nuances, and hidden toxicity that bypass standard filters." },
                    { title: "Intelligent Rewriting", desc: "Don't just ban. Our AI suggests positive rephrasing to maintain community standards while educating users." },
                    { title: "Transparent Appeals", desc: "Automated, fair, and logic-driven appeal systems that reduce moderator workload by 80%." }
                  ].map((item, i) => (
                    <div key={i} className="flex items-start space-x-4 group/item">
                      <div className="mt-1 flex-shrink-0 w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400 border border-blue-500/10">
                        <CheckCircle className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-lg mb-1">{item.title}</h4>
                        <p className="text-gray-400 text-sm leading-relaxed max-w-sm">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative">
                <div className="absolute -inset-10 bg-blue-600 blur-[100px] opacity-10 animate-pulse" />
                <div className="relative bg-[#080b14]/80 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-sm font-mono text-sm overflow-hidden group/term">
                  {/* Scanline overlay */}
                  <div className="absolute inset-0 pointer-events-none opacity-[0.04] bg-gradient-to-b from-transparent via-white/5 to-transparent animate-scanline" />
                  {/* Corner glow */}
                  <div className="absolute -top-20 -right-20 w-40 h-40 bg-blue-500/5 rounded-full blur-[60px] opacity-0 group-hover/term:opacity-100 transition-opacity duration-700" />
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex space-x-2">
                      <div className="w-3 h-3 rounded-full bg-red-500/20 border border-red-500/30" />
                      <div className="w-3 h-3 rounded-full bg-amber-500/20 border border-amber-500/30" />
                      <div className="w-3 h-3 rounded-full bg-emerald-500/20 border border-emerald-500/30" />
                    </div>
                    <div className="text-[10px] text-blue-400 font-bold tracking-widest uppercase">Core Engine 4.0</div>
                  </div>
                  <div className="space-y-4 text-xs sm:text-sm">
                    <div className="text-gray-500 font-medium tracking-tight">{'['}SYSTEM{']'} SCANNING MESSAGE...</div>
                    <div className="p-4 bg-red-500/5 border border-red-500/10 rounded-xl text-red-300/90 font-medium leading-relaxed">
                       "This update is trash, honestly you guys should just give up on this bot."
                    </div>
                    <div className="flex items-center space-x-3 text-blue-400 font-bold">
                       <Activity className="w-4 h-4 animate-pulse" />
                       <span className="tracking-widest uppercase text-[10px]">Processing Intent Vectors</span>
                    </div>
                    <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-xl text-emerald-300/90 font-medium leading-relaxed relative overflow-hidden">
                       <div className="absolute top-0 left-0 w-0.5 h-full bg-emerald-500/40" />
                       <div className="font-bold mb-2 uppercase text-[9px] tracking-widest text-emerald-500/60">Suggested Alternative:</div>
                       "I'm disappointed with this update and have some specific feedback on how to make it better."
                    </div>
                    <div className="pt-4 border-t border-white/5 flex flex-col sm:flex-row justify-between gap-2 text-[10px] font-bold uppercase tracking-wider">
                      <span className="text-gray-500">Sentiment: <span className="text-red-400">Negative (98%)</span></span>
                      <span className="text-gray-500">Action: <span className="text-blue-400">Educate</span></span>
                    </div>
                    <div className="text-gray-500 text-xs mt-2 font-medium tracking-tight flex items-center">
                      <span>{'['}READY{']'} awaiting input</span>
                      <span className="inline-block w-2 h-4 bg-blue-400 ml-1.5 animate-cursor-blink" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Teaser */}
        <section className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-5xl mx-auto rounded-3xl border border-white/10 bg-white/[0.03] p-8 sm:p-12 backdrop-blur-sm relative group overflow-hidden transition-shadow duration-500 hover:shadow-[0_0_40px_-10px_rgba(59,130,246,0.2)]">
            {/* Animated gradient border overlay */}
            <div className="absolute inset-[-1px] rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"
                 style={{
                   background: 'linear-gradient(135deg, rgba(59,130,246,0.2), rgba(99,102,241,0.1), rgba(139,92,246,0.2), rgba(59,130,246,0.2))',
                   backgroundSize: '300% 300%',
                   mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                   maskComposite: 'exclude',
                   padding: '1px',
                 }}
            >
              <motion.div 
                animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-[-1px] rounded-3xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(59,130,246,0.3), rgba(99,102,241,0.15), rgba(139,92,246,0.3), rgba(59,130,246,0.3))',
                  backgroundSize: '300% 300%',
                  mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                  maskComposite: 'exclude',
                  padding: '1px',
                }}
              />
            </div>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
              <div>
                <h3 className="text-3xl sm:text-4xl font-black text-white mb-3">Simple Pricing, Better Value</h3>
                <p className="text-gray-400 max-w-2xl">
                  Saya is built to stay affordable while giving you powerful moderation, translation, backups, and analytics in one stack.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link href="/pricing" className="px-6 py-3 rounded-full bg-blue-600 text-white font-bold text-sm hover:bg-blue-500 transition-colors text-center hover:shadow-[0_0_20px_rgba(37,99,235,0.4)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300">
                  View Pricing
                </Link>
                <Link href="/compare" className="px-6 py-3 rounded-full border border-white/20 text-white font-bold text-sm hover:bg-white/10 transition-colors text-center hover:border-white/30 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300">
                  Compare Bots
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-24 sm:py-32 px-4 sm:px-6 relative overflow-hidden">
           {/* Large ambient glow */}
           <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
             <div className="w-[600px] h-[600px] bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.08)_0%,rgba(99,102,241,0.03)_30%,transparent_70%)] blur-[80px]" />
             <motion.div 
               animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.8, 0.5] }}
               transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
               className="absolute w-[300px] h-[300px] bg-blue-500/5 rounded-full blur-[100px]"
             />
           </div>
           <div className="max-w-4xl mx-auto relative z-10 text-center">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                viewport={{ once: true }}
              >
                <h2 className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight mb-6 text-white">
                  Ready for the <br />
                  <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-cyan-400 bg-clip-text text-transparent animate-gradient-x bg-[length:200%_200%]">
                    Next Level?
                  </span>
                </h2>
                <p className="text-base sm:text-lg text-gray-400 mb-10 font-medium max-w-xl mx-auto leading-relaxed">
                  Join the elite circle of servers utilizing Saya to redefine community standards.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center items-center w-full max-w-md mx-auto sm:max-w-none">
                  <Link
                    href={user ? '/dashboard' : '/login'}
                    className="w-full sm:w-auto px-8 py-4 bg-white text-black font-bold text-sm rounded-full hover:bg-gray-100 hover:-translate-y-1 transition-all duration-300 shadow-[0_10px_20px_-5px_rgba(255,255,255,0.1)]"
                  >
                    {user ? 'Launch Dashboard' : 'Get Started'}
                  </Link>
                  <a
                    href="https://discord.com/api/oauth2/authorize?client_id=1469661728190234736&permissions=8&scope=bot%20applications.commands"
                    className="w-full sm:w-auto px-8 py-4 bg-transparent border border-white/10 text-white font-bold text-sm rounded-full hover:bg-white/5 hover:border-white/20 hover:-translate-y-1 transition-all duration-300 flex items-center justify-center"
                  >
                    Add to Discord
                  </a>
                </div>
              </motion.div>
           </div>
        </section>

        {/* Footer */}
        <footer className="py-16 px-4 sm:px-6 border-t border-white/5 relative z-10 bg-[#02040a]">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-16 mb-16">
              <div className="md:col-span-4">
                <Link href="/" className="flex items-center space-x-3 mb-6 group">
                  <div className="relative">
                    <img src="/Sayalogo.png" alt="Saya" className="w-8 h-8 sm:w-10 sm:h-10 rounded-full relative z-10" />
                  </div>
                  <span className="notranslate text-lg sm:text-xl font-bold tracking-tight text-white">Saya</span>
                </Link>
                <p className="text-gray-500 text-sm leading-relaxed max-w-sm mb-8">
                  Elevating community management through advanced AI orchestration and real-time performance analytics.
                </p>
                <div className="flex items-center space-x-3">
                  {[
                    { icon: TopGGIcon, href: "https://top.gg/bot/1469661728190234736", label: "Top.gg" },
                    { icon: DiscordIcon, href: "https://discord.com/api/oauth2/authorize?client_id=1469661728190234736&permissions=8&scope=bot%20applications.commands", label: "Discord" }
                  ].map((social, i) => (
                    <a 
                      key={i} 
                      href={social.href} 
                      className="h-9 px-4 rounded-lg bg-white/5 border border-white/10 flex items-center space-x-2 text-gray-400 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all duration-300 active:scale-95"
                    >
                      <social.icon className="w-4 h-4" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">{social.label}</span>
                    </a>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:col-span-8 gap-8 sm:gap-12">
                <div className="col-span-1">
                  <h4 className="font-bold mb-6 text-xs uppercase tracking-widest text-gray-500">Platform</h4>
                  <ul className="space-y-3 text-sm font-medium text-gray-400">
                    {['Features', 'AI Engine', 'Analytics', 'Enterprise'].map(item => (
                      <li key={item}>
                        <a href="#" className="flex items-center group hover:text-blue-400 transition-colors">
                          {item}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="col-span-1">
                  <h4 className="font-bold mb-6 text-xs uppercase tracking-widest text-gray-500">Resources</h4>
                  <ul className="space-y-3 text-sm font-medium text-gray-400">
                    <li><Link href="/commands" className="hover:text-blue-400 transition-colors">Commands</Link></li>
                    {['Documentation', 'Community', 'Status'].map(item => (
                      <li key={item}><a href="#" className="hover:text-blue-400 transition-colors">{item}</a></li>
                    ))}
                  </ul>
                </div>
                <div className="col-span-1 sm:col-span-1">
                  <h4 className="font-bold mb-6 text-xs uppercase tracking-widest text-gray-500">Company</h4>
                  <ul className="space-y-3 text-sm font-medium text-gray-400">
                    {['About Us', 'Contact', 'Terms', 'Privacy'].map(item => (
                      <li key={item}><a href="#" className="hover:text-blue-400 transition-colors">{item}</a></li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
            
            <div className="pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="flex flex-col md:flex-row items-center gap-4 md:gap-8">
                <p className="text-gray-600 text-[10px] font-bold tracking-widest uppercase">Ã‚Â© 2026 Saya LABS INC.</p>
                <div className="h-3 w-px bg-white/10 hidden md:block" />
                <div className="flex gap-6 text-[10px] font-bold tracking-widest uppercase text-gray-600">
                  <Link href="/privacy" className="hover:text-gray-400 transition-colors">Privacy</Link>
                  <Link href="/terms" className="hover:text-gray-400 transition-colors">Terms</Link>
                </div>
              </div>
              <div className="flex items-center space-x-2 text-[10px] font-bold tracking-widest uppercase text-emerald-500/80">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse-dot" />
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
        @keyframes gradient-x {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .animate-gradient-x {
          animation: gradient-x 4s ease infinite;
        }
        @keyframes cursor-blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        .animate-cursor-blink {
          animation: cursor-blink 1.2s step-end infinite;
        }
        @keyframes scanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        .animate-scanline {
          animation: scanline 6s linear infinite;
        }
        @keyframes shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        .animate-shimmer {
          background-size: 200% auto;
          animation: shimmer 3s ease-in-out infinite;
        }
        @keyframes pulse-dot {
          0%, 100% { box-shadow: 0 0 4px rgba(16, 185, 129, 0.4); transform: scale(1); }
          50% { box-shadow: 0 0 16px rgba(16, 185, 129, 0.9); transform: scale(1.4); }
        }
        .animate-pulse-dot {
          animation: pulse-dot 2s ease-in-out infinite;
        }
        html {
          scroll-behavior: smooth;
          background: #02040a;
        }
        ::-webkit-scrollbar {
          width: 10px;
        }
        ::-webkit-scrollbar-track {
          background: #02040a;
        }
        ::-webkit-scrollbar-thumb {
          background: #1e293b;
          border-radius: 5px;
          border: 3px solid #02040a;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: #334155;
        }
      `}</style>
    </>
  );
}
