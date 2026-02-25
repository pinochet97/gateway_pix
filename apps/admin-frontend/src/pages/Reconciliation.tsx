import { useState, useEffect, useCallback } from 'react';
import { chargesApi, payoutsApi, formatDate, formatBRL } from '../services/api';
import { FileCheck, Download, AlertTriangle, CheckCircle, Clock, RefreshCw } from 'lucide-react';

interface ReconciliationItem {
  id: string;
  type: 'charge' | 'payout';
  amount: number;
  status: string;
  createdAt: string;
  description?: string;
  issue?: string;
}

export function Reconciliation() {
  const [items, setItems] = useState<ReconciliationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'issues'>('all');
  const [stats, setStats] = useState({ total: 0, reconciled: 0, pending: 0, issues: 0 });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [chargesRes, payoutsRes] = await Promise.all([
        chargesApi.list({ perPage: 50 }),
        payoutsApi.list({ perPage: 50 }),
      ]);

      const charges: ReconciliationItem[] = (chargesRes.data.data.charges || []).map((c: { id: string; amount: number; status: string; createdAt: string; description?: string }) => ({
        id: c.id, type: 'charge' as const, amount: c.amount, status: c.status, createdAt: c.createdAt,
        description: c.description,
        issue: c.status === 'CREATED' ? 'Aguardando pagamento' : undefined,
      }));

      const payouts: ReconciliationItem[] = (payoutsRes.data.data.payouts || []).map((p: { id: string; amount: number; status: string; createdAt: string; failureReason?: string }) => ({
        id: p.id, type: 'payout' as const, amount: p.amount, status: p.status, createdAt: p.createdAt,
        description: `Payout`,
        issue: p.status === 'FAILED' ? `Falha: ${p.failureReason || 'desconhecida'}` :
               p.status === 'PROCESSING' ? 'Em processamento' : undefined,
      }));

      const all = [...charges, ...payouts].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setItems(all);

      const reconciled = all.filter(i => i.status === 'PAID' || i.status === 'SUCCESS').length;
      const pending = all.filter(i => ['CREATED', 'REQUESTED', 'PROCESSING'].includes(i.status)).length;
      const issues = all.filter(i => i.status === 'FAILED' || i.issue).length;
      setStats({ total: all.length, reconciled, pending, issues });
    } catch { setItems([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filtered = filter === 'all' ? items :
    filter === 'pending' ? items.filter(i => ['CREATED', 'REQUESTED', 'PROCESSING'].includes(i.status)) :
    items.filter(i => i.status === 'FAILED' || i.issue);

  const exportCSV = () => {
    const header = 'ID,Tipo,Valor,Status,Data,Descrição,Pendência\n';
    const rows = filtered.map(i =>
      `${i.id},${i.type},${(i.amount / 100).toFixed(2)},${i.status},${i.createdAt},${i.description || ''},${i.issue || ''}`
    ).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `conciliacao-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Conciliação</h1>
          <p className="text-sm text-gray-500 mt-1">Painel de conciliação de transações</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchData} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Atualizar
          </button>
          <button onClick={exportCSV} className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700">
            <Download className="w-4 h-4" /> Exportar CSV
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          <p className="text-xs text-gray-500 mt-1">Total</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-green-600">{stats.reconciled}</p>
          <p className="text-xs text-gray-500 mt-1">Conciliados</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
          <p className="text-xs text-gray-500 mt-1">Pendentes</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-red-600">{stats.issues}</p>
          <p className="text-xs text-gray-500 mt-1">Com Pendências</p>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
        <div className="flex gap-2">
          {(['all', 'pending', 'issues'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === f ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}>
              {f === 'all' ? 'Todos' : f === 'pending' ? 'Pendentes' : 'Com Pendências'}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" /></div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <FileCheck className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-sm font-medium">Nenhuma transação encontrada</p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Tipo</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">ID</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Valor</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Data</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Pendência</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map(item => (
                <tr key={`${item.type}-${item.id}`} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    {item.status === 'PAID' || item.status === 'SUCCESS' ? (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    ) : item.status === 'FAILED' ? (
                      <AlertTriangle className="w-5 h-5 text-red-500" />
                    ) : (
                      <Clock className="w-5 h-5 text-yellow-500" />
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      item.type === 'charge' ? 'bg-green-100 text-green-800' : 'bg-orange-100 text-orange-800'
                    }`}>
                      {item.type === 'charge' ? 'Cobrança' : 'Payout'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-gray-600">{item.id.slice(0, 8)}...</td>
                  <td className="px-4 py-3 text-sm font-semibold text-right">{formatBRL(item.amount)}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{formatDate(item.createdAt)}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {item.issue ? (
                      <span className="text-red-600 text-xs">{item.issue}</span>
                    ) : (
                      <span className="text-green-600 text-xs">OK</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
