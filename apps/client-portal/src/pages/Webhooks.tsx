import { useEffect, useState } from 'react';
import { getMyWebhooks, createWebhook, deleteWebhook } from '../services/api';
import { Webhook, Plus, Trash2, X } from 'lucide-react';

const AVAILABLE_EVENTS = [
  'charge.created', 'charge.paid', 'charge.expired', 'charge.cancelled',
  'payout.created', 'payout.completed', 'payout.failed',
];

export default function Webhooks() {
  const [webhooks, setWebhooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ url: '', events: [] as string[] });
  const [creating, setCreating] = useState(false);

  const load = () => {
    setLoading(true);
    getMyWebhooks()
      .then((r) => setWebhooks(Array.isArray(r.data.data) ? r.data.data : []))
      .catch(() => setWebhooks([]))
      .finally(() => setLoading(false));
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

  const handleCreate = async () => {
    if (!form.url || form.events.length === 0) return;
    setCreating(true);
    try {
      await createWebhook({ url: form.url, events: form.events });
      setShowModal(false);
      setForm({ url: '', events: [] });
      load();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Erro ao criar webhook');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Remover este webhook?')) return;
    try {
      await deleteWebhook(id);
      load();
    } catch {
      alert('Erro ao remover webhook');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Webhooks</h2>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> Novo Webhook
        </button>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
        <p className="text-sm text-amber-800">
          Configure webhooks para receber notificações em tempo real sobre eventos da sua conta.
          Todos os webhooks são enviados via POST com payload JSON e incluem uma assinatura HMAC para validação.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        {loading ? (
          <div className="flex items-center justify-center h-40"><div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full" /></div>
        ) : webhooks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-gray-400">
            <Webhook className="w-10 h-10 mb-2" />
            <p>Nenhum webhook configurado</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {webhooks.map((w: any) => (
              <div key={w.id} className="px-6 py-4">
                <div className="flex items-center justify-between">
                  <div>
                    <code className="text-sm font-mono text-gray-900">{w.url}</code>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {(w.events || []).map((ev: string) => (
                        <span key={ev} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{ev}</span>
                      ))}
                    </div>
                    <p className="text-xs text-gray-400 mt-2">Criado em {new Date(w.created_at).toLocaleDateString('pt-BR')}</p>
                  </div>
                  <button onClick={() => handleDelete(w.id)} className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">Novo Webhook</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">URL do Endpoint</label>
                <input
                  type="url"
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  placeholder="https://seusite.com/webhooks/pix"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Eventos</label>
                <div className="grid grid-cols-2 gap-2">
                  {AVAILABLE_EVENTS.map((ev) => (
                    <label key={ev} className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.events.includes(ev)}
                        onChange={() => toggleEvent(ev)}
                        className="w-4 h-4 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500"
                      />
                      <span className="text-sm text-gray-700">{ev}</span>
                    </label>
                  ))}
                </div>
              </div>
              <button
                onClick={handleCreate}
                disabled={creating || !form.url || form.events.length === 0}
                className="w-full py-3 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors"
              >
                {creating ? 'Criando...' : 'Criar Webhook'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
