import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ChevronRight, Shield, Lock, Server, Database, Trash2, Globe, Mail, FileText, Users, Cookie, Download, Gavel, ExternalLink, CheckCircle, AlertTriangle, MessageSquare, Settings, BarChart3, CreditCard } from 'lucide-react';

const SECTIONS = [
  { id: 'introduction', title: 'Introduction', icon: FileText },
  { id: 'information', title: 'Information We Collect', icon: Database },
  { id: 'legal-bases', title: 'Legal Bases (GDPR)', icon: Gavel },
  { id: 'usage', title: 'How We Use Your Data', icon: Shield },
  { id: 'storage-security', title: 'Storage & Security', icon: Lock },
  { id: 'retention', title: 'Data Retention & Deletion', icon: Trash2 },
  { id: 'your-rights', title: 'Your Rights', icon: Users },
  { id: 'sharing', title: 'Data Sharing & Third Parties', icon: Globe },
  { id: 'transfers', title: 'International Transfers', icon: Server },
  { id: 'children', title: 'Children\'s Privacy', icon: Cookie },
  { id: 'cookies', title: 'Cookies & Tracking', icon: Cookie },
  { id: 'changes', title: 'Changes to This Policy', icon: FileText },
  { id: 'contact', title: 'Contact Us', icon: Mail },
];

export default function PrivacyPolicy() {
  const [mounted, setMounted] = useState(false);
  const [activeSection, setActiveSection] = useState('introduction');

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const handleScroll = () => {
      const scrollPos = window.scrollY + 200;
      for (let i = SECTIONS.length - 1; i >= 0; i--) {
        const el = document.getElementById(SECTIONS[i].id);
        if (el && el.offsetTop <= scrollPos) {
          setActiveSection(SECTIONS[i].id);
          break;
        }
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [mounted]);

  if (!mounted) return null;

  return (
    <>
      <Head>
        <title>Privacy Policy | Saya</title>
        <meta name="description" content="Saya Privacy Policy Ã¢â‚¬â€ Learn how we collect, use, encrypt, store, and protect your data. GDPR, UK, Canada, and CCPA compliant." />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="Privacy Policy | Saya" />
        <meta property="og:description" content="Your privacy matters. Read how Saya handles, encrypts, and protects your personal data across all regions." />
      </Head>

      <div className="relative min-h-screen bg-[#04060b] text-white selection:bg-blue-500/30 selection:text-blue-200 overflow-x-hidden">
        {/* Animated Background Layers */}
        <div className="fixed inset-0 z-0 pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px] animate-pulse opacity-40" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-600/10 rounded-full blur-[150px] animate-pulse opacity-30" style={{ animationDelay: '3s' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.03)_0%,transparent_70%)]" />
          <div className="absolute top-[30%] left-[60%] w-[30%] h-[30%] bg-violet-600/8 rounded-full blur-[100px] animate-pulse opacity-20" style={{ animationDelay: '5s' }} />
        </div>

        {/* Grid Overlay */}
        <div className="fixed inset-0 z-0 pointer-events-none opacity-[0.08]"
             style={{
               backgroundImage: `linear-gradient(to right, #ffffff05 1px, transparent 1px), linear-gradient(to bottom, #ffffff05 1px, transparent 1px)`,
               backgroundSize: '60px 60px',
               maskImage: 'radial-gradient(circle at center, black, transparent 80%)'
             }} />

        {/* Noise Overlay */}
        <div className="fixed inset-0 z-0 pointer-events-none opacity-[0.02]"
             style={{
               backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
               backgroundRepeat: 'repeat',
               backgroundSize: '256px 256px',
             }} />

        {/* Navigation */}
        <div className="fixed top-0 left-0 right-0 z-[100] flex flex-col">
          <nav className="w-full border-b border-white/5 bg-[#04060b]/60 backdrop-blur-2xl transition-all duration-300">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
              <div className="flex items-center justify-between h-16 sm:h-20">
                <Link href="/" className="flex items-center space-x-3 group cursor-pointer shrink-0">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-indigo-500/20 rounded-full blur-xl" />
                    <img src="/Sayalogo.png" alt="Saya" className="relative w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16 object-contain rounded-full scale-110" />
                  </div>
                  <span className="notranslate text-xl sm:text-2xl md:text-4xl font-black tracking-tighter bg-gradient-to-r from-white via-white to-blue-400 bg-[length:200%_auto] bg-clip-text text-transparent group-hover:bg-right transition-all duration-700">
                    Saya
                  </span>
                </Link>

                <div className="hidden md:flex items-center space-x-10 text-[13px] font-bold uppercase tracking-widest text-gray-500">
                  <Link href="/commands" className="hover:text-blue-400 transition-all duration-300">Commands</Link>
                  <Link href="/#features" className="hover:text-blue-400 transition-all duration-300">Features</Link>
                  <Link href="/#stats" className="hover:text-blue-400 transition-all duration-300">Analytics</Link>
                </div>

                <div className="flex items-center space-x-3 sm:space-x-6">
                  <Link
                    href="/login"
                    className="hidden sm:block text-[13px] font-bold uppercase tracking-widest text-gray-400 hover:text-white transition-all duration-300"
                  >
                    Log In
                  </Link>
                  <Link
                    href="/dashboard"
                    className="relative group px-5 sm:px-8 py-2.5 sm:py-3 bg-white text-black text-[11px] sm:text-[13px] font-black uppercase tracking-widest rounded-full overflow-hidden transition-all duration-500 hover:shadow-[0_0_30px_rgba(255,255,255,0.2)] hover:scale-105 active:scale-95"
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

        {/* Sidebar Navigation - Desktop */}
        <aside className="fixed left-0 top-20 bottom-0 z-40 w-64 hidden lg:block overflow-y-auto no-scrollbar pt-8 pl-8">
          <nav className="space-y-1 border-l border-white/5">
            {SECTIONS.map((section) => {
              const Icon = section.icon;
              const isActive = activeSection === section.id;
              return (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className={`flex items-center space-x-3 px-4 py-2.5 text-sm font-medium transition-all duration-300 border-l-2 -ml-px ${
                    isActive
                      ? 'text-blue-400 border-blue-400 bg-blue-500/5'
                      : 'text-gray-500 border-transparent hover:text-gray-300 hover:border-gray-500/30'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-blue-400' : ''}`} />
                  <span>{section.title}</span>
                </a>
              );
            })}
          </nav>
        </aside>

        {/* Content */}
        <section className="relative pt-28 sm:pt-36 pb-16 sm:pb-32 px-4 sm:px-6 lg:pl-72 lg:pr-12">
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              {/* Breadcrumb */}
              <div className="flex flex-wrap items-center text-xs sm:text-sm text-blue-400 mb-6 sm:mb-8 font-bold uppercase tracking-widest gap-2">
                <Link href="/" className="hover:text-blue-300 transition-colors">Home</Link>
                <ChevronRight className="w-3 h-3 text-gray-600" />
                <span className="text-gray-400">Privacy Policy</span>
              </div>

              <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tighter mb-4 sm:mb-6 bg-gradient-to-r from-white via-blue-200 to-indigo-300 bg-clip-text text-transparent">
                Privacy Policy
              </h1>

              <p className="text-base sm:text-lg text-gray-400 leading-relaxed mb-4">
                Effective Date: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
              </p>

              <div className="flex flex-wrap gap-3 mb-10 sm:mb-16">
                <span className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-500/10 border border-blue-500/20 rounded-full text-xs font-bold text-blue-400 uppercase tracking-wider">
                  <Globe className="w-3 h-3" /> GDPR Compliant
                </span>
                <span className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-xs font-bold text-indigo-400 uppercase tracking-wider">
                  <Lock className="w-3 h-3" /> Encrypted
                </span>
                <span className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500/10 border border-green-500/20 rounded-full text-xs font-bold text-green-400 uppercase tracking-wider">
                  <CheckCircle className="w-3 h-3" /> Your Data, Your Control
                </span>
              </div>

              <div className="space-y-6 sm:space-y-8">
                {/* 01 - Introduction */}
                <section id="introduction" className="scroll-mt-28 sm:scroll-mt-36 bg-white/[0.03] border border-white/[0.06] rounded-2xl sm:rounded-3xl p-5 sm:p-8 backdrop-blur-sm hover:border-white/[0.10] transition-all duration-500">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-500/20 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-blue-400" />
                    </div>
                    <div>
                      <span className="text-[10px] sm:text-xs font-black text-blue-400/60 uppercase tracking-[0.2em]">Section 01</span>
                      <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">Introduction</h2>
                    </div>
                  </div>
                  <div className="space-y-4 text-sm sm:text-base text-gray-400 leading-relaxed pl-0 sm:pl-16">
                    <p>
                      At <strong className="text-white">Saya</strong> (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;), protecting your privacy is a core part of our mission. This Privacy Policy explains how we collect, use, store, encrypt, share, and delete your personal information when you use our website, Discord bot, dashboard, and related services (collectively, the &quot;Service&quot;).
                    </p>
                    <p>
                      This policy covers our practices under the <strong className="text-white">General Data Protection Regulation (GDPR)</strong> (EU), the <strong className="text-white">UK Data Protection Act 2018 / UK GDPR</strong>, <strong className="text-white">PIPEDA</strong> (Canada), the <strong className="text-white">California Consumer Privacy Act (CCPA/CPRA)</strong>, and other applicable privacy laws worldwide.
                    </p>
                    <p>
                      By using Saya, you acknowledge the practices described in this policy. If you do not agree, please discontinue use of the Service immediately.
                    </p>
                    <div className="bg-blue-500/5 border border-blue-500/10 rounded-xl p-4 mt-4">
                      <p className="text-xs sm:text-sm text-blue-300/80 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-blue-400" />
                        <span>This policy was last updated on {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}. We encourage you to review it periodically.</span>
                      </p>
                    </div>
                  </div>
                </section>

                {/* 02 - Information We Collect */}
                <section id="information" className="scroll-mt-28 sm:scroll-mt-36 bg-white/[0.03] border border-white/[0.06] rounded-2xl sm:rounded-3xl p-5 sm:p-8 backdrop-blur-sm hover:border-white/[0.10] transition-all duration-500">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/20 flex items-center justify-center shrink-0">
                      <Database className="w-5 h-5 sm:w-6 sm:h-6 text-purple-400" />
                    </div>
                    <div>
                      <span className="text-[10px] sm:text-xs font-black text-purple-400/60 uppercase tracking-[0.2em]">Section 02</span>
                      <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">Information We Collect</h2>
                    </div>
                  </div>
                  <div className="space-y-6 text-sm sm:text-base text-gray-400 leading-relaxed pl-0 sm:pl-16">
                    <p>We only collect data that is strictly necessary to provide and improve the Service. We <strong className="text-white">never</strong> collect sensitive personal data (race, religion, health, biometrics, etc.).</p>

                    <div className="grid gap-4">
                      <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4">
                        <h3 className="font-bold text-white mb-2 flex items-center gap-2">
                          <Users className="w-4 h-4 text-blue-400" /> Discord Account Information
                        </h3>
                        <p>When you authenticate via Discord OAuth2, we access: your <strong className="text-white">User ID</strong>, <strong className="text-white">Username</strong>, <strong className="text-white">Display Name</strong>, <strong className="text-white">Avatar</strong>, <strong className="text-white">Email Address</strong> (with your permission), and a list of <strong className="text-white">Discord Servers</strong> you administrate. This is used solely for identity verification, permission management, and dashboard access.</p>
                      </div>

                      <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4">
                        <h3 className="font-bold text-white mb-2 flex items-center gap-2">
                          <MessageSquare className="w-4 h-4 text-green-400" /> Server & Message Data
                        </h3>
                        <p>To perform its core functions (moderation, analytics, leveling, backups, etc.), the bot temporarily processes server messages, member lists, channel configurations, and user activity. <strong className="text-white">Message content is processed in-memory only</strong> for features like toxicity detection and is not permanently stored unless required for audit logging (configurable by server admins).</p>
                      </div>

                      <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4">
                        <h3 className="font-bold text-white mb-2 flex items-center gap-2">
                          <Settings className="w-4 h-4 text-amber-400" /> Server Configuration
                        </h3>
                        <p>We store your server&apos;s bot configuration settings (e.g., welcome messages, moderation rules, automation schedules, AI character settings, vote campaign preferences). These are stored in our encrypted database and associated only with your Discord Guild ID.</p>
                      </div>

                      <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4">
                        <h3 className="font-bold text-white mb-2 flex items-center gap-2">
                          <Download className="w-4 h-4 text-cyan-400" /> Backup Data
                        </h3>
                        <p>If you create server backups through our Backup & Restore feature, the backup data (server structure, messages, roles, channels) is stored encrypted in <strong className="text-white">Supabase</strong> (PostgreSQL). You have <strong className="text-white">full control</strong> to delete any backup at any time from the dashboard.</p>
                      </div>

                      <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4">
                        <h3 className="font-bold text-white mb-2 flex items-center gap-2">
                          <BarChart3 className="w-4 h-4 text-violet-400" /> Usage Analytics
                        </h3>
                        <p>We collect anonymized, aggregated usage data (command usage frequency, dashboard page views, feature engagement) to improve the Service. This data <strong className="text-white">cannot be traced back to any individual user or server</strong>.</p>
                      </div>

                      <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4">
                        <h3 className="font-bold text-white mb-2 flex items-center gap-2">
                          <CreditCard className="w-4 h-4 text-emerald-400" /> Payment Data
                        </h3>
                        <p>If you purchase a premium plan, payment processing is handled by <strong className="text-white">Stripe</strong> or <strong className="text-white">Freemius</strong>. We <strong className="text-white">never</strong> see or store your full payment card details. We only store a reference to your transaction (plan type, status, dates) for billing purposes.</p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 03 - Legal Bases (GDPR) */}
                <section id="legal-bases" className="scroll-mt-28 sm:scroll-mt-36 bg-white/[0.03] border border-white/[0.06] rounded-2xl sm:rounded-3xl p-5 sm:p-8 backdrop-blur-sm hover:border-white/[0.10] transition-all duration-500">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/20 flex items-center justify-center shrink-0">
                      <Gavel className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400" />
                    </div>
                    <div>
                      <span className="text-[10px] sm:text-xs font-black text-amber-400/60 uppercase tracking-[0.2em]">Section 03</span>
                      <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">Legal Bases for Processing (GDPR)</h2>
                    </div>
                  </div>
                  <div className="space-y-4 text-sm sm:text-base text-gray-400 leading-relaxed pl-0 sm:pl-16">
                    <p>Under the GDPR (EU) and UK GDPR, we rely on the following legal bases for processing your data:</p>
                    <ul className="space-y-3">
                      <li className="flex items-start gap-3 bg-white/[0.02] border border-white/[0.04] rounded-xl p-4">
                        <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0 mt-0.5">
                          <span className="text-blue-400 font-black text-sm">1</span>
                        </div>
                        <div>
                          <strong className="text-white">Contractual Necessity (Art. 6(1)(b))</strong> Ã¢â‚¬â€ To provide the Service you requested, including bot functionality and dashboard access.
                        </div>
                      </li>
                      <li className="flex items-start gap-3 bg-white/[0.02] border border-white/[0.04] rounded-xl p-4">
                        <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center shrink-0 mt-0.5">
                          <span className="text-green-400 font-black text-sm">2</span>
                        </div>
                        <div>
                          <strong className="text-white">Consent (Art. 6(1)(a))</strong> Ã¢â‚¬â€ For optional features like email notifications, you can withdraw consent at any time.
                        </div>
                      </li>
                      <li className="flex items-start gap-3 bg-white/[0.02] border border-white/[0.04] rounded-xl p-4">
                        <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center shrink-0 mt-0.5">
                          <span className="text-purple-400 font-black text-sm">3</span>
                        </div>
                        <div>
                          <strong className="text-white">Legitimate Interests (Art. 6(1)(f))</strong> Ã¢â‚¬â€ For service improvement, security, fraud prevention, and analytics Ã¢â‚¬â€ where our interests do not override your rights.
                        </div>
                      </li>
                      <li className="flex items-start gap-3 bg-white/[0.02] border border-white/[0.04] rounded-xl p-4">
                        <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0 mt-0.5">
                          <span className="text-amber-400 font-black text-sm">4</span>
                        </div>
                        <div>
                          <strong className="text-white">Legal Obligation (Art. 6(1)(c))</strong> Ã¢â‚¬â€ Where required by applicable law, such as tax records for payment transactions.
                        </div>
                      </li>
                    </ul>
                  </div>
                </section>

                {/* 04 - How We Use Your Data */}
                <section id="usage" className="scroll-mt-28 sm:scroll-mt-36 bg-white/[0.03] border border-white/[0.06] rounded-2xl sm:rounded-3xl p-5 sm:p-8 backdrop-blur-sm hover:border-white/[0.10] transition-all duration-500">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-500/20 flex items-center justify-center shrink-0">
                      <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-blue-400" />
                    </div>
                    <div>
                      <span className="text-[10px] sm:text-xs font-black text-blue-400/60 uppercase tracking-[0.2em]">Section 04</span>
                      <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">How We Use Your Data</h2>
                    </div>
                  </div>
                  <div className="space-y-3 text-sm sm:text-base text-gray-400 leading-relaxed pl-0 sm:pl-16">
                    <div className="grid sm:grid-cols-2 gap-3">
                      {[
                        { text: 'Operate the Discord bot and dashboard', icon: 'server' },
                        { text: 'Provide moderation, analytics, and automation features', icon: 'shield' },
                        { text: 'Process and store server backups you create', icon: 'database' },
                        { text: 'Manage vote campaigns and reward points', icon: 'reward' },
                        { text: 'Handle AI-powered features (translation, character chat, etc.)', icon: 'ai' },
                        { text: 'Send service-related communications (updates, security alerts)', icon: 'mail' },
                        { text: 'Detect and prevent abuse, fraud, or unauthorized access', icon: 'alert' },
                        { text: 'Improve and optimize the Service through aggregated analytics', icon: 'chart' },
                        { text: 'Comply with legal obligations', icon: 'legal' },
                        { text: 'Process payments for premium features', icon: 'payment' },
                      ].map((item, i) => (
                        <div key={i} className="flex items-center gap-3 bg-white/[0.02] border border-white/[0.04] rounded-xl p-3.5">
                          <CheckCircle className="w-4 h-4 text-green-400 shrink-0" />
                          <span className="text-gray-400">{item.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* 05 - Storage & Security */}
                <section id="storage-security" className="scroll-mt-28 sm:scroll-mt-36 bg-white/[0.03] border border-white/[0.06] rounded-2xl sm:rounded-3xl p-5 sm:p-8 backdrop-blur-sm hover:border-white/[0.10] transition-all duration-500">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 border border-green-500/20 flex items-center justify-center shrink-0">
                      <Lock className="w-5 h-5 sm:w-6 sm:h-6 text-green-400" />
                    </div>
                    <div>
                      <span className="text-[10px] sm:text-xs font-black text-green-400/60 uppercase tracking-[0.2em]">Section 05</span>
                      <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">Storage & Security</h2>
                    </div>
                  </div>
                  <div className="space-y-4 text-sm sm:text-base text-gray-400 leading-relaxed pl-0 sm:pl-16">
                    <p>We take data security seriously and implement multiple layers of protection:</p>

                    <div className="grid gap-3">
                      <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4 flex items-start gap-3">
                        <Lock className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-white">Encryption at Rest</strong>
                          <p className="text-sm text-gray-500">All data stored in MongoDB (Atlas) and Supabase is encrypted using AES-256 encryption at rest.</p>
                        </div>
                      </div>
                      <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4 flex items-start gap-3">
                        <Shield className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-white">Encryption in Transit</strong>
                          <p className="text-sm text-gray-500">All data transmitted between your browser, our servers, and Discord is encrypted using TLS 1.3.</p>
                        </div>
                      </div>
                      <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4 flex items-start gap-3">
                        <Server className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-white">Infrastructure</strong>
                          <p className="text-sm text-gray-500">Our backend runs on Oracle Cloud (OCI) with firewalls, intrusion detection, and regular security audits. Database access is restricted to authorized IPs only.</p>
                        </div>
                      </div>
                      <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4 flex items-start gap-3">
                        <Users className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-white">Access Control</strong>
                          <p className="text-sm text-gray-500">Only the bot owner and designated administrators have access to raw data. All access is logged and audited.</p>
                        </div>
                      </div>
                      <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4 flex items-start gap-3">
                        <Globe className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-white">Authentication</strong>
                          <p className="text-sm text-gray-500">Dashboard access is secured via Discord OAuth2 with JWT tokens that expire daily. Admin access requires separate credentials.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 06 - Data Retention & Deletion */}
                <section id="retention" className="scroll-mt-28 sm:scroll-mt-36 bg-white/[0.03] border border-white/[0.06] rounded-2xl sm:rounded-3xl p-5 sm:p-8 backdrop-blur-sm hover:border-white/[0.10] transition-all duration-500">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-red-500/20 to-rose-500/20 border border-red-500/20 flex items-center justify-center shrink-0">
                      <Trash2 className="w-5 h-5 sm:w-6 sm:h-6 text-red-400" />
                    </div>
                    <div>
                      <span className="text-[10px] sm:text-xs font-black text-red-400/60 uppercase tracking-[0.2em]">Section 06</span>
                      <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">Data Retention & Deletion</h2>
                    </div>
                  </div>
                  <div className="space-y-4 text-sm sm:text-base text-gray-400 leading-relaxed pl-0 sm:pl-16">
                    <p>We retain your data only as long as necessary to provide the Service or as required by law.</p>

                    <div className="grid gap-3">
                      <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4">
                        <h3 className="font-bold text-white mb-1">Server Configuration Data</h3>
                        <p className="text-sm text-gray-500">Retained for the duration the bot is in your server. When the bot leaves or is removed, all associated configuration data is <strong className="text-green-400">permanently deleted within 30 days</strong>.</p>
                      </div>
                      <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4">
                        <h3 className="font-bold text-white mb-1">Backup Data <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-500/10 border border-green-500/20 rounded-full text-[10px] font-black text-green-400 uppercase tracking-wider ml-2">User Controlled</span></h3>
                        <p className="text-sm text-gray-500">Server backups are stored until you <strong className="text-white">manually delete them</strong> from the Backups dashboard page. You have full control Ã¢â‚¬â€ delete individual backups or all backups at any time. Deletion is immediate and irreversible.</p>
                      </div>
                      <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4">
                        <h3 className="font-bold text-white mb-1">Vote & Transaction Records</h3>
                        <p className="text-sm text-gray-500">Vote records and payment transaction logs are retained for <strong className="text-white">up to 3 years</strong> to comply with tax and financial regulations.</p>
                      </div>
                      <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4">
                        <h3 className="font-bold text-white mb-1">Analytics Data</h3>
                        <p className="text-sm text-gray-500">Anonymized, aggregated analytics are retained indefinitely for service improvement. Individual user activity data is retained for <strong className="text-white">up to 12 months</strong>.</p>
                      </div>
                    </div>

                    <div className="bg-blue-500/5 border border-blue-500/10 rounded-xl p-4 mt-4">
                      <h4 className="font-bold text-white mb-2 flex items-center gap-2">
                        <Trash2 className="w-4 h-4 text-blue-400" /> How to Request Deletion
                      </h4>
                      <ul className="space-y-2 text-sm">
                        <li className="flex items-start gap-2">
                          <ChevronRight className="w-3 h-3 text-blue-400 shrink-0 mt-1" />
                          <span><strong className="text-white">Server backups:</strong> Go to Dashboard Ã¢â€ â€™ Backups Ã¢â€ â€™ Delete individual or all backups.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <ChevronRight className="w-3 h-3 text-blue-400 shrink-0 mt-1" />
                          <span><strong className="text-white">All server data:</strong> Remove the bot from your server. All associated data will be purged within 30 days.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <ChevronRight className="w-3 h-3 text-blue-400 shrink-0 mt-1" />
                          <span><strong className="text-white">Full account deletion:</strong> Contact us at <strong className="text-blue-400">hello@brevios.com</strong> to request complete erasure of all your personal data.</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </section>

                {/* 07 - Your Rights */}
                <section id="your-rights" className="scroll-mt-28 sm:scroll-mt-36 bg-white/[0.03] border border-white/[0.06] rounded-2xl sm:rounded-3xl p-5 sm:p-8 backdrop-blur-sm hover:border-white/[0.10] transition-all duration-500">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 border border-violet-500/20 flex items-center justify-center shrink-0">
                      <Users className="w-5 h-5 sm:w-6 sm:h-6 text-violet-400" />
                    </div>
                    <div>
                      <span className="text-[10px] sm:text-xs font-black text-violet-400/60 uppercase tracking-[0.2em]">Section 07</span>
                      <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">Your Rights</h2>
                    </div>
                  </div>
                  <div className="space-y-4 text-sm sm:text-base text-gray-400 leading-relaxed pl-0 sm:pl-16">
                    <p>Depending on your jurisdiction, you have the following rights regarding your personal data:</p>

                    <div className="grid sm:grid-cols-2 gap-3">
                      {[
                        { right: 'Right to Access', desc: 'Request a copy of the personal data we hold about you.', regions: 'GDPR, UK, PIPEDA, CCPA' },
                        { right: 'Right to Rectification', desc: 'Request correction of inaccurate or incomplete data.', regions: 'GDPR, UK, PIPEDA, CCPA' },
                        { right: 'Right to Erasure', desc: 'Request deletion of your personal data (\"Right to be Forgotten\").', regions: 'GDPR, UK, PIPEDA, CCPA' },
                        { right: 'Right to Restrict Processing', desc: 'Request restriction of how we process your data.', regions: 'GDPR, UK' },
                        { right: 'Right to Data Portability', desc: 'Receive your data in a structured, machine-readable format.', regions: 'GDPR, UK' },
                        { right: 'Right to Object', desc: 'Object to processing based on legitimate interests.', regions: 'GDPR, UK' },
                        { right: 'Right to Withdraw Consent', desc: 'Withdraw consent at any time where processing is based on consent.', regions: 'GDPR, UK, PIPEDA' },
                        { right: 'Right to Know', desc: 'Know what personal information is collected, used, shared, or sold.', regions: 'CCPA/CPRA' },
                        { right: 'Right to Opt-Out', desc: 'Opt out of the sale or sharing of personal information.', regions: 'CCPA/CPRA' },
                        { right: 'Right to Non-Discrimination', desc: 'We will not discriminate against you for exercising any of your privacy rights.', regions: 'CCPA/CPRA' },
                      ].map((item, i) => (
                        <div key={i} className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4 hover:bg-white/[0.03] transition-colors">
                          <h4 className="font-bold text-white text-sm mb-1">{item.right}</h4>
                          <p className="text-xs sm:text-sm text-gray-500 mb-2">{item.desc}</p>
                          <span className="text-[10px] font-bold text-violet-400/60 uppercase tracking-wider">{item.regions}</span>
                        </div>
                      ))}
                    </div>

                    <div className="bg-violet-500/5 border border-violet-500/10 rounded-xl p-4 mt-4">
                      <h4 className="font-bold text-white mb-2 flex items-center gap-2">
                        <Mail className="w-4 h-4 text-violet-400" /> Exercising Your Rights
                      </h4>
                      <p className="text-sm text-gray-400">To exercise any of the above rights, contact us at <strong className="text-blue-400">hello@brevios.com</strong>. We will respond within <strong className="text-white">30 days</strong> (GDPR requirement) or as required by applicable law. We may need to verify your identity before processing your request.</p>
                      <p className="text-sm text-gray-500 mt-2">If you are in the EU/UK, you also have the right to lodge a complaint with your local Data Protection Authority (e.g., ICO in the UK, CNIL in France).</p>
                    </div>
                  </div>
                </section>

                {/* 08 - Data Sharing & Third Parties */}
                <section id="sharing" className="scroll-mt-28 sm:scroll-mt-36 bg-white/[0.03] border border-white/[0.06] rounded-2xl sm:rounded-3xl p-5 sm:p-8 backdrop-blur-sm hover:border-white/[0.10] transition-all duration-500">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-teal-500/20 border border-cyan-500/20 flex items-center justify-center shrink-0">
                      <Globe className="w-5 h-5 sm:w-6 sm:h-6 text-cyan-400" />
                    </div>
                    <div>
                      <span className="text-[10px] sm:text-xs font-black text-cyan-400/60 uppercase tracking-[0.2em]">Section 08</span>
                      <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">Data Sharing & Third Parties</h2>
                    </div>
                  </div>
                  <div className="space-y-4 text-sm sm:text-base text-gray-400 leading-relaxed pl-0 sm:pl-16">
                    <p>We <strong className="text-white">never sell</strong> your personal information. We only share data with trusted third-party service providers who are contractually bound to protect your data:</p>

                    <div className="overflow-x-auto -mx-5 sm:-mx-0">
                      <table className="w-full text-sm sm:text-base">
                        <thead>
                          <tr className="border-b border-white/5">
                            <th className="text-left py-3 pr-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Provider</th>
                            <th className="text-left py-3 pr-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Purpose</th>
                            <th className="text-left py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Data</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {[
                            { provider: 'Discord', purpose: 'Bot API, OAuth login', data: 'User ID, guild membership, messages (processed in-memory)' },
                            { provider: 'MongoDB Atlas', purpose: 'Primary database', data: 'Server config, user activity, levels, settings' },
                            { provider: 'Supabase (PostgreSQL)', purpose: 'Backup storage, additional data', data: 'Server backups, backup metadata' },
                            { provider: 'Stripe', purpose: 'Payment processing', data: 'Payment method, amount, plan details (we never store card numbers)' },
                            { provider: 'Freemius', purpose: 'Payment & licensing', data: 'Purchase records, plan status' },
                            { provider: 'Mistral AI', purpose: 'AI features (translation, chat, moderation)', data: 'Message content (temporary, not stored)' },
                            { provider: 'Oracle Cloud (OCI)', purpose: 'Server hosting', data: 'All backend data (encrypted)' },
                            { provider: 'Vercel', purpose: 'Frontend hosting', data: 'IP address, browser info (standard web analytics)' },
                          ].map((row, i) => (
                            <tr key={i} className="hover:bg-white/[0.02] transition-colors">
                              <td className="py-3 pr-4 font-medium text-white whitespace-nowrap">{row.provider}</td>
                              <td className="py-3 pr-4 text-gray-400">{row.purpose}</td>
                              <td className="py-3 text-gray-500 text-xs sm:text-sm">{row.data}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>

                {/* 09 - International Transfers */}
                <section id="transfers" className="scroll-mt-28 sm:scroll-mt-36 bg-white/[0.03] border border-white/[0.06] rounded-2xl sm:rounded-3xl p-5 sm:p-8 backdrop-blur-sm hover:border-white/[0.10] transition-all duration-500">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-indigo-500/20 to-blue-500/20 border border-indigo-500/20 flex items-center justify-center shrink-0">
                      <Server className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-400" />
                    </div>
                    <div>
                      <span className="text-[10px] sm:text-xs font-black text-indigo-400/60 uppercase tracking-[0.2em]">Section 09</span>
                      <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">International Data Transfers</h2>
                    </div>
                  </div>
                  <div className="space-y-4 text-sm sm:text-base text-gray-400 leading-relaxed pl-0 sm:pl-16">
                    <p>Our servers are hosted in <strong className="text-white">Oracle Cloud (OCI)</strong> with data centers globally. Your data may be processed in countries outside your own, including the <strong className="text-white">United States</strong> and <strong className="text-white">European Union</strong>.</p>
                    <p>When we transfer data from the EEA, UK, or Switzerland to countries not deemed adequate by the European Commission, we rely on:</p>
                    <ul className="space-y-2">
                      <li className="flex items-start gap-3 bg-white/[0.02] border border-white/[0.04] rounded-xl p-3.5">
                        <CheckCircle className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                        <div><strong className="text-white">Standard Contractual Clauses (SCCs)</strong> Ã¢â‚¬â€ EU-approved model contracts that ensure adequate data protection.</div>
                      </li>
                      <li className="flex items-start gap-3 bg-white/[0.02] border border-white/[0.04] rounded-xl p-3.5">
                        <CheckCircle className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                        <div><strong className="text-white">Data Processing Agreements (DPAs)</strong> Ã¢â‚¬â€ Signed with all sub-processors (MongoDB, Supabase, Stripe, etc.).</div>
                      </li>
                    </ul>
                    <div className="bg-indigo-500/5 border border-indigo-500/10 rounded-xl p-4">
                      <p className="text-sm text-indigo-300/80">
                        <strong className="text-white">UK Users:</strong> For transfers from the UK, we rely on the UK International Data Transfer Agreement (IDTA) or UK Addendum to the SCCs.
                      </p>
                      <p className="text-sm text-indigo-300/80 mt-2">
                        <strong className="text-white">Canadian Users:</strong> Your data may be stored and processed outside Canada. When it is, we ensure comparable levels of protection through contractual safeguards.
                      </p>
                    </div>
                  </div>
                </section>

                {/* 10 - Children's Privacy */}
                <section id="children" className="scroll-mt-28 sm:scroll-mt-36 bg-white/[0.03] border border-white/[0.06] rounded-2xl sm:rounded-3xl p-5 sm:p-8 backdrop-blur-sm hover:border-white/[0.10] transition-all duration-500">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-pink-500/20 to-rose-500/20 border border-pink-500/20 flex items-center justify-center shrink-0">
                      <Users className="w-5 h-5 sm:w-6 sm:h-6 text-pink-400" />
                    </div>
                    <div>
                      <span className="text-[10px] sm:text-xs font-black text-pink-400/60 uppercase tracking-[0.2em]">Section 10</span>
                      <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">Children&apos;s Privacy</h2>
                    </div>
                  </div>
                  <div className="space-y-4 text-sm sm:text-base text-gray-400 leading-relaxed pl-0 sm:pl-16">
                    <p>
                      The Service is <strong className="text-white">not intended for children under the age of 13</strong> (or 16 in the EEA/UK, depending on local law). We do not knowingly collect personal data from children. 
                      If you believe a child has provided us with personal data, please contact us immediately at <strong className="text-blue-400">hello@brevios.com</strong> so we can delete it.
                    </p>
                    <div className="bg-pink-500/5 border border-pink-500/10 rounded-xl p-4">
                      <p className="text-sm text-pink-300/80 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span><strong className="text-white">COPPA Compliance:</strong> Saya complies with the Children&apos;s Online Privacy Protection Act (COPPA) in the United States. We do not knowingly collect information from children under 13.</span>
                      </p>
                    </div>
                  </div>
                </section>

                {/* 11 - Cookies & Tracking */}
                <section id="cookies" className="scroll-mt-28 sm:scroll-mt-36 bg-white/[0.03] border border-white/[0.06] rounded-2xl sm:rounded-3xl p-5 sm:p-8 backdrop-blur-sm hover:border-white/[0.10] transition-all duration-500">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-orange-500/20 to-amber-500/20 border border-orange-500/20 flex items-center justify-center shrink-0">
                      <Cookie className="w-5 h-5 sm:w-6 sm:h-6 text-orange-400" />
                    </div>
                    <div>
                      <span className="text-[10px] sm:text-xs font-black text-orange-400/60 uppercase tracking-[0.2em]">Section 11</span>
                      <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">Cookies & Tracking</h2>
                    </div>
                  </div>
                  <div className="space-y-4 text-sm sm:text-base text-gray-400 leading-relaxed pl-0 sm:pl-16">
                    <p>We use minimal cookies and local storage solely for functionality:</p>
                    <ul className="space-y-2">
                      <li className="flex items-start gap-3 bg-white/[0.02] border border-white/[0.04] rounded-xl p-3.5">
                        <CheckCircle className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
                        <div><strong className="text-white">Authentication Tokens</strong> Ã¢â‚¬â€ JWT tokens stored in localStorage to keep you logged in. No third-party tracking cookies.</div>
                      </li>
                      <li className="flex items-start gap-3 bg-white/[0.02] border border-white/[0.04] rounded-xl p-3.5">
                        <CheckCircle className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
                        <div><strong className="text-white">Theme Preference</strong> Ã¢â‚¬â€ localStorage item to remember your dark/light mode preference.</div>
                      </li>
                      <li className="flex items-start gap-3 bg-white/[0.02] border border-white/[0.04] rounded-xl p-3.5">
                        <CheckCircle className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
                        <div><strong className="text-white">No third-party analytics cookies</strong> Ã¢â‚¬â€ We do not use Google Analytics, Facebook pixels, or any ad tracking.</div>
                      </li>
                    </ul>
                    <p className="text-sm text-gray-500 mt-4">
                      We use <strong className="text-white">Vercel Analytics</strong> (privacy-friendly, cookieless) for anonymized page view counts. No personal data is collected.
                    </p>
                  </div>
                </section>

                {/* 12 - Changes */}
                <section id="changes" className="scroll-mt-28 sm:scroll-mt-36 bg-white/[0.03] border border-white/[0.06] rounded-2xl sm:rounded-3xl p-5 sm:p-8 backdrop-blur-sm hover:border-white/[0.10] transition-all duration-500">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-slate-500/20 to-gray-500/20 border border-slate-500/20 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-slate-400" />
                    </div>
                    <div>
                      <span className="text-[10px] sm:text-xs font-black text-slate-400/60 uppercase tracking-[0.2em]">Section 12</span>
                      <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">Changes to This Policy</h2>
                    </div>
                  </div>
                  <div className="space-y-4 text-sm sm:text-base text-gray-400 leading-relaxed pl-0 sm:pl-16">
                    <p>
                      We may update this Privacy Policy from time to time to reflect changes in our practices, legal requirements, or operational needs. 
                      Material changes will be communicated via the dashboard banner, our support Discord server, or email (if you have provided it).
                    </p>
                    <p>
                      The &quot;Effective Date&quot; at the top of this page indicates when the policy was last revised. 
                      Your continued use of Saya after changes constitutes acceptance of the updated policy.
                    </p>
                  </div>
                </section>

                {/* 13 - Contact */}
                <section id="contact" className="scroll-mt-28 sm:scroll-mt-36 bg-white/[0.03] border border-white/[0.06] rounded-2xl sm:rounded-3xl p-5 sm:p-8 backdrop-blur-sm hover:border-white/[0.10] transition-all duration-500">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-500/20 flex items-center justify-center shrink-0">
                      <Mail className="w-5 h-5 sm:w-6 sm:h-6 text-blue-400" />
                    </div>
                    <div>
                      <span className="text-[10px] sm:text-xs font-black text-blue-400/60 uppercase tracking-[0.2em]">Section 13</span>
                      <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">Contact Us</h2>
                    </div>
                  </div>
                  <div className="space-y-4 text-sm sm:text-base text-gray-400 leading-relaxed pl-0 sm:pl-16">
                    <p>If you have questions, concerns, or requests regarding this Privacy Policy or your data, please contact us:</p>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <a href="mailto:hello@brevios.com" className="flex items-center gap-4 p-4 bg-blue-500/5 hover:bg-blue-500/10 border border-blue-500/15 rounded-xl text-blue-400 transition-all duration-300 group">
                        <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Mail className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-bold text-white text-sm">Email Us</p>
                          <p className="text-xs text-blue-400">hello@brevios.com</p>
                        </div>
                        <ExternalLink className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                      </a>
                      <a href="https://discord.gg/WeynxzR9nq" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-4 bg-[#5865F2]/5 hover:bg-[#5865F2]/10 border border-[#5865F2]/15 rounded-xl text-[#5865F2] transition-all duration-300 group">
                        <div className="w-10 h-10 rounded-xl bg-[#5865F2]/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189z"/></svg>
                        </div>
                        <div>
                          <p className="font-bold text-white text-sm">Discord Support</p>
                          <p className="text-xs text-[#5865F2]">Join our server</p>
                        </div>
                        <ExternalLink className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                      </a>
                    </div>

                    <div className="bg-white/[0.02] border border-white/[0.04] rounded-xl p-4 mt-4">
                      <h4 className="font-bold text-white mb-2">Data Protection Officer (DPO)</h4>
                      <p className="text-sm text-gray-400">
                        For GDPR-related inquiries, you can reach our Data Protection Officer at <strong className="text-blue-400">hello@brevios.com</strong> with the subject line &quot;DPO Request.&quot;
                      </p>
                      <p className="text-sm text-gray-500 mt-2">
                        <strong className="text-white">EU Representative:</strong> For users in the European Union, you may also contact your local Data Protection Authority.
                      </p>
                    </div>
                  </div>
                </section>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/5 py-8 sm:py-12 bg-[#020305] relative z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center space-x-3">
              <img src="/Sayalogo.png" alt="Saya" className="w-10 h-10 sm:w-12 sm:h-12 object-contain rounded-full opacity-50 scale-110" />
              <span className="text-gray-500 font-bold tracking-widest text-xs sm:text-sm">&copy; {new Date().getFullYear()} Saya</span>
            </div>
            <div className="flex flex-wrap justify-center gap-4 sm:gap-8 text-xs sm:text-sm font-medium text-gray-500">
              <Link href="/privacy" className="hover:text-blue-400 transition-colors">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-blue-400 transition-colors">Terms &amp; Conditions</Link>
            </div>
          </div>
        </footer>

        {/* Mobile Section Indicator */}
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 lg:hidden">
          <div className="bg-[#04060b]/80 backdrop-blur-xl border border-white/10 rounded-full px-4 py-2 shadow-2xl">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest text-center">
              {SECTIONS.find(s => s.id === activeSection)?.title || 'Privacy Policy'}
            </p>
          </div>
        </div>

        <style jsx global>{`
          .no-scrollbar::-webkit-scrollbar { display: none; }
          .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
          html { scroll-behavior: smooth; }
        `}</style>
      </div>
    </>
  );
}