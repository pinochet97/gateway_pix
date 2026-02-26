import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useClientAuth } from '../hooks/useClientAuth';
import {
  LayoutDashboard,
  Receipt,
  ArrowUpRight,
  BookOpen,
  Key,
  Webhook,
  LogOut,
  Menu,
  X,
  Zap,
  Bell,
  Settings,
  Shield,
} from 'lucide-react';
import { useState, useEffect, createContext, useContext, useCallback } from 'react';

/* ============================================
   TOAST SYSTEM
   ============================================ */
interface Toast {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

interface ToastContextType {
  addToast: (type: Toast['type'], message: string) => void;
}

export const ToastContext = createContext<ToastContextType>({ addToast: () => {} });
export const useToast = () => useContext(ToastContext);

function ToastContainer({ toasts, onRemove }: { toasts: Toast[]; onRemove: (id: string) => void }) {
  return (
    <div className="fixed top-4 right-4 z-[200] flex flex-col gap-3 max-w-[calc(100vw-2rem)] sm:max-w-sm">
      {toasts.map((toast) => {
        const colors = {
          success: { border: '#86efac', dot: '#10b981' },
          error: { border: '#fca5a5', dot: '#ef4444' },
          warning: { border: '#fcd34d', dot: '#f59e0b' },
          info: { border: '#93c5fd', dot: '#3b82f6' },
        };
        const c = colors[toast.type];
        return (
          <div
            key={toast.id}
            className="toast flex items-center gap-3 px-4 py-3 rounded-xl bg-white shadow-xl"
            style={{ borderLeft: `4px solid ${c.border}` }}
          >
            <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: c.dot }} />
            <p className="text-sm font-medium text-slate-700 flex-1">{toast.message}</p>
            <button onClick={() => onRemove(toast.id)} className="text-slate-400 hover:text-slate-600 flex-shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

/* ============================================
   NAVIGATION CONFIG
   ============================================ */
const navSections = [
  {
    title: 'Principal',
    items: [
      { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/charges', icon: Receipt, label: 'Cobranças' },
      { to: '/payouts', icon: ArrowUpRight, label: 'Payouts' },
      { to: '/statement', icon: BookOpen, label: 'Extrato' },
    ],
  },
  {
    title: 'Integração',
    items: [
      { to: '/api-keys', icon: Key, label: 'Chaves de API' },
      { to: '/webhooks', icon: Webhook, label: 'Webhooks' },
    ],
  },
  {
    title: 'Conta',
    items: [
      { to: '/settings', icon: Settings, label: 'Configurações' },
    ],
  },
];

const pageTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/charges': 'Cobranças',
  '/payouts': 'Payouts',
  '/statement': 'Extrato',
  '/api-keys': 'Chaves de API',
  '/webhooks': 'Webhooks',
  '/settings': 'Configurações',
};

/* ============================================
   SIDEBAR CONTENT (shared between mobile/desktop)
   ============================================ */
function SidebarContent({
  user,
  onLogout,
  onClose,
  isMobile,
}: {
  user: any;
  onLogout: () => void;
  onClose?: () => void;
  isMobile: boolean;
}) {
  const getInitials = (name: string) =>
    name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'VP';

  const kycBadge = () => {
    if (user?.kyc_status === 'APPROVED') return { bg: 'bg-emerald-500/20', text: 'text-emerald-300', label: 'Verificado' };
    if (user?.kyc_status === 'PENDING') return { bg: 'bg-amber-500/20', text: 'text-amber-300', label: 'Pendente' };
    return { bg: 'bg-red-500/20', text: 'text-red-300', label: 'Não verificado' };
  };
  const kyc = kycBadge();

  return (
    <div className="h-full flex flex-col" style={{ background: 'linear-gradient(180deg, #0f0a2e 0%, #1e1b4b 40%, #312e81 100%)' }}>
      {/* Logo */}
      <div className="h-16 flex items-center justify-between px-5 border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a78bfa 100%)' }}
          >
            <Zap className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="font-bold text-white text-sm tracking-tight block leading-tight">Vortex Pay</span>
            <span className="text-[9px] text-indigo-400/50 font-medium tracking-wider uppercase">Portal do Cliente</span>
          </div>
        </div>
        {isMobile && onClose && (
          <button className="p-1.5 rounded-lg hover:bg-white/10 transition-colors" onClick={onClose}>
            <X className="w-5 h-5 text-white/60" />
          </button>
        )}
      </div>

      {/* User card */}
      <div className="mx-3 mt-4 mb-1 p-3.5 rounded-xl" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-2.5">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' }}
          >
            {getInitials(user?.name || '')}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-white truncate">{user?.name}</p>
            <p className="text-[10px] text-indigo-300/40 truncate">{user?.email}</p>
          </div>
        </div>
        <div className="mt-2.5">
          <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-semibold ${kyc.bg} ${kyc.text}`}>
            <Shield className="w-2.5 h-2.5" />
            {kyc.label}
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 overflow-y-auto">
        {navSections.map((section, si) => (
          <div key={section.title} className={si > 0 ? 'mt-5' : ''}>
            <p className="text-[9px] font-bold text-indigo-400/30 uppercase tracking-[0.12em] px-3 mb-1.5">
              {section.title}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={isMobile ? onClose : undefined}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-all duration-200 ${
                      isActive
                        ? 'text-white bg-white/[0.12] font-semibold'
                        : 'text-white/50 hover:text-white/80 hover:bg-white/[0.06]'
                    }`
                  }
                >
                  <item.icon className="w-[16px] h-[16px] flex-shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* System status */}
      <div className="mx-3 mb-2 px-3 py-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)' }}>
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] text-indigo-300/40 font-medium">Sistema operacional</span>
        </div>
      </div>

      {/* Logout */}
      <div className="px-3 pb-4 pt-2 border-t border-white/[0.06]">
        <button
          onClick={onLogout}
          className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-lg text-[13px] font-medium text-red-300/60 hover:bg-red-500/10 hover:text-red-300 transition-all duration-200"
        >
          <LogOut className="w-4 h-4" />
          Sair da conta
        </button>
      </div>
    </div>
  );
}

/* ============================================
   LAYOUT COMPONENT
   ============================================ */
export default function Layout() {
  const { user, logout } = useClientAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((type: Toast['type'], message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const currentPageTitle = pageTitles[location.pathname] || 'Portal';

  // Close sidebar on route change
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Prevent body scroll when sidebar is open on mobile
  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [sidebarOpen]);

  return (
    <ToastContext.Provider value={{ addToast }}>
      <div className="min-h-screen min-h-[100dvh] bg-[#f8fafc]">
        {/* Toast notifications */}
        <ToastContainer toasts={toasts} onRemove={removeToast} />

        {/* ===== MOBILE SIDEBAR (drawer) ===== */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-[100] lg:hidden">
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
            />
            {/* Drawer */}
            <div className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] shadow-2xl animate-fade-in-left">
              <SidebarContent user={user} onLogout={handleLogout} onClose={() => setSidebarOpen(false)} isMobile={true} />
            </div>
          </div>
        )}

        {/* ===== DESKTOP LAYOUT ===== */}
        <div className="flex h-screen h-[100dvh]">
          {/* Desktop sidebar (always visible on lg+) */}
          <aside className="hidden lg:block w-[260px] flex-shrink-0">
            <SidebarContent user={user} onLogout={handleLogout} isMobile={false} />
          </aside>

          {/* Main content area */}
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            {/* Top bar */}
            <header className="h-14 lg:h-16 bg-white/80 backdrop-blur-xl border-b border-slate-200/60 flex items-center px-4 lg:px-6 sticky top-0 z-30 flex-shrink-0">
              <button
                className="lg:hidden mr-3 p-2 -ml-1 rounded-lg hover:bg-slate-100 active:bg-slate-200 transition-colors"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="w-5 h-5 text-slate-600" />
              </button>

              <h1 className="text-base lg:text-[17px] font-bold text-slate-900">{currentPageTitle}</h1>

              <div className="ml-auto flex items-center gap-2">
                <button className="relative p-2 rounded-lg hover:bg-slate-100 transition-colors">
                  <Bell className="w-[18px] h-[18px] text-slate-500" />
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 ring-2 ring-white" />
                </button>

                {/* Desktop user info */}
                <div className="hidden md:flex items-center gap-2.5 pl-2.5 border-l border-slate-200">
                  <div className="text-right">
                    <p className="text-[12px] font-semibold text-slate-700 leading-tight">{user?.name}</p>
                    <p className="text-[10px] text-slate-400">{user?.type === 'PJ' ? 'Pessoa Jurídica' : 'Pessoa Física'}</p>
                  </div>
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-bold text-white"
                    style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' }}
                  >
                    {user?.name?.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2) || 'VP'}
                  </div>
                </div>
              </div>
            </header>

            {/* Page content */}
            <main className="flex-1 overflow-auto p-4 sm:p-5 lg:p-8">
              <Outlet />
            </main>
          </div>
        </div>
      </div>
    </ToastContext.Provider>
  );
}
