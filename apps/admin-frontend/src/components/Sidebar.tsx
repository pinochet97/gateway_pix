import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ArrowDownToLine,
  ArrowUpFromLine,
  BookOpen,
  Shield,
  FileCheck,
  Settings,
  LogOut,
  Activity,
  ScrollText,
  Zap,
  Timer,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Clientes', href: '/clients', icon: Users },
  { name: 'Cobranças', href: '/charges', icon: ArrowDownToLine },
  { name: 'Payouts', href: '/payouts', icon: ArrowUpFromLine },
  { name: 'Ledger', href: '/ledger', icon: BookOpen },
  { name: 'Antifraude', href: '/antifraud', icon: Shield },
  { name: 'Conciliação', href: '/reconciliation', icon: FileCheck },
  { name: 'Auditoria', href: '/audit', icon: ScrollText },
  { name: 'Jobs', href: '/jobs', icon: Timer },
  { name: 'Health', href: '/health', icon: Activity },
  { name: 'Configurações', href: '/settings', icon: Settings },
];

interface SidebarProps {
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const { user, logout } = useAuth();

  return (
    <aside className="flex flex-col w-[260px] h-full min-h-screen relative select-none overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #1e1b4b 0%, #312e81 50%, #3730a3 100%)' }}
    >
      {/* Decorative gradient orb */}
      <div className="absolute top-0 right-0 w-40 h-40 opacity-20 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #818cf8 0%, transparent 70%)' }}
      />
      <div className="absolute bottom-20 left-0 w-32 h-32 opacity-10 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #a78bfa 0%, transparent 70%)' }}
      />

      {/* Logo */}
      <div className="flex items-center px-6 h-[72px] relative">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' }}
        >
          <Zap className="w-5 h-5 text-white" />
        </div>
        <div className="ml-3">
          <h1 className="text-[17px] font-bold tracking-tight text-white">
            Vortex <span className="text-indigo-300">Pay</span>
          </h1>
          <p className="text-[10px] font-medium text-indigo-400 tracking-widest uppercase">Admin Console</p>
        </div>
      </div>

      {/* Divider */}
      <div className="mx-5 h-px bg-white/10" />

      {/* Navigation */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {navigation.map((item, index) => (
          <NavLink
            key={item.name}
            to={item.href}
            end={item.href === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              `nav-item group ${isActive ? 'active' : ''}`
            }
            style={{ animationDelay: `${index * 0.03}s` }}
          >
            <div className="w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300"
              style={{ background: 'rgba(255,255,255,0.06)' }}
            >
              <item.icon className="w-[16px] h-[16px]" />
            </div>
            <span className="text-[13px]">{item.name}</span>
          </NavLink>
        ))}
      </nav>

      {/* Status indicator */}
      <div className="mx-5 mb-3">
        <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.06)' }}>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] font-medium text-emerald-400">Sistema operacional</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full rounded-full transition-all duration-1000"
              style={{ width: '99.9%', background: 'linear-gradient(90deg, #10b981 0%, #34d399 100%)' }}
            />
          </div>
          <p className="text-[10px] text-indigo-400 mt-1.5">Uptime: 99.9%</p>
        </div>
      </div>

      {/* Divider */}
      <div className="mx-5 h-px bg-white/10" />

      {/* User Info */}
      <div className="px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #6366f1 0%, #a78bfa 100%)' }}
          >
            {user?.name?.charAt(0)?.toUpperCase() || 'A'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold truncate text-white">{user?.name || 'Administrador'}</p>
            <p className="text-[11px] text-indigo-400 truncate">{user?.email || ''}</p>
          </div>
          <button
            onClick={logout}
            className="p-2 text-indigo-400 hover:text-red-400 hover:bg-white/5 rounded-lg transition-all duration-200"
            title="Sair"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
