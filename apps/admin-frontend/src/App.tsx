import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Health } from './pages/Health';
import { Clients } from './pages/Clients';
import { Charges } from './pages/Charges';
import { Payouts } from './pages/Payouts';
import { Ledger } from './pages/Ledger';
import { AuditLog } from './pages/AuditLog';
import { Reconciliation } from './pages/Reconciliation';
import { Antifraud } from './pages/Antifraud';
import { Settings } from './pages/Settings';
import Jobs from './pages/Jobs';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="health" element={<Health />} />
            <Route path="clients" element={<Clients />} />
            <Route path="charges" element={<Charges />} />
            <Route path="payouts" element={<Payouts />} />
            <Route path="ledger" element={<Ledger />} />
            <Route path="audit" element={<AuditLog />} />
            <Route path="reconciliation" element={<Reconciliation />} />
            <Route path="antifraud" element={<Antifraud />} />
            <Route path="jobs" element={<Jobs />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
