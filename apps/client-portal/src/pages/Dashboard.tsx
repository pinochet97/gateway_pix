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

function SkeletonBlock({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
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
    <div className="space-y-5 sm:space-y-6 lg:space-y-8">
      {/* Hero Header */}
      <div
        className="rounded-2xl p-5 sm:p-6 lg:p-8 text-white relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #4338ca 70%, #6366f1 100%)' }}
      >
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-40 h-40 sm:w-60 sm:h-60 rounded-full opacity-10" style={{ background: 'radial-gradient(circle, #a78bfa 0%, transparent 70%)', transform: 'translate(30%, -30%)' }} />
        <div className="absolute bottom-0 left-0 w-32 h-32 rounded-full opacity-[0.07]" style={{ background: 'radial-gradient(circle, #6366f1 0%, transparent 70%)', transform: 'translate(-20%, 20%)' }} />

        <div className="relative z-10">
          {/* Greeting */}
          <p className="text-indigo-200/60 text-xs sm:text-sm font-medium mb-1">
            {greeting()}, {user?.name?.split(' ')[0]}
          </p>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight">
            Visão Geral da Conta
          </h1>
          <p className="text-indigo-200/40 text-xs sm:text-sm mt-1 max-w-md hidden sm:block">
            Acompanhe seus recebimentos, cobranças e movimentações em tempo real.
          </p>

          {/* Action buttons */}
          <div className="flex gap-2 sm:gap-3 mt-4 sm:mt-5">
            <button
              onClick={() => navigate('/charges')}
              className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2 sm:py-2.5 bg-white/15 hover:bg-white/25 active:bg-white/30 rounded-lg sm:rounded-xl text-xs sm:text-sm font-semibold text-white transition-all duration-200"
            >
              <Receipt className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              Nova Cobrança
            </button>
            <button
              onClick={() => navigate('/statement')}
              className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2 sm:py-2.5 bg-white/[0.08] hover:bg-white/15 active:bg-white/20 rounded-lg sm:rounded-xl text-xs sm:text-sm font-medium text-white/70 transition-all duration-200"
            >
              <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              Ver Extrato
            </button>
          </div>

          {/* Balance cards inside hero */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 sm:mt-6">
            {loading ? (
              [1, 2, 3].map((i) => (
                <div key={i} className="rounded-xl p-4 bg-white/[0.08]">
                  <SkeletonBlock className="h-3 w-16 mb-2.5 !bg-white/20" />
                  <SkeletonBlock className="h-6 w-28 !bg-white/20" />
                </div>
              ))
            ) : (
              <>
                <div className="rounded-xl p-4 bg-white/[0.08] hover:bg-white/[0.12] transition-colors">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <Wallet className="w-3.5 h-3.5 text-emerald-300" />
                    <p className="text-[10px] sm:text-xs font-semibold text-indigo-200/60 uppercase tracking-wider">Disponível</p>
                  </div>
                  <p className="text-lg sm:text-xl lg:text-2xl font-extrabold text-white">{formatBRL(balance?.available || 0)}</p>
                  <p className="text-[10px] text-emerald-300/60 mt-0.5 font-medium">Pronto para saque</p>
                </div>
                <div className="rounded-xl p-4 bg-white/[0.08] hover:bg-white/[0.12] transition-colors">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-300" />
                    <p className="text-[10px] sm:text-xs font-semibold text-indigo-200/60 uppercase tracking-wider">Pendente</p>
                  </div>
                  <p className="text-lg sm:text-xl lg:text-2xl font-extrabold text-white">{formatBRL(balance?.pending || 0)}</p>
                  <p className="text-[10px] text-amber-300/60 mt-0.5 font-medium">Em processamento</p>
                </div>
                <div className="rounded-xl p-4 bg-white/[0.08] hover:bg-white/[0.12] transition-colors">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-indigo-300" />
                    <p className="text-[10px] sm:text-xs font-semibold text-indigo-200/60 uppercase tracking-wider">Total</p>
                  </div>
                  <p className="text-lg sm:text-xl lg:text-2xl font-extrabold text-white">{formatBRL(balance?.total || 0)}</p>
                  <p className="text-[10px] text-indigo-300/60 mt-0.5 font-medium">Saldo consolidado</p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {loading ? (
          [1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-sm">
              <SkeletonBlock className="h-3 w-16 mb-3" />
              <SkeletonBlock className="h-7 w-12 mb-1.5" />
              <SkeletonBlock className="h-2.5 w-20" />
            </div>
          ))
        ) : (
          <>
            <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2 sm:mb-3">
                <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Cobranças</p>
                <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
                  <Receipt className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-extrabold text-slate-900">{chargeStats.total}</p>
              <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">{chargeStats.paid} pagas, {chargeStats.pending} pendentes</p>
            </div>
            <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2 sm:mb-3">
                <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Payouts</p>
                <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
                  <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-extrabold text-slate-900">{payouts.length}</p>
              <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">Transferências realizadas</p>
            </div>
            <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2 sm:mb-3">
                <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Conversão</p>
                <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}>
                  <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {chargeStats.total > 0 ? Math.round((chargeStats.paid / chargeStats.total) * 100) : 0}%
              </p>
              <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">Cobranças pagas / total</p>
            </div>
            <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-2 sm:mb-3">
                <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">Movimentações</p>
                <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #ec4899, #be185d)' }}>
                  <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-extrabold text-slate-900">{recentActivity.length}</p>
              <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">Últimas transações</p>
            </div>
          </>
        )}
      </div>

      {/* Two column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Recent charges */}
        <div className="bg-white rounded-xl sm:rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100">
            <div>
              <h3 className="text-sm sm:text-[15px] font-bold text-slate-900">Cobranças Recentes</h3>
              <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">Últimas 5 cobranças criadas</p>
            </div>
            <button
              onClick={() => navigate('/charges')}
              className="flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-indigo-500 hover:text-indigo-600 transition-colors"
            >
              Ver todas <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </button>
          </div>
          {loading ? (
            <div className="divide-y divide-slate-50">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 px-4 sm:px-6 py-3 sm:py-4">
                  <SkeletonBlock className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex-shrink-0" />
                  <div className="flex-1">
                    <SkeletonBlock className="h-3.5 w-32 mb-1.5" />
                    <SkeletonBlock className="h-2.5 w-20" />
                  </div>
                  <SkeletonBlock className="h-4 w-20" />
                </div>
              ))}
            </div>
          ) : charges.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 sm:py-12 px-4 text-center">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center mb-3 sm:mb-4" style={{ background: 'linear-gradient(135deg, #eef2ff, #e0e7ff)' }}>
                <Receipt className="w-6 h-6 sm:w-7 sm:h-7 text-indigo-400" />
              </div>
              <p className="text-sm font-semibold text-slate-700 mb-1">Nenhuma cobrança ainda</p>
              <p className="text-xs text-slate-400 mb-4">Crie sua primeira cobrança para começar a receber</p>
              <button onClick={() => navigate('/charges')} className="btn-primary text-xs px-4 py-2">
                Criar Cobrança
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {charges.slice(0, 5).map((c: any) => {
                const st = statusConfig[c.status] || statusConfig.PENDING;
                const StIcon = st.icon;
                return (
                  <div key={c.id} className="flex items-center gap-3 px-4 sm:px-6 py-3 sm:py-4 hover:bg-slate-50/50 transition-colors">
                    <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 ${st.bg}`}>
                      <StIcon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${st.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] sm:text-sm font-semibold text-slate-800 truncate">{c.description || `Cobrança #${c.id?.slice(-6)}`}</p>
                      <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5">{formatDate(c.created_at)}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-[13px] sm:text-sm font-bold text-slate-900">{formatBRL(c.amount)}</p>
                      <span className={`inline-block text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full mt-0.5 ${st.bg} ${st.color}`}>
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
        <div className="bg-white rounded-xl sm:rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100">
            <div>
              <h3 className="text-sm sm:text-[15px] font-bold text-slate-900">Atividade Recente</h3>
              <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5">Últimas movimentações do extrato</p>
            </div>
            <button
              onClick={() => navigate('/statement')}
              className="flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-indigo-500 hover:text-indigo-600 transition-colors"
            >
              Ver extrato <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </button>
          </div>
          {loading ? (
            <div className="divide-y divide-slate-50">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 px-4 sm:px-6 py-3 sm:py-4">
                  <SkeletonBlock className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex-shrink-0" />
                  <div className="flex-1">
                    <SkeletonBlock className="h-3.5 w-32 mb-1.5" />
                    <SkeletonBlock className="h-2.5 w-20" />
                  </div>
                  <SkeletonBlock className="h-4 w-20" />
                </div>
              ))}
            </div>
          ) : recentActivity.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 sm:py-12 px-4 text-center">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center mb-3 sm:mb-4" style={{ background: 'linear-gradient(135deg, #eef2ff, #e0e7ff)' }}>
                <Zap className="w-6 h-6 sm:w-7 sm:h-7 text-indigo-400" />
              </div>
              <p className="text-sm font-semibold text-slate-700 mb-1">Sem movimentações</p>
              <p className="text-xs text-slate-400">As transações aparecerão aqui automaticamente</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {recentActivity.slice(0, 6).map((e: any, i: number) => (
                <div key={i} className="flex items-center gap-3 px-4 sm:px-6 py-3 sm:py-4 hover:bg-slate-50/50 transition-colors">
                  <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 ${e.type === 'CREDIT' ? 'bg-emerald-50' : 'bg-red-50'}`}>
                    {e.type === 'CREDIT'
                      ? <ArrowDownLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600" />
                      : <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-500" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] sm:text-sm font-semibold text-slate-800 truncate">{e.description || e.type}</p>
                    <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5">{formatDate(e.created_at)}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className={`text-[13px] sm:text-sm font-bold ${e.type === 'CREDIT' ? 'text-emerald-600' : 'text-red-500'}`}>
                      {e.type === 'CREDIT' ? '+' : '-'}{formatBRL(e.amount)}
                    </p>
                    <span className="text-[9px] sm:text-[10px] text-slate-400 font-medium">{e.status}</span>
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
