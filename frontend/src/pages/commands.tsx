import { useState } from 'react';
import Head from 'next/head';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Terminal, 
  Shield, 
  Settings, 
  Users, 
  BarChart, 
  HelpCircle,
  ChevronRight,
  Copy,
  Check,
  Trophy,
  Globe,
  Vote,
  Ticket,
  Megaphone,
  Database,
  Crown,
  Zap,
  MessageCircle,
  Clock,
  Trash2,
  Info,
  Calendar,
  Send,
  Eye
} from 'lucide-react';
import LanguageBanner from '@/components/LanguageBanner';
import Link from 'next/link';

// Command Data
const commands = [
  {
    name: 'help',
    description: 'Get a summary of all available commands and features.',
    usage: '/help',
    category: 'General',
    permission: 'Everyone',
    icon: HelpCircle,
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/20'
  },
  {
    name: 'appeal',
    description: 'Submit an appeal for a recent moderation action if you believe it was a mistake.',
    usage: '/appeal reason: "I was misunderstood..."',
    category: 'General',
    permission: 'Everyone',
    icon: Shield,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    borderColor: 'border-emerald-500/20'
  },
  {
    name: 'leaderboard',
    description: 'View XP rankings with live pagination. Check your rank or see the top members.',
    usage: '/leaderboard top',
    category: 'General',
    permission: 'Everyone',
    icon: Trophy,
    color: 'text-yellow-400',
    bgColor: 'bg-yellow-500/10',
    borderColor: 'border-yellow-500/20',
    isNew: true,
    subcommands: [
      { name: 'top', desc: 'Show top members with medals and progress' },
      { name: 'rank', desc: 'Check any user\'s rank and stats' }
    ]
  },
  {
    name: 'moderation',
    description: 'Configure per-channel AI moderation powered by Mistral AI. Set styles, toggle safety, and manage channel rules.',
    usage: '/moderation setchannel channel: #general style: balanced',
    category: 'Moderation',
    permission: 'Manage Server',
    icon: Shield,
    color: 'text-red-400',
    bgColor: 'bg-red-500/10',
    borderColor: 'border-red-500/20',
    subcommands: [
      { name: 'setchannel', desc: 'Configure moderation for a specific channel' },
      { name: 'viewchannel', desc: 'View moderation settings for a channel' },
      { name: 'toggle', desc: 'Enable or disable moderation for a channel' },
      { name: 'list', desc: 'List all configured channels' }
    ]
  },
  {
    name: 'reviewappeal',
    description: 'Review and process pending user appeals. Approve, reject, or mark under review.',
    usage: '/reviewappeal appealid: 12345 decision: Approve',
    category: 'Moderation',
    permission: 'Moderate Members',
    icon: Users,
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/10',
    borderColor: 'border-amber-500/20'
  },
  {
    name: 'role',
    description: 'Manage user roles quickly. Add or remove roles from any member.',
    usage: '/role add user: @User role: @Role',
    category: 'Management',
    permission: 'Manage Roles',
    icon: Users,
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
    borderColor: 'border-purple-500/20',
    subcommands: [
      { name: 'add', desc: 'Add a role to a user' },
      { name: 'remove', desc: 'Remove a role from a user' }
    ]
  },
  {
    name: 'poll',
    description: 'Create interactive polls with live button voting, automatic results, and visual progress bars.',
    usage: '/poll create question: "Best game?" options: "Minecraft | Valorant | Fortnite"',
    category: 'Engagement',
    permission: 'Everyone',
    icon: Vote,
    color: 'text-orange-400',
    bgColor: 'bg-orange-500/10',
    borderColor: 'border-orange-500/20',
    isNew: true,
    subcommands: [
      { name: 'create', desc: 'Create a poll with options separated by |' },
      { name: 'end', desc: 'End the active poll in this channel' },
      { name: 'results', desc: 'Show results of the latest poll' }
    ]
  },
  {
    name: 'ticket',
    description: 'Support ticket system. Open private channels for help, manage team access, and track issues.',
    usage: '/ticket open reason: "Need help with setup"',
    category: 'Support',
    permission: 'Everyone',
    icon: Ticket,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    borderColor: 'border-sky-500/20',
    isNew: true,
    subcommands: [
      { name: 'open', desc: 'Open a new support ticket' },
      { name: 'close', desc: 'Close this ticket (use inside the ticket channel)' },
      { name: 'list', desc: 'See all open tickets' },
      { name: 'add', desc: 'Add a team member to this ticket' },
      { name: 'remove', desc: 'Remove someone from this ticket' }
    ]
  },
  {
    name: 'announce',
    description: 'Send or schedule beautiful announcements with embeds, role pings, and images.',
    usage: '/announce send channel: #updates title: "New Feature" message: "We just launched..."',
    category: 'Engagement',
    permission: 'Manage Server',
    icon: Megaphone,
    color: 'text-violet-400',
    bgColor: 'bg-violet-500/10',
    borderColor: 'border-violet-500/20',
    isNew: true,
    subcommands: [
      { name: 'send', desc: 'Send an announcement right now' },
      { name: 'schedule', desc: 'Schedule for later with a time picker' },
      { name: 'list', desc: 'See all pending announcements' },
      { name: 'cancel', desc: 'Cancel by number (from the list)' },
      { name: 'preview', desc: 'See how it will look before sending' }
    ]
  },
  {
    name: 'backup',
    description: 'Save and restore your server configuration. Backup roles, channels, and settings with one click.',
    usage: '/backup save name: "pre-update"',
    category: 'Admin',
    permission: 'Administrator',
    icon: Database,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    borderColor: 'border-emerald-500/20',
    isNew: true,
    subcommands: [
      { name: 'save', desc: 'Save a snapshot of your server' },
      { name: 'list', desc: 'See all backups with numbers' },
      { name: 'restore', desc: 'Restore a backup by number' },
      { name: 'delete', desc: 'Delete a backup by number' },
      { name: 'info', desc: 'View backup details' },
      { name: 'auto', desc: 'Toggle automatic daily/weekly backups' }
    ]
  },
  {
    name: 'bridge',
    description: 'Connect servers in real-time. Create cross-server events, relay messages, and collaborate.',
    usage: '/bridge create title: "Collab Event" category: Gaming duration: 60',
    category: 'Social',
    permission: 'Administrator',
    icon: Globe,
    color: 'text-cyan-400',
    bgColor: 'bg-cyan-500/10',
    borderColor: 'border-cyan-500/20',
    subcommands: [
      { name: 'profile', desc: 'View your server\'s bridge profile' },
      { name: 'opt-in', desc: 'Join the Cross-Server Bridge network' },
      { name: 'events', desc: 'List upcoming cross-server events' },
      { name: 'join', desc: 'Join a cross-server event' },
      { name: 'create', desc: 'Create a new cross-server event' }
    ]
  },
  {
    name: 'setup',
    description: 'Initialize server features like welcome messages, auto-roles, and AI toxicity detection.',
    usage: '/setup welcome channel: #welcome message: "Hello!"',
    category: 'Admin',
    permission: 'Administrator',
    icon: Settings,
    color: 'text-pink-400',
    bgColor: 'bg-pink-500/10',
    borderColor: 'border-pink-500/20',
    subcommands: [
      { name: 'welcome', desc: 'Set welcome channel and message' },
      { name: 'autorole', desc: 'Set auto-assigned roles for new members' },
      { name: 'toxicity', desc: 'Configure AI safety and toxicity settings' }
    ]
  },
  {
    name: 'poll',
    description: 'Create interactive polls with real-time voting, anonymous mode, and automatic results.',
    usage: '/poll create question: "Best game?" options: "Minecraft | Valorant | Fortnite" duration: 60',
    category: 'Engagement',
    permission: 'Everyone',
    icon: Vote,
    color: 'text-orange-400',
    bgColor: 'bg-orange-500/10',
    borderColor: 'border-orange-500/20',
    isNew: true,
    subcommands: [
      { name: 'create', desc: 'Create a new poll with options' },
      { name: 'end', desc: 'End a poll early by message ID' },
      { name: 'results', desc: 'View results of any poll'
    }
  },
  {
    name: 'ticket',
    description: 'Create and manage support tickets. Perfect for community help desks and customer support.',
    usage: '/ticket create reason: "Need help with setup"',
    category: 'Support',
    permission: 'Everyone',
    icon: Ticket,
    color: 'text-sky-400',
    bgColor: 'bg-sky-500/10',
    borderColor: 'border-sky-500/20',
    isNew: true,
    subcommands: [
      { name: 'create', desc: 'Open a new support ticket' },
      { name: 'close', desc: 'Close the current ticket' },
      { name: 'list', desc: 'List all open tickets' },
      { name: 'add', desc: 'Add a user to the ticket' },
      { name: 'remove', desc: 'Remove a user from the ticket' },
      { name: 'rename', desc: 'Rename the ticket channel' }
    ]
  },
  {
    name: 'announce',
    description: 'Create, schedule, and send beautiful announcements with embeds, mentions, and images.',
    usage: '/announce send channel: #updates title: "New Feature" message: "We just launched..."',
    category: 'Engagement',
    permission: 'Manage Server',
    icon: Megaphone,
    color: 'text-violet-400',
    bgColor: 'bg-violet-500/10',
    borderColor: 'border-violet-500/20',
    isNew: true,
    subcommands: [
      { name: 'send', desc: 'Send an announcement now' },
      { name: 'schedule', desc: 'Schedule for later' },
      { name: 'list', desc: 'List scheduled announcements' },
      { name: 'cancel', desc: 'Cancel a scheduled announcement' },
      { name: 'preview', desc: 'Preview how it will look' }
    ]
  },
  {
    name: 'backup',
    description: 'Backup and restore your server configuration including roles, channels, and settings.',
    usage: '/backup create name: "pre-update"',
    category: 'Admin',
    permission: 'Administrator',
    icon: Database,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    borderColor: 'border-emerald-500/20',
    isNew: true,
    subcommands: [
      { name: 'create', desc: 'Create a new server backup' },
      { name: 'list', desc: 'List all backups' },
      { name: 'restore', desc: 'Restore a backup' },
      { name: 'delete', desc: 'Delete a backup' },
      { name: 'info', desc: 'View backup details' },
      { name: 'schedule', desc: 'Configure auto-backup' }
    ]
  },
  {
    name: 'leaderboard',
    description: 'View the server XP leaderboard. See top members and your personal rank.',
    usage: '/leaderboard top',
    category: 'Engagement',
    permission: 'Everyone',
    icon: Crown,
    color: 'text-yellow-400',
    bgColor: 'bg-yellow-500/10',
    borderColor: 'border-yellow-500/20',
    isNew: true,
    subcommands: [
      { name: 'top', desc: 'Show the top members by XP' },
      { name: 'me', desc: 'See your rank and XP stats' }
    ]
  },
  {
    name: 'setup',
    description: 'Initialize server features like welcome messages, auto-roles, and AI toxicity detection.',
    usage: '/setup welcome channel: #welcome message: "Hello!"',
    category: 'Admin',
    permission: 'Administrator',
    icon: Settings,
    color: 'text-pink-400',
    bgColor: 'bg-pink-500/10',
    borderColor: 'border-pink-500/20',
    subcommands: [
      { name: 'welcome', desc: 'Set welcome channel and message' },
      { name: 'autorole', desc: 'Set auto-assigned roles for new members' },
      { name: 'toxicity', desc: 'Configure AI safety and toxicity settings' }
    ]
  },
  {
    name: 'stats',
    description: 'View detailed server analytics including message counts, active users, and channel activity for the last 30 days.',
    usage: '/stats',
    category: 'Admin',
    permission: 'Administrator',
    icon: BarChart,
    color: 'text-teal-400',
    bgColor: 'bg-teal-500/10',
    borderColor: 'border-teal-500/20'
  }
];

const categories = ['All', 'General', 'Moderation', 'Management', 'Social', 'Engagement', 'Support', 'Admin'];

export default function CommandsPage() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const filteredCommands = commands.filter(cmd => {
    const matchesCategory = activeCategory === 'All' || cmd.category === activeCategory;
    const matchesSearch = cmd.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          cmd.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <>
      <Head>
        <title>Commands | Saya Bot Reference</title>
        <meta name="description" content="Complete documentation for Saya bot commands. Learn how to use moderation, analytics, and setup features." />
      </Head>

      <div className="min-h-screen bg-[#04060b] text-white selection:bg-blue-500/30 selection:text-blue-200">
        
        {/* Navigation Placeholder - reusing the style from index.tsx */}
        <div className="fixed top-0 left-0 right-0 z-[100] flex flex-col">
           <LanguageBanner />
           <nav className="w-full border-b border-white/5 bg-[#04060b]/40 backdrop-blur-2xl transition-all duration-300">
             <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
               <div className="flex items-center justify-between h-20">
                 <Link href="/" className="flex items-center space-x-3 sm:space-x-4 group cursor-pointer">
                   <div className="relative">
                     <img src="/Sayalogo.png" alt="Saya" className="relative w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16 object-contain rounded-full scale-110" />
                   </div>
                   <span className="notranslate text-xl sm:text-2xl md:text-3xl font-black tracking-tighter bg-gradient-to-r from-blue-300 via-blue-400 to-blue-500 bg-clip-text text-transparent whitespace-nowrap group-hover:opacity-80 transition-opacity duration-300">
                     Saya
                   </span>
                 </Link>
                 
                 <div className="hidden lg:flex items-center space-x-10 text-[13px] font-bold uppercase tracking-widest text-gray-500">
                   <Link href="/commands" className="hover:text-blue-400 transition-all duration-300 hover:scale-105">Commands</Link>
                   <Link href="/#features" className="hover:text-blue-400 transition-all duration-300 hover:scale-105">Features</Link>
                   <Link href="/#ai" className="hover:text-blue-400 transition-all duration-300 hover:scale-105">AI Moderation</Link>
                   <Link href="/#stats" className="hover:text-blue-400 transition-all duration-300 hover:scale-105">Analytics</Link>
                 </div>
                 
                 <div className="flex items-center space-x-6">
                   <Link href="/dashboard" className="text-[13px] font-bold uppercase tracking-widest text-gray-400 hover:text-white transition-all duration-300">
                     Dashboard
                   </Link>
                   <Link 
                     href="/"
                     className="px-6 py-2 bg-white/5 border border-white/10 rounded-full text-[11px] font-black uppercase tracking-widest hover:bg-white/10 transition-all"
                   >
                     Back Home
                   </Link>
                 </div>
               </div>
             </div>
           </nav>
        </div>

        {/* Hero Section */}
        <section className="pt-48 pb-20 px-4 sm:px-6 lg:px-12 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_0%,rgba(37,99,235,0.1)_0%,transparent_50%)]" />
          <div className="max-w-4xl mx-auto text-center relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <div className="inline-flex items-center px-4 py-1.5 mb-6 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-black tracking-[0.2em] uppercase">
                <Terminal className="w-3 h-3 mr-2" />
                Command Reference
              </div>
              <h1 className="text-5xl sm:text-7xl font-black tracking-tighter mb-6 uppercase">
                Master Your <span className="text-blue-500">Bot.</span>
              </h1>
              <p className="text-lg text-gray-400 max-w-2xl mx-auto leading-relaxed">
                Explore the complete list of commands to manage moderation, analytics, and server settings with ease.
              </p>
              <div className="flex items-center justify-center gap-6 mt-6">
                <div className="text-center">
                  <p className="text-3xl font-black text-blue-400">14</p>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600">Commands</p>
                </div>
                <div className="w-px h-10 bg-white/10" />
                <div className="text-center">
                  <p className="text-3xl font-black text-emerald-400">5</p>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600">New</p>
                </div>
                <div className="w-px h-10 bg-white/10" />
                <div className="text-center">
                  <p className="text-3xl font-black text-purple-400">45+</p>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600">Subcommands</p>
                </div>
              </div>
            </motion.div>

            {/* Search & Filter */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.8 }}
              className="mt-12 flex flex-col md:flex-row gap-4 justify-center items-center"
            >
              <div className="relative w-full max-w-md group">
                <div className="absolute inset-0 bg-blue-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="relative flex items-center bg-[#080b14] border border-white/10 rounded-2xl p-2 focus-within:border-blue-500/50 transition-colors">
                  <Search className="w-5 h-5 text-gray-500 ml-3" />
                  <input 
                    type="text" 
                    placeholder="Search commands..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-transparent border-none text-white placeholder-gray-600 focus:ring-0 px-4 py-2 font-medium"
                  />
                </div>
              </div>
              
              <div className="flex flex-wrap justify-center gap-2">
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider border transition-all duration-300 ${
                      activeCategory === cat 
                        ? 'bg-blue-600 border-blue-500 text-white shadow-[0_0_20px_rgba(37,99,235,0.3)]' 
                        : 'bg-white/5 border-white/5 text-gray-500 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Commands Grid */}
        <section className="pb-32 px-4 sm:px-6 lg:px-12">
          <div className="max-w-7xl mx-auto">
            <motion.div 
              layout
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              <AnimatePresence>
                {filteredCommands.map((cmd, index) => (
                  <motion.div
                    layout
                    key={cmd.name}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className="group relative bg-[#080b14] border border-white/5 rounded-[2rem] p-6 sm:p-8 hover:border-white/10 transition-all duration-300 overflow-hidden"
                  >
                    <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${cmd.color.replace('text-', 'from-')}/10 to-transparent rounded-bl-[4rem] opacity-50`} />
                    
                    {/* Header */}
                    <div className="relative z-10 mb-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className={`w-12 h-12 rounded-2xl ${cmd.bgColor} ${cmd.borderColor} border flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                          <cmd.icon className={`w-6 h-6 ${cmd.color}`} />
                        </div>
                        {cmd.isNew && (
                          <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 animate-pulse">
                            New
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-2xl font-black tracking-tight flex items-center gap-2">
                          /{cmd.name}
                        </h3>
                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${cmd.borderColor} ${cmd.bgColor} ${cmd.color}`}>
                          {cmd.permission}
                        </span>
                      </div>
                      <p className="text-gray-400 font-medium leading-relaxed text-sm">
                        {cmd.description}
                      </p>
                    </div>

                    {/* Usage Box */}
                    <div className="relative group/code">
                      <div className="absolute -inset-2 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-xl blur-lg opacity-0 group-hover/code:opacity-100 transition-opacity" />
                      <div className="relative bg-black/40 border border-white/10 rounded-xl p-4 font-mono text-xs sm:text-sm text-gray-300 flex items-center justify-between">
                        <span className="truncate mr-4">{cmd.usage}</span>
                        <button 
                          onClick={() => handleCopy(cmd.usage, index)}
                          className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-gray-500 hover:text-white"
                        >
                          {copiedIndex === index ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Subcommands List */}
                    {cmd.subcommands && (
                      <div className="mt-6 pt-6 border-t border-white/5">
                        <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-600 mb-3">Subcommands</h4>
                        <div className="space-y-2">
                          {cmd.subcommands.map((sub, i) => (
                            <div key={i} className="flex items-center text-sm">
                              <ChevronRight className={`w-3 h-3 mr-2 ${cmd.color}`} />
                              <span className="font-bold text-gray-300 mr-2">{sub.name}</span>
                              <span className="text-gray-600 text-xs">- {sub.desc}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>

            {filteredCommands.length === 0 && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-20"
              >
                <p className="text-gray-500 font-bold text-lg">No commands found matching "{searchQuery}"</p>
                <button 
                  onClick={() => { setSearchQuery(''); setActiveCategory('All'); }}
                  className="mt-4 text-blue-400 hover:text-blue-300 font-black uppercase tracking-wider text-xs"
                >
                  Clear Filters
                </button>
              </motion.div>
            )}
          </div>
        </section>

        {/* Footer - Minimal */}
        <footer className="py-12 border-t border-white/5 text-center">
          <p className="text-gray-600 text-[10px] font-black tracking-[0.2em] uppercase">
            Â© 2026 Saya Bot. All systems operational.
          </p>
        </footer>

      </div>
    </>
  );
}
