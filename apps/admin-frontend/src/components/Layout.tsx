import { Outlet, Navigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { useAuth } from '../hooks/useAuth';
import { Zap } from 'lucide-react';

export function Layout() {
  const { isAuthenticated, isLoading } = useAuth();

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
      <Sidebar />
      <main className="flex-1 overflow-auto">
        {/* Top accent gradient bar */}
        <div className="h-1 w-full"
          style={{ background: 'linear-gradient(90deg, #6366f1 0%, #8b5cf6 25%, #a78bfa 50%, #10b981 75%, #34d399 100%)' }}
        />
        <div className="p-6 lg:p-8 max-w-[1400px]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
