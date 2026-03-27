import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { motion } from 'framer-motion';
import { Sparkles, Shield, TrendingUp, Loader2 } from 'lucide-react';

export default function Login() {
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(false);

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
    const token = localStorage.getItem('onne_token');
    if (token) {
      router.push(redirectPath);
      return;
    }

    // Handle OAuth callback
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    
    if (code) {
      setIsLoading(true);
      handleOAuthCallback(code, redirectPath);
    }
  }, []);

  const handleOAuthCallback = async (code: string, redirectPath: string) => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const response = await fetch(`${apiUrl}/api/auth/callback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });

      const data = await response.json();
      
      if (data.token) {
        localStorage.setItem('onne_token', data.token);
        localStorage.setItem('onne_user', JSON.stringify(data.user));
        router.push(redirectPath);
      } else {
        console.error('Login failed:', data);
        setIsLoading(false);
      }
    } catch (error) {
      console.error('OAuth callback error:', error);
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
        <title>Login - ONNE</title>
      </Head>

      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-blue-950 dark:to-indigo-950 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-md w-full"
        >
          {/* Card */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-8 border border-gray-200 dark:border-gray-700">
            {/* Logo & Title */}
            <div className="text-center mb-8">
              <Link href="/" className="inline-flex items-center justify-center w-24 h-24 md:w-32 md:h-32 mb-6 cursor-pointer hover:opacity-80 transition-opacity">
                <img src="/ONNElogo.png" alt="ONNE" className="w-full h-full object-contain scale-110" />
              </Link>
              <h1 className="notranslate text-3xl md:text-4xl font-black mb-2 bg-gradient-to-r from-blue-300 via-blue-400 to-blue-500 bg-clip-text text-transparent">
                ONNE
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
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
                <div
                  key={index}
                  className="flex items-center space-x-3 text-sm text-gray-600 dark:text-gray-400"
                >
                  <feature.icon className="w-5 h-5 text-blue-500" />
                  <span>{feature.text}</span>
                </div>
              ))}
            </div>

            {/* Login Button */}
            <button
              onClick={handleDiscordLogin}
              disabled={isLoading}
              className={`w-full py-4 bg-[#5865F2] hover:bg-[#4752C4] text-white rounded-xl font-semibold transition-all duration-200 transform hover:scale-[1.02] flex items-center justify-center space-x-2 ${
                isLoading ? 'opacity-75 cursor-not-allowed scale-100' : ''
              }`}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span>Connecting...</span>
                </>
              ) : (
                <>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z"/>
                  </svg>
                  <span>Sign in with Discord</span>
                </>
              )}
            </button>

            {/* Info */}
            <p className="mt-6 text-xs text-center text-gray-500 dark:text-gray-400">
              You'll be redirected to Discord to authorize ONNE
            </p>
          </div>

          {/* Back Link */}
          <div className="text-center mt-6">
            <a
              href="/"
              className="text-sm text-gray-600 dark:text-gray-400 hover:text-blue-500 transition-colors"
            >
              ← Back to home
            </a>
          </div>
        </motion.div>
      </div>
    </>
  );
}
