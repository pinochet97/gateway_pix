import { NavLink } from 'react-router-dom';
import { useState, useEffect } from 'react';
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
  ChevronLeft,
  ChevronRight,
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
  { name: 'Health', href: '/health', icon: Activity },
  { name: 'Configurações', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [darkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark';
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  return (
    <aside className={`flex flex-col ${collapsed ? 'w-[72px]' : 'w-[264px]'} bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 min-h-screen transition-all duration-300 relative select-none`}>
      {/* Collapse Toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-7 w-6 h-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full flex items-center justify-center shadow-sm hover:shadow-md transition-all z-10"
      >
        {collapsed
          ? <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
          : <ChevronLeft className="w-3.5 h-3.5 text-slate-500" />
        }
      </button>

      {/* Logo */}
      <div className={`flex items-center ${collapsed ? 'justify-center px-3' : 'px-5'} h-16 border-b border-slate-100 dark:border-slate-800`}>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
          <img src="/logo-icon.png" alt="Vortex" className="w-8 h-8 object-contain" />
        </div>
        {!collapsed && (
          <div className="ml-2.5">
            <h1 className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-white">
              Vortex <span className="text-indigo-600 dark:text-indigo-400">Pay</span>
            </h1>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className={`flex-1 ${collapsed ? 'px-2' : 'px-3'} py-4 space-y-0.5 overflow-y-auto`}>
        {navigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            end={item.href === '/'}
            title={collapsed ? item.name : undefined}
            className={({ isActive }) =>
              `flex items-center ${collapsed ? 'justify-center' : ''} gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-300'
              }`
            }
          >
            <item.icon className="w-[18px] h-[18px] flex-shrink-0" />
            {!collapsed && <span>{item.name}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User Info */}
      <div className={`${collapsed ? 'px-2' : 'px-3'} py-3 border-t border-slate-100 dark:border-slate-800`}>
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-2.5'} ${collapsed ? '' : 'px-2'}`}>
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-xs font-semibold text-white flex-shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() || 'A'}
          </div>
          {!collapsed && (
            <>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold truncate text-slate-800 dark:text-slate-200">{user?.name || 'Admin'}</p>
                <p className="text-[11px] text-slate-400 truncate">{user?.email || ''}</p>
              </div>
              <button
                onClick={logout}
                className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-md transition-all"
                title="Sair"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
