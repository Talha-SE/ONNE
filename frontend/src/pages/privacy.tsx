import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import LanguageBanner from '@/components/LanguageBanner';

export default function PrivacyPolicy() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <>
      <Head>
        <title>Privacy Policy | ONNE</title>
        <meta name="description" content="Privacy Policy for ONNE - Learn how we collect, use, and protect your data." />
      </Head>

      <div className="relative min-h-screen bg-[#04060b] text-white selection:bg-blue-500/30 selection:text-blue-200 overflow-x-hidden">
        {/* Animated Background Layers */}
        <div className="fixed inset-0 z-0 pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px] animate-pulse opacity-40" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-600/10 rounded-full blur-[150px] animate-pulse opacity-30" style={{ animationDelay: '3s' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.03)_0%,transparent_70%)]" />
        </div>

        {/* Grid Overlay */}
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
                <Link href="/" className="flex items-center space-x-4 group cursor-pointer">
                  <div className="relative">
                    <img src="/ONNElogo.png" alt="ONNE" className="relative w-12 h-12 md:w-16 md:h-16 object-contain scale-110" />
                  </div>
                  <span className="notranslate text-2xl md:text-4xl font-black tracking-tighter bg-gradient-to-r from-white via-white to-blue-400 bg-[length:200%_auto] bg-clip-text text-transparent group-hover:bg-right transition-all duration-700">
                    ONNE
                  </span>
                </Link>
                
                <div className="hidden md:flex items-center space-x-10 text-[13px] font-bold uppercase tracking-widest text-gray-500">
                  <Link href="/commands" className="hover:text-blue-400 transition-all duration-300 hover:scale-105">Commands</Link>
                  <Link href="/#features" className="hover:text-blue-400 transition-all duration-300 hover:scale-105">Features</Link>
                  <Link href="/#ai" className="hover:text-blue-400 transition-all duration-300 hover:scale-105">AI Moderation</Link>
                  <Link href="/#stats" className="hover:text-blue-400 transition-all duration-300 hover:scale-105">Analytics</Link>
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

        {/* Content Section */}
        <section className="relative pt-48 pb-32 px-6 lg:px-12">
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <Link href="/" className="inline-flex items-center text-sm text-blue-400 hover:text-blue-300 mb-8 font-bold uppercase tracking-widest transition-colors">
                <ChevronLeft className="w-4 h-4 mr-1" /> Back to Home
              </Link>
              
              <h1 className="text-5xl md:text-6xl font-black tracking-tighter mb-8 bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                Privacy Policy
              </h1>
              
              <div className="prose prose-invert prose-lg max-w-none">
                <p className="text-xl text-gray-400 leading-relaxed mb-12">
                  Effective Date: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                </p>

                <div className="space-y-12">
                  <section className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-sm">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center">
                      <span className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center mr-3 text-sm">01</span>
                      Introduction
                    </h2>
                    <p className="text-gray-400 leading-relaxed">
                      At ONNE ("we," "our," or "us"), we value your privacy and are committed to protecting your personal information. 
                      This Privacy Policy explains how we collect, use, and safeguard your data when you use our website, Discord bot, and related services.
                      By using ONNE, you agree to the collection and use of information in accordance with this policy.
                    </p>
                  </section>

                  <section className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-sm">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center">
                      <span className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center mr-3 text-sm">02</span>
                      Information We Collect
                    </h2>
                    <div className="space-y-4 text-gray-400">
                      <p>We collect the following types of information to provide and improve our services:</p>
                      <ul className="list-disc pl-5 space-y-2">
                        <li><strong className="text-white">Discord Account Information:</strong> When you log in with Discord, we access your User ID, Username, Avatar, and server memberships to identify you and manage permissions.</li>
                        <li><strong className="text-white">Server Data:</strong> We process messages, member lists, and server configurations only as necessary to perform bot functions (e.g., moderation, analytics).</li>
                        <li><strong className="text-white">Usage Data:</strong> We collect anonymous data on how you interact with our dashboard and bot to improve performance and user experience.</li>
                      </ul>
                    </div>
                  </section>

                  <section className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-sm">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center">
                      <span className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center mr-3 text-sm">03</span>
                      How We Use Your Information
                    </h2>
                    <ul className="list-disc pl-5 space-y-2 text-gray-400">
                      <li>To provide, operate, and maintain the ONNE bot and dashboard.</li>
                      <li>To improve, personalize, and expand our services.</li>
                      <li>To detect and prevent fraudulent or unauthorized activity.</li>
                      <li>To communicate with you regarding updates, security alerts, and support.</li>
                    </ul>
                  </section>

                  <section className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-sm">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center">
                      <span className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center mr-3 text-sm">04</span>
                      Data Sharing & Disclosure
                    </h2>
                    <p className="text-gray-400 leading-relaxed">
                      We do not sell, trade, or rent your personal identification information to others. We may share generic aggregated demographic information not linked to any personal identification information regarding visitors and users with our business partners, trusted affiliates, and advertisers for the purposes outlined above.
                    </p>
                  </section>

                  <section className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-sm">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center">
                      <span className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center mr-3 text-sm">05</span>
                      Contact Us
                    </h2>
                    <p className="text-gray-400 leading-relaxed mb-4">
                      If you have any questions about this Privacy Policy, please contact us:
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4">
                      <a href="mailto:hello@brevios.com" className="flex items-center px-6 py-3 bg-blue-600/10 hover:bg-blue-600/20 border border-blue-500/20 rounded-xl text-blue-400 transition-colors">
                        hello@brevios.com
                      </a>
                      <a href="https://discord.gg/WeynxzR9nq" target="_blank" rel="noopener noreferrer" className="flex items-center px-6 py-3 bg-[#5865F2]/10 hover:bg-[#5865F2]/20 border border-[#5865F2]/20 rounded-xl text-[#5865F2] transition-colors">
                        Join Support Server
                      </a>
                    </div>
                  </section>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/5 py-12 bg-[#020305]">
          <div className="max-w-7xl mx-auto px-6 lg:px-12 flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-3 mb-4 md:mb-0">
              <img src="/ONNElogo.png" alt="ONNE" className="w-12 h-12 object-contain opacity-50 scale-110" />
              <span className="text-gray-500 font-bold tracking-widest text-sm">© 2026 ONNE</span>
            </div>
            <div className="flex space-x-8 text-sm font-medium text-gray-500">
              <Link href="/privacy" className="hover:text-blue-400 transition-colors">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-blue-400 transition-colors">Terms & Conditions</Link>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}