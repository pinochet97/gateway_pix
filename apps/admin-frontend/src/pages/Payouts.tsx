import { useState, useEffect, useCallback } from 'react';
import { payoutsApi, clientsApi, formatDate, getStatusColor, formatBRL } from '../services/api';
import { ArrowUpFromLine, Plus, Eye, Play, CheckCircle, XCircle, ChevronLeft, ChevronRight } from 'lucide-react';

interface Payout {
  id: string;
  clientId: string;
  amount: number;
  pixKeyType: string;
  pixKey: string;
  description?: string;
  status: string;
  idempotencyKey: string;
  providerPayoutId?: string;
  completedAt?: string;
  failedAt?: string;
  failureReason?: string;
  createdAt: string;
}

type ViewMode = 'list' | 'detail' | 'create';

export function Payouts() {
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedPayout, setSelectedPayout] = useState<Payout | null>(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [clients, setClients] = useState<{ id: string; name: string }[]>([]);
  const [createForm, setCreateForm] = useState({
    clientId: '', amount: '', pixKeyType: 'CPF', pixKey: '', description: '',
  });

  const perPage = 15;

  const fetchPayouts = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, perPage };
      if (statusFilter) params.status = statusFilter;
      const res = await payoutsApi.list(params);
      setPayouts(res.data.data.payouts || []);
      setTotal(res.data.data.total || 0);
    } catch { setPayouts([]); }
    finally { setLoading(false); }
  }, [page, statusFilter]);

  useEffect(() => { fetchPayouts(); }, [fetchPayouts]);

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
      const res = await payoutsApi.create({
        clientId: createForm.clientId,
        amount: Math.round(parseFloat(createForm.amount) * 100),
        pixKeyType: createForm.pixKeyType,
        pixKey: createForm.pixKey,
        description: createForm.description,
        idempotencyKey: `payout-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      });
      setSelectedPayout(res.data.data);
      setViewMode('detail');
      setSuccessMsg('Payout criado com sucesso!');
      fetchPayouts();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message || 'Erro ao criar payout');
    }
  };

  const processPayout = async (id: string) => {
    try {
      const res = await payoutsApi.process(id);
      setSelectedPayout(res.data.data);
      setSuccessMsg('Payout enviado para processamento!');
      fetchPayouts();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message || 'Erro');
    }
  };

  const simulateSuccess = async (id: string) => {
    try {
      const res = await payoutsApi.simulateSuccess(id);
      setSelectedPayout(res.data.data);
      setSuccessMsg('Payout confirmado com sucesso!');
      fetchPayouts();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message || 'Erro');
    }
  };

  const simulateFailure = async (id: string) => {
    try {
      const res = await payoutsApi.simulateFailure(id, 'Falha simulada pelo admin');
      setSelectedPayout(res.data.data);
      setSuccessMsg('Falha simulada - saldo devolvido!');
      fetchPayouts();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message || 'Erro');
    }
  };

  const totalPages = Math.ceil(total / perPage);

  if (viewMode === 'create') {
    return (
      <div>
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => setViewMode('list')} className="p-2 hover:bg-gray-100 rounded-lg"><ChevronLeft className="w-5 h-5" /></button>
          <h1 className="text-2xl font-bold text-gray-900">Novo Payout Pix</h1>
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
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo da Chave *</label>
              <select required value={createForm.pixKeyType} onChange={e => setCreateForm({ ...createForm, pixKeyType: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500">
                <option value="CPF">CPF</option>
                <option value="CNPJ">CNPJ</option>
                <option value="EMAIL">E-mail</option>
                <option value="PHONE">Telefone</option>
                <option value="EVP">Chave Aleatória</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Chave Pix *</label>
              <input required value={createForm.pixKey} onChange={e => setCreateForm({ ...createForm, pixKey: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
            <input value={createForm.description} onChange={e => setCreateForm({ ...createForm, description: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
          </div>
          <button type="submit" className="bg-indigo-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
            Criar Payout
          </button>
        </form>
      </div>
    );
  }

  if (viewMode === 'detail' && selectedPayout) {
    return (
      <div>
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => { setViewMode('list'); setSelectedPayout(null); }} className="p-2 hover:bg-gray-100 rounded-lg"><ChevronLeft className="w-5 h-5" /></button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Payout</h1>
            <p className="text-xs text-gray-500 font-mono">{selectedPayout.id}</p>
          </div>
        </div>
        {successMsg && <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-lg text-sm">{successMsg}</div>}
        {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

        <div className="bg-white rounded-xl border border-gray-200 p-6 max-w-2xl">
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Status</span><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(selectedPayout.status)}`}>{selectedPayout.status}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Valor</span><span className="font-bold text-lg">{formatBRL(selectedPayout.amount)}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Chave Pix</span><span>{selectedPayout.pixKeyType}: {selectedPayout.pixKey}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Descrição</span><span>{selectedPayout.description || '-'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Criado em</span><span>{formatDate(selectedPayout.createdAt)}</span></div>
            {selectedPayout.completedAt && <div className="flex justify-between"><span className="text-gray-500">Concluído em</span><span className="text-green-600">{formatDate(selectedPayout.completedAt)}</span></div>}
            {selectedPayout.failedAt && <div className="flex justify-between"><span className="text-gray-500">Falhou em</span><span className="text-red-600">{formatDate(selectedPayout.failedAt)}</span></div>}
            {selectedPayout.failureReason && <div className="flex justify-between"><span className="text-gray-500">Motivo da Falha</span><span className="text-red-600">{selectedPayout.failureReason}</span></div>}
            <div className="flex justify-between"><span className="text-gray-500">Provider ID</span><span className="font-mono text-xs">{selectedPayout.providerPayoutId || '-'}</span></div>
          </div>

          <div className="flex gap-2 mt-6">
            {selectedPayout.status === 'REQUESTED' && (
              <button onClick={() => processPayout(selectedPayout.id)}
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
                <Play className="w-4 h-4" /> Processar
              </button>
            )}
            {selectedPayout.status === 'PROCESSING' && (
              <>
                <button onClick={() => simulateSuccess(selectedPayout.id)}
                  className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700">
                  <CheckCircle className="w-4 h-4" /> Simular Sucesso
                </button>
                <button onClick={() => simulateFailure(selectedPayout.id)}
                  className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700">
                  <XCircle className="w-4 h-4" /> Simular Falha
                </button>
              </>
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
          <h1 className="text-2xl font-bold text-gray-900">Payouts Pix</h1>
          <p className="text-sm text-gray-500 mt-1">{total} payouts registrados</p>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
          <Plus className="w-4 h-4" /> Novo Payout
        </button>
      </div>

      {successMsg && <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-lg text-sm">{successMsg}</div>}

      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500">
          <option value="">Todos os Status</option>
          <option value="REQUESTED">Solicitado</option>
          <option value="PROCESSING">Processando</option>
          <option value="SUCCESS">Sucesso</option>
          <option value="FAILED">Falhou</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" /></div>
        ) : payouts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <ArrowUpFromLine className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-sm font-medium">Nenhum payout encontrado</p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">ID</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Valor</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Chave Pix</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Criado em</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {payouts.map(payout => (
                <tr key={payout.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-xs font-mono text-gray-600">{payout.id.slice(0, 8)}...</td>
                  <td className="px-4 py-3 text-sm font-semibold">{formatBRL(payout.amount)}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{payout.pixKeyType}: {payout.pixKey}</td>
                  <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(payout.status)}`}>{payout.status}</span></td>
                  <td className="px-4 py-3 text-sm text-gray-500">{formatDate(payout.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => { setSelectedPayout(payout); setViewMode('detail'); }} className="p-1.5 hover:bg-gray-100 rounded-lg">
                      <Eye className="w-4 h-4 text-gray-500" />
                    </button>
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
