import { ReactNode, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { 
  Users, 
  Server, 
  LogOut,
  Menu,
  X,
  LayoutDashboard,
  Megaphone,
  ChevronLeft,
  Moon,
  Sun,
  User,
  Bell,
  Inbox,
  BadgeDollarSign,
  CreditCard
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface AdminLayoutProps {
  children: ReactNode;
}

const navigation = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { name: 'Users', href: '/admin/users', icon: Users },
  { name: 'Servers', href: '/admin/servers', icon: Server },
  { name: 'Broadcast', href: '/admin/broadcast', icon: Megaphone },
  { name: 'Feedback', href: '/admin/feedback', icon: Inbox },
  { name: 'Pricing', href: '/admin/pricing', icon: BadgeDollarSign },
  { name: 'Payments', href: '/admin/payments', icon: CreditCard },
];

const adminAccentByHref: Record<string, string> = {
  '/admin': 'from-blue-500 to-indigo-600',
  '/admin/users': 'from-cyan-500 to-blue-500',
  '/admin/servers': 'from-emerald-500 to-teal-500',
  '/admin/broadcast': 'from-violet-500 to-fuchsia-500',
  '/admin/feedback': 'from-amber-500 to-orange-500',
  '/admin/pricing': 'from-pink-500 to-rose-500',
  '/admin/payments': 'from-emerald-500 to-cyan-500',
};

const ADMIN_PREV_ROUTE_KEY = 'admin:prevRoute';
const ADMIN_NAV_DIRECTION_KEY = 'admin:navDirection';
const ADMIN_NAV_SHIFT_KEY = 'admin:navShiftOffset';
const ADMIN_TAB_STRIDE = 46;

const getAdminNavIndex = (path: string) => {
  if (!path) return -1;

  const exact = navigation.findIndex((item) => item.href === path);
  if (exact !== -1) return exact;

  return navigation.findIndex((item) => path.startsWith(item.href));
};

export default function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [navDirection, setNavDirection] = useState<1 | -1>(1);
  const [navShiftOffset, setNavShiftOffset] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    const saved = Number(sessionStorage.getItem(ADMIN_NAV_SHIFT_KEY));
    return Number.isFinite(saved) ? saved : 0;
  });

  useEffect(() => {
    setMounted(true);
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);

    // Initial theme check
    const isDark = document.documentElement.classList.contains('dark') || 
                   localStorage.getItem('theme') === 'dark';
    setDarkMode(isDark);
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const validateAdminSession = async () => {
      const token = localStorage.getItem('admin_token');

      if (!token) {
        if (router.pathname !== '/admin/login') {
          router.replace('/admin/login');
        }
        setAuthChecked(true);
        return;
      }

      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
        const response = await fetch(`${apiUrl}/api/admin/stats`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error('Admin session invalid');
        }

        setAuthChecked(true);
      } catch (error) {
        localStorage.removeItem('admin_token');
        if (router.pathname !== '/admin/login') {
          router.replace('/admin/login');
        }
        setAuthChecked(true);
      }
    };

    validateAdminSession();
  }, [router]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const currentPath = router.pathname;
    const explicitDirection = Number(sessionStorage.getItem(ADMIN_NAV_DIRECTION_KEY));
    const explicitShift = Number(sessionStorage.getItem(ADMIN_NAV_SHIFT_KEY));
    const previousPath = sessionStorage.getItem(ADMIN_PREV_ROUTE_KEY) || '';
    const previousIndex = getAdminNavIndex(previousPath);
    const currentIndex = getAdminNavIndex(currentPath);

    let nextDirection: 1 | -1 = navDirection;
    if (explicitDirection === 1 || explicitDirection === -1) {
      nextDirection = explicitDirection as 1 | -1;
    } else {
      if (previousIndex !== -1 && currentIndex !== -1 && previousIndex !== currentIndex) {
        nextDirection = currentIndex > previousIndex ? 1 : -1;
      }
    }

    let nextShift = 0;
    if (Number.isFinite(explicitShift) && explicitShift !== 0) {
      nextShift = explicitShift;
    } else if (previousIndex !== -1 && currentIndex !== -1 && previousIndex !== currentIndex) {
      nextShift = (previousIndex - currentIndex) * ADMIN_TAB_STRIDE;
    }

    setNavDirection(nextDirection);
    setNavShiftOffset(nextShift);
    sessionStorage.setItem(ADMIN_PREV_ROUTE_KEY, currentPath);
    sessionStorage.removeItem(ADMIN_NAV_DIRECTION_KEY);
    sessionStorage.removeItem(ADMIN_NAV_SHIFT_KEY);
  }, [router.pathname]);

  const toggleDarkMode = () => {
    const newDarkMode = !darkMode;
    setDarkMode(newDarkMode);
    if (newDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    router.push('/admin/login');
  };

  if (!mounted || !authChecked) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex items-center gap-3 text-muted-foreground">
          <div className="w-3 h-3 rounded-full bg-primary animate-pulse" />
          <span className="text-sm font-medium">Checking admin access...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background transition-colors duration-500 overflow-x-hidden selection:bg-primary/30 relative">
      {/* Background Gradients & Noise */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary/[0.08] dark:bg-primary/10 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/[0.08] dark:bg-blue-600/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }} />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-violet-500/[0.04] dark:bg-violet-600/10 rounded-full blur-[100px]" />
        
        {/* Grain Texture Overlay */}
        <div className="absolute inset-0 opacity-[0.015] dark:opacity-[0.05] pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')] mix-blend-overlay" />
      </div>

      {/* Grid Pattern */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-[0.015] dark:opacity-[0.07]"
           style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg stroke='%23475569' stroke-width='1'%3E%3Cpath d='M36 34v-1h1v1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zm10-10v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM24 24v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM12 34v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM24 12v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM36 12v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM48 24v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM12 12v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM12 48v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM24 36v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM36 48v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM48 48v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")` }} />

      {/* Mobile Sidebar Backdrop */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] lg:hidden"
          />
        )}
      </AnimatePresence>

      <div className="flex h-screen overflow-hidden relative">
        {/* Sidebar */}
        <motion.aside
          initial={isMobile ? { x: -320 } : false}
          animate={isMobile ? { x: sidebarOpen ? 0 : -320 } : { width: collapsed ? 80 : 280 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className={`fixed inset-y-0 left-0 z-[70] flex flex-col bg-card lg:bg-card/40 backdrop-blur-2xl border-r border-border/50 dark:border-white/5 transition-colors duration-500 overflow-hidden shadow-2xl ${isMobile ? 'w-[280px]' : ''}`}
        >
          {/* Sidebar Background Grain */}
          <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')] mix-blend-overlay" />

          <div className="flex flex-col h-full relative z-10">
            {/* Logo Section */}
            <div className="flex items-center justify-between h-20 px-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 md:w-14 md:h-14 flex items-center justify-center group-hover:scale-110 transition-all duration-500">
                  <img src="/Sayalogo.png" alt="Saya" className="w-full h-full object-contain rounded-full scale-110" />
                </div>
                <AnimatePresence>
                  {(!collapsed || isMobile) && (
                    <motion.span
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="text-2xl md:text-4xl font-black bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 dark:from-blue-400 dark:via-indigo-400 dark:to-violet-400 bg-clip-text text-transparent whitespace-nowrap"
                    >
                      Admin
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              <button
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden p-2 rounded-xl hover:bg-muted text-muted-foreground transition-colors duration-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-4 space-y-2 py-6">
              {navigation.map((item) => {
                const isActive = router.pathname === item.href;
                const accent = adminAccentByHref[item.href] || 'from-blue-500 to-indigo-600';
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    scroll={false}
                    onClick={() => {
                      if (typeof window === 'undefined') return;
                      const currentIndex = getAdminNavIndex(router.pathname);
                      const targetIndex = getAdminNavIndex(item.href);
                      if (currentIndex !== -1 && targetIndex !== -1 && currentIndex !== targetIndex) {
                        const direction: 1 | -1 = targetIndex > currentIndex ? 1 : -1;
                        const shiftOffset = (currentIndex - targetIndex) * ADMIN_TAB_STRIDE;
                        setNavDirection(direction);
                        setNavShiftOffset(shiftOffset);
                        sessionStorage.setItem(ADMIN_NAV_DIRECTION_KEY, String(direction));
                        sessionStorage.setItem(ADMIN_NAV_SHIFT_KEY, String(shiftOffset));
                      }
                    }}
                    className={`group relative flex items-center px-3 py-2.5 rounded-xl transition-all duration-300 overflow-hidden ${
                      isActive
                        ? 'bg-slate-50 dark:bg-white/[0.03] text-slate-900 dark:text-white font-bold shadow-sm dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)]'
                        : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground hover:translate-x-0.5'
                    } ${collapsed && !isMobile ? 'justify-center' : ''}`}
                  >
                    {isActive && (
                      <motion.div
                        key={`admin-active-bg-${item.href}`}
                        initial={{ opacity: 0, y: navShiftOffset }}
                        className={`absolute inset-0 bg-gradient-to-r ${accent} opacity-[0.05] dark:opacity-[0.08] pointer-events-none`}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: navDirection > 0 ? -12 : 12 }}
                        transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                      />
                    )}
                    <div
                      className={`relative z-10 w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 ${
                        isActive
                          ? `bg-gradient-to-br ${accent} text-white shadow-lg`
                          : 'bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-gray-400 group-hover:bg-gray-200 dark:group-hover:bg-white/10 group-hover:text-gray-800 dark:group-hover:text-white'
                      } ${collapsed && !isMobile ? '' : 'mr-3'}`}
                    >
                      <item.icon className={`w-4 h-4 flex-shrink-0 transition-all duration-300 ${isActive ? 'scale-105' : 'group-hover:scale-110'}`} />
                    </div>
                    
                    <AnimatePresence>
                      {(!collapsed || isMobile) && (
                        <motion.span
                          initial={{ opacity: 0, width: 0 }}
                          animate={{ opacity: 1, width: 'auto' }}
                          exit={{ opacity: 0, width: 0 }}
                          className="overflow-hidden whitespace-nowrap transition-colors duration-500 relative z-10"
                        >
                          {item.name}
                        </motion.span>
                      )}
                    </AnimatePresence>
                    
                    {isActive && (
                      <motion.div
                        key={`admin-active-indicator-${item.href}`}
                        initial={{ opacity: 0, y: navShiftOffset }}
                        className={`absolute rounded-full transition-colors duration-500 z-10 ${collapsed && !isMobile ? `inset-0 bg-gradient-to-r ${accent} opacity-10` : `right-2 w-1 h-4 bg-gradient-to-b ${accent}`}`}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: navDirection > 0 ? -14 : 14 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Logout Button */}
            <div className="p-4 border-t border-border/50 dark:border-white/5 transition-colors duration-500">
              <button
                onClick={handleLogout}
                className={`flex items-center w-full px-3 py-2.5 text-muted-foreground hover:bg-red-500/10 hover:text-red-500 rounded-xl transition-all duration-500 group ${collapsed && !isMobile ? 'justify-center' : ''}`}
              >
                <LogOut className={`w-5 h-5 flex-shrink-0 transition-all duration-500 group-hover:-translate-x-1 ${collapsed && !isMobile ? '' : 'mr-3'}`} />
                {(!collapsed || isMobile) && <span className="transition-colors duration-500">Logout</span>}
              </button>
            </div>
          </div>
        </motion.aside>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
          {/* Header */}
          <header className={`h-16 flex items-center justify-between px-4 lg:px-8 border-b border-border/50 bg-background/80 backdrop-blur-xl z-40 transition-all duration-500 fixed top-0 right-0 left-0 ${!isMobile && collapsed ? 'lg:left-20' : (!isMobile ? 'lg:left-[280px]' : 'left-0')}`}>
            <div className="flex items-center gap-4">
              {isMobile ? (
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="p-2 rounded-xl hover:bg-muted text-muted-foreground transition-all duration-500 active:scale-90"
                >
                  <Menu className="w-6 h-6" />
                </button>
              ) : (
                <button
                  onClick={() => setCollapsed(!collapsed)}
                  className="p-2 rounded-xl hover:bg-muted text-muted-foreground transition-all duration-500 active:scale-90"
                  aria-label="Toggle Sidebar"
                >
                  <motion.div
                    animate={{ rotate: collapsed ? 180 : 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </motion.div>
                </button>
              )}
              <h1 className="text-lg font-bold text-foreground transition-colors duration-500 truncate max-w-[150px] sm:max-w-none">
                {navigation.find(n => n.href === router.pathname)?.name || 'Admin Panel'}
              </h1>
            </div>

            <div className="flex items-center gap-1 sm:gap-4">
              {/* Theme Toggle */}
              <button
                onClick={toggleDarkMode}
                className="p-2 sm:p-2.5 rounded-xl hover:bg-muted text-muted-foreground hover:text-primary transition-all duration-500 group relative"
                aria-label="Toggle theme"
              >
                <div className="relative w-5 h-5">
                  <motion.div
                    initial={false}
                    animate={{ 
                      scale: darkMode ? 0 : 1,
                      rotate: darkMode ? 90 : 0,
                      opacity: darkMode ? 0 : 1
                    }}
                    transition={{ duration: 0.5 }}
                    className="absolute inset-0"
                  >
                    <Sun className="w-5 h-5" />
                  </motion.div>
                  <motion.div
                    initial={false}
                    animate={{ 
                      scale: darkMode ? 1 : 0,
                      rotate: darkMode ? 0 : -90,
                      opacity: darkMode ? 1 : 0
                    }}
                    transition={{ duration: 0.5 }}
                    className="absolute inset-0"
                  >
                    <Moon className="w-5 h-5" />
                  </motion.div>
                </div>
              </button>

              <button className="p-2.5 rounded-xl hover:bg-muted text-muted-foreground transition-all duration-500 relative group">
                <Bell className="w-5 h-5 group-hover:scale-110 transition-all duration-500" />
                <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-primary rounded-full border-2 border-background transition-colors duration-500" />
              </button>

              <div className="h-8 w-px bg-border/50 mx-1 hidden sm:block transition-colors duration-500" />

              <div className="flex items-center gap-3 pl-1">
                <div className="hidden sm:flex flex-col items-end">
                  <span className="text-sm font-semibold text-foreground transition-colors duration-500">Administrator</span>
                  <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider transition-colors duration-500">Root Access</span>
                </div>
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 ring-2 ring-white/10 transition-all duration-500">
                  <User className="w-5 h-5 transition-colors duration-500" />
                </div>
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className={`flex-1 overflow-y-auto px-4 pb-4 lg:px-8 lg:pb-8 relative z-10 transition-all duration-500 pt-24 lg:pt-28 ${!isMobile && collapsed ? 'lg:ml-20' : (!isMobile ? 'lg:ml-[280px]' : 'ml-0')}`}>
            <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={router.asPath}
                  initial={{ opacity: 0, y: navDirection > 0 ? 16 : -16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: navDirection > 0 ? -12 : 12 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                >
                  {children}
                </motion.div>
              </AnimatePresence>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
