import { useEffect, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { motion } from 'framer-motion';
import { Sparkles, Shield, TrendingUp, Loader2 } from 'lucide-react';

export default function Login() {
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [joinServer, setJoinServer] = useState(true);
  const callbackHandledRef = useRef(false);

  const SUPPORT_INVITE = 'https://discord.gg/WeynxzR9nq';

  const sanitizeRedirectPath = (redirect: string | null | undefined) => {
    const candidate = String(redirect || '').trim() || '/dashboard';

    // Prevent open redirects: only allow internal absolute paths.
    if (!candidate.startsWith('/') || candidate.startsWith('//')) {
      return '/dashboard';
    }

    if (candidate.startsWith('/admin')) {
      return '/dashboard';
    }

    return candidate;
  };

  const getSafeRedirectPath = () => {
    if (typeof window === 'undefined') return '/dashboard';
    const params = new URLSearchParams(window.location.search);
    const stateRedirect = params.get('state');
    const queryRedirect = params.get('redirect');
    return sanitizeRedirectPath(stateRedirect || queryRedirect);
  };

  useEffect(() => {
    const redirectPath = getSafeRedirectPath();

    // Check if already logged in
    const token = localStorage.getItem('saya_token');
    if (token) {
      router.replace(redirectPath);
      return;
    }

    // Handle OAuth callback
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const oauthError = params.get('error');

    if (oauthError) {
      setAuthError(params.get('error_description') || 'Discord authorization was cancelled or failed.');
      return;
    }
    
    if (code && !callbackHandledRef.current) {
      callbackHandledRef.current = true;
      setIsLoading(true);
      setAuthError(null);
      handleOAuthCallback(code, redirectPath);
    }
  }, [router]);

  const handleOAuthCallback = async (code: string, redirectPath: string) => {
    try {
      const apiUrl = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
      const redirectUri = `${window.location.origin}/login`;
      const response = await fetch(`${apiUrl}/api/auth/callback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, redirectUri }),
      });

      const data = await response.json().catch(() => ({}));
      
      if (response.ok && data.token) {
        localStorage.setItem('saya_token', data.token);
        localStorage.setItem('saya_user', JSON.stringify(data.user));
        if (joinServer) {
          window.open(SUPPORT_INVITE, '_blank', 'noopener,noreferrer');
        }
        window.location.replace(redirectPath);
      } else {
        console.error('Login failed:', data);
        setAuthError(data.error || 'Failed to complete Discord sign-in. Please try again.');
        window.history.replaceState({}, '', '/login');
        setIsLoading(false);
      }
    } catch (error) {
      console.error('OAuth callback error:', error);
      setAuthError('Unable to reach the authentication server. Please try again.');
      window.history.replaceState({}, '', '/login');
      setIsLoading(false);
    }
  };

  const handleDiscordLogin = () => {
    setIsLoading(true);
    const clientId = '1469661728190234736';
    const redirectPath = getSafeRedirectPath();
    // Use the current window origin to ensure redirect goes back to the same domain
    const appUrl = typeof window !== 'undefined' ? window.location.origin : (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000');
    const redirectUri = encodeURIComponent(`${appUrl}/login`);
    const scope = encodeURIComponent('identify guilds');
    const state = encodeURIComponent(redirectPath);
    
    window.location.href = `https://discord.com/api/oauth2/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&state=${state}`;
  };

  return (
    <>
      <Head>
        <title>Login - Saya</title>
        <meta name="description" content="Sign in to Saya — premium Discord AI management platform." />
      </Head>

      <div className="relative min-h-screen bg-[#02040a] text-white selection:bg-blue-500/30 selection:text-blue-200 overflow-x-hidden font-sans flex items-center justify-center p-4">
        {/* Animated Background Layers (matching homepage) */}
        <div className="fixed inset-0 z-0 pointer-events-none">
          <div className="absolute top-0 left-0 right-0 h-[80vh] bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(59,130,246,0.15),rgba(99,102,241,0.08),transparent)]" />
          <motion.div 
            animate={{ scale: [1, 1.1, 1], opacity: [0.15, 0.25, 0.15] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[5%] left-[5%] w-[50%] h-[50%] bg-gradient-to-br from-blue-600/10 via-cyan-500/5 to-transparent rounded-full blur-[120px]" 
          />
          <motion.div 
            animate={{ scale: [1, 1.1, 1], opacity: [0.15, 0.25, 0.15] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 3 }}
            className="absolute bottom-[5%] right-[5%] w-[60%] h-[60%] bg-gradient-to-tl from-indigo-600/10 via-violet-500/5 to-transparent rounded-full blur-[150px]" 
          />
          <motion.div 
            animate={{ scale: [1, 1.1, 1], opacity: [0.15, 0.25, 0.15] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-1/3 right-[15%] w-[30%] h-[30%] bg-gradient-to-bl from-fuchsia-500/8 via-purple-500/5 to-transparent rounded-full blur-[100px]"
            style={{ animationDelay: '6s' }}
          />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-[70%] bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.03)_0%,rgba(99,102,241,0.01)_40%,transparent_70%)]" />
        </div>

        {/* Grid Overlay */}
        <div className="fixed inset-0 z-0 pointer-events-none opacity-[0.04]" 
             style={{ 
               backgroundImage: `linear-gradient(to right, #ffffff08 1px, transparent 1px), linear-gradient(to bottom, #ffffff08 1px, transparent 1px)`,
               backgroundSize: '50px 50px',
               maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)'
             }} />

        {/* Floating Geometric Decorations */}
        <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
          <motion.div
            animate={{ y: [0, -15, 0], rotate: [0, 10, 0], opacity: [0.06, 0.1, 0.06] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-[20%] left-[10%] w-5 h-5 border border-blue-400/20 rounded-md"
          />
          <motion.div
            animate={{ x: [0, 15, 0], y: [0, -10, 0], opacity: [0.05, 0.1, 0.05] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 4 }}
            className="absolute bottom-[30%] right-[8%] w-4 h-4 border border-cyan-400/20 rounded-sm rotate-45"
          />
          <motion.div
            animate={{ scale: [1, 1.2, 1], opacity: [0.04, 0.08, 0.04] }}
            transition={{ duration: 14, repeat: Infinity, ease: "easeInOut", delay: 3 }}
            className="absolute top-[40%] left-[50%] w-6 h-6 border border-fuchsia-400/10 rounded-full"
          />
        </div>

        {/* Soft grain texture */}
        <div className="fixed inset-0 z-0 pointer-events-none opacity-[0.025] mix-blend-overlay" 
             style={{
               backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
               backgroundSize: '128px 128px'
             }} />

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-md"
        >
          <div className="relative group">
            {/* Hover gradient border glow */}
            <div className="absolute -inset-[1px] rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"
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
                className="absolute -inset-[1px] rounded-3xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(59,130,246,0.3), rgba(99,102,241,0.15), rgba(139,92,246,0.3), rgba(59,130,246,0.3))',
                  backgroundSize: '300% 300%',
                  mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                  maskComposite: 'exclude',
                  padding: '1px',
                }}
              />
            </div>

            <div className="relative bg-[#080b14]/90 border border-white/10 backdrop-blur-xl rounded-3xl p-6 sm:p-10 shadow-2xl">
              {/* Logo & Title */}
              <div className="text-center mb-8">
                <Link href="/" className="inline-flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 mb-5 cursor-pointer hover:opacity-80 transition-opacity">
                  <img src="/Sayalogo.png" alt="Saya" className="w-full h-full object-contain rounded-full scale-110" />
                </Link>
                <h1 className="notranslate text-2xl sm:text-3xl font-black mb-2 bg-gradient-to-r from-blue-300 via-blue-400 to-blue-500 bg-clip-text text-transparent">
                  Saya
                </h1>
                <p className="text-gray-400 text-sm sm:text-base">
                  Sign in to access your dashboard
                </p>
              </div>

              {/* Features */}
              <div className="space-y-3 mb-8">
                {[
                  { icon: Shield, text: 'Manage AI moderation' },
                  { icon: TrendingUp, text: 'View server analytics' },
                  { icon: Sparkles, text: 'Configure bot settings' },
                ].map((feature, index) => (
                  <motion.div
                    key={index}
                    whileHover={{ x: 4 }}
                    className="group/item flex items-center space-x-3 text-sm text-gray-400 hover:text-gray-200 transition-colors duration-300 cursor-default"
                  >
                    <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400 border border-blue-500/10 group-hover/item:bg-blue-500/20 group-hover/item:border-blue-500/30 transition-all duration-300">
                      <feature.icon className="w-4 h-4" />
                    </div>
                    <span>{feature.text}</span>
                  </motion.div>
                ))}
              </div>

              {/* Join Server Checkbox */}
              <label className="flex items-center gap-3 mb-5 px-1 cursor-pointer group">
                <div className="relative flex items-center justify-center w-5 h-5 shrink-0">
                  <input
                    type="checkbox"
                    checked={joinServer}
                    onChange={(e) => setJoinServer(e.target.checked)}
                    className="peer sr-only"
                  />
                  <div className="w-5 h-5 rounded-md border border-white/20 bg-white/5 peer-checked:bg-blue-500 peer-checked:border-blue-500 transition-all duration-300 group-hover:border-white/40" />
                  <svg
                    className="absolute w-3 h-3 text-white opacity-0 peer-checked:opacity-100 transition-opacity duration-300 pointer-events-none"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <span className="text-sm text-gray-400 group-hover:text-gray-200 transition-colors duration-300">
                  Join the official Saya support server
                </span>
              </label>

              {/* Error Banner */}
              {authError && (
                <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs text-center">
                  {authError}
                </div>
              )}

              {/* Login Button */}
              <button
                onClick={handleDiscordLogin}
                disabled={isLoading}
                className={`group relative w-full py-3.5 sm:py-4 bg-[#5865F2] hover:bg-[#4752C4] text-white rounded-xl font-bold text-sm transition-all duration-300 hover:shadow-[0_0_20px_rgba(88,101,242,0.4)] hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center space-x-3 ${
                  isLoading ? 'opacity-75 cursor-not-allowed translate-y-0' : ''
                }`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" className="group-hover:scale-110 transition-transform duration-300">
                      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z"/>
                    </svg>
                    <span>Sign in with Discord</span>
                  </>
                )}
              </button>

              {/* Info */}
              <p className="mt-5 text-xs text-center text-gray-500 flex items-center justify-center gap-1.5">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-blue-500"></span>
                </span>
                  You'll be redirected to Discord to authorize Saya
              </p>
            </div>
          </div>

          {/* Back Link */}
          <div className="text-center mt-6 sm:mt-8">
            <Link
              href="/"
              className="group relative inline-flex items-center text-sm text-gray-500 hover:text-blue-400 transition-colors duration-300"
            >
              <span className="mr-1.5 group-hover:-translate-x-1 transition-transform duration-300">→</span>
              Back to home
              <span className="absolute -bottom-0.5 left-0 w-0 h-[1px] bg-gradient-to-r from-blue-400 to-indigo-500 group-hover:w-full transition-all duration-500 ease-out rounded-full" />
            </Link>
          </div>
        </motion.div>
      </div>

      <style jsx global>{`
        @keyframes ping {
          75%, 100% { transform: scale(2); opacity: 0; }
        }
        .animate-ping {
          animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
        }
        html {
          background: #02040a;
        }
      `}</style>
    </>
  );
}
