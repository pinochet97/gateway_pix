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

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, token } = useClientAuth();
  if (!token) return <Navigate to="/login" replace />;
  if (!isAuthenticated) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full" />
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
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ClientAuthProvider>
    </BrowserRouter>
  );
}
