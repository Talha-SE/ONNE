import { ReactNode, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { 
  Home, 
  Settings, 
  BarChart3, 
  Shield, 
  Megaphone,
  UserCog,
  X,
  Moon,
  Sun,
  Sparkles,
  ChevronLeft,
  LogOut,
  ChevronDown,
  Search,
  Check,
  Plus,
  Menu,
  MessageSquare,
  Cake,
  BarChart2,
  Languages,
  Bot,
  MessageSquarePlus,
  Users,
  Ticket,
  Trophy,
  Archive, // Changed from HardDrive to Archive as it's more standard for backups, or Database
  Globe,
  Trash2,
  Crown,
  Gem,
  Vote,
  Briefcase,
  Zap,
  GraduationCap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import LanguageBanner from './LanguageBanner';

interface DashboardLayoutProps {
  children: ReactNode;
}

function PremiumBadge({ compact = false }: { compact?: boolean }) {
  const Icon = Crown;

  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full border border-amber-300/40 bg-gradient-to-br from-amber-300/30 via-pink-500/20 to-fuchsia-500/30 text-amber-200 shadow-[0_0_14px_rgba(244,114,182,0.28)] ${
        compact ? 'w-4 h-4' : 'w-5 h-5'
      }`}
      title="Premium feature"
    >
      <span className="absolute inset-[1px] rounded-full bg-gradient-to-b from-white/20 to-transparent" />
      <Icon className={`relative z-10 ${compact ? 'w-2.5 h-2.5' : 'w-3 h-3'}`} />
      <span className={`absolute rounded-full bg-white/80 animate-pulse ${compact ? 'w-1 h-1 -top-[1px] -right-[1px]' : 'w-1.5 h-1.5 -top-0.5 -right-0.5'}`} />
    </span>
  );
}

const navigationGroups = [
  {
    title: 'Overview',
    items: [
      { name: 'Dashboard', href: '/dashboard', icon: Home },
      { name: 'Analytics', href: '/dashboard/analytics', icon: BarChart3 },
    ]
  },
  {
    title: 'Management',
    items: [
      { name: 'Moderation', href: '/dashboard/moderation', icon: Shield },
      { name: 'Welcome', href: '/dashboard/welcome', icon: MessageSquare },
      { name: 'Roles', href: '/dashboard/roles', icon: UserCog },
      { name: 'Tickets', href: '/dashboard/tickets', icon: Ticket, premium: true },
      { name: 'Maintenance', href: '/dashboard/maintenance', icon: Sparkles },
      { name: 'Members & Bots', href: '/dashboard/members', icon: Users },
      { name: 'Backup & Restore', href: '/dashboard/backups', icon: Archive },
    ]
  },
  {
    title: 'Utilities',
    items: [
      { name: 'AI Translation', href: '/dashboard/translation', icon: Languages },
      { name: 'AI Character', href: '/dashboard/ai-character', icon: Bot },
      { name: 'Auto Post', href: '/dashboard/automation', icon: Zap, premium: true },
      { name: 'Message Cleanup', href: '/dashboard/cleanup', icon: Trash2 },
      { name: 'Announcements', href: '/dashboard/announcements', icon: Megaphone, premium: true },
      { name: 'Polls', href: '/dashboard/polls', icon: BarChart2, premium: true },
      { name: 'Vote Rewards', href: '/dashboard/voting', icon: Vote },
    ]
  },
  {
    title: 'Games & Fun',
    items: [
      { name: 'XP & Levels', href: '/dashboard/levels', icon: Trophy, premium: true },
      { name: 'Birthdays', href: '/dashboard/birthdays', icon: Cake, premium: true },
    ]
  },
  {
    title: 'Network',
    items: [
      { name: 'Cross-Server Bridge', href: '/dashboard/bridge', icon: Globe, premium: true },
    ]
  },
  {
    title: 'Business',
    items: [
      { name: 'Creator Business', href: '/dashboard/business', icon: Briefcase, premium: true },
    ]
  },
  {
    title: 'System',
    items: [
      { name: 'Branding', href: '/dashboard/branding', icon: Gem, premium: true },
      { name: 'Feedback & Request', href: '/dashboard/feedback', icon: MessageSquarePlus },
      { name: 'Settings', href: '/dashboard/settings', icon: Settings },
    ]
  }
];

const navAccentByHref: Record<string, string> = {
  '/dashboard': 'from-blue-500 to-indigo-600',
  '/dashboard/analytics': 'from-sky-500 to-cyan-500',
  '/dashboard/moderation': 'from-red-500 to-orange-500',
  '/dashboard/welcome': 'from-violet-500 to-purple-500',
  '/dashboard/roles': 'from-emerald-500 to-teal-500',
  '/dashboard/tickets': 'from-amber-500 to-orange-500',
  '/dashboard/maintenance': 'from-fuchsia-500 to-pink-500',
  '/dashboard/members': 'from-cyan-500 to-blue-600',
  '/dashboard/backups': 'from-indigo-500 to-blue-700',
  '/dashboard/translation': 'from-blue-500 to-cyan-500',
  '/dashboard/ai-character': 'from-cyan-500 to-teal-500',
  '/dashboard/automation': 'from-purple-500 to-cyan-500',
  '/dashboard/cleanup': 'from-rose-500 to-orange-500',
  '/dashboard/announcements': 'from-purple-500 to-fuchsia-500',
  '/dashboard/polls': 'from-lime-500 to-emerald-500',
  '/dashboard/voting': 'from-emerald-500 to-teal-600',
  '/dashboard/levels': 'from-yellow-500 to-orange-500',
  '/dashboard/birthdays': 'from-pink-500 to-rose-500',
  '/dashboard/bridge': 'from-cyan-500 to-indigo-500',
  '/dashboard/business': 'from-emerald-500 to-cyan-600',
  '/dashboard/branding': 'from-amber-400 to-pink-500',
  '/dashboard/feedback': 'from-blue-500 to-violet-500',
  '/dashboard/settings': 'from-slate-500 to-gray-700',
};

const DASHBOARD_PREV_ROUTE_KEY = 'dashboard:prevRoute';
const DASHBOARD_NAV_DIRECTION_KEY = 'dashboard:navDirection';
const DASHBOARD_NAV_SHIFT_KEY = 'dashboard:navShiftOffset';
const DASHBOARD_TAB_STRIDE = 46;

const getDashboardNavIndex = (path: string) => {
  if (!path) return -1;

  let index = 0;
  for (const group of navigationGroups) {
    for (const item of group.items) {
      if (item.href === path) return index;
      index += 1;
    }
  }

  index = 0;
  for (const group of navigationGroups) {
    for (const item of group.items) {
      if (path.startsWith(item.href)) return index;
      index += 1;
    }
  }

  return -1;
};

// Custom tooltip for collapsed navigation
function NavTooltip({ children, content, visible }: { children: React.ReactNode; content: string; visible: boolean }) {
  const [hovered, setHovered] = useState(false);
  
  if (!visible) return <>{children}</>;

  return (
    <div 
      className="relative flex items-center w-full justify-center"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {children}
      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0, x: 10, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 10, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
            className="absolute left-full ml-4 z-[9999] px-3.5 py-2 bg-slate-950/95 dark:bg-slate-900/95 backdrop-blur-md text-white text-xs font-semibold rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.3)] pointer-events-none border border-white/[0.08] flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>{content}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [tutorialEnabled, setTutorialEnabled] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [guilds, setGuilds] = useState<any[]>([]);
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [loadingGuilds, setLoadingGuilds] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [serverDropdownOpen, setServerDropdownOpen] = useState(false);
  const [serverSearchQuery, setServerSearchQuery] = useState('');
  const [currentPlan, setCurrentPlan] = useState('Free');
  const [navDirection, setNavDirection] = useState<1 | -1>(1);
  const [navShiftOffset, setNavShiftOffset] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    const saved = Number(sessionStorage.getItem(DASHBOARD_NAV_SHIFT_KEY));
    return Number.isFinite(saved) ? saved : 0;
  });
  const sidebarScrollRef = useRef<HTMLDivElement | null>(null);

  const getSidebarScrollKey = (guildId?: string | null) => `dashboard:sidebarScroll:${guildId || 'global'}`;

  const persistSidebarScroll = (guildId?: string | null) => {
    if (typeof window === 'undefined') return;
    const container = sidebarScrollRef.current;
    if (!container) return;
    sessionStorage.setItem(getSidebarScrollKey(guildId ?? selectedGuildId), String(container.scrollTop || 0));
  };

  const restoreSidebarScroll = (guildId?: string | null) => {
    if (typeof window === 'undefined') return;
    const container = sidebarScrollRef.current;
    if (!container) return;
    const raw = sessionStorage.getItem(getSidebarScrollKey(guildId ?? selectedGuildId));
    const saved = raw ? Number(raw) : 0;
    if (!Number.isFinite(saved) || saved < 0) return;
    requestAnimationFrame(() => {
      if (!sidebarScrollRef.current) return;
      sidebarScrollRef.current.scrollTop = saved;
    });
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.server-selector-dropdown') && !target.closest('.server-selector-trigger')) {
        setServerDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const userData = localStorage.getItem('saya_user');
    if (userData) {
      setUser(JSON.parse(userData));
    }

    const savedCollapsed = localStorage.getItem('dashboard:sidebarCollapsed');
    if (savedCollapsed === '1') {
      setCollapsed(true);
    }
    
    // Load selected guild from localStorage
    const savedGuildId = localStorage.getItem('saya_selected_guild');
    if (savedGuildId) {
      setSelectedGuildId(savedGuildId);
    }
    
    // Initialize theme state
    const isDark = document.documentElement.classList.contains('dark') || 
                   localStorage.getItem('theme') === 'dark';
    setDarkMode(isDark);

    // Initialize tutorial mode state (enabled by default unless explicitly turned off)
    const savedTutorial = localStorage.getItem('saya_tutorial_enabled');
    setTutorialEnabled(savedTutorial !== 'false');
    
    fetchGuilds();
  }, []);

  useEffect(() => {
    const handleTutorialSync = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      if (typeof custom.detail === 'boolean') {
        setTutorialEnabled(custom.detail);
      } else {
        setTutorialEnabled(localStorage.getItem('saya_tutorial_enabled') !== 'false');
      }
    };
    window.addEventListener('tutorialModeChanged', handleTutorialSync);
    return () => window.removeEventListener('tutorialModeChanged', handleTutorialSync);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('dashboard:sidebarCollapsed', collapsed ? '1' : '0');
  }, [collapsed]);

  useEffect(() => {
    const loadPlan = async () => {
      if (!selectedGuildId) return;
      try {
        const token = localStorage.getItem('saya_token');
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;
        if (!token || !apiUrl) return;

        const response = await fetch(`${apiUrl}/api/backups/${selectedGuildId}/limits`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.ok) {
          const data = await response.json();
          setCurrentPlan(String(data?.plan || 'free').replace(/^\w/, (c) => c.toUpperCase()));
        }
      } catch (error) {
        console.error('Failed to load current plan', error);
      }
    };

    loadPlan();
  }, [selectedGuildId]);

  const fetchGuilds = async () => {
    try {
      const token = localStorage.getItem('saya_token');
      if (!token) return;

      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const response = await fetch(`${apiUrl}/api/auth/guilds`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setGuilds(data.guilds || []);
        
        // Auto-select first guild if none selected
        const currentSelectedGuild = localStorage.getItem('saya_selected_guild');
        if (data.guilds.length > 0 && !currentSelectedGuild) {
          selectGuild(data.guilds[0].id);
        }
      } else if (response.status === 401 || response.status === 403) {
        localStorage.removeItem('saya_token');
        localStorage.removeItem('saya_user');
        localStorage.removeItem('saya_selected_guild');
        router.push('/login');
      }
    } catch (error) {
      console.error('Failed to fetch guilds:', error);
    } finally {
      setLoadingGuilds(false);
    }
  };

  const selectGuild = (guildId: string) => {
    persistSidebarScroll(selectedGuildId);
    setSelectedGuildId(guildId);
    localStorage.setItem('saya_selected_guild', guildId);
    window.dispatchEvent(new CustomEvent('guildChanged', { detail: { guildId } }));
    restoreSidebarScroll(guildId);
  };

  useEffect(() => {
    const handleRouteStart = () => persistSidebarScroll(selectedGuildId);
    const handleRouteDone = () => restoreSidebarScroll(selectedGuildId);

    router.events.on('routeChangeStart', handleRouteStart);
    router.events.on('routeChangeComplete', handleRouteDone);

    return () => {
      handleRouteStart();
      router.events.off('routeChangeStart', handleRouteStart);
      router.events.off('routeChangeComplete', handleRouteDone);
    };
  }, [router.events, selectedGuildId]);

  useEffect(() => {
    restoreSidebarScroll(selectedGuildId);
  }, [selectedGuildId, collapsed, isMobile]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const currentPath = router.pathname;
    const explicitDirection = Number(sessionStorage.getItem(DASHBOARD_NAV_DIRECTION_KEY));
    const explicitShift = Number(sessionStorage.getItem(DASHBOARD_NAV_SHIFT_KEY));
    const previousPath = sessionStorage.getItem(DASHBOARD_PREV_ROUTE_KEY) || '';
    const previousIndex = getDashboardNavIndex(previousPath);
    const currentIndex = getDashboardNavIndex(currentPath);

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
      nextShift = (previousIndex - currentIndex) * DASHBOARD_TAB_STRIDE;
    }

    setNavDirection(nextDirection);
    setNavShiftOffset(nextShift);
    sessionStorage.setItem(DASHBOARD_PREV_ROUTE_KEY, currentPath);
    sessionStorage.removeItem(DASHBOARD_NAV_DIRECTION_KEY);
    sessionStorage.removeItem(DASHBOARD_NAV_SHIFT_KEY);
  }, [router.pathname]);

  const handleAddBot = () => {
    const clientId = '1469661728190234736';
    const permissions = '8'; // Administrator
    const inviteUrl = `https://discord.com/api/oauth2/authorize?client_id=${clientId}&permissions=${permissions}&scope=bot`;
    window.open(inviteUrl, '_blank');
  };

  const toggleDarkMode = async (e?: React.MouseEvent) => {
    // 1. Get click coordinates for the circle center
    const x = e?.clientX ?? window.innerWidth / 2;
    const y = e?.clientY ?? window.innerHeight / 2;

    // 2. Calculate the radius to the furthest corner
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    // 3. Check if View Transitions are supported
    if (!(document as any).startViewTransition) {
      setDarkMode(!darkMode);
      if (document.documentElement.classList.contains('dark')) {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('theme', 'light');
      } else {
        document.documentElement.classList.add('dark');
        localStorage.setItem('theme', 'dark');
      }
      return;
    }

    // 4. Start the transition
    const transition = (document as any).startViewTransition(() => {
      setDarkMode(!darkMode);
      if (document.documentElement.classList.contains('dark')) {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('theme', 'light');
      } else {
        document.documentElement.classList.add('dark');
        localStorage.setItem('theme', 'dark');
      }
    });

    // 5. Animate the circular clip-path
    await transition.ready;
    
    // Animate the "new" view (the incoming theme)
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${endRadius}px at ${x}px ${y}px)`,
        ],
      },
      {
        duration: 500,
        easing: "ease-in-out",
        pseudoElement: "::view-transition-new(root)",
      }
    );
  };

  const toggleTutorialMode = () => {
    const next = !tutorialEnabled;
    setTutorialEnabled(next);
    localStorage.setItem('saya_tutorial_enabled', next ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent('tutorialModeChanged', { detail: next }));
  };

  const handleLogout = () => {
    localStorage.removeItem('saya_token');
    localStorage.removeItem('saya_user');
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-background transition-colors duration-500 overflow-x-hidden">
      {/* Background Gradients */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary/10 dark:bg-primary/5 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/10 dark:bg-indigo-600/5 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }} />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-violet-500/5 dark:bg-violet-600/5 rounded-full blur-[100px]" />
      </div>

      {/* Grid Pattern */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-[0.03] dark:opacity-[0.05]" 
           style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg stroke='%23475569' stroke-width='1'%3E%3Cpath d='M36 34v-1h1v1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zm10-10v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM24 24v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM12 34v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM24 12v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM36 12v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM48 24v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM12 12v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM12 48v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM24 36v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM36 48v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1zM48 48v1h1v-1h-1zm1 0h1v1h-1v-1zm-1 0h-1v1h1v-1z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")` }} />

      {/* Mobile Sidebar Backdrop */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{
          width: isMobile ? '280px' : (collapsed ? '88px' : '280px'),
          x: isMobile ? (sidebarOpen ? 0 : -280) : 0,
        }}
        transition={{ 
          type: "spring", 
          stiffness: 400, 
          damping: 40,
        }}
        className={`fixed left-0 top-0 bottom-0 bg-white/75 dark:bg-[#080d16]/80 backdrop-blur-3xl border-r border-border/50 dark:border-[#1e293b]/60 z-50 shadow-[4px_0_30px_rgba(0,0,0,0.03)] dark:shadow-[6px_0_40px_rgba(0,0,0,0.2)]`}
      >
        {/* Collapse Toggle Button */}
        {!isMobile && (
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="absolute -right-3 top-24 z-[60] flex items-center justify-center w-6 h-6 rounded-full bg-card border border-border/50 dark:border-white/10 shadow-md text-muted-foreground hover:text-primary transition-all duration-200 group hover:scale-105"
          >
            <ChevronLeft className={`w-3.5 h-3.5 transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`} />
          </button>
        )}
        <div className="flex flex-col h-full">
          {/* Logo Section */}
          <div className={`flex items-center h-20 ${collapsed && !isMobile ? 'justify-center px-3' : 'justify-between px-6'}`}>
            <Link href="/" className={`flex items-center overflow-hidden group min-w-0 ${collapsed && !isMobile ? 'justify-center' : 'space-x-3'}`}>
                  <div className="relative flex-shrink-0 transition-all duration-300 group-hover:scale-105">
                    <div className="absolute inset-0 bg-primary/20 dark:bg-primary/30 rounded-full blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <img src="/Sayalogo.png" alt="Saya" className="relative w-11 h-11 object-contain rounded-full" />
                  </div>
                  
                  <AnimatePresence>
                    {(!collapsed || isMobile) && (
                      <motion.span
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="notranslate text-xl md:text-2xl font-black tracking-tight bg-gradient-to-r from-blue-400 via-sky-400 to-indigo-500 bg-clip-text text-transparent whitespace-nowrap"
                      >
                        Saya
                      </motion.span>
                    )}
                  </AnimatePresence>
                </Link>

            <div className="flex items-center gap-2">
               {/* Mobile Close Button */}
               <button
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-white/5 text-gray-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 flex flex-col min-h-0">
            
            {/* Server Selector Section - Fixed at top of scrollable area but sticky/separate */}
            <div className="px-4 mb-2 relative z-20">
              {(!collapsed || isMobile) && (
                <div className="flex items-center justify-between mb-2 px-2">
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] bg-gradient-to-r from-sky-400/80 to-indigo-400/80 bg-clip-text text-transparent">
                    Current Server
                  </h3>
                </div>
              )}

              {loadingGuilds ? (
                 <div className="h-14 bg-gray-100 dark:bg-white/5 rounded-xl animate-pulse" />
              ) : (
                <>
                  <NavTooltip
                    content={(guilds.find(g => g.id === selectedGuildId) || guilds[0])?.name || 'Select Server'}
                    visible={collapsed && !isMobile}
                  >
                    <button
                      onClick={() => setServerDropdownOpen(!serverDropdownOpen)}
                      className={`server-selector-trigger w-full flex items-center p-2 rounded-xl border transition-all duration-300 ${
                        serverDropdownOpen 
                          ? 'border-sky-500/40 bg-sky-500/10 ring-2 ring-sky-500/20 shadow-lg shadow-sky-500/5' 
                          : 'border-border/50 dark:border-white/[0.06] bg-card hover:bg-muted/50 dark:bg-white/[0.03] dark:hover:bg-white/[0.06] dark:hover:border-white/[0.1]'
                      } ${(collapsed && !isMobile) ? 'justify-center' : ''}`}
                    >
                      {/* Selected Guild Icon */}
                      <div className="relative flex-shrink-0">
                         {(guilds.find(g => g.id === selectedGuildId) || guilds[0])?.icon ? (
                           <img
                             src={(guilds.find(g => g.id === selectedGuildId) || guilds[0])?.icon}
                             alt="Server Icon"
                             className="w-9 h-9 rounded-lg object-cover"
                           />
                         ) : (
                           <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                             {(guilds.find(g => g.id === selectedGuildId) || guilds[0])?.name.charAt(0).toUpperCase() || 'S'}
                           </div>
                         )}
                         <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-green-500 border-2 border-white dark:border-background rounded-full" />
                      </div>

                      {(!collapsed || isMobile) && (
                        <div className="ml-3 flex-1 text-left min-w-0">
                          <p className="text-sm font-bold text-gray-900 dark:text-white truncate">
                            {(guilds.find(g => g.id === selectedGuildId) || guilds[0])?.name || 'Select Server'}
                          </p>
                          <p className="text-[10px] text-gray-500 font-medium truncate">
                             {currentPlan} Plan
                          </p>
                        </div>
                      )}

                      {(!collapsed || isMobile) && (
                         <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-300 ${serverDropdownOpen ? 'rotate-180' : ''}`} />
                      )}
                    </button>
                  </NavTooltip>

                  <AnimatePresence>
                    {serverDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className={`server-selector-dropdown absolute z-50 w-[280px] p-2 bg-card border border-border/50 dark:border-white/10 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] dark:border-white/[0.08] ${
                          (collapsed && !isMobile) 
                            ? 'left-full top-0 ml-4' 
                            : 'top-full left-0 mt-2 w-full'
                        }`}
                      >
                         {/* Search */}
                         <div className="px-2 pt-2 pb-2">
                           <div className="relative">
                             <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                             <input 
                               type="text" 
                               placeholder="Find a server..."
                               value={serverSearchQuery}
                               onChange={(e) => setServerSearchQuery(e.target.value)}
                               className="w-full pl-9 pr-4 py-2 bg-muted/50 dark:bg-background border border-transparent focus:border-primary/50 rounded-xl text-sm outline-none text-foreground placeholder-muted-foreground transition-all duration-300 focus:ring-2 focus:ring-primary/20"
                               autoFocus
                             />
                           </div>
                         </div>

                         {/* List */}
                         <div className="max-h-60 overflow-y-auto custom-scrollbar my-2 space-y-1 px-1">
                            {guilds.filter(g => g.name.toLowerCase().includes(serverSearchQuery.toLowerCase())).length > 0 ? (
                              guilds.filter(g => g.name.toLowerCase().includes(serverSearchQuery.toLowerCase())).map(guild => (
                                <button
                                  key={guild.id}
                                  onClick={() => {
                                    selectGuild(guild.id);
                                    setServerDropdownOpen(false);
                                  }}
                                  className={`w-full flex items-center p-2 rounded-xl transition-colors ${
                                    selectedGuildId === guild.id 
                                      ? 'bg-blue-50 dark:bg-blue-500/10' 
                                      : 'hover:bg-gray-50 dark:hover:bg-white/5'
                                  }`}
                                >
                                  {guild.icon ? (
                                    <img src={guild.icon} alt={guild.name} className="w-8 h-8 rounded-lg object-cover mr-3" />
                                  ) : (
                                    <div className="w-8 h-8 rounded-lg bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs font-bold mr-3 text-gray-500 dark:text-gray-300">
                                      {guild.name.charAt(0).toUpperCase()}
                                    </div>
                                  )}
                                  <div className="flex-1 text-left truncate">
                                     <div className={`text-sm font-bold truncate ${selectedGuildId === guild.id ? 'text-blue-600 dark:text-blue-400' : 'text-gray-700 dark:text-gray-300'}`}>
                                       {guild.name}
                                     </div>
                                  </div>
                                  {selectedGuildId === guild.id && <Check className="w-4 h-4 text-blue-500 ml-2" />}
                                </button>
                              ))
                            ) : (
                               <div className="py-8 text-center text-xs text-gray-500">
                                 No servers found.
                               </div>
                            )}
                         </div>

                         {/* Footer */}
                         <div className="pt-2 border-t border-gray-100 dark:border-white/5">
                            <button
                              onClick={handleAddBot}
                              className="w-full flex items-center justify-center space-x-2 p-2 rounded-xl bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 text-gray-600 dark:text-gray-400 transition-colors text-xs font-bold uppercase tracking-wider"
                            >
                               <Plus className="w-4 h-4" />
                               <span>Add New Server</span>
                            </button>
                         </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              )}
            </div>

            <div ref={sidebarScrollRef} className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar py-2">
            
            {/* Navigation Groups */}
            {selectedGuildId && (
              <nav className="px-4 space-y-6">
                <div className="h-px bg-gradient-to-r from-transparent via-gray-200/50 dark:via-white/[0.06] to-transparent mx-2" />
                {navigationGroups.map((group) => (
                  <div key={group.title} className="space-y-1">
                    {(!collapsed || isMobile) && (
                      <h3 className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/60">
                        {group.title}
                      </h3>
                    )}
                    <div className="space-y-0.5">
                      {group.items.map((item) => {
                        const isActive = router.pathname === item.href;
                        const accent = navAccentByHref[item.href] || 'from-blue-500 to-indigo-600';
                        return (
                          <NavTooltip
                            key={item.name}
                            content={item.name}
                            visible={collapsed && !isMobile}
                          >
                            <Link
                              href={item.href}
                              scroll={false}
                              className={`group relative flex items-center px-3 py-2.5 rounded-xl transition-all duration-300 overflow-hidden w-full ${
                                isActive
                                  ? 'bg-slate-100/55 dark:bg-white/[0.03] text-slate-900 dark:text-white font-bold shadow-sm dark:ring-1 dark:ring-white/[0.04]'
                                  : 'text-muted-foreground hover:bg-slate-50 dark:hover:bg-white/[0.02] hover:text-foreground hover:translate-x-1'
                              } ${(collapsed && !isMobile) ? 'justify-center' : ''}`}
                              onClick={() => {
                                if (isMobile) {
                                  setSidebarOpen(false);
                                }
                                if (typeof window === 'undefined') return;
                                const currentIndex = getDashboardNavIndex(router.pathname);
                                const targetIndex = getDashboardNavIndex(item.href);
                                if (currentIndex !== -1 && targetIndex !== -1 && currentIndex !== targetIndex) {
                                  const direction: 1 | -1 = targetIndex > currentIndex ? 1 : -1;
                                  const shiftOffset = (currentIndex - targetIndex) * DASHBOARD_TAB_STRIDE;
                                  setNavDirection(direction);
                                  setNavShiftOffset(shiftOffset);
                                  sessionStorage.setItem(DASHBOARD_NAV_DIRECTION_KEY, String(direction));
                                  sessionStorage.setItem(DASHBOARD_NAV_SHIFT_KEY, String(shiftOffset));
                                }
                              }}
                            >
                              {isActive && (
                                <motion.div
                                  key={`dashboard-active-bg-${item.href}`}
                                  initial={{ opacity: 0, y: navShiftOffset }}
                                  className={`absolute inset-0 bg-gradient-to-r ${accent} opacity-[0.04] dark:opacity-[0.08]`}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: navDirection > 0 ? -12 : 12 }}
                                  transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                                />
                              )}

                              <div
                                className={`relative z-10 w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 ${
                                  isActive
                                    ? `bg-gradient-to-br ${accent} text-white shadow-md shadow-sky-500/10`
                                    : 'bg-gray-100/70 dark:bg-white/[0.04] text-gray-500 dark:text-gray-400 group-hover:bg-white dark:group-hover:bg-white/[0.08] group-hover:text-gray-800 dark:group-hover:text-white group-hover:shadow-sm border border-transparent dark:border-white/[0.02]'
                                }`}
                              >
                                {isActive && (
                                  <div className={`absolute inset-0 rounded-lg bg-gradient-to-br ${accent} opacity-30 blur-md animate-pulse`} />
                                )}
                                <item.icon className={`relative z-10 w-4 h-4 transition-transform duration-300 ${isActive ? 'scale-105' : 'group-hover:scale-110'}`} />
                                {item.premium && (collapsed && !isMobile) && (
                                  <span className="absolute -top-1 -right-1 ring-2 ring-background rounded-full">
                                    <PremiumBadge compact />
                                  </span>
                                )}
                              </div>
                              
                              <AnimatePresence>
                                {(!collapsed || isMobile) && (
                                  <motion.div
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -10 }}
                                    className="relative z-10 ml-3 text-sm flex items-center gap-2"
                                  >
                                    <span>{item.name}</span>
                                    {item.premium && (
                                      <PremiumBadge />
                                    )}
                                  </motion.div>
                                )}
                              </AnimatePresence>

                              {isActive && (
                                <motion.div
                                  key={`dashboard-active-indicator-${item.href}`}
                                  initial={{ opacity: 0, y: navShiftOffset, scaleY: 0.5 }}
                                  className={`absolute left-0 w-1 h-6 rounded-r-full bg-gradient-to-b ${accent} shadow-[0_0_8px_rgba(56,189,248,0.5)]`}
                                  animate={{ opacity: 1, y: 0, scaleY: 1 }}
                                  exit={{ opacity: 0, y: navDirection > 0 ? -14 : 14, scaleY: 0.5 }}
                                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                                />
                              )}
                            </Link>
                          </NavTooltip>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </nav>
            )}
            </div>
          </div>

          {/* User Profile Footer */}
          {user && (
            <div className="p-4 border-t border-border/50 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.01] backdrop-blur-md">
              <div className={`flex items-center ${collapsed && !isMobile ? 'justify-center' : 'justify-between'} gap-2`}>
                <NavTooltip
                  content={`${user.username} (Administrator)`}
                  visible={collapsed && !isMobile}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative flex-shrink-0 group cursor-pointer">
                      <img 
                        src={user.avatar || `https://cdn.discordapp.com/embed/avatars/0.png`}
                        alt={user.username}
                        className="w-10 h-10 rounded-xl object-cover ring-2 ring-primary/20 group-hover:ring-primary/40 transition-all duration-300"
                      />
                      <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white dark:border-[#080d16] rounded-full"></div>
                    </div>
                    {(!collapsed || isMobile) && (
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-bold text-gray-900 dark:text-white truncate">
                          {user.username}
                        </span>
                        <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider leading-none mt-0.5">
                          Admin
                        </span>
                      </div>
                    )}
                  </div>
                </NavTooltip>

                {(!collapsed || isMobile) && (
                  <button
                    onClick={handleLogout}
                    className="p-2 rounded-xl text-red-500 hover:bg-red-500/10 hover:text-red-600 transition-colors"
                    title="Logout"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.aside>

      {/* Main Content Area */}
      <div
        className={`min-w-0 transition-all duration-300 ${
          collapsed ? 'lg:ml-[88px]' : 'lg:ml-[280px]'
        }`}
      >
        <LanguageBanner />
        
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 sm:h-20 bg-white/70 dark:bg-[#080c16]/80 backdrop-blur-2xl border-b border-gray-200/50 dark:border-[#182234] flex items-center gap-3 px-4 lg:px-8 transition-all dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)]">
          
          {/* Mobile Menu Trigger */}
          <button
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 -ml-1 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5 rounded-xl transition-colors"
          >
            <Menu className="w-6 h-6" />
          </button>

          {/* Mobile Brand */}
          <Link href="/dashboard" className="lg:hidden flex items-center gap-2 min-w-0">
            <img src="/Sayalogo.png" alt="Saya" className="w-8 h-8 rounded-full object-contain shrink-0" />
            <span className="notranslate text-lg font-black tracking-tight bg-gradient-to-r from-blue-400 via-sky-400 to-indigo-500 bg-clip-text text-transparent">
              Saya
            </span>
          </Link>

          <div className="flex-1 max-w-xl">
             <div className="relative group hidden md:block">
               <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                 <svg className="w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                 </svg>
               </div>
                <input 
                  type="text" 
                  placeholder="Search for anything..." 
                  className="w-full pl-11 pr-4 py-2.5 bg-gray-100/50 dark:bg-white/[0.03] border border-transparent focus:border-sky-500/20 focus:bg-white dark:focus:bg-white/[0.05] rounded-2xl text-sm transition-all outline-none text-gray-700 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 shadow-sm focus:shadow-md dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.2)]"
                />
             </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 ml-auto">
            {/* Compact Tutorial Mode Toggle */}
            <button
              onClick={toggleTutorialMode}
              className={`relative p-2.5 rounded-xl border transition-all duration-300 group ${
                tutorialEnabled
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15'
                  : 'bg-gray-100/50 dark:bg-white/[0.03] border-gray-200/50 dark:border-white/[0.06] text-gray-500 dark:text-gray-400 hover:bg-white dark:hover:bg-white/[0.06]'
              }`}
              title={tutorialEnabled ? 'Tutorial Mode: ON (Click to turn off)' : 'Tutorial Mode: OFF (Click to turn on)'}
              aria-label="Toggle Tutorial Mode"
            >
              <GraduationCap className="w-5 h-5" />
              {tutorialEnabled && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#080c16]" />
              )}
            </button>

            {/* Theme Toggle in Header */}
            <button
              onClick={toggleDarkMode}
              className="relative p-2.5 rounded-xl bg-gray-100/50 dark:bg-white/[0.03] border border-gray-200/50 dark:border-white/[0.06] text-gray-600 dark:text-gray-400 hover:bg-white dark:hover:bg-white/[0.06] hover:shadow-lg transition-all duration-300 group overflow-hidden dark:hover:border-sky-500/20"
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={darkMode ? 'dark' : 'light'}
                  initial={{ y: 20, opacity: 0, rotate: 45 }}
                  animate={{ y: 0, opacity: 1, rotate: 0 }}
                  exit={{ y: -20, opacity: 0, rotate: -45 }}
                  transition={{ duration: 0.3, ease: "backOut" }}
                  className="relative z-10"
                >
                  {darkMode ? (
                    <Sun className="w-5 h-5 text-amber-500 fill-amber-500/20" />
                  ) : (
                    <Moon className="w-5 h-5 text-indigo-600 fill-indigo-600/10" />
                  )}
                </motion.div>
              </AnimatePresence>
              
              {/* Background Glow Effect */}
              <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-xl -z-0 ${
                darkMode ? 'bg-amber-500/20' : 'bg-indigo-500/20'
              }`} />
            </button>

            {user && (
              <div className="hidden lg:flex items-center gap-4">
                <div className="flex items-center gap-3 px-4 py-1.5 rounded-2xl bg-gray-50 dark:bg-white/[0.03] border border-gray-100 dark:border-white/[0.06]">
                  <div className="flex flex-col items-end hidden sm:flex">
                    <span className="text-sm font-bold text-gray-900 dark:text-white leading-none">
                      {user.username}
                    </span>
                    <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider mt-1">
                      Administrator
                    </span>
                  </div>
                  <div className="relative">
                    <img 
                      src={user.avatar || `https://cdn.discordapp.com/embed/avatars/0.png`}
                      alt={user.username}
                      className="w-9 h-9 rounded-xl object-cover ring-2 ring-white dark:ring-card shadow-sm"
                    />
                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white dark:border-background rounded-full"></div>
                  </div>
                </div>
                
                <button
                  onClick={handleLogout}
                  className="p-2.5 rounded-xl bg-red-50 dark:bg-red-400/[0.06] text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-400/[0.12] transition-all duration-200 border border-red-100/50 dark:border-red-400/[0.08] dark:hover:border-red-400/20"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 sm:p-6 lg:p-8 animate-fade-in max-w-7xl mx-auto min-w-0 overflow-x-hidden">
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
        </main>
      </div>
    </div>
  );
}
