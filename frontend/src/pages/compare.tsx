import Head from 'next/head';
import Link from 'next/link';
import { ArrowRight, Check, Info, X } from 'lucide-react';
import LanguageBanner from '@/components/LanguageBanner';

const rows = [
  {
    feature: 'AI Moderation',
    note: 'Uses AI to help catch bad messages faster.',
    Saya: true,
    mee6: true,
    arcane: false,
    probot: false,
    dyno: false
  },
  {
    feature: 'Translation Automation',
    note: 'Translates chat automatically inside your server.',
    Saya: true,
    mee6: false,
    arcane: false,
    probot: false,
    dyno: false
  },
  {
    feature: 'Backups + Restore',
    note: 'Saves your server setup so you can restore it later.',
    Saya: true,
    mee6: false,
    arcane: false,
    probot: false,
    dyno: false
  },
  {
    feature: 'Bridge / Cross-Server',
    note: 'Lets communities cSayact across different servers.',
    Saya: true,
    mee6: false,
    arcane: false,
    probot: false,
    dyno: false
  },
  {
    feature: 'Web Dashboard Depth',
    note: 'How much control and setup you get in the dashboard.',
    Saya: 'Advanced',
    mee6: 'Medium',
    arcane: 'Basic',
    probot: 'Medium',
    dyno: 'Basic'
  },
  {
    feature: 'Starting Price',
    note: 'The usual entry price for the main paid plan.',
    Saya: '$3.99',
    mee6: '$11.95',
    arcane: '$7',
    probot: '$5',
    dyno: 'Varies'
  },
];

function renderCell(value: boolean | string) {
  if (typeof value === 'string') return <span className="text-sm font-semibold text-gray-200">{value}</span>;
  return value ? <Check className="w-5 h-5 text-emerald-400 mx-auto" /> : <X className="w-5 h-5 text-red-400 mx-auto" />;
}

function renderFeature(feature: string, note: string) {
  return (
    <div className="group relative inline-flex items-start gap-2">
      <div className="text-sm font-semibold text-gray-300 leading-snug">{feature}</div>
      <button
        type="button"
        aria-label={`More info about ${feature}`}
        className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/10 text-gray-400 transition-colors hover:border-blue-400/40 hover:text-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-400/40"
      >
        <Info className="h-3.5 w-3.5" />
      </button>
      <div className="pointer-events-none absolute left-0 top-full z-20 mt-2 w-64 rounded-2xl border border-white/10 bg-[#0b1020] px-3 py-2 text-xs leading-relaxed text-gray-200 shadow-2xl opacity-0 translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0">
        {note}
      </div>
    </div>
  );
}

export default function ComparePage() {
  return (
    <>
      <Head>
        <title>Compare | Saya</title>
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
                <Link href="/pricing" className="hover:text-blue-400 transition-colors">Pricing</Link>
                <Link href="/compare" className="text-blue-400">Compare</Link>
              </div>
              <Link href="/pricing" className="px-6 py-3 rounded-full bg-white text-black text-xs font-black uppercase tracking-widest inline-flex items-center gap-2">
                Upgrade
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </nav>
        </div>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 pt-40 pb-24">
          <div className="text-center mb-10">
            <h1 className="text-4xl md:text-6xl font-black mb-4">Why Saya Wins</h1>
            <p className="text-gray-400 max-w-3xl mx-auto">A clear comparison against popular Discord bots. Saya is designed for stronger value at lower entry cost.</p>
          </div>

          <div className="overflow-x-auto rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-sm">
            <table className="w-full min-w-[860px]">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left p-4 text-xs uppercase tracking-widest text-gray-400">Feature</th>
                  <th className="p-4 text-sm font-black text-blue-300">Saya</th>
                  <th className="p-4 text-sm font-black">MEE6</th>
                  <th className="p-4 text-sm font-black">Arcane</th>
                  <th className="p-4 text-sm font-black">ProBot</th>
                  <th className="p-4 text-sm font-black">Dyno</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.feature} className="border-b border-white/5 last:border-none">
                    <td className="p-4 align-top">{renderFeature(row.feature, row.note)}</td>
                    <td className="p-4 text-center">{renderCell(row.Saya)}</td>
                    <td className="p-4 text-center">{renderCell(row.mee6)}</td>
                    <td className="p-4 text-center">{renderCell(row.arcane)}</td>
                    <td className="p-4 text-center">{renderCell(row.probot)}</td>
                    <td className="p-4 text-center">{renderCell(row.dyno)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </main>
      </div>
    </>
  );
}

