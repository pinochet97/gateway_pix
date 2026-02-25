import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { clientsApi, chargesApi, payoutsApi, formatBRL, formatDate } from '../services/api';
import {
  ArrowDownToLine, ArrowUpFromLine, Users,
  CheckCircle2, Clock, XCircle, AlertTriangle,
  Wallet, ChevronRight, RefreshCw,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Charge {
  id: string;
  amount: number;
  status: string;
  description?: string;
  created_at?: string;
  createdAt?: string;
}

interface Payout {
  id: string;
  amount: number;
  status: string;
  pix_key?: string;
  pixKey?: string;
  created_at?: string;
  createdAt?: string;
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
    PAID: { bg: 'bg-emerald-50 dark:bg-emerald-500/10', text: 'text-emerald-700 dark:text-emerald-400', icon: <CheckCircle2 className="w-3 h-3" /> },
    CREATED: { bg: 'bg-amber-50 dark:bg-amber-500/10', text: 'text-amber-700 dark:text-amber-400', icon: <Clock className="w-3 h-3" /> },
    PENDING: { bg: 'bg-amber-50 dark:bg-amber-500/10', text: 'text-amber-700 dark:text-amber-400', icon: <Clock className="w-3 h-3" /> },
    PROCESSING: { bg: 'bg-blue-50 dark:bg-blue-500/10', text: 'text-blue-700 dark:text-blue-400', icon: <Clock className="w-3 h-3" /> },
    COMPLETED: { bg: 'bg-emerald-50 dark:bg-emerald-500/10', text: 'text-emerald-700 dark:text-emerald-400', icon: <CheckCircle2 className="w-3 h-3" /> },
    SUCCESS: { bg: 'bg-emerald-50 dark:bg-emerald-500/10', text: 'text-emerald-700 dark:text-emerald-400', icon: <CheckCircle2 className="w-3 h-3" /> },
    FAILED: { bg: 'bg-red-50 dark:bg-red-500/10', text: 'text-red-700 dark:text-red-400', icon: <XCircle className="w-3 h-3" /> },
    EXPIRED: { bg: 'bg-slate-100 dark:bg-slate-500/10', text: 'text-slate-600 dark:text-slate-400', icon: <AlertTriangle className="w-3 h-3" /> },
  };
  const c = config[status] || config.CREATED;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium ${c.bg} ${c.text}`}>
      {c.icon}
      {status}
    </span>
  );
}

export function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalClients: 0,
    activeClients: 0,
    totalCharges: 0,
    chargesAmount: 0,
    totalPayouts: 0,
    payoutsAmount: 0,
  });
  const [recentCharges, setRecentCharges] = useState<Charge[]>([]);
  const [recentPayouts, setRecentPayouts] = useState<Payout[]>([]);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const [clientsRes, chargesRes, payoutsRes] = await Promise.all([
        clientsApi.list({ perPage: 1 }).catch(() => ({ data: { data: { total: 0, clients: [] } } })),
        chargesApi.list({ perPage: 5 }).catch(() => ({ data: { data: { total: 0, charges: [] } } })),
        payoutsApi.list({ perPage: 5 }).catch(() => ({ data: { data: { total: 0, payouts: [] } } })),
      ]);

      const activeRes = await clientsApi.list({ perPage: 1, status: 'ACTIVE' }).catch(() => ({ data: { data: { total: 0 } } }));

      const charges = chargesRes.data.data.charges || [];
      const payouts = payoutsRes.data.data.payouts || [];

      setStats({
        totalClients: clientsRes.data.data.total || 0,
        activeClients: activeRes.data.data.total || 0,
        totalCharges: chargesRes.data.data.total || 0,
        chargesAmount: charges.reduce((sum: number, c: Charge) => sum + (c.status === 'PAID' ? c.amount : 0), 0),
        totalPayouts: payoutsRes.data.data.total || 0,
        payoutsAmount: payouts.reduce((sum: number, p: Payout) => sum + (p.status === 'SUCCESS' ? p.amount : 0), 0),
      });

      setRecentCharges(charges);
      setRecentPayouts(payouts);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchDashboard(); }, []);

  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Bom dia' : now.getHours() < 18 ? 'Boa tarde' : 'Boa noite';

  const kpis = [
    {
      label: 'Clientes ativos',
      value: loading ? '—' : stats.activeClients.toString(),
      sub: `${stats.totalClients} total`,
      icon: Users,
      color: 'text-indigo-600 dark:text-indigo-400',
      bg: 'bg-indigo-50 dark:bg-indigo-500/10',
    },
    {
      label: 'Volume cobranças',
      value: loading ? '—' : formatBRL(stats.chargesAmount),
      sub: `${stats.totalCharges} cobranças`,
      icon: ArrowDownToLine,
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-50 dark:bg-emerald-500/10',
    },
    {
      label: 'Volume payouts',
      value: loading ? '—' : formatBRL(stats.payoutsAmount),
      sub: `${stats.totalPayouts} payouts`,
      icon: ArrowUpFromLine,
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-50 dark:bg-amber-500/10',
    },
    {
      label: 'Volume total',
      value: loading ? '—' : formatBRL(stats.chargesAmount + stats.payoutsAmount),
      sub: 'processado',
      icon: Wallet,
      color: 'text-violet-600 dark:text-violet-400',
      bg: 'bg-violet-50 dark:bg-violet-500/10',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            {greeting}, {user?.name?.split(' ')[0] || 'Administrador'}
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">Visão geral da plataforma Vortex Pay.</p>
        </div>
        <button
          onClick={fetchDashboard}
          className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Atualizar
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">{kpi.label}</span>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${kpi.bg}`}>
                <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
              </div>
            </div>
            <div className="text-[22px] font-bold text-slate-900 dark:text-white tracking-tight">
              {loading ? (
                <div className="h-7 w-24 bg-slate-100 dark:bg-slate-800 animate-pulse rounded" />
              ) : kpi.value}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Charges */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-[14px] font-semibold text-slate-900 dark:text-white">Cobranças recentes</h2>
            <button onClick={() => navigate('/charges')} className="text-[12px] text-indigo-600 dark:text-indigo-400 font-medium hover:underline flex items-center gap-0.5">
              Ver todas <ChevronRight className="w-3 h-3" />
            </button>
          </div>
          {recentCharges.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentCharges.slice(0, 5).map((charge) => (
                <div key={charge.id} className="flex items-center justify-between px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-slate-800 dark:text-slate-200 truncate">
                      {charge.description || `Cobrança ${charge.id.slice(0, 8)}`}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{formatDate(charge.created_at || charge.createdAt || '')}</p>
                  </div>
                  <div className="flex items-center gap-3 ml-3">
                    <StatusBadge status={charge.status} />
                    <span className="text-[13px] font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      {formatBRL(charge.amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-4 py-12 text-center">
              <ArrowDownToLine className="w-8 h-8 text-slate-200 dark:text-slate-700 mx-auto mb-2" />
              <p className="text-[13px] font-medium text-slate-500">Nenhuma cobrança registrada</p>
              <button onClick={() => navigate('/charges')} className="text-[12px] text-indigo-600 font-medium mt-1.5 hover:underline">
                Criar primeira cobrança
              </button>
            </div>
          )}
        </div>

        {/* Recent Payouts */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-[14px] font-semibold text-slate-900 dark:text-white">Payouts recentes</h2>
            <button onClick={() => navigate('/payouts')} className="text-[12px] text-indigo-600 dark:text-indigo-400 font-medium hover:underline flex items-center gap-0.5">
              Ver todos <ChevronRight className="w-3 h-3" />
            </button>
          </div>
          {recentPayouts.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentPayouts.slice(0, 5).map((payout) => (
                <div key={payout.id} className="flex items-center justify-between px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-slate-800 dark:text-slate-200 truncate">
                      {payout.pix_key || payout.pixKey || `Payout ${payout.id.slice(0, 8)}`}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{formatDate(payout.created_at || payout.createdAt || '')}</p>
                  </div>
                  <div className="flex items-center gap-3 ml-3">
                    <StatusBadge status={payout.status} />
                    <span className="text-[13px] font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      {formatBRL(payout.amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-4 py-12 text-center">
              <ArrowUpFromLine className="w-8 h-8 text-slate-200 dark:text-slate-700 mx-auto mb-2" />
              <p className="text-[13px] font-medium text-slate-500">Nenhum payout registrado</p>
              <button onClick={() => navigate('/payouts')} className="text-[12px] text-indigo-600 font-medium mt-1.5 hover:underline">
                Solicitar primeiro payout
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
