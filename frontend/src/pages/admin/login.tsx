import { useState } from 'react';
import { useRouter } from 'next/router';
import { adminLogin } from '../../utils/api';
import { Lock, Mail } from 'lucide-react';

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const data = await adminLogin({ email, password });
      localStorage.setItem('admin_token', data.token);
      router.push('/admin');
    } catch (err) {
      setError('Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 overflow-hidden relative">
      {/* Background Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary/10 rounded-full blur-[120px] animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }} />
      
      {/* Grid Pattern */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-[0.03]" 
           style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg stroke='%23475569' stroke-width='1'%3E%3Cpath d='M36 34v-1h1v1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zm10-10v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM24 24v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM12 34v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM24 12v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM36 12v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM48 24v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM12 12v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM12 48v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM24 36v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM36 48v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM48 48v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")` }} />

      <div className="max-w-md w-full bg-card rounded-2xl shadow-2xl p-8 border border-border/50 relative z-10 backdrop-blur-xl bg-card/80">
        <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-24 h-24 md:w-32 md:h-32 mb-6 group">
              <img src="/Sayalogo.png" alt="Saya" className="w-full h-full object-contain rounded-full transition-transform group-hover:scale-110 scale-110" />
            </div>
            <h1 className="text-4xl md:text-5xl font-black bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 dark:from-blue-400 dark:via-indigo-400 dark:to-violet-400 bg-clip-text text-transparent">
              Admin Access
            </h1>
          <p className="text-muted-foreground mt-2">Enter your credentials to continue</p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-xl mb-6 text-sm text-center font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-muted-foreground text-sm font-medium mb-2">Email</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail className="h-5 w-5 text-muted-foreground" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="block w-full pl-10 bg-white/5 dark:bg-white/5 border border-border/50 rounded-xl py-3 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                placeholder="admin@example.com"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-muted-foreground text-sm font-medium mb-2">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-muted-foreground" />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full pl-10 bg-white/5 dark:bg-white/5 border border-border/50 rounded-xl py-3 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-lg shadow-primary/25 text-sm font-bold text-primary-foreground bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-[1.02]"
          >
            {loading ? 'Authenticating...' : 'Login to Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
