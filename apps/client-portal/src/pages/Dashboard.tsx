import { useEffect, useState } from 'react';
import { useClientAuth } from '../hooks/useClientAuth';
import { getMyBalance, getMyCharges, getMyPayouts, getMyStatement } from '../services/api';
import {
  Wallet,
  Clock,
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  Receipt,
  Zap,
  BarChart3,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Hourglass,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

function formatBRL(cents: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function SkeletonCard() {
  return (
    <div className="rounded-2xl p-6 bg-white border border-slate-100">
      <div className="skeleton h-4 w-24 mb-3" />
      <div className="skeleton h-8 w-36 mb-2" />
      <div className="skeleton h-3 w-20" />
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 px-6 py-4">
      <div className="skeleton w-10 h-10 rounded-xl flex-shrink-0" />
      <div className="flex-1">
        <div className="skeleton h-4 w-40 mb-2" />
        <div className="skeleton h-3 w-24" />
      </div>
      <div className="skeleton h-5 w-24" />
    </div>
  );
}

const statusConfig: Record<string, { icon: any; color: string; bg: string; label: string }> = {
  PAID: { icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', label: 'Pago' },
  COMPLETED: { icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', label: 'Concluído' },
  PENDING: { icon: Hourglass, color: 'text-amber-600', bg: 'bg-amber-50', label: 'Pendente' },
  CREATED: { icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50', label: 'Criada' },
  PROCESSING: { icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50', label: 'Processando' },
  EXPIRED: { icon: XCircle, color: 'text-slate-500', bg: 'bg-slate-50', label: 'Expirado' },
  CANCELLED: { icon: XCircle, color: 'text-red-600', bg: 'bg-red-50', label: 'Cancelado' },
  FAILED: { icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-50', label: 'Falhou' },
};

export default function Dashboard() {
  const { user } = useClientAuth();
  const navigate = useNavigate();
  const [balance, setBalance] = useState<any>(null);
  const [charges, setCharges] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getMyBalance().catch(() => ({ data: { data: { available: 0, pending: 0, total: 0 } } })),
      getMyCharges({ limit: 5 }).catch(() => ({ data: { data: [] } })),
      getMyPayouts({ limit: 5 }).catch(() => ({ data: { data: [] } })),
      getMyStatement({ limit: 8 }).catch(() => ({ data: { data: [] } })),
    ]).then(([bRes, cRes, pRes, sRes]) => {
      setBalance(bRes.data.data || { available: 0, pending: 0, total: 0 });
      const c = Array.isArray(cRes.data.data) ? cRes.data.data : [];
      const p = Array.isArray(pRes.data.data) ? pRes.data.data : [];
      setCharges(c);
      setPayouts(p);
      setRecentActivity(Array.isArray(sRes.data.data) ? sRes.data.data : []);
      setLoading(false);
    });
  }, []);

  const chargeStats = {
    total: charges.length,
    paid: charges.filter((c: any) => c.status === 'PAID').length,
    pending: charges.filter((c: any) => c.status === 'PENDING' || c.status === 'CREATED').length,
  };

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Bom dia';
    if (hour < 18) return 'Boa tarde';
    return 'Boa noite';
  };

  return (
    <div className="space-y-8">
      {/* Hero Header */}
      <div className="hero-section text-white animate-fade-in-up">
        <div className="relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <p className="text-indigo-200/70 text-sm font-medium mb-1">
                {greeting()}, {user?.name?.split(' ')[0]}
              </p>
              <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight">
                Visão Geral da Conta
              </h1>
              <p className="text-indigo-200/50 text-sm mt-2 max-w-md">
                Acompanhe seus recebimentos, cobranças e movimentações em tempo real.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => navigate('/charges')}
                className="flex items-center gap-2 px-5 py-2.5 bg-white/15 hover:bg-white/20 backdrop-blur-sm rounded-xl text-sm font-semibold text-white transition-all duration-200 border border-white/10"
              >
                <Receipt className="w-4 h-4" />
                Nova Cobrança
              </button>
              <button
                onClick={() => navigate('/statement')}
                className="flex items-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/15 backdrop-blur-sm rounded-xl text-sm font-medium text-white/80 transition-all duration-200 border border-white/5"
              >
                <BarChart3 className="w-4 h-4" />
                Ver Extrato
              </button>
            </div>
          </div>

          {/* Balance cards inside hero */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-xl p-5 bg-white/10 backdrop-blur-sm">
                  <div className="skeleton h-3 w-20 mb-3 !bg-white/20" />
                  <div className="skeleton h-7 w-32 !bg-white/20" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
              <div className="rounded-xl p-5 bg-white/10 backdrop-blur-sm border border-white/10 hover:bg-white/15 transition-all duration-200">
                <div className="flex items-center gap-2 mb-2">
                  <Wallet className="w-4 h-4 text-emerald-300" />
                  <p className="text-xs font-semibold text-indigo-200/70 uppercase tracking-wider">Disponível</p>
                </div>
                <p className="text-2xl font-extrabold text-white counter-value">{formatBRL(balance?.available || 0)}</p>
                <p className="text-[11px] text-emerald-300/70 mt-1 font-medium">Pronto para saque</p>
              </div>
              <div className="rounded-xl p-5 bg-white/10 backdrop-blur-sm border border-white/10 hover:bg-white/15 transition-all duration-200">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-amber-300" />
                  <p className="text-xs font-semibold text-indigo-200/70 uppercase tracking-wider">Pendente</p>
                </div>
                <p className="text-2xl font-extrabold text-white counter-value">{formatBRL(balance?.pending || 0)}</p>
                <p className="text-[11px] text-amber-300/70 mt-1 font-medium">Em processamento</p>
              </div>
              <div className="rounded-xl p-5 bg-white/10 backdrop-blur-sm border border-white/10 hover:bg-white/15 transition-all duration-200">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-4 h-4 text-indigo-300" />
                  <p className="text-xs font-semibold text-indigo-200/70 uppercase tracking-wider">Total</p>
                </div>
                <p className="text-2xl font-extrabold text-white counter-value">{formatBRL(balance?.total || 0)}</p>
                <p className="text-[11px] text-indigo-300/70 mt-1 font-medium">Saldo consolidado</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in-up stagger-2" style={{ opacity: 0 }}>
        {loading ? (
          [1, 2, 3, 4].map((i) => <SkeletonCard key={i} />)
        ) : (
          <>
            <div className="glass-card p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Cobranças</p>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--gradient-card-1)' }}>
                  <Receipt className="w-4 h-4 text-white" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900">{chargeStats.total}</p>
              <p className="text-xs text-slate-400 mt-1">{chargeStats.paid} pagas, {chargeStats.pending} pendentes</p>
            </div>
            <div className="glass-card p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Payouts</p>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--gradient-card-2)' }}>
                  <ArrowUpRight className="w-4 h-4 text-white" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900">{payouts.length}</p>
              <p className="text-xs text-slate-400 mt-1">Transferências realizadas</p>
            </div>
            <div className="glass-card p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Taxa de Conversão</p>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--gradient-card-3)' }}>
                  <TrendingUp className="w-4 h-4 text-white" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900">
                {chargeStats.total > 0 ? Math.round((chargeStats.paid / chargeStats.total) * 100) : 0}%
              </p>
              <p className="text-xs text-slate-400 mt-1">Cobranças pagas / total</p>
            </div>
            <div className="glass-card p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Movimentações</p>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--gradient-card-4)' }}>
                  <BarChart3 className="w-4 h-4 text-white" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900">{recentActivity.length}</p>
              <p className="text-xs text-slate-400 mt-1">Últimas transações</p>
            </div>
          </>
        )}
      </div>

      {/* Two column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent charges */}
        <div className="glass-card overflow-hidden animate-fade-in-up stagger-3" style={{ opacity: 0 }}>
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
            <div>
              <h3 className="text-[15px] font-bold text-slate-900">Cobranças Recentes</h3>
              <p className="text-xs text-slate-400 mt-0.5">Últimas 5 cobranças criadas</p>
            </div>
            <button
              onClick={() => navigate('/charges')}
              className="flex items-center gap-1.5 text-xs font-semibold text-indigo-500 hover:text-indigo-600 transition-colors"
            >
              Ver todas <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {loading ? (
            <div className="divide-y divide-slate-50">
              {[1, 2, 3].map((i) => <SkeletonRow key={i} />)}
            </div>
          ) : charges.length === 0 ? (
            <div className="empty-state py-12">
              <div className="empty-state-icon">
                <Receipt className="w-7 h-7 text-indigo-400" />
              </div>
              <p className="text-sm font-semibold text-slate-700 mb-1">Nenhuma cobrança ainda</p>
              <p className="text-xs text-slate-400 mb-4">Crie sua primeira cobrança para começar a receber</p>
              <button
                onClick={() => navigate('/charges')}
                className="btn-primary text-xs px-4 py-2"
              >
                Criar Cobrança
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {charges.slice(0, 5).map((c: any) => {
                const st = statusConfig[c.status] || statusConfig.PENDING;
                const StIcon = st.icon;
                return (
                  <div key={c.id} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50/50 transition-colors">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${st.bg}`}>
                      <StIcon className={`w-4 h-4 ${st.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">{c.description || `Cobrança #${c.id?.slice(-6)}`}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{formatDate(c.created_at)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900">{formatBRL(c.amount)}</p>
                      <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 ${st.bg} ${st.color}`}>
                        {st.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent activity */}
        <div className="glass-card overflow-hidden animate-fade-in-up stagger-4" style={{ opacity: 0 }}>
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
            <div>
              <h3 className="text-[15px] font-bold text-slate-900">Atividade Recente</h3>
              <p className="text-xs text-slate-400 mt-0.5">Últimas movimentações do extrato</p>
            </div>
            <button
              onClick={() => navigate('/statement')}
              className="flex items-center gap-1.5 text-xs font-semibold text-indigo-500 hover:text-indigo-600 transition-colors"
            >
              Ver extrato <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {loading ? (
            <div className="divide-y divide-slate-50">
              {[1, 2, 3].map((i) => <SkeletonRow key={i} />)}
            </div>
          ) : recentActivity.length === 0 ? (
            <div className="empty-state py-12">
              <div className="empty-state-icon">
                <Zap className="w-7 h-7 text-indigo-400" />
              </div>
              <p className="text-sm font-semibold text-slate-700 mb-1">Sem movimentações</p>
              <p className="text-xs text-slate-400">As transações aparecerão aqui automaticamente</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {recentActivity.slice(0, 6).map((e: any, i: number) => (
                <div key={i} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50/50 transition-colors">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${e.type === 'CREDIT' ? 'bg-emerald-50' : 'bg-red-50'}`}>
                    {e.type === 'CREDIT'
                      ? <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                      : <ArrowUpRight className="w-4 h-4 text-red-500" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{e.description || e.type}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{formatDate(e.created_at)}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${e.type === 'CREDIT' ? 'text-emerald-600' : 'text-red-500'}`}>
                      {e.type === 'CREDIT' ? '+' : '-'}{formatBRL(e.amount)}
                    </p>
                    <span className="text-[10px] text-slate-400 font-medium">{e.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
