import { useEffect, useState } from 'react';
import { getMyApiKeys, createApiKey, revokeApiKey } from '../services/api';
import { useToast } from '../components/Layout';
import {
  Key,
  Plus,
  Trash2,
  Copy,
  Check,
  Shield,
  AlertTriangle,
  X,
  Eye,
  EyeOff,
  RefreshCw,
  Code2,
  Terminal,
} from 'lucide-react';

function SkeletonKeys() {
  return (
    <div className="divide-y divide-slate-50">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3 sm:gap-4 px-4 sm:px-6 py-3 sm:py-5">
          <div className="skeleton w-12 h-12 rounded-xl flex-shrink-0" />
          <div className="flex-1">
            <div className="skeleton h-4 w-32 mb-2" />
            <div className="skeleton h-3 w-56 mb-1" />
            <div className="skeleton h-3 w-24" />
          </div>
          <div className="skeleton h-8 w-8 rounded-lg" />
        </div>
      ))}
    </div>
  );
}

export default function ApiKeys() {
  const [keys, setKeys] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [creating, setCreating] = useState(false);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showRevoke, setShowRevoke] = useState<any>(null);
  const [revoking, setRevoking] = useState(false);
  const [visibleKeys, setVisibleKeys] = useState<Set<string>>(new Set());
  const { addToast } = useToast();

  const load = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const r = await getMyApiKeys();
      setKeys(Array.isArray(r.data.data) ? r.data.data : []);
    } catch {
      setKeys([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!newKeyName.trim()) {
      addToast('error', 'Informe um nome para a chave');
      return;
    }
    setCreating(true);
    try {
      const res = await createApiKey(newKeyName);
      const createdKey = res.data?.data?.key || res.data?.key;
      if (createdKey) {
        setNewlyCreatedKey(createdKey);
      } else {
        addToast('success', 'Chave criada com sucesso!');
        setShowCreate(false);
      }
      setNewKeyName('');
      load(true);
    } catch (err: any) {
      addToast('error', err.response?.data?.error?.message || 'Erro ao criar chave');
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async () => {
    if (!showRevoke) return;
    setRevoking(true);
    try {
      await revokeApiKey(showRevoke.id);
      addToast('success', 'Chave revogada com sucesso');
      setShowRevoke(null);
      load(true);
    } catch {
      addToast('error', 'Erro ao revogar chave');
    } finally {
      setRevoking(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    addToast('success', 'Copiado para a área de transferência!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleKeyVisibility = (id: string) => {
    setVisibleKeys((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const activeKeys = keys.filter((k) => k.status !== 'REVOKED');
  const revokedKeys = keys.filter((k) => k.status === 'REVOKED');

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fade-in-up">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Chaves de API</h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5 sm:mt-1">Gerencie suas credenciais de acesso à API</p>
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
            onClick={() => { setShowCreate(true); setNewlyCreatedKey(null); }}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <Plus className="w-4 h-4" />
            Nova Chave
          </button>
        </div>
      </div>

      {/* Security info */}
      <div className="info-card animate-fade-in-up stagger-1">
        <div className="flex gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0">
            <Shield className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800">Segurança das Chaves</p>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Suas chaves de API concedem acesso à sua conta. Nunca compartilhe ou exponha em código client-side.
              Use variáveis de ambiente para armazenar suas chaves de forma segura.
            </p>
          </div>
        </div>
      </div>

      {/* Quick start code example */}
      <div className="glass-card overflow-hidden animate-fade-in-up stagger-2">
        <div className="flex items-center gap-2 px-5 py-3 bg-slate-800 border-b border-slate-700">
          <Terminal className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-semibold text-slate-400">Exemplo de uso</span>
        </div>
        <div className="bg-slate-900 px-5 py-4 overflow-x-auto">
          <pre className="text-xs text-slate-300 font-mono leading-relaxed">
            <span className="text-indigo-400">curl</span> -X POST https://vortexpay-api.onrender.com/api/v1/charges \{'\n'}
            {'  '}-H <span className="text-emerald-400">"Authorization: Bearer SUA_API_KEY"</span> \{'\n'}
            {'  '}-H <span className="text-emerald-400">"Content-Type: application/json"</span> \{'\n'}
            {'  '}-d <span className="text-amber-400">'{`{"amount": 1000, "description": "Cobrança teste"}`}'</span>
          </pre>
        </div>
      </div>

      {/* Active Keys */}
      <div className="glass-card overflow-hidden animate-fade-in-up stagger-3">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Key className="w-4 h-4 text-indigo-500" />
            <h3 className="text-sm font-bold text-slate-800">Chaves Ativas</h3>
          </div>
          <span className="text-xs font-semibold text-slate-400">{activeKeys.length} chave{activeKeys.length !== 1 ? 's' : ''}</span>
        </div>
        {loading ? (
          <SkeletonKeys />
        ) : activeKeys.length === 0 ? (
          <div className="empty-state py-14">
            <div className="empty-state-icon">
              <Key className="w-7 h-7 text-indigo-400" />
            </div>
            <p className="text-base font-bold text-slate-800 mb-1">Nenhuma chave de API</p>
            <p className="text-sm text-slate-400 mb-5 max-w-sm">
              Crie sua primeira chave para começar a integrar com a API da Vortex Pay.
            </p>
            <button onClick={() => setShowCreate(true)} className="btn-primary flex items-center gap-2 text-sm">
              <Plus className="w-4 h-4" /> Criar Primeira Chave
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {activeKeys.map((k: any) => {
              const keyText = k.key || k.key_preview || '••••••••••••••••';
              const isVisible = visibleKeys.has(k.id);
              return (
                <div key={k.id} className="px-6 py-4 hover:bg-slate-50/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-100 to-violet-100 flex items-center justify-center">
                        <Code2 className="w-5 h-5 text-indigo-600" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">{k.name}</p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <code className="text-[11px] bg-slate-100 px-3 py-1 rounded-lg text-slate-600 font-mono">
                            {isVisible ? keyText : keyText.slice(0, 8) + '••••••••••••'}
                          </code>
                          <button
                            onClick={() => toggleKeyVisibility(k.id)}
                            className="p-1 rounded-md text-slate-400 hover:text-slate-600 transition-colors"
                            title={isVisible ? 'Ocultar' : 'Mostrar'}
                          >
                            {isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            onClick={() => copyToClipboard(keyText, k.id)}
                            className="p-1 rounded-md text-slate-400 hover:text-indigo-600 transition-colors"
                            title="Copiar"
                          >
                            {copiedId === k.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1.5">
                          Criada em {new Date(k.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowRevoke(k)}
                      className="p-2.5 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                      title="Revogar chave"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Revoked Keys (if any) */}
      {revokedKeys.length > 0 && (
        <div className="glass-card overflow-hidden animate-fade-in-up">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-slate-400" />
              <h3 className="text-sm font-bold text-slate-500">Chaves Revogadas</h3>
            </div>
            <span className="text-xs font-semibold text-slate-400">{revokedKeys.length}</span>
          </div>
          <div className="divide-y divide-slate-50">
            {revokedKeys.map((k: any) => (
              <div key={k.id} className="px-6 py-4 opacity-50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                    <Key className="w-5 h-5 text-slate-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500 line-through">{k.name}</p>
                    <p className="text-[11px] text-slate-400 mt-1">Revogada em {new Date(k.updated_at || k.created_at).toLocaleDateString('pt-BR')}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 modal-overlay">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl modal-content">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {newlyCreatedKey ? 'Chave Criada!' : 'Nova Chave de API'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {newlyCreatedKey ? 'Copie e guarde em local seguro' : 'Defina um nome para identificar esta chave'}
                </p>
              </div>
              <button onClick={() => { setShowCreate(false); setNewlyCreatedKey(null); }} className="p-2 rounded-xl hover:bg-slate-100 transition-colors">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="p-6">
              {newlyCreatedKey ? (
                <div className="space-y-4">
                  <div className="info-card !bg-amber-50 !border-amber-200">
                    <div className="flex gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-800 leading-relaxed">
                        Esta é a única vez que você verá a chave completa. Copie e armazene em um local seguro agora.
                      </p>
                    </div>
                  </div>
                  <div className="bg-slate-900 rounded-xl p-4">
                    <code className="text-sm text-emerald-400 font-mono break-all">{newlyCreatedKey}</code>
                  </div>
                  <button
                    onClick={() => copyToClipboard(newlyCreatedKey, 'new-key')}
                    className="btn-primary w-full flex items-center justify-center gap-2"
                  >
                    {copiedId === 'new-key' ? (
                      <><Check className="w-4 h-4" /> Copiado!</>
                    ) : (
                      <><Copy className="w-4 h-4" /> Copiar Chave</>
                    )}
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div>
                    <label className="block text-[12px] font-bold text-slate-600 mb-2 uppercase tracking-wider">Nome da Chave</label>
                    <input
                      type="text"
                      value={newKeyName}
                      onChange={(e) => setNewKeyName(e.target.value)}
                      placeholder="Ex: Produção, Staging, Teste"
                      className="input-premium"
                      autoFocus
                      onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                    />
                    <p className="text-[11px] text-slate-400 mt-2">Use um nome descritivo para identificar onde esta chave será usada.</p>
                  </div>
                  <div className="flex gap-3">
                    <button onClick={() => setShowCreate(false)} className="btn-secondary flex-1">
                      Cancelar
                    </button>
                    <button
                      onClick={handleCreate}
                      disabled={creating || !newKeyName.trim()}
                      className="btn-primary flex-1 flex items-center justify-center gap-2"
                    >
                      {creating ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Criando...
                        </>
                      ) : (
                        <>
                          <Key className="w-4 h-4" />
                          Criar Chave
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Revoke Confirmation Modal */}
      {showRevoke && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 modal-overlay">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl modal-content">
            <div className="p-6 text-center">
              <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-7 h-7 text-red-500" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Revogar Chave</h3>
              <p className="text-sm text-slate-500 mb-1">
                Tem certeza que deseja revogar a chave <strong>"{showRevoke.name}"</strong>?
              </p>
              <p className="text-xs text-red-500 font-medium">
                Esta ação não pode ser desfeita. Todas as integrações usando esta chave deixarão de funcionar.
              </p>
            </div>
            <div className="p-6 border-t border-slate-100 flex gap-3">
              <button onClick={() => setShowRevoke(null)} className="btn-secondary flex-1">
                Cancelar
              </button>
              <button
                onClick={handleRevoke}
                disabled={revoking}
                className="flex-1 py-3 px-4 bg-red-500 text-white font-semibold rounded-xl hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
              >
                {revoking ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Revogando...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    Revogar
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
