import { useState } from 'react';
import { useClientAuth } from '../hooks/useClientAuth';
import { useToast } from '../components/Layout';
import {
  User,
  Building2,
  Mail,
  Shield,
  Bell,
  Globe,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  FileText,
  CreditCard,
} from 'lucide-react';

export default function Settings() {
  const { client } = useClientAuth();
  const { addToast } = useToast();
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'account' | 'security' | 'notifications'>('account');

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    addToast('success', 'Copiado!');
    setTimeout(() => setCopiedField(null), 2000);
  };

  const kycLevelLabel = (level: string) => {
    const levels: Record<string, { label: string; color: string; bg: string }> = {
      BASIC: { label: 'Básico', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
      INTERMEDIATE: { label: 'Intermediário', color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200' },
      FULL: { label: 'Completo', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
    };
    return levels[level] || levels.BASIC;
  };

  const statusLabel = (status: string) => {
    const statuses: Record<string, { label: string; color: string; bg: string }> = {
      ACTIVE: { label: 'Ativo', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
      INACTIVE: { label: 'Inativo', color: 'text-slate-700', bg: 'bg-slate-50 border-slate-200' },
      SUSPENDED: { label: 'Suspenso', color: 'text-red-700', bg: 'bg-red-50 border-red-200' },
      PENDING: { label: 'Pendente', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
    };
    return statuses[status] || statuses.ACTIVE;
  };

  const tabs = [
    { key: 'account' as const, label: 'Conta', icon: User },
    { key: 'security' as const, label: 'Segurança', icon: Shield },
    { key: 'notifications' as const, label: 'Notificações', icon: Bell },
  ];

  const kyc = kycLevelLabel(client?.level || client?.kyc_level || 'BASIC');
  const status = statusLabel(client?.status || 'ACTIVE');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="animate-fade-in-up">
        <h2 className="text-2xl font-extrabold text-slate-900">Configurações</h2>
        <p className="text-sm text-slate-400 mt-1">Gerencie sua conta e preferências</p>
      </div>

      {/* Profile Card */}
      <div className="glass-card overflow-hidden animate-fade-in-up stagger-1" style={{ opacity: 0 }}>
        <div className="p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-200">
              <Building2 className="w-8 h-8 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold text-slate-900">
                {client?.company_name || client?.name || 'Empresa'}
              </h3>
              <p className="text-sm text-slate-500 mt-0.5">{client?.email || 'email@empresa.com'}</p>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-lg border ${status.bg} ${status.color}`}>
                  <div className="w-1.5 h-1.5 rounded-full bg-current" />
                  {status.label}
                </span>
                <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-lg border ${kyc.bg} ${kyc.color}`}>
                  <Shield className="w-3 h-3" />
                  KYC {kyc.label}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl animate-fade-in-up stagger-2" style={{ opacity: 0 }}>
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 flex-1 justify-center ${
              activeTab === tab.key
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'account' && (
        <div className="space-y-5 animate-fade-in-up">
          {/* Account Info */}
          <div className="glass-card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-500" />
                Informações da Empresa
              </h3>
            </div>
            <div className="divide-y divide-slate-50">
              {[
                { label: 'Razão Social', value: client?.company_name || client?.name || '—', icon: Building2 },
                { label: 'E-mail', value: client?.email || '—', icon: Mail },
                { label: 'CNPJ', value: client?.cnpj || client?.cpf || '—', icon: FileText },
                { label: 'ID do Cliente', value: client?.id || '—', icon: CreditCard, copyable: true },
              ].map((item) => (
                <div key={item.label} className="px-6 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-slate-50 flex items-center justify-center">
                      <item.icon className="w-4 h-4 text-slate-400" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{item.label}</p>
                      <p className="text-sm font-medium text-slate-800 mt-0.5">{item.value}</p>
                    </div>
                  </div>
                  {item.copyable && item.value !== '—' && (
                    <button
                      onClick={() => copyToClipboard(item.value, item.label)}
                      className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                    >
                      {copiedField === item.label ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Account Limits */}
          <div className="glass-card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-indigo-500" />
                Limites da Conta
              </h3>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { label: 'Limite por transação', value: 'R$ 50.000,00', progress: 100 },
                  { label: 'Limite diário', value: 'R$ 500.000,00', progress: 100 },
                  { label: 'Limite mensal', value: 'R$ 5.000.000,00', progress: 100 },
                  { label: 'Transações/dia', value: '1.000', progress: 100 },
                ].map((limit) => (
                  <div key={limit.label} className="p-4 bg-slate-50 rounded-xl">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{limit.label}</p>
                    <p className="text-lg font-bold text-slate-800 mt-1">{limit.value}</p>
                  </div>
                ))}
              </div>
              <div className="info-card mt-4 !bg-indigo-50 !border-indigo-200">
                <p className="text-xs text-indigo-700">
                  Para aumentar seus limites, entre em contato com o suporte ou complete a verificação KYC completa.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'security' && (
        <div className="space-y-5 animate-fade-in-up">
          {/* Security Overview */}
          <div className="glass-card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Shield className="w-4 h-4 text-indigo-500" />
                Visão Geral de Segurança
              </h3>
            </div>
            <div className="p-6 space-y-4">
              {[
                {
                  label: 'Autenticação por API Key',
                  description: 'Suas requisições são autenticadas via chave de API no header Authorization',
                  status: 'active',
                  icon: Lock,
                },
                {
                  label: 'Webhook Signature (HMAC)',
                  description: 'Todos os webhooks incluem assinatura HMAC para validação de autenticidade',
                  status: 'active',
                  icon: Shield,
                },
                {
                  label: 'Rate Limiting',
                  description: 'Proteção contra abuso com limite de requisições por minuto',
                  status: 'active',
                  icon: Globe,
                },
              ].map((item) => (
                <div key={item.label} className="flex items-start gap-4 p-4 bg-slate-50 rounded-xl">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0">
                    <item.icon className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-slate-800">{item.label}</p>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3 h-3" />
                        Ativo
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* KYC Status */}
          <div className="glass-card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-500" />
                Status de Verificação (KYC)
              </h3>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                  kyc.label === 'Completo' ? 'bg-emerald-50' : 'bg-amber-50'
                }`}>
                  {kyc.label === 'Completo' ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-6 h-6 text-amber-600" />
                  )}
                </div>
                <div>
                  <p className="text-base font-bold text-slate-800">Nível {kyc.label}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {kyc.label === 'Completo'
                      ? 'Sua conta está totalmente verificada'
                      : 'Complete sua verificação para acessar todos os recursos'}
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                {[
                  { label: 'Dados básicos', done: true },
                  { label: 'Documentos da empresa', done: kyc.label !== 'Básico' },
                  { label: 'Verificação completa', done: kyc.label === 'Completo' },
                ].map((step) => (
                  <div key={step.label} className="flex items-center gap-3 py-2">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                      step.done ? 'bg-emerald-100' : 'bg-slate-100'
                    }`}>
                      {step.done ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <div className="w-2 h-2 rounded-full bg-slate-300" />
                      )}
                    </div>
                    <p className={`text-sm ${step.done ? 'text-slate-800 font-medium' : 'text-slate-400'}`}>{step.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="space-y-5 animate-fade-in-up">
          <div className="glass-card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Bell className="w-4 h-4 text-indigo-500" />
                Preferências de Notificação
              </h3>
            </div>
            <div className="divide-y divide-slate-50">
              {[
                {
                  label: 'Cobranças pagas',
                  description: 'Receba uma notificação quando uma cobrança for paga',
                  defaultOn: true,
                },
                {
                  label: 'Cobranças expiradas',
                  description: 'Receba uma notificação quando uma cobrança expirar',
                  defaultOn: true,
                },
                {
                  label: 'Payouts concluídos',
                  description: 'Receba uma notificação quando um payout for concluído',
                  defaultOn: true,
                },
                {
                  label: 'Payouts com falha',
                  description: 'Receba uma notificação quando um payout falhar',
                  defaultOn: true,
                },
                {
                  label: 'Alertas de segurança',
                  description: 'Notificações sobre atividades suspeitas na conta',
                  defaultOn: true,
                },
                {
                  label: 'Relatórios semanais',
                  description: 'Receba um resumo semanal das suas transações por e-mail',
                  defaultOn: false,
                },
              ].map((notif) => {
                const [enabled, setEnabled] = useState(notif.defaultOn);
                return (
                  <div key={notif.label} className="px-6 py-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{notif.label}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{notif.description}</p>
                    </div>
                    <button
                      onClick={() => {
                        setEnabled(!enabled);
                        addToast('success', `${notif.label} ${!enabled ? 'ativado' : 'desativado'}`);
                      }}
                      className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${
                        enabled ? 'bg-indigo-500' : 'bg-slate-200'
                      }`}
                    >
                      <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${
                        enabled ? 'translate-x-[22px]' : 'translate-x-0.5'
                      }`} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="info-card">
            <p className="text-xs text-slate-500">
              As notificações são enviadas para o e-mail cadastrado na conta. Para configurar notificações via webhook, acesse a seção de Webhooks.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
