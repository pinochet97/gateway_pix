import { useEffect, useState } from 'react';
import { getMyWebhooks, createWebhook, deleteWebhook } from '../services/api';
import { useToast } from '../components/Layout';
import {
  Webhook,
  Plus,
  Trash2,
  X,
  RefreshCw,
  Globe,
  Zap,
  AlertTriangle,
  Copy,
  Check,
  Bell,
} from 'lucide-react';

const AVAILABLE_EVENTS = [
  { key: 'charge.created', label: 'Cobrança Criada', group: 'Cobranças' },
  { key: 'charge.paid', label: 'Cobrança Paga', group: 'Cobranças' },
  { key: 'charge.expired', label: 'Cobrança Expirada', group: 'Cobranças' },
  { key: 'charge.cancelled', label: 'Cobrança Cancelada', group: 'Cobranças' },
  { key: 'payout.created', label: 'Payout Criado', group: 'Payouts' },
  { key: 'payout.completed', label: 'Payout Concluído', group: 'Payouts' },
  { key: 'payout.failed', label: 'Payout Falhou', group: 'Payouts' },
];

function SkeletonWebhooks() {
  return (
    <div className="divide-y divide-slate-50">
      {[1, 2].map((i) => (
        <div key={i} className="px-6 py-5">
          <div className="skeleton h-4 w-64 mb-3" />
          <div className="flex gap-2">
            <div className="skeleton h-5 w-20 rounded-full" />
            <div className="skeleton h-5 w-24 rounded-full" />
            <div className="skeleton h-5 w-20 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Webhooks() {
  const [webhooks, setWebhooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [showDelete, setShowDelete] = useState<any>(null);
  const [form, setForm] = useState({ url: '', events: [] as string[] });
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { addToast } = useToast();

  const load = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const r = await getMyWebhooks();
      setWebhooks(Array.isArray(r.data.data) ? r.data.data : []);
    } catch {
      setWebhooks([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const toggleEvent = (ev: string) => {
    setForm((prev) => ({
      ...prev,
      events: prev.events.includes(ev)
        ? prev.events.filter((e) => e !== ev)
        : [...prev.events, ev],
    }));
  };

  const selectAllEvents = () => {
    if (form.events.length === AVAILABLE_EVENTS.length) {
      setForm({ ...form, events: [] });
    } else {
      setForm({ ...form, events: AVAILABLE_EVENTS.map((e) => e.key) });
    }
  };

  const handleCreate = async () => {
    if (!form.url.trim()) {
      addToast('error', 'Informe a URL do endpoint');
      return;
    }
    if (form.events.length === 0) {
      addToast('error', 'Selecione pelo menos um evento');
      return;
    }
    try {
      new URL(form.url);
    } catch {
      addToast('error', 'URL inválida. Use o formato https://...');
      return;
    }
    setCreating(true);
    try {
      await createWebhook({ url: form.url, events: form.events });
      addToast('success', 'Webhook criado com sucesso!');
      setShowCreate(false);
      setForm({ url: '', events: [] });
      load(true);
    } catch (err: any) {
      addToast('error', err.response?.data?.error?.message || 'Erro ao criar webhook');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!showDelete) return;
    setDeleting(true);
    try {
      await deleteWebhook(showDelete.id);
      addToast('success', 'Webhook removido com sucesso');
      setShowDelete(null);
      load(true);
    } catch {
      addToast('error', 'Erro ao remover webhook');
    } finally {
      setDeleting(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    addToast('success', 'URL copiada!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const eventGroups = AVAILABLE_EVENTS.reduce((acc: Record<string, typeof AVAILABLE_EVENTS>, ev) => {
    if (!acc[ev.group]) acc[ev.group] = [];
    acc[ev.group].push(ev);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fade-in-up">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Webhooks</h2>
          <p className="text-sm text-slate-400 mt-1">Receba notificações em tempo real sobre eventos da sua conta</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="btn-secondary flex items-center gap-2 text-sm !px-4 !py-2.5"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <Plus className="w-4 h-4" />
            Novo Webhook
          </button>
        </div>
      </div>

      {/* Info card */}
      <div className="info-card animate-fade-in-up stagger-1" style={{ opacity: 0 }}>
        <div className="flex gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center flex-shrink-0">
            <Bell className="w-5 h-5 text-violet-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800">Como funcionam os Webhooks</p>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Quando um evento ocorre, enviamos uma requisição POST para a URL configurada com os dados do evento em JSON.
              Todos os webhooks incluem uma assinatura HMAC no header <code className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded">X-Webhook-Signature</code> para validação.
            </p>
          </div>
        </div>
      </div>

      {/* Webhooks list */}
      <div className="glass-card overflow-hidden animate-fade-in-up stagger-2" style={{ opacity: 0 }}>
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-indigo-500" />
            <h3 className="text-sm font-bold text-slate-800">Endpoints Configurados</h3>
          </div>
          <span className="text-xs font-semibold text-slate-400">{webhooks.length} webhook{webhooks.length !== 1 ? 's' : ''}</span>
        </div>
        {loading ? (
          <SkeletonWebhooks />
        ) : webhooks.length === 0 ? (
          <div className="empty-state py-14">
            <div className="empty-state-icon">
              <Webhook className="w-7 h-7 text-indigo-400" />
            </div>
            <p className="text-base font-bold text-slate-800 mb-1">Nenhum webhook configurado</p>
            <p className="text-sm text-slate-400 mb-5 max-w-sm">
              Configure um endpoint para receber notificações automáticas sobre cobranças e payouts.
            </p>
            <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2 text-sm">
              <Plus className="w-4 h-4" /> Configurar Webhook
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {webhooks.map((w: any) => (
              <div key={w.id} className="px-6 py-5 hover:bg-slate-50/50 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Ativo</span>
                    </div>
                    <div className="flex items-center gap-2 mb-3">
                      <code className="text-sm font-mono text-slate-800 truncate">{w.url}</code>
                      <button
                        onClick={() => copyToClipboard(w.url, w.id)}
                        className="p-1 rounded-md text-slate-400 hover:text-indigo-600 transition-colors flex-shrink-0"
                      >
                        {copiedId === w.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {(w.events || []).map((ev: string) => (
                        <span key={ev} className="inline-flex items-center gap-1 text-[11px] bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-lg font-medium border border-indigo-100">
                          <Zap className="w-2.5 h-2.5" />
                          {ev}
                        </span>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Criado em {new Date(w.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
                    </p>
                  </div>
                  <button
                    onClick={() => setShowDelete(w)}
                    className="p-2.5 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors flex-shrink-0"
                    title="Remover webhook"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 modal-overlay">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl modal-content">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Novo Webhook</h3>
                <p className="text-xs text-slate-400 mt-0.5">Configure um endpoint para receber eventos</p>
              </div>
              <button onClick={() => setShowCreate(false)} className="p-2 rounded-xl hover:bg-slate-100 transition-colors">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <label className="block text-[12px] font-bold text-slate-600 mb-2 uppercase tracking-wider">URL do Endpoint</label>
                <input
                  type="url"
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  placeholder="https://seusite.com/webhooks/vortexpay"
                  className="input-premium"
                  autoFocus
                />
                <p className="text-[11px] text-slate-400 mt-1.5">Deve ser uma URL HTTPS acessível publicamente.</p>
              </div>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-[12px] font-bold text-slate-600 uppercase tracking-wider">Eventos</label>
                  <button
                    onClick={selectAllEvents}
                    className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 transition-colors"
                  >
                    {form.events.length === AVAILABLE_EVENTS.length ? 'Desmarcar todos' : 'Selecionar todos'}
                  </button>
                </div>
                <div className="space-y-4">
                  {Object.entries(eventGroups).map(([group, events]) => (
                    <div key={group}>
                      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">{group}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {events.map((ev) => (
                          <label
                            key={ev.key}
                            className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all duration-200 ${
                              form.events.includes(ev.key)
                                ? 'bg-indigo-50 border-indigo-300'
                                : 'bg-white border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={form.events.includes(ev.key)}
                              onChange={() => toggleEvent(ev.key)}
                              className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                            />
                            <div>
                              <p className="text-xs font-semibold text-slate-800">{ev.label}</p>
                              <p className="text-[10px] text-slate-400 font-mono">{ev.key}</p>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                {form.events.length > 0 && (
                  <p className="text-[11px] text-indigo-600 font-medium mt-3">
                    {form.events.length} evento{form.events.length > 1 ? 's' : ''} selecionado{form.events.length > 1 ? 's' : ''}
                  </p>
                )}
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
                    Criando...
                  </>
                ) : (
                  <>
                    <Webhook className="w-4 h-4" />
                    Criar Webhook
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDelete && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 modal-overlay">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl modal-content">
            <div className="p-6 text-center">
              <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-7 h-7 text-red-500" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Remover Webhook</h3>
              <p className="text-sm text-slate-500 mb-1">
                Tem certeza que deseja remover este webhook?
              </p>
              <code className="text-xs text-slate-600 bg-slate-100 px-3 py-1 rounded-lg font-mono">
                {showDelete.url?.length > 40 ? showDelete.url.slice(0, 40) + '...' : showDelete.url}
              </code>
              <p className="text-xs text-red-500 font-medium mt-3">
                Você deixará de receber notificações neste endpoint.
              </p>
            </div>
            <div className="p-6 border-t border-slate-100 flex gap-3">
              <button onClick={() => setShowDelete(null)} className="btn-secondary flex-1">
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 py-3 px-4 bg-red-500 text-white font-semibold rounded-xl hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
              >
                {deleting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Removendo...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    Remover
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
