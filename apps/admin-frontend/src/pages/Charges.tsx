import { useState, useEffect, useCallback } from 'react';
import { chargesApi, clientsApi, formatDate, getStatusColor, formatBRL } from '../services/api';
import { ArrowDownToLine, Plus, Eye, Play, ChevronLeft, ChevronRight, Copy, QrCode } from 'lucide-react';

interface Charge {
  id: string;
  clientId: string;
  amount: number;
  description?: string;
  status: string;
  idempotencyKey: string;
  providerChargeId?: string;
  qrCodeBase64?: string;
  qrCodeText?: string;
  expiresAt?: string;
  paidAt?: string;
  paidAmount?: number;
  createdAt: string;
}

type ViewMode = 'list' | 'detail' | 'create';

export function Charges() {
  const [charges, setCharges] = useState<Charge[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedCharge, setSelectedCharge] = useState<Charge | null>(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [clients, setClients] = useState<{ id: string; name: string }[]>([]);
  const [createForm, setCreateForm] = useState({
    clientId: '', amount: '', description: '',
  });

  const perPage = 15;

  const fetchCharges = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, perPage };
      if (statusFilter) params.status = statusFilter;
      const res = await chargesApi.list(params);
      setCharges(res.data.data.charges || []);
      setTotal(res.data.data.total || 0);
    } catch { setCharges([]); }
    finally { setLoading(false); }
  }, [page, statusFilter]);

  useEffect(() => { fetchCharges(); }, [fetchCharges]);

  const openCreate = async () => {
    try {
      const res = await clientsApi.list({ perPage: 100, status: 'ACTIVE' });
      setClients((res.data.data.clients || []).map((c: { id: string; name: string; companyName?: string }) => ({ id: c.id, name: c.name || c.companyName })));
    } catch { /* ignore */ }
    setViewMode('create');
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await chargesApi.create({
        clientId: createForm.clientId,
        amount: Math.round(parseFloat(createForm.amount) * 100),
        description: createForm.description,
        idempotencyKey: `charge-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      });
      setSelectedCharge(res.data.data);
      setViewMode('detail');
      setSuccessMsg('Cobrança criada com sucesso!');
      fetchCharges();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message || 'Erro ao criar cobrança');
    }
  };

  const simulatePayment = async (chargeId: string) => {
    try {
      const res = await chargesApi.simulatePayment(chargeId);
      setSelectedCharge(res.data.data);
      setSuccessMsg('Pagamento simulado com sucesso!');
      fetchCharges();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message || 'Erro ao simular pagamento');
    }
  };

  const totalPages = Math.ceil(total / perPage);

  if (viewMode === 'create') {
    return (
      <div>
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => setViewMode('list')} className="p-2 hover:bg-gray-100 rounded-lg"><ChevronLeft className="w-5 h-5" /></button>
          <h1 className="text-2xl font-bold text-gray-900">Nova Cobrança Pix</h1>
        </div>
        {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}
        <form onSubmit={handleCreate} className="bg-white rounded-xl border border-gray-200 p-6 max-w-lg">
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Cliente *</label>
            <select required value={createForm.clientId} onChange={e => setCreateForm({ ...createForm, clientId: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500">
              <option value="">Selecione um cliente...</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Valor (R$) *</label>
            <input required type="number" step="0.01" min="0.01" value={createForm.amount}
              onChange={e => setCreateForm({ ...createForm, amount: e.target.value })}
              placeholder="0,00" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
            <input value={createForm.description} onChange={e => setCreateForm({ ...createForm, description: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
          </div>
          <button type="submit" className="bg-indigo-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
            Criar Cobrança
          </button>
        </form>
      </div>
    );
  }

  if (viewMode === 'detail' && selectedCharge) {
    return (
      <div>
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => { setViewMode('list'); setSelectedCharge(null); }} className="p-2 hover:bg-gray-100 rounded-lg"><ChevronLeft className="w-5 h-5" /></button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Cobrança</h1>
            <p className="text-xs text-gray-500 font-mono">{selectedCharge.id}</p>
          </div>
        </div>
        {successMsg && <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-lg text-sm">{successMsg}</div>}
        {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Detalhes</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Status</span><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(selectedCharge.status)}`}>{selectedCharge.status}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Valor</span><span className="font-bold text-lg">{formatBRL(selectedCharge.amount)}</span></div>
              {selectedCharge.paidAmount && <div className="flex justify-between"><span className="text-gray-500">Valor Pago</span><span className="font-bold text-green-600">{formatBRL(selectedCharge.paidAmount)}</span></div>}
              <div className="flex justify-between"><span className="text-gray-500">Descrição</span><span>{selectedCharge.description || '-'}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Criado em</span><span>{formatDate(selectedCharge.createdAt)}</span></div>
              {selectedCharge.expiresAt && <div className="flex justify-between"><span className="text-gray-500">Expira em</span><span>{formatDate(selectedCharge.expiresAt)}</span></div>}
              {selectedCharge.paidAt && <div className="flex justify-between"><span className="text-gray-500">Pago em</span><span className="text-green-600">{formatDate(selectedCharge.paidAt)}</span></div>}
              <div className="flex justify-between"><span className="text-gray-500">Provider ID</span><span className="font-mono text-xs">{selectedCharge.providerChargeId || '-'}</span></div>
            </div>
            {selectedCharge.status === 'CREATED' && (
              <button onClick={() => simulatePayment(selectedCharge.id)}
                className="mt-4 w-full flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors">
                <Play className="w-4 h-4" /> Simular Pagamento
              </button>
            )}
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2"><QrCode className="w-5 h-5" /> QR Code Pix</h2>
            {selectedCharge.qrCodeText ? (
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500 mb-2">Pix Copia e Cola:</p>
                  <div className="flex items-center gap-2">
                    <code className="text-xs break-all flex-1">{selectedCharge.qrCodeText}</code>
                    <button onClick={() => navigator.clipboard.writeText(selectedCharge.qrCodeText || '')}
                      className="p-1.5 hover:bg-gray-200 rounded-lg flex-shrink-0" title="Copiar">
                      <Copy className="w-4 h-4 text-gray-500" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-center p-8 bg-white border-2 border-dashed border-gray-200 rounded-lg">
                  <div className="text-center text-gray-400">
                    <QrCode className="w-16 h-16 mx-auto mb-2 opacity-30" />
                    <p className="text-xs">QR Code gerado pelo provedor mock</p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-gray-400 text-sm">QR Code não disponível</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Cobranças Pix</h1>
          <p className="text-sm text-gray-500 mt-1">{total} cobranças registradas</p>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
          <Plus className="w-4 h-4" /> Nova Cobrança
        </button>
      </div>

      {successMsg && <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-lg text-sm">{successMsg}</div>}

      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500">
          <option value="">Todos os Status</option>
          <option value="CREATED">Criada</option>
          <option value="PAID">Paga</option>
          <option value="EXPIRED">Expirada</option>
          <option value="CANCELLED">Cancelada</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" /></div>
        ) : charges.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <ArrowDownToLine className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-sm font-medium">Nenhuma cobrança encontrada</p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">ID</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Valor</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Descrição</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Criado em</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {charges.map(charge => (
                <tr key={charge.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-xs font-mono text-gray-600">{charge.id.slice(0, 8)}...</td>
                  <td className="px-4 py-3 text-sm font-semibold">{formatBRL(charge.amount)}</td>
                  <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(charge.status)}`}>{charge.status}</span></td>
                  <td className="px-4 py-3 text-sm text-gray-600">{charge.description || '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{formatDate(charge.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => { setSelectedCharge(charge); setViewMode('detail'); }} className="p-1.5 hover:bg-gray-100 rounded-lg"><Eye className="w-4 h-4 text-gray-500" /></button>
                      {charge.status === 'CREATED' && (
                        <button onClick={() => simulatePayment(charge.id)} className="p-1.5 hover:bg-green-50 rounded-lg" title="Simular Pagamento">
                          <Play className="w-4 h-4 text-green-500" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50">
            <p className="text-sm text-gray-500">Página {page} de {totalPages}</p>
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
