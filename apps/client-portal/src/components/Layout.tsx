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
  ChevronRight,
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
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-3 max-w-sm">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="toast flex items-center gap-3 px-4 py-3 rounded-xl bg-white border shadow-xl"
          style={{
            borderColor: toast.type === 'success' ? '#86efac' : toast.type === 'error' ? '#fca5a5' : toast.type === 'warning' ? '#fcd34d' : '#93c5fd',
          }}
        >
          <div
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{
              background: toast.type === 'success' ? '#10b981' : toast.type === 'error' ? '#ef4444' : toast.type === 'warning' ? '#f59e0b' : '#3b82f6',
            }}
          />
          <p className="text-sm font-medium text-slate-700 flex-1">{toast.message}</p>
          <button onClick={() => onRemove(toast.id)} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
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

/* ============================================
   PAGE TITLES
   ============================================ */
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

  const currentPageTitle = pageTitles[location.pathname] || 'Portal do Cliente';

  // Close sidebar on route change (mobile)
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const getInitials = (name: string) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'VP';
  };

  const kycBadge = () => {
    if (user?.kyc_status === 'APPROVED') return { bg: 'bg-emerald-500/20', text: 'text-emerald-300', icon: Shield, label: 'Verificado' };
    if (user?.kyc_status === 'PENDING') return { bg: 'bg-amber-500/20', text: 'text-amber-300', icon: Shield, label: 'Pendente' };
    return { bg: 'bg-red-500/20', text: 'text-red-300', icon: Shield, label: 'Não verificado' };
  };

  const kyc = kycBadge();

  return (
    <ToastContext.Provider value={{ addToast }}>
      <div className="min-h-screen bg-[#f8fafc] flex">
        {/* Toast notifications */}
        <ToastContainer toasts={toasts} onRemove={removeToast} />

        {/* Mobile overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden modal-overlay" onClick={() => setSidebarOpen(false)} />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-50 w-[272px] transform transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
          style={{ background: 'linear-gradient(180deg, #0f0a2e 0%, #1e1b4b 40%, #312e81 100%)' }}
        >
          <div className="h-full flex flex-col">
            {/* Logo */}
            <div className="h-[72px] flex items-center justify-between px-6 border-b border-white/8">
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shadow-lg"
                  style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a78bfa 100%)' }}
                >
                  <Zap className="w-[18px] h-[18px] text-white" />
                </div>
                <div>
                  <span className="font-bold text-white text-[15px] tracking-tight block leading-tight">Vortex Pay</span>
                  <span className="text-[10px] text-indigo-400/60 font-medium tracking-wider uppercase">Portal do Cliente</span>
                </div>
              </div>
              <button className="lg:hidden p-1" onClick={() => setSidebarOpen(false)}>
                <X className="w-5 h-5 text-white/60" />
              </button>
            </div>

            {/* User card */}
            <div className="mx-4 mt-5 mb-2 p-4 rounded-xl" style={{ background: 'rgba(255,255,255,0.06)' }}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-white" style={{ background: 'var(--gradient-primary)' }}>
                  {getInitials(user?.name || '')}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
                  <p className="text-[11px] text-indigo-300/50 truncate">{user?.email}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 text-[10px] px-2.5 py-1 rounded-full font-semibold ${kyc.bg} ${kyc.text}`}>
                  <kyc.icon className="w-3 h-3" />
                  {kyc.label}
                </span>
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-4 py-3 overflow-y-auto">
              {navSections.map((section, si) => (
                <div key={section.title} className={si > 0 ? 'mt-6' : ''}>
                  <p className="text-[10px] font-bold text-indigo-400/40 uppercase tracking-[0.12em] px-3 mb-2">
                    {section.title}
                  </p>
                  <div className="space-y-1">
                    {section.items.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to === '/'}
                        className={({ isActive }) =>
                          `nav-item ${isActive ? 'active' : ''}`
                        }
                      >
                        <item.icon className="w-[18px] h-[18px]" />
                        <span className="flex-1">{item.label}</span>
                        <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </NavLink>
                    ))}
                  </div>
                </div>
              ))}
            </nav>

            {/* System status */}
            <div className="mx-4 mb-3 p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)' }}>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[11px] text-indigo-300/50 font-medium">Sistema operacional</span>
              </div>
            </div>

            {/* Logout */}
            <div className="p-4 border-t border-white/8">
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 w-full px-4 py-2.5 rounded-xl text-sm font-medium text-red-300/70 hover:bg-red-500/10 hover:text-red-300 transition-all duration-200"
              >
                <LogOut className="w-[18px] h-[18px]" />
                Sair da conta
              </button>
            </div>
          </div>
        </aside>

        {/* Main content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top bar */}
          <header className="h-[72px] bg-white/80 backdrop-blur-xl border-b border-slate-200/60 flex items-center px-6 sticky top-0 z-30">
            <button className="lg:hidden mr-4 p-2 -ml-2 rounded-xl hover:bg-slate-100 transition-colors" onClick={() => setSidebarOpen(true)}>
              <Menu className="w-5 h-5 text-slate-600" />
            </button>

            {/* Breadcrumb */}
            <div className="flex items-center gap-2">
              <h1 className="text-[17px] font-bold text-slate-900">{currentPageTitle}</h1>
            </div>

            <div className="ml-auto flex items-center gap-3">
              {/* Notifications */}
              <button className="relative p-2.5 rounded-xl hover:bg-slate-100 transition-colors">
                <Bell className="w-[18px] h-[18px] text-slate-500" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-500 ring-2 ring-white" />
              </button>

              {/* User avatar */}
              <div className="hidden sm:flex items-center gap-3 pl-3 border-l border-slate-200">
                <div className="text-right">
                  <p className="text-[13px] font-semibold text-slate-700">{user?.name}</p>
                  <p className="text-[11px] text-slate-400">{user?.type === 'PJ' ? 'Pessoa Jurídica' : 'Pessoa Física'}</p>
                </div>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold text-white" style={{ background: 'var(--gradient-primary)' }}>
                  {getInitials(user?.name || '')}
                </div>
              </div>
            </div>
          </header>

          {/* Page content */}
          <main className="flex-1 p-6 lg:p-8 overflow-auto">
            <div className="page-enter">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </ToastContext.Provider>
  );
}
