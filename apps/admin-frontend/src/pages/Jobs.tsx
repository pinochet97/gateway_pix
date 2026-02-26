import { useState, useEffect } from 'react';
import { api } from '../services/api';

interface Job {
  name: string;
  intervalMs: number;
  isRunning: boolean;
  lastRun?: string;
  runCount: number;
  errorCount: number;
}

const JOB_DESCRIPTIONS: Record<string, { title: string; description: string; icon: string; color: string }> = {
  'balance-release': {
    title: 'Liberação de Saldo',
    description: 'Move saldo de pendente para disponível após o prazo de retenção (D+1/D+2)',
    icon: '💰',
    color: 'from-emerald-500 to-teal-600',
  },
  'auto-approve-payout': {
    title: 'Auto-Aprovação de Payouts',
    description: 'Aprova automaticamente payouts de clientes confiáveis dentro dos limites',
    icon: '✅',
    color: 'from-blue-500 to-indigo-600',
  },
  'antifraud-engine': {
    title: 'Motor de Antifraude',
    description: '7 regras de detecção: velocidade, valor, cashout rápido, volume, chaves múltiplas',
    icon: '🛡️',
    color: 'from-red-500 to-rose-600',
  },
  'reconciliation': {
    title: 'Conciliação Automática',
    description: 'Verifica consistência entre cobranças, payouts e ledger. Detecta divergências.',
    icon: '🔄',
    color: 'from-purple-500 to-violet-600',
  },
  'expire-charges': {
    title: 'Expiração de Cobranças',
    description: 'Marca como expiradas cobranças que passaram da data limite',
    icon: '⏰',
    color: 'from-amber-500 to-orange-600',
  },
};

export default function Jobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState<string | null>(null);

  const fetchJobs = async () => {
    try {
      const res = await api.get('/jobs/status');
      setJobs(res.data.data.jobs);
    } catch {
      console.error('Failed to fetch jobs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
    const interval = setInterval(fetchJobs, 5000);
    return () => clearInterval(interval);
  }, []);

  const runJob = async (name: string) => {
    setRunning(name);
    try {
      await api.post(`/jobs/${name}/run`);
      await new Promise(r => setTimeout(r, 1000));
      await fetchJobs();
    } catch {
      console.error('Failed to run job');
    } finally {
      setRunning(null);
    }
  };

  const formatInterval = (ms: number) => {
    if (ms >= 3600000) return `${ms / 3600000}h`;
    if (ms >= 60000) return `${ms / 60000}min`;
    return `${ms / 1000}s`;
  };

  const formatTime = (iso?: string) => {
    if (!iso) return 'Nunca';
    const d = new Date(iso);
    return d.toLocaleString('pt-BR');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Jobs Agendados</h1>
          <p className="text-slate-500 mt-1">Processos automáticos que mantêm a plataforma funcionando</p>
        </div>
        <button
          onClick={fetchJobs}
          className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors text-sm font-medium"
        >
          Atualizar
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total de Jobs</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{jobs.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Em Execução</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{jobs.filter(j => j.isRunning).length}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Execuções</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{jobs.reduce((s, j) => s + j.runCount, 0)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Erros</p>
          <p className="text-2xl font-bold text-red-600 mt-1">{jobs.reduce((s, j) => s + j.errorCount, 0)}</p>
        </div>
      </div>

      {/* Job Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {jobs.map((job) => {
          const meta = JOB_DESCRIPTIONS[job.name] || {
            title: job.name,
            description: '',
            icon: '⚙️',
            color: 'from-slate-500 to-slate-600',
          };

          return (
            <div
              key={job.name}
              className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg transition-all duration-300"
            >
              {/* Color bar */}
              <div className={`h-1.5 bg-gradient-to-r ${meta.color}`} />

              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{meta.icon}</span>
                    <div>
                      <h3 className="font-semibold text-slate-900">{meta.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{meta.description}</p>
                    </div>
                  </div>
                  {job.isRunning ? (
                    <span className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full">
                      <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                      Executando
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-medium rounded-full">
                      <span className="w-2 h-2 bg-emerald-500 rounded-full" />
                      Ativo
                    </span>
                  )}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-100">
                  <div>
                    <p className="text-xs text-slate-400">Intervalo</p>
                    <p className="text-sm font-semibold text-slate-700">{formatInterval(job.intervalMs)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Execuções</p>
                    <p className="text-sm font-semibold text-slate-700">{job.runCount}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Erros</p>
                    <p className={`text-sm font-semibold ${job.errorCount > 0 ? 'text-red-600' : 'text-slate-700'}`}>
                      {job.errorCount}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100">
                  <p className="text-xs text-slate-400">
                    Última execução: <span className="text-slate-600">{formatTime(job.lastRun)}</span>
                  </p>
                  <button
                    onClick={() => runJob(job.name)}
                    disabled={job.isRunning || running === job.name}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                      job.isRunning || running === job.name
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                    }`}
                  >
                    {running === job.name ? 'Executando...' : 'Executar agora'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Info */}
      <div className="bg-slate-50 rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold text-slate-900 mb-2">Como funcionam os Jobs</h3>
        <div className="text-sm text-slate-600 space-y-2">
          <p>
            Os jobs são processos automáticos que rodam em segundo plano. Eles garantem a integridade financeira,
            segurança e conformidade da plataforma.
          </p>
          <p>
            <strong>Liberação de Saldo:</strong> Clientes N1 têm retenção de 48h (D+2), N2 de 24h (D+1) e N3 de 1h.
            Isso protege contra fraudes e chargebacks.
          </p>
          <p>
            <strong>Antifraude:</strong> Analisa 7 regras diferentes e executa ações automáticas por severidade —
            desde monitoramento (LOW) até suspensão do cliente (CRITICAL).
          </p>
          <p>
            <strong>Conciliação:</strong> Detecta divergências entre cobranças pagas sem crédito no ledger,
            payouts sem confirmação do PSP e valores divergentes.
          </p>
        </div>
      </div>
    </div>
  );
}
