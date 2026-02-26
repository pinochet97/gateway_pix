import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Eye, EyeOff, ArrowRight, AlertCircle, Mail, Lock, Zap, Shield, Activity, BarChart3 } from 'lucide-react';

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
      {/* Left Panel - Branding with rich visuals */}
      <div className="hidden lg:flex lg:w-[520px] relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #4338ca 70%, #6366f1 100%)' }}
      >
        {/* Animated background orbs */}
        <div className="absolute top-[-10%] right-[-10%] w-[400px] h-[400px] rounded-full opacity-20 animate-float"
          style={{ background: 'radial-gradient(circle, #818cf8 0%, transparent 70%)' }}
        />
        <div className="absolute bottom-[-5%] left-[-5%] w-[300px] h-[300px] rounded-full opacity-15 animate-float"
          style={{ background: 'radial-gradient(circle, #a78bfa 0%, transparent 70%)', animationDelay: '1.5s' }}
        />
        <div className="absolute top-[40%] left-[60%] w-[200px] h-[200px] rounded-full opacity-10 animate-float"
          style={{ background: 'radial-gradient(circle, #c4b5fd 0%, transparent 70%)', animationDelay: '3s' }}
        />

        {/* Grid pattern overlay */}
        <div className="absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '24px 24px' }}
        />

        <div className="relative z-10 flex flex-col justify-between p-10 w-full">
          {/* Logo */}
          <div className="flex items-center gap-3 animate-fade-in-left" style={{ animationDelay: '0.1s', opacity: 0 }}>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.05) 100%)', backdropFilter: 'blur(8px)' }}
            >
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-white tracking-tight">Vortex Pay</span>
          </div>

          {/* Main content */}
          <div className="max-w-sm">
            <h2 className="text-[32px] font-extrabold text-white leading-tight mb-4 animate-fade-in-up" style={{ animationDelay: '0.2s', opacity: 0 }}>
              Infraestrutura Pix de{' '}
              <span className="relative">
                <span className="relative z-10">verdade</span>
                <span className="absolute bottom-1 left-0 w-full h-3 opacity-30 rounded"
                  style={{ background: 'linear-gradient(90deg, #818cf8 0%, #a78bfa 100%)' }}
                />
              </span>
            </h2>
            <p className="text-indigo-200/80 text-[15px] leading-relaxed animate-fade-in-up" style={{ animationDelay: '0.3s', opacity: 0 }}>
              Gerencie cobranças, payouts, conciliação e antifraude em uma única plataforma.
            </p>

            {/* Feature pills */}
            <div className="flex flex-wrap gap-2 mt-6 animate-fade-in-up" style={{ animationDelay: '0.4s', opacity: 0 }}>
              {[
                { icon: Shield, label: 'Antifraude' },
                { icon: Activity, label: 'Tempo real' },
                { icon: BarChart3, label: 'Conciliação' },
              ].map((feat) => (
                <div key={feat.label} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium text-white/80"
                  style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)' }}
                >
                  <feat.icon className="w-3 h-3" />
                  {feat.label}
                </div>
              ))}
            </div>

            {/* Stats */}
            <div className="mt-8 flex gap-8 animate-fade-in-up" style={{ animationDelay: '0.5s', opacity: 0 }}>
              {[
                { value: '99.9%', label: 'Uptime' },
                { value: '<200ms', label: 'Latência' },
                { value: '13', label: 'Módulos' },
              ].map((stat) => (
                <div key={stat.label}>
                  <div className="text-2xl font-extrabold text-white">{stat.value}</div>
                  <div className="text-[11px] text-indigo-300/60 mt-0.5 font-medium">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-indigo-400/50 animate-fade-in-up" style={{ animationDelay: '0.6s', opacity: 0 }}>
            2026 Vortex Pay. Todos os direitos reservados.
          </p>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center px-6" style={{ background: '#f8fafc' }}>
        <div className="w-full max-w-[380px] animate-fade-in-up" style={{ animationDelay: '0.2s', opacity: 0 }}>
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-2.5 mb-10">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' }}
            >
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-slate-900 tracking-tight">Vortex <span style={{ color: '#6366f1' }}>Pay</span></span>
          </div>

          <div className="mb-8">
            <h1 className="text-[24px] font-extrabold text-slate-900 tracking-tight">Entrar no painel</h1>
            <p className="text-[14px] text-slate-500 mt-1.5">Acesse o painel administrativo da plataforma.</p>
          </div>

          {(localError || error) && (
            <div className="mb-5 flex items-center gap-2.5 px-4 py-3 rounded-xl animate-fade-in-scale"
              style={{ background: 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)', border: '1px solid #fca5a5' }}
            >
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <p className="text-[13px] text-red-800 font-medium">{localError || error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-2 uppercase tracking-wider">E-mail</label>
              <div className="relative group">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@empresa.com"
                  required
                  autoComplete="email"
                  className="w-full pl-11 pr-4 py-3 text-[14px] bg-white border-2 border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-300 placeholder:text-slate-300 text-slate-900"
                  style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-2 uppercase tracking-wider">Senha</label>
              <div className="relative group">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite sua senha"
                  required
                  autoComplete="current-password"
                  className="w-full pl-11 pr-11 py-3 text-[14px] bg-white border-2 border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-300 placeholder:text-slate-300 text-slate-900"
                  style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || isLoading}
              className="w-full flex items-center justify-center gap-2 py-3 text-[14px] font-bold text-white rounded-xl transition-all duration-300 disabled:opacity-60"
              style={{
                background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                boxShadow: '0 4px 14px rgba(99, 102, 241, 0.35)',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 6px 20px rgba(99, 102, 241, 0.5)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.boxShadow = '0 4px 14px rgba(99, 102, 241, 0.35)'; e.currentTarget.style.transform = 'translateY(0)'; }}
            >
              {submitting ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Entrar no painel
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="flex items-center gap-2 justify-center mt-8">
            <div className="w-2 h-2 rounded-full bg-emerald-400" />
            <p className="text-[11px] text-slate-400 font-medium">
              Ambiente seguro com criptografia ponta a ponta
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
