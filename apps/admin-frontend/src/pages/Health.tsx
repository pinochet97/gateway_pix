import { useState, useEffect } from 'react';
import { healthApi } from '../services/api';
import { Activity, Database, HardDrive, RefreshCw, CheckCircle2, XCircle } from 'lucide-react';

interface HealthData {
  status: string;
  version: string;
  uptime: number;
  timestamp: string;
  checks: {
    database: { status: string; latency?: number };
    memory: { used: number; total: number; percentage: number };
  };
}

export function Health() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchHealth = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await healthApi.check();
      setHealth(res.data.data);
    } catch {
      setError('Falha ao obter status de saúde do sistema');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const formatUptime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h}h ${m}m ${s}s`;
  };

  const StatusBadge = ({ status }: { status: string }) => {
    const isHealthy = status === 'healthy';
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium ${
          isHealthy
            ? 'bg-green-100 text-green-700'
            : 'bg-red-100 text-red-700'
        }`}
      >
        {isHealthy ? (
          <CheckCircle2 className="w-4 h-4" />
        ) : (
          <XCircle className="w-4 h-4" />
        )}
        {status.toUpperCase()}
      </span>
    );
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">System Health</h1>
          <p className="text-gray-500 mt-1">Monitoramento em tempo real do sistema</p>
        </div>
        <button
          onClick={fetchHealth}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Atualizar
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {health && (
        <div className="space-y-6">
          {/* Overall Status */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Activity className="w-8 h-8 text-indigo-500" />
                <div>
                  <h2 className="text-lg font-semibold">Status Geral</h2>
                  <p className="text-sm text-gray-500">v{health.version}</p>
                </div>
              </div>
              <StatusBadge status={health.status} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Uptime</p>
                <p className="text-sm font-semibold">{formatUptime(health.uptime)}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Última verificação</p>
                <p className="text-sm font-semibold">
                  {new Date(health.timestamp).toLocaleString('pt-BR')}
                </p>
              </div>
            </div>
          </div>

          {/* Database */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Database className="w-8 h-8 text-blue-500" />
                <div>
                  <h2 className="text-lg font-semibold">PostgreSQL</h2>
                  <p className="text-sm text-gray-500">Banco de dados principal</p>
                </div>
              </div>
              <StatusBadge status={health.checks.database.status} />
            </div>
            {health.checks.database.latency !== undefined && (
              <div className="mt-4 bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Latência</p>
                <p className="text-sm font-semibold">{health.checks.database.latency}ms</p>
              </div>
            )}
          </div>

          {/* Memory */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-4 mb-4">
              <HardDrive className="w-8 h-8 text-purple-500" />
              <div>
                <h2 className="text-lg font-semibold">Memória</h2>
                <p className="text-sm text-gray-500">Heap do Node.js</p>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Uso</span>
                <span className="font-medium">
                  {health.checks.memory.used}MB / {health.checks.memory.total}MB
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div
                  className={`h-2.5 rounded-full ${
                    health.checks.memory.percentage > 80
                      ? 'bg-red-500'
                      : health.checks.memory.percentage > 60
                      ? 'bg-yellow-500'
                      : 'bg-green-500'
                  }`}
                  style={{ width: `${health.checks.memory.percentage}%` }}
                />
              </div>
              <p className="text-xs text-gray-400 text-right">
                {health.checks.memory.percentage}% utilizado
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
