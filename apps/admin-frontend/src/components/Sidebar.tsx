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
  FileText,
  Moon,
  Sun,
  ChevronLeft,
  ChevronRight,
  Zap,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard, badge: '' },
  { name: 'Clientes', href: '/clients', icon: Users, badge: '' },
  { name: 'Cobranças', href: '/charges', icon: ArrowDownToLine, badge: '' },
  { name: 'Payouts', href: '/payouts', icon: ArrowUpFromLine, badge: '' },
  { name: 'Ledger', href: '/ledger', icon: BookOpen, badge: '' },
  { name: 'Antifraude', href: '/antifraud', icon: Shield, badge: '' },
  { name: 'Conciliação', href: '/reconciliation', icon: FileCheck, badge: '' },
  { name: 'Auditoria', href: '/audit', icon: FileText, badge: '' },
  { name: 'Health', href: '/health', icon: Activity, badge: '' },
  { name: 'Configurações', href: '/settings', icon: Settings, badge: '' },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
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
    <aside className={`flex flex-col ${collapsed ? 'w-20' : 'w-72'} bg-gradient-to-b from-gray-900 via-gray-900 to-gray-950 text-white min-h-screen transition-all duration-300 relative`}>
      {/* Collapse Toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-8 w-6 h-6 bg-indigo-600 hover:bg-indigo-500 rounded-full flex items-center justify-center shadow-lg transition-colors z-10"
      >
        {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
      </button>

      {/* Logo */}
      <div className={`flex items-center ${collapsed ? 'justify-center px-2' : 'px-6'} py-6 border-b border-gray-800/50`}>
        <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center font-bold text-sm shadow-lg shadow-indigo-500/20">
          <Zap className="w-5 h-5" />
        </div>
        {!collapsed && (
          <div className="ml-3">
            <h1 className="text-lg font-bold tracking-tight bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
              Pix Platform
            </h1>
            <p className="text-[10px] text-gray-500 font-medium tracking-wider uppercase">Admin Console</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className={`flex-1 ${collapsed ? 'px-2' : 'px-3'} py-4 space-y-1 overflow-y-auto`}>
        {!collapsed && (
          <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider px-3 mb-3">Menu Principal</p>
        )}
        {navigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            end={item.href === '/'}
            title={collapsed ? item.name : undefined}
            className={({ isActive }) =>
              `flex items-center ${collapsed ? 'justify-center' : ''} gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                  : 'text-gray-400 hover:bg-gray-800/60 hover:text-white'
              }`
            }
          >
            <item.icon className="w-5 h-5 flex-shrink-0" />
            {!collapsed && (
              <>
                <span className="flex-1">{item.name}</span>
                {item.badge && (
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-red-500 text-white rounded-full">{item.badge}</span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Dark Mode Toggle */}
      <div className={`${collapsed ? 'px-2' : 'px-4'} py-3`}>
        <button
          onClick={() => setDarkMode(!darkMode)}
          className={`flex items-center ${collapsed ? 'justify-center' : ''} gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:bg-gray-800/60 hover:text-white transition-all duration-200`}
          title={darkMode ? 'Modo Claro' : 'Modo Escuro'}
        >
          {darkMode ? <Sun className="w-5 h-5 text-yellow-400" /> : <Moon className="w-5 h-5" />}
          {!collapsed && <span>{darkMode ? 'Modo Claro' : 'Modo Escuro'}</span>}
        </button>
      </div>

      {/* User Info */}
      <div className={`${collapsed ? 'px-2' : 'px-4'} py-4 border-t border-gray-800/50`}>
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
          <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center text-sm font-bold shadow-lg shadow-indigo-500/20 flex-shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() || 'A'}
          </div>
          {!collapsed && (
            <>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate text-gray-200">{user?.name || 'Admin'}</p>
                <p className="text-[11px] text-gray-500 truncate">{user?.email || ''}</p>
              </div>
              <button
                onClick={logout}
                className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all duration-200"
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
