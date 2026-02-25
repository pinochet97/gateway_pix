import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Eye, EyeOff, ArrowRight, AlertCircle, Mail, Lock } from 'lucide-react';

export function Login() {
  const { login, isAuthenticated, isLoading, error } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError('');
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err: unknown) {
      setLocalError((err as Error).message || 'Credenciais inválidas');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-[480px] bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl" />
        </div>
        <div className="relative z-10 flex flex-col justify-between p-10 w-full">
          <div className="flex items-center gap-2.5">
            <img src="/logo-icon.png" alt="Vortex" className="w-9 h-9 brightness-0 invert" />
            <span className="text-lg font-bold text-white tracking-tight">Vortex Pay</span>
          </div>

          <div className="max-w-sm">
            <h2 className="text-[28px] font-bold text-white leading-tight mb-3">
              Infraestrutura completa para pagamentos Pix
            </h2>
            <p className="text-indigo-200/80 text-[15px] leading-relaxed">
              Gerencie cobranças, payouts, conciliação e antifraude em uma única plataforma com controle total do fluxo financeiro.
            </p>
            <div className="mt-8 flex gap-8">
              <div>
                <div className="text-xl font-bold text-white">99.9%</div>
                <div className="text-[11px] text-indigo-300/70 mt-0.5">Uptime</div>
              </div>
              <div>
                <div className="text-xl font-bold text-white">&lt;200ms</div>
                <div className="text-[11px] text-indigo-300/70 mt-0.5">Latência</div>
              </div>
              <div>
                <div className="text-xl font-bold text-white">13</div>
                <div className="text-[11px] text-indigo-300/70 mt-0.5">Módulos</div>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-indigo-400/60">2026 Vortex Pay. Todos os direitos reservados.</p>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-6">
        <div className="w-full max-w-[360px]">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-2.5 mb-10">
            <img src="/logo-icon.png" alt="Vortex" className="w-8 h-8" />
            <span className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Vortex <span className="text-indigo-600">Pay</span></span>
          </div>

          <div className="mb-7">
            <h1 className="text-[22px] font-bold text-slate-900 dark:text-white tracking-tight">Entrar no painel</h1>
            <p className="text-[13px] text-slate-500 mt-1">Acesse o painel administrativo da plataforma.</p>
          </div>

          {(localError || error) && (
            <div className="mb-5 flex items-center gap-2.5 px-3.5 py-2.5 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-lg">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
              <p className="text-[13px] text-red-700 dark:text-red-400">{localError || error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-400 mb-1.5">E-mail</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@empresa.com"
                  required
                  autoComplete="email"
                  className="w-full pl-10 pr-4 py-2.5 text-[13px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-600 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-400 mb-1.5">Senha</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite sua senha"
                  required
                  autoComplete="current-password"
                  className="w-full pl-10 pr-10 py-2.5 text-[13px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-600 text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || isLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-[13px] font-semibold rounded-lg transition-all mt-1"
            >
              {submitting ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Entrar
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="text-[11px] text-slate-400 text-center mt-8">
            Ambiente seguro protegido por criptografia de ponta a ponta.
          </p>
        </div>
      </div>
    </div>
  );
}
