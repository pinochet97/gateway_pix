import { useEffect, useState } from 'react';
import { getMyPayouts, createMyPayout, getMyBalance } from '../services/api';
import { useToast } from '../components/Layout';
import {
  ArrowUpRight,
  Search,
  Filter,
  X,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Hourglass,
  Copy,
  Check,
  Eye,
  RefreshCw,
  ChevronDown,
  Wallet,
  Send,
} from 'lucide-react';

function formatBRL(cents: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const statusConfig: Record<string, { icon: any; color: string; bg: string; label: string; border: string }> = {
  COMPLETED: { icon: CheckCircle2, color: 'text-emerald-700', bg: 'bg-emerald-50', label: 'Concluído', border: 'border-emerald-200' },
  PAID: { icon: CheckCircle2, color: 'text-emerald-700', bg: 'bg-emerald-50', label: 'Pago', border: 'border-emerald-200' },
  PENDING: { icon: Hourglass, color: 'text-amber-700', bg: 'bg-amber-50', label: 'Pendente', border: 'border-amber-200' },
  CREATED: { icon: Clock, color: 'text-blue-700', bg: 'bg-blue-50', label: 'Criado', border: 'border-blue-200' },
  PROCESSING: { icon: Clock, color: 'text-blue-700', bg: 'bg-blue-50', label: 'Processando', border: 'border-blue-200' },
  FAILED: { icon: AlertCircle, color: 'text-red-700', bg: 'bg-red-50', label: 'Falhou', border: 'border-red-200' },
  CANCELLED: { icon: XCircle, color: 'text-red-700', bg: 'bg-red-50', label: 'Cancelado', border: 'border-red-200' },
};

const pixKeyTypes = [
  { value: 'CPF', label: 'CPF' },
  { value: 'CNPJ', label: 'CNPJ' },
  { value: 'EMAIL', label: 'E-mail' },
  { value: 'PHONE', label: 'Telefone' },
  { value: 'EVP', label: 'Chave Aleatória' },
];

function SkeletonTable() {
  return (
    <div className="divide-y divide-slate-50">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center gap-3 sm:gap-4 px-4 sm:px-6 py-3 sm:py-5">
          <div className="skeleton w-10 h-10 rounded-xl flex-shrink-0" />
          <div className="flex-1">
            <div className="skeleton h-4 w-48 mb-2" />
            <div className="skeleton h-3 w-32" />
          </div>
          <div className="skeleton h-6 w-20 rounded-full" />
          <div className="skeleton h-5 w-24" />
        </div>
      ))}
    </div>
  );
}

export default function Payouts() {
  const [payouts, setPayouts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [showDetail, setShowDetail] = useState<any>(null);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showFilters, setShowFilters] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [balance, setBalance] = useState<number>(0);
  const { addToast } = useToast();

  const [form, setForm] = useState({ amount: '', pix_key: '', pix_key_type: 'CPF', description: '' });

  const load = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [pRes, bRes] = await Promise.all([
        getMyPayouts({ limit: 100 }),
        getMyBalance().catch(() => ({ data: { data: { available: 0 } } })),
      ]);
      setPayouts(Array.isArray(pRes.data.data) ? pRes.data.data : []);
      setBalance(bRes.data.data?.available || 0);
    } catch {
      setPayouts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    const amountCents = Math.round(parseFloat(form.amount.replace(',', '.')) * 100);
    if (!amountCents || amountCents <= 0) {
      addToast('error', 'Informe um valor válido');
      return;
    }
    if (!form.pix_key.trim()) {
      addToast('error', 'Informe a chave Pix do destinatário');
      return;
    }
    if (amountCents > balance) {
      addToast('error', 'Saldo insuficiente para esta transferência');
      return;
    }
    setCreating(true);
    try {
      await createMyPayout({
        amount: amountCents,
        pix_key: form.pix_key,
        pix_key_type: form.pix_key_type,
        description: form.description || undefined,
      });
      addToast('success', 'Payout criado com sucesso!');
      setShowCreate(false);
      setForm({ amount: '', pix_key: '', pix_key_type: 'CPF', description: '' });
      load(true);
    } catch (err: any) {
      addToast('error', err.response?.data?.error?.message || 'Erro ao criar payout');
    } finally {
      setCreating(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    addToast('success', 'Copiado!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filtered = payouts.filter((p) => {
    const matchSearch = !search ||
      (p.description || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.pix_key || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.id || '').toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'ALL' || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const statusCounts = payouts.reduce((acc: any, p: any) => {
    acc[p.status] = (acc[p.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fade-in-up">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Payouts</h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5 sm:mt-1">Gerencie suas transferências Pix para terceiros</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="btn-secondary flex items-center gap-2 text-sm !px-4 !py-2.5"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <Send className="w-4 h-4" />
            Novo Payout
          </button>
        </div>
      </div>

      {/* Balance info */}
      <div className="info-card animate-fade-in-up stagger-1">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
            <Wallet className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">Saldo disponível para saque</p>
            <p className="text-lg font-extrabold text-indigo-900">{formatBRL(balance)}</p>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3 animate-fade-in-up stagger-2">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por chave Pix, descrição ou ID..."
            className="input-premium !pl-11"
          />
        </div>
        <div className="relative">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`btn-secondary flex items-center gap-2 text-sm !px-4 !py-3 ${statusFilter !== 'ALL' ? '!border-indigo-300 !bg-indigo-50 !text-indigo-600' : ''}`}
          >
            <Filter className="w-4 h-4" />
            {statusFilter === 'ALL' ? 'Filtrar' : statusConfig[statusFilter]?.label}
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          {showFilters && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowFilters(false)} />
              <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl border border-slate-200 shadow-xl z-20 py-2 animate-slide-down">
                <button
                  onClick={() => { setStatusFilter('ALL'); setShowFilters(false); }}
                  className={`w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 transition-colors ${statusFilter === 'ALL' ? 'font-semibold text-indigo-600' : 'text-slate-700'}`}
                >
                  Todos ({payouts.length})
                </button>
                {Object.entries(statusConfig).map(([key, cfg]) => {
                  const count = statusCounts[key] || 0;
                  if (count === 0) return null;
                  return (
                    <button
                      key={key}
                      onClick={() => { setStatusFilter(key); setShowFilters(false); }}
                      className={`w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 transition-colors flex items-center justify-between ${statusFilter === key ? 'font-semibold text-indigo-600' : 'text-slate-700'}`}
                    >
                      <span className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${cfg.bg} ${cfg.border} border`} />
                        {cfg.label}
                      </span>
                      <span className="text-xs text-slate-400">{count}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden animate-fade-in-up stagger-3">
        {loading ? (
          <SkeletonTable />
        ) : filtered.length === 0 ? (
          <div className="empty-state py-16">
            <div className="empty-state-icon">
              <ArrowUpRight className="w-7 h-7 text-indigo-400" />
            </div>
            {payouts.length === 0 ? (
              <>
                <p className="text-base font-bold text-slate-800 mb-1">Nenhum payout realizado</p>
                <p className="text-sm text-slate-400 mb-5 max-w-sm">
                  Transfira valores do seu saldo para qualquer chave Pix de forma rápida e segura.
                </p>
                <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2 text-sm">
                  <Send className="w-4 h-4" /> Criar Payout
                </button>
              </>
            ) : (
              <>
                <p className="text-base font-bold text-slate-800 mb-1">Nenhum resultado encontrado</p>
                <p className="text-sm text-slate-400 mb-4">Tente ajustar os filtros ou termos de busca</p>
                <button onClick={() => { setSearch(''); setStatusFilter('ALL'); }} className="btn-secondary text-sm">
                  Limpar filtros
                </button>
              </>
            )}
          </div>
        ) : (
          <>
            <div className="hidden md:grid grid-cols-12 gap-3 sm:gap-4 px-4 sm:px-6 py-3 sm:py-3.5 bg-slate-50/80 border-b border-slate-100">
              <div className="col-span-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">Destinatário</div>
              <div className="col-span-2 text-[11px] font-bold text-slate-500 uppercase tracking-wider">Valor</div>
              <div className="col-span-2 text-[11px] font-bold text-slate-500 uppercase tracking-wider">Status</div>
              <div className="col-span-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">Data</div>
              <div className="col-span-2 text-[11px] font-bold text-slate-500 uppercase tracking-wider text-right">Ações</div>
            </div>
            <div className="divide-y divide-slate-50">
              {filtered.map((p: any) => {
                const st = statusConfig[p.status] || statusConfig.PENDING;
                const StIcon = st.icon;
                return (
                  <div key={p.id} className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 sm:gap-4 px-4 sm:px-6 py-3 sm:py-4 hover:bg-slate-50/50 transition-colors items-center">
                    <div className="col-span-3 flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${st.bg}`}>
                        <ArrowUpRight className={`w-4 h-4 ${st.color}`} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800 truncate">{p.pix_key || 'Chave Pix'}</p>
                        <p className="text-[11px] text-slate-400">{p.pix_key_type || 'PIX'} · #{p.id?.slice(-6)}</p>
                      </div>
                    </div>
                    <div className="col-span-2">
                      <p className="text-sm font-bold text-red-600">-{formatBRL(p.amount)}</p>
                    </div>
                    <div className="col-span-2">
                      <span className={`badge ${st.bg} ${st.color} border ${st.border}`}>
                        <StIcon className="w-3 h-3" />
                        {st.label}
                      </span>
                    </div>
                    <div className="col-span-3">
                      <p className="text-sm text-slate-500">{formatDate(p.created_at)}</p>
                    </div>
                    <div className="col-span-2 flex items-center justify-end gap-2">
                      <button
                        onClick={() => setShowDetail(p)}
                        className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                        title="Ver detalhes"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => copyToClipboard(p.id, p.id)}
                        className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                        title="Copiar ID"
                      >
                        {copiedId === p.id ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="px-4 sm:px-6 py-3 sm:py-3.5 border-t border-slate-100 bg-slate-50/50">
              <p className="text-xs text-slate-400">
                Mostrando {filtered.length} de {payouts.length} payouts
              </p>
            </div>
          </>
        )}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 modal-overlay">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl modal-content">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Novo Payout</h3>
                <p className="text-xs text-slate-400 mt-0.5">Transfira para qualquer chave Pix</p>
              </div>
              <button onClick={() => setShowCreate(false)} className="p-2 rounded-xl hover:bg-slate-100 transition-colors">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div className="info-card !bg-indigo-50/50">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-indigo-600">Saldo disponível</span>
                  <span className="text-sm font-extrabold text-indigo-900">{formatBRL(balance)}</span>
                </div>
              </div>
              <div>
                <label className="block text-[12px] font-bold text-slate-600 mb-2 uppercase tracking-wider">Valor (R$)</label>
                <input
                  type="text"
                  value={form.amount}
                  onChange={(e) => {
                    const v = e.target.value.replace(/[^0-9,\.]/g, '');
                    setForm({ ...form, amount: v });
                  }}
                  placeholder="0,00"
                  className="input-premium text-2xl font-bold text-center"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-[12px] font-bold text-slate-600 mb-2 uppercase tracking-wider">Tipo de Chave Pix</label>
                <div className="grid grid-cols-3 gap-2">
                  {pixKeyTypes.map((t) => (
                    <button
                      key={t.value}
                      onClick={() => setForm({ ...form, pix_key_type: t.value })}
                      className={`py-2.5 rounded-xl text-xs font-semibold border transition-all duration-200 ${
                        form.pix_key_type === t.value
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[12px] font-bold text-slate-600 mb-2 uppercase tracking-wider">Chave Pix</label>
                <input
                  type="text"
                  value={form.pix_key}
                  onChange={(e) => setForm({ ...form, pix_key: e.target.value })}
                  placeholder={form.pix_key_type === 'EMAIL' ? 'email@exemplo.com' : form.pix_key_type === 'PHONE' ? '+5511999999999' : 'Informe a chave'}
                  className="input-premium"
                />
              </div>
              <div>
                <label className="block text-[12px] font-bold text-slate-600 mb-2 uppercase tracking-wider">Descrição (opcional)</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Ex: Pagamento fornecedor"
                  className="input-premium"
                />
              </div>
            </div>
            <div className="p-6 border-t border-slate-100 flex gap-3">
              <button onClick={() => setShowCreate(false)} className="btn-secondary flex-1">
                Cancelar
              </button>
              <button
                onClick={handleCreate}
                disabled={creating}
                className="btn-primary flex-1 flex items-center justify-center gap-2"
              >
                {creating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Enviar Payout
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetail && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 modal-overlay" onClick={() => setShowDetail(null)}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Detalhes do Payout</h3>
              <button onClick={() => setShowDetail(null)} className="p-2 rounded-xl hover:bg-slate-100 transition-colors">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div className="text-center py-4">
                <p className="text-3xl font-extrabold text-red-600">-{formatBRL(showDetail.amount)}</p>
                <div className="mt-3">
                  {(() => {
                    const st = statusConfig[showDetail.status] || statusConfig.PENDING;
                    const StIcon = st.icon;
                    return (
                      <span className={`badge ${st.bg} ${st.color} border ${st.border} text-sm`}>
                        <StIcon className="w-3.5 h-3.5" />
                        {st.label}
                      </span>
                    );
                  })()}
                </div>
              </div>
              <div className="space-y-3">
                {[
                  { label: 'Chave Pix', value: showDetail.pix_key },
                  { label: 'Tipo', value: showDetail.pix_key_type },
                  ...(showDetail.description ? [{ label: 'Descrição', value: showDetail.description }] : []),
                  { label: 'ID', value: showDetail.id, mono: true },
                  { label: 'Criado em', value: formatDate(showDetail.created_at) },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{item.label}</span>
                    <span className={`text-sm text-slate-800 ${(item as any).mono ? 'font-mono text-xs' : 'font-medium'}`}>
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="p-6 border-t border-slate-100">
              <button
                onClick={() => copyToClipboard(showDetail.id, 'detail-id')}
                className="btn-secondary w-full flex items-center justify-center gap-2"
              >
                <Copy className="w-4 h-4" />
                Copiar ID do Payout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
