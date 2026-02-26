import { useEffect, useState } from 'react';
import { getMyBalance, getMyStatement } from '../services/api';
import { useToast } from '../components/Layout';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Clock,
  TrendingUp,
  Search,
  Filter,
  RefreshCw,
  ChevronDown,
  Download,
  FileText,
  X,
} from 'lucide-react';

function formatBRL(cents: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}


function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 sm:gap-4 px-4 sm:px-6 py-3 sm:py-4">
      <div className="skeleton w-10 h-10 rounded-xl flex-shrink-0" />
      <div className="flex-1">
        <div className="skeleton h-4 w-40 mb-2" />
        <div className="skeleton h-3 w-24" />
      </div>
      <div className="skeleton h-5 w-24" />
    </div>
  );
}

export default function Statement() {
  const [balance, setBalance] = useState<any>({ available: 0, pending: 0, total: 0 });
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [showFilters, setShowFilters] = useState(false);
  const [showDetail, setShowDetail] = useState<any>(null);
  const { addToast } = useToast();

  const load = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [bRes, sRes] = await Promise.all([
        getMyBalance().catch(() => ({ data: { data: { available: 0, pending: 0, total: 0 } } })),
        getMyStatement({ limit: 200 }).catch(() => ({ data: { data: [] } })),
      ]);
      setBalance(bRes.data.data || { available: 0, pending: 0, total: 0 });
      setEntries(Array.isArray(sRes.data.data) ? sRes.data.data : []);
    } catch {
      setEntries([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const exportCSV = () => {
    const header = 'Data,Tipo,Descrição,Valor,Status\n';
    const rows = filtered.map((e) =>
      `${formatDate(e.created_at)},${e.type},${(e.description || e.type).replace(/,/g, ';')},${(e.amount / 100).toFixed(2)},${e.status}`
    ).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `extrato-vortexpay-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('success', 'Extrato exportado com sucesso!');
  };

  const filtered = entries.filter((e) => {
    const matchSearch = !search ||
      (e.description || '').toLowerCase().includes(search.toLowerCase()) ||
      (e.type || '').toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === 'ALL' || e.type === typeFilter;
    return matchSearch && matchType;
  });

  const totalCredits = entries.filter((e) => e.type === 'CREDIT').reduce((sum, e) => sum + (e.amount || 0), 0);
  const totalDebits = entries.filter((e) => e.type === 'DEBIT').reduce((sum, e) => sum + (e.amount || 0), 0);

  // Group entries by date
  const grouped = filtered.reduce((acc: Record<string, any[]>, e) => {
    const date = new Date(e.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
    if (!acc[date]) acc[date] = [];
    acc[date].push(e);
    return acc;
  }, {});

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fade-in-up">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Extrato</h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5 sm:mt-1">Acompanhe todas as movimentações da sua conta</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={exportCSV}
            disabled={entries.length === 0}
            className="btn-secondary flex items-center gap-2 text-sm !px-4 !py-2.5"
          >
            <Download className="w-4 h-4" />
            Exportar CSV
          </button>
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="btn-secondary flex items-center gap-2 text-sm !px-4 !py-2.5"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
        </div>
      </div>

      {/* Balance cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-card p-5">
              <div className="skeleton h-3 w-20 mb-3" />
              <div className="skeleton h-7 w-32" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-fade-in-up stagger-1">
          <div className="glass-card p-5 border-l-4 border-l-emerald-400">
            <div className="flex items-center gap-2 mb-2">
              <Wallet className="w-4 h-4 text-emerald-500" />
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Disponível</p>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-900">{formatBRL(balance.available)}</p>
            <p className="text-[11px] text-emerald-600 mt-1 font-medium">Pronto para saque</p>
          </div>
          <div className="glass-card p-5 border-l-4 border-l-amber-400">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-amber-500" />
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pendente</p>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-900">{formatBRL(balance.pending)}</p>
            <p className="text-[11px] text-amber-600 mt-1 font-medium">Em processamento</p>
          </div>
          <div className="glass-card p-5 border-l-4 border-l-indigo-400">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-indigo-500" />
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total</p>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-900">{formatBRL(balance.total)}</p>
            <p className="text-[11px] text-indigo-600 mt-1 font-medium">Saldo consolidado</p>
          </div>
        </div>
      )}

      {/* Summary bar */}
      {!loading && entries.length > 0 && (
        <div className="flex flex-wrap gap-4 animate-fade-in-up stagger-2">
          <div className="flex items-center gap-2 px-4 py-2.5 bg-emerald-50 rounded-xl border border-emerald-100">
            <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-semibold text-emerald-700">Entradas: {formatBRL(totalCredits)}</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2.5 bg-red-50 rounded-xl border border-red-100">
            <ArrowUpRight className="w-4 h-4 text-red-500" />
            <span className="text-xs font-semibold text-red-700">Saídas: {formatBRL(totalDebits)}</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2.5 bg-slate-50 rounded-xl border border-slate-100">
            <FileText className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-semibold text-slate-700">{entries.length} movimentações</span>
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3 animate-fade-in-up stagger-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por descrição..."
            className="input-premium !pl-11"
          />
        </div>
        <div className="relative">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`btn-secondary flex items-center gap-2 text-sm !px-4 !py-3 ${typeFilter !== 'ALL' ? '!border-indigo-300 !bg-indigo-50 !text-indigo-600' : ''}`}
          >
            <Filter className="w-4 h-4" />
            {typeFilter === 'ALL' ? 'Tipo' : typeFilter === 'CREDIT' ? 'Entradas' : 'Saídas'}
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          {showFilters && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowFilters(false)} />
              <div className="absolute right-0 top-full mt-2 w-44 bg-white rounded-xl border border-slate-200 shadow-xl z-20 py-2 animate-slide-down">
                {[
                  { key: 'ALL', label: 'Todas', count: entries.length },
                  { key: 'CREDIT', label: 'Entradas', count: entries.filter((e) => e.type === 'CREDIT').length },
                  { key: 'DEBIT', label: 'Saídas', count: entries.filter((e) => e.type === 'DEBIT').length },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => { setTypeFilter(opt.key); setShowFilters(false); }}
                    className={`w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 transition-colors flex items-center justify-between ${typeFilter === opt.key ? 'font-semibold text-indigo-600' : 'text-slate-700'}`}
                  >
                    {opt.label}
                    <span className="text-xs text-slate-400">{opt.count}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Statement entries grouped by date */}
      <div className="glass-card overflow-hidden animate-fade-in-up stagger-4">
        {loading ? (
          <div className="divide-y divide-slate-50">
            {[1, 2, 3, 4, 5, 6].map((i) => <SkeletonRow key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state py-16">
            <div className="empty-state-icon">
              <FileText className="w-7 h-7 text-indigo-400" />
            </div>
            {entries.length === 0 ? (
              <>
                <p className="text-base font-bold text-slate-800 mb-1">Nenhuma movimentação</p>
                <p className="text-sm text-slate-400 max-w-sm">
                  As transações aparecerão aqui automaticamente quando você receber pagamentos ou realizar transferências.
                </p>
              </>
            ) : (
              <>
                <p className="text-base font-bold text-slate-800 mb-1">Nenhum resultado encontrado</p>
                <p className="text-sm text-slate-400 mb-4">Tente ajustar os filtros ou termos de busca</p>
                <button onClick={() => { setSearch(''); setTypeFilter('ALL'); }} className="btn-secondary text-sm">
                  Limpar filtros
                </button>
              </>
            )}
          </div>
        ) : (
          <div>
            {Object.entries(grouped).map(([date, items]) => (
              <div key={date}>
                <div className="px-6 py-3 bg-slate-50/80 border-b border-t border-slate-100 first:border-t-0">
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{date}</p>
                </div>
                <div className="divide-y divide-slate-50">
                  {items.map((e: any, i: number) => (
                    <div
                      key={i}
                      onClick={() => setShowDetail(e)}
                      className="flex items-center gap-3 sm:gap-4 px-4 sm:px-6 py-3 sm:py-4 hover:bg-slate-50/50 transition-colors cursor-pointer"
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        e.type === 'CREDIT' ? 'bg-emerald-50' : 'bg-red-50'
                      }`}>
                        {e.type === 'CREDIT'
                          ? <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                          : <ArrowUpRight className="w-4 h-4 text-red-500" />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-800 truncate">{e.description || (e.type === 'CREDIT' ? 'Recebimento' : 'Transferência')}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {new Date(e.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          {e.status && e.status !== 'COMPLETED' && (
                            <span className="ml-2 text-amber-500 font-medium">{e.status}</span>
                          )}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-bold ${e.type === 'CREDIT' ? 'text-emerald-600' : 'text-red-500'}`}>
                          {e.type === 'CREDIT' ? '+' : '-'}{formatBRL(e.amount)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <div className="px-4 sm:px-6 py-3 sm:py-3.5 border-t border-slate-100 bg-slate-50/50">
              <p className="text-xs text-slate-400">
                Mostrando {filtered.length} de {entries.length} movimentações
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {showDetail && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 modal-overlay" onClick={() => setShowDetail(null)}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Detalhes da Transação</h3>
              <button onClick={() => setShowDetail(null)} className="p-2 rounded-xl hover:bg-slate-100 transition-colors">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div className="text-center py-4">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3 ${
                  showDetail.type === 'CREDIT' ? 'bg-emerald-50' : 'bg-red-50'
                }`}>
                  {showDetail.type === 'CREDIT'
                    ? <ArrowDownLeft className="w-6 h-6 text-emerald-600" />
                    : <ArrowUpRight className="w-6 h-6 text-red-500" />
                  }
                </div>
                <p className={`text-3xl font-extrabold ${showDetail.type === 'CREDIT' ? 'text-emerald-600' : 'text-red-500'}`}>
                  {showDetail.type === 'CREDIT' ? '+' : '-'}{formatBRL(showDetail.amount)}
                </p>
                <p className="text-sm text-slate-500 mt-1">{showDetail.type === 'CREDIT' ? 'Recebimento' : 'Transferência'}</p>
              </div>
              <div className="space-y-3">
                {[
                  { label: 'Descrição', value: showDetail.description || (showDetail.type === 'CREDIT' ? 'Recebimento' : 'Transferência') },
                  { label: 'Tipo', value: showDetail.type === 'CREDIT' ? 'Entrada (Crédito)' : 'Saída (Débito)' },
                  { label: 'Status', value: showDetail.status || 'COMPLETED' },
                  { label: 'Data', value: formatDate(showDetail.created_at) },
                  ...(showDetail.reference_id ? [{ label: 'Referência', value: showDetail.reference_id, mono: true }] : []),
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
                onClick={() => setShowDetail(null)}
                className="btn-secondary w-full"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
