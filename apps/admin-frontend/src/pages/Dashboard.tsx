import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { clientsApi, chargesApi, payoutsApi, formatBRL, formatDate, getStatusColor } from '../services/api';
import {
  ArrowDownToLine, ArrowUpFromLine, Users, Clock,
  CheckCircle, XCircle, RefreshCw, TrendingUp, Activity, Wallet
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell
} from 'recharts';

interface StatCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ElementType;
  color: string;
  trend?: string;
  trendUp?: boolean;
  loading?: boolean;
}

function StatCard({ title, value, subtitle, icon: Icon, color, trend, trendUp, loading }: StatCardProps) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</p>
          {loading ? (
            <div className="h-9 w-28 bg-gray-200 dark:bg-gray-700 animate-pulse rounded-lg mt-2" />
          ) : (
            <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2 tracking-tight">{value}</p>
          )}
          <div className="flex items-center gap-2 mt-2">
            {trend && (
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${trendUp ? 'bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400'}`}>
                {trendUp ? '↑' : '↓'} {trend}
              </span>
            )}
            <p className="text-xs text-gray-400 dark:text-gray-500">{subtitle}</p>
          </div>
        </div>
        <div className={`p-3.5 rounded-2xl ${color} shadow-lg`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
}

// Mock chart data (in production, this comes from the API)
const volumeData = [
  { name: 'Seg', cobranças: 4200, payouts: 2400 },
  { name: 'Ter', cobranças: 3800, payouts: 1398 },
  { name: 'Qua', cobranças: 5200, payouts: 3800 },
  { name: 'Qui', cobranças: 4780, payouts: 3908 },
  { name: 'Sex', cobranças: 5890, payouts: 4800 },
  { name: 'Sáb', cobranças: 2390, payouts: 1800 },
  { name: 'Dom', cobranças: 1490, payouts: 900 },
];

const statusData = [
  { name: 'Pagas', value: 65, color: '#10B981' },
  { name: 'Pendentes', value: 20, color: '#F59E0B' },
  { name: 'Expiradas', value: 10, color: '#EF4444' },
  { name: 'Canceladas', value: 5, color: '#6B7280' },
];

const hourlyData = Array.from({ length: 24 }, (_, i) => ({
  hour: `${i.toString().padStart(2, '0')}h`,
  volume: Math.floor(Math.random() * 5000) + 500,
}));

interface Charge {
  id: string;
  amount: number;
  status: string;
  description?: string;
  created_at?: string;
  createdAt?: string;
}

interface Payout {
  id: string;
  amount: number;
  status: string;
  pix_key?: string;
  pixKey?: string;
  created_at?: string;
  createdAt?: string;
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

  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Bom dia' : now.getHours() < 18 ? 'Boa tarde' : 'Boa noite';

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            {greeting}, {user?.name?.split(' ')[0] || 'Admin'} 👋
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Aqui está o resumo da sua plataforma Pix hoje.
          </p>
        </div>
        <button
          onClick={fetchDashboard}
          className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl transition-all duration-200 shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Atualizar
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard
          title="Clientes Ativos"
          value={stats.activeClients.toString()}
          subtitle={`${stats.totalClients} total`}
          icon={Users}
          color="bg-gradient-to-br from-blue-500 to-blue-600"
          trend="+12%"
          trendUp={true}
          loading={loading}
        />
        <StatCard
          title="Volume Cobranças"
          value={formatBRL(stats.chargesAmount)}
          subtitle={`${stats.totalCharges} cobranças`}
          icon={ArrowDownToLine}
          color="bg-gradient-to-br from-emerald-500 to-emerald-600"
          trend="+8.2%"
          trendUp={true}
          loading={loading}
        />
        <StatCard
          title="Volume Payouts"
          value={formatBRL(stats.payoutsAmount)}
          subtitle={`${stats.totalPayouts} payouts`}
          icon={ArrowUpFromLine}
          color="bg-gradient-to-br from-orange-500 to-orange-600"
          trend="+5.1%"
          trendUp={true}
          loading={loading}
        />
        <StatCard
          title="KYC Pendente"
          value={stats.pendingKYC.toString()}
          subtitle="aguardando aprovação"
          icon={Activity}
          color="bg-gradient-to-br from-purple-500 to-purple-600"
          loading={loading}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Volume Chart */}
        <div className="xl:col-span-2 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Volume Semanal</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">Cobranças vs Payouts (R$)</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-emerald-500"></span> Cobranças</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-orange-500"></span> Payouts</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={volumeData}>
              <defs>
                <linearGradient id="colorCobr" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorPay" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F97316" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
              <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" />
              <Tooltip
                contentStyle={{ borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
                formatter={(value: number) => [`R$ ${(value / 100).toFixed(2)}`, '']}
              />
              <Area type="monotone" dataKey="cobranças" stroke="#10B981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorCobr)" />
              <Area type="monotone" dataKey="payouts" stroke="#F97316" strokeWidth={2.5} fillOpacity={1} fill="url(#colorPay)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Status Distribution */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Status das Cobranças</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Distribuição por status</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={80}
                paddingAngle={4}
                dataKey="value"
              >
                {statusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => [`${value}%`, '']} />
            </PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {statusData.map((item) => (
              <div key={item.name} className="flex items-center gap-2 text-sm">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }}></span>
                <span className="text-gray-600 dark:text-gray-400">{item.name}</span>
                <span className="font-semibold text-gray-900 dark:text-white ml-auto">{item.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Hourly Volume */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Volume por Hora</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Distribuição de transações nas últimas 24h</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <TrendingUp className="w-4 h-4" />
            <span>Pico: 14h</span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={hourlyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
            <XAxis dataKey="hour" tick={{ fontSize: 10 }} stroke="#9CA3AF" interval={2} />
            <YAxis tick={{ fontSize: 10 }} stroke="#9CA3AF" />
            <Tooltip
              contentStyle={{ borderRadius: '12px', border: '1px solid #e5e7eb' }}
              formatter={(value: number) => [`R$ ${(value / 100).toFixed(2)}`, 'Volume']}
            />
            <Bar dataKey="volume" fill="#6366F1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Wallet className="w-5 h-5 text-emerald-500" /> Últimas Cobranças
            </h2>
            <span className="text-xs text-gray-400">{recentCharges.length} recentes</span>
          </div>
          {recentCharges.length === 0 ? (
            <div className="flex items-center justify-center py-16 text-gray-400">
              <div className="text-center">
                <ArrowDownToLine className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm font-medium">Nenhuma cobrança registrada</p>
                <p className="text-xs mt-1">As cobranças aparecerão aqui</p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {recentCharges.map(charge => (
                <div key={charge.id} className="flex items-center justify-between p-3.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all duration-200 cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl transition-colors ${charge.status === 'PAID' ? 'bg-green-50 dark:bg-green-900/20 group-hover:bg-green-100' : 'bg-gray-50 dark:bg-gray-700 group-hover:bg-gray-100'}`}>
                      {charge.status === 'PAID' ? <CheckCircle className="w-4 h-4 text-green-500" /> : <Clock className="w-4 h-4 text-gray-400" />}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">{charge.description || 'Cobrança Pix'}</p>
                      <p className="text-xs text-gray-400">{formatDate(charge.created_at || charge.createdAt || '')}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-900 dark:text-white">{formatBRL(charge.amount)}</p>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${getStatusColor(charge.status)}`}>{charge.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <ArrowUpFromLine className="w-5 h-5 text-orange-500" /> Últimos Payouts
            </h2>
            <span className="text-xs text-gray-400">{recentPayouts.length} recentes</span>
          </div>
          {recentPayouts.length === 0 ? (
            <div className="flex items-center justify-center py-16 text-gray-400">
              <div className="text-center">
                <ArrowUpFromLine className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm font-medium">Nenhum payout registrado</p>
                <p className="text-xs mt-1">Os payouts aparecerão aqui</p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {recentPayouts.map(payout => (
                <div key={payout.id} className="flex items-center justify-between p-3.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all duration-200 cursor-pointer group">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl transition-colors ${payout.status === 'SUCCESS' ? 'bg-green-50 dark:bg-green-900/20' : payout.status === 'FAILED' ? 'bg-red-50 dark:bg-red-900/20' : 'bg-gray-50 dark:bg-gray-700'}`}>
                      {payout.status === 'SUCCESS' ? <CheckCircle className="w-4 h-4 text-green-500" /> :
                       payout.status === 'FAILED' ? <XCircle className="w-4 h-4 text-red-500" /> :
                       <Clock className="w-4 h-4 text-gray-400" />}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">{payout.pix_key || payout.pixKey}</p>
                      <p className="text-xs text-gray-400">{formatDate(payout.created_at || payout.createdAt || '')}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-900 dark:text-white">{formatBRL(payout.amount)}</p>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${getStatusColor(payout.status)}`}>{payout.status}</span>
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
