import { useState, useEffect, useCallback } from 'react';
import { clientsApi, formatDate, getStatusColor, formatBRL } from '../services/api';
import { BookOpen, Search, ChevronLeft, ChevronRight, ArrowUpRight, ArrowDownLeft, Wallet } from 'lucide-react';

interface Client {
  id: string;
  name: string;
  companyName?: string;
  type: string;
  cpf?: string;
  cnpj?: string;
  status: string;
}

interface LedgerEntry {
  id: string;
  type: string;
  status: string;
  amount: number;
  balanceAvailable: number;
  balancePending: number;
  referenceType?: string;
  referenceId?: string;
  description?: string;
  createdAt: string;
}

interface Balance {
  available: number;
  pending: number;
  total: number;
}

export function Ledger() {
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState('');
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [balance, setBalance] = useState<Balance | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const perPage = 20;

  useEffect(() => {
    clientsApi.list({ perPage: 200 }).then(res => {
      setClients(res.data.data.clients || []);
    }).catch(() => {});
  }, []);

  const fetchLedger = useCallback(async () => {
    if (!selectedClientId) return;
    setLoading(true);
    try {
      const [balRes, stmtRes] = await Promise.all([
        clientsApi.getBalance(selectedClientId),
        clientsApi.getStatement(selectedClientId, { page, perPage }),
      ]);
      setBalance(balRes.data.data);
      setEntries(stmtRes.data.data.entries || []);
      setTotal(stmtRes.data.data.total || 0);
    } catch {
      setEntries([]);
      setBalance(null);
    } finally {
      setLoading(false);
    }
  }, [selectedClientId, page]);

  useEffect(() => { fetchLedger(); }, [fetchLedger]);

  const filteredClients = search
    ? clients.filter(c =>
        (c.name || c.companyName || '').toLowerCase().includes(search.toLowerCase()) ||
        (c.cpf || c.cnpj || '').includes(search)
      )
    : clients;

  const isCredit = (type: string) => ['CREDIT_AVAILABLE', 'CREDIT_PENDING', 'RELEASE_HOLD', 'REFUND'].includes(type);
  const totalPages = Math.ceil(total / perPage);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Ledger</h1>
        <p className="text-sm text-gray-500 mt-1">Extrato e movimentações do ledger interno</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Client Selector */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl border border-gray-200 p-4 sticky top-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Selecionar Cliente</h3>
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Buscar..."
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div className="space-y-1 max-h-[400px] overflow-y-auto">
              {filteredClients.map(client => (
                <button key={client.id}
                  onClick={() => { setSelectedClientId(client.id); setPage(1); }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                    selectedClientId === client.id ? 'bg-indigo-50 text-indigo-700 font-medium' : 'hover:bg-gray-50 text-gray-700'
                  }`}>
                  <p className="font-medium truncate">{client.name || client.companyName}</p>
                  <p className="text-xs text-gray-400">{client.type} - {client.cpf || client.cnpj}</p>
                </button>
              ))}
              {filteredClients.length === 0 && (
                <p className="text-xs text-gray-400 text-center py-4">Nenhum cliente encontrado</p>
              )}
            </div>
          </div>
        </div>

        {/* Ledger Content */}
        <div className="lg:col-span-3">
          {!selectedClientId ? (
            <div className="bg-white rounded-xl border border-gray-200 flex flex-col items-center justify-center py-20 text-gray-400">
              <BookOpen className="w-12 h-12 mb-3 opacity-50" />
              <p className="text-sm font-medium">Selecione um cliente para ver o extrato</p>
            </div>
          ) : (
            <>
              {/* Balance Cards */}
              {balance && (
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="bg-white rounded-xl border border-gray-200 p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Wallet className="w-4 h-4 text-green-500" />
                      <span className="text-xs text-gray-500 font-medium">Disponível</span>
                    </div>
                    <p className="text-xl font-bold text-green-600">{formatBRL(balance.available)}</p>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-200 p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Wallet className="w-4 h-4 text-yellow-500" />
                      <span className="text-xs text-gray-500 font-medium">Pendente</span>
                    </div>
                    <p className="text-xl font-bold text-yellow-600">{formatBRL(balance.pending)}</p>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-200 p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Wallet className="w-4 h-4 text-indigo-500" />
                      <span className="text-xs text-gray-500 font-medium">Total</span>
                    </div>
                    <p className="text-xl font-bold text-indigo-600">{formatBRL(balance.total)}</p>
                  </div>
                </div>
              )}

              {/* Statement Table */}
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                {loading ? (
                  <div className="flex items-center justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" /></div>
                ) : entries.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                    <BookOpen className="w-12 h-12 mb-3 opacity-50" />
                    <p className="text-sm font-medium">Nenhuma movimentação encontrada</p>
                  </div>
                ) : (
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Data</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Tipo</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Descrição</th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Valor</th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Saldo Disp.</th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Saldo Pend.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {entries.map(entry => (
                        <tr key={entry.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3 text-sm text-gray-500">{formatDate(entry.createdAt)}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              {isCredit(entry.type) ? (
                                <ArrowDownLeft className="w-4 h-4 text-green-500" />
                              ) : (
                                <ArrowUpRight className="w-4 h-4 text-red-500" />
                              )}
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(entry.status)}`}>
                                {entry.type.replace(/_/g, ' ')}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">{entry.description || entry.referenceType || '-'}</td>
                          <td className={`px-4 py-3 text-sm font-semibold text-right ${isCredit(entry.type) ? 'text-green-600' : 'text-red-600'}`}>
                            {isCredit(entry.type) ? '+' : '-'}{formatBRL(Math.abs(entry.amount))}
                          </td>
                          <td className="px-4 py-3 text-sm text-right text-gray-600">{formatBRL(entry.balanceAvailable)}</td>
                          <td className="px-4 py-3 text-sm text-right text-gray-600">{formatBRL(entry.balancePending)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50">
                    <p className="text-sm text-gray-500">Página {page} de {totalPages} ({total} entradas)</p>
                    <div className="flex gap-1">
                      <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-50"><ChevronLeft className="w-4 h-4" /></button>
                      <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-50"><ChevronRight className="w-4 h-4" /></button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
