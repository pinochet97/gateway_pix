import { useEffect, useState } from 'react';
import { getMyBalance, getMyCharges, getMyPayouts } from '../services/api';
import { DollarSign, ArrowDownLeft, ArrowUpRight, Clock, TrendingUp } from 'lucide-react';

interface BalanceData {
  available: number;
  pending: number;
  total: number;
}

function formatBRL(cents: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

export default function Dashboard() {
  const [balance, setBalance] = useState<BalanceData>({ available: 0, pending: 0, total: 0 });
  const [recentCharges, setRecentCharges] = useState<any[]>([]);
  const [recentPayouts, setRecentPayouts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getMyBalance().catch(() => ({ data: { data: { available: 0, pending: 0, total: 0 } } })),
      getMyCharges({ limit: 5 }).catch(() => ({ data: { data: [] } })),
      getMyPayouts({ limit: 5 }).catch(() => ({ data: { data: [] } })),
    ]).then(([balRes, chRes, pyRes]) => {
      setBalance(balRes.data.data || { available: 0, pending: 0, total: 0 });
      setRecentCharges(Array.isArray(chRes.data.data) ? chRes.data.data : []);
      setRecentPayouts(Array.isArray(pyRes.data.data) ? pyRes.data.data : []);
      setLoading(false);
    });
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
    </div>
  );

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Dashboard</h2>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)' }}
            >
              <DollarSign className="w-5 h-5 text-white" />
            </div>
            <span className="text-sm text-slate-500">Saldo Disponível</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{formatBRL(balance.available)}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)' }}
            >
              <Clock className="w-5 h-5 text-white" />
            </div>
            <span className="text-sm text-slate-500">Saldo Pendente</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{formatBRL(balance.pending)}</p>
        </div>

        <div
          className="rounded-xl p-6 shadow-sm"
          style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a78bfa 100%)' }}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-white/20">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <span className="text-sm text-indigo-100">Saldo Total</span>
          </div>
          <p className="text-2xl font-bold text-white">{formatBRL(balance.total)}</p>
        </div>
      </div>

      {/* Recent activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Charges */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <ArrowDownLeft className="w-5 h-5 text-indigo-500" />
            <h3 className="font-semibold text-slate-900">Últimas Cobranças</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {recentCharges.length === 0 ? (
              <p className="px-6 py-8 text-center text-slate-400 text-sm">Nenhuma cobrança ainda</p>
            ) : (
              recentCharges.map((c: any) => (
                <div key={c.id} className="px-6 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{c.description || 'Cobrança Pix'}</p>
                    <p className="text-xs text-slate-500">{new Date(c.created_at).toLocaleDateString('pt-BR')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-900">{formatBRL(c.amount)}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      c.status === 'PAID' ? 'bg-emerald-100 text-emerald-700' :
                      c.status === 'CREATED' ? 'bg-indigo-100 text-indigo-700' :
                      'bg-slate-100 text-slate-600'
                    }`}>{c.status}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Payouts */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <ArrowUpRight className="w-5 h-5 text-violet-500" />
            <h3 className="font-semibold text-slate-900">Últimos Payouts</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {recentPayouts.length === 0 ? (
              <p className="px-6 py-8 text-center text-slate-400 text-sm">Nenhum payout ainda</p>
            ) : (
              recentPayouts.map((p: any) => (
                <div key={p.id} className="px-6 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{p.description || 'Payout Pix'}</p>
                    <p className="text-xs text-slate-500">{new Date(p.created_at).toLocaleDateString('pt-BR')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-900">{formatBRL(p.amount)}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      p.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' :
                      p.status === 'PENDING' ? 'bg-amber-100 text-amber-700' :
                      p.status === 'PROCESSING' ? 'bg-indigo-100 text-indigo-700' :
                      'bg-red-100 text-red-700'
                    }`}>{p.status}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
