import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ClientAuthProvider, useClientAuth } from './hooks/useClientAuth';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Charges from './pages/Charges';
import Payouts from './pages/Payouts';
import Statement from './pages/Statement';
import ApiKeys from './pages/ApiKeys';
import Webhooks from './pages/Webhooks';
import Settings from './pages/Settings';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, token } = useClientAuth();
  if (!token) return <Navigate to="/login" replace />;
  if (!isAuthenticated) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        <p className="text-sm text-slate-400 font-medium">Carregando...</p>
      </div>
    </div>
  );
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <ClientAuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="charges" element={<Charges />} />
            <Route path="payouts" element={<Payouts />} />
            <Route path="statement" element={<Statement />} />
            <Route path="api-keys" element={<ApiKeys />} />
            <Route path="webhooks" element={<Webhooks />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ClientAuthProvider>
    </BrowserRouter>
  );
}
