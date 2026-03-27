import { useEffect, useMemo, useState } from 'react';
import AdminLayout from '../../components/AdminLayout';
import { fetchAdminPaymentIntents } from '../../utils/api';
import { Search, CreditCard, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';

type PaymentIntentRow = {
  _id: string;
  userId: string;
  username: string;
  planId: 'free' | 'starter' | 'growth' | 'pro';
  planName: string;
  amount: number;
  billingCycle: 'monthly' | 'yearly';
  patreonUrl: string;
  status: 'pending_redirect' | 'redirected' | 'approved' | 'rejected';
  selectedServers: { guildId: string; name: string; icon?: string | null }[];
  createdAt: string;
};

export default function AdminPaymentsPage() {
  const [rows, setRows] = useState<PaymentIntentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  useEffect(() => {
    loadRows();
  }, []);

  const loadRows = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminPaymentIntents();
      setRows(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load payment records');
    } finally {
      setLoading(false);
    }
  };

  const filteredRows = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return rows;
    return rows.filter((row) => {
      const serverText = (row.selectedServers || []).map((s) => `${s.name} ${s.guildId}`).join(' ');
      return (
        row.username?.toLowerCase().includes(q) ||
        row.userId?.toLowerCase().includes(q) ||
        row.planId?.toLowerCase().includes(q) ||
        row.planName?.toLowerCase().includes(q) ||
        serverText.toLowerCase().includes(q)
      );
    });
  }, [rows, query]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-foreground">Payment Requests</h1>
            <p className="text-sm text-muted-foreground mt-1">
              All pricing-page purchase submissions with user + selected server details.
            </p>
          </div>
          <div className="relative w-full md:w-[360px]">
            <Search className="absolute left-3 top-3.5 w-4 h-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search user, plan, server name, or guild ID..."
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-border/50 bg-card/60"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-border/50 bg-card/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1200px]">
              <thead className="bg-muted/30 border-b border-border/50">
                <tr>
                  <th className="text-left px-4 py-3 text-xs uppercase tracking-widest text-muted-foreground">User</th>
                  <th className="text-left px-4 py-3 text-xs uppercase tracking-widest text-muted-foreground">Plan</th>
                  <th className="text-left px-4 py-3 text-xs uppercase tracking-widest text-muted-foreground">Servers</th>
                  <th className="text-left px-4 py-3 text-xs uppercase tracking-widest text-muted-foreground">Status</th>
                  <th className="text-left px-4 py-3 text-xs uppercase tracking-widest text-muted-foreground">Requested At</th>
                  <th className="text-left px-4 py-3 text-xs uppercase tracking-widest text-muted-foreground">Patreon</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">Loading payment records...</td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">No payment records found.</td>
                  </tr>
                ) : (
                  filteredRows.map((row) => (
                    <tr key={row._id} className="border-b border-border/30 last:border-none">
                      <td className="px-4 py-4 align-top">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                            <CreditCard className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-bold text-foreground">{row.username}</div>
                            <div className="text-xs text-muted-foreground font-mono">{row.userId}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="inline-flex px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest bg-primary/10 text-primary">
                          {row.planName || row.planId}
                        </div>
                        <div className="text-xs text-muted-foreground mt-2">
                          ${Number(row.amount || 0).toFixed(2)} / {row.billingCycle || 'monthly'}
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="flex flex-wrap gap-2 max-w-[460px]">
                          {(row.selectedServers || []).map((server) => (
                            <div
                              key={`${row._id}-${server.guildId}`}
                              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-muted/40 border border-border/40"
                            >
                              {server.icon ? (
                                <img src={server.icon} alt="" className="w-5 h-5 rounded object-cover" />
                              ) : (
                                <div className="w-5 h-5 rounded bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center">
                                  {(server.name || '?').charAt(0)}
                                </div>
                              )}
                              <span className="text-xs font-semibold text-foreground">{server.name}</span>
                              <span className="text-[10px] text-muted-foreground font-mono">{server.guildId}</span>
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
                            row.status === 'approved'
                              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                              : row.status === 'rejected'
                                ? 'bg-red-500/10 text-red-300 border-red-500/30'
                                : 'bg-blue-500/10 text-blue-300 border-blue-500/30'
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 align-top text-sm text-foreground">
                        {row.createdAt ? new Date(row.createdAt).toLocaleString() : 'n/a'}
                      </td>
                      <td className="px-4 py-4 align-top">
                        <a
                          href={row.patreonUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest border border-border/50 hover:bg-muted transition-colors"
                        >
                          Open
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
