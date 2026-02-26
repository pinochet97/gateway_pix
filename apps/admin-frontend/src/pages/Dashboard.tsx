import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { clientsApi, chargesApi, payoutsApi, formatBRL, formatDate } from '../services/api';
import {
  ArrowDownToLine, ArrowUpFromLine, Users,
  CheckCircle2, Clock, XCircle, AlertTriangle,
  Wallet, ChevronRight, RefreshCw, TrendingUp,
  Zap,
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
  const config: Record<string, { className: string; icon: React.ReactNode }> = {
    PAID: { className: 'badge-success', icon: <CheckCircle2 className="w-3 h-3" /> },
    CREATED: { className: 'badge-warning', icon: <Clock className="w-3 h-3" /> },
    PENDING: { className: 'badge-warning', icon: <Clock className="w-3 h-3" /> },
    PROCESSING: { className: 'badge-info', icon: <Clock className="w-3 h-3" /> },
    COMPLETED: { className: 'badge-success', icon: <CheckCircle2 className="w-3 h-3" /> },
    SUCCESS: { className: 'badge-success', icon: <CheckCircle2 className="w-3 h-3" /> },
    FAILED: { className: 'badge-danger', icon: <XCircle className="w-3 h-3" /> },
    EXPIRED: { className: 'badge-neutral', icon: <AlertTriangle className="w-3 h-3" /> },
  };
  const c = config[status] || config.CREATED;
  return (
    <span className={`badge ${c.className}`}>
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
    totalClients: 0, activeClients: 0,
    totalCharges: 0, chargesAmount: 0,
    totalPayouts: 0, payoutsAmount: 0,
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
      value: loading ? '...' : stats.activeClients.toString(),
      sub: `${stats.totalClients} total`,
      icon: Users,
      gradient: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
      shadowColor: 'rgba(99, 102, 241, 0.3)',
    },
    {
      label: 'Volume cobranças',
      value: loading ? '...' : formatBRL(stats.chargesAmount),
      sub: `${stats.totalCharges} cobranças`,
      icon: ArrowDownToLine,
      gradient: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)',
      shadowColor: 'rgba(16, 185, 129, 0.3)',
    },
    {
      label: 'Volume payouts',
      value: loading ? '...' : formatBRL(stats.payoutsAmount),
      sub: `${stats.totalPayouts} payouts`,
      icon: ArrowUpFromLine,
      gradient: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)',
      shadowColor: 'rgba(245, 158, 11, 0.3)',
    },
    {
      label: 'Volume total',
      value: loading ? '...' : formatBRL(stats.chargesAmount + stats.payoutsAmount),
      sub: 'processado',
      icon: Wallet,
      gradient: 'linear-gradient(135deg, #e11d48 0%, #fb7185 100%)',
      shadowColor: 'rgba(225, 29, 72, 0.3)',
    },
  ];

  return (
    <div className="space-y-6 page-enter">
      {/* Hero Header */}
      <div className="rounded-2xl p-6 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)' }}
      >
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-64 h-64 opacity-10 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #818cf8 0%, transparent 70%)' }}
        />
        <div className="absolute bottom-0 left-1/3 w-48 h-48 opacity-10 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #a78bfa 0%, transparent 70%)' }}
        />

        <div className="flex items-center justify-between relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Zap className="w-5 h-5 text-indigo-300" />
              <span className="text-indigo-300 text-[12px] font-semibold tracking-wider uppercase">Vortex Pay Admin</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              {greeting}, {user?.name?.split(' ')[0] || 'Administrador'}
            </h1>
            <p className="text-indigo-300 text-[14px] mt-1">Visão geral da plataforma em tempo real.</p>
          </div>
          <button
            onClick={fetchDashboard}
            className="flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl transition-all duration-300 backdrop-blur-sm"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Atualizar
          </button>
        </div>
      </div>

      {/* KPI Cards - Gradient */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, index) => (
          <div
            key={kpi.label}
            className="gradient-card animate-fade-in-up"
            style={{
              background: kpi.gradient,
              boxShadow: `0 8px 32px ${kpi.shadowColor}`,
              animationDelay: `${index * 0.1}s`,
              opacity: 0,
            }}
          >
            <div className="flex items-center justify-between mb-4 relative z-10">
              <span className="text-[12px] font-semibold text-white/80 uppercase tracking-wider">{kpi.label}</span>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/20 backdrop-blur-sm">
                <kpi.icon className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="relative z-10">
              <div className="text-[28px] font-extrabold text-white tracking-tight counter-value">
                {loading ? (
                  <div className="h-8 w-28 rounded-lg skeleton" style={{ background: 'rgba(255,255,255,0.2)' }} />
                ) : kpi.value}
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <TrendingUp className="w-3 h-3 text-white/70" />
                <p className="text-[12px] text-white/70 font-medium">{kpi.sub}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Charges */}
        <div className="glass-card overflow-hidden animate-fade-in-up" style={{ animationDelay: '0.3s', opacity: 0 }}>
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)' }}
              >
                <ArrowDownToLine className="w-4 h-4 text-white" />
              </div>
              <h2 className="text-[15px] font-bold text-slate-900">Cobranças recentes</h2>
            </div>
            <button onClick={() => navigate('/charges')} className="text-[12px] font-semibold flex items-center gap-1 px-3 py-1.5 rounded-lg transition-all duration-200 hover:bg-indigo-50"
              style={{ color: '#6366f1' }}
            >
              Ver todas <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentCharges.length > 0 ? (
            <div className="divide-y divide-slate-50">
              {recentCharges.slice(0, 5).map((charge, i) => (
                <div key={charge.id}
                  className="flex items-center justify-between px-5 py-3.5 hover:bg-indigo-50/30 transition-all duration-200 cursor-pointer animate-fade-in-left"
                  style={{ animationDelay: `${0.4 + i * 0.05}s`, opacity: 0 }}
                  onClick={() => navigate('/charges')}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold text-slate-800 truncate">
                      {charge.description || `Cobrança ${charge.id.slice(0, 8)}`}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{formatDate(charge.created_at || charge.createdAt || '')}</p>
                  </div>
                  <div className="flex items-center gap-3 ml-3">
                    <StatusBadge status={charge.status} />
                    <span className="text-[14px] font-bold text-slate-900 whitespace-nowrap tabular-nums">
                      {formatBRL(charge.amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-5 py-14 text-center">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3"
                style={{ background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)' }}
              >
                <ArrowDownToLine className="w-6 h-6 text-indigo-400" />
              </div>
              <p className="text-[14px] font-semibold text-slate-700">Nenhuma cobrança registrada</p>
              <p className="text-[12px] text-slate-400 mt-1">As cobranças aparecerão aqui quando forem criadas.</p>
              <button onClick={() => navigate('/charges')}
                className="mt-3 px-4 py-2 text-[12px] font-semibold text-white rounded-lg transition-all duration-200"
                style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' }}
              >
                Criar primeira cobrança
              </button>
            </div>
          )}
        </div>

        {/* Recent Payouts */}
        <div className="glass-card overflow-hidden animate-fade-in-up" style={{ animationDelay: '0.35s', opacity: 0 }}>
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)' }}
              >
                <ArrowUpFromLine className="w-4 h-4 text-white" />
              </div>
              <h2 className="text-[15px] font-bold text-slate-900">Payouts recentes</h2>
            </div>
            <button onClick={() => navigate('/payouts')} className="text-[12px] font-semibold flex items-center gap-1 px-3 py-1.5 rounded-lg transition-all duration-200 hover:bg-indigo-50"
              style={{ color: '#6366f1' }}
            >
              Ver todos <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentPayouts.length > 0 ? (
            <div className="divide-y divide-slate-50">
              {recentPayouts.slice(0, 5).map((payout, i) => (
                <div key={payout.id}
                  className="flex items-center justify-between px-5 py-3.5 hover:bg-indigo-50/30 transition-all duration-200 cursor-pointer animate-fade-in-left"
                  style={{ animationDelay: `${0.4 + i * 0.05}s`, opacity: 0 }}
                  onClick={() => navigate('/payouts')}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold text-slate-800 truncate">
                      {payout.pix_key || payout.pixKey || `Payout ${payout.id.slice(0, 8)}`}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{formatDate(payout.created_at || payout.createdAt || '')}</p>
                  </div>
                  <div className="flex items-center gap-3 ml-3">
                    <StatusBadge status={payout.status} />
                    <span className="text-[14px] font-bold text-slate-900 whitespace-nowrap tabular-nums">
                      {formatBRL(payout.amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-5 py-14 text-center">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3"
                style={{ background: 'linear-gradient(135deg, #fef9c3 0%, #fde68a 100%)' }}
              >
                <ArrowUpFromLine className="w-6 h-6 text-amber-500" />
              </div>
              <p className="text-[14px] font-semibold text-slate-700">Nenhum payout registrado</p>
              <p className="text-[12px] text-slate-400 mt-1">Os payouts aparecerão aqui quando forem solicitados.</p>
              <button onClick={() => navigate('/payouts')}
                className="mt-3 px-4 py-2 text-[12px] font-semibold text-white rounded-lg transition-all duration-200"
                style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)' }}
              >
                Solicitar primeiro payout
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
