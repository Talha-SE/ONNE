import { useMemo, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { CheckCircle2, ArrowRight, Sparkles, Search, X, Check, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import LanguageBanner from '@/components/LanguageBanner';
import { PRICING_PLANS } from '@/utils/pricing';
import { createPaymentIntent, fetchGuilds } from '@/utils/api';
import toast from 'react-hot-toast';

type GuildOption = {
  id: string;
  name: string;
  icon?: string | null;
};

export default function PricingPage() {
  const [yearly, setYearly] = useState(false);
  const [serverModalOpen, setServerModalOpen] = useState(false);
  const [guildsLoading, setGuildsLoading] = useState(false);
  const [purchaseLoading, setPurchaseLoading] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [selectedGuildIds, setSelectedGuildIds] = useState<string[]>([]);
  const [serverSearch, setServerSearch] = useState('');
  const [guildOptions, setGuildOptions] = useState<GuildOption[]>([]);

  const selectedPlan = PRICING_PLANS.find((plan) => plan.id === selectedPlanId) || null;

  const filteredGuilds = useMemo(() => {
    const q = serverSearch.trim().toLowerCase();
    if (!q) return guildOptions;
    return guildOptions.filter(
      (guild) => guild.name.toLowerCase().includes(q) || guild.id.toLowerCase().includes(q)
    );
  }, [guildOptions, serverSearch]);

  const openLogin = () => {
    window.location.href = '/login?redirect=%2Fpricing';
  };

  const handleBuyClick = async (planId: string) => {
    const token = localStorage.getItem('saya_token');
    if (!token) {
      toast.error('Please login with Discord first');
      openLogin();
      return;
    }

    setSelectedPlanId(planId);
    setSelectedGuildIds([]);
    setServerSearch('');
    setServerModalOpen(true);

    if (guildOptions.length > 0) return;

    setGuildsLoading(true);
    try {
      const data = await fetchGuilds();
      const guilds = Array.isArray(data?.guilds) ? data.guilds : [];
      setGuildOptions(guilds);
    } catch (error: any) {
      const isAuthIssue = error?.response?.status === 401 || error?.response?.status === 403;
      if (isAuthIssue) {
        toast.error('Session expired, please login again');
        openLogin();
      } else {
        toast.error('Failed to load your servers');
      }
      setServerModalOpen(false);
    } finally {
      setGuildsLoading(false);
    }
  };

  const toggleGuildSelection = (guildId: string) => {
    setSelectedGuildIds((prev) =>
      prev.includes(guildId) ? prev.filter((id) => id !== guildId) : [...prev, guildId]
    );
  };

  const handleProceedToPatreon = async () => {
    if (!selectedPlan) return;
    if (selectedGuildIds.length === 0) {
      toast.error('Select at least one server');
      return;
    }

    const amount = yearly ? selectedPlan.yearly : selectedPlan.monthly;
    const selectedServers = guildOptions
      .filter((guild) => selectedGuildIds.includes(guild.id))
      .map((guild) => ({ guildId: guild.id, name: guild.name, icon: guild.icon || null }));

    setPurchaseLoading(true);
    try {
      const result = await createPaymentIntent({
        planId: selectedPlan.id,
        planName: selectedPlan.name,
        amount,
        billingCycle: yearly ? 'yearly' : 'monthly',
        patreonUrl: selectedPlan.patreonUrl,
        selectedServers,
      });

      setServerModalOpen(false);
      window.location.href = result?.redirectUrl || selectedPlan.patreonUrl;
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to start checkout');
    } finally {
      setPurchaseLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Pricing | Saya</title>
      </Head>

      <div className="min-h-screen bg-[#04060b] text-white">
        <div className="fixed top-0 left-0 right-0 z-[100] flex flex-col">
          <LanguageBanner />
          <nav className="w-full border-b border-white/5 bg-[#04060b]/70 backdrop-blur-2xl">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 h-20 flex items-center justify-between">
              <Link href="/" className="flex items-center gap-3">
                <img src="/Sayalogo.png" alt="Saya" className="w-10 h-10 object-contain rounded-full" />
                <span className="notranslate text-xl font-black bg-gradient-to-r from-blue-300 via-blue-400 to-blue-500 bg-clip-text text-transparent">Saya</span>
              </Link>
              <div className="hidden md:flex items-center gap-8 text-xs font-bold uppercase tracking-widest text-gray-400">
                <Link href="/commands" className="hover:text-blue-400 transition-colors">Commands</Link>
                <Link href="/pricing" className="text-blue-400">Pricing</Link>
                <Link href="/compare" className="hover:text-blue-400 transition-colors">Compare</Link>
              </div>
              <Link href="/dashboard" className="px-6 py-3 rounded-full bg-white text-black text-xs font-black uppercase tracking-widest">
                Dashboard
              </Link>
            </div>
          </nav>
        </div>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 pt-40 pb-20">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-bold uppercase tracking-widest mb-6">
              <Sparkles className="w-3 h-3" />
              Patreon Membership
            </div>
            <h1 className="text-4xl md:text-6xl font-black mb-4">Choose the Right Plan</h1>
            <p className="text-gray-400 max-w-2xl mx-auto">Fair pricing for every stage, from free communities to high-scale moderation teams.</p>
          </motion.div>

          <div className="flex justify-center mb-10">
            <div className="bg-white/5 border border-white/10 rounded-full p-1 flex">
              <button
                onClick={() => setYearly(false)}
                className={`px-5 py-2 rounded-full text-sm font-bold transition-colors ${!yearly ? 'bg-white text-black' : 'text-gray-300'}`}
              >
                Monthly
              </button>
              <button
                onClick={() => setYearly(true)}
                className={`px-5 py-2 rounded-full text-sm font-bold transition-colors ${yearly ? 'bg-white text-black' : 'text-gray-300'}`}
              >
                Yearly
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            {PRICING_PLANS.map((plan) => {
              const amount = yearly ? plan.yearly : plan.monthly;
              const suffix = yearly ? '/year' : '/month';
              return (
                <motion.div
                  key={plan.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`rounded-3xl border p-6 bg-white/[0.03] backdrop-blur-sm ${plan.popular ? 'border-blue-500/40 shadow-[0_0_30px_rgba(59,130,246,0.2)]' : 'border-white/10'}`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-2xl font-black">{plan.name}</h2>
                    {plan.popular && <span className="text-[10px] font-black uppercase tracking-widest text-blue-300">Most Popular</span>}
                  </div>
                  <p className="text-sm text-gray-400 mb-5">{plan.description}</p>
                  <div className="mb-6">
                    <span className="text-4xl font-black">${amount}</span>
                    <span className="text-gray-400 ml-2">{suffix}</span>
                  </div>
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      handleBuyClick(plan.id);
                    }}
                    className={`w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl font-bold ${plan.popular ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-white text-black hover:bg-gray-200'} transition-colors`}
                  >
                    Buy on Patreon
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <div className="mt-6 space-y-3">
                    {plan.features.map((feature) => (
                      <div key={feature} className="flex items-start gap-2 text-sm text-gray-300">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </main>
      </div>

      <AnimatePresence>
        {serverModalOpen && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setServerModalOpen(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              className="relative w-full max-w-2xl rounded-3xl border border-white/10 bg-[#0a1120]/95 shadow-2xl overflow-hidden"
            >
              <div className="px-6 sm:px-8 py-5 border-b border-white/10 flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-black text-white">Select Servers</h2>
                  <p className="text-sm text-gray-300 mt-1">
                    {selectedPlan ? `${selectedPlan.name} plan` : 'Plan'} purchase will be linked to selected servers.
                  </p>
                </div>
                <button
                  onClick={() => setServerModalOpen(false)}
                  className="w-10 h-10 rounded-xl hover:bg-white/10 text-gray-300 hover:text-white transition-colors flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="px-6 sm:px-8 py-5 space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-3.5 w-4 h-4 text-gray-400" />
                  <input
                    value={serverSearch}
                    onChange={(e) => setServerSearch(e.target.value)}
                    placeholder="Search server by name or ID..."
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-2 max-h-[360px] overflow-y-auto custom-scrollbar">
                  {guildsLoading ? (
                    <div className="py-10 text-center text-gray-400">Loading servers...</div>
                  ) : filteredGuilds.length === 0 ? (
                    <div className="py-10 text-center text-gray-400">No servers found.</div>
                  ) : (
                    filteredGuilds.map((guild) => {
                      const selected = selectedGuildIds.includes(guild.id);
                      return (
                        <button
                          key={guild.id}
                          onClick={() => toggleGuildSelection(guild.id)}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors ${
                            selected ? 'bg-blue-500/15 border border-blue-400/40' : 'hover:bg-white/5 border border-transparent'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {guild.icon ? (
                              <img src={guild.icon} alt={guild.name} className="w-9 h-9 rounded-lg object-cover" />
                            ) : (
                              <div className="w-9 h-9 rounded-lg bg-blue-500/20 text-blue-300 font-bold flex items-center justify-center">
                                {guild.name.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div className="text-left min-w-0">
                              <div className="text-sm font-bold text-white truncate">{guild.name}</div>
                              <div className="text-[11px] text-gray-400 font-mono truncate">{guild.id}</div>
                            </div>
                          </div>
                          <div
                            className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                              selected ? 'bg-blue-500 border-blue-500 text-white' : 'border-white/20'
                            }`}
                          >
                            {selected && <Check className="w-3.5 h-3.5" />}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="px-6 sm:px-8 py-5 border-t border-white/10 bg-white/[0.02] flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-sm text-gray-300">
                  {selectedGuildIds.length} server{selectedGuildIds.length === 1 ? '' : 's'} selected
                </p>
                <button
                  onClick={handleProceedToPatreon}
                  disabled={purchaseLoading || selectedGuildIds.length === 0}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black uppercase tracking-wider text-xs"
                >
                  {purchaseLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                  Continue to Patreon
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
