import { useState, useEffect, useCallback } from 'react';
import { clientsApi, formatDate, getStatusColor, formatBRL } from '../services/api';
import {
  Users, Plus, Search, Eye, CheckCircle, XCircle, ChevronLeft, ChevronRight,
  Wallet, FileText, Building2, User as UserIcon
} from 'lucide-react';

interface Client {
  id: string;
  type: string;
  level: string;
  status: string;
  name: string;
  cpf?: string;
  cnpj?: string;
  companyName?: string;
  email: string;
  phone?: string;
  kycStatus: string;
  createdAt: string;
  updatedAt: string;
}

interface Balance {
  available: number;
  pending: number;
  total: number;
}

type ViewMode = 'list' | 'detail' | 'create';

export function Clients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [kycFilter, setKycFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [balance, setBalance] = useState<Balance | null>(null);
  const [kycDecision, setKycDecision] = useState('');
  const [kycNotes, setKycNotes] = useState('');
  const [createForm, setCreateForm] = useState({
    type: 'PF', name: '', cpf: '', cnpj: '', companyName: '', legalRepresentative: '',
    birthDate: '', email: '', phone: '',
  });
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const perPage = 15;

  const fetchClients = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, perPage };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (kycFilter) params.kycStatus = kycFilter;
      const res = await clientsApi.list(params);
      setClients(res.data.data.clients || []);
      setTotal(res.data.data.total || 0);
    } catch {
      setClients([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, kycFilter]);

  useEffect(() => { fetchClients(); }, [fetchClients]);

  const viewClient = async (client: Client) => {
    setSelectedClient(client);
    setViewMode('detail');
    try {
      const balRes = await clientsApi.getBalance(client.id);
      setBalance(balRes.data.data);
    } catch { setBalance(null); }
  };

  const handleKYCReview = async () => {
    if (!selectedClient || !kycDecision) return;
    setError('');
    try {
      const res = await clientsApi.reviewKYC(selectedClient.id, {
        decision: kycDecision, notes: kycNotes,
      });
      setSelectedClient(res.data.data);
      setSuccessMsg(`KYC ${kycDecision === 'APPROVED' ? 'aprovado' : kycDecision === 'REJECTED' ? 'rejeitado' : 'aprovado com limitação'} com sucesso!`);
      setKycDecision('');
      setKycNotes('');
      fetchClients();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message || 'Erro ao revisar KYC');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (createForm.type === 'PF') {
        await clientsApi.createPF({
          name: createForm.name, cpf: createForm.cpf,
          birthDate: createForm.birthDate, email: createForm.email, phone: createForm.phone,
        });
      } else {
        await clientsApi.createPJ({
          companyName: createForm.companyName, cnpj: createForm.cnpj,
          legalRepresentative: createForm.legalRepresentative, email: createForm.email, phone: createForm.phone,
        });
      }
      setSuccessMsg('Cliente criado com sucesso!');
      setViewMode('list');
      fetchClients();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message || 'Erro ao criar cliente');
    }
  };

  const totalPages = Math.ceil(total / perPage);

  if (viewMode === 'create') {
    return (
      <div>
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => setViewMode('list')} className="p-2 hover:bg-gray-100 rounded-lg">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Novo Cliente</h1>
        </div>
        {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}
        <form onSubmit={handleCreate} className="bg-white rounded-xl border border-gray-200 p-6 max-w-2xl">
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
            <select value={createForm.type} onChange={e => setCreateForm({ ...createForm, type: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500">
              <option value="PF">Pessoa Física</option>
              <option value="PJ">Pessoa Jurídica</option>
            </select>
          </div>
          {createForm.type === 'PF' ? (
            <>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nome Completo *</label>
                  <input required value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">CPF *</label>
                  <input required value={createForm.cpf} onChange={e => setCreateForm({ ...createForm, cpf: e.target.value })}
                    placeholder="000.000.000-00" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Data de Nascimento *</label>
                  <input required type="date" value={createForm.birthDate} onChange={e => setCreateForm({ ...createForm, birthDate: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">E-mail *</label>
                  <input required type="email" value={createForm.email} onChange={e => setCreateForm({ ...createForm, email: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
                </div>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Telefone</label>
                <input value={createForm.phone} onChange={e => setCreateForm({ ...createForm, phone: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Razão Social *</label>
                  <input required value={createForm.companyName} onChange={e => setCreateForm({ ...createForm, companyName: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">CNPJ *</label>
                  <input required value={createForm.cnpj} onChange={e => setCreateForm({ ...createForm, cnpj: e.target.value })}
                    placeholder="00.000.000/0000-00" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Representante Legal *</label>
                  <input required value={createForm.legalRepresentative} onChange={e => setCreateForm({ ...createForm, legalRepresentative: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">E-mail *</label>
                  <input required type="email" value={createForm.email} onChange={e => setCreateForm({ ...createForm, email: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
                </div>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Telefone</label>
                <input value={createForm.phone} onChange={e => setCreateForm({ ...createForm, phone: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
              </div>
            </>
          )}
          <button type="submit" className="bg-indigo-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
            Criar Cliente
          </button>
        </form>
      </div>
    );
  }

  if (viewMode === 'detail' && selectedClient) {
    return (
      <div>
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => { setViewMode('list'); setSelectedClient(null); }} className="p-2 hover:bg-gray-100 rounded-lg">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{selectedClient.name || selectedClient.companyName}</h1>
            <p className="text-sm text-gray-500">{selectedClient.type === 'PF' ? `CPF: ${selectedClient.cpf}` : `CNPJ: ${selectedClient.cnpj}`}</p>
          </div>
        </div>
        {successMsg && <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-lg text-sm">{successMsg}</div>}
        {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Info Card */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              {selectedClient.type === 'PF' ? <UserIcon className="w-5 h-5" /> : <Building2 className="w-5 h-5" />}
              Dados do Cliente
            </h2>
            <div className="space-y-3 text-sm">
              <div><span className="text-gray-500">ID:</span> <span className="font-mono text-xs">{selectedClient.id}</span></div>
              <div><span className="text-gray-500">Tipo:</span> <span className="font-medium">{selectedClient.type}</span></div>
              <div><span className="text-gray-500">Nível:</span> <span className="font-medium">{selectedClient.level}</span></div>
              <div><span className="text-gray-500">Status:</span> <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(selectedClient.status)}`}>{selectedClient.status}</span></div>
              <div><span className="text-gray-500">E-mail:</span> <span className="font-medium">{selectedClient.email}</span></div>
              <div><span className="text-gray-500">Telefone:</span> <span className="font-medium">{selectedClient.phone || '-'}</span></div>
              <div><span className="text-gray-500">Criado em:</span> <span className="font-medium">{formatDate(selectedClient.createdAt)}</span></div>
            </div>
          </div>

          {/* Balance Card */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Wallet className="w-5 h-5" /> Saldo
            </h2>
            {balance ? (
              <div className="space-y-4">
                <div className="p-4 bg-green-50 rounded-lg">
                  <p className="text-xs text-green-600 font-medium">Disponível</p>
                  <p className="text-2xl font-bold text-green-700">{formatBRL(balance.available)}</p>
                </div>
                <div className="p-4 bg-yellow-50 rounded-lg">
                  <p className="text-xs text-yellow-600 font-medium">Pendente</p>
                  <p className="text-2xl font-bold text-yellow-700">{formatBRL(balance.pending)}</p>
                </div>
                <div className="p-4 bg-indigo-50 rounded-lg">
                  <p className="text-xs text-indigo-600 font-medium">Total</p>
                  <p className="text-2xl font-bold text-indigo-700">{formatBRL(balance.total)}</p>
                </div>
              </div>
            ) : (
              <p className="text-gray-400 text-sm">Carregando...</p>
            )}
          </div>

          {/* KYC Review Card */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5" /> KYC
            </h2>
            <div className="mb-4">
              <span className="text-sm text-gray-500">Status KYC: </span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(selectedClient.kycStatus)}`}>
                {selectedClient.kycStatus}
              </span>
            </div>
            {selectedClient.kycStatus === 'PENDING' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Decisão</label>
                  <select value={kycDecision} onChange={e => setKycDecision(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500">
                    <option value="">Selecione...</option>
                    <option value="APPROVED">Aprovar</option>
                    <option value="APPROVED_LIMITED">Aprovar com Limitação</option>
                    <option value="REJECTED">Rejeitar</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Observações</label>
                  <textarea value={kycNotes} onChange={e => setKycNotes(e.target.value)} rows={3}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div className="flex gap-2">
                  <button onClick={handleKYCReview} disabled={!kycDecision}
                    className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors">
                    Enviar Revisão
                  </button>
                </div>
              </div>
            )}
            {selectedClient.kycStatus !== 'PENDING' && (
              <p className="text-sm text-gray-500">KYC já foi revisado.</p>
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
          <h1 className="text-2xl font-bold text-gray-900">Clientes</h1>
          <p className="text-sm text-gray-500 mt-1">{total} clientes cadastrados</p>
        </div>
        <button onClick={() => setViewMode('create')}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
          <Plus className="w-4 h-4" /> Novo Cliente
        </button>
      </div>

      {successMsg && <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-lg text-sm">{successMsg}</div>}

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
        <div className="flex flex-wrap gap-3">
          <div className="flex-1 min-w-[200px] relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Buscar por nome, CPF, CNPJ ou e-mail..."
              className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
          </div>
          <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500">
            <option value="">Todos os Status</option>
            <option value="PENDING">Pendente</option>
            <option value="ACTIVE">Ativo</option>
            <option value="BLOCKED">Bloqueado</option>
            <option value="SUSPENDED">Suspenso</option>
          </select>
          <select value={kycFilter} onChange={e => { setKycFilter(e.target.value); setPage(1); }}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500">
            <option value="">Todos os KYC</option>
            <option value="PENDING">Pendente</option>
            <option value="APPROVED">Aprovado</option>
            <option value="REJECTED">Rejeitado</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
          </div>
        ) : clients.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <Users className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-sm font-medium">Nenhum cliente encontrado</p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Cliente</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Tipo</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">KYC</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Nível</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Criado em</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {clients.map(client => (
                <tr key={client.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{client.name || client.companyName}</p>
                      <p className="text-xs text-gray-500">{client.email}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-600">
                      {client.type === 'PF' ? <UserIcon className="w-3 h-3" /> : <Building2 className="w-3 h-3" />}
                      {client.type}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(client.status)}`}>{client.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(client.kycStatus)}`}>{client.kycStatus}</span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{client.level}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{formatDate(client.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => viewClient(client)} className="p-1.5 hover:bg-gray-100 rounded-lg" title="Ver detalhes">
                        <Eye className="w-4 h-4 text-gray-500" />
                      </button>
                      {client.kycStatus === 'PENDING' && (
                        <>
                          <button onClick={async () => {
                            await clientsApi.reviewKYC(client.id, { decision: 'APPROVED', notes: 'Quick approve' });
                            fetchClients();
                          }} className="p-1.5 hover:bg-green-50 rounded-lg" title="Aprovar KYC">
                            <CheckCircle className="w-4 h-4 text-green-500" />
                          </button>
                          <button onClick={async () => {
                            await clientsApi.reviewKYC(client.id, { decision: 'REJECTED', reason: 'Documentação insuficiente' });
                            fetchClients();
                          }} className="p-1.5 hover:bg-red-50 rounded-lg" title="Rejeitar KYC">
                            <XCircle className="w-4 h-4 text-red-500" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50">
            <p className="text-sm text-gray-500">Página {page} de {totalPages} ({total} resultados)</p>
            <div className="flex gap-1">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-50"><ChevronLeft className="w-4 h-4" /></button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="p-1.5 rounded-lg hover:bg-gray-200 disabled:opacity-50"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
