import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { clientsApi, chargesApi, payoutsApi, formatBRL, formatDate, getStatusColor } from '../services/api';
import {
  ArrowDownToLine, ArrowUpFromLine, Users, Clock,
  CheckCircle, XCircle, RefreshCw
} from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ElementType;
  color: string;
  loading?: boolean;
}

function StatCard({ title, value, subtitle, icon: Icon, color, loading }: StatCardProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          {loading ? (
            <div className="h-8 w-24 bg-gray-200 animate-pulse rounded mt-1" />
          ) : (
            <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          )}
          <p className="text-xs text-gray-400 mt-1">{subtitle}</p>
        </div>
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
      </div>
    </div>
  );
}

interface Charge {
  id: string;
  amount: number;
  status: string;
  description?: string;
  createdAt: string;
}

interface Payout {
  id: string;
  amount: number;
  status: string;
  pixKey: string;
  createdAt: string;
}

export function Dashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalClients: 0,
    activeClients: 0,
    pendingKYC: 0,
    totalCharges: 0,
    chargesAmount: 0,
    totalPayouts: 0,
    payoutsAmount: 0,
  });
  const [recentCharges, setRecentCharges] = useState<Charge[]>([]);
  const [recentPayouts, setRecentPayouts] = useState<Payout[]>([]);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const [clientsRes, chargesRes, payoutsRes] = await Promise.all([
        clientsApi.list({ perPage: 1 }).catch(() => ({ data: { data: { total: 0, clients: [] } } })),
        chargesApi.list({ perPage: 5 }).catch(() => ({ data: { data: { total: 0, charges: [] } } })),
        payoutsApi.list({ perPage: 5 }).catch(() => ({ data: { data: { total: 0, payouts: [] } } })),
      ]);

      const activeRes = await clientsApi.list({ perPage: 1, status: 'ACTIVE' }).catch(() => ({ data: { data: { total: 0 } } }));
      const pendingRes = await clientsApi.list({ perPage: 1, kycStatus: 'PENDING' }).catch(() => ({ data: { data: { total: 0 } } }));

      setStats({
        totalClients: clientsRes.data.data.total || 0,
        activeClients: activeRes.data.data.total || 0,
        pendingKYC: pendingRes.data.data.total || 0,
        totalCharges: chargesRes.data.data.total || 0,
        chargesAmount: (chargesRes.data.data.charges || []).reduce((sum: number, c: Charge) => sum + (c.status === 'PAID' ? c.amount : 0), 0),
        totalPayouts: payoutsRes.data.data.total || 0,
        payoutsAmount: (payoutsRes.data.data.payouts || []).reduce((sum: number, p: Payout) => sum + (p.status === 'SUCCESS' ? p.amount : 0), 0),
      });

      setRecentCharges(chargesRes.data.data.charges || []);
      setRecentPayouts(payoutsRes.data.data.payouts || []);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchDashboard(); }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 mt-1">
            Bem-vindo, {user?.name || 'Administrador'}. Visão geral da plataforma.
          </p>
        </div>
        <button onClick={fetchDashboard} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Atualizar
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <StatCard title="Clientes Ativos" value={stats.activeClients.toString()} subtitle={`${stats.totalClients} total | ${stats.pendingKYC} KYC pendente`} icon={Users} color="bg-blue-500" loading={loading} />
        <StatCard title="Cobranças" value={formatBRL(stats.chargesAmount)} subtitle={`${stats.totalCharges} cobranças registradas`} icon={ArrowDownToLine} color="bg-green-500" loading={loading} />
        <StatCard title="Payouts" value={formatBRL(stats.payoutsAmount)} subtitle={`${stats.totalPayouts} payouts registrados`} icon={ArrowUpFromLine} color="bg-orange-500" loading={loading} />
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Últimas Cobranças</h2>
          {recentCharges.length === 0 ? (
            <div className="flex items-center justify-center py-12 text-gray-400">
              <div className="text-center">
                <ArrowDownToLine className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Nenhuma cobrança registrada</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {recentCharges.map(charge => (
                <div key={charge.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${charge.status === 'PAID' ? 'bg-green-50' : 'bg-gray-50'}`}>
                      {charge.status === 'PAID' ? <CheckCircle className="w-4 h-4 text-green-500" /> : <Clock className="w-4 h-4 text-gray-400" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{charge.description || 'Cobrança Pix'}</p>
                      <p className="text-xs text-gray-400">{formatDate(charge.createdAt)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">{formatBRL(charge.amount)}</p>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(charge.status)}`}>{charge.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Últimos Payouts</h2>
          {recentPayouts.length === 0 ? (
            <div className="flex items-center justify-center py-12 text-gray-400">
              <div className="text-center">
                <ArrowUpFromLine className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Nenhum payout registrado</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {recentPayouts.map(payout => (
                <div key={payout.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${payout.status === 'SUCCESS' ? 'bg-green-50' : payout.status === 'FAILED' ? 'bg-red-50' : 'bg-gray-50'}`}>
                      {payout.status === 'SUCCESS' ? <CheckCircle className="w-4 h-4 text-green-500" /> :
                       payout.status === 'FAILED' ? <XCircle className="w-4 h-4 text-red-500" /> :
                       <Clock className="w-4 h-4 text-gray-400" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{payout.pixKey}</p>
                      <p className="text-xs text-gray-400">{formatDate(payout.createdAt)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">{formatBRL(payout.amount)}</p>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(payout.status)}`}>{payout.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
