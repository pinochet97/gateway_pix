import { useEffect, useState } from 'react';
import { getMyApiKeys, createApiKey, revokeApiKey } from '../services/api';
import { Key, Plus, Trash2, Copy, Check } from 'lucide-react';

export default function ApiKeys() {
  const [keys, setKeys] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newKeyName, setNewKeyName] = useState('');
  const [creating, setCreating] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    getMyApiKeys()
      .then((r) => setKeys(Array.isArray(r.data.data) ? r.data.data : []))
      .catch(() => setKeys([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!newKeyName.trim()) return;
    setCreating(true);
    try {
      await createApiKey(newKeyName);
      setNewKeyName('');
      setShowNew(false);
      load();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Erro ao criar chave');
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm('Tem certeza que deseja revogar esta chave? Esta ação não pode ser desfeita.')) return;
    try {
      await revokeApiKey(id);
      load();
    } catch (err: any) {
      alert('Erro ao revogar chave');
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Chaves de API</h2>
        <button
          onClick={() => setShowNew(!showNew)}
          className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> Nova Chave
        </button>
      </div>

      {/* Info box */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <p className="text-sm text-blue-800">
          Use suas chaves de API para autenticar requisições à API da Plataforma Pix.
          Mantenha suas chaves em segurança e nunca as exponha em código client-side.
        </p>
      </div>

      {/* Create new key */}
      {showNew && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Criar Nova Chave</h3>
          <div className="flex gap-3">
            <input
              type="text"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder="Nome da chave (ex: Produção, Staging)"
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
            />
            <button
              onClick={handleCreate}
              disabled={creating || !newKeyName.trim()}
              className="px-6 py-3 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors"
            >
              {creating ? 'Criando...' : 'Criar'}
            </button>
          </div>
        </div>
      )}

      {/* Keys list */}
      <div className="bg-white rounded-xl border border-gray-200">
        {loading ? (
          <div className="flex items-center justify-center h-40"><div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full" /></div>
        ) : keys.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-gray-400">
            <Key className="w-10 h-10 mb-2" />
            <p>Nenhuma chave de API criada</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {keys.map((k: any) => (
              <div key={k.id} className="px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                    <Key className="w-5 h-5 text-gray-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{k.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <code className="text-xs bg-gray-100 px-2 py-0.5 rounded text-gray-600 font-mono">
                        {k.key_preview || k.key?.slice(0, 20) + '...'}
                      </code>
                      <button onClick={() => copyToClipboard(k.key || k.key_preview, k.id)} className="text-gray-400 hover:text-gray-600">
                        {copiedId === k.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">Criada em {new Date(k.created_at).toLocaleDateString('pt-BR')}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleRevoke(k.id)}
                  className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Revogar chave"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
