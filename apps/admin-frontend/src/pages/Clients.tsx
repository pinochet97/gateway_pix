import { useState, useEffect, useCallback } from 'react';
import { clientsApi, formatDate, formatBRL } from '../services/api';
import {
  Users, Plus, Search, Eye, CheckCircle, XCircle, ChevronLeft, ChevronRight,
  Wallet, FileText, Building2, User as UserIcon, ArrowLeft
} from 'lucide-react';

interface Client {
  id: string; type: string; level: string; status: string; name: string;
  cpf?: string; cnpj?: string; companyName?: string; email: string;
  phone?: string; kycStatus: string; createdAt: string; updatedAt: string;
}

interface Balance { available: number; pending: number; total: number; }

type ViewMode = 'list' | 'detail' | 'create';

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    ACTIVE: 'badge-success', APPROVED: 'badge-success', PAID: 'badge-success', SUCCESS: 'badge-success',
    PENDING: 'badge-warning', CREATED: 'badge-warning',
    BLOCKED: 'badge-danger', REJECTED: 'badge-danger', FAILED: 'badge-danger', SUSPENDED: 'badge-danger',
  };
  return <span className={`badge ${map[status] || 'badge-neutral'}`}>{status}</span>;
}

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
    } catch { setClients([]); }
    finally { setLoading(false); }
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
      const res = await clientsApi.reviewKYC(selectedClient.id, { decision: kycDecision, notes: kycNotes });
      setSelectedClient(res.data.data);
      setSuccessMsg(`KYC ${kycDecision === 'APPROVED' ? 'aprovado' : kycDecision === 'REJECTED' ? 'rejeitado' : 'aprovado com limitação'} com sucesso!`);
      setKycDecision(''); setKycNotes('');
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
        await clientsApi.createPF({ name: createForm.name, cpf: createForm.cpf, birthDate: createForm.birthDate, email: createForm.email, phone: createForm.phone });
      } else {
        await clientsApi.createPJ({ companyName: createForm.companyName, cnpj: createForm.cnpj, legalRepresentative: createForm.legalRepresentative, email: createForm.email, phone: createForm.phone });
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

  // ===== CREATE VIEW =====
  if (viewMode === 'create') {
    return (
      <div className="page-enter">
        <button onClick={() => setViewMode('list')} className="flex items-center gap-2 text-[13px] font-semibold mb-5 px-3 py-1.5 rounded-lg hover:bg-white transition-all" style={{ color: '#6366f1' }}>
          <ArrowLeft className="w-4 h-4" /> Voltar
        </button>
        <h1 className="text-[22px] font-extrabold text-slate-900 mb-6">Novo Cliente</h1>
        {error && <div className="mb-4 p-3 rounded-xl text-[13px] font-medium text-red-800 animate-fade-in-scale" style={{ background: 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)', border: '1px solid #fca5a5' }}>{error}</div>}
        <form onSubmit={handleCreate} className="glass-card p-6 max-w-2xl">
          <div className="mb-5">
            <label className="block text-[12px] font-semibold text-slate-700 mb-2 uppercase tracking-wider">Tipo</label>
            <select value={createForm.type} onChange={e => setCreateForm({ ...createForm, type: e.target.value })}
              className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-[14px] focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all">
              <option value="PF">Pessoa Física</option>
              <option value="PJ">Pessoa Jurídica</option>
            </select>
          </div>
          {createForm.type === 'PF' ? (
            <>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-2 uppercase tracking-wider">Nome Completo *</label>
                  <input required value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-[14px] focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all" />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-2 uppercase tracking-wider">CPF *</label>
                  <input required value={createForm.cpf} onChange={e => setCreateForm({ ...createForm, cpf: e.target.value })}
                    placeholder="000.000.000-00" className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-[14px] focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-2 uppercase tracking-wider">Data de Nascimento *</label>
                  <input required type="date" value={createForm.birthDate} onChange={e => setCreateForm({ ...createForm, birthDate: e.target.value })}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-[14px] focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all" />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-2 uppercase tracking-wider">E-mail *</label>
                  <input required type="email" value={createForm.email} onChange={e => setCreateForm({ ...createForm, email: e.target.value })}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-[14px] focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all" />
                </div>
              </div>
              <div className="mb-5">
                <label className="block text-[12px] font-semibold text-slate-700 mb-2 uppercase tracking-wider">Telefone</label>
                <input value={createForm.phone} onChange={e => setCreateForm({ ...createForm, phone: e.target.value })}
                  className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-[14px] focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all" />
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-2 uppercase tracking-wider">Razão Social *</label>
                  <input required value={createForm.companyName} onChange={e => setCreateForm({ ...createForm, companyName: e.target.value })}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-[14px] focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all" />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-2 uppercase tracking-wider">CNPJ *</label>
                  <input required value={createForm.cnpj} onChange={e => setCreateForm({ ...createForm, cnpj: e.target.value })}
                    placeholder="00.000.000/0000-00" className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-[14px] focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-2 uppercase tracking-wider">Representante Legal *</label>
                  <input required value={createForm.legalRepresentative} onChange={e => setCreateForm({ ...createForm, legalRepresentative: e.target.value })}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-[14px] focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all" />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-2 uppercase tracking-wider">E-mail *</label>
                  <input required type="email" value={createForm.email} onChange={e => setCreateForm({ ...createForm, email: e.target.value })}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-[14px] focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all" />
                </div>
              </div>
              <div className="mb-5">
                <label className="block text-[12px] font-semibold text-slate-700 mb-2 uppercase tracking-wider">Telefone</label>
                <input value={createForm.phone} onChange={e => setCreateForm({ ...createForm, phone: e.target.value })}
                  className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-[14px] focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all" />
              </div>
            </>
          )}
          <button type="submit" className="btn-primary">Criar Cliente</button>
        </form>
      </div>
    );
  }

  // ===== DETAIL VIEW =====
  if (viewMode === 'detail' && selectedClient) {
    return (
      <div className="page-enter">
        <button onClick={() => { setViewMode('list'); setSelectedClient(null); }} className="flex items-center gap-2 text-[13px] font-semibold mb-5 px-3 py-1.5 rounded-lg hover:bg-white transition-all" style={{ color: '#6366f1' }}>
          <ArrowLeft className="w-4 h-4" /> Voltar
        </button>

        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-lg"
            style={{ background: selectedClient.type === 'PF' ? 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' : 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)' }}
          >
            {selectedClient.type === 'PF' ? <UserIcon className="w-6 h-6" /> : <Building2 className="w-6 h-6" />}
          </div>
          <div>
            <h1 className="text-[22px] font-extrabold text-slate-900">{selectedClient.name || selectedClient.companyName}</h1>
            <p className="text-[13px] text-slate-500">{selectedClient.type === 'PF' ? `CPF: ${selectedClient.cpf}` : `CNPJ: ${selectedClient.cnpj}`}</p>
          </div>
        </div>

        {error && <div className="mb-4 p-3 rounded-xl text-[13px] font-medium text-red-800 animate-fade-in-scale" style={{ background: 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)', border: '1px solid #fca5a5' }}>{error}</div>}
        {successMsg && <div className="mb-4 p-3 rounded-xl text-[13px] font-medium text-emerald-800 animate-fade-in-scale" style={{ background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)', border: '1px solid #86efac' }}>{successMsg}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Info Card */}
          <div className="glass-card p-5 animate-fade-in-up" style={{ animationDelay: '0.1s', opacity: 0 }}>
            <h2 className="text-[15px] font-bold text-slate-900 mb-4 flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' }}>
                <UserIcon className="w-3.5 h-3.5 text-white" />
              </div>
              Dados do Cliente
            </h2>
            <div className="space-y-3 text-[13px]">
              <div className="flex justify-between"><span className="text-slate-500">ID:</span> <span className="font-mono text-[11px] text-slate-600">{selectedClient.id.slice(0, 12)}...</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Tipo:</span> <span className="font-semibold">{selectedClient.type}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Nível:</span> <span className="font-semibold">{selectedClient.level}</span></div>
              <div className="flex justify-between items-center"><span className="text-slate-500">Status:</span> <StatusBadge status={selectedClient.status} /></div>
              <div className="flex justify-between"><span className="text-slate-500">E-mail:</span> <span className="font-medium">{selectedClient.email}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Telefone:</span> <span className="font-medium">{selectedClient.phone || '-'}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Criado em:</span> <span className="font-medium">{formatDate(selectedClient.createdAt)}</span></div>
            </div>
          </div>

          {/* Balance Card */}
          <div className="glass-card p-5 animate-fade-in-up" style={{ animationDelay: '0.2s', opacity: 0 }}>
            <h2 className="text-[15px] font-bold text-slate-900 mb-4 flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)' }}>
                <Wallet className="w-3.5 h-3.5 text-white" />
              </div>
              Saldo
            </h2>
            {balance ? (
              <div className="space-y-3">
                <div className="p-4 rounded-xl" style={{ background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)' }}>
                  <p className="text-[11px] text-emerald-700 font-semibold uppercase tracking-wider">Disponível</p>
                  <p className="text-[24px] font-extrabold text-emerald-800 counter-value">{formatBRL(balance.available)}</p>
                </div>
                <div className="p-4 rounded-xl" style={{ background: 'linear-gradient(135deg, #fef9c3 0%, #fde68a 100%)' }}>
                  <p className="text-[11px] text-amber-700 font-semibold uppercase tracking-wider">Pendente</p>
                  <p className="text-[24px] font-extrabold text-amber-800 counter-value">{formatBRL(balance.pending)}</p>
                </div>
                <div className="p-4 rounded-xl" style={{ background: 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)' }}>
                  <p className="text-[11px] text-indigo-700 font-semibold uppercase tracking-wider">Total</p>
                  <p className="text-[24px] font-extrabold text-indigo-800 counter-value">{formatBRL(balance.total)}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {[1, 2, 3].map(i => <div key={i} className="h-20 rounded-xl skeleton" />)}
              </div>
            )}
          </div>

          {/* KYC Review Card */}
          <div className="glass-card p-5 animate-fade-in-up" style={{ animationDelay: '0.3s', opacity: 0 }}>
            <h2 className="text-[15px] font-bold text-slate-900 mb-4 flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)' }}>
                <FileText className="w-3.5 h-3.5 text-white" />
              </div>
              KYC
            </h2>
            <div className="mb-4 flex items-center gap-2">
              <span className="text-[13px] text-slate-500">Status:</span>
              <StatusBadge status={selectedClient.kycStatus} />
            </div>
            {selectedClient.kycStatus === 'PENDING' ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-2 uppercase tracking-wider">Decisão</label>
                  <select value={kycDecision} onChange={e => setKycDecision(e.target.value)}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-[14px] focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all">
                    <option value="">Selecione...</option>
                    <option value="APPROVED">Aprovar</option>
                    <option value="APPROVED_LIMITED">Aprovar com Limitação</option>
                    <option value="REJECTED">Rejeitar</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-2 uppercase tracking-wider">Observações</label>
                  <textarea value={kycNotes} onChange={e => setKycNotes(e.target.value)} rows={3}
                    className="w-full border-2 border-slate-200 rounded-xl px-3 py-2.5 text-[14px] focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all" />
                </div>
                <button onClick={handleKYCReview} disabled={!kycDecision} className="btn-primary w-full disabled:opacity-50">
                  Enviar Revisão
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-xl text-center" style={{ background: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)' }}>
                <p className="text-[13px] text-slate-500 font-medium">KYC já foi revisado.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ===== LIST VIEW =====
  return (
    <div className="page-enter">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-[22px] font-extrabold text-slate-900">Clientes</h1>
          <p className="text-[13px] text-slate-500 mt-0.5">{total} clientes cadastrados</p>
        </div>
        <button onClick={() => setViewMode('create')} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Novo Cliente
        </button>
      </div>

      {successMsg && <div className="mb-4 p-3 rounded-xl text-[13px] font-medium text-emerald-800 animate-fade-in-scale" style={{ background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)', border: '1px solid #86efac' }}>{successMsg}</div>}

      {/* Filters */}
      <div className="glass-card p-4 mb-5">
        <div className="flex flex-wrap gap-3">
          <div className="flex-1 min-w-[200px] relative group">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
            <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Buscar por nome, CPF, CNPJ ou e-mail..."
              className="w-full pl-10 pr-3 py-2.5 border-2 border-slate-200 rounded-xl text-[13px] focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all" />
          </div>
          <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
            className="border-2 border-slate-200 rounded-xl px-3 py-2.5 text-[13px] focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all">
            <option value="">Todos os Status</option>
            <option value="PENDING">Pendente</option>
            <option value="ACTIVE">Ativo</option>
            <option value="BLOCKED">Bloqueado</option>
            <option value="SUSPENDED">Suspenso</option>
          </select>
          <select value={kycFilter} onChange={e => { setKycFilter(e.target.value); setPage(1); }}
            className="border-2 border-slate-200 rounded-xl px-3 py-2.5 text-[13px] focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all">
            <option value="">Todos os KYC</option>
            <option value="PENDING">Pendente</option>
            <option value="APPROVED">Aprovado</option>
            <option value="REJECTED">Rejeitado</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-3 border-slate-200 border-t-indigo-600 rounded-full animate-spin" />
          </div>
        ) : clients.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-3" style={{ background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)' }}>
              <Users className="w-7 h-7 text-indigo-400" />
            </div>
            <p className="text-[14px] font-semibold text-slate-700">Nenhum cliente encontrado</p>
            <p className="text-[12px] text-slate-400 mt-1">Tente ajustar os filtros ou criar um novo cliente.</p>
          </div>
        ) : (
          <table className="vortex-table">
            <thead>
              <tr>
                <th className="text-left">Cliente</th>
                <th className="text-left">Tipo</th>
                <th className="text-left">Status</th>
                <th className="text-left">KYC</th>
                <th className="text-left">Nível</th>
                <th className="text-left">Criado em</th>
                <th className="text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((client, i) => (
                <tr key={client.id} className="animate-fade-in-up" style={{ animationDelay: `${i * 0.03}s`, opacity: 0 }}>
                  <td>
                    <div>
                      <p className="text-[13px] font-semibold text-slate-800">{client.name || client.companyName}</p>
                      <p className="text-[11px] text-slate-400">{client.email}</p>
                    </div>
                  </td>
                  <td>
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-600 px-2 py-1 rounded-lg" style={{ background: client.type === 'PF' ? '#eef2ff' : '#fef9c3' }}>
                      {client.type === 'PF' ? <UserIcon className="w-3 h-3" /> : <Building2 className="w-3 h-3" />}
                      {client.type}
                    </span>
                  </td>
                  <td><StatusBadge status={client.status} /></td>
                  <td><StatusBadge status={client.kycStatus} /></td>
                  <td><span className="text-[13px] font-medium text-slate-600">{client.level}</span></td>
                  <td><span className="text-[13px] text-slate-500">{formatDate(client.createdAt)}</span></td>
                  <td className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => viewClient(client)} className="p-2 hover:bg-indigo-50 rounded-lg transition-all" title="Ver detalhes">
                        <Eye className="w-4 h-4 text-indigo-500" />
                      </button>
                      {client.kycStatus === 'PENDING' && (
                        <>
                          <button onClick={async () => { await clientsApi.reviewKYC(client.id, { decision: 'APPROVED', notes: 'Quick approve' }); fetchClients(); }}
                            className="p-2 hover:bg-emerald-50 rounded-lg transition-all" title="Aprovar KYC">
                            <CheckCircle className="w-4 h-4 text-emerald-500" />
                          </button>
                          <button onClick={async () => { await clientsApi.reviewKYC(client.id, { decision: 'REJECTED', reason: 'Documentação insuficiente' }); fetchClients(); }}
                            className="p-2 hover:bg-red-50 rounded-lg transition-all" title="Rejeitar KYC">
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
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100" style={{ background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)' }}>
            <p className="text-[12px] text-slate-500 font-medium">Página {page} de {totalPages} ({total} resultados)</p>
            <div className="flex gap-1">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="p-2 rounded-lg hover:bg-white disabled:opacity-40 transition-all"><ChevronLeft className="w-4 h-4" /></button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="p-2 rounded-lg hover:bg-white disabled:opacity-40 transition-all"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
