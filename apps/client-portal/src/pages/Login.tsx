import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClientAuth } from '../hooks/useClientAuth';
import { Zap, Mail, Key, AlertCircle, ArrowRight } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useClientAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, apiKey);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.message || 'Erro ao fazer login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Branding */}
      <div
        className="hidden lg:flex lg:w-[480px] xl:w-[520px] flex-col justify-between p-10"
        style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)' }}
      >
        <div>
          {/* Logo */}
          <div className="flex items-center gap-2.5 mb-16 animate-fade-in-up">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a78bfa 100%)' }}
            >
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-white tracking-tight">Vortex Pay</span>
          </div>

          {/* Hero text */}
          <div className="space-y-6">
            <h2
              className="text-[32px] font-extrabold text-white leading-tight animate-fade-in-up"
              style={{ animationDelay: '0.2s', opacity: 0 }}
            >
              Portal do<br />Cliente
            </h2>
            <p
              className="text-indigo-200/80 text-[15px] leading-relaxed animate-fade-in-up"
              style={{ animationDelay: '0.3s', opacity: 0 }}
            >
              Gerencie suas cobranças, acompanhe pagamentos e controle suas chaves de API em um único lugar.
            </p>
          </div>

          {/* Features */}
          <div
            className="mt-10 grid grid-cols-2 gap-3 animate-fade-in-up"
            style={{ animationDelay: '0.4s', opacity: 0 }}
          >
            {[
              { label: 'Cobranças Pix' },
              { label: 'Extrato em tempo real' },
              { label: 'Chaves de API' },
              { label: 'Webhooks' },
            ].map((feat) => (
              <div
                key={feat.label}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium text-white/80"
                style={{ background: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(8px)' }}
              >
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                {feat.label}
              </div>
            ))}
          </div>
        </div>

        <p
          className="text-[11px] text-indigo-400/50 animate-fade-in-up"
          style={{ animationDelay: '0.6s', opacity: 0 }}
        >
          &copy; {new Date().getFullYear()} Vortex Pay. Todos os direitos reservados.
        </p>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 bg-slate-50">
        <div className="w-full max-w-[400px]">
          {/* Mobile Logo */}
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a78bfa 100%)' }}
            >
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-slate-900 tracking-tight">
              Vortex <span style={{ color: '#6366f1' }}>Pay</span>
            </span>
          </div>

          {/* Header */}
          <div className="mb-8">
            <h1 className="text-[24px] font-extrabold text-slate-900 tracking-tight">Portal do Cliente</h1>
            <p className="text-[14px] text-slate-500 mt-1.5">Acesse com seu e-mail e chave de API.</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-100 text-red-700 px-4 py-3 rounded-xl text-sm animate-fade-in-scale">
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                <p className="text-[13px] text-red-800 font-medium">{error}</p>
              </div>
            )}

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-2 uppercase tracking-wider">
                E-mail
              </label>
              <div className="relative group">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="seu@empresa.com"
                  className="w-full pl-11 pr-4 py-3 text-[14px] bg-white border-2 border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-300 placeholder:text-slate-300 text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-2 uppercase tracking-wider">
                Chave de API
              </label>
              <div className="relative group">
                <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  required
                  placeholder="Sua chave de API"
                  className="w-full pl-11 pr-4 py-3 text-[14px] bg-white border-2 border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-300 placeholder:text-slate-300 text-slate-900"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">Solicite sua chave de API ao administrador</p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 text-[14px] font-bold text-white rounded-xl transition-all duration-300 disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a78bfa 100%)' }}
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Entrando...</span>
                </>
              ) : (
                <>
                  <span>Entrar</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Demo credentials hint */}
          <div className="mt-6 p-4 bg-indigo-50 border border-indigo-100 rounded-xl">
            <p className="text-[12px] font-semibold text-indigo-700 mb-1">Credenciais de demonstração</p>
            <p className="text-[11px] text-indigo-600/70">
              E-mail: <code className="bg-indigo-100 px-1 py-0.5 rounded text-[11px]">demo@vortexpay.com</code><br />
              API Key: <code className="bg-indigo-100 px-1 py-0.5 rounded text-[11px]">demo-key</code>
            </p>
          </div>

          {/* Footer */}
          <div className="mt-8 flex items-center justify-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-400" />
            <p className="text-[11px] text-slate-400 font-medium">
              Sistema operacional &middot; Vortex Pay &copy; {new Date().getFullYear()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
