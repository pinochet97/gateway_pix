import { useEffect, useState } from 'react';
import { getMyCharges, createMyCharge } from '../services/api';
import { Plus, Receipt, X } from 'lucide-react';

function formatBRL(cents: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

export default function Charges() {
  const [charges, setCharges] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ amount: '', description: '' });
  const [creating, setCreating] = useState(false);

  const load = () => {
    setLoading(true);
    getMyCharges({ limit: 50 })
      .then((r) => setCharges(Array.isArray(r.data.data) ? r.data.data : []))
      .catch(() => setCharges([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    setCreating(true);
    try {
      await createMyCharge({
        amount: Math.round(parseFloat(form.amount) * 100),
        description: form.description,
        idempotency_key: `portal-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      });
      setShowModal(false);
      setForm({ amount: '', description: '' });
      load();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Erro ao criar cobrança');
    } finally {
      setCreating(false);
    }
  };

  const statusColor: Record<string, string> = {
    CREATED: 'bg-blue-100 text-blue-700',
    PAID: 'bg-emerald-100 text-emerald-700',
    EXPIRED: 'bg-gray-100 text-gray-600',
    CANCELLED: 'bg-red-100 text-red-700',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Cobranças Pix</h2>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> Nova Cobrança
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-40"><div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full" /></div>
        ) : charges.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-gray-400">
            <Receipt className="w-10 h-10 mb-2" />
            <p>Nenhuma cobrança criada</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Descrição</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Valor</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Status</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Criada em</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Paga em</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {charges.map((c: any) => (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-gray-900">{c.description || '-'}</td>
                    <td className="px-6 py-4 font-semibold text-gray-900">{formatBRL(c.amount)}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusColor[c.status] || 'bg-gray-100 text-gray-600'}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-500">{new Date(c.created_at).toLocaleString('pt-BR')}</td>
                    <td className="px-6 py-4 text-gray-500">{c.paid_at ? new Date(c.paid_at).toLocaleString('pt-BR') : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900">Nova Cobrança Pix</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  placeholder="100.00"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Pagamento de serviço"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                />
              </div>
              <button
                onClick={handleCreate}
                disabled={creating || !form.amount}
                className="w-full py-3 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors"
              >
                {creating ? 'Criando...' : 'Criar Cobrança'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
