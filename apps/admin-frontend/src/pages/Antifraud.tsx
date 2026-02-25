import { useState, useEffect } from 'react';
import { chargesApi, payoutsApi, clientsApi, formatBRL, formatDate } from '../services/api';
import { Shield, AlertTriangle, CheckCircle, XCircle, TrendingUp, Users, Zap } from 'lucide-react';

interface Alert {
  id: string;
  type: 'HIGH_VALUE' | 'RAPID_TRANSACTIONS' | 'NEW_CLIENT' | 'FAILED_PAYOUT' | 'SUSPICIOUS_PATTERN';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  resourceType: string;
  resourceId: string;
  clientName?: string;
  amount?: number;
  createdAt: string;
  status: 'OPEN' | 'REVIEWED' | 'DISMISSED';
}

export function Antifraud() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'OPEN' | 'REVIEWED' | 'DISMISSED'>('all');
  const [stats, setStats] = useState({ total: 0, open: 0, high: 0, reviewed: 0 });

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      // Generate alerts from actual data analysis
      const generatedAlerts: Alert[] = [];

      // Check for high-value charges
      const chargesRes = await chargesApi.list({ perPage: 50 });
      const charges = chargesRes.data.data.charges || [];
      for (const charge of charges) {
        if (charge.amount >= 500000) { // R$5000+
          generatedAlerts.push({
            id: `alert-charge-${charge.id}`,
            type: 'HIGH_VALUE',
            severity: charge.amount >= 1000000 ? 'HIGH' : 'MEDIUM',
            description: `Cobrança de alto valor: ${formatBRL(charge.amount)}`,
            resourceType: 'charge',
            resourceId: charge.id,
            amount: charge.amount,
            createdAt: charge.createdAt,
            status: 'OPEN',
          });
        }
      }

      // Check for failed payouts
      const payoutsRes = await payoutsApi.list({ perPage: 50 });
      const payouts = payoutsRes.data.data.payouts || [];
      for (const payout of payouts) {
        if (payout.status === 'FAILED') {
          generatedAlerts.push({
            id: `alert-payout-${payout.id}`,
            type: 'FAILED_PAYOUT',
            severity: 'MEDIUM',
            description: `Payout falhou: ${payout.failureReason || 'motivo desconhecido'}`,
            resourceType: 'payout',
            resourceId: payout.id,
            amount: payout.amount,
            createdAt: payout.createdAt || new Date().toISOString(),
            status: 'OPEN',
          });
        }
      }

      // Check for new clients with pending KYC
      const pendingRes = await clientsApi.list({ perPage: 50, kycStatus: 'PENDING' });
      const pendingClients = pendingRes.data.data.clients || [];
      for (const client of pendingClients) {
        generatedAlerts.push({
          id: `alert-kyc-${client.id}`,
          type: 'NEW_CLIENT',
          severity: 'LOW',
          description: `Novo cliente com KYC pendente: ${client.name || client.companyName}`,
          resourceType: 'client',
          resourceId: client.id,
          clientName: client.name || client.companyName,
          createdAt: client.createdAt,
          status: 'OPEN',
        });
      }

      setAlerts(generatedAlerts.sort((a, b) => {
        const sevOrder = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
        return (sevOrder[a.severity] || 4) - (sevOrder[b.severity] || 4);
      }));

      const open = generatedAlerts.filter(a => a.status === 'OPEN').length;
      const high = generatedAlerts.filter(a => a.severity === 'HIGH' || a.severity === 'CRITICAL').length;
      setStats({ total: generatedAlerts.length, open, high, reviewed: 0 });
    } catch { setAlerts([]); }
    finally { setLoading(false); }
  };

  const dismissAlert = (id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, status: 'DISMISSED' as const } : a));
  };

  const reviewAlert = (id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, status: 'REVIEWED' as const } : a));
  };

  const filtered = filter === 'all' ? alerts : alerts.filter(a => a.status === filter);

  const severityColors: Record<string, string> = {
    LOW: 'bg-blue-100 text-blue-800',
    MEDIUM: 'bg-yellow-100 text-yellow-800',
    HIGH: 'bg-orange-100 text-orange-800',
    CRITICAL: 'bg-red-100 text-red-800',
  };

  const typeIcons: Record<string, React.ElementType> = {
    HIGH_VALUE: TrendingUp,
    RAPID_TRANSACTIONS: Zap,
    NEW_CLIENT: Users,
    FAILED_PAYOUT: XCircle,
    SUSPICIOUS_PATTERN: AlertTriangle,
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Antifraude</h1>
        <p className="text-sm text-gray-500 mt-1">Monitoramento e alertas de segurança</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          <p className="text-xs text-gray-500 mt-1">Total de Alertas</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-yellow-600">{stats.open}</p>
          <p className="text-xs text-gray-500 mt-1">Em Aberto</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-red-600">{stats.high}</p>
          <p className="text-xs text-gray-500 mt-1">Alta Severidade</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-green-600">{stats.reviewed}</p>
          <p className="text-xs text-gray-500 mt-1">Revisados</p>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
        <div className="flex gap-2">
          {(['all', 'OPEN', 'REVIEWED', 'DISMISSED'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === f ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}>
              {f === 'all' ? 'Todos' : f === 'OPEN' ? 'Em Aberto' : f === 'REVIEWED' ? 'Revisados' : 'Descartados'}
            </button>
          ))}
        </div>
      </div>

      {/* Alerts */}
      <div className="space-y-3">
        {loading ? (
          <div className="bg-white rounded-xl border border-gray-200 flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 flex flex-col items-center justify-center py-16 text-gray-400">
            <Shield className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-sm font-medium">Nenhum alerta encontrado</p>
            <p className="text-xs mt-1">O sistema está monitorando as transações</p>
          </div>
        ) : (
          filtered.map(alert => {
            const TypeIcon = typeIcons[alert.type] || AlertTriangle;
            return (
              <div key={alert.id} className={`bg-white rounded-xl border p-4 transition-all ${
                alert.status === 'DISMISSED' ? 'border-gray-200 opacity-60' :
                alert.severity === 'HIGH' || alert.severity === 'CRITICAL' ? 'border-red-200' : 'border-gray-200'
              }`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${
                      alert.severity === 'HIGH' || alert.severity === 'CRITICAL' ? 'bg-red-50' :
                      alert.severity === 'MEDIUM' ? 'bg-yellow-50' : 'bg-blue-50'
                    }`}>
                      <TypeIcon className={`w-5 h-5 ${
                        alert.severity === 'HIGH' || alert.severity === 'CRITICAL' ? 'text-red-500' :
                        alert.severity === 'MEDIUM' ? 'text-yellow-500' : 'text-blue-500'
                      }`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${severityColors[alert.severity]}`}>
                          {alert.severity}
                        </span>
                        <span className="text-xs text-gray-400">{alert.type.replace(/_/g, ' ')}</span>
                      </div>
                      <p className="text-sm font-medium text-gray-900">{alert.description}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {formatDate(alert.createdAt)} | {alert.resourceType}: {alert.resourceId.slice(0, 8)}...
                        {alert.amount ? ` | ${formatBRL(alert.amount)}` : ''}
                      </p>
                    </div>
                  </div>
                  {alert.status === 'OPEN' && (
                    <div className="flex gap-1">
                      <button onClick={() => reviewAlert(alert.id)} className="p-1.5 hover:bg-green-50 rounded-lg" title="Marcar como revisado">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      </button>
                      <button onClick={() => dismissAlert(alert.id)} className="p-1.5 hover:bg-gray-100 rounded-lg" title="Descartar">
                        <XCircle className="w-4 h-4 text-gray-400" />
                      </button>
                    </div>
                  )}
                  {alert.status !== 'OPEN' && (
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      alert.status === 'REVIEWED' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {alert.status === 'REVIEWED' ? 'Revisado' : 'Descartado'}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
