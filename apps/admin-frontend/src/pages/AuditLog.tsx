import { useState, useEffect, useCallback } from 'react';
import { auditApi, formatDate } from '../services/api';
import { FileText, ChevronLeft, ChevronRight } from 'lucide-react';

interface AuditEntry {
  id: string;
  adminId?: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  createdAt: string;
}

export function AuditLog() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');
  const [resourceFilter, setResourceFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const perPage = 20;

  const fetchAudit = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, perPage };
      if (actionFilter) params.action = actionFilter;
      if (resourceFilter) params.resourceType = resourceFilter;
      const res = await auditApi.search(params);
      setEntries(res.data.data.entries || []);
      setTotal(res.data.data.total || 0);
    } catch { setEntries([]); }
    finally { setLoading(false); }
  }, [page, actionFilter, resourceFilter]);

  useEffect(() => { fetchAudit(); }, [fetchAudit]);

  const totalPages = Math.ceil(total / perPage);

  const actionColors: Record<string, string> = {
    KYC_REVIEW: 'bg-blue-100 text-blue-800',
    CLIENT_CREATE: 'bg-green-100 text-green-800',
    CHARGE_CREATE: 'bg-indigo-100 text-indigo-800',
    CHARGE_PAID: 'bg-emerald-100 text-emerald-800',
    PAYOUT_CREATE: 'bg-orange-100 text-orange-800',
    PAYOUT_PROCESS: 'bg-yellow-100 text-yellow-800',
    STATUS_CHANGE: 'bg-purple-100 text-purple-800',
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Auditoria</h1>
        <p className="text-sm text-gray-500 mt-1">Registro de todas as ações administrativas</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
        <div className="flex flex-wrap gap-3">
          <select value={actionFilter} onChange={e => { setActionFilter(e.target.value); setPage(1); }}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500">
            <option value="">Todas as Ações</option>
            <option value="KYC_REVIEW">KYC Review</option>
            <option value="CLIENT_CREATE">Criar Cliente</option>
            <option value="CHARGE_CREATE">Criar Cobrança</option>
            <option value="CHARGE_PAID">Pagamento</option>
            <option value="PAYOUT_CREATE">Criar Payout</option>
            <option value="PAYOUT_PROCESS">Processar Payout</option>
            <option value="STATUS_CHANGE">Mudança de Status</option>
          </select>
          <select value={resourceFilter} onChange={e => { setResourceFilter(e.target.value); setPage(1); }}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500">
            <option value="">Todos os Recursos</option>
            <option value="client">Cliente</option>
            <option value="charge">Cobrança</option>
            <option value="payout">Payout</option>
            <option value="ledger">Ledger</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" /></div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <FileText className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-sm font-medium">Nenhum registro de auditoria encontrado</p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Data</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Ação</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Recurso</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Resource ID</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">IP</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Detalhes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {entries.map(entry => (
                <tr key={entry.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-sm text-gray-500">{formatDate(entry.createdAt)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${actionColors[entry.action] || 'bg-gray-100 text-gray-800'}`}>
                      {entry.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{entry.resourceType}</td>
                  <td className="px-4 py-3 text-xs font-mono text-gray-500">{entry.resourceId.slice(0, 8)}...</td>
                  <td className="px-4 py-3 text-xs text-gray-500">{entry.ipAddress || '-'}</td>
                  <td className="px-4 py-3">
                    {entry.details && Object.keys(entry.details).length > 0 && (
                      <button onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}
                        className="text-xs text-indigo-600 hover:text-indigo-800 font-medium">
                        {expandedId === entry.id ? 'Ocultar' : 'Ver'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Expanded details */}
        {expandedId && entries.find(e => e.id === expandedId)?.details && (
          <div className="px-4 py-3 bg-gray-50 border-t border-gray-200">
            <pre className="text-xs text-gray-600 overflow-x-auto">
              {JSON.stringify(entries.find(e => e.id === expandedId)?.details, null, 2)}
            </pre>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50">
            <p className="text-sm text-gray-500">Página {page} de {totalPages} ({total} registros)</p>
            <div className="flex gap-1">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-50"><ChevronLeft className="w-4 h-4" /></button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-50"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
