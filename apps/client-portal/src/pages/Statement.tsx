import { useEffect, useState } from 'react';
import { getMyBalance, getMyStatement } from '../services/api';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';

function formatBRL(cents: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

export default function Statement() {
  const [balance, setBalance] = useState<any>({ available: 0, pending: 0, total: 0 });
  const [entries, setEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getMyBalance().catch(() => ({ data: { data: { available: 0, pending: 0, total: 0 } } })),
      getMyStatement({ limit: 100 }).catch(() => ({ data: { data: [] } })),
    ]).then(([bRes, sRes]) => {
      setBalance(bRes.data.data || { available: 0, pending: 0, total: 0 });
      setEntries(Array.isArray(sRes.data.data) ? sRes.data.data : []);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full" /></div>;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Extrato</h2>

      {/* Balance summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-emerald-600 text-white rounded-xl p-6">
          <p className="text-emerald-100 text-sm">Disponível</p>
          <p className="text-2xl font-bold mt-1">{formatBRL(balance.available)}</p>
        </div>
        <div className="bg-yellow-500 text-white rounded-xl p-6">
          <p className="text-yellow-100 text-sm">Pendente</p>
          <p className="text-2xl font-bold mt-1">{formatBRL(balance.pending)}</p>
        </div>
        <div className="bg-gray-800 text-white rounded-xl p-6">
          <p className="text-gray-300 text-sm">Total</p>
          <p className="text-2xl font-bold mt-1">{formatBRL(balance.total)}</p>
        </div>
      </div>

      {/* Statement entries */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-900">Movimentações</h3>
        </div>
        <div className="divide-y divide-gray-100">
          {entries.length === 0 ? (
            <p className="px-6 py-12 text-center text-gray-400">Nenhuma movimentação encontrada</p>
          ) : (
            entries.map((e: any, i: number) => (
              <div key={i} className="px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    e.type === 'CREDIT' ? 'bg-emerald-100' : 'bg-red-100'
                  }`}>
                    {e.type === 'CREDIT'
                      ? <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
                      : <ArrowUpRight className="w-4 h-4 text-red-600" />
                    }
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{e.description || e.type}</p>
                    <p className="text-xs text-gray-500">{new Date(e.created_at).toLocaleString('pt-BR')}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-bold ${e.type === 'CREDIT' ? 'text-emerald-600' : 'text-red-600'}`}>
                    {e.type === 'CREDIT' ? '+' : '-'}{formatBRL(e.amount)}
                  </p>
                  <p className="text-xs text-gray-400">{e.status}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
