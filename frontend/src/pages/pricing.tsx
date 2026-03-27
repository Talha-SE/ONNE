import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { CheckCircle2, ArrowRight, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import LanguageBanner from '@/components/LanguageBanner';
import { PRICING_PLANS } from '@/utils/pricing';

export default function PricingPage() {
  const [yearly, setYearly] = useState(false);

  return (
    <>
      <Head>
        <title>Pricing | ONNE</title>
      </Head>

      <div className="min-h-screen bg-[#04060b] text-white">
        <div className="fixed top-0 left-0 right-0 z-[100] flex flex-col">
          <LanguageBanner />
          <nav className="w-full border-b border-white/5 bg-[#04060b]/70 backdrop-blur-2xl">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 h-20 flex items-center justify-between">
              <Link href="/" className="flex items-center gap-3">
                <img src="/ONNElogo.png" alt="ONNE" className="w-10 h-10 object-contain" />
                <span className="notranslate text-xl font-black bg-gradient-to-r from-blue-300 via-blue-400 to-blue-500 bg-clip-text text-transparent">ONNE</span>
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
                    href={plan.patreonUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl font-bold ${plan.popular ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-white text-black hover:bg-gray-200'} transition-colors`}
                  >
                    Join on Patreon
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
    </>
  );
}
