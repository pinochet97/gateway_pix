import { useState, useEffect } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { useAuth } from '../hooks/useAuth';
import { Zap, Menu, X } from 'lucide-react';

export function Layout() {
  const { isAuthenticated, isLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  // Fechar sidebar ao navegar (mobile)
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Fechar sidebar ao redimensionar para desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Bloquear scroll do body quando sidebar mobile está aberta
  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [sidebarOpen]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen" style={{ background: '#f1f5f9' }}>
        <div className="flex flex-col items-center gap-4 animate-fade-in-scale">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center animate-pulse-glow"
            style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' }}
          >
            <Zap className="w-7 h-7 text-white" />
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <p className="text-[15px] font-bold text-slate-800">Vortex Pay</p>
            <div className="w-32 h-1 rounded-full overflow-hidden bg-slate-200">
              <div className="h-full rounded-full animate-gradient"
                style={{ background: 'linear-gradient(90deg, #6366f1, #a78bfa, #6366f1)', backgroundSize: '200% 100%' }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex min-h-screen" style={{ background: '#f1f5f9' }}>
      {/* Overlay escuro para mobile quando sidebar está aberta */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden transition-opacity duration-300"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar - fixa no desktop, drawer no mobile */}
      <div
        className={`
          fixed inset-y-0 left-0 z-50 w-[260px]
          transform transition-transform duration-300 ease-in-out
          lg:relative lg:translate-x-0 lg:z-auto
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* Botão fechar no mobile (dentro da sidebar) */}
        <button
          onClick={() => setSidebarOpen(false)}
          className="absolute top-4 right-3 z-10 p-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-all lg:hidden"
        >
          <X className="w-5 h-5" />
        </button>
        <Sidebar onNavigate={() => setSidebarOpen(false)} />
      </div>

      {/* Conteúdo principal */}
      <main className="flex-1 overflow-auto min-w-0">
        {/* Top bar mobile com hamburger */}
        <div className="lg:hidden sticky top-0 z-30 flex items-center gap-3 px-4 py-3"
          style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)' }}
        >
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-all"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' }}
            >
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="text-[15px] font-bold text-white">
              Vortex <span className="text-indigo-300">Pay</span>
            </span>
          </div>
        </div>

        {/* Top accent gradient bar - visível apenas no desktop */}
        <div className="hidden lg:block h-1 w-full"
          style={{ background: 'linear-gradient(90deg, #6366f1 0%, #8b5cf6 25%, #a78bfa 50%, #10b981 75%, #34d399 100%)' }}
        />

        <div className="p-4 sm:p-6 lg:p-8 max-w-[1400px]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
