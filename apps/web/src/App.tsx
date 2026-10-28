import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { ToastAction } from '@/components/ui/toast';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, Bell, BookOpen, Boxes,
  BriefcaseBusiness, Building2, Check, CheckCircle2, ChevronDown, ChevronRight,
  CircleDollarSign, Clock3, Code2, Command, CreditCard, Database, Edit3, Eye,
  FileClock, FileKey2, FileSpreadsheet, FileText, Filter, HeartPulse, History, KeyRound, LayoutDashboard,
  LifeBuoy, Link2, ListFilter, LockKeyhole, LogOut, Menu, MessageCircle, MoreHorizontal,
  Package, Pause, PhoneCall, Play, Plus, RefreshCw, Search, Settings, ShieldCheck,
  SlidersHorizontal, Smartphone, Sparkles, Target, Ticket, ToggleLeft, ToggleRight,
  Trash2, TrendingUp, Upload, UserRound, Users, WalletCards, Webhook, X, Zap
} from 'lucide-react';
import { Link, Route, Switch, useLocation, useParams, Router as WouterRouter } from 'wouter';
import { useAuth } from '@/hooks/use-auth';
import { useNotifications } from '@/hooks/use-notifications';
import { useToast } from '@/hooks/use-toast';
import { API_BASE_URL } from '@/lib/api';
import { exportarExcel, exportarPDF, formatarData } from '@/lib/relatorios';

// Landing page
import LandingLayout from '@/landing/LandingLayout';
import LandingLogin from '@/landing/Login';
import FitStudio from '@/landing/FitStudio';
// Portal do Cliente (/conta/*) Ã”Ã‡Ã¶ sess+Ãºo separada (portal_token), OTP via WhatsApp
import ContaLogin from '@/portal/ContaLogin';
import MinhaConta from '@/portal/MinhaConta';
import PortalPagamentos from '@/portal/Pagamentos';
import PortalRecibo from '@/portal/Recibo';
import PortalShell from '@/portal/PortalShell';
import { useListAutomations, useCreateAutomation, useToggleAutomation, useDeleteAutomation, useListAuditLogs, useGetSettings, useUpdateSettings, useListUsersAll, useToggleUser, useAccessStats, useAccessLogs, useSolveAccessDashboard, useSolveAccessTerminals, useSolveAccessHealth, useUnlockTurnstile, useSolveAccessStream, useOVGClientsRefresh, useOVGSyncStatus, useOVGSyncNow, useOVGHealth, useCademiHealth, useCademiSync, usePay4AllHealth, useSaveSettings, useListCustomersManual, useImportCustomerDates, usePaymentStream, useListPromos, useCreatePromo, useUpdatePromo, useTogglePromo, useDeletePromo, usePromoUsages, validatePromoCode, type PromoCode, type PromoValidation } from '@/hooks/use-api';
import {
  useListLeads,
  useGetDashboardStats,
  useGetDashboardCharts,
  useListPlans,
  useListIntegrations,
  useListUsers,
  useCreateLead,
  useUpdateLead,
  useCreateCustomer,
  useListWebhooks,
} from '@workspace/api-client-react';
import type { Lead as ApiLead, Plan as ApiPlan, Payment as ApiPayment, Integration as ApiIntegration, User as ApiUser } from '@workspace/api-client-react';

import { solveAtivo } from '@/lib/marca';

// orval 8.23.0 gera `query?: UseQueryOptions<...>` para os hooks do cliente
// React. Em @tanstack/react-query v5 esse tipo continua a exigir `queryKey`,
// mas o hook j+Ã­ calcula a sua em runtime
// (`queryOptions?.queryKey ?? get<Op>QueryKey()`), por isso s+Â¦ o tipo est+Ã­
// errado. O cast isola a incompatibilidade do gerador num +Â¦nico s+Â¡tio e n+Ãºo
// altera o comportamento.
const REFETCH_5_MIN = () => ({ query: { refetchInterval: 300000 } }) as any;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Quota Neon: sem refetch ao focar/voltar +Ã¡ rede; cada ecr+Ãº gere o seu intervalo
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  },
});

type Lead = { id: string; name: string; company: string; source: string; status: string; statusApi?: string; owner: string; value: number; last: string; email: string; phone: string; notes: string; code: string; createdAt: string; whatsapp?: string | null; produtoInteresse?: string | null; proximoContato?: string | null; motivoPerda?: string | null; contactosTotal?: number | null; convertedAt?: string | null; ultimoContactoAt?: string | null; ultimoResultado?: string | null; ultimoStaff?: string | null; externalId?: string | null; campanhas?: Array<{ source: string; produtoInteresse?: string | null; createdAt?: string | null }> | null };
type Customer = { id: string; name: string; company: string; plan: string; state: string; joined: string; expires: string; email: string; phone: string; gender: string; nif?: string | null; club?: string | null; ovgId?: string | null; cademiId?: string | null; entryDate?: string | null; lessonsLeft?: number | null; lessonsLimit?: number | null; _accessStats?: { total: number; autorizados: number; negados: number; ultimoAcesso: string } | null };

// Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡ Etapas (M+Â¦dulo 6) Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡
// As etapas "Proposta" e "Negocia+Âº+Ãºo" deixaram de existir: o acompanhamento +Â®
// um passo s+Â¦ Ã”Ã‡Ã¶ "Em acompanhamento". As leads j+Ã­ guardadas com os estados antigos
// (v+Â¬m da base/migra+Âº+Ãºo) s+Ãºo lidas como "Em acompanhamento", nunca como um
// passo +Ã¡ parte, para n+Ãºo desaparecerem de nenhum filtro, KPI ou funil. +Ã« o
// mesmo para `contacto`: quem j+Ã­ foi contactado est+Ã­ em acompanhamento, por isso
// "Contactada" deixou de existir como etapa.
const ETAPA_ACOMPANHAMENTO_API = ['qualificado', 'proposta', 'negociacao', 'contacto'];
const canonEtapa = (api?: string | null) => (ETAPA_ACOMPANHAMENTO_API.includes(String(api)) ? 'qualificado' : String(api ?? ''));
const LEAD_API_TO_PT: Record<string, string> = { novo_lead: 'Nova', contacto: 'Em acompanhamento', qualificado: 'Em acompanhamento', proposta: 'Em acompanhamento', negociacao: 'Em acompanhamento', convertido: 'Convertida', perdido: 'Perdida' };
const LEAD_PT_TO_API: Record<string, string> = { 'Nova': 'novo_lead', 'Em acompanhamento': 'qualificado', 'Convertida': 'convertido', 'Perdida': 'perdido' };

function mapApiLead(l: ApiLead): Lead {
  return {
    id: l.id ?? '',
    name: l.name ?? '',
    company: l.company ?? '',
    source: l.source ?? '',
    status: LEAD_API_TO_PT[l.status ?? ''] ?? l.status ?? '',
    owner: l.ownerId ?? '',
    value: l.estimatedValue ?? 0,
    last: l.updatedAt ?? '',
    email: l.email ?? '',
    phone: l.phone ?? '',
    notes: l.notes ?? '',
    code: l.code ?? '',
    createdAt: l.createdAt ?? '',
    statusApi: canonEtapa(l.status),
    whatsapp: (l as any).whatsapp ?? null,
    produtoInteresse: (l as any).produtoInteresse ?? null,
    proximoContato: (l as any).proximoContato ?? null,
    motivoPerda: (l as any).motivoPerda ?? null,
    contactosTotal: (l as any).contactosTotal ?? null,
    convertedAt: (l as any).convertedAt ?? null,
    ultimoContactoAt: (l as any).ultimoContactoAt ?? null,
    ultimoResultado: (l as any).ultimoResultado ?? null,
    ultimoStaff: (l as any).ultimoStaff ?? null,
    externalId: (l as any).externalId ?? null,
    campanhas: (l as any).campanhas ?? null,
  };
}

// Seguimento de leads: r+Â¦tulos curtos (ficha) e valores API.
// S+Â¦ 4 etapas. "Nova" +Â® a entrada e n+Ãºo um destino: quem j+Ã­ saiu, n+Ãºo volta
// (regra garantida pelo servidor Ã”Ã‡Ã¶ ver a guarda no PATCH).
const TRACK_PT: Record<string, string> = { novo_lead: 'Nova', contacto: 'Em acompanhamento', qualificado: 'Em acompanhamento', proposta: 'Em acompanhamento', negociacao: 'Em acompanhamento', convertido: 'Convertida', perdido: 'Perdida' };
const TRACK_LABEL_TO_API: Record<string, string> = { 'Nova': 'novo_lead', 'Em acompanhamento': 'qualificado', 'Convertida': 'convertido', 'Perdida': 'perdido' };
const TRACK_FICHA_OPTS = ['Nova', 'Em acompanhamento', 'Convertida', 'Perdida'];
const LEAD_CANAIS = ['WhatsApp', 'Telefone', 'SMS', 'Presencial', 'E-mail'];
const LEAD_RESULTADOS = ['N+Ãºo respondeu', 'Interessado', 'Pediu mais informa+Âº+Ães', 'Pediu para contactar depois', 'N+Ãºo tem interesse', 'Converteu', 'N+Â¦mero inv+Ã­lido'];
const LEAD_PASSOS = ['Contactar amanh+Ãº', 'Contactar em 3 dias', 'Contactar em 7 dias', 'Sem pr+Â¦ximo contacto', 'Agendar visita'];
// Campanhas/origens: normaliza values API Ã”Ã¥Ã† r+Â¦tulo PT leg+Â¡vel (filtro + tabelas + ficha).
const LEAD_SOURCE_ALIASES: Record<string, string> = {
  fit90_landing: 'Fit90 Landing',
  bruno_samora_landing: 'Landing Bruno Samora',
  bruno_samora: 'Landing Bruno Samora',
  'landing page bruno samora': 'Landing Bruno Samora',
  website: 'Website',
  whatsapp: 'WhatsApp',
  indicacao: 'Indica+Âº+Ãºo',
  'indica+Âº+Ãºo': 'Indica+Âº+Ãºo',
  ovg: 'OVG',
  linkedin: 'LinkedIn',
  balcao: 'Balc+Ãºo',
  'balc+Ãºo': 'Balc+Ãºo',
};
const srcLabel = (s?: string | null) => { const k = String(s || '').toLowerCase().trim(); return k ? (LEAD_SOURCE_ALIASES[k] ?? s!) : 'Ã”Ã‡Ã¶'; };
// Canal de entrada: com externalId veio de fora (integra+Âº+Ãºo/landing); sem externalId foi criado no CRM.
const canalOf = (l: Lead) => ((l as any).externalId ? 'Integra+Âº+Ãºo' : 'CRM');
// Sugest+Ães para o campo Origem (input livre Ã”Ã‡Ã¶ o gestor pode adicionar novas campanhas).
const LEAD_SOURCE_SUGG = ['Website', 'WhatsApp', 'Indica+Âº+Ãºo', 'OVG', 'LinkedIn', 'Fit90 Landing', 'Landing Bruno Samora', 'Balc+Ãºo'];

// Fetch autenticado para seguimento de leads (Bearer staff; recurso X-API-Key).
const leadApiBase = () => import.meta.env.VITE_API_URL || '';
function leadHeaders(): HeadersInit {
  try {
    const t = localStorage.getItem('token');
    if (t) return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' };
  } catch {}
  return { 'X-API-Key': import.meta.env.VITE_ACCESS_API_KEY || "", 'Content-Type': 'application/json' };
}
async function leadFetch(path: string, opts: RequestInit = {}) {
  const r = await fetch(`${leadApiBase()}${path}`, { ...opts, headers: { ...leadHeaders(), ...(opts.headers || {}) } });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(j?.error || `Erro ${r.status}`);
  return j;
}

// SEGURAN+Ã§A Set/2026: staff logado usa o JWT (Bearer); X-API-Key s+Â¦ como
// recurso (m+Ã­quinas/scripts). Antes cada p+Ã­gina mandava s+Â¦ a chave de env Ã”Ã‡Ã¶
// vazia na build do Render Ã”Ã¥Ã† 401 silencioso Ã”Ã¥Ã† tabelas a zeros.
function authHeaders(extra: HeadersInit = {}): HeadersInit {
  try {
    const t = localStorage.getItem('token');
    if (t) return { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', ...extra };
  } catch {}
  return { 'X-API-Key': import.meta.env.VITE_ACCESS_API_KEY || "", 'Content-Type': 'application/json', ...extra };
}

// Telefone Ã”Ã¥Ã† wa.me (AO: 9 d+Â¡gitos ganham 244) e tel:.
// Tamb+Â®m aceita grafias angolanas comuns: 0 inicial (0900123456), 00244, 0024, 0244.
const waDigits = (p?: string | null) => {
  let d = String(p || '').replace(/\D/g, '');
  d = d.replace(/^(00244|0024|0244)/, '');
  if (d.startsWith('0')) d = d.replace(/^0+/, '');
  if (d.length === 9) return '244' + d;
  return d.length >= 9 ? d : '';
};
const waLink = (p?: string | null) => { const d = waDigits(p); return d ? `https://wa.me/${d}` : ''; };
// Liga+Âº+Ãºo directa: mant+Â®m s+Â¦ o que +Â® v+Ã­lido num telefone e abre o dialledor do
// aparelho, para ligar ao interessado sem sair do ecr+Ãº.
const telHref = (p?: string | null) => { const d = String(p || '').replace(/[^\d+]/g, ''); return d ? `tel:${d}` : ''; };
const fmtDateShort = (d?: string | null) => { if (!d) return 'Ã”Ã‡Ã¶'; try { return new Date(d.length <= 10 ? d + 'T12:00:00' : d).toLocaleDateString('pt-AO', { day: '2-digit', month: 'short' }); } catch { return d; } };
const fmtDataHora = (d?: string | null) => { if (!d) return 'Ã”Ã‡Ã¶'; try { return new Date(d).toLocaleString('pt-AO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return d; } };
const passoParaDataLocal = (passo: string) => {
  const d = new Date();
  if (passo === 'Contactar amanh+Ãº') d.setDate(d.getDate() + 1);
  else if (passo === 'Contactar em 3 dias') d.setDate(d.getDate() + 3);
  else if (passo === 'Contactar em 7 dias') d.setDate(d.getDate() + 7);
  else return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function mapApiCustomer(c: any): Customer {
  const formatDate = (d: string | null) => {
    if (!d) return '';
    try { return new Date(d).toLocaleDateString('pt-AO', { day: '2-digit', month: 'short', year: 'numeric' }); } catch { return d; }
  };
  const relativeDate = (d: string | null) => {
    if (!d) return '';
    try {
      const diff = Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
      if (diff <= 0) return 'Hoje';
      if (diff === 1) return 'Ontem';
      if (diff < 7) return `H\u00e1 ${diff} dias`;
      if (diff < 30) return `H\u00e1 ${Math.floor(diff / 7)} sem.`;
      return formatDate(d);
    } catch { return formatDate(d); }
  };
  const isAccessClient = !!c._accessStats;
  const joinedRaw: string | null = c.joinedAt ?? c.subscriptionEnd ?? c.createdAt ?? null;
  let joined = '';
  if (isAccessClient && c.entryDate) {
    joined = formatDate(c.entryDate);
  } else if (isAccessClient && c._accessStats?.ultimoAcesso) {
    joined = relativeDate(c._accessStats.ultimoAcesso);
  } else if (c.entryDate) {
    joined = formatDate(c.entryDate);
  } else if (c.joinedAt) {
    joined = relativeDate(c.joinedAt);
  } else if (c.subscriptionEnd) {
    const endDate = new Date(c.subscriptionEnd);
    endDate.setDate(endDate.getDate() - 30);
    joined = relativeDate(endDate.toISOString());
  } else if (c.createdAt) {
    joined = relativeDate(c.createdAt);
  }
  const rawState = (c.state ?? '').toString().toLowerCase();
  const fallbackState = (c.client_status ?? '').toString().toLowerCase();
  const normState = rawState || fallbackState;
  const isBlocked = c.bloqueado === true;
  // OVG usa ortografia brasileira (ativo/inativo, sem C); acesso local usa europeia (activo)
  const isActive = normState === 'activo' || normState === 'ativo';
  const isInactive = normState === 'inactivo' || normState === 'inativo';
  return {
    id: c.code ?? c.id ?? '',
    name: c.name ?? '',
    company: c.company ?? '',
    plan: isAccessClient ? 'Solve Access' : (c.planName ?? ''),
    state: isBlocked ? 'Bloqueado' : isActive ? 'Activo' : isInactive ? 'Inactivo' : normState === 'em_atraso' ? 'Em atraso' : normState === 'suspenso' ? 'Suspenso' : (c.state || c.client_status || 'Activo'),
    joined,
    expires: isAccessClient ? '' : formatDate(c.subscriptionEnd ?? null),
    email: c.email ?? '',
    phone: c.phone ?? '',
    gender: c.gender === 'M' ? 'Masculino' : c.gender === 'F' ? 'Feminino' : c.gender ?? '',
    nif: c.nif ?? null,
    club: c.club ?? null,
    ovgId: c.ovgId ?? null,
    cademiId: c.cademiId ?? null,
    entryDate: c.entryDate ?? null,
    lessonsLeft: c.numero_entradas ?? c.lessonsLeft ?? null,
    lessonsLimit: c.limite_entradas ?? c.lessonsLimit ?? null,
    _accessStats: c._accessStats ?? null,
  };
}

const navGroups: Array<{ label: string; roles?: string[]; items: Array<{ href: string; label: string; icon: any; roles?: string[] }> }> = [
  { label: 'Vis+Ãºo geral', items: [{ href: '/admin', label: 'Dashboard', icon: LayoutDashboard }] },
  { label: 'Opera+Âº+Ãºo comercial', items: [{ href: '/admin/meu-progresso', label: 'Meu Progresso', icon: TrendingUp }, { href: '/admin/leads', label: 'Leads', icon: Target }, { href: '/admin/pipeline', label: 'Funil', icon: Filter }, { href: '/admin/clientes', label: 'Clientes', icon: Building2 }] },
  { label: 'Receita e acesso', items: [{ href: '/admin/pagamentos', label: 'Pagamentos', icon: WalletCards }, { href: '/admin/promocodes', label: 'Promo+Âº+Ães', icon: Ticket, roles: ['administrador', 'gestor'] }] },
   { label: 'Ecossistema', items: [{ href: '/admin/academia', label: 'SamoraFit Workout', icon: BookOpen }, { href: '/admin/integracoes', label: 'Integra+Âº+Ães', icon: Link2 }] },
  { label: 'Governa+Âº+Ãºo', roles: ['administrador', 'gestor'], items: [{ href: '/admin/equipa', label: 'Equipa', icon: Users }, { href: '/admin/utilizadores', label: 'Utilizadores', icon: ShieldCheck }] },
];

const money = (n: number) => new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA', maximumFractionDigits: 0 }).format(n);

// Tempo relativo para estados de sincroniza+Âº+Ãºo (evita ISO cru no UI).
const fmtRel = (d?: string | null) => {
  if (!d) return 'Nunca';
  try {
    const ms = Date.now() - new Date(d).getTime();
    if (Number.isNaN(ms) || ms < 0) return 'Nunca';
    const min = Math.floor(ms / 60000);
    if (min < 1) return 'agora mesmo';
    if (min < 60) return `h+Ã­ ${min} min`;
    const h = Math.floor(min / 60);
    if (h < 48) return `h+Ã­ ${h} h`;
    return new Date(d).toLocaleDateString('pt-AO', { day: '2-digit', month: 'short' });
  } catch { return 'Nunca'; }
};

// Descri+Âº+Ães das integra+Âº+Ães vindas da API (evita ecoar o nome).
const INTEGRATION_DESC: Record<string, string> = {
  ovg: 'Virtual Gym -Ã€ S+Â¦cios e acessos',
  pay4all: 'Pagamentos e reconcilia+Âº+Ãºo',
  cademi: 'Acessos e +Ã­rea de membros',
  whatsapp: 'SamoraFit -Ã€ Conversas comerciais',
  website: 'Formul+Ã­rios e canais digitais',
};

function Status({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'good' | 'warn' | 'danger' | 'neutral' | 'live' | 'pending' }) {
  return <span className={`status status-${tone}`}>{children}</span>;
}
function IconButton({ label, children, onClick }: { label: string; children: ReactNode; onClick?: () => void }) {
  return <button type="button" aria-label={label} data-testid={`button-${label.toLowerCase().replaceAll(' ', '-')}`} className="btn-quiet" onClick={onClick}>{children}</button>;
}
function PageHeader({ eyebrow, title, subtitle, action }: { eyebrow: string; title: string; subtitle?: string; action?: ReactNode }) {
  return <div className="section-header" style={{ marginBottom: '.9rem' }}><div><div className="eyebrow">{eyebrow}</div><h1 className="page-title">{title}</h1>{subtitle && <p className="page-subtitle">{subtitle}</p>}</div>{action}</div>;
}
function Metric({ label, value, note, trend, negative = false, onClick, active = false, loading = false, testId }: { label: string; value: string; note: string; trend?: string; negative?: boolean; onClick?: () => void; active?: boolean; loading?: boolean; testId?: string }) {
  // Sem clique +Â® um cart+Ãºo informative; com clique +Â® um bot+Ãºo de filtro: `<div
  // onClick>` n+Ãºo recebe foco nem +Â® anunci+Ã­vel, e estes KPIs s+Ãºo o filtro
  // principal da p+Ã­gina de leads (WCAG 2.1.1 / 4.1.2).
  const conteudo = loading ? <><div className="skeleton" style={{ width: '55%', height: '.66rem' }} /><div className="skeleton" style={{ width: '85%', height: '1.45rem', marginTop: '.35rem' }} /><div className="skeleton" style={{ width: '75%', height: '.7rem', marginTop: '.32rem' }} /></> : <><div className="eyebrow">{label}</div><div className="metric-value">{value}</div><div className={`metric-note${trend ? (negative ? ' text-bad' : ' text-good') : ''}`}>{trend && (negative ? <ArrowDownRight size={12} style={{ verticalAlign: 'middle' }} /> : <ArrowUpRight size={12} style={{ verticalAlign: 'middle' }} />)} {trend}{trend && ' -Ã€ '}{note}</div></>;
  if (!onClick) return <div className="card metric" data-testid={testId}>{conteudo}</div>;
  return <button type="button" className="card metric" data-testid={testId} aria-pressed={active} onClick={onClick} style={{ textAlign: 'left', font: 'inherit', color: 'inherit', ...(active ? { backgroundColor: 'hsl(var(--accent) / .1)' } : {}) }}>{conteudo}</button>;
}
function Section({ title, note, action, children, className = '' }: { title: string; note?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`card ${className}`} style={{ padding: '1.1rem' }}><div className="section-header"><div><h2 className="section-title">{title}</h2>{note && <p className="section-note">{note}</p>}</div>{action}</div>{children}</section>;
}
function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return <div style={{ padding: '2.6rem 1rem', textAlign: 'center', color: 'hsl(var(--muted-foreground))' }}><Boxes size={25} style={{ margin: '0 auto .7rem', opacity: .55 }} /><div style={{ color: 'hsl(var(--foreground))', fontWeight: 700, fontSize: '.85rem' }}>{title}</div><p style={{ fontSize: '.75rem', margin: '.35rem auto 1rem', maxWidth: 330 }}>{text}</p>{action}</div>;
}
function Modal({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: ReactNode }) {
  const caixa = useRef<HTMLDivElement>(null);
  // Foco s+Â¦ ao abrir: se ficasse aqui dentro com [onClose], cada tecla
  // (novo onClose a cada render) roubava o foco do campo onde se escreve.
  useEffect(() => { caixa.current?.focus(); }, []);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', tecla);
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', tecla); document.body.style.overflow = overflowAnterior; };
  }, [onClose]);
  return <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={title} onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><div className="modal" ref={caixa} tabIndex={-1}><div className="modal-head"><div><div className="section-title">{title}</div>{subtitle && <div className="section-note">{subtitle}</div>}</div><IconButton label="fechar" onClick={onClose}><X size={16} /></IconButton></div><div className="modal-body">{children}</div></div></div>;
}
function FormField({ label, value, onChange, placeholder, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string }) {
  return <label><span className="form-label">{label}</span><input className="input" type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} /></label>;
}

function Sidebar({ open, onClose, auditCount, userRole }: { open: boolean; onClose: () => void; auditCount?: number; userRole?: string }) {
  const [location] = useLocation();
  const { logout } = useAuth();
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (!url.searchParams.has('marca')) return;
      url.searchParams.delete('marca');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch {}
  }, []);
  const isSolve = solveAtivo;
  // Comercial v+Â¬ s+Â¦ o seu painel + Clientes + Leads; Governa+Âº+Ãºo s+Â¦ admin/gestor.
  const COMERCIAL_HREFS = ['/admin/meu-progresso', '/admin/leads', '/admin/pipeline', '/admin/clientes'];
  const visibleGroups = navGroups
    .filter((g) => !g.roles || (userRole ? g.roles.includes(userRole) : true))
    .map((g) => ({
      ...g,
      items: g.items.filter((i) => (i.roles ? (userRole ? i.roles.includes(userRole) : true) : true))
        .filter((i) => (userRole === 'comercial' ? COMERCIAL_HREFS.includes(i.href) : true)),
    }))
    .filter((g) => g.items.length > 0);
  // Modo Solve escondido: SamoraFit Workout e Integra+Âº+Ães ficam ocultos.
  const shownGroups = isSolve
    ? visibleGroups.map((g) => ({ ...g, items: g.items.filter((i) => i.href !== '/admin/academia' && i.href !== '/admin/integracoes') })).filter((g) => g.items.length > 0)
    : visibleGroups;
  return <><aside className={`sidebar ${open ? 'open' : ''}`} style={{ width: 238, minHeight: '100dvh', padding: '1.25rem .8rem', position: 'fixed', inset: '0 auto 0 0', zIndex: 40, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
    {isSolve ? <div style={{ display: 'flex', alignItems: 'center', gap: '.65rem', padding: '.15rem .55rem 1.4rem' }}><img src="/solve-corporate-logo.png" alt="Solve Corporate" style={{ height: 36, width: 'auto', maxWidth: '100%', objectFit: 'contain', filter: 'brightness(0) invert(1)' }} /></div> : <div style={{ display: 'flex', alignItems: 'center', padding: '.15rem .55rem 1.4rem' }}><img src="/samorafit-logo-dark.png" alt="SamoraFit" style={{ height: 30, width: 'auto', maxWidth: '100%', objectFit: 'contain' }} /></div>}
    <div style={{ display: 'grid', gap: '1.15rem', flex: 1 }}>{shownGroups.map(group => <div key={group.label}><div className="eyebrow" style={{ color: 'hsl(var(--sidebar-foreground) / .62)', padding: '0 .7rem .42rem', fontSize: '.57rem' }}>{group.label}</div><nav style={{ display: 'grid', gap: '.15rem' }}>{group.items.map(item => { const active = item.href === '/admin' ? location === '/admin' : location.startsWith(item.href); const I = item.icon; return <Link key={item.href} href={item.href} className={`sidebar-link ${active ? 'active' : ''}`} data-testid={`link-nav-${item.label.toLowerCase()}`} onClick={onClose}><I size={15} strokeWidth={active ? 2.4 : 1.8} /><span>{item.label}</span>{item.label === 'Auditoria' && auditCount ? <span style={{ marginLeft: 'auto', fontSize: '.6rem', padding: '.12rem .35rem', borderRadius: 5, background: 'hsl(var(--sidebar-primary) / .2)', color: 'hsl(var(--sidebar-primary))' }}>{auditCount}</span> : null}</Link>; })}</nav></div>)}</div>
    <button onClick={async () => { await logout(); onClose(); window.location.href = '/login'; }} className="sidebar-link" style={{ marginTop: 'auto', padding: '.55rem .7rem', borderRadius: '.4rem', display: 'flex', alignItems: 'center', gap: '.5rem', fontSize: '.75rem', color: 'hsl(3 67% 55%)', cursor: 'pointer', background: 'transparent', border: 'none', width: '100%', textAlign: 'left' }}><LogOut size={15} /><span>Sair da sess+Ãºo</span></button>
  </aside>{open && <div className="mobile-overlay" onClick={onClose} />}</>;
}
function Topbar({ onMenu, userName }: { onMenu: () => void; userName?: string }) {
  const today = new Date().toLocaleDateString('pt-AO', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
  const displayName = userName || 'Utilizador';
  const initials = displayName.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();
  const { user } = useAuth();
  // S+Â¦ a equipa comercial/gest+Ãºo recebe avisos de leads novas.
  const temAvisos = !!user && ['administrador', 'gestor', 'comercial'].includes(String(user.role));
  const { items, unread, marcarLida, marcarTodasLidas } = useNotifications(temAvisos);
  const [sinoAberto, setSinoAberto] = useState(false);
  const refSino = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!sinoAberto) return;
    const fora = (e: MouseEvent) => { if (refSino.current && !refSino.current.contains(e.target as Node)) setSinoAberto(false); };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, [sinoAberto]);
  return <header className="topbar" style={{ height: 65, borderBottom: '1px solid hsl(var(--border))', background: 'hsl(var(--card) / .84)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', gap: '1rem', padding: '0 1.7rem', position: 'sticky', top: 0, zIndex: 20 }}><button className="mobile-only btn-quiet" onClick={onMenu} data-testid="button-open-menu" aria-label="Abrir menu"><Menu size={19} /></button><div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '.35rem' }}><span className="desktop-only" style={{ color: 'hsl(var(--muted-foreground))', fontSize: '.7rem', marginRight: '.45rem' }}>{today}</span><div className="desktop-only" style={{ height: 22, width: 1, background: 'hsl(var(--border))', margin: '0 .25rem' }} />{temAvisos && <div ref={refSino} style={{ position: 'relative' }}><button className="btn-quiet" data-testid="button-notificacoes" aria-label={`Notifica+Âº+Ães${unread ? ` (${unread} por ler)` : ''}`} aria-expanded={sinoAberto} onClick={() => setSinoAberto(v => !v)} style={{ position: 'relative', padding: '.4rem', borderRadius: '.45rem' }}><Bell size={17} />{unread > 0 && <span style={{ position: 'absolute', top: -2, right: -3, minWidth: 15, height: 15, padding: '0 3px', borderRadius: 8, background: 'hsl(3 67% 55%)', color: '#fff', fontSize: '.55rem', fontWeight: 700, display: 'grid', placeItems: 'center' }}>{unread > 9 ? '9+' : unread}</span>}</button>{sinoAberto && <div role="dialog" aria-label="Notifica+Âº+Ães" style={{ position: 'absolute', right: 0, top: 'calc(100% + .45rem)', width: 330, maxWidth: '88vw', maxHeight: 420, overflowY: 'auto', background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '.6rem', boxShadow: '0 18px 40px hsl(0 0% / .18)', zIndex: 40 }}><div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '.6rem .7rem', borderBottom: '1px solid hsl(var(--border))' }}><span style={{ fontWeight: 700, fontSize: '.75rem' }}>Notifica+Âº+Ães</span>{unread > 0 && <button className="btn-quiet" onClick={() => marcarTodasLidas()} style={{ fontSize: '.65rem' }}>Marcar todas como lidas</button>}</div>{items.length === 0 ? <div style={{ padding: '1rem .8rem', fontSize: '.72rem', color: 'hsl(var(--muted-foreground))', textAlign: 'center' }}>Sem avisos por agora.</div> : items.map(n => <button key={n.id} onClick={() => { if (!n.read) marcarLida(n.id); setSinoAberto(false); }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '.55rem .7rem', border: 'none', borderBottom: '1px solid hsl(var(--border) / .6)', background: n.read ? 'transparent' : 'hsl(var(--primary) / .06)', cursor: 'pointer' }}><div style={{ display: 'flex', alignItems: 'center', gap: '.4rem' }}>{!n.read && <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'hsl(var(--primary))', flexShrink: 0 }} />}<span style={{ fontWeight: n.read ? 600 : 700, fontSize: '.74rem' }}>{n.title}</span><span style={{ marginLeft: 'auto', fontSize: '.6rem', color: 'hsl(var(--muted-foreground))', flexShrink: 0 }}>{fmtRel(n.createdAt)}</span></div>{n.body && <div style={{ fontSize: '.67rem', color: 'hsl(var(--muted-foreground))', marginTop: '.18rem', paddingLeft: n.read ? 0 : '.95rem' }}>{n.body}</div>}</button>)}</div>}</div>}<div className="desktop-only" style={{ display: 'flex', alignItems: 'center', gap: '.45rem', fontSize: '.75rem', fontWeight: 600 }}><div style={{ width: 25, height: 25, display: 'grid', placeItems: 'center', borderRadius: '50%', background: 'hsl(var(--primary))', color: 'white', fontSize: '.62rem' }}>{initials}</div>{displayName}</div></div></header>;
}

function Dashboard({ leads, customers, userName }: { leads: Lead[]; customers: Customer[]; userName?: string }) {
  const [, setLocation] = useLocation();
  const statsQuery = useGetDashboardStats(REFETCH_5_MIN());
  const chartsQuery = useGetDashboardCharts(REFETCH_5_MIN());
  const overview = statsQuery.data?.data?.overview;
  const ov: any = overview as any;
  const integrations = statsQuery.data?.data?.integrations ?? [];
  const chartsData: any = chartsQuery.data?.data as any;
  const revenueData = ((chartsData?.revenueByMonth ?? []) as any[]).map((d: any) => ({ month: d.month ?? '', value: d.total ?? d.value ?? 0 }));
  const dashLoading = statsQuery.isLoading || chartsQuery.isLoading;
  const firstName = (userName || 'Utilizador').split(' ')[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  const metricTitle = greeting + ', ' + firstName + '.';
  const totalLeads = overview?.totalLeads ?? leads.length;
  const pendCount = ov?.pendingPaymentsCount ?? overview?.pendingPayments ?? 0;
  const pendTotal = ov?.pendingPaymentsTotal ?? 0;
  const lateCount = ov?.latePaymentsCount ?? overview?.latePayments ?? 0;
  const lateTotal = ov?.latePaymentsTotal ?? 0;
  const convRate = Number(chartsData?.conversionRate ?? 0) || (leads.length > 0 ? Math.round((leads.filter(l => etapaDe(l) === 'convertido').length / leads.length) * 100) : 0);
  const newLeads7 = leads.filter(l => { try { return Date.now() - new Date(l.createdAt).getTime() < 7 * 86400000; } catch { return false; } }).length;
  // Funil por etapa (M+Â¦dulo 6): as 4 etapas do funil s+Ãºo exatamente as 4 etapas
  // do ficheiro. A API j+Ã­ devolve "proposta"/"negociacao"/"contacto" somados em
  // qualificado, porque todos esses valores significam "j+Ã­ contactada".
  const funnelStages = ['novo_lead', 'qualificado', 'convertido', 'perdido'];
  const funnelRaw: any = (statsQuery.data?.data as any)?.leadsByStatus;
  let funnel: Array<{ key: string; label: string; count: number }> = [];
  if (Array.isArray(funnelRaw)) {
    const normFunil: Record<string, number> = {};
    for (const r of funnelRaw as any[]) {
      const k = canonEtapa(r.status);
      normFunil[k] = (normFunil[k] ?? 0) + Number(r.count ?? 0);
    }
    funnel = funnelStages.map(k => ({ key: k, label: LEAD_API_TO_PT[k] ?? k, count: normFunil[k] ?? 0 }));
  } else if (funnelRaw && typeof funnelRaw === 'object') {
    const normFunil: Record<string, number> = {};
    for (const [k, v] of Object.entries(funnelRaw as Record<string, unknown>)) {
      const key = canonEtapa(k);
      normFunil[key] = (normFunil[key] ?? 0) + Number(v ?? 0);
    }
    funnel = funnelStages.map(k => ({ key: k, label: LEAD_API_TO_PT[k] ?? k, count: normFunil[k] ?? 0 }));
  }
  if (funnel.every(f => !f.count) && leads.length > 0) {
    const byEtapa: Record<string, number> = {};
    leads.forEach(l => { const k = etapaDe(l); byEtapa[k] = (byEtapa[k] ?? 0) + 1; });
    funnel = funnelStages.map(k => ({ key: k, label: LEAD_API_TO_PT[k] ?? k, count: byEtapa[k] ?? 0 }));
  }
  const sources: Array<{ source: string; count: number }> = ((chartsData?.leadsBySource ?? []) as any[]).map((s: any) => ({ source: String(s.source ?? 'Ã”Ã‡Ã¶'), count: Number(s.count ?? 0) })).slice(0, 6);
  const payMethods: Array<{ method: string; count: number; total: number }> = ((chartsData?.paymentMethods ?? []) as any[]).map((m: any) => ({ method: String(m.method ?? 'Ã”Ã‡Ã¶'), count: Number(m.count ?? 0), total: Number(m.total ?? 0) })).slice(0, 5);
  const monthLabel = (m?: string) => { try { const parts = (m || '').split('-'); if (parts.length < 2) return m ?? ''; return new Date(Number(parts[0]), Number(parts[1]) - 1, 1).toLocaleDateString('pt-AO', { month: 'short' }).replace('.', ''); } catch { return m ?? ''; } };
  const todayStr = new Date().toLocaleDateString('pt-AO', { day: 'numeric', month: 'short', year: 'numeric' });
  const [copiedReport, setCopiedReport] = useState(false);
  const reportLines = [
    `Clientes activos: ${overview?.activeCustomers ?? 0} de ${overview?.totalCustomers ?? 0}`,
    `Receita 30 dias: ${overview?.revenueLast30Days ? money(overview.revenueLast30Days) : '0 Kz'}`,
    `A receber: ${money(pendTotal)} (${pendCount} transa+Âº+Ães)`,
    `Em atraso: ${money(lateTotal)} (${lateCount} em aten+Âº+Ãºo)`,
    `Leads: ${totalLeads} -Ã€ convers+Ãºo ${convRate}% -Ã€ ${newLeads7} novos em 7 dias`,
  ];
  const reportText = `RELAT+Ã´RIO SOLVE Ã”Ã‡Ã¶ ${todayStr}\n` + reportLines.map(l => `Ã”Ã‡Ã³ ${l}`).join('\n');
  const copyReport = () => { navigator.clipboard?.writeText(reportText); setCopiedReport(true); setTimeout(() => setCopiedReport(false), 2000); };
  const [gerandoRelatorio, setGerandoRelatorio] = useState(false);
  const gerarRelatorioGeral = async (formato: 'excel' | 'pdf') => {
    setGerandoRelatorio(true);
    try {
      const apiBase = import.meta.env.VITE_API_URL || '';
      let lista: any[] = [];
      try {
        const res = await fetch(`${apiBase}/api/v1/payments`, { headers: authHeaders(), credentials: 'include' });
        if (res.ok) { const j = await res.json(); lista = j.data || []; }
      } catch {}
      const dataRef = (p: any) => String(p.paid_at ?? p.paidAt ?? p.created_at ?? p.createdAt ?? '').slice(0, 10);
      const porMes: Record<string, number> = {};
      const porDia: Record<string, number> = {};
      const porEstado: Record<string, { n: number; total: number }> = {};
      lista.forEach((p: any) => {
        const v = Number(p.amount ?? 0);
        const est = String(p.status ?? 'desconhecido');
        porEstado[est] = { n: (porEstado[est]?.n ?? 0) + 1, total: (porEstado[est]?.total ?? 0) + v };
        if (p.status !== 'confirmado') return;
        const d = dataRef(p);
        if (d.length >= 7) porMes[d.slice(0, 7)] = (porMes[d.slice(0, 7)] ?? 0) + v;
        if (d.length >= 10) porDia[d] = (porDia[d] ?? 0) + v;
      });
      const meses = Object.keys(porMes).sort();
      const porAno: Record<string, number> = {};
      meses.forEach(m => { const a = m.slice(0, 4); porAno[a] = (porAno[a] ?? 0) + porMes[m]; });
      const dias = Object.keys(porDia).sort().slice(-30);
      const totalGeral = meses.reduce((s, m) => s + porMes[m], 0);
      const resumoCab = ['Indicador', 'Valor'];
      const resumoLinhas: Array<Array<string | number>> = [
        ['Clientes activos', `${overview?.activeCustomers ?? 0} de ${overview?.totalCustomers ?? 0}`],
        ['Receita 30 dias', overview?.revenueLast30Days ? money(overview.revenueLast30Days) : '0 Kz'],
        ['A receber (pendente)', `${money(pendTotal)} (${pendCount} transac+Âº+Ães)`],
        ['Em atraso', `${money(lateTotal)} (${lateCount})`],
        ['Leads (total / convers+Ãºo / novos 7d)', `${totalLeads} / ${convRate}% / ${newLeads7}`],
        ['Total confirmado (todos os pagamentos)', money(totalGeral)],
      ];
      const anualCab = ['Ano', 'Confirmado (Kz)'];
      const anualLinhas = Object.keys(porAno).sort().map(a => [a, porAno[a]]);
      const mensalCab = ['M+Â¬s', 'Confirmado (Kz)'];
      const mensalLinhas = meses.map(m => [m, porMes[m]]);
      const diarioCab = ['Dia', 'Confirmado (Kz)'];
      const diarioLinhas = dias.map(d => [d, porDia[d]]);
      const estadoCab = ['Estado', 'Transac+Âº+Ães', 'Total (Kz)'];
      const estadoLinhas = Object.keys(porEstado).sort().map(e => [e, porEstado[e].n, porEstado[e].total]);
      const metodoCab = ['M+Â®todo', 'Transac+Âº+Ães', 'Total (Kz)'];
      const metodoLinhas = payMethods.map(m => [m.method, m.count, m.total]);
      if (formato === 'excel') {
        exportarExcel('relatorio-geral-samorafit', [
          { nome: 'Resumo', cabecalho: resumoCab, linhas: resumoLinhas, larguras: [36, 30] },
          { nome: 'Anual', cabecalho: anualCab, linhas: anualLinhas, larguras: [12, 20] },
          { nome: 'Mensal', cabecalho: mensalCab, linhas: mensalLinhas, larguras: [14, 20] },
          { nome: 'Diario (30 dias)', cabecalho: diarioCab, linhas: diarioLinhas, larguras: [14, 20] },
          { nome: 'Por estado', cabecalho: estadoCab, linhas: estadoLinhas, larguras: [16, 14, 18] },
          { nome: 'Por metodo', cabecalho: metodoCab, linhas: metodoLinhas, larguras: [24, 14, 18] },
        ]);
      } else {
        exportarPDF({
          titulo: 'Relat+Â¦rio Geral Ã”Ã‡Ã¶ SamoraFit', subtitulo: `Pagamentos anuais, mensais e di+Ã­rios -Ã€ ${lista.length} transac+Âº+Ães carregadas`, ficheiro: 'relatorio-geral-samorafit',
          seccoes: [
            { titulo: 'Resumo', cabecalho: resumoCab, linhas: resumoLinhas },
            { titulo: 'Anual', cabecalho: anualCab, linhas: anualLinhas },
            { titulo: 'Mensal', cabecalho: mensalCab, linhas: mensalLinhas },
            { titulo: 'Di+Ã­rio (+Â¦ltimos 30 dias)', cabecalho: diarioCab, linhas: diarioLinhas },
            { titulo: 'Por estado', cabecalho: estadoCab, linhas: estadoLinhas },
            { titulo: 'Por m+Â®todo', cabecalho: metodoCab, linhas: metodoLinhas },
          ],
        });
      }
    } finally { setGerandoRelatorio(false); }
  };
  const [chartRange, setChartRange] = useState<'mes' | 'tudo'>('mes');
  const revenueShown = chartRange === 'mes' ? revenueData.slice(-4) : revenueData;
  if (solveAtivo) return <><PageHeader eyebrow="Opera+Âº+Ãºo -Ã€ Hoje" title={metricTitle} subtitle="Resumo comercial e financeiro em tempo real." /><div className="metric-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '.8rem', marginBottom: '.8rem' }}><Metric label="Receita 30 dias" value="0 Kz" note="sem dados" /><Metric label="A receber" value="0 Kz" note="sem dados" /><Metric label="Em atraso" value="0 Kz" note="sem dados" /><Metric label="Leads" value="0" note="sem dados" /></div><Section title="Relat+Â¦rio do dia" note="Bloco de notas da opera+Âº+Ãºo"><div className="section-note">Sem dados para mostrar.</div></Section></>;
  return <><PageHeader eyebrow="Opera+Âº+Ãºo -Ã€ Hoje" title={metricTitle} subtitle="Resumo comercial e financeiro em tempo real." /><div className="metric-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '.8rem', marginBottom: '.8rem' }}><Metric label="Receita 30 dias" value={overview?.revenueLast30Days ? money(overview.revenueLast30Days) : '0 Kz'} note="pagamentos confirmados" loading={dashLoading} onClick={() => setLocation('/admin/pagamentos?filtro=Confirmado')} /><Metric label="A receber" value={money(pendTotal)} note={`${pendCount} transa+Âº+Ães pendentes`} loading={dashLoading} onClick={() => setLocation('/admin/pagamentos?filtro=Pendente')} /><Metric label="Em atraso" value={money(lateTotal)} note={`${lateCount} em aten+Âº+Ãºo`} negative loading={dashLoading} onClick={() => setLocation('/admin/pagamentos')} /><Metric label="Leads" value={String(totalLeads)} note={`${convRate}% convers+Ãºo -Ã€ ${newLeads7} novos 7d`} loading={dashLoading} onClick={() => setLocation('/admin/pipeline')} /></div>
  <Section title="Relat+Â¦rio do dia" note="Bloco de notas da opera+Âº+Ãºo" action={<div className="page-actions" style={{ display: 'flex', gap: '.45rem' }}><button className="btn-secondary" onClick={() => gerarRelatorioGeral('excel')} disabled={gerandoRelatorio}><FileSpreadsheet size={14} /> {gerandoRelatorio ? 'A gerar...' : 'Excel'}</button><button className="btn-secondary" onClick={() => gerarRelatorioGeral('pdf')} disabled={gerandoRelatorio}><FileText size={14} /> PDF</button><button className="btn-secondary" onClick={copyReport}><Code2 size={14} /> {copiedReport ? 'Copiado!' : 'Copiar'}</button></div>}>
    <div style={{ display: 'grid', gap: '.45rem', fontSize: '.76rem' }}>{reportLines.map(l => <div key={l} style={{ display: 'flex', gap: '.5rem', alignItems: 'baseline' }}><span style={{ width: 6, height: 6, borderRadius: '50%', background: 'hsl(var(--accent))', flexShrink: 0, transform: 'translateY(-1px)' }} />{l}</div>)}</div>
  </Section>
  <div className="content-grid" style={{ display: 'grid', gridTemplateColumns: '1.35fr .85fr', gap: '.8rem', marginBottom: '.8rem' }}><Section title="Ritmo comercial" note="Receita confirmada por m+Â¬s" action={<button className="btn-quiet" onClick={() => setChartRange(chartRange === 'mes' ? 'tudo' : 'mes')}>{chartRange === 'mes' ? 'Este m+Â¬s' : 'Per+Â¡odo total'} <ChevronDown size={13} /></button>}><div style={{ height: 165, display: 'flex', alignItems: 'end', gap: 'clamp(.4rem, 2.4vw, 1rem)', padding: '1rem .2rem .2rem', borderBottom: '1px solid hsl(var(--border))' }}>{dashLoading ? <div style={{ display: 'flex', gap: '.5rem', alignItems: 'end', flex: 1, width: '100%' }}><div className="skeleton" style={{ height: 60, flex: 1 }} /><div className="skeleton" style={{ height: 100, flex: 1 }} /><div className="skeleton" style={{ height: 80, flex: 1 }} /><div className="skeleton" style={{ height: 120, flex: 1 }} /></div> : (revenueShown.length > 0 ? revenueShown : []).map((d, i, arr) => { const max = Math.max(...arr.map(x => x.value ?? 0), 1); const pct = ((d.value ?? 0) / max) * 100; return <div key={i} style={{ flex: 1, height: `${Math.max(pct, 5)}%`, position: 'relative', minWidth: 7, background: i === arr.length - 1 ? 'hsl(var(--accent))' : 'hsl(var(--chart-2) / .72)', borderRadius: '3px 3px 0 0' }} title={`${d.value ?? 0} Kz`} />; })}</div><div style={{ display: 'flex', justifyContent: 'space-between', color: 'hsl(var(--muted-foreground))', fontSize: '.65rem', paddingTop: '.45rem' }}>{dashLoading ? <span>A verificarÃ”Ã‡Âª</span> : revenueShown.length > 0 ? revenueShown.map((d, i) => <span key={i}>{monthLabel(d.month) || `M${i + 1}`}</span>) : <span>Sem receita ainda Ã”Ã‡Ã¶ cria uma cobran+Âºa em Pagamentos</span>}</div></Section><Section title="Sa+Â¦de do ecossistema" note={dashLoading ? 'A verificarÃ”Ã‡Âª' : integrations.length > 0 ? `${integrations.length} canais` : 'Sem canais ligados'}><div style={{ display: 'grid', gap: '.72rem' }}>{integrations.length > 0 ? integrations.map((ig, i) => <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '.72rem' }}><div style={{ display: 'flex', alignItems: 'center', gap: '.5rem' }}><div style={{ width: 7, height: 7, borderRadius: '50%', background: ig.status === 'operacional' ? 'hsl(155 41% 43%)' : 'hsl(38 80% 50%)' }} />{ig.name}</div><Status tone={ig.status === 'operacional' ? 'good' : 'warn'}>{ig.status === 'operacional' ? 'Operacional' : ig.status}</Status></div>) : <div style={{ padding: '.7rem', fontSize: '.72rem', color: 'hsl(var(--muted-foreground))' }}>Sem dados de integra+Âº+Ãºo</div>}</div></Section></div><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.8rem' }}><Section title="Leads recentes" note="+Ãœltimas capta+Âº+Ães"><div style={{ display: 'grid', gap: '.5rem' }}>{(leads.length > 0 ? leads.slice(0, 5) : []).map(l => <div key={l.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '.5rem 0', borderBottom: '1px solid hsl(var(--border))', fontSize: '.73rem' }}><div><div style={{ fontWeight: 600 }}>{l.name}</div><div style={{ color: 'hsl(var(--muted-foreground))' }}>{l.company}</div></div><Status tone={l.status === 'Convertido' ? 'good' : l.status === 'Perdido' ? 'danger' : 'neutral'}>{l.status}</Status></div>)}</div></Section><Section title="Clientes activos" note="Estado das contas"><div style={{ display: 'grid', gap: '.5rem' }}>{(customers.length > 0 ? customers.slice(0, 5) : []).map(c => <div key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '.5rem 0', borderBottom: '1px solid hsl(var(--border))', fontSize: '.73rem' }}><div><div style={{ fontWeight: 600 }}>{c.name}</div><div style={{ color: 'hsl(var(--muted-foreground))' }}>{c.company}</div></div><Status tone={c.state === 'Activo' ? 'good' : 'warn'}>{c.state}</Status></div>)}</div></Section></div><div className="content-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '.8rem', marginBottom: '.8rem' }}>
<Section title="Funil de leads" note={`${totalLeads} oportunidades -Ã€ ${convRate}% convers+Ãºo`}><div style={{ display: 'grid', gap: '.55rem' }}>{dashLoading ? <><div className="skeleton" style={{ height: 8 }} /><div className="skeleton" style={{ height: 8 }} /><div className="skeleton" style={{ height: 8 }} /><div className="skeleton" style={{ height: 8 }} /><div className="skeleton" style={{ height: 8 }} /><div className="skeleton" style={{ height: 8 }} /></> : funnel.map(f => { const max = Math.max(...funnel.map(x => x.count), 1); const isConv = f.key === 'convertido'; const isLost = f.key === 'perdido'; return <div key={f.key} style={{ display: 'grid', gridTemplateColumns: '104px 1fr 32px', alignItems: 'center', gap: '.6rem', fontSize: '.72rem' }}><span style={{ fontWeight: 600 }}>{f.label}</span><div style={{ height: 8, background: 'hsl(var(--secondary))', borderRadius: 4 }}><div style={{ height: '100%', width: `${f.count > 0 ? Math.max((f.count / max) * 100, 5) : 0}%`, background: isConv ? 'hsl(155 41% 43%)' : isLost ? 'hsl(0 84% 60%)' : 'hsl(var(--accent))', borderRadius: 4 }} /></div><span className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>{f.count}</span></div>; })}{!dashLoading && funnel.every(f => !f.count) && <div style={{ padding: '.7rem', fontSize: '.72rem', color: 'hsl(var(--muted-foreground))' }}>Sem leads ainda Ã”Ã‡Ã¶ cria o primeiro em Leads</div>}</div></Section>
<Section title="Origens de leads" note="De onde v+Â¬m as oportunidades"><div style={{ display: 'grid', gap: '.55rem' }}>{!dashLoading && sources.length === 0 && <div style={{ padding: '.7rem', fontSize: '.72rem', color: 'hsl(var(--muted-foreground))' }}>Nada ainda Ã”Ã‡Ã¶ regista um lead para ver as origens</div>}{dashLoading ? <><div className="skeleton" style={{ height: 8 }} /><div className="skeleton" style={{ height: 8 }} /><div className="skeleton" style={{ height: 8 }} /><div className="skeleton" style={{ height: 8 }} /><div className="skeleton" style={{ height: 8 }} /></> : sources.map(s => { const max = Math.max(...sources.map(x => x.count), 1); return <div key={s.source} style={{ display: 'grid', gridTemplateColumns: '104px 1fr 32px', alignItems: 'center', gap: '.6rem', fontSize: '.72rem' }}><span style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{srcLabel(s.source)}</span><div style={{ height: 8, background: 'hsl(var(--secondary))', borderRadius: 4 }}><div style={{ height: '100%', width: `${s.count > 0 ? Math.max((s.count / max) * 100, 5) : 0}%`, background: 'hsl(var(--chart-2) / .8)', borderRadius: 4 }} /></div><span className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>{s.count}</span></div>; })}</div></Section>
<Section title="M+Â®todos de pagamento" note="Transa+Âº+Ães por m+Â®todo"><div style={{ display: 'grid', gap: '.2rem' }}>{!dashLoading && payMethods.length === 0 && <div style={{ padding: '.7rem', fontSize: '.72rem', color: 'hsl(var(--muted-foreground))' }}>Nada ainda Ã”Ã‡Ã¶ confirma uma transa+Âº+Ãºo para ver os m+Â®todos</div>}{dashLoading ? <><div className="skeleton" style={{ height: 28 }} /><div className="skeleton" style={{ height: 28 }} /><div className="skeleton" style={{ height: 28 }} /><div className="skeleton" style={{ height: 28 }} /></> : payMethods.map(m => <div key={m.method} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '.5rem 0', borderBottom: '1px solid hsl(var(--border))', fontSize: '.73rem' }}><div><div style={{ fontWeight: 600 }}>{m.method}</div><div style={{ color: 'hsl(var(--muted-foreground))' }}>{m.count} transa+Âº+Ães</div></div><span className="mono" style={{ fontWeight: 700 }}>{money(m.total)}</span></div>)}</div></Section>
</div></>;
}

function StaffSelect({ value, onChange, staff, onStaffCreated, allowCreate = true, readOnly = false }: { value: string; onChange: (id: string) => void; staff: Array<{ id: string; name: string }>; onStaffCreated?: () => void | Promise<void>; allowCreate?: boolean; readOnly?: boolean }) {
  const [adding, setAdding] = useState(false);
  const [nName, setNName] = useState(''); const [nEmail, setNEmail] = useState(''); const [nRole, setNRole] = useState('comercial');
  const [nMsg, setNMsg] = useState(''); const [nBusy, setNBusy] = useState(false);
  const known = (staff ?? []).some((s) => s.id === value);
  const pick = (v: string) => {
    if (v === '__new__') { if (!allowCreate) return; setNMsg(''); setAdding(true); return; }
    setAdding(false); onChange(v);
  };
  const create = async () => {
    if (!nName.trim() || !nEmail.trim()) { setNMsg('Nome e email s+Ãºo obrigat+Â¦rios'); return; }
    setNBusy(true); setNMsg('');
    try {
      const token = localStorage.getItem('token');
      const base = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${base}/api/v1/users/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ name: nName.trim(), email: nEmail.trim(), role: nRole }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || res.statusText);
      const id = json.data?.id as string | undefined;
      setNName(''); setNEmail(''); setAdding(false);
      await onStaffCreated?.();
      if (id) onChange(id);
      else setNMsg('Criado! Password tempor+Ã­ria: ' + (json.data?.tempPassword || 'Ã”Ã‡Ã¶'));
    } catch (e: any) { setNMsg('Erro: ' + (e.message || 'falha a criar')); }
    setNBusy(false);
  };
  return <div style={{ display: 'grid', gap: '.4rem' }}>
    <label><span className="form-label">Respons+Ã­vel</span><select className="select" style={{ width: '100%' }} value={known ? value : (value ? value : '')} onChange={(e) => pick(e.target.value)} disabled={readOnly}>{readOnly ? null : <option value="">Ã”Ã‡Ã¶</option>}{(staff ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}{value && !known ? <option value={value}>{value}</option> : null}{allowCreate && !readOnly ? <option value="__new__">Â´+Ã¯ Adicionar respons+Ã­velÃ”Ã‡Âª</option> : null}</select></label>
    {adding && allowCreate ? <div className="card" style={{ boxShadow: 'none', background: 'hsl(var(--secondary) / .7)', padding: '.6rem', display: 'grid', gap: '.4rem' }}><input className="input" style={{ width: '100%' }} value={nName} onChange={(e) => setNName(e.target.value)} placeholder="Nome completo *" /><input className="input" style={{ width: '100%' }} value={nEmail} onChange={(e) => setNEmail(e.target.value)} placeholder="Email *" type="email" /><select className="select" style={{ width: '100%' }} value={nRole} onChange={(e) => setNRole(e.target.value)}><option value="comercial">Comercial</option><option value="gestor">Gestor</option><option value="financeiro">Financeiro</option><option value="operacional">Operacional</option><option value="administrador">Administrador</option></select><div style={{ display: 'flex', gap: '.4rem' }}><button className="btn-secondary" onClick={() => { setAdding(false); setNMsg(''); }} style={{ flex: 1 }}>Cancelar</button><button className="btn-primary" onClick={create} disabled={nBusy} style={{ flex: 1 }}><Check size={14} /> {nBusy ? 'A criarÃ”Ã‡Âª' : 'Criar'}</button></div></div> : null}
    {nMsg ? <div style={{ fontSize: '.72rem' }}>{nMsg}</div> : null}
  </div>;
}

function LeadFicha({ lead, staff, onClose, onChanged, onStaffCreated, allowCreate = true, readOnlyOwner = false }: { lead: Lead; staff: Array<{ id: string; name: string }>; onClose: () => void; onChanged?: () => void; onStaffCreated?: () => void | Promise<void>; allowCreate?: boolean; readOnlyOwner?: boolean }) {
  const apiEstado = (TRACK_LABEL_TO_API[lead.status] || LEAD_PT_TO_API[lead.status] || lead.statusApi || 'novo_lead');
  // "Nova" s+Â¦ existe para quem ainda n+Ãºo saiu dela (regra de sentido +Â¦nico, ver
  // tamb+Â®m a guarda do servidor no PATCH).
  const podeVoltar = canonEtapa(apiEstado) === 'novo_lead';
  const [fResp, setFResp] = useState(lead.owner || '');
  const [fEstado, setFEstado] = useState(TRACK_PT[apiEstado] ?? lead.status);
  const [fProd, setFProd] = useState(lead.produtoInteresse || '');
  const [fProx, setFProx] = useState(lead.proximoContato || '');
  const [fMotivo, setFMotivo] = useState(lead.motivoPerda || '');
  const [hist, setHist] = useState<any[]>([]);
  const [loadingH, setLoadingH] = useState(true);
  const [cCanal, setCCanal] = useState('WhatsApp');
  const [cResult, setCResult] = useState('Interessado');
  const [cPasso, setCPasso] = useState('Contactar amanh+Ãº');
  const [cData, setCData] = useState(passoParaDataLocal('Contactar amanh+Ãº'));
  const [cObs, setCObs] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const loadHist = async () => {
    setLoadingH(true);
    try { const j = await leadFetch(`/api/v1/leads/${lead.id}/contacts`); setHist(j.data || []); } catch { setHist([]); }
    setLoadingH(false);
  };
  useEffect(() => { loadHist(); }, [lead.id]);
  const zapNum = lead.whatsapp || lead.phone || '';
  const zap = waLink(zapNum);
  const telDigits = waDigits(lead.phone || zapNum);
  const tel = telDigits ? `tel:+${telDigits}` : '';
  const fmtH = fmtDataHora;
  const guardar = async () => {
    setBusy(true); setMsg('');
    try {
      await leadFetch(`/api/v1/leads/${lead.id}`, { method: 'PATCH', body: JSON.stringify({ ownerId: fResp || null, status: TRACK_LABEL_TO_API[fEstado] || 'novo_lead', produtoInteresse: fProd || null, proximoContato: fProx || null, motivoPerda: fMotivo || null }) });
      onChanged?.(); onClose();
    } catch (e: any) { setMsg('Erro: ' + (e.message || 'falha a guardar')); }
    setBusy(false);
  };
  const registar = async () => {
    setBusy(true); setMsg('');
    try {
      await leadFetch(`/api/v1/leads/${lead.id}/contacts`, { method: 'POST', body: JSON.stringify({ canal: cCanal, resultado: cResult, proximo_passo: cPasso, proximo_contato: cData || undefined, observacao: cObs || undefined }) });
      setCObs(''); await loadHist(); onChanged?.(); setMsg('Contacto registado.');
    } catch (e: any) { setMsg('Erro: ' + (e.message || 'falha a registar')); }
    setBusy(false);
  };
  const mudaPasso = (v: string) => {
    setCPasso(v);
    const d = passoParaDataLocal(v);
    if (d) setCData(d);
    if (v === 'Sem pr+Â¦ximo contacto') setCData('');
  };
  return <Modal title={lead.name} subtitle={`${lead.code || ''} -Ã€ entrou ${fmtDateShort(lead.createdAt)} -Ã€ ${srcLabel(lead.source)} -Ã€ ${canalOf(lead)}`} onClose={onClose}>
    <div style={{ display: 'grid', gap: '.9rem' }}>
      <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
        {zap ? <a className="btn-primary" href={zap} target="_blank" rel="noreferrer" style={{ flex: 1, textDecoration: 'none' }}><MessageCircle size={14} /> WhatsApp</a> : null}
        {tel ? <a className="btn-secondary" href={tel} style={{ flex: 1, textDecoration: 'none' }}><PhoneCall size={14} /> Ligar</a> : null}
        {!zap && !tel ? <div className="section-note">Sem n+Â¦mero para contactar.</div> : null}
      </div>
      <div style={{ fontSize: '.74rem', display: 'grid', gap: '.25rem' }}>
        {lead.phone ? <div>Telefone: <span className="mono">{lead.phone}</span></div> : null}
        {lead.whatsapp ? <div>WhatsApp: <span className="mono">{lead.whatsapp}</span></div> : null}
        {lead.email ? <div>Email: {lead.email}</div> : null}
        {lead.company ? <div>Empresa: {lead.company}</div> : null}
        <div>Produto de interesse: {lead.produtoInteresse || 'Ã”Ã‡Ã¶'}</div>
        {/* A data em que a lead passou a Convertida, marcada pelo servidor na mudan+Âºa
            de etapa (ver PATCH /leads/:id). Fica vazia enquanto n+Ãºo houver convers+Ãºo. */}
        {lead.convertedAt ? <div>Convertida em: {fmtH(lead.convertedAt)}</div> : null}
      </div>
      {(lead.campanhas && lead.campanhas.length > 0) ? <div>
        <div className="eyebrow" style={{ marginBottom: '.45rem' }}>Campanhas / interesses</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.35rem' }}>{[{ source: lead.source, produtoInteresse: lead.produtoInteresse } as any, ...lead.campanhas].map((c: any, i: number) => <span key={i} className="lead-cmp-chip" style={{ background: 'hsl(var(--secondary) / .5)' }}>{c.source}{c.produtoInteresse ? ` -Ã€ ${c.produtoInteresse}` : ''}</span>)}</div>
      </div> : null}
      <div>
        <div className="eyebrow" style={{ marginBottom: '.45rem' }}>Ficha</div>
        <div className="form-grid">
          <StaffSelect value={fResp} onChange={setFResp} staff={staff} onStaffCreated={onStaffCreated} allowCreate={allowCreate} readOnly={readOnlyOwner} />
          <label><span className="form-label">Estado</span><select className="select" data-testid="select-ficha-status" style={{ width: '100%' }} value={fEstado} onChange={(e) => setFEstado(e.target.value)} title={podeVoltar ? 'Muda a etapa da lead' : 'Uma lead que j+Ã­ saiu de -Â½Nova-+ n+Ãºo volta atr+Ã­s. Registe o contacto.'}>{TRACK_FICHA_OPTS.map((o) => <option key={o} disabled={o === 'Nova' && !podeVoltar}>{o}</option>)}</select></label>
          <FormField label="Produto / servi+Âºo de interesse" value={fProd} onChange={setFProd} placeholder="Ex.: Plano Mensal" />
          <label><span className="form-label">Pr+Â¦ximo contacto</span><input className="input" type="date" style={{ width: '100%' }} value={fProx} onChange={(e) => setFProx(e.target.value)} /></label>
          {fEstado === 'Perdida' ? <FormField label="Motivo (perdida)" value={fMotivo} onChange={setFMotivo} placeholder="Ex.: sem interesse neste momento" /> : null}
        </div>
        <div style={{ display: 'flex', marginTop: '.6rem' }}><button className="btn-primary" onClick={guardar} disabled={busy} style={{ flex: 1 }}><Check size={14} /> {busy ? 'A guardarÃ”Ã‡Âª' : 'Guardar ficha'}</button></div>
      </div>
      <div>
        <div className="eyebrow" style={{ marginBottom: '.45rem' }}>Hist+Â¦rico de contactos</div>
        {loadingH ? <div className="section-note">A carregarÃ”Ã‡Âª</div> : hist.length === 0 ? <div className="section-note">Sem contactos registados.</div> :
        <div className="table-wrap historico-tabela"><table className="data-table"><thead><tr><th>Data</th><th>Funcion+Ã­rio</th><th>Canal</th><th>Resultado</th><th>Pr+Â¦x.</th><th>Obs.</th></tr></thead><tbody>{hist.map((h: any) => <tr key={h.id}><td data-label="Data" style={{ whiteSpace: 'nowrap' }}>{fmtH(h.created_at)}</td><td data-label="Funcion+Ã­rio">{h.staff_nome || 'Ã”Ã‡Ã¶'}</td><td data-label="Canal">{h.canal}</td><td data-label="Resultado">{h.resultado}</td><td data-label="Pr+Â¦x. contacto" style={{ whiteSpace: 'nowrap' }}>{h.proximo_contato ? fmtDateShort(h.proximo_contato) : 'Ã”Ã‡Ã¶'}</td><td data-label="Obs." style={{ fontSize: '.7rem' }}>{h.observacao || 'Ã”Ã‡Ã¶'}</td></tr>)}</tbody></table></div>}
      </div>
      <div>
        <div className="eyebrow" style={{ marginBottom: '.45rem' }}>Registar contacto</div>
        <div className="form-grid">
          <label><span className="form-label">Canal</span><select className="select" style={{ width: '100%' }} value={cCanal} onChange={(e) => setCCanal(e.target.value)}>{LEAD_CANAIS.map((o) => <option key={o}>{o}</option>)}</select></label>
          <label><span className="form-label">Resultado</span><select className="select" style={{ width: '100%' }} value={cResult} onChange={(e) => setCResult(e.target.value)}>{LEAD_RESULTADOS.map((o) => <option key={o}>{o}</option>)}</select></label>
          <label><span className="form-label">Pr+Â¦ximo passo</span><select className="select" style={{ width: '100%' }} value={cPasso} onChange={(e) => mudaPasso(e.target.value)}>{LEAD_PASSOS.map((o) => <option key={o}>{o}</option>)}</select></label>
          <label><span className="form-label">Data pr+Â¦ximo contacto</span><input className="input" type="date" style={{ width: '100%' }} value={cData} onChange={(e) => setCData(e.target.value)} /></label>
          <label><span className="form-label">Observa+Âº+Ãºo (opcional)</span><input className="input" style={{ width: '100%' }} value={cObs} onChange={(e) => setCObs(e.target.value)} placeholder="Info relevante" /></label>
        </div>
        <div style={{ display: 'flex', marginTop: '.6rem' }}><button className="btn-secondary" onClick={registar} disabled={busy} style={{ flex: 1 }}><Plus size={14} /> {busy ? 'A registarÃ”Ã‡Âª' : 'Registar'}</button></div>
      </div>
      {msg ? <div style={{ fontSize: '.76rem' }}>{msg}</div> : null}
    </div>
  </Modal>;
}

// Observa+Âº+Ães edit+Ã­veis na linha da tabela de leads. Mesmo contrato de grava+Âº+Ãºo da
// coluna Etapa: update optimista na query + PATCH, e refetch no fim (onSettled) para
// a linha reflectir o servidor tanto no sucesso como no erro. Enquanto o campo est+Ã­
// em foco n+Ãºo reescreve o rascunho (um refetch de fundo n+Ãºo pode apagar o que o
// utilizador est+Ã­ a escrever).
// `servidor` +Â® o valor confirmado em cache: depois do update optimista `lead.notes`
// j+Ã­ +Â® o rascunho, por isso o valor do servidor s+Â¦ existe aqui Ã”Ã‡Ã¶ +Â® o que permite
// repor o campo quando o PATCH falha, em vez de deixar texto que nunca foi gravado.
// `cancelar` distingue "o utilizador saiu" de "o utilizador carregou em Escape", para
// que o blur do Escape n+Ãºo dispare a grava+Âº+Ãºo do rascunho que se quer abandonar.
type NotasEstado = 'idle' | 'a-guardar' | 'guardado' | 'erro';
function LeadNotesCell({ lead, updateMut, onSaved }: { lead: Lead; updateMut: ReturnType<typeof useUpdateLead>; onSaved: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [rascunho, setRascunho] = useState(lead.notes ?? '');
  const [estado, setEstado] = useState<NotasEstado>('idle');
  const aEditar = useRef(false);
  const cancelar = useRef(false);
  const servidor = useRef(lead.notes ?? '');
  useEffect(() => { if (!aEditar.current) { servidor.current = lead.notes ?? ''; setRascunho(servidor.current); } }, [lead.notes]);
  useEffect(() => { if (estado !== 'guardado') return; const t = setTimeout(() => setEstado('idle'), 1600); return () => clearTimeout(t); }, [estado]);
  const guardar = () => {
    const valor = rascunho.trim();
    setRascunho(valor);
    const anterior = servidor.current;
    if (valor === anterior) { setEstado('idle'); return; }
    servidor.current = valor;
    qc.setQueryData<any>(['/api/v1/leads'], (old: any) => (old?.data ? { ...old, data: old.data.map((x: any) => (x.id === lead.id ? { ...x, notes: valor } : x)) } : old));
    setEstado('a-guardar');
    updateMut.mutate({ id: lead.id, data: { notes: valor } }, {
      onSuccess: () => setEstado('guardado'),
      onError: (e: any) => {
        servidor.current = anterior;
        setRascunho(anterior);
        setEstado('erro');
        toast({ title: 'Observa+Âº+Ães n+Ãºo guardadas', description: `${lead.name}: ${e?.message || 'falha ao gravar'} Ã”Ã‡Ã¶ a nota anterior foi reposta.`, variant: 'destructive' });
      },
      onSettled: onSaved,
    });
  };
  return <span className="cell-notes-wrap">
    <input
      className={'input cell-notes' + (estado === 'erro' ? ' is-error' : '')}
      data-testid={`input-lead-notes-${lead.id}`}
      aria-label={`Observa+Âº+Ães de ${lead.name}`}
      aria-invalid={estado === 'erro' || undefined}
      aria-busy={estado === 'a-guardar' || undefined}
      title={rascunho || undefined}
      value={rascunho}
      placeholder="Sem observa+Âº+Ães"
      onFocus={() => { aEditar.current = true; setEstado('idle'); }}
      onChange={e => setRascunho(e.target.value)}
      onBlur={() => { aEditar.current = false; if (cancelar.current) { cancelar.current = false; return; } guardar(); }}
      onKeyDown={e => {
        if (e.key === 'Escape') { e.preventDefault(); cancelar.current = true; setRascunho(servidor.current); setEstado('idle'); (e.target as HTMLInputElement).blur(); return; }
        if (e.key === 'Enter') {
          e.preventDefault();
          (e.target as HTMLInputElement).blur();
          const proxima = e.currentTarget.closest('tr')?.nextElementSibling?.querySelector<HTMLInputElement>('.cell-notes');
          proxima?.focus();
        }
      }}
    />
    {estado !== 'idle' ? <span role="status" className={'cell-notes-flag ' + estado}>{estado === 'a-guardar' ? 'Ã”Ã‡Âª' : estado === 'guardado' ? 'Ã”Â£Ã´' : '!'}</span> : null}
  </span>;
}

// Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡
// M+Ã´DULO DE LEADS Ã”Ã‡Ã¶ base central + pastas por etapa
//
// Invariante do m+Â¦dulo: existe UMA base (`leads`, carregada pelo CRM). Leads
// Totais mostra a base inteira e nunca +Â® recortada por etapa; cada pasta de etapa
// +Â® apenas um recorte em mem+Â¦ria dessa mesma base, escolhido pela URL. Da+Â¡ a
// consequ+Â¬ncia pedida: mudar a etapa de uma lead realoca-a dentro de Leads Totais,
// nunca a remove. As contagens das pastas e o total do cabe+Âºalho saem sempre do
// mesmo array que alimenta a tabela, para n+Ãºo poderem divergir das linhas.
// Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡
// Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡
// M+Â¦dulo 6: as pastas por etapa sa+Â¡ram da navega+Âº+Ãºo. O cabe+Âºalho e a tabela
// mostram a base inteira com a etapa, o respons+Ã­vel e as datas j+Ã­ +Ã¡ vista, e
// filtrar por etapa faz-se nos KPIs/acima da tabela. `LEAD_ETAPAS` continua a
// ser a lista can+Â¦nica de etapas (usada nas contagens e no funil) e o URL
// /admin/leads/:etapa continua a responder para links antigos, mas j+Ã­ n+Ãºo +Â®
// oferecido como card de navega+Âº+Ãºo.
// Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡
const LEAD_ETAPAS = ['novo_lead', 'qualificado', 'convertido', 'perdido'];
// Segmento de URL da vista "Leads Totais" (a base completa). Tem rota pr+Â¦pria para
// n+Ãºo ser a mesma coisa que a pasta "Nova": sem esta distin+Âº+Ãºo, abrir Leads Totais
// e abrir Novas seriam o mesmo ecr+Ãº com nomes diferentes. Entrar em Leads sem rota
// mostra "Novas" (a pasta de entrada); os totais vivem em /admin/leads/total.
const LEAD_TOTAL = 'total';
// Etapa can+Â¦nica: o valor API (`statusApi`) manda; o r+Â¦tulo +Â® apenas apresenta+Âº+Ãºo.
const etapaDe = (l: Lead) => canonEtapa(l.statusApi || LEAD_PT_TO_API[l.status] || TRACK_LABEL_TO_API[l.status] || 'novo_lead');
const etapaNome = (api: string) => TRACK_PT[api] ?? api;

/** Base de leads: o bot+Ãºo que abre Leads Totais (a base sem grupo activo). */
function LeadsPastas({ total, activo }: { total: number; activo: boolean }) {
  return (
    <nav className="lead-pastas" aria-label="Base de leads">
      <Link href={`/admin/leads/${LEAD_TOTAL}`} className={'lead-pasta' + (activo ? ' is-active' : '')} data-testid="pasta-leads-totais">
        <span className="lead-pasta-name">Leads Totais</span>
        <span className="lead-pasta-n">{total}</span>
      </Link>
    </nav>
  );
}

/** Estados sem resultados Ã”Ã‡Ã¶ cada um diz o que fazer a seguir. */
function LeadsVazio({ tipo, pasta, onLimpar, onNovo }: { tipo: 'base' | 'pasta' | 'filtros' | 'kpi'; pasta?: string | null; onLimpar: () => void; onNovo: () => void }) {
  if (tipo === 'base') return <EmptyState title="A base ainda n+Ãºo tem leads" text="Leads Totais +Â® a base central do m+Â¦dulo: todos os leads criados aparecem aqui, em qualquer etapa." action={<button className="btn-primary" onClick={onNovo} data-testid="button-add-lead-vazio"><Plus size={15} /> Criar o primeiro lead</button>} />;
  if (tipo === 'pasta') return <EmptyState title={`Nenhum lead em Ã”Ã‡Â£${pasta}Ã”Ã‡Ã˜`} text="A pasta est+Ã­ vazia, mas os leads continuam todos em Leads Totais: mudar de etapa nunca os remove da base." action={<Link href={`/admin/leads/${LEAD_TOTAL}`} className="btn-secondary">Ver Leads Totais</Link>} />;
  if (tipo === 'kpi') return <EmptyState title="Nenhum lead neste grupo" text="N+Ãºo h+Ã­ leads que correspondam a este cruzamento de etapas." action={<button className="btn-secondary" onClick={onLimpar}>Limpar filtros</button>} />;
  return <EmptyState title="Nenhum lead corresponde aos filtros" text="Ajuste a pesquisa, a origem, o respons+Ã­vel ou o acompanhamento para ver resultados." action={<button className="btn-secondary" onClick={onLimpar} data-testid="button-limpar-filtros">Limpar filtros</button>} />;
}

function LeadsPage({ leads, userName, onChanged, loading, erro, onRetry }: { leads: Lead[]; userName?: string; onChanged?: () => void; loading?: boolean; erro?: boolean; onRetry?: () => void }) {
  // A vista +Â® sempre a base (o workflow de sempre: research, filtros, KPIs e as
  // pastas de etapa troc+Ã­veis). O que muda +Â® onde se entra:
  //   - sem rota (/admin/leads)   Ã”Ã¥Ã† base com o grupo "Novas"activo
  //   - "total" (/admin/leads/total) Ã”Ã¥Ã† Leads Totais: a base sem grupo, o bot+Ãºo
  // "Nova" N+Ã¢O +Â® uma pasta fixa Ã”Ã‡Ã¶ os KPIs e o filtro de etapa ficam dispon+Â¡veis
  // para trocar de grupo a qualquer momento, como antes.
  const { etapa: etapaUrl } = useParams<{ etapa?: string }>();
  const { toast } = useToast();
  const ehTotal = etapaUrl === LEAD_TOTAL;
  // Pasta de etapa continua a ser a URL (`/admin/leads/:etapa`), para links
  // profundos e para o bot+Ãºo de cada pasta; sem rota e "total" mostram a base.
  const pasta = etapaUrl && LEAD_ETAPAS.includes(etapaUrl) ? etapaUrl : null;
  const trackOf = (l: Lead) => etapaNome(etapaDe(l));
  const convertida = (l: Lead) => etapaDe(l) === 'convertido';
  const [q, setQ] = useState(() => { try { return (JSON.parse(localStorage.getItem('leads-view') || '{}') as any).q || ''; } catch { return ''; } });
  const [status, setStatus] = useState(() => { try { return (JSON.parse(localStorage.getItem('leads-view') || '{}') as any).status || 'Todos'; } catch { return 'Todos'; } });
  const [source, setSource] = useState(() => { try { return (JSON.parse(localStorage.getItem('leads-view') || '{}') as any).source || 'Todas'; } catch { return 'Todas'; } });
  const [owner, setOwner] = useState('Todos');
  const [editing, setEditing] = useState<Lead | null>(null); const [open, setOpen] = useState(false);
  const [viewMsg, setViewMsg] = useState('');
  const [acomp, setAcomp] = useState('Todos');
  const [canal, setCanal] = useState('Todos');
  // Grupo inicial: entrar em Leads mostra as Novas (+Â® por onde o trabalho come+Âºa);
  // Leads Totais +Â® a base sem este grupo. Em qualquer rota de pasta o grupo +Â®
  // ignorado (a pasta j+Ã­ +Â® o recorte) e os KPIs n+Ãºo aparecem.
  const filtroInicial = ehTotal ? 'todos' : 'novas';
  const [filtro, setFiltro] = useState(filtroInicial);
  // Mudar de rota +Â® escolher onde se est+Ã­, n+Ãºo filtrar a lista: o grupo segue a
  // rota (Novas na entrada, todos em Leads Totais) para nunca abrir j+Ã­ filtrado
  // sem o gestor o ter pedido.
  useEffect(() => { setFiltro(filtroInicial); }, [filtroInicial]);
  const toggleFiltro = (f: string) => setFiltro((cur) => (cur === f ? 'todos' : f));
  const [ficha, setFicha] = useState<Lead | null>(null);
  const [resumo, setResumo] = useState<any>(null);
  const [follows, setFollows] = useState<any[]>([]);
  // Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡ Anima+Âº+Ãºo da lead que chega (M+Â¦dulo 6) Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡Ã”Ã¶Ã‡
  // A lead n+Ãºo +Â® anunciada fora da lista: o pr+Â¦prio card +Â® que se destaca quando
  // entra na base, venha de onde vier (formul+Ã­rio, importa+Âº+Ãºo ou outro
  // utilizador). A primeira carga n+Ãºo anima nada (+Â® a base que j+Ã­ existia), cada
  // lead +Â® animada uma +Â¦nica vez e o destaque some sozinho para n+Ãºo ficar preso.
  const vistasRef = useRef<Set<string> | null>(null);
  const [aRecem, setARecem] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    if (!leads.length) return;
    const vistas = vistasRef.current;
    if (!vistas) { vistasRef.current = new Set(leads.map((l) => l.id)); return; }
    const entradas = leads.filter((l) => !vistas.has(l.id));
    if (!entradas.length) return;
    entradas.forEach((l) => vistas.add(l.id));
    setARecem((atual) => new Set([...atual, ...entradas.map((l) => l.id)]));
    const t = setTimeout(() => setARecem((atual) => {
      const seguinte = new Set(atual);
      entradas.forEach((l) => seguinte.delete(l.id));
      return seguinte;
    }), 4000);
    return () => clearTimeout(t);
  }, [leads]);
  const chegouAgora = (l: Lead) => aRecem.has(l.id);
  const createMut = useCreateLead(); const updateMut = useUpdateLead();
  const qc = useQueryClient();
  const { user: me } = useAuth();
  const meId = (me as any)?.id as string | undefined;
  const meRole = String((me as any)?.role || '').toLowerCase();
  const canAddStaff = meRole === 'administrador' || meRole === 'gestor';
  const usersQ = useListUsersAll();
  const staff: Array<{ id: string; name: string }> = ((usersQ.data as any)?.data ?? []).map((u: any) => ({ id: u.id, name: u.name }));
  const staffName = (id: string) => staff.find((s) => s.id === id)?.name || id || 'Ã”Ã‡Ã¶';
  const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const semAcomp = (l: Lead) => (l.contactosTotal ?? 0) === 0 || (!!l.proximoContato && l.proximoContato < hojeISO());
  // R+Â¦tulos dos grupos de KPI: o chip de filtro activo mostra o nome que o
  // utilizador l+Â¬ no cart+Ãºo, nunca a chave interna (`emAcomp`, `novas`, ...).
  const KPI_ROTULO: Record<string, string> = { novas: 'Novas', emAcomp: 'Em acompanhamento', convertidas: 'Convertidas', perdidas: 'Perdidas' };
  // Filtro KPI Ã”Ã‡Ã¶ s+Â¦ dados reais da API (status + contactosTotal calculado no backend)
  const kpiMatch = (l: Lead, f: string) => {
    if (f === 'todos') return true;
    const t = trackOf(l);
    if (f === 'novas') return t === 'Nova';
    if (f === 'emAcomp') return t === 'Em acompanhamento';
    if (f === 'convertidas') return t === 'Convertida';
    if (f === 'perdidas') return t === 'Perdida';
    return true;
  };
  const refreshTrack = async () => {
    try { const j = await leadFetch('/api/v1/leads/resumo'); setResumo(j.data); } catch {}
    try { const f = await leadFetch('/api/v1/leads/followups/hoje'); setFollows(f.data || []); } catch {}
  };
  const resumoTimer = useRef<number | null>(null);
  useEffect(() => () => { if (resumoTimer.current) clearTimeout(resumoTimer.current); }, []);
  useEffect(() => { refreshTrack(); }, []);
  // Detec+Âº+Ãºo de chegadas. A anima+Âº+Ãºo do card +Â® o aviso de que entrou uma lead, e
  // um aviso s+Â¦ vale se for atempado: o resumo (contagens, leitura barata) +Â®
  // perguntado de 30 em 30 segundos e, quando o total sobe, a lista +Â® relida Ã”Ã‡Ã¶ assim
  // o card acende sem ningu+Â®m ter de mexer em outra lead nem recarregar a p+Ã­gina.
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible') void refreshTrack(); }, 30000);
    return () => clearInterval(t);
  }, []);
  const totalAnterior = useRef<number | null>(null);
  useEffect(() => {
    const total = Number((resumo as any)?.total ?? 0);
    if (!total) return;
    const antes = totalAnterior.current;
    totalAnterior.current = total;
    if (antes !== null && total > antes) onChanged?.();
  }, [resumo, onChanged]);
  const reloadAll = () => { onChanged?.(); refreshTrack(); };
  const owners = useMemo(() => Array.from(new Set(leads.map(l => l.owner).filter(Boolean))), [leads]);
  // Origens reais da lista (campanhas) Ã”Ã¥Ã† op+Âº+Ães do filtro + r+Â¦tulos PT.
  const sourceOpts = useMemo(() => Array.from(new Set(leads.map(l => String(l.source || '').trim()).filter(Boolean))), [leads]);
  // Contagens por etapa: sempre da base inteira, nunca do recorte da pasta Ã”Ã‡Ã¶ +Â® o
  // que permite ver, de relance, para onde uma lead foi movida.
  const contagens = useMemo(() => LEAD_ETAPAS.map((api) => ({ api, n: leads.reduce((acc, l) => (etapaDe(l) === api ? acc + 1 : acc), 0) })), [leads]);
  // Pasta = recorte da base; Leads Totais = base sem recorte de etapa.
  const naVista = useMemo(() => (pasta ? leads.filter((l) => etapaDe(l) === pasta) : leads), [leads, pasta]);
  // Dentro de uma pasta a etapa j+Ã­ est+Ã­ fixada pela URL: o filtro de etapa e os
  // KPIs (que s+Ãºo cruzamentos de etapa) saem fora para n+Ãºo se contradizerem.
  const statusVista = pasta ? 'Todos' : status;
  const kpiVista = pasta ? 'todos' : filtro;
  // Na coluna "Acompanhamento", uma lead convertida mostra a data da convers+Ãºo
  // em vez do pr+Â¦ximo contacto (marcado pelo servidor na mudan+Âºa de etapa).
  const semFiltros = q.trim() === '' && statusVista === 'Todos' && source === 'Todas' && owner === 'Todos' && acomp === 'Todos' && canal === 'Todos' && kpiVista === 'todos';
  // A pesquisa tamb+Â®m atravessa o telefone e o WhatsApp: quando o gestor tem o
  // n+Â¦mero, procura por ele para ligar Ã”Ã‡Ã¶ n+Ãºo sabe o nome de quem o forneceu.
  const filtered = naVista.filter(l => kpiMatch(l, kpiVista) && (l.name + ' ' + l.company + ' ' + l.email + ' ' + (l.phone || '') + ' ' + (l.whatsapp || '')).toLowerCase().includes(q.toLowerCase()) && (statusVista === 'Todos' || trackOf(l) === statusVista) && (source === 'Todas' || l.source === source) && (owner === 'Todos' || l.owner === owner) && (acomp === 'Todos' || (acomp === 'Sem acompanhamento' ? semAcomp(l) : !semAcomp(l))) && (canal === 'Todos' || canalOf(l) === canal));
  const saveView = () => { try { localStorage.setItem('leads-view', JSON.stringify({ q, status, source })); setViewMsg('Vista guardada'); setTimeout(() => setViewMsg(''), 2000); } catch {} };
  const toApi = (x: Lead) => ({ name: x.name, email: x.email || undefined, phone: x.phone || undefined, whatsapp: x.whatsapp || undefined, produtoInteresse: x.produtoInteresse || undefined, proximoContato: x.proximoContato || undefined, motivoPerda: x.motivoPerda || undefined, company: x.company || undefined, source: x.source || undefined, status: (TRACK_LABEL_TO_API[x.status] || LEAD_PT_TO_API[x.status] || 'novo_lead') as any, ownerId: x.owner || undefined, estimatedValue: x.value || 0 });
  // O modal fecha sempre: se o servidor recusar (regra da "Nova", lead apagada,
  // sem rede) a falha aparece num aviso e o ecr+Ãº n+Ãºo fica preso aberto.
  const handleSave = (x: Lead) => {
    if (editing) updateMut.mutate({ id: editing.id, data: toApi(x) }, {
      onSuccess: () => { setOpen(false); setEditing(null); reloadAll(); },
      onError: (e: any) => { setOpen(false); setEditing(null); toast({ title: 'N+Ãºo foi poss+Â¡vel guardar a lead', description: e?.response?.data?.error || 'Tenta de novo.' }); },
    });
    else createMut.mutate({ data: toApi(x) }, {
      onSuccess: () => { setOpen(false); reloadAll(); },
      onError: (e: any) => { setOpen(false); toast({ title: 'N+Ãºo foi poss+Â¡vel criar a lead', description: e?.response?.data?.error || 'Tenta de novo.' }); },
    });
  };
  const pct = (n: number, t: number) => (t > 0 ? `${Math.round((n / t) * 100)}%` : 'Ã”Ã‡Ã¶');
  const limparFiltros = () => { setQ(''); setStatus('Todos'); setSource('Todas'); setOwner('Todos'); setCanal('Todos'); setAcomp('Todos'); setFiltro('todos'); };
  const abrirNovo = () => { setEditing(null); setOpen(true); };
  // "Nova" +Â® a entrada do funil, n+Ãºo um destino: s+Â¦ se entra, nunca se volta.
  // O servidor aplica a mesma regra (PATCH status=novo_lead Ã”Ã¥Ã† 400), portanto a
  // verifica+Âº+Ãºo aqui +Â® para o ecr+Ãº n+Ãºo oferecer uma op+Âº+Ãºo que seria recusada.
  const podeVoltarANova = (l: Lead) => etapaDe(l) === 'novo_lead';
  const escrever = (l: Lead, status: string) => qc.setQueryData<any>(['/api/v1/leads'], (old: any) => (old?.data ? { ...old, data: old.data.map((x: any) => (x.id === l.id ? { ...x, status } : x)) } : old));
  // Mudou de etapa sem querer? H+Ã­ volta atr+Ã­s numa ac+Âº+Ãºo. N+Ãºo se oferece desfazer
  // quando a lead saiu de "Nova": desfazer seria recome+Âºar, que a regra pro+Â¡be.
  const desfazerEtapa = (l: Lead, destino: string, para: string) => {
    escrever(l, destino);
    updateMut.mutate({ id: l.id, data: { status: destino as any } }, {
      onSuccess: () => refreshResumo(),
      onError: () => {
        escrever(l, para);
        toast({ title: 'N+Ãºo foi poss+Â¡vel desfazer', description: `${l.name} continua em Ã”Ã‡Â£${etapaNome(para)}Ã”Ã‡Ã˜.`, variant: 'destructive' });
      },
    });
  };
  const mudarEtapa = (l: Lead, rotulo: string) => {
    const api = TRACK_LABEL_TO_API[rotulo];
    const antes = etapaDe(l);
    if (!api || api === antes) return; // r+Â¦tulo desconhecido nunca vira "Nova" em sil+Â¬ncio
    if (api === 'novo_lead' && !podeVoltarANova(l)) {
      toast({ title: 'N+Ãºo volta a Ã”Ã‡Â£NovaÃ”Ã‡Ã˜', description: `${l.name} j+Ã­ saiu de Ã”Ã‡Â£NovaÃ”Ã‡Ã˜. Registe o contacto em vez de recome+Âºar.`, variant: 'destructive' });
      return;
    }
    escrever(l, api); // otimista: a linha muda de pasta de imediato
    updateMut.mutate({ id: l.id, data: { status: api as any } }, {
      onSuccess: () => {
        refreshResumo();
        if (antes !== 'novo_lead') {
          toast({
            title: 'Etapa alterada',
            description: `${l.name} est+Ã­ em Ã”Ã‡Â£${etapaNome(api)}Ã”Ã‡Ã˜.`,
            // 8 s: tempo suficiente para ler e carregar em Desfazer. O aviso normal fecha aos 5 s.
            duration: 8000,
            action: <ToastAction altText="Desfazer altera+Âº+Ãºo de etapa" onClick={() => desfazerEtapa(l, antes, api)}>Desfazer</ToastAction>,
          });
        }
      },
      onError: () => {
        escrever(l, antes); // servidor n+Ãºo gravou Ã”Ã¥Ã† rep+Ãe a etapa real
        toast({ title: 'Etapa n+Ãºo foi alterada', description: `${l.name} continua em Ã”Ã‡Â£${etapaNome(antes)}Ã”Ã‡Ã˜.`, variant: 'destructive' });
      },
    });
  };
  // Alterar respons+Ã­vel e datas +Â® escrita directa na base (o gestor est+Ã­ na tabela,
  // n+Ãºo num formul+Ã­rio). Mesma regra da etapa: actualiza+Âº+Ãºo optimista, confirma+Âº+Ãºo
  // no servidor e reposi+Âº+Ãºo do valor anterior se o servidor recusar Ã”Ã‡Ã¶ a linha nunca mente.
  const escreverCache = (l: Lead, patch: Record<string, any>) => qc.setQueryData<any>(['/api/v1/leads'], (old: any) => (old?.data ? { ...old, data: old.data.map((x: any) => (x.id === l.id ? { ...x, ...patch } : x)) } : old));
  // Uma altera+Âº+Ãºo na tabela +Â® uma escrita, n+Ãºo uma navega+Âº+Ãºo: n+Ãºo recarrega a lista
  // inteira (a cache j+Ã­ est+Ã­ certa por pulso optimista). Actualiza s+Â¦ os n+Â¦meros que
  // mudam Ã”Ã‡Ã¶ KPIs e follow-ups Ã”Ã‡Ã¶ e s+Â¦ se alguma coisa mudou mesmo.
  const refreshResumo = () => {
    if (resumoTimer.current) clearTimeout(resumoTimer.current);
    resumoTimer.current = window.setTimeout(() => { void refreshTrack(); }, 400);
  };
  const guardarCampo = (l: Lead, data: Record<string, any>, anterior: Record<string, any>, rotulo: string) => {
    escreverCache(l, data);
    updateMut.mutate({ id: l.id, data: data as any }, {
      onSuccess: () => {
        refreshResumo();
        toast({
          title: `${rotulo} guardado`,
          description: `${l.name} foi actualizada.`,
          duration: 8000,
          action: <ToastAction altText="Desfazer altera+Âº+Ãºo" onClick={() => {
            escreverCache(l, anterior);
            updateMut.mutate({ id: l.id, data: anterior as any }, {
              onSuccess: () => refreshResumo(),
              onError: () => { escreverCache(l, data); toast({ title: 'N+Ãºo foi poss+Â¡vel desfazer', description: `${l.name} mant+Â®m o valor gravado.`, variant: 'destructive' }); },
            });
          }}>Desfazer</ToastAction>,
        });
      },
      onError: () => {
        escreverCache(l, anterior);
        toast({ title: `${rotulo} n+Ãºo foi alterado`, description: `${l.name} mant+Â®m o valor anterior.`, variant: 'destructive' });
      },
    });
  };
  // "Hoje" no fuso local: o input de data usa a data do browser, n+Ãºo a UTC.
  const hoje = useMemo(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, []);
  const dataInput = (v?: string | null) => (v ? String(v).slice(0, 10) : '');
  const mudarResponsavel = (l: Lead, ownerId: string) => {
    if ((l.owner || '') === (ownerId || '')) return;
    guardarCampo(l, { ownerId: ownerId || null }, { ownerId: l.owner || null }, 'Respons+Ã­vel');
  };
  const mudarData = (l: Lead, campo: 'ultimoContactoAt' | 'proximoContato', valor: string) => {
    const anterior = (l as any)[campo] ?? null;
    if ((anterior ? String(anterior).slice(0, 10) : '') === valor) return;
    guardarCampo(l, { [campo]: valor || null }, { [campo]: anterior }, campo === 'ultimoContactoAt' ? '+Ãœltimo contacto' : 'Pr+Â¦ximo contacto');
  };
  // Estados de dados. S+Â¦ se mostra o ecr+Ãº vazio quando ainda n+Ãºo h+Ã­ nada em
  // mem+Â¦ria: a refetch de 5 em 5 minutos n+Ãºo pode fazer a p+Ã­gina piscar.
  const semDados = leads.length === 0;
  const aCarregar = !!loading && semDados;
  const falhou = !!erro && semDados;
  const naBase = contagens.reduce((acc, c) => acc + c.n, 0);
  const totalReal = Number(resumo?.total ?? 0);
  const truncado = !semDados && totalReal > leads.length; // servidor entrega no m+Ã­ximo 500
  const tipoVazio = semDados ? 'base' : !semFiltros ? 'filtros' : kpiVista !== 'todos' ? 'kpi' : pasta ? 'pasta' : 'base';

  if (aCarregar) return <div data-testid="leads-estado-carregando"><PageHeader eyebrow="Comercial -Ã€ Capta+Âº+Ãºo" title="Leads Totais" subtitle="A carregar a base de leadsÃ”Ã‡Âª" /><div className="card" style={{ padding: '1.1rem' }}><div className="skeleton" style={{ width: '40%', height: '.8rem' }} /><div className="skeleton" style={{ width: '90%', height: '1.3rem', marginTop: '.5rem' }} /><div className="skeleton" style={{ width: '70%', height: '.8rem', marginTop: '.5rem' }} /></div></div>;

  if (falhou) return <div data-testid="leads-estado-erro"><PageHeader eyebrow="Comercial -Ã€ Capta+Âº+Ãºo" title="Leads Totais" /><Section title="N+Ãºo foi poss+Â¡vel carregar a base" note="Os leads n+Ãºo foram apagados Ã”Ã‡Ã¶ a base s+Â¦ precisa de ser lida de novo."><EmptyState title="A base de leads n+Ãºo carregou" text="Verifique a liga+Âº+Ãºo e tente de novo. Os leads continuam guardados no servidor." action={<button className="btn-primary" onClick={() => onRetry?.()} data-testid="button-tentar-novamente"><RefreshCw size={15} /> Tentar novamente</button>} /></Section></div>;

  // T+Â¡tulo da base: sem grupo activo +Â® "Leads Totais"; com um grupo activo mostra
  // o grupo (+Â® o que se est+Ã­ a ver) Ã”Ã‡Ã¶ mas continua a ser a base, n+Ãºo uma pasta.
  const grupoActivo = !pasta && kpiVista !== 'todos' ? (KPI_ROTULO[kpiVista] ?? null) : null;

  return <>
    <PageHeader
      eyebrow={pasta ? `Comercial -Ã€ Capta+Âº+Ãºo -Ã€ Pasta de etapa` : grupoActivo ? `Comercial -Ã€ Capta+Âº+Ãºo -Ã€ ${grupoActivo}` : 'Comercial -Ã€ Capta+Âº+Ãºo'}
      title={pasta ? etapaNome(pasta) : grupoActivo || 'Leads Totais'}
      subtitle={pasta
        ? `${naVista.length} de ${leads.length} leads da base Ã”Ã‡Ã¶ mudar de etapa realoca a lead, nunca a remove`
        : grupoActivo
          ? `${filtered.length} de ${leads.length} leads em Ã”Ã‡Â£${grupoActivo}Ã”Ã‡Ã˜ Ã”Ã‡Ã¶ use os cart+Ães acima para mudar de grupo ou abrir Leads Totais`
          : `Base central -Ã€ ${leads.length} leads${truncado ? ` de ${totalReal} no total` : ''}`}
      action={<button className="btn-primary" onClick={abrirNovo} data-testid="button-add-lead"><Plus size={15} /> Novo lead</button>}
    />
    <LeadsPastas total={truncado ? totalReal : leads.length} activo={!pasta && !grupoActivo} />
    {truncado ? <div className="lead-aviso" role="status" data-testid="aviso-base-truncada"><AlertTriangle size={14} style={{ flex: '0 0 auto', marginTop: '.1rem' }} /><span>A base tem {totalReal} leads, mas o servidor entrega no m+Ã­ximo {leads.length} por lista. A tabela e as contagens das pastas acima cobrem os {leads.length} carregados Ã”Ã‡Ã¶ os outros {totalReal - leads.length} n+Ãºo est+Ãºo aqui para consulta nem contagem.</span></div> : null}
    <div className="card" style={{ padding: '.5rem .6rem', marginBottom: '.6rem', display: 'flex', gap: '.45rem', alignItems: 'center', flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', flex: '1 1 230px' }}>
        <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'hsl(var(--muted-foreground))' }} />
        <input data-testid="input-search-leads" className="input" style={{ paddingLeft: 31 }} placeholder="Pesquisar por nome, empresa, email ou telefone" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      {pasta
        ? <span className="lead-etapa-fixa" data-testid="etapa-fixa">Etapa: {etapaNome(pasta)}</span>
        : <select data-testid="select-lead-status" className="select" value={status} onChange={e => setStatus(e.target.value)}><option>Todos</option>{TRACK_FICHA_OPTS.map(v => <option key={v}>{v}</option>)}</select>}
      <select data-testid="select-lead-source" className="select" value={source} onChange={e => setSource(e.target.value)}><option>Todas</option>{sourceOpts.map(v => <option key={v} value={v}>{srcLabel(v)}</option>)}</select>
      <select data-testid="select-lead-owner" className="select" value={owner} onChange={e => setOwner(e.target.value)}><option>Todos</option>{owners.map(v => <option key={v} value={v}>{staffName(v)}</option>)}</select>
      <select data-testid="select-lead-canal" className="select" value={canal} onChange={e => setCanal(e.target.value)}><option>Todos</option><option>CRM</option><option>Integra+Âº+Ãºo</option></select>
      <select className="select" value={acomp} onChange={e => setAcomp(e.target.value)}><option>Todos</option><option>Sem acompanhamento</option><option>Em acompanhamento</option></select>
    </div>
    {semFiltros ? null : <div className="lead-filtros-activos" data-testid="filtros-activos">
      <span>Filtros activos</span>
      {statusVista !== 'Todos' ? <button type="button" onClick={() => setStatus('Todos')}>Etapa: {statusVista}</button> : null}
      {kpiVista !== 'todos' ? <button type="button" onClick={() => setFiltro('todos')}>Grupo: {KPI_ROTULO[kpiVista] ?? kpiVista}</button> : null}
      {source !== 'Todas' ? <button type="button" onClick={() => setSource('Todas')}>Origem: {srcLabel(source)}</button> : null}
      {owner !== 'Todos' ? <button type="button" onClick={() => setOwner('Todos')}>Respons+Ã­vel: {staffName(owner)}</button> : null}
      {canal !== 'Todos' ? <button type="button" onClick={() => setCanal('Todos')}>Canal: {canal}</button> : null}
      {acomp !== 'Todos' ? <button type="button" onClick={() => setAcomp('Todos')}>Acompanhamento: {acomp}</button> : null}
      {q.trim() ? <button type="button" onClick={() => setQ('')}>Pesquisa: Ã”Ã‡Â£{q}Ã”Ã‡Ã˜</button> : null}
      <button type="button" className="is-limpar" onClick={limparFiltros} data-testid="button-limpar-filtros-chip">Limpar tudo</button>
    </div>}
    {!pasta && resumo ? <div className="metric-compact" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '.5rem', marginBottom: '.6rem' }}>
      <Metric testId="kpi-novas" label="Novas" value={String(resumo.novas)} note={pct(resumo.novas, resumo.total)} active={filtro === 'novas'} onClick={() => toggleFiltro('novas')} />
      <Metric testId="kpi-emAcompanhamento" label="Em acompanhamento" value={String(resumo.emAcompanhamento)} note={pct(resumo.emAcompanhamento, resumo.total)} active={filtro === 'emAcomp'} onClick={() => toggleFiltro('emAcomp')} />
      <Metric testId="kpi-convertidas" label="Convertidas" value={String(resumo.convertidas)} note={pct(resumo.convertidas, resumo.total)} active={filtro === 'convertidas'} onClick={() => toggleFiltro('convertidas')} />
      <Metric testId="kpi-perdidas" label="Perdidas" value={String(resumo.perdidas)} note={pct(resumo.perdidas, resumo.total)} active={filtro === 'perdidas'} onClick={() => toggleFiltro('perdidas')} />
    </div> : null}
    <Section title="Follow-ups de hoje" note={`${follows.length} para contactar`}>
      {follows.length === 0 ? <div className="section-note">Nada agendado para hoje.</div> : <div style={{ display: 'grid', gap: '.5rem' }}>{follows.map((f: any) => <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: '.6rem', padding: '.55rem .7rem', background: 'hsl(var(--secondary) / .55)', borderRadius: '.5rem' }}><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 700, fontSize: '.78rem' }}>{f.name}</div><div className="section-note">{f.ownerNome || staffName(f.ownerId || '')}{f.ultimoResultado ? ` -Ã€ +Â¦ltimo: ${f.ultimoResultado}` : ''}</div></div>{waLink(f.whatsapp || f.phone) ? <a className="btn-quiet" href={waLink(f.whatsapp || f.phone)} target="_blank" rel="noreferrer" title="Abrir WhatsApp"><MessageCircle size={14} /></a> : null}<button className="btn-secondary" onClick={() => setFicha({ ...(f as Lead), status: LEAD_API_TO_PT[(f as any).status] ?? (f as any).status, statusApi: (f as any).status, owner: (f as any).ownerId || '' } as Lead)}>Abrir ficha</button></div>)}</div>}
    </Section>
    <Section
      title={pasta ? `Etapa ${etapaNome(pasta)}` : 'Base de leads'}
      note={pasta ? `${filtered.length} nesta pasta -Ã€ ${viewMsg ? ` -Ã€ ${viewMsg}` : ''}` : `${filtered.length} de ${leads.length} -Ã€ ${naBase === leads.length ? 'todos com etapa v+Ã­lida' : `${naBase} com etapa v+Ã­lida`}${viewMsg ? ` -Ã€ ${viewMsg}` : ''}`}
      action={!pasta ? <button className="btn-quiet" onClick={saveView} data-testid="button-guardar-vista"><Filter size={13} /> Guardar vista</button> : undefined}
    >
      {filtered.length === 0 ? <LeadsVazio tipo={tipoVazio as 'base' | 'pasta' | 'filtros' | 'kpi'} pasta={pasta ? etapaNome(pasta) : null} onLimpar={limparFiltros} onNovo={abrirNovo} /> : <div className="table-wrap lead-cartoes leads-tabela-fit">
        <table className="data-table">
          <thead><tr>
            <th scope="col">Nome</th><th scope="col">Contacto</th><th scope="col">Origem</th><th scope="col">Etapa</th>
            <th scope="col">Respons+Ã­vel</th><th scope="col">Acompanhamento</th>
            <th scope="col">Observa+Âº+Ães</th>
          </tr></thead>
          <tbody>{filtered.map(l => <tr key={l.id} data-testid={`row-lead-${l.id}`} className={chegouAgora(l) ? 'lead-recem' : undefined}>
            <td className="sem-rotulo"><div style={{ display: 'flex', alignItems: 'center', gap: '.6rem' }}><div style={{ width: 30, height: 30, borderRadius: 7, display: 'grid', placeItems: 'center', background: 'hsl(var(--secondary))', fontSize: '.64rem', fontWeight: 700, flexShrink: 0 }}>{l.name.slice(0, 2).toUpperCase()}</div><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 700 }}>{l.name}{chegouAgora(l) ? <span className="lead-recem-selo">nova</span> : null}</div><div style={{ fontSize: '.67rem', color: 'hsl(var(--muted-foreground))' }}>{l.company}</div></div><div style={{ display: 'flex', gap: '.1rem', flexShrink: 0 }}><IconButton label="ficha lead" onClick={() => setFicha(l)}><Eye size={14} /></IconButton><IconButton label="editar lead" onClick={() => { setEditing(l); setOpen(true); }}><Edit3 size={14} /></IconButton></div></div></td>
            <td data-label="Contacto">
              <div className="lead-contacto">
                {l.whatsapp || l.phone ? <>
                  {/* O n+Â¦mero abre o WhatsApp: +Â® onde a conversa comercial acontece.
                      Sem WhatsApp dispon+Â¡vel, o n+Â¦mero liga directamente (tel:). */}
                  {waLink(l.whatsapp || l.phone) ? <a className="lead-contacto-num" href={waLink(l.whatsapp || l.phone)} target="_blank" rel="noreferrer" title={`Abrir WhatsApp de ${l.name}`} data-testid={`link-ligar-${l.id}`}>{l.phone || l.whatsapp}</a>
                    : telHref(l.phone || l.whatsapp) ? <a className="lead-contacto-num" href={telHref(l.phone || l.whatsapp)} title={`Ligar para ${l.name}`} data-testid={`link-ligar-${l.id}`}>{l.phone || l.whatsapp}</a>
                      : <span className="lead-contacto-num">{l.whatsapp || l.phone}</span>}
                  {l.whatsapp && l.phone && l.whatsapp !== l.phone ? <a className="lead-contacto-alt" href={telHref(l.whatsapp)} title={`Ligar para o WhatsApp de ${l.name}`}>{l.whatsapp}</a> : null}
                  {waLink(l.whatsapp || l.phone) ? <a className="btn-quiet" href={telHref(l.phone || l.whatsapp) || '#'} title="Ligar" aria-label={`Ligar para ${l.name}`}><PhoneCall size={14} /></a> : null}
                </> : <span className="section-note">Sem contacto</span>}
              </div>
            </td>
            <td data-label="Origem">{srcLabel(l.source)}</td>
            <td data-label="Etapa">
              <select className="select stage-select" data-testid={`select-lead-row-status-${l.id}`} value={trackOf(l)} onChange={e => mudarEtapa(l, e.target.value)} aria-label={`Etapa de ${l.name}`} title={podeVoltarANova(l) ? 'Muda a etapa e grava logo' : 'Muda a etapa e grava logo. Uma lead que j+Ã­ saiu de -Â½Nova-+ n+Ãºo volta atr+Ã­s.'}>
                {TRACK_FICHA_OPTS.map(v => <option key={v} disabled={v === 'Nova' && !podeVoltarANova(l)}>{v}</option>)}
              </select>
            </td>
            <td data-label="Respons+Ã­vel">
              <select className="select lead-owner-select" data-testid={`select-lead-owner-${l.id}`} value={l.owner || ''} onChange={e => mudarResponsavel(l, e.target.value)} aria-label={`Respons+Ã­vel por ${l.name}`} disabled={!canAddStaff} title={canAddStaff ? undefined : 'S+Â¦ administrador/gestor altera o respons+Ã­vel'}>
                <option value="">Sem respons+Ã­vel</option>
                {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </td>
            <td data-label="Acompanhamento">
              <div className="lead-datas-stack">
                <label><span>+Ãœltimo</span><input type="date" className="input input-data" data-testid={`input-lead-ultimo-${l.id}`} aria-label={`+Ãœltimo contacto de ${l.name}`} max={hoje}
                  value={dataInput(l.ultimoContactoAt)} onChange={e => mudarData(l, 'ultimoContactoAt', e.target.value)} /></label>
                {/* Convertida: mostra quando foi convertida em vez do pr+Â¦ximo contacto. */}
                {convertida(l)
                  ? <label><span>Convertida em</span><span className="input-data" data-testid={`lead-convertida-em-${l.id}`} style={{ whiteSpace: 'nowrap' }}>{l.convertedAt ? fmtDataHora(l.convertedAt) : 'Ã”Ã‡Ã¶'}</span></label>
                  : <label><span>Pr+Â¦ximo</span><input type="date" className="input input-data" data-testid={`input-lead-proximo-${l.id}`} aria-label={`Pr+Â¦ximo contacto de ${l.name}`} min={hoje}
                    value={dataInput(l.proximoContato)} onChange={e => mudarData(l, 'proximoContato', e.target.value)} /></label>}
              </div>
            </td>
            <td data-label="Observa+Âº+Ães"><LeadNotesCell lead={l} updateMut={updateMut} onSaved={refreshResumo} /></td>
          </tr>)}</tbody>
        </table>
      </div>}
    </Section>
    {ficha && <LeadFicha lead={ficha} staff={staff} onClose={() => setFicha(null)} onChanged={reloadAll} onStaffCreated={() => { usersQ.refetch(); }} allowCreate={canAddStaff} readOnlyOwner={!canAddStaff} />}
    {open && <LeadModal initial={editing} onClose={() => setOpen(false)} onSave={handleSave} userName={userName} staff={staff} onStaffCreated={() => { usersQ.refetch(); }} currentUserId={meId} allowCreate={canAddStaff} readOnlyOwner={!canAddStaff} />}
  </>;
}


function Fit90LeadsPage({ leads, onChanged }: { leads: Lead[]; onChanged?: () => void }) {
  const [q, setQ] = useState('');
  const [pend, setPend] = useState<{ configured: boolean; rows: any[] }>({ configured: false, rows: [] });
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');
  const updateMut = useUpdateLead();
  const loadPend = async () => {
    try { const j = await leadFetch('/api/v1/leads/fit90-pendentes'); setPend(j.data || { configured: false, rows: [] }); } catch {}
  };
  useEffect(() => { loadPend(); }, []);
  const doSync = async () => {
    setSyncing(true); setSyncMsg('');
    try {
      const j = await leadFetch('/api/v1/leads/fit90-sync', { method: 'POST' });
      const n = j?.data?.pushed ?? 0;
      setSyncMsg(j?.data?.skipped ? 'Sincroniza+Âº+Ãºo desligada (falta chave Supabase no servidor).' : `${n} lead(s) empurrada(s) para o CRM.`);
      await loadPend(); onChanged?.();
    } catch { setSyncMsg('Erro ao sincronizar.'); }
    setSyncing(false);
  };
  const move = (lead: Lead) => updateMut.mutate({ id: lead.id, data: { status: 'contacto' as any } }, { onSuccess: () => onChanged?.() });
  const fitTrack = (l: Lead) => TRACK_PT[(l as any).statusApi || ''] || l.status;
  const wa = (phone: string) => { const d = phone.replace(/[^\d]/g, ''); return d.length >= 9 ? `https://wa.me/${d}` : ''; };
  const crm = leads.filter(l => (l.source || '') === 'fit90_landing' || (l.source || '').toLowerCase().includes('fit90'));
  const filtered = crm.filter(l => (l.name + l.phone + l.email + l.code).toLowerCase().includes(q.toLowerCase()));
  return <><PageHeader eyebrow="Comercial -Ã€ Capta+Âº+Ãºo" title="Leads Fit90" subtitle="Landing Fit90: presas + no CRM" />
  {syncMsg && <div className="card" style={{ padding: '.6rem .8rem', marginBottom: '.6rem', fontSize: '.78rem' }}>{syncMsg}</div>}
  <Section title="Presas na landing" note={pend.configured ? `${pend.rows.length} por empurrar` : 'Liga+Âº+Ãºo Supabase por configurar (o webhook trata das novas)'}>
    {!pend.configured && pend.rows.length === 0 ? <div className="section-note">Sem acesso direto +Ã¡ Supabase Ã”Ã‡Ã¶ as novas entram pelo webhook; usa "Sincronizar agora" como rede.</div> : null}
    {pend.rows.length === 0 ? <div className="section-note">Nada preso. Todas as leads da landing j+Ã­ est+Ãºo no CRM.</div> : <div className="table-wrap"><table className="data-table"><thead><tr><th>Nome</th><th>WhatsApp</th><th>Email</th><th>Data</th></tr></thead><tbody>{pend.rows.map((p: any) => <tr key={p.id}><td style={{ fontWeight: 600 }}>{p.name || 'Ã”Ã‡Ã¶'}</td><td>{p.phone ? <a href={wa(p.phone)} target="_blank" rel="noreferrer" className="btn-quiet"><MessageCircle size={13} style={{ verticalAlign: 'middle' }} /> {p.phone}</a> : 'Ã”Ã‡Ã¶'}</td><td style={{ fontSize: '.75rem' }}>{p.email || 'Ã”Ã‡Ã¶'}</td><td style={{ fontSize: '.72rem', color: 'hsl(var(--muted-foreground))' }}>{p.created_at ? new Date(p.created_at).toLocaleString('pt-AO') : 'Ã”Ã‡Ã¶'}</td></tr>)}</tbody></table></div>}
  </Section>
  <div className="card" style={{ padding: '.7rem', marginBottom: '.8rem', display: 'flex', gap: '.55rem', alignItems: 'center', flexWrap: 'wrap' }}><div style={{ position: 'relative', flex: '1 1 230px' }}><Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'hsl(var(--muted-foreground))' }} /><input className="input" style={{ paddingLeft: 31 }} placeholder="Pesquisar por nome, WhatsApp, email ou c+Â¦digo" value={q} onChange={e => setQ(e.target.value)} data-testid="input-search-fit90" /></div></div>
  <Section title="No CRM (Fit90)" note={`${filtered.length} registos`}>{filtered.length === 0 ? <EmptyState title={q ? 'Sem resultados' : 'Nenhum cadastro Fit90'} text={q ? 'Tenta outra pesquisa.' : 'Os leads submetidos na landing Fit90 aparecer+Ãºo aqui automaticamente.'} /> : <div className="table-wrap"><table className="data-table"><thead><tr><th>C+Â¦digo</th><th>Nome</th><th>WhatsApp</th><th>Email</th><th>Valor estimado</th><th>Etapa</th><th /></tr></thead><tbody>{filtered.map(l => <tr key={l.id} data-testid={`row-fit90-${l.id}`}><td className="mono" style={{ fontSize: '.68rem', color: 'hsl(var(--muted-foreground))' }}>{l.code || 'Ã”Ã‡Ã¶'}</td><td style={{ fontWeight: 600 }}>{l.name || 'Ã”Ã‡Ã¶'}</td><td>{l.phone ? <a href={wa(l.phone)} target="_blank" rel="noreferrer" className="btn-quiet" data-testid={`link-whatsapp-${l.id}`}><MessageCircle size={13} style={{ verticalAlign: 'middle' }} /> {l.phone}</a> : 'Ã”Ã‡Ã¶'}</td><td style={{ fontSize: '.75rem' }}>{l.email || 'Ã”Ã‡Ã¶'}</td><td className="mono" style={{ fontSize: '.75rem' }}>{l.value ? money(l.value) : 'Ã”Ã‡Ã¶'}</td><td><Status tone={fitTrack(l) === 'Convertida' ? 'good' : fitTrack(l) === 'Perdida' ? 'danger' : 'neutral'}>{fitTrack(l)}</Status></td><td>{fitTrack(l) === 'Nova' ? <button className="btn-quiet" data-testid={`button-contactar-${l.id}`} onClick={() => move(l)}><PhoneCall size={13} style={{ verticalAlign: 'middle' }} /> Marcar contacto</button> : <span style={{ fontSize: '.68rem', color: 'hsl(var(--muted-foreground))' }}>Em acompanhamento</span>}</td></tr>)}</tbody></table></div>}</Section></>;
}

function LeadModal({ initial, onClose, onSave, userName, staff, onStaffCreated, currentUserId, allowCreate = true, readOnlyOwner = false }: { initial: Lead | null; onClose: () => void; onSave: (x: Lead) => void; userName?: string; staff?: Array<{ id: string; name: string }>; onStaffCreated?: () => void | Promise<void>; currentUserId?: string; allowCreate?: boolean; readOnlyOwner?: boolean }) {
  const [name, setName] = useState(initial?.name ?? ''); const [company, setCompany] = useState(initial?.company ?? ''); const [email, setEmail] = useState(initial?.email ?? ''); const [source, setSource] = useState(initial?.source ?? 'Website');
  const [phone, setPhone] = useState(initial?.phone ?? ''); const [zap, setZap] = useState(initial?.whatsapp ?? ''); const [produto, setProduto] = useState(initial?.produtoInteresse ?? '');
  const [estado, setEstado] = useState(TRACK_PT[(initial as any)?.statusApi ?? ''] || initial?.status || TRACK_FICHA_OPTS[0]);
  const [resp, setResp] = useState(initial?.owner ?? currentUserId ?? ''); const [prox, setProx] = useState(initial?.proximoContato ?? ''); const [motivo, setMotivo] = useState(initial?.motivoPerda ?? '');
  // "Nova" s\u00f3 fica dispon\u00edvel se a lead ainda l\u00e1 estiver (sentido \u00fanico).
  const estadoIsNova = !initial || (TRACK_LABEL_TO_API[estado] || LEAD_PT_TO_API[estado]) === 'novo_lead';
  return <Modal title={initial ? 'Editar lead' : 'Adicionar lead'} subtitle="Registo comercial interno -Ã€ origem CRM" onClose={onClose}><div className="form-grid"><FormField label="Nome completo" value={name} onChange={setName} placeholder="Ex.: Joana Manuel" /><FormField label="Empresa" value={company} onChange={setCompany} placeholder="Nome da organiza+Âº+Ãºo" /><FormField label="Email profissional" value={email} onChange={setEmail} type="email" /><FormField label="Telefone" value={phone} onChange={setPhone} placeholder="Ex.: 943412688" /><FormField label="WhatsApp" value={zap} onChange={setZap} placeholder="Ex.: 943412688" /><FormField label="Produto / servi+Âºo de interesse" value={produto} onChange={setProduto} placeholder="Ex.: Plano Mensal" /><label><span className="form-label">Origem / campanha</span><input className="input" style={{ width: '100%' }} list="lead-source-datalist" value={source} onChange={e => setSource(e.target.value)} placeholder="Ex.: Website, WhatsApp ou nova campanha" /><datalist id="lead-source-datalist">{LEAD_SOURCE_SUGG.map(x => <option key={x} value={x} />)}</datalist></label><label><span className="form-label">Estado</span><select className="select" style={{ width: '100%' }} value={estado} onChange={e => setEstado(e.target.value)}>{TRACK_FICHA_OPTS.map(x => <option key={x} disabled={x === 'Nova' && !estadoIsNova}>{x}</option>)}</select></label><StaffSelect value={resp} onChange={setResp} staff={staff ?? []} onStaffCreated={onStaffCreated} allowCreate={allowCreate} readOnly={readOnlyOwner} /><label><span className="form-label">Pr+Â¦ximo contacto</span><input className="input" type="date" style={{ width: '100%' }} value={prox} onChange={(e) => setProx(e.target.value)} /></label>{estado === 'Perdida' ? <label><span className="form-label">Motivo (perdida)</span><input className="input" style={{ width: '100%' }} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: sem interesse neste momento" /></label> : null}<div style={{ display: 'flex', justifyContent: 'flex-end', gap: '.5rem', marginTop: '.35rem' }}><button className="btn-secondary" onClick={onClose}>Cancelar</button><button className="btn-primary" disabled={!name || !company} onClick={() => onSave({ id: initial?.id ?? 'LD-' + Date.now().toString(36).slice(-6).toUpperCase(), name, company, email, source, status: estado, owner: resp || initial?.owner || '', value: initial?.value ?? 0, last: 'Agora', phone, whatsapp: zap, produtoInteresse: produto, proximoContato: prox || null, motivoPerda: motivo || null, notes: initial?.notes ?? '', code: initial?.code ?? '', createdAt: initial?.createdAt ?? '' })}><Check size={14} /> Guardar lead</button></div></div></Modal>;
}

function PipelinePage({ leads, userName, onChanged }: { leads: Lead[]; userName?: string; onChanged?: () => void }) {
  // Funil (M+Â¦dulo 6): as 4 colunas s+Ãºo as 4 etapas do ficheiro. Uma lead que
  // chegou agora +Â® o pr+Â¦prio card que se destaca, sem popup nem aviso +Ã¡ parte.
  const stages = ['Nova', 'Em acompanhamento', 'Convertida', 'Perdida']; const [selected, setSelected] = useState<Lead | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [sort, setSort] = useState('Recentes');
  const updateMut = useUpdateLead(); const createMut = useCreateLead();
  const qc = useQueryClient();
  const { user: mePipe } = useAuth();
  const meIdPipe = (mePipe as any)?.id as string | undefined;
  const meRolePipe = String((mePipe as any)?.role || '').toLowerCase();
  const canAddStaffPipe = meRolePipe === 'administrador' || meRolePipe === 'gestor';
  const usersQ = useListUsersAll();
  const staff: Array<{ id: string; name: string }> = ((usersQ.data as any)?.data ?? []).map((u: any) => ({ id: u.id, name: u.name }));
  const { toast } = useToast();
  // Mesma detec+Âº+Ãºo da tabela: s+Â¦ o que entra depois da primeira vez na p+Ã­gina.
  const vistasPipelineRef = useRef<Set<string> | null>(null);
  const [aRecem, setARecem] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    if (!leads.length) return;
    const vistas = vistasPipelineRef.current;
    if (!vistas) { vistasPipelineRef.current = new Set(leads.map((l) => l.id)); return; }
    const entradas = leads.filter((l) => !vistas.has(l.id));
    if (!entradas.length) return;
    entradas.forEach((l) => vistas.add(l.id));
    setARecem((atual) => new Set([...atual, ...entradas.map((l) => l.id)]));
    const t = setTimeout(() => setARecem((atual) => {
      const seguinte = new Set(atual);
      entradas.forEach((l) => seguinte.delete(l.id));
      return seguinte;
    }), 4000);
    return () => clearTimeout(t);
  }, [leads]);
  const chegouAgora = (l: Lead) => aRecem.has(l.id);
  // "Nova" +Â® a entrada: um card que j+Ã­ saiu da coluna Nova n+Ãºo pode voltar l+Ã­.
  const novaDisponivel = (l: Lead) => etapaDe(l) === 'novo_lead';
  const move = (lead: Lead, stage: string) => {
    const status = (TRACK_LABEL_TO_API[stage] || LEAD_PT_TO_API[stage] || 'novo_lead') as string;
    if (status === 'novo_lead' && !novaDisponivel(lead)) {
      toast({ title: 'N+Ãºo volta a Ã”Ã‡Â£NovaÃ”Ã‡Ã˜', description: `${lead.name} j+Ã­ saiu de Ã”Ã‡Â£NovaÃ”Ã‡Ã˜. Registe o contacto em vez de recome+Âºar.`, variant: 'destructive' });
      return;
    }
    // Optimista: atualiza j+Ã­ o cache partilhado (todas as janelas refletem de imediato) e confirma no servidor.
    qc.setQueryData<any>(['/api/v1/leads'], (old: any) => (old?.data ? { ...old, data: old.data.map((x: any) => (x.id === lead.id ? { ...x, status } : x)) } : old));
    updateMut.mutate({ id: lead.id, data: { status } as any }, { onSettled: () => onChanged?.() });
  };
  const sorted = (cards: Lead[]) => sort === 'Maior valor' ? [...cards].sort((a, b) => b.value - a.value) : sort === 'Nome A-Z' ? [...cards].sort((a, b) => a.name.localeCompare(b.name)) : cards;
  const handleSave = (x: Lead) => {
    const data = { name: x.name, email: x.email || undefined, phone: x.phone || undefined, whatsapp: x.whatsapp || undefined, produtoInteresse: x.produtoInteresse || undefined, proximoContato: x.proximoContato || undefined, motivoPerda: x.motivoPerda || undefined, company: x.company || undefined, source: x.source || undefined, status: (TRACK_LABEL_TO_API[x.status] || LEAD_PT_TO_API[x.status] || 'novo_lead') as any, ownerId: x.owner || undefined, estimatedValue: x.value || 0 };
    if (!isNew && selected) updateMut.mutate({ id: selected.id, data }, { onSuccess: () => { setSelected(null); onChanged?.(); } });
    else createMut.mutate({ data }, { onSuccess: () => { setIsNew(false); onChanged?.(); } });
  };
  const cycleSort = () => setSort(sort === 'Recentes' ? 'Maior valor' : sort === 'Maior valor' ? 'Nome A-Z' : 'Recentes');
  return <><PageHeader eyebrow="Comercial -Ã€ Convers+Ãºo" title="Pipeline" subtitle="Acompanhe cada oportunidade at+Â®  +Ã¡ decis+Ãºo." action={<div className="page-actions" style={{ display: 'flex', gap: '.45rem' }}><button className="btn-secondary" onClick={cycleSort}><ListFilter size={14} /> Vista: {sort}</button><button className="btn-primary" onClick={() => { setSelected(null); setIsNew(true); }}><Plus size={14} /> Oportunidade</button></div>} /><div className="card" style={{ padding: '.8rem', marginBottom: '.8rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.8rem', flexWrap: 'wrap' }}><div><span className="eyebrow">Valor total em aberto</span><div className="mono" style={{ fontWeight: 600, fontSize: '1.1rem', marginTop: '.25rem' }}>{money(leads.reduce((s, l) => s + l.value, 0))}</div></div><div style={{ display: 'flex', gap: '1.2rem', color: 'hsl(var(--muted-foreground))', fontSize: '.7rem' }}><span><strong style={{ color: 'hsl(var(--foreground))' }}>{leads.length}</strong> oportunidades</span><span><strong style={{ color: 'hsl(var(--foreground))' }}>{Math.round((leads.filter(l => etapaDe(l) === 'convertido').length / Math.max(leads.length, 1)) * 100)}%</strong> convers+Ãºo</span></div></div><div style={{ display: 'grid', gridTemplateColumns: `repeat(${stages.length}, minmax(180px, 1fr))`, gap: '.65rem', overflowX: 'auto', paddingBottom: '.45rem' }}>{stages.map((stage) => { const cards = sorted(leads.filter(l => l.status === stage)); return <div key={stage} style={{ minHeight: 410, background: 'hsl(var(--secondary) / .55)', border: '1px solid hsl(var(--border))', borderRadius: '.65rem', padding: '.65rem' }}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.7rem' }}><div style={{ fontSize: '.7rem', fontWeight: 700 }}>{stage}</div><span style={{ width: 20, height: 20, display: 'grid', placeItems: 'center', borderRadius: 6, background: 'hsl(var(--card))', color: 'hsl(var(--muted-foreground))', fontSize: '.62rem' }}>{cards.length}</span></div><div style={{ display: 'grid', gap: '.5rem' }}>{cards.map(l => <div key={l.id} onClick={() => { setSelected(l); setIsNew(false); }} data-testid={`pipeline-card-${l.id}`} className={chegouAgora(l) ? 'lead-recem lead-recem-card' : undefined} style={{ textAlign: 'left', padding: '.65rem', background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '.5rem', cursor: 'pointer', boxShadow: 'none' }}><div style={{ fontWeight: 700, fontSize: '.74rem' }}>{l.name}</div><div style={{ fontSize: '.66rem', color: 'hsl(var(--muted-foreground))', marginTop: '.15rem' }}>{l.company}</div><div style={{ fontSize: '.6rem', color: 'hsl(var(--muted-foreground))', marginTop: '.2rem' }}>Respons+Ã­vel: {l.owner ? (String(l.owner) === String(meIdPipe) ? 'tu' : (staff.find((s) => s.id === l.owner)?.name || 'Ã”Ã‡Ã¶')) : 'sem respons+Ã­vel'}</div><div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '.5rem', fontSize: '.64rem' }}><span style={{ color: 'hsl(var(--muted-foreground))' }}>{srcLabel(l.source)}</span><span className="mono">{money(l.value)}</span></div><select className="select" data-testid={`select-pipeline-stage-${l.id}`} style={{ marginTop: '.5rem', width: '100%', fontSize: '.66rem', padding: '.2rem .45rem' }} value={stage} onClick={(e) => e.stopPropagation()} onChange={(e) => { e.stopPropagation(); move(l, e.target.value); }}>{stages.map(sOpt => <option key={sOpt} value={sOpt} disabled={sOpt === 'Nova' && !novaDisponivel(l)}>{sOpt}</option>)}</select></div>)}</div></div>; })}</div>{(isNew || selected) && <LeadModal initial={isNew ? null : selected} onClose={() => { setSelected(null); setIsNew(false); }} onSave={handleSave} userName={userName} currentUserId={meIdPipe} allowCreate={canAddStaffPipe} readOnlyOwner={!canAddStaffPipe} />}</>;
}


function CustomersPage({ customers, loading, onChanged }: { customers: Customer[]; loading?: boolean; onChanged?: () => void }) {
  const [q, setQ] = useState('');
  // OVG on-demand: atualiza ao entrar aqui (m+Ã­x 1x/hora); sem polling de fundo.
  const ovg = useOVGClientsRefresh(() => onChanged?.());
  const [status, setStatus] = useState(() => {
    const f = new URLSearchParams(window.location.search).get('filtro');
    return ['Todos', 'Activo', 'Inactivo', 'Bloqueado', 'Em atraso', 'Esgotadas'].includes(f ?? '') ? f as string : 'Todos';
  });
  const filtered = customers.filter(c => `${c.name} ${c.company} ${c.id}`.toLowerCase().includes(q.toLowerCase()) && (status === 'Todos' || (status === 'Esgotadas' ? (c.lessonsLimit !== -1 && (c.lessonsLeft ?? 1) === 0) : c.state === status)));
  const importMutation = useImportCustomerDates();
  const [importMsg, setImportMsg] = useState('');
  const createLeadMut = useCreateLead();
  const [newOpen, setNewOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newMsg, setNewMsg] = useState('');
  const exportarRelatorioClientes = (formato: 'excel' | 'pdf') => {
    const cab = ['Nome', 'Empresa', 'Plano', 'Estado', 'G+Â®nero', 'Entrada', 'Email', 'Telefone', 'Aulas'];
    const linhas = filtered.map(c => [c.name, c.company || '', c.plan || '', c.state, c.gender || '', c.joined || '', c.email || '', c.phone || '', c.lessonsLimit === -1 ? 'Ilimitadas' : `${c.lessonsLeft ?? '-'} / ${c.lessonsLimit ?? '-'}`]);
    const subt = `Filtro: ${status}${q ? ` -Ã€ pesquisa "${q}"` : ''} -Ã€ ${filtered.length} clientes`;
    if (formato === 'excel') exportarExcel('relatorio-clientes', [{ nome: 'Clientes', cabecalho: cab, linhas, larguras: [26, 22, 18, 12, 12, 14, 28, 16, 14] }]);
    else exportarPDF({ titulo: 'Relat+Â¦rio de Clientes Ã”Ã‡Ã¶ SamoraFit', subtitulo: subt, ficheiro: 'relatorio-clientes', seccoes: [{ cabecalho: cab, linhas }] });
  };
  const saveNewClient = () => {
    if (!newName.trim()) { setNewMsg('Nome +Â® obrigat+Â¦rio'); return; }
    createLeadMut.mutate({ data: { name: newName.trim(), phone: newPhone || undefined, email: newEmail || undefined, company: 'Particular', source: 'Balc+Ãºo', status: 'novo_lead' as any } }, {
      onSuccess: () => { setNewOpen(false); setNewName(''); setNewPhone(''); setNewEmail(''); setNewMsg(''); onChanged?.(); },
      onError: (e: any) => setNewMsg('Erro: ' + (e.message || 'desconhecido')),
    });
  };
  const handleCsvImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const lines = text.split(/\r?\n/).filter(l => l.trim());
      if (lines.length < 2) { setImportMsg('CSV vazio'); return; }
      const header = lines[0].toLowerCase().split(',').map(h => h.trim().replace(/"/g, ''));
      const codeIdx = header.findIndex(h => h === 'code' || h === 'codigo' || h === 'c+Â¦digo');
      const ovgIdx = header.findIndex(h => h === 'ovg_id' || h === 'ovgid' || h === 'customer_number');
      const nameIdx = header.findIndex(h => h === 'name' || h === 'nome');
      const dateIdx = header.findIndex(h => h === 'joined_at' || h === 'data_entrada' || h === 'entry_date' || h === 'joined');
      if (dateIdx === -1) { setImportMsg('CSV precisa de coluna "joined_at" (ou "data_entrada", "entry_date")'); return; }
      const rows = lines.slice(1).map(line => {
        const cols = line.split(',').map(c => c.trim().replace(/"/g, ''));
        return {
          code: codeIdx >= 0 ? cols[codeIdx] : undefined,
          ovg_id: ovgIdx >= 0 ? cols[ovgIdx] : undefined,
          name: nameIdx >= 0 ? cols[nameIdx] : undefined,
          joined_at: cols[dateIdx],
        };
      }).filter(r => r.joined_at);
      importMutation.mutate(rows, {
        onSuccess: (res) => { setImportMsg(res.message); },
        onError: (err: any) => { setImportMsg('Erro: ' + (err.message || 'desconhecido')); },
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };
  return <><PageHeader eyebrow="Receita -Ã€ Rela+Âº+Ãºo" title="Clientes" subtitle="Registos +Â¦nicos e contexto completo de cada conta." action={<div className="page-actions" style={{ display: 'flex', gap: '.45rem' }}><button className="btn-secondary" onClick={() => exportarRelatorioClientes('excel')}><FileSpreadsheet size={14} /> Excel</button><button className="btn-secondary" onClick={() => exportarRelatorioClientes('pdf')}><FileText size={14} /> PDF</button></div>} />{importMsg && <div className="card" style={{ padding: '.6rem .8rem', marginBottom: '.6rem', fontSize: '.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span>{importMsg}</span><button className="btn-quiet" onClick={() => setImportMsg('')} aria-label="Fechar mensagem"><X size={14} /></button></div>}{ovg.msg && <div className="card" style={{ padding: '.6rem .8rem', marginBottom: '.6rem', fontSize: '.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span>{ovg.msg}</span><button className="btn-quiet" onClick={() => ovg.clearMsg()} aria-label="Fechar mensagem"><X size={14} /></button></div>}<div className="card" style={{ padding: '.7rem', marginBottom: '.8rem', display: 'flex', gap: '.5rem' }}><div style={{ position: 'relative', maxWidth: 380, width: '100%' }}><Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'hsl(var(--muted-foreground))' }} /><input data-testid="input-search-customers" className="input" style={{ paddingLeft: 31 }} placeholder="Pesquisar cliente ou empresa" value={q} onChange={e => setQ(e.target.value)} /></div><select data-testid="select-customer-state" className="select" value={status} onChange={e => setStatus(e.target.value)} style={{ maxWidth: 160 }}><option>Todos</option><option>Activo</option><option>Inactivo</option><option>Bloqueado</option><option>Em atraso</option><option>Esgotadas</option></select></div><Section title="Direct+Â¦rio de clientes" note={loading ? 'A carregarÃ”Ã‡Âª' : `${filtered.length} contas com registo consolidado${ovg.updating ? ' -Ã€ OVG a atualizarÃ”Ã‡Âª' : ''}`}><div className="table-wrap"><table className="data-table"><thead><tr><th>Cliente</th><th>Plano</th><th>Estado</th><th>G+Â®nero</th><th>Entrada</th><th>Aulas</th><th>Contacto</th><th /></tr></thead><tbody>{loading ? <tr><td colSpan={8} style={{ textAlign: 'center', padding: '3rem' }}><div style={{ display: 'inline-block', width: 28, height: 28, border: '3px solid hsl(var(--border))', borderTopColor: 'hsl(var(--accent))', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} /><div style={{ marginTop: '.6rem', color: 'hsl(var(--muted-foreground))', fontSize: '.75rem' }}>A carregar clientes...</div></td></tr> : filtered.map(c => <tr key={c.id}><td><Link href={`/admin/clientes/${c.id}`} style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: '.6rem' }} data-testid={`link-customer-${c.id}`}><div style={{ width: 30, height: 30, borderRadius: 7, display: 'grid', placeItems: 'center', background: 'hsl(var(--secondary))', fontSize: '.64rem', fontWeight: 700 }}>{c.name.slice(0, 2).toUpperCase()}</div><div><div style={{ fontWeight: 700 }}>{c.name}</div><div style={{ fontSize: '.67rem', color: 'hsl(var(--muted-foreground))' }}>{c.company} -Ã€ {c.id}</div></div></Link></td><td>{c.plan || 'Ã”Ã‡Ã¶'}</td><td><Status tone={c.state === 'Activo' ? 'good' : 'warn'}>{c.state}</Status></td><td style={{ fontSize: '.72rem' }}>{c.gender || 'Ã”Ã‡Ã¶'}</td><td>{c.joined}</td><td style={{ fontWeight: 600, color: c.lessonsLimit !== -1 && (c.lessonsLeft ?? 1) === 0 ? 'hsl(0 70% 50%)' : undefined }}>{c.lessonsLimit === -1 ? 'Ã”ÃªÃ—' : `${c.lessonsLeft ?? 'Ã”Ã‡Ã¶'} / ${c.lessonsLimit ?? 'Ã”Ã‡Ã¶'}`}</td><td><div style={{ fontSize: '.72rem' }}>{c.email}</div><div style={{ fontSize: '.65rem', color: 'hsl(var(--muted-foreground))' }}>{c.phone}</div></td><td><ChevronRight size={15} color="hsl(var(--muted-foreground))" /></td></tr>)}</tbody></table></div></Section>
  {newOpen && <div className="modal-backdrop" onClick={() => setNewOpen(false)}><div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '420px', padding: '1.2rem' }}>
    <h3 style={{ marginBottom: '.2rem' }}>Novo cliente</h3>
    <div className="section-note" style={{ marginBottom: '1rem' }}>Regista como lead de Balc+Ãºo para acompanhamento comercial.</div>
    <label className="form-label">Nome *</label>
    <input className="input" value={newName} onChange={e => setNewName(e.target.value)} placeholder="Nome completo" style={{ width: '100%' }} />
    <div className="fila-dupla" style={{ marginTop: '.6rem' }}>
      <div style={{ flex: 1 }}><label className="form-label">Telefone</label>
      <input className="input" value={newPhone} onChange={e => setNewPhone(e.target.value)} placeholder="9XXXXXXXX" /></div>
      <div style={{ flex: 1 }}><label className="form-label">Email</label>
      <input className="input" value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="email@..." /></div>
    </div>
    {newMsg && <div style={{ fontSize: '.75rem', marginTop: '.6rem', color: 'hsl(0 70% 50%)' }}>{newMsg}</div>}
    <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem' }}>
      <button className="btn-secondary" onClick={() => setNewOpen(false)} style={{ flex: 1 }}>Cancelar</button>
      <button className="btn-primary" onClick={saveNewClient} disabled={createLeadMut.isPending} style={{ flex: 1 }}><Check size={14} /> {createLeadMut.isPending ? 'A guardarÃ”Ã‡Âª' : 'Guardar'}</button>
    </div>
  </div></div>}</>;
}
function CustomerDetail({ customers, onChanged }: { customers: Customer[]; onChanged?: () => void }) {
  const { id } = useParams<{ id: string }>(); const customer = customers.find(c => c.id === id) ?? customers[0];
  const [, setLocation] = useLocation();
  const [editOpen, setEditOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [fName, setFName] = useState(''); const [fPhone, setFPhone] = useState(''); const [fEmail, setFEmail] = useState(''); const [fGender, setFGender] = useState('');
  const [editMsg, setEditMsg] = useState(''); const [saving, setSaving] = useState(false);
  const openEdit = () => {
    if (!customer) return;
    setFName(customer.name || ''); setFPhone(customer.phone || ''); setFEmail(customer.email || '');
    setFGender(customer.gender === 'Masculino' ? 'M' : customer.gender === 'Feminino' ? 'F' : '');
    setEditMsg(''); setEditOpen(true);
  };
  const saveEdit = async () => {
    if (!customer) return;
    if (!fName.trim()) { setEditMsg('Nome +Â® obrigat+Â¦rio'); return; }
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const base = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${base}/api/v1/customers/${encodeURIComponent(customer.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ nome: fName.trim(), telefone: fPhone, email: fEmail, genero: fGender }),
      });
      if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error((e as any).error || res.statusText); }
      setEditOpen(false); onChanged?.();
    } catch (e: any) { setEditMsg('Erro: ' + e.message); }
    setSaving(false);
  };
  const waLink = () => {
    if (!customer) return;
    const digits = (customer.phone || '').replace(/\D/g, '');
    if (!digits) { alert('Cliente sem telefone'); return; }
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(`Ol+Ã­ ${customer.name}! Aqui +Â® da SamoraFit. `)}`, '_blank');
  };
  if (!customer) return <EmptyState title="Cliente n+Ãºo encontrado" text="O registo solicitado n+Ãºo foi localizado." action={<Link href="/admin/clientes" className="btn-primary">Voltar  +Ã¡ lista</Link>} />; 
  return <><PageHeader eyebrow="Cliente -Ã€ Perfil 360-Â¦" title={customer.name} subtitle={`${customer.company} -Ã€ ${customer.id}`} action={<div className="page-actions" style={{ display: 'flex', gap: '.4rem' }}><button className="btn-secondary" onClick={openEdit}><Edit3 size={14} /> Editar</button><div style={{ position: 'relative' }}><button className="btn-primary" onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal size={14} /> Ac+Âº+Ães</button>{menuOpen && <div className="card" style={{ position: 'absolute', right: 0, top: '110%', zIndex: 30, padding: '.4rem', minWidth: 180 }}>
    <button className="btn-quiet" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={() => { setMenuOpen(false); setLocation(`/admin/acesso-fisico?search=${encodeURIComponent(customer.name)}`); }}>Ver acessos</button>
    <button className="btn-quiet" style={{ width: '100%', justifyContent: 'flex-start' }} onClick={() => { setMenuOpen(false); waLink(); }}>WhatsApp</button>
  </div>}</div></div>} /><div className="content-grid" style={{ display: 'grid', gridTemplateColumns: '1.1fr .9fr', gap: '.8rem' }}><Section title="Resumo da conta" note="Fonte +Â¦nica de verdade"><div style={{ display: 'flex', alignItems: 'center', gap: '.75rem', marginBottom: '1rem' }}><div style={{ width: 51, height: 51, borderRadius: 12, display: 'grid', placeItems: 'center', background: 'hsl(var(--primary))', color: 'white', fontWeight: 700 }}>{customer.name.slice(0, 2).toUpperCase()}</div><div><div style={{ fontWeight: 700 }}>{customer.company}</div><div className="section-note">{customer.email} -Ã€ {customer.phone}</div></div></div>    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '.6rem' }}>
      {[
        ['Plano', customer.plan || 'Ã”Ã‡Ã¶'],
        ['Estado', customer.state],
        ['Desde', customer.joined],
      ].map(([l, v]) => (
        <div key={l} style={{ padding: '.7rem', background: 'hsl(var(--secondary) / .65)', borderRadius: '.5rem' }}>
          <div className="eyebrow">{l}</div>
          <div style={{ fontSize: '.8rem', fontWeight: 600, marginTop: '.3rem' }}>{v}</div>
        </div>
      ))}
    </div>
    {customer.lessonsLimit !== undefined && customer.lessonsLimit !== null && (
      <div style={{ marginTop: '.7rem', padding: '.7rem', background: 'hsl(var(--secondary) / .65)', borderRadius: '.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.73rem', marginBottom: '.35rem' }}><span className="eyebrow">Aulas restantes</span><strong>{customer.lessonsLimit === -1 ? 'Ilimitado' : `${customer.lessonsLeft ?? 'Ã”Ã‡Ã¶'} de ${customer.lessonsLimit}`}</strong></div>
        {customer.lessonsLimit !== -1 && customer.lessonsLimit > 0 && (
          <div className="progress-track"><div className="progress-fill" style={{ width: `${Math.min(100, ((customer.lessonsLeft ?? 0) / customer.lessonsLimit) * 100)}%`, background: (customer.lessonsLeft ?? 0) === 0 ? 'hsl(0 70% 50%)' : undefined }} /></div>
        )}
      </div>
    )}
    {customer.gender && (
      <div style={{ marginTop: '.7rem', padding: '.5rem .7rem', background: 'hsl(var(--secondary) / .45)', borderRadius: '.5rem', fontSize: '.75rem' }}>
        <span style={{ color: 'hsl(var(--muted-foreground))' }}>G+Â®nero:</span>{' '}
        <span style={{ fontWeight: 600 }}>{customer.gender}</span>
      </div>
    )}
    {customer.ovgId && (
      <div style={{ marginTop: '.7rem', padding: '.5rem .7rem', background: 'hsl(var(--secondary) / .45)', borderRadius: '.5rem', fontSize: '.75rem', display: 'grid', gap: '.3rem' }}>
        <div style={{ fontWeight: 700, fontSize: '.72rem' }}>Dados OVG</div>
        {[['N-Â¦ s+Â¦cio', customer.ovgId], ['NIF', customer.nif || 'Ã”Ã‡Ã¶'], ['Clube', customer.club || 'Ã”Ã‡Ã¶'], ['S+Â¦cio desde', customer.entryDate || 'Ã”Ã‡Ã¶']].map(([l, v]) => (
          <div key={l} style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'hsl(var(--muted-foreground))' }}>{l}:</span><strong>{v}</strong></div>
        ))}
      </div>
    )}</Section><Section title="Sa+Â¦de da conta" note="Indicadores de reten+Âº+Ãºo"><div style={{ display: 'grid', gap: '.9rem' }}>{(() => {
        const unlimited = customer.lessonsLimit === -1;
        const lessonsLabel = unlimited ? 'Ilimitado' : (customer.lessonsLeft !== null && customer.lessonsLeft !== undefined && customer.lessonsLimit ? `${customer.lessonsLeft} de ${customer.lessonsLimit}` : 'Ã”Ã‡Ã¶');
        const lessonsPct = unlimited ? 100 : (customer.lessonsLimit ? Math.max(0, Math.min(100, Math.round(((customer.lessonsLeft ?? 0) / customer.lessonsLimit) * 100))) : 0);
        const rows = customer.state === 'Activo'
          ? [['Estado da conta', 'Activo', 100], ['Aulas restantes', lessonsLabel, lessonsPct], ['+Ãœltimo acesso', customer.joined || 'Ã”Ã‡Ã¶', 100]]
          : [['Estado da conta', customer.state, customer.state === 'Inactivo' ? 0 : 50], ['Aulas restantes', lessonsLabel, lessonsPct], ['+Ãœltimo acesso', customer.joined || 'Ã”Ã‡Ã¶', 100]];
        return rows.map(([l, v, p]) => <div key={l as string}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.73rem', marginBottom: '.35rem' }}><span>{l as string}</span><strong>{v as string}</strong></div><div className="progress-track"><div className="progress-fill" style={{ width: `${p as number}%`, background: (p as number) === 100 ? 'hsl(155 41% 43%)' : undefined }} /></div></div>)})()}</div></Section></div>
  {editOpen && <div className="modal-backdrop" onClick={() => setEditOpen(false)}><div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '420px', padding: '1.2rem' }}>
    <h3 style={{ marginBottom: '.2rem' }}>Editar cliente</h3>
    <div className="section-note" style={{ marginBottom: '1rem' }}>S+Â¦ nome, telefone, email e g+Â®nero (a catraca gere o resto).</div>
    <label className="form-label">Nome *</label>
    <input className="input" value={fName} onChange={e => setFName(e.target.value)} style={{ width: '100%' }} />
    <div className="fila-dupla" style={{ marginTop: '.6rem' }}>
      <div style={{ flex: 1 }}><label className="form-label">Telefone</label>
      <input className="input" value={fPhone} onChange={e => setFPhone(e.target.value)} /></div>
      <div style={{ flex: 1 }}><label className="form-label">Email</label>
      <input className="input" value={fEmail} onChange={e => setFEmail(e.target.value)} /></div>
    </div>
    <div style={{ marginTop: '.6rem' }}><label className="form-label">G+Â®nero</label>
      <select className="select" value={fGender} onChange={e => setFGender(e.target.value)} style={{ width: '100%' }}><option value="">N+Ãºo definido</option><option value="M">Masculino</option><option value="F">Feminino</option></select></div>
    {editMsg && <div style={{ fontSize: '.75rem', marginTop: '.6rem', color: 'hsl(0 70% 50%)' }}>{editMsg}</div>}
    <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem' }}>
      <button className="btn-secondary" onClick={() => setEditOpen(false)} style={{ flex: 1 }}>Cancelar</button>
      <button className="btn-primary" onClick={saveEdit} disabled={saving} style={{ flex: 1 }}><Check size={14} /> {saving ? 'A guardarÃ”Ã‡Âª' : 'Guardar'}</button>
    </div>
  </div></div>}</>;
}
function MiniList({ items }: { items: string[] }) { return <div style={{ display: 'grid', gap: '.65rem' }}>{items.map((x, i) => <div key={x} style={{ display: 'flex', alignItems: 'center', gap: '.55rem', fontSize: '.72rem', color: i === 0 ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground))' }}><span style={{ width: 6, height: 6, borderRadius: '50%', background: i === 0 ? 'hsl(var(--chart-2))' : 'hsl(var(--border))' }} />{x}</div>)}</div>; }

function PlansPage() {
  const apiBase = import.meta.env.VITE_API_URL || '';
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ name: '', description: '', price: '', periodicity: 'mensal', active: true });

  const fetchPlans = async () => {
    try {
      const res = await fetch(`${apiBase}/api/v1/plans`, {
        headers: authHeaders(),
      });
      if (res.ok) {
        const json = await res.json();
        setPlans(json.data || []);
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { fetchPlans(); }, []);

  const openNew = () => {
    setEditing(null);
    setForm({ name: '', description: '', price: '', periodicity: 'mensal', active: true });
    setShowModal(true);
  };

  const openEdit = (p: any) => {
    setEditing(p);
    setForm({ name: p.name || '', description: p.description || '', price: String(p.price ?? ''), periodicity: p.periodicity || 'mensal', active: p.active !== false });
    setShowModal(true);
  };

  const save = async () => {
    if (!form.name.trim()) { alert('Nome +Â® obrigat+Â¦rio'); return; }
    const body = {
      name: form.name.trim(),
      description: form.description || null,
      price: parseFloat(form.price) || 0,
      periodicity: form.periodicity,
      active: form.active,
    };
    try {
      const url = editing ? `${apiBase}/api/v1/plans/${editing.id}` : `${apiBase}/api/v1/plans`;
      const res = await fetch(url, {
        method: editing ? 'PUT' : 'POST',
        headers: authHeaders(),
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setShowModal(false);
        fetchPlans();
      } else {
        const err = await res.json().catch(() => ({}));
        alert('Erro: ' + (err.error || res.statusText));
      }
    } catch (e: any) { alert('Erro: ' + e.message); }
  };

  const del = async (p: any) => {
    if (!confirm(`Apagar plano "${p.name}"?`)) return;
    try {
      const res = await fetch(`${apiBase}/api/v1/plans/${p.id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const j: any = await res.json().catch(() => ({}));
      if (res.status === 409 && j.error === 'has_dependencies') {
        if (!confirm(`"${p.name}" tem ${j.subscriptions} subscri+Âº+Ães e ${j.payments} pagamentos. APAGAR TUDO? (irrevers+Â¡vel, hist+Â¦rico some do Controlo e do site)`)) return;
        const res2 = await fetch(`${apiBase}/api/v1/plans/${p.id}?force=1`, {
          method: 'DELETE',
          headers: authHeaders(),
        });
        const j2: any = await res2.json().catch(() => ({}));
        if (res2.ok) { alert('Plano e hist+Â¦rico apagados'); fetchPlans(); }
        else alert('Erro: ' + (j2.error || 'ao apagar'));
        return;
      }
      if (res.ok) fetchPlans();
      else alert('Erro: ' + (j.error || 'ao apagar'));
    } catch (e: any) { alert('Erro: ' + e.message); }
  };

  return <><PageHeader eyebrow="Receita -Ã€ Cat+Ã­logo" title="Planos" subtitle="Cat+Ã­logo comercial e estado das subscri+Âº+Ães." action={<div className="page-actions" style={{ display: 'flex', gap: '.45rem' }}><Link href="/admin/promocodes" className="btn-secondary"><Ticket size={14} /> Promo+Âº+Ães</Link><button className="btn-primary" onClick={openNew}><Plus size={14} /> Novo plano</button></div>} />
  {loading ? <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>A carregarÃ”Ã‡Âª</div> :
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '.8rem' }}>{plans.length === 0 && <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'hsl(var(--muted-foreground))' }}>Nenhum plano configurado</div>}{(plans).map((p, i) => <div className="card" key={p.id} style={{ padding: '1.1rem', borderTop: i === 0 ? '3px solid hsl(var(--accent))' : undefined }}><div style={{ display: 'flex', alignItems: 'start', justifyContent: 'space-between' }}><div><div className="eyebrow">{i === 0 ? 'Mais subscrito' : `Plano 0${i + 1}`}</div><h2 style={{ fontSize: '1.05rem', marginTop: '.35rem' }}>{p.name}</h2></div><Status tone={p.active ? 'good' : 'warn'}>{p.active ? 'Activo' : 'Inactivo'}</Status></div><p className="section-note" style={{ minHeight: 33 }}>{p.description || 'Plano dispon+Â¡vel'}</p><div className="mono" style={{ fontSize: '1.2rem', margin: '1rem 0' }}>{p.price ? money(p.price) : 'Gratuito'}<span style={{ fontFamily: 'var(--app-font-sans)', color: 'hsl(var(--muted-foreground))', fontSize: '.67rem' }}> / {p.periodicity || 'm+Â¬s'}</span></div><div style={{ display: 'flex', gap: '.4rem' }}><button className="btn-secondary" onClick={() => openEdit(p)} style={{ flex: 1 }}>Editar</button><button className="btn-secondary" onClick={() => del(p)} style={{ color: 'hsl(0 70% 50%)' }}><Trash2 size={14} /></button></div></div>)}</div>}
  {showModal && <div className="modal-backdrop" onClick={() => setShowModal(false)}><div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '420px', padding: '1.2rem' }}>
    <h3 style={{ marginBottom: '1rem' }}>{editing ? 'Editar plano' : 'Novo plano'}</h3>
    <label className="form-label">Nome *</label>
    <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ex: SamoraFit Mensal" />
    <label className="form-label" style={{ marginTop: '.6rem' }}>Descri+Âº+Ãºo</label>
    <textarea className="input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Descri+Âº+Ãºo do plano" rows={2} />
    <div className="fila-dupla" style={{ marginTop: '.6rem' }}>
      <div style={{ flex: 1 }}><label className="form-label">Pre+Âºo (Kz)</label>
      <input className="input" type="number" min="0" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="25000" /></div>
      <div style={{ flex: 1 }}><label className="form-label">Periodicidade</label>
      <select className="select" value={form.periodicity} onChange={e => setForm({ ...form, periodicity: e.target.value })}><option value="avulso">Avulso</option><option value="semanal">Semanal</option><option value="quinzenal">Quinzenal</option><option value="3_semanas">3 semanas</option><option value="mensal">Mensal</option><option value="trimestral">Trimestral</option><option value="semestral">Semestral</option><option value="anual">Anual</option></select></div>
    </div>
    <label style={{ display: 'flex', alignItems: 'center', gap: '.5rem', marginTop: '.8rem', fontSize: '.8rem' }}><input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} /> Plano activo</label>
    <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem' }}>
      <button className="btn-secondary" onClick={() => setShowModal(false)} style={{ flex: 1 }}>Cancelar</button>
      <button className="btn-primary" onClick={save} style={{ flex: 1 }}><Check size={14} /> Guardar</button>
    </div>
  </div></div>}
  </>;
}

type PromoForm = {
  code: string; type: 'percent' | 'fixed'; value: string; minAmount: string;
  maxDiscount: string; usageLimit: string; perUser: boolean; active: boolean;
  startsAt: string; expiresAt: string; appliesTo: 'all' | 'plans'; planIds: string[];
};

const promoFormVazio = (): PromoForm => ({
  code: '', type: 'percent', value: '', minAmount: '', maxDiscount: '',
  usageLimit: '', perUser: true, active: true, startsAt: '', expiresAt: '',
  appliesTo: 'all', planIds: [],
});

// Mesmo alfabeto do servidor (sem 0/O/1/I para poder ser ditado ao telefone).
const PROMO_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const gerarCodigoPromo = (prefix = 'FIT') => {
  const bytes = new Uint32Array(8);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < 8; i++) out += PROMO_CODE_ALPHABET[bytes[i] % PROMO_CODE_ALPHABET.length];
  return `${prefix}-${out}`;
};

// datetime-local pede "YYYY-MM-DDTHH:mm" local; a API devolve ISO.
const paraInputLocal = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

const fmtCurta = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('pt-AO', { day: '2-digit', month: 'short', year: '2-digit' });
};

const promosEstado = (p: PromoCode): { label: string; tone: 'good' | 'warn' | 'danger' | 'pending' } => {
  const agora = Date.now();
  if (p.startsAt && new Date(p.startsAt).getTime() > agora) return { label: 'Agendado', tone: 'pending' };
  if (p.expiresAt && new Date(p.expiresAt).getTime() < agora) return { label: 'Expirado', tone: 'danger' };
  return p.active ? { label: 'Activo', tone: 'good' } : { label: 'Inactivo', tone: 'warn' };
};

function PromoUsagesModal({ promo, onClose }: { promo: PromoCode; onClose: () => void }) {
  const { data, isLoading, isError } = usePromoUsages(promo.id);
  const rows = data?.data ?? [];
  return <Modal title={`Usos de ${promo.code}`} subtitle={`${rows.length} registo(s) -Ã€ limite ${promo.usageLimit ?? 'sem limite'}`} onClose={onClose}>
    {isLoading ? <div className="section-note">A carregarÃ”Ã‡Âª</div> :
      isError ? <div className="section-note">N+Ãºo foi poss+Â¡vel carregar os usos.</div> :
      rows.length === 0 ? <div className="section-note">Ningu+Â®m usou este c+Â¦digo ainda.</div> :
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Quem</th><th>Pagamento</th><th>Desconto</th><th>Data</th></tr></thead><tbody>
      {rows.map((u: any) => <tr key={u.id}>
        <td><div style={{ fontWeight: 700 }}>{u.customer_name || u.email || u.phone || 'Ã”Ã‡Ã¶'}</div>{u.customer_name && (u.email || u.phone) ? <div style={{ fontSize: '.65rem', color: 'hsl(var(--muted-foreground))' }}>{u.email || u.phone}</div> : null}</td>
        <td className="mono" style={{ fontSize: '.67rem' }}>{u.payment_code || 'Ã”Ã‡Ã¶'}{u.payment_status ? <div style={{ fontSize: '.62rem', color: 'hsl(var(--muted-foreground))' }}>{u.payment_status}</div> : null}</td>
        <td className="mono" style={{ fontSize: '.68rem' }}>{u.discount_applied != null ? money(Number(u.discount_applied)) : 'Ã”Ã‡Ã¶'}</td>
        <td style={{ whiteSpace: 'nowrap', color: 'hsl(var(--muted-foreground))' }}>{fmtCurta(u.used_at)}</td>
      </tr>)}
      </tbody></table></div>}
  </Modal>;
}

function PromoCodesPage() {
  const apiBase = import.meta.env.VITE_API_URL || '';
  const query = useListPromos();
  const promos = query.data?.data ?? [];
  const createMut = useCreatePromo();
  const updateMut = useUpdatePromo();
  const toggleMut = useTogglePromo();
  const deleteMut = useDeletePromo();

  const [modal, setModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PromoForm>(promoFormVazio);
  const [erro, setErro] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [usos, setUsos] = useState<PromoCode | null>(null);
  const [opcoes, setOpcoes] = useState<Array<{ id: string; nome: string; grupo: string }>>([]);

  // +Ã©mbito do c+Â¦digo: planos do Solve + conte+Â¦dos de dura+Âº+Ãºo da SamoraFit Workout.
  useEffect(() => {
    if (!modal) return;
    let vivo = true;
    const carregar = async () => {
      const [rPlanos, rEntregas] = await Promise.all([
        fetch(`${apiBase}/api/v1/plans`, { headers: authHeaders() }).then(r => r.json()).catch(() => null),
        fetch(`${apiBase}/api/v1/cademi/entregas`, { headers: authHeaders() }).then(r => r.json()).catch(() => null),
      ]);
      if (!vivo) return;
      const lista: Array<{ id: string; nome: string; grupo: string }> = [];
      (Array.isArray(rPlanos?.data) ? rPlanos.data : []).forEach((p: any) =>
        lista.push({ id: String(p.id), nome: String(p.name || p.id), grupo: 'Planos' }));
      catalogoWorkout(Array.isArray(rEntregas?.data) ? rEntregas.data : []).forEach((o: any) =>
        lista.push({ id: String(o.id), nome: String(o.nome || o.id), grupo: 'Conte+Â¦do SamoraFit Workout' }));
      const vistos = new Set<string>();
      setOpcoes(lista.filter(o => (vistos.has(o.id) ? false : (vistos.add(o.id), true))));
    };
    carregar();
    return () => { vivo = false; };
  }, [modal]);

  const abrirNovo = () => { setEditingId(null); setForm(promoFormVazio()); setErro(''); setModal(true); };
  const abrirEditar = (p: PromoCode) => {
    setEditingId(p.id);
    setForm({
      code: p.code, type: p.type, value: String(p.value ?? ''),
      minAmount: p.minAmount == null ? '' : String(p.minAmount),
      maxDiscount: p.maxDiscount == null ? '' : String(p.maxDiscount),
      usageLimit: p.usageLimit == null ? '' : String(p.usageLimit),
      perUser: p.perUser, active: p.active,
      startsAt: paraInputLocal(p.startsAt), expiresAt: paraInputLocal(p.expiresAt),
      appliesTo: p.appliesTo, planIds: p.planIds,
    });
    setErro(''); setModal(true);
  };

  const guardar = async () => {
    const code = form.code.trim().toUpperCase();
    if (editingId && !code) { setErro('O c+Â¦digo +Â® obrigat+Â¦rio.'); return; }
    const value = parseFloat(form.value);
    if (!Number.isFinite(value) || value < 0) { setErro('Indica o valor do desconto.'); return; }
    if (form.type === 'percent' && value > 100) { setErro('Percentagem m+Ã­xima +Â® 100.'); return; }
    if (form.startsAt && form.expiresAt && new Date(form.expiresAt).getTime() <= new Date(form.startsAt).getTime()) {
      setErro('A expira+Âº+Ãºo tem de ser posterior ao in+Â¡cio.'); return;
    }
    const num = (v: string) => (v.trim() ? Math.round(parseFloat(v)) : null);
    const payload: Record<string, unknown> = {
      type: form.type, value,
      min_amount: num(form.minAmount), max_discount: num(form.maxDiscount),
      applies_to: form.appliesTo,
      plan_ids: form.appliesTo === 'plans' ? form.planIds : [],
      usage_limit: num(form.usageLimit),
      per_user: form.perUser, active: form.active,
      starts_at: form.startsAt || null, expires_at: form.expiresAt || null,
    };
    if (code) payload.code = code;
    else if (!editingId) payload.generate = true;

    setGuardando(true); setErro('');
    try {
      if (editingId) await updateMut.mutateAsync({ id: editingId, ...payload });
      else await createMut.mutateAsync(payload);
      setModal(false);
      query.refetch();
    } catch (e: any) {
      setErro(e?.message || 'Erro ao guardar o c+Â¦digo.');
    } finally { setGuardando(false); }
  };

  const alternar = async (p: PromoCode) => {
    try { await toggleMut.mutateAsync(p.id); } catch (e: any) { alert('Erro: ' + (e?.message || 'ao alternar')); }
  };
  const apagar = async (p: PromoCode) => {
    if (!confirm(`Apagar o c+Â¦digo "${p.code}"? O hist+Â¦rico de pagamentos mant+Â®m-se.`)) return;
    try { await deleteMut.mutateAsync(p.id); } catch (e: any) { alert('Erro: ' + (e?.message || 'ao apagar')); }
  };

  const estadoDeGuardado = createMut.isPending || updateMut.isPending;

  if (query.isError) {
    const detalhe = (query.error as any)?.message;
    return <><PageHeader eyebrow="Receita -Ã€ Promo+Âº+Ães" title="C+Â¦digos promocionais" subtitle="Descontos por c+Â¦digo, com validade e limite de usos." />
      <EmptyState title="N+Ãºo foi poss+Â¡vel carregar os c+Â¦digos" text={`Sem permiss+Ãºo para ver promo+Âº+Ães ou a API n+Ãºo respondeu.${detalhe ? ` (${detalhe})` : ''}`} action={<button className="btn-secondary" onClick={() => query.refetch()}>Tentar de novo</button>} /></>;
  }

  return <>
    <PageHeader
      eyebrow="Receita -Ã€ Promo+Âº+Ães"
      title="C+Â¦digos promocionais"
      subtitle="Descontos por c+Â¦digo, com validade, limite de usos e uso +Â¦nico por aluno."
      action={<button className="btn-primary" onClick={abrirNovo} data-testid="button-novo-codigo-promo"><Plus size={14} /> Novo c+Â¦digo</button>}
    />
    <Section title="C+Â¦digos" note={query.isLoading ? 'A carregarÃ”Ã‡Âª' : `${promos.length} c+Â¦digo(s)`}>
      {query.isLoading ? <div className="section-note">A carregar c+Â¦digosÃ”Ã‡Âª</div> :
      promos.length === 0 ? <EmptyState title="Sem c+Â¦digos promocionais" text="Cria o primeiro c+Â¦digo para dar descontos na cobran+Âºa manual, no checkout e no portal." action={<button className="btn-primary" onClick={abrirNovo}><Plus size={14} /> Novo c+Â¦digo</button>} /> :
      <div className="table-wrap"><table className="data-table"><thead><tr>
        <th>C+Â¦digo</th><th>Desconto</th><th>+Ã©mbito</th><th>Validade</th><th>Usos</th><th>Estado</th><th />
      </tr></thead><tbody>
      {promos.map(p => {
        const est = promosEstado(p);
        const usosTxt = `${p.usageCount}${p.usageLimit != null ? ` / ${p.usageLimit}` : ''}`;
        return <tr key={p.id}>
          <td className="mono" style={{ fontSize: '.72rem', fontWeight: 700 }}>{p.code}</td>
          <td style={{ whiteSpace: 'nowrap' }}>{p.type === 'percent' ? `${p.value}%` : money(p.value)}</td>
          <td>{p.appliesTo === 'plans' ? `${p.planIds.length} item(ns)` : 'Todos'}</td>
          <td style={{ whiteSpace: 'nowrap', fontSize: '.7rem', color: 'hsl(var(--muted-foreground))' }}>
            {!p.startsAt && !p.expiresAt ? 'Sem limite' : `${p.startsAt ? fmtCurta(p.startsAt) : 'hoje'} Ã”Ã‡Ã¶ ${p.expiresAt ? fmtCurta(p.expiresAt) : 'sem fim'}`}
          </td>
          <td className="mono" style={{ fontSize: '.7rem' }} title={p.perUser ? 'Uso +Â¦nico por aluno' : 'Sem limite por aluno'}>{usosTxt}</td>
          <td><Status tone={est.tone}>{est.label}</Status></td>
          <td><div style={{ display: 'flex', gap: '.15rem', justifyContent: 'flex-end' }}>
            <IconButton label="ver usos" onClick={() => setUsos(p)}><Eye size={14} /></IconButton>
            <IconButton label="editar c+Â¦digo" onClick={() => abrirEditar(p)}><Edit3 size={14} /></IconButton>
            <IconButton label={p.active ? 'desactivar c+Â¦digo' : 'activar c+Â¦digo'} onClick={() => alternar(p)}>{p.active ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}</IconButton>
            <IconButton label="apagar c+Â¦digo" onClick={() => apagar(p)}><Trash2 size={14} /></IconButton>
          </div></td>
        </tr>;
      })}
      </tbody></table></div>}
    </Section>

    {usos && <PromoUsagesModal promo={usos} onClose={() => setUsos(null)} />}

    {modal && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModal(false); }}><div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '440px', padding: '1.2rem' }}>
      <h3 style={{ marginBottom: '.2rem' }}>{editingId ? 'Editar c+Â¦digo' : 'Novo c+Â¦digo promocional'}</h3>
      <div className="section-note" style={{ marginBottom: '1rem' }}>O c+Â¦digo +Â® validado no servidor antes de qualquer desconto.</div>

      <label className="form-label">C+Â¦digo {editingId ? '*' : '(deixe vazio para gerar)'}</label>
      <div style={{ display: 'flex', gap: '.4rem' }}>
        <input className="input mono" value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="FIT-XXXXXXXX" maxLength={50} style={{ flex: 1, textTransform: 'uppercase' }} />
        {!editingId && <button className="btn-secondary" onClick={() => setForm({ ...form, code: gerarCodigoPromo() })}>Gerar</button>}
      </div>

      <div className="fila-dupla" style={{ marginTop: '.6rem' }}>
        <div style={{ flex: 1 }}><label className="form-label">Tipo de desconto</label>
          <select className="select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value as PromoForm['type'] })}>
            <option value="percent">Percentagem (%)</option>
            <option value="fixed">Valor fixo (Kz)</option>
          </select></div>
        <div style={{ flex: 1 }}><label className="form-label">Valor *</label>
          <input className="input" type="number" min="0" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} placeholder={form.type === 'percent' ? '20' : '5000'} /></div>
      </div>

      <div className="fila-dupla" style={{ marginTop: '.6rem' }}>
        <div style={{ flex: 1 }}><label className="form-label">Compra m+Â¡nima (Kz)</label>
          <input className="input" type="number" min="0" value={form.minAmount} onChange={e => setForm({ ...form, minAmount: e.target.value })} placeholder="Opcional" /></div>
        <div style={{ flex: 1 }}><label className="form-label">Desconto m+Ã­x. (Kz)</label>
          <input className="input" type="number" min="0" value={form.maxDiscount} onChange={e => setForm({ ...form, maxDiscount: e.target.value })} placeholder="S+Â¦ em %" /></div>
      </div>

      <div className="fila-dupla" style={{ marginTop: '.6rem' }}>
        <div style={{ flex: 1 }}><label className="form-label">In+Â¡cio</label>
          <input className="input" type="datetime-local" value={form.startsAt} onChange={e => setForm({ ...form, startsAt: e.target.value })} /></div>
        <div style={{ flex: 1 }}><label className="form-label">Expira em</label>
          <input className="input" type="datetime-local" value={form.expiresAt} onChange={e => setForm({ ...form, expiresAt: e.target.value })} /></div>
      </div>

      <div className="fila-dupla" style={{ marginTop: '.6rem' }}>
        <div style={{ flex: 1 }}><label className="form-label">Limite total de usos</label>
          <input className="input" type="number" min="1" value={form.usageLimit} onChange={e => setForm({ ...form, usageLimit: e.target.value })} placeholder="Sem limite" /></div>
        <div style={{ flex: 1 }}><label className="form-label">Aplicar a</label>
          <select className="select" value={form.appliesTo} onChange={e => setForm({ ...form, appliesTo: e.target.value as PromoForm['appliesTo'] })}>
            <option value="all">Todas as compras</option>
            <option value="plans">Itens seleccionados</option>
          </select></div>
      </div>

      {form.appliesTo === 'plans' && <div style={{ marginTop: '.6rem' }}>
        <label className="form-label">Itens eleg+Â¡veis</label>
        <select className="select" multiple size={Math.min(6, Math.max(3, opcoes.length))} value={form.planIds}
          onChange={e => setForm({ ...form, planIds: Array.from(e.target.selectedOptions).map(o => o.value) })}
          style={{ height: 'auto' }}>
          {opcoes.length === 0 && <option disabled>A carregar itensÃ”Ã‡Âª</option>}
          {opcoes.map(o => <option key={o.id} value={o.id}>{o.grupo}: {o.nome}</option>)}
        </select>
        <div className="section-note" style={{ marginTop: '.3rem' }}>{form.planIds.length} seleccionado(s) -Ã€ Ctrl/Cmd para escolher v+Ã­rios</div>
      </div>}

      <div style={{ display: 'flex', gap: '1rem', marginTop: '.8rem', fontSize: '.78rem' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '.45rem' }}><input type="checkbox" checked={form.perUser} onChange={e => setForm({ ...form, perUser: e.target.checked })} /> Uso +Â¦nico por aluno</label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '.45rem' }}><input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} /> Activo</label>
      </div>

      {erro && <div style={{ fontSize: '.75rem', color: 'hsl(0 70% 50%)', marginTop: '.6rem' }}>{erro}</div>}

      <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem' }}>
        <button className="btn-secondary" onClick={() => setModal(false)} style={{ flex: 1 }}>Cancelar</button>
        <button className="btn-primary" onClick={guardar} disabled={guardando || estadoDeGuardado} style={{ flex: 1 }}>
          <Check size={14} /> {guardando ? 'A guardarÃ”Ã‡Âª' : 'Guardar'}
        </button>
      </div>
    </div></div>}
  </>;
}

function PaymentDetailModal({ payment, onClose }: { payment: any; onClose: () => void }) {
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<any>(null);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const sendCademi = async () => {
    setSending(true); setSendResult(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/payments/${payment.code || payment.id}/cademi-delivery`, { method: 'POST', headers: authHeaders() });
      const data = await res.json().catch(() => null);
      setSendResult(res.ok ? `Acesso libertado (${data?.email || ''})` : `Falha: ${data?.error || res.statusText}`);
    } catch (e: any) { setSendResult('Erro: ' + e.message); }
    setSending(false);
  };

  const checkStatus = async () => {
    setChecking(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/payments/ekwanza/check-status/${payment.raw?.id || payment.id}`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setCheckResult(data);
        if (data.changed) window.location.reload();
      }
    } catch (e) { console.error(e); }
    setChecking(false);
  };

  const cancelPayment = async () => {
    const code = payment.code || payment.id;
    if (!confirm(`Cancelar o pagamento ${code}? O aluno pode gerar nova cobran+Âºa depois.`)) return;
    setCancelling(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/payments/${code}/cancel`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ email: payment.customerEmail || undefined, phone: payment.customerPhone || undefined }),
      });
      const j: any = await res.json().catch(() => ({}));
      if (res.ok) { alert('Pagamento cancelado'); window.location.reload(); }
      else alert('N+Ãºo cancelou: ' + (j.error || res.statusText));
    } catch (e: any) { alert('Erro: ' + e.message); }
    setCancelling(false);
  };

  const fmtDate = (d: string | null) => {
    if (!d) return 'Ã”Ã‡Ã¶';
    try { return new Date(d).toLocaleString('pt-AO', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { return d; }
  };
  const raw = payment.raw ?? {};
  const meta = raw.metadata && typeof raw.metadata === 'object' ? raw.metadata : {};
  const fields = [
    ['C+Â¦digo da Transa+Âº+Ãºo', payment.code || payment.id || 'Ã”Ã‡Ã¶'],
    ['N+Â¦mero da Refer+Â¬ncia', payment.referenceCode || raw.referenceCode || raw.reference_code || 'Ã”Ã‡Ã¶'],
    ['Entidade', payment.entity || raw.entity || meta.entity || 'Ã”Ã‡Ã¶'],
    ['C+Â¦digo +Ã«-kwanza', payment.ekwanzaCode || raw.ekwanzaCode || raw.ekwanza_code || 'Ã”Ã‡Ã¶'],
    ['C+Â¦digo Opera+Âº+Ãºo +Ã«-kwanza', payment.ekwanzaOperationCode || raw.ekwanzaOperationCode || raw.ekwanza_operation_code || 'Ã”Ã‡Ã¶'],
    ['Cliente', payment.customerName || raw.customerName || raw.customer_name || 'Ã”Ã‡Ã¶'],
    ['Telefone', payment.customerPhone || raw.customerPhone || raw.customer_phone || 'Ã”Ã‡Ã¶'],
    ['Email', payment.customerEmail || raw.customerEmail || raw.customer_email || 'Ã”Ã‡Ã¶'],
    ['Montante', payment.amount ? money(payment.amount) : 'Ã”Ã‡Ã¶'],
    ['M+Â®todo', payment.method || payment.methodLabel || 'Ã”Ã‡Ã¶'],
    ['Estado', payment.state || raw.status || 'Ã”Ã‡Ã¶'],
    ['Data de Cria+Âº+Ãºo', fmtDate(payment.createdAt || raw.createdAt || raw.created_at)],
    ['Data de Pagamento', fmtDate(payment.paidAt || raw.paidAt || raw.paid_at)],
    ['Expira em', fmtDate(payment.expiresAt || raw.expiresAt || raw.expires_at)],
  ];
  return <Modal title="Detalhes do Pagamento" subtitle={`Transa+Âº+Ãºo ${payment.code || payment.id}`} onClose={onClose}>
    <div style={{ display: 'grid', gap: '.55rem' }}>
      {fields.map(([label, value]) => (
        <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '.5rem .65rem', background: 'hsl(var(--secondary) / .45)', borderRadius: '.4rem' }}>
          <span style={{ fontSize: '.73rem', color: 'hsl(var(--muted-foreground))' }}>{label}</span>
          <span className="mono" style={{ fontSize: '.72rem', fontWeight: 600, textAlign: 'right', maxWidth: '60%', wordBreak: 'break-all' }}>{value}</span>
        </div>
      ))}
      {Object.keys(meta).length > 0 && <div style={{ marginTop: '.3rem' }}><div className="eyebrow" style={{ marginBottom: '.35rem' }}>Metadados</div>{Object.entries(meta).map(([k, v]) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '.4rem .65rem', background: 'hsl(var(--secondary) / .3)', borderRadius: '.3rem', marginBottom: '.2rem' }}><span style={{ fontSize: '.68rem', color: 'hsl(var(--muted-foreground))' }}>{k}</span><span className="mono" style={{ fontSize: '.67rem', minWidth: 0, overflowWrap: 'anywhere', textAlign: 'right' }}>{String(v)}</span></div>)}</div>}
      <div className="fila-dupla" style={{ marginTop: '.5rem' }}>
        <button className="btn-secondary" onClick={checkStatus} disabled={checking} style={{ flex: 1 }}>
          {checking ? 'VerificandoÃ”Ã‡Âª' : 'Verificar Estado no +Ã«-kwanza'}
        </button>
        <button className="btn-primary" onClick={sendCademi} disabled={sending} style={{ flex: 1 }}>
          {sending ? 'A enviarÃ”Ã‡Âª' : 'Enviar SamoraFit Workout'}
        </button>
      </div>
      {(payment.state === 'pendente' || payment.raw?.status === 'pendente') && (
        <div style={{ marginTop: '.5rem' }}>
          <button className="btn-secondary" onClick={cancelPayment} disabled={cancelling} style={{ flex: 1, width: '100%', color: 'hsl(0 70% 50%)' }}>
            {cancelling ? 'A cancelarÃ”Ã‡Âª' : 'Cancelar pagamento'}
          </button>
        </div>
      )}
      {sendResult && (
        <div style={{ marginTop: '.4rem', padding: '.5rem .65rem', background: 'hsl(var(--secondary) / .45)', borderRadius: '.4rem', fontSize: '.72rem' }}>
          <strong>SamoraFit Workout:</strong> {sendResult}
        </div>
      )}
      {checkResult && (
        <div style={{ marginTop: '.4rem', padding: '.5rem .65rem', background: checkResult.changed ? 'hsl(142 70% 45% / .15)' : 'hsl(var(--secondary) / .45)', borderRadius: '.4rem', fontSize: '.72rem' }}>
          <strong>+Ã«-kwanza:</strong> {checkResult.ekwanzaStatus} {checkResult.changed && `(atualizado de ${checkResult.previousStatus})`}
          {checkResult.reference && <div style={{ marginTop: '.2rem', fontSize: '.68rem' }}>Ref: {checkResult.reference.referenceNumber} | Entity: {checkResult.reference.entity}</div>}
        </div>
      )}
    </div>
  </Modal>;
}

const PAYMENT_METHOD_LABELS: Record<string, string> = { mcx_express: 'M. Express', referencia: 'Refer+Â¬ncia', kwik: 'KWiK', multicaixa: 'Multicaixa' };

function fmtPaymentDate(d: string | null | undefined): string {
  if (!d) return 'Ã”Ã‡Ã¶';
  try {
    const dt = new Date(d);
    const day = String(dt.getDate()).padStart(2, '0');
    const month = String(dt.getMonth() + 1).padStart(2, '0');
    const hours = String(dt.getHours()).padStart(2, '0');
    const mins = String(dt.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${dt.getFullYear()} ${hours}:${mins}`;
  } catch { return d; }
}

function PaymentsPage() {
  const [paymentsData, setPaymentsData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const fetchPayments = async () => {
    try {
      const apiBase = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${apiBase}/api/v1/payments`, {
        headers: authHeaders(),
        credentials: 'include',
      });
      if (res.ok) {
        const json = await res.json();
        const rows = json.data || [];
        setPaymentsData(rows);
        return rows;
      }
    } catch (e) { console.error(e); }
    setLoading(false);
    return null;
  };

  useEffect(() => { fetchPayments().finally(() => setLoading(false)); }, []);

  // Realtime: SSE push + polling de seguran+Âºa a cada 5min (cota Neon mensal; fase Cademi-CRM)
  usePaymentStream(() => { fetchPayments(); });
  useEffect(() => {
    const t = setInterval(() => { fetchPayments(); }, 300000);
    return () => clearInterval(t);
  }, []);

  // Auto-sync: pergunta +Ã¡ +Ã«-kwanza o estado dos pendentes a cada 5min (cota Neon mensal).
  // Sem isto o estado fica preso em "pendente" at+Â® algu+Â®m clicar Sincronizar.
  const syncingRef = useRef(false);
  const syncPendentes = async (rows?: any[]) => {
    if (syncingRef.current) return 0;
    const list = rows ?? paymentsDataRef.current;
    const pend = list.filter((p: any) => p.status === 'pendente').slice(0, 10);
    if (pend.length === 0) return 0;
    syncingRef.current = true;
    let changed = 0;
    try {
      const apiBase = import.meta.env.VITE_API_URL || '';
      for (const p of pend) {
        try {
          const r = await fetch(`${apiBase}/api/v1/payments/ekwanza/check-status/${p.code || p.id}`, {
            headers: authHeaders(),
          });
          const j = await r.json().catch(() => null);
          if (j?.changed) changed++;
          await new Promise(r2 => setTimeout(r2, 300));
        } catch {}
      }
    } finally { syncingRef.current = false; }
    if (changed > 0) await fetchPayments();
    return changed;
  };
  const paymentsDataRef = useRef<any[]>([]);
  paymentsDataRef.current = paymentsData;
  useEffect(() => {
    const t = setInterval(() => { syncPendentes(); }, 300000);
    return () => clearInterval(t);
  }, []);

  const [syncing, setSyncing] = useState(false);
  const [chargeOpen, setChargeOpen] = useState(false);
  const [cAmount, setCAmount] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cName, setCName] = useState('');
  const [cAlunos, setCAlunos] = useState<Array<{ id: string; name: string; email?: string | null; phone?: string | null }>>([]);
  const [cAlunoBusca, setCAlunoBusca] = useState('');
  const pickAluno = (id: string) => {
    const a = cAlunos.find(o => o.id === id);
    if (!a) return;
    // Preenche nome + email + telefone (edit+Ã­veis a seguir).
    if (a.name) setCName(a.name);
    if (a.email) setCEmail(a.email);
    if (a.phone) setCPhone(a.phone);
  };
  const [cEntregas, setCEntregas] = useState<Array<{ id: string; nome: string; preco?: number }>>([]);
  const [cProduto, setCProduto] = useState('');
  const pickProduto = (id: string) => {
    setCProduto(id);
    // Pre+Âºo da tabela Cademi: preenche o montante (edit+Ã­vel).
    const found = cEntregas.find(o => o.id === id);
    if (found?.preco) setCAmount(String(found.preco));
  };
  const [cDesc, setCDesc] = useState('');
  const [cMsg, setCMsg] = useState('');
  const [cPromo, setCPromo] = useState('');
  const [cPromoRes, setCPromoRes] = useState<PromoValidation | null>(null);
  const [cPromoCheck, setCPromoCheck] = useState(false);
  const [cLink, setCLink] = useState<string | null>(null);
  const [charging, setCharging] = useState(false);

  // Valida o c+Â¦digo contra o montante actual (o servidor continua a decidir).
  const validarPromo = async () => {
    const code = cPromo.trim().toUpperCase();
    if (!code) { setCPromoRes(null); return; }
    const amt = parseFloat(cAmount);
    if (!amt || amt <= 0) { setCPromoRes({ valid: false, reason: 'Indique primeiro o montante' }); return; }
    setCPromoCheck(true);
    const r = await validatePromoCode({
      code, amount: amt,
      email: cEmail.trim() || undefined,
      phone: cPhone.trim() || undefined,
      cademi_produto: cProduto || undefined,
    });
    setCPromoCheck(false);
    setCPromoRes(r);
  };
  // Entregas reais (slugs da Cademi) para o seletor de conte+Â¦do,
  // + lista de alunos para o seletor (preenche nome/email/telefone).
  useEffect(() => {
    if (!chargeOpen) return;
    const apiBase = import.meta.env.VITE_API_URL || '';
    fetch(`${apiBase}/api/v1/cademi/entregas`, { headers: authHeaders() })
      .then(r => r.json())
      .then(j => {
        // S+Â¦ os quatro planos de dura+Âº+Ãºo, pela ordem de venda (ver catalogoWorkout).
        const list = catalogoWorkout(Array.isArray(j.data) ? j.data : [])
          .map((o: any) => ({ id: String(o.id), nome: String(o.nome || o.id), ...(o.preco ? { preco: Number(o.preco) } : {}) }));
        setCEntregas(list);
        if (!cProduto && list.length > 0) setCProduto(list[0].id);
      })
      .catch(() => {});
    fetch(`${apiBase}/api/v1/customers`, { headers: authHeaders() })
      .then(r => r.json())
      .then(j => {
        const list = Array.isArray(j.data) ? j.data : [];
        setCAlunos(list.map((a: any) => ({ id: String(a.id), name: a.name || '', email: a.email || null, phone: a.phone || null })));
      })
      .catch(() => {});
  }, [chargeOpen]);
  const createCharge = async () => {
    const amt = parseFloat(cAmount);
    if (!amt || amt <= 0) { setCMsg('Indica um montante v+Ã­lido'); return; }
    if (!cPhone.trim()) { setCMsg('Indica o n+Â¦mero de telefone'); return; }
    const promoCode = cPromo.trim().toUpperCase();
    if (promoCode && cPromoRes && cPromoRes.valid === false) {
      setCMsg('C+Â¦digo promocional inv+Ã­lido: ' + (cPromoRes.reason || 'verifique o c+Â¦digo'));
      return;
    }
    // Snapshot dos campos. O modal fica aberto a mostrar o link WiPay
    // (igual ao widget): o m+Â®todo escolhe-se na p+Ã­gina hospedada.
    const payload = { amount: amt, method: 'mcx_express', customer_phone: cPhone.trim() || undefined, customer_email: cEmail.trim() || undefined, customer_name: cName.trim() || undefined, cademi_produto: cProduto || undefined, description: cDesc.trim() || undefined, promo_code: promoCode || undefined };
    const snap = { amount: cAmount, phone: cPhone, email: cEmail, name: cName, produto: cProduto, desc: cDesc, promo: cPromo, promoRes: cPromoRes };
    setCharging(true);
    setCLink(null);
    const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
    try {
      const apiBase3 = import.meta.env.VITE_API_URL || '';
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 20000);
      let res: Response;
      try {
        res = await fetch(`${apiBase3}/api/v1/payments`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify(payload),
          signal: ctrl.signal,
        });
      } finally { clearTimeout(timer); }
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || res.statusText);
      const code = json?.data?.code || json?.code || '';
      setCMsg(`Cobran+Âºa ${code} criada${cPromoRes?.valid && cPromoRes.discount ? ` -Ã€ desconto ${money(cPromoRes.discount)}` : ''}. A gerar linkÃ”Ã‡Âª`);
      setCPromo(''); setCPromoRes(null);
      // Poll do link hospedado (gerado em background em segundos).
      for (let i = 0; i < 12; i++) {
        await sleep(5000);
        try {
          const st = await fetch(`${apiBase3}/api/v1/payments/ekwanza/check-status/${encodeURIComponent(code)}`, { credentials: 'include' });
          const sj = await st.json().catch(() => null);
          const s = sj?.newStatus || sj?.currentStatus;
          if (sj?.hosted_url) { setCLink(sj.hosted_url); setCMsg(`Link pronto (${code}).`); break; }
          if (s === 'confirmado' || s === 'rejeitado') break;
        } catch { /* tenta de novo */ }
      }
      const rows = await fetchPayments();
      // Re-verifica o estado aos 15s/45s/90s (o cliente paga na p+Ã­gina hospedada).
      [15000, 45000, 90000].forEach(dt => setTimeout(() => { syncPendentes(rows || undefined); }, dt));
      setCharging(false);
    } catch (e: any) {
      // Falhou: reabre o modal com os valores e o erro.
      setCAmount(snap.amount); setCPhone(snap.phone); setCEmail(snap.email); setCName(snap.name); setCProduto(snap.produto); setCDesc(snap.desc);
      setCPromo(snap.promo); setCPromoRes(snap.promoRes);
      setCMsg(e?.name === 'AbortError' ? 'Erro: tempo excedido. Verifica a lista Ã”Ã‡Ã¶ o pagamento pode ter sido criado.' : 'Erro: ' + e.message);
      setChargeOpen(true);
      setCharging(false);
    }
  };
  const syncNow = async () => {
    setSyncing(true);
    try {
      const rows = await fetchPayments();
      const changed = await syncPendentes(rows || undefined);
      await fetchPayments();
      if (changed > 0) console.log(`[SYNC] ${changed} pagamento(s) actualizado(s)`);
    } catch {}
    setSyncing(false);
  };

  const payments = useMemo(() =>
    paymentsData.map((p: any) => {
      const meta = p.metadata && typeof p.metadata === 'object' ? p.metadata : {};
      const phone = p.customer_phone ?? p.customerPhone ?? meta.phone ?? meta.customer_phone ?? '';
      const name = p.customer_name ?? p.customerName ?? meta.customer_name ?? '';
      const email = p.customer_email ?? p.customerEmail ?? meta.email ?? '';
      const customerId = p.customer_id ?? p.customerId ?? '';
      const shortRef = customerId ? `#${String(customerId).slice(0, 8)}` : '';
      const paidAt = p.paid_at ?? p.paidAt ?? null;
      const createdAt = p.created_at ?? p.createdAt ?? null;
      const expiresAt = p.expires_at ?? p.expiresAt ?? null;
      return {
      id: p.code ?? p.id ?? '',
      customer: name || phone || shortRef || 'Ã”Ã‡Ã¶',
      customerPhone: phone && phone !== name ? phone : '',
      amount: p.amount ?? 0,
      method: p.method ?? '',
      methodLabel: PAYMENT_METHOD_LABELS[p.method] || p.method || 'Ã”Ã‡Ã¶',
      state: p.status === 'confirmado' ? 'Confirmado' : p.status === 'pendente' ? 'Pendente' : p.status === 'em_atraso' ? 'Em atraso' : p.status === 'rejeitado' ? 'Cancelado' : p.status === 'reembolsado' ? 'Reembolsado' : p.status === 'expirado' ? 'Expirado' : p.status ?? '',
      date: paidAt ?? createdAt ?? '',
      dateFmt: fmtPaymentDate(paidAt ?? createdAt),
      referenceCode: p.reference_code ?? p.referenceCode ?? '',
      entity: p.entity ?? '',
      ekwanzaCode: p.ekwanza_code ?? p.ekwanzaCode ?? '',
      ekwanzaOperationCode: p.ekwanza_operation_code ?? p.ekwanzaOperationCode ?? '',
      customerName: name ?? '',
      customerEmail: email ?? '',
      createdAt: createdAt ?? '',
      paidAt: paidAt ?? '',
      expiresAt: expiresAt ?? '',
      raw: p,
      };
    })
  , [paymentsData]);
  const [filter, setFilter] = useState(() => {
    const f = new URLSearchParams(window.location.search).get('filtro');
    return ['Todas', 'Confirmado', 'Pendente', 'Em atraso', 'Cancelado', 'Expirado', 'Reembolsado'].includes(f ?? '') ? f as string : 'Todas';
  });
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selected, setSelected] = useState<any>(null);
  const visible = payments.filter(p => {
    if (filter !== 'Todas' && p.state !== filter) return false;
    if (search && !p.customer.toLowerCase().includes(search.toLowerCase()) && !p.id.toLowerCase().includes(search.toLowerCase()) && !(p.customerPhone || '').includes(search)) return false;
    if (dateFrom && p.date && p.date < dateFrom) return false;
    if (dateTo && p.date && p.date > dateTo + 'T23:59:59') return false;
    return true;
  });
  const exportarRelatorioPagamentos = (formato: 'excel' | 'pdf') => {
    const cab = ['Transac+Âº+Ãºo', 'Cliente', 'Telefone', 'M+Â®todo', 'Estado', 'Montante (Kz)', 'Data'];
    const linhas = visible.map(p => [p.id, p.customerName || p.customer, p.customerPhone || p.customerEmail || '', p.methodLabel, p.state, p.amount, formatarData(p.date)]);
    const subt = `Filtro: ${filter}${search ? ` -Ã€ pesquisa "${search}"` : ''}${dateFrom || dateTo ? ` -Ã€ ${dateFrom || 'Ã”Ã‡Âª'} a ${dateTo || 'Ã”Ã‡Âª'}` : ''} -Ã€ ${visible.length} transac+Âº+Ães`;
    if (formato === 'excel') exportarExcel('relatorio-pagamentos', [{ nome: 'Pagamentos', cabecalho: cab, linhas, larguras: [28, 26, 18, 16, 14, 16, 14] }]);
    else exportarPDF({ titulo: 'Relat+Â¦rio de Pagamentos Ã”Ã‡Ã¶ SamoraFit', subtitulo: subt, ficheiro: 'relatorio-pagamentos', seccoes: [{ cabecalho: cab, linhas }] });
  };
  return <><PageHeader eyebrow="Receita -Ã€ Tesouraria" title="Pagamentos" subtitle="Monitoriza+Âº+Ãºo de transac+Âº+Ães." action={<div className="page-actions" style={{ display: 'flex', gap: '.45rem' }}><button className="btn-secondary" onClick={syncNow} disabled={syncing}><RefreshCw size={14} className={syncing ? 'animate-spin' : ''} /> {syncing ? 'A sincronizarÃ”Ã‡Âª' : 'Sincronizar Pay4All'}</button><button className="btn-secondary" onClick={() => exportarRelatorioPagamentos('excel')}><FileSpreadsheet size={14} /> Excel</button><button className="btn-secondary" onClick={() => exportarRelatorioPagamentos('pdf')}><FileText size={14} /> PDF</button><button className="btn-primary" onClick={() => { setCMsg(''); setCLink(null); setCPromo(''); setCPromoRes(null); setChargeOpen(true); }}><Plus size={14} /> Nova cobran+Âºa</button></div>} /><div className="metric-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '.8rem', marginBottom: '.8rem' }}><Metric label="Recebido" value={money(payments.filter(p => p.state === 'Confirmado').reduce((s, p) => s + p.amount, 0))} note={`${payments.filter(p => p.state === 'Confirmado').length} transac+Âº+Ães`} /><Metric label="Pendente" value={money(payments.filter(p => p.state === 'Pendente').reduce((s, p) => s + p.amount, 0))} note={`${payments.filter(p => p.state === 'Pendente').length} transac+Âº+Ães`} /><Metric label="Em atraso" value={money(payments.filter(p => p.state === 'Em atraso').reduce((s, p) => s + p.amount, 0))} note={`${payments.filter(p => p.state === 'Em atraso').length} cliente(s)`} negative /><Metric label="Cancelado" value={money(payments.filter(p => p.state === 'Cancelado').reduce((s, p) => s + p.amount, 0))} note={`${payments.filter(p => p.state === 'Cancelado').length} transac+Âº+Ães`} negative /></div>
  <div style={{ display: 'flex', gap: '.5rem', marginBottom: '.8rem', flexWrap: 'wrap' }}>
    <input className="input" placeholder="Pesquisar cliente ou ID..." value={search} onChange={e => setSearch(e.target.value)} style={{ flex: 1, minWidth: '150px' }} />
    <input className="input" type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} style={{ width: '140px' }} />
    <input className="input" type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} style={{ width: '140px' }} />
    {(search || dateFrom || dateTo) && <button className="btn-secondary" onClick={() => { setSearch(''); setDateFrom(''); setDateTo(''); }}><RefreshCw size={12} /> Limpar</button>}
  </div>
  <Section title="Movimentos recentes" note={`${visible.length} transac+Âº+Ães`} action={<select className="select" value={filter} onChange={e => setFilter(e.target.value)} data-testid="select-payment-status"><option>Todas</option><option>Confirmado</option><option>Pendente</option><option>Em atraso</option><option>Cancelado</option><option>Expirado</option><option>Reembolsado</option></select>}><div className="table-wrap"><table className="data-table"><thead><tr><th>Transac+Âº+Ãºo</th><th>Cliente</th><th>M+Â®todo</th><th>Estado</th><th>Montante</th><th>Data</th><th /></tr></thead><tbody>{visible.map(p => <tr key={p.id}><td className="mono" style={{ fontSize: '.67rem' }} title={p.id}>{p.id.length > 14 ? p.id.slice(0, 14) + 'Ã”Ã‡Âª' : p.id}</td><td><div style={{ fontWeight: 700 }}>{p.customer}</div>{p.customerPhone && <div style={{ fontSize: '.65rem', color: 'hsl(var(--muted-foreground))' }}>{p.customerPhone}</div>}</td><td>{p.methodLabel}</td><td><Status tone={p.state === 'Confirmado' ? 'good' : p.state === 'Pendente' ? 'pending' : p.state === 'Cancelado' ? 'danger' : p.state === 'Em atraso' ? 'danger' : p.state === 'Expirado' ? 'danger' : 'warn'}>{p.state}</Status></td><td className="mono" style={{ fontSize: '.68rem' }}>{money(p.amount)}</td><td style={{ color: 'hsl(var(--muted-foreground))', whiteSpace: 'nowrap' }}>{p.dateFmt}</td><td>{p.state === 'Confirmado' && <span className="text-good" style={{ fontSize: '.7rem', display: 'inline-flex', gap: '.3rem', alignItems: 'center' }}><CheckCircle2 size={13} /> Conciliado</span>}</td><td><button className="btn-quiet" onClick={() => setSelected(p)} aria-label="Ver detalhes da transa+Âº+Ãºo"><Eye size={14} /></button></td></tr>)}</tbody></table></div></Section>{selected && <PaymentDetailModal payment={selected} onClose={() => setSelected(null)} />}
  {chargeOpen && <div className="modal-backdrop" onClick={() => setChargeOpen(false)}><div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '420px', padding: '1.2rem' }}>
    <h3 style={{ marginBottom: '.2rem' }}>Nova cobran+Âºa</h3>
    <div className="section-note" style={{ marginBottom: '1rem' }}>Regista pendente e gera o link de pagamento (o m+Â®todo escolhe-se na p+Ã­gina).</div>
    <div className="fila-dupla">
      <div style={{ flex: 1 }}><label className="form-label">Montante (Kz) *</label>
      <input className="input" type="number" min="1" value={cAmount} onChange={e => { setCAmount(e.target.value); if (cPromoRes) setCPromoRes(null); }} placeholder="100" /></div>
      <div style={{ flex: 1 }}><label className="form-label">Pagamento</label>
      <div style={{ fontSize: '.78rem', fontWeight: 600, padding: '.55rem 0' }}>Multicaixa na p+Ã­gina</div></div>
    </div>
    <div style={{ marginTop: '.6rem' }}><label className="form-label">C+Â¦digo promocional</label>
    <div style={{ display: 'flex', gap: '.4rem' }}>
      <input className="input mono" value={cPromo} onChange={e => { setCPromo(e.target.value.toUpperCase()); setCPromoRes(null); }} onBlur={validarPromo} onKeyDown={e => { if (e.key === 'Enter') validarPromo(); }} placeholder="FIT-XXXXXXXX" maxLength={50} style={{ flex: 1, textTransform: 'uppercase' }} data-testid="input-promo-charge" />
      <button className="btn-secondary" onClick={validarPromo} disabled={cPromoCheck || !cPromo.trim()}>{cPromoCheck ? 'Ã”Ã‡Âª' : 'Aplicar'}</button>
    </div>
    {cPromoRes && <div style={{ fontSize: '.72rem', marginTop: '.3rem', color: cPromoRes.valid ? 'hsl(142 60% 40%)' : 'hsl(0 70% 50%)' }}>
      {cPromoRes.valid ? `Desconto ${money(cPromoRes.discount ?? 0)} -Ã€ total a cobrar ${money(cPromoRes.final ?? 0)}` : cPromoRes.reason}
    </div>}</div>
    <div style={{ marginTop: '.6rem' }}><label className="form-label">Telefone *</label>
    <input className="input" value={cPhone} onChange={e => setCPhone(e.target.value)} placeholder="9XXXXXXXX" style={{ width: '100%' }} /></div>
    <div style={{ marginTop: '.6rem' }}><label className="form-label">Aluno (preenche nome, email e telefone)</label>
    <input className="input" value={cAlunoBusca} onChange={e => setCAlunoBusca(e.target.value)} placeholder="Pesquisar alunoÃ”Ã‡Âª" style={{ width: '100%', marginBottom: '.35rem' }} />
    <select className="select" value="" onChange={e => { if (e.target.value) pickAluno(e.target.value); e.target.value = ''; }} style={{ width: '100%' }}>
      <option value="">Selecionar alunoÃ”Ã‡Âª ({cAlunos.length})</option>
      {cAlunos.filter(a => { const q = cAlunoBusca.trim().toLowerCase(); if (!q) return true; return (a.name || '').toLowerCase().includes(q) || (a.email || '').toLowerCase().includes(q) || (a.phone || '').includes(q); }).slice(0, 150).map(a => <option key={a.id} value={a.id}>{a.name}{a.phone ? ` -Ã€ ${a.phone}` : ''}</option>)}
    </select></div>
    <div className="fila-dupla" style={{ marginTop: '.6rem' }}>
      <div style={{ flex: 1 }}><label className="form-label">Nome (p/ SamoraFit Workout)</label>
      <input className="input" value={cName} onChange={e => setCName(e.target.value)} placeholder="Nome do aluno" style={{ width: '100%' }} /></div>
      <div style={{ flex: 1 }}><label className="form-label">Email (p/ SamoraFit Workout)</label>
      <input className="input" type="email" value={cEmail} onChange={e => setCEmail(e.target.value)} placeholder="aluno@email.com" style={{ width: '100%' }} /></div>
    </div>
    <div style={{ marginTop: '.6rem' }}><label className="form-label">Conte+Â¦do (SamoraFit Workout) *</label>
    <select className="select" value={cProduto} onChange={e => pickProduto(e.target.value)} style={{ width: '100%' }}>
      {cEntregas.length === 0 && <option value="">A carregarÃ”Ã‡Âª</option>}
      {cEntregas.map(o => <option key={o.id} value={o.id}>{o.nome}{o.preco ? ` Ã”Ã‡Ã¶ ${o.preco} Kz` : ''}</option>)}
    </select></div>
    <div style={{ marginTop: '.6rem' }}><label className="form-label">Descri+Âº+Ãºo</label>
    <input className="input" value={cDesc} onChange={e => setCDesc(e.target.value)} placeholder="Ex: Mensalidade Setembro" style={{ width: '100%' }} /></div>
    {cMsg && <div style={{ fontSize: '.75rem', marginTop: '.6rem' }}>{cMsg}</div>}
    {cLink && <div style={{ marginTop: '.6rem', padding: '.7rem', background: '#f4f4f5', borderRadius: '8px' }}>
      <div style={{ fontSize: '.75rem', fontWeight: 700, marginBottom: '.4rem' }}>Link de pagamento</div>
      <div style={{ display: 'flex', gap: '.4rem' }}>
        <a href={cLink} target="_blank" rel="noopener noreferrer" className="btn-primary" style={{ flex: 1, textAlign: 'center', textDecoration: 'none' }}>Abrir</a>
        <button className="btn-secondary" style={{ flex: 1 }} onClick={() => { try { navigator.clipboard.writeText(cLink); setCMsg('Link copiado.'); } catch { setCMsg(cLink); } }}>Copiar</button>
      </div>
    </div>}
    <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem' }}>
      <button className="btn-secondary" onClick={() => { setChargeOpen(false); setCLink(null); setCMsg(''); }} style={{ flex: 1 }}>Fechar</button>
      <button className="btn-primary" onClick={createCharge} disabled={charging} style={{ flex: 1 }}><Check size={14} /> {charging ? 'A gerarÃ”Ã‡Âª' : 'Gerar'}</button>
    </div>
  </div></div>}</>;
}

const INTEGRATION_DEFAULTS: { name: string; desc: string; icon: typeof BriefcaseBusiness }[] = [
  { name: 'OVG', desc: 'Virtual Gym -Ã€ S+Â¦cios e acessos', icon: BriefcaseBusiness },
  { name: 'Pay4All', desc: 'Pagamentos e reconcilia+Âº+Ãºo', icon: CreditCard },
  { name: 'SamoraFit Workout', desc: 'Acessos e +Ã­rea de membros', icon: KeyRound },
  { name: 'WhatsApp', desc: 'SamoraFit -Ã€ Conversas comerciais', icon: LifeBuoy },
  { name: 'Website', desc: 'Formul+Ã­rios e canais digitais', icon: Link2 },
];
function IntegrationsPage() {
  const { data } = useListIntegrations(REFETCH_5_MIN());
  const ovgSync = useOVGSyncStatus();
  const ovgHealth = useOVGHealth();
  const syncNowMut = useOVGSyncNow();
  const cademiHealth = useCademiHealth();
  const cademiSyncMut = useCademiSync();
  const payHealth = usePay4AllHealth();
  const apiIntegrations = data?.data ?? [];
  const ovgSyncData = ovgSync.data?.data;
  const ovgHealthData = ovgHealth.data?.data;
  const cademiHealthData = cademiHealth.data;
  const payHealthData = payHealth.data?.data;
  const [configName, setConfigName] = useState<string | null>(null);
  
  const items = useMemo(() => {
    const applyCademi = (list: any[]) => list.map(item => {
      if (!['cademi', 'samorafit workout'].includes(String(item.name ?? '').toLowerCase())) return item;
      if (!cademiHealthData) return { ...item, name: 'SamoraFit Workout' };
      return {
        ...item,
        name: 'SamoraFit Workout',
        state: cademiHealthData.connected ? 'Operacional' : 'Erro',
        sync: cademiHealthData.connected ? 'Ligado' : 'Falha',
        volume: cademiHealthData.connected ? `${cademiHealthData.products ?? 0} produtos` : (cademiHealthData.message || 'N+Ãºo configurado'),
        isCademi: true,
        cademi: cademiHealthData,
      };
    });
    if (apiIntegrations.length > 0) {
      const iconMap: Record<string, typeof BriefcaseBusiness> = { OVG: BriefcaseBusiness, Pay4All: CreditCard, 'SamoraFit Workout': KeyRound, WhatsApp: LifeBuoy, Website: Link2 };
      return applyCademi(apiIntegrations.map(ig => {
        const igName = String(ig.name ?? '');
        const key = igName.toLowerCase();
        const isOVG = key === 'ovg';
        const isPay = key === 'pay4all';
        const syncInfo = isOVG && ovgSyncData ? ovgSyncData : null;
        const healthInfo = isOVG && ovgHealthData ? ovgHealthData : null;
        // Pay4All mostra o estado REAL da +Ã«-kwanza (ex. 401): problema vis+Â¡vel no cart+Ãºo.
        const payOk = isPay && payHealthData ? payHealthData.connected : null;

        return {
          name: isOVG ? 'OVG' : igName,
          desc: INTEGRATION_DESC[key] ?? (isOVG ? 'Virtual Gym -Ã€ S+Â¦cios e acessos' : igName),
          icon: iconMap[isOVG ? 'OVG' : igName] ?? iconMap[Object.keys(iconMap).find(k => k.toLowerCase() === key) ?? ''] ?? Link2,
          state: healthInfo ? (healthInfo.connected ? 'Operacional' : 'Erro') : (payOk === false ? 'Erro' : (ig.status === 'operacional' ? 'Operacional' : ig.status === 'atencao' ? 'Aten+Âº+Ãºo' : ig.status === 'erro' ? 'Erro' : 'Inativo')),
          sync: syncInfo ? (syncInfo.isSyncing ? 'A sincronizarÃ”Ã‡Âª' : (syncInfo.lastSync ? `h+Ã­ ${Math.round((Date.now() - new Date(syncInfo.lastSync.timestamp).getTime()) / 60000)} min` : 'Nunca')) : fmtRel(ig.lastSyncAt),
          volume: syncInfo ? (syncInfo.lastSync ? `${syncInfo.lastSync.created} criados, ${syncInfo.lastSync.updated} actualizados` : 'Aguardando primeira sincroniza+Âº+Ãºo') : (ig.errorCount ? `${ig.errorCount} erros` : ''),
          isOVG,
          syncInfo,
          isPay,
          pay: isPay ? payHealthData : null,
        };
      }));
    }
    return applyCademi(INTEGRATION_DEFAULTS.map(ig => ({
      ...ig,
      icon: ig.icon,
      state: 'Inativo',
      sync: 'Nunca',
      volume: 'Aguardando configura+Âº+Ãºo',
      isOVG: ig.name === 'OVG',
      syncInfo: null,
    })));
  }, [apiIntegrations, ovgSyncData, ovgHealthData, cademiHealthData, payHealthData]);
  
  return <><PageHeader eyebrow="Ecossistema -Ã€ Conectividade" title="Integra+Âº+Ães" subtitle="Estado dos canais que alimentam a opera+Âº+Ãºo." action={<button className="btn-secondary" onClick={() => syncNowMut.mutate()} disabled={syncNowMut.isPending || ovgSyncData?.isSyncing}><RefreshCw size={14} className={syncNowMut.isPending || ovgSyncData?.isSyncing ? 'animate-spin' : ''} /> {syncNowMut.isPending || ovgSyncData?.isSyncing ? 'A sincronizarÃ”Ã‡Âª' : 'Sincronizar tudo'}</button>} /><div className="grid-2">{items.map(({ name, desc, icon: I, state, sync, volume, isOVG, syncInfo, isCademi, cademi, isPay, pay }) => <div className="card" key={name} style={{ padding: '1rem' }}><div style={{ display: 'flex', gap: '.7rem', alignItems: 'flex-start' }}><div style={{ width: 37, height: 37, borderRadius: 9, display: 'grid', placeItems: 'center', background: 'hsl(var(--secondary))', color: 'hsl(var(--primary))' }}><I size={17} /></div><div style={{ flex: 1 }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem' }}><div><div style={{ fontWeight: 700, fontSize: '.85rem' }}>{name}</div><div className="section-note">{desc}</div></div><Status tone={state === 'Operacional' ? 'good' : 'warn'}>{state}</Status></div><div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem', fontSize: '.67rem', color: 'hsl(var(--muted-foreground))' }}><span><Clock3 size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />{syncInfo?.isSyncing ? <span style={{ color: 'hsl(var(--accent))' }}>A sincronizar...</span> : `Sincronizado ${sync}`}</span><span>{volume}</span></div>{isOVG && <div style={{ marginTop: '.5rem', fontSize: '.65rem', color: 'hsl(var(--muted-foreground))' }}>{ovgHealthData ? (ovgHealthData.connected ? `Ã”Â£Ã´ ${ovgHealthData.message}` : `Ã”Â£Ã¹ ${ovgHealthData.message}`) : 'A verificarÃ”Ã‡Âª'}</div>}{isCademi && <div style={{ marginTop: '.5rem', fontSize: '.65rem', color: 'hsl(var(--muted-foreground))' }}>{cademi ? (cademi.connected ? `SamoraFit Workout OK -Ã€ ${cademi.products ?? 0} produtos` : cademi.message) : 'A verificarÃ”Ã‡Âª'}</div>}{isPay && <div style={{ marginTop: '.5rem', fontSize: '.65rem', color: 'hsl(var(--muted-foreground))' }}>{pay ? (pay.connected ? `Ã”Â£Ã´ ${pay.message}` : `Ã”Â£Ã¹ ${pay.message}`) : 'A verificarÃ”Ã‡Âª'}</div>}<div style={{ display: 'flex', gap: '.45rem', marginTop: '.75rem' }}>{(isOVG || isCademi) && <button className="btn-secondary" onClick={() => isOVG ? syncNowMut.mutate() : cademiSyncMut.mutate()} disabled={syncNowMut.isPending || syncInfo?.isSyncing || cademiSyncMut.isPending}><RefreshCw size={13} className={syncNowMut.isPending || syncInfo?.isSyncing || cademiSyncMut.isPending ? 'animate-spin' : ''} /> {isOVG ? (syncInfo?.isSyncing ? 'A sincronizarÃ”Ã‡Âª' : 'Sincronizar') : (cademiSyncMut.isPending ? 'A sincronizarÃ”Ã‡Âª' : 'Sincronizar')}</button>}<button className="btn-quiet" onClick={() => setConfigName(name)}>Configurar <ChevronRight size={13} /></button></div></div></div></div>)}</div>{configName && <IntegrationConfigModal name={configName} onClose={() => setConfigName(null)} />}<Section title="Actividade de sincroniza+Âº+Ãºo" note="Eventos mais recentes"><MiniList items={[...(ovgSyncData?.lastSync ? [`OVG -Ã€ ${ovgSyncData.lastSync.created} criados, ${ovgSyncData.lastSync.updated} actualizados -Ã€ agora`] : []), 'Pay4All -Ã€ 86 transac+Âº+Ães importadas -Ã€ h+Ã­ 4 min', 'Website -Ã€ 12 leads recebidos -Ã€ h+Ã­ 8 min', 'SamoraFit Workout -Ã€ 2 acessos pendentes -Ã€ h+Ã­ 17 min']} /></Section></>;
}

// Cat+Ã­logo de conte+Â¦dos do SamoraFit Workout: s+Â¦ os planos de dura+Âº+Ãºo, em ordem
// crescente de meses (1, 3, 6 e 12). A Cademi devolve tamb+Â®m produtos que n+Ãºo s+Ãºo
// planos Ã”Ã‡Ã¶ "Time Filmes" e o "SamoraFit Workout" gen+Â®rico com pre+Âºo de 100 Ã”Ã‡Ã¶ e ficavam
// na lista de pre+Âºos e no seletor de cobran+Âºa a trocar com os planos. Entram aqui os
// quatro, pela ordem crescente; o resto sai do ecr+Ãº.
// A dura+Âº+Ãºo l+Â¬-se do slug e do nome porque a Cademi escreve de formas diferentes:
// "samorafit-workout-1-mes" e "SamoraFit Workout- 1 M+Â¬s". Por isso comparamos apenas o
// n+Â¦mero seguido de "mes", com qualquer separador pelo caminho e sem acentos.
const DURACAO_WORKOUT: Array<[RegExp, number]> = [
  [/(^|\D)1(\D*)mes(es)?\b/, 1],
  [/(^|\D)3(\D*)mes(es)?\b/, 3],
  [/(^|\D)6(\D*)mes(es)?\b/, 6],
  [/(^|\D)12(\D*)mes(es)?\b/, 12],
];
const ordemWorkout = (o: { id: string; nome?: string }) => {
  const alvo = `${o.id} ${o.nome ?? ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (!/samora?fit[-\s]?workout/.test(alvo)) return -1;
  return DURACAO_WORKOUT.find(([re]) => re.test(alvo))?.[1] ?? -1;
};
const catalogoWorkout = <T extends { id: string; nome?: string }>(lista: T[]): T[] =>
  lista.filter((o) => ordemWorkout(o) >= 0).sort((a, b) => ordemWorkout(a) - ordemWorkout(b));

function AcademiaPage() {
  const apiBase = import.meta.env.VITE_API_URL || '';
  const [products, setProducts] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any>(null);
  const [detail, setDetail] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');
  const [cobr, setCobr] = useState<any[]>([]);
  const [cobFilter, setCobFilter] = useState('Todos');
  const [cademiView, setCademiView] = useState<'pagamentos' | 'alunos'>('pagamentos');
// Produto de entrega na Cademi: um dos planos de dura+Âº+Ãºo, nunca o produto gen+Â®rico
// de 100 Kz (que saiu do cat+Ã­logo). A entrega segue o plano que o cliente comprou
// (`cademi_produto` no metadata do pagamento); este valor +Â® a reserva para os
// pagamentos que n+Ãºo trazem produto.
const [produtoEntrega, setProdutoEntrega] = useState('');
  const [entregasArr, setEntregasArr] = useState<Array<{ id: string; nome: string; preco?: number }>>([]);
  const [entregasCarregadas, setEntregasCarregadas] = useState(false);
  const [cfgMsg, setCfgMsg] = useState('');
  const [savingCfg, setSavingCfg] = useState(false);

  const fetchCfg = async () => {
    try {
      // Entregas reais (do endpoint): cada uma com o seu campo de pre+Âºo.
      try {
        const e: any = await fetch(`${apiBase}/api/v1/cademi/entregas`, { headers: authHeaders() }).then(r => r.json());
        // S+Â¦ os quatro planos de dura+Âº+Ãºo, por ordem crescente de meses (catalogoWorkout).
        const list = catalogoWorkout(Array.isArray(e.data) ? e.data : []);
        setEntregasArr(list.map((o: any) => ({ id: o.id, nome: o.nome || o.id, ...(o.preco ? { preco: Number(o.preco) } : {}) })));
        // Entrega guardada: se j+Ã­ for um plano da lista mant+Â®m-se; se for o produto
        // gen+Â®rico (ou qualquer coisa fora do cat+Ã­logo) passa ao primeiro plano, para
        // a entrega deixar de recair no "SamoraFit Workout" de 100 Kz.
        try {
          const s: any = await fetch(`${apiBase}/api/v1/settings`, { headers: authHeaders() }).then(r => r.json());
          const guardado = String(s?.data?.cademi_produto_id || '').trim();
          const ePlanos = list.map((o: any) => String(o.id));
          setProdutoEntrega(ePlanos.includes(guardado) ? guardado : (ePlanos[0] || ''));
        } catch {}
      } catch {}
      setEntregasCarregadas(true);
    } catch {}
  };

  const saveCfg = async () => {
    setSavingCfg(true); setCfgMsg('');
    // Guardar reescreve a lista de conte+Â¦dos: sem cat+Ã­logo lido n+Ãºo se apaga nada.
    if (!entregasCarregadas || entregasArr.length === 0) {
      setCfgMsg('Nada para guardar: nenhum conte+Â¦do de SamoraFit Workout foi lido.');
      setSavingCfg(false); return;
    }
    // Sem entrega definida n+Ãºo se guarda: a entrega em Cademi tem de ser um plano.
    if (!produtoEntrega || !entregasArr.some(o => o.id === produtoEntrega)) {
      setCfgMsg('Escolhe o plano que a Cademi entrega por omiss+Ãºo.');
      setSavingCfg(false); return;
    }
    try {
      const res = await fetch(`${apiBase}/api/v1/settings`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ settings: { cademi_produto_id: produtoEntrega, cademi_auto_delivery: '1', cademi_entregas: JSON.stringify(entregasArr) } }),
      });
      if (!res.ok) throw new Error('Falha a guardar');
      setCfgMsg('Configura+Âº+Ãºo guardada. Pagamentos confirmados passam a libertar acesso.');
    } catch (e: any) { setCfgMsg('Erro: ' + e.message); }
    setSavingCfg(false);
  };

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [p, u, c] = await Promise.all([
        fetch(`${apiBase}/api/v1/cademi/products`, { headers: authHeaders() }).then(r => r.json()),
        fetch(`${apiBase}/api/v1/cademi/users`, { headers: authHeaders() }).then(r => r.json()),
        fetch(`${apiBase}/api/v1/cademi/alunos-cobranca`, { headers: authHeaders() }).then(r => r.json()).catch(() => ({ data: [] })),
      ]);
      setProducts(p.data || []);
      setStudents(u.data || []);
      setCobr(c.data || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { fetchAll(); fetchCfg(); }, []);

  const openStudent = async (s: any) => {
    setSelected(s);
    setDetail(null);
    setLoadingDetail(true);
    try {
      const a: any = await fetch(`${apiBase}/api/v1/cademi/users/${s.id}/access`, { headers: authHeaders() }).then(r => r.json());
      const acessos = a.data?.acesso || [];
    const withProgress = await Promise.all(acessos.map(async (ac: any) => {
      try {
        const pr: any = await fetch(`${apiBase}/api/v1/cademi/users/${s.id}/progress/${ac.produto.id}`, { headers: authHeaders() }).then(r => r.json());
        // Total de aulas do curso (o progresso s+Â¦ traz completas/assistidas)
        let totalAulas: number | null = null;
        try {
          const ls: any = await fetch(`${apiBase}/api/v1/cademi/products/${ac.produto.id}/lessons`, { headers: authHeaders() }).then(r => r.json());
          if (typeof ls.total === 'number') totalAulas = ls.total;
        } catch {}
        return { ...ac, progresso: pr.data || null, totalAulas };
      } catch { return { ...ac, progresso: null, totalAulas: null }; }
    }));
      setDetail({ ...a.data, acesso: withProgress });
    } catch (e) { console.error(e); }
    setLoadingDetail(false);
  };

  const sync = async () => {
    setSyncing(true);
    setSyncMsg('');
    try {
      const r: any = await fetch(`${apiBase}/api/v1/cademi/sync`, { method: 'POST', headers: authHeaders() }).then(r => r.json());
      setSyncMsg(`${r.matched ?? 0} alunos ligados de ${r.cademiUsers ?? 0} no SamoraFit Workout`);
    } catch (e: any) { setSyncMsg('Erro: ' + e.message); }
    setSyncing(false);
  };

  const visible = students.filter(s => !search || (s.nome || '').toLowerCase().includes(search.toLowerCase()) || (s.email || '').toLowerCase().includes(search.toLowerCase()));
  const fmtD = (d: string | null) => { if (!d) return 'Ã”Ã‡Ã¶'; try { return new Date(d).toLocaleDateString('pt-AO', { day: '2-digit', month: 'short', year: 'numeric' }); } catch { return d; } };

  return <><PageHeader eyebrow="Ecossistema -Ã€ Forma+Âº+Ãºo" title="SamoraFit Workout" subtitle="Cursos e alunos da plataforma SamoraFit Workout." action={<div className="page-actions" style={{ display: 'flex', gap: '.5rem' }}><button className="btn-secondary" onClick={fetchAll}><RefreshCw size={14} /> Atualizar</button><button className="btn-primary" onClick={sync} disabled={syncing}><RefreshCw size={14} className={syncing ? 'animate-spin' : ''} /> {syncing ? 'A sincronizarÃ”Ã‡Âª' : 'Sincronizar'}</button></div>} />
  {syncMsg && <div className="card" style={{ padding: '.7rem 1rem', marginBottom: '.8rem', fontSize: '.78rem' }}>{syncMsg}</div>}
  <Section title="Acesso autom+Ã­tico" note="Ao confirmar pagamento, liberta o curso no SamoraFit Workout">
    <div className="grid-2">
      {/* Entrega por omiss+Ãºo oculta (o sistema exige sempre produto): usa-se o
          primeiro plano em sil+Â¬ncio para os raros pagamentos sem produto. */}
      <div><label className="form-label">Envio autom+Ã­tico</label>
      <div style={{ padding: '.55rem .7rem' }}><Status tone="good">Ligado</Status></div></div>
    </div>
    <div style={{ marginTop: '.6rem' }}><label className="form-label">Pre+Âºos por conte+Â¦do (Kz)</label>
    <div style={{ display: 'grid', gap: '.45rem' }}>
      {entregasArr.length === 0 && <div className="section-note">{entregasCarregadas ? 'Nenhum plano de SamoraFit Workout encontrado na Cademi.' : 'A carregar entregasÃ”Ã‡Âª'}</div>}
      {entregasArr.map(o => <div key={o.id} style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
        <div style={{ flex: 1, fontSize: '.78rem', fontWeight: 600 }}>{o.nome}<div className="mono" style={{ fontSize: '.62rem', color: 'hsl(var(--muted-foreground))', fontWeight: 400 }}>{o.id}</div></div>
        <input className="input" type="number" min="0" value={o.preco ?? ''} onChange={e => setEntregasArr(entregasArr.map(x => x.id === o.id ? { ...x, preco: e.target.value === '' ? undefined : Number(e.target.value) } : x))} placeholder="Pre+Âºo" style={{ width: '130px' }} />
      </div>)}
    </div></div>
    {cfgMsg && <div style={{ fontSize: '.75rem', marginTop: '.6rem' }}>{cfgMsg}</div>}
    <div style={{ display: 'flex', marginTop: '.8rem' }}><button className="btn-primary" onClick={saveCfg} disabled={savingCfg} style={{ flex: 1 }}><Check size={14} /> {savingCfg ? 'A guardarÃ”Ã‡Âª' : 'Guardar'}</button></div>
  </Section>
  {loading ? <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>A carregar dados do SamoraFit WorkoutÃ”Ã‡Âª</div> : <>
    {/* Sec+Âº+Ãºo "Cursos" oculta por decis+Ãºo de opera+Âº+Ãºo (produtos geridos na Cademi). */}
    <div style={{ display: 'flex', gap: '.5rem', marginBottom: '.8rem', marginTop: '.8rem' }}>
      <input className="input" placeholder="Pesquisar aluno por nome ou email..." value={search} onChange={e => setSearch(e.target.value)} style={{ flex: 1, minWidth: 0 }} />
    </div>
    <div style={{ display: 'flex', gap: '.5rem', marginBottom: '.8rem' }}>
      <button className={cademiView === 'pagamentos' ? 'btn-primary' : 'btn-secondary'} onClick={() => setCademiView('pagamentos')} style={{ flex: 1 }}>Ver pagamentos</button>
      <button className={cademiView === 'alunos' ? 'btn-primary' : 'btn-secondary'} onClick={() => setCademiView('alunos')} style={{ flex: 1 }}>Ver alunos</button>
    </div>
    {cademiView === 'pagamentos' && <Section title="Controlo de pagamentos" note={`${cobr.filter(s => cobFilter === 'Todos' || (cobFilter === 'Pendente' ? s.estado === 'pendente' : cobFilter === 'Em dia' ? s.estado === 'em_dia' : s.estado === 'sem_registo')).length} alunos`} action={<select className="select" value={cobFilter} onChange={e => setCobFilter(e.target.value)}><option>Todos</option><option>Pendente</option><option>Em dia</option><option>Sem registo</option></select>}>
      <div className="table-wrap sticky-first"><table className="data-table"><thead><tr><th>Aluno</th><th>Pagos</th><th>Total pago</th><th>Pendentes</th><th>+Ãœltimo</th><th>Estado</th></tr></thead>
      <tbody>{cobr.filter(s => cobFilter === 'Todos' || (cobFilter === 'Pendente' ? s.estado === 'pendente' : cobFilter === 'Em dia' ? s.estado === 'em_dia' : s.estado === 'sem_registo')).map(s => <tr key={s.cademi_id}><td style={{ fontWeight: 700 }}>{s.nome}<div style={{ fontSize: '.65rem', color: 'hsl(var(--muted-foreground))', fontWeight: 400 }}>{s.email}</div></td><td>{s.pagos}</td><td className="mono">{money(s.total_pago)}</td><td>{s.pendentes}</td><td style={{ fontSize: '.68rem' }}>{s.ultimo ? `${s.ultimo.status} -Ã€ ${money(s.ultimo.valor)}` : 'Ã”Ã‡Ã¶'}</td><td><Status tone={s.estado === 'em_dia' ? 'good' : s.estado === 'pendente' ? 'pending' : 'warn'}>{s.estado === 'em_dia' ? 'Em dia' : s.estado === 'pendente' ? 'Pendente' : 'Sem registo'}</Status></td><td><button className="btn-quiet" onClick={() => { const f = students.find((x: any) => x.id === s.cademi_id) || { id: s.cademi_id, nome: s.nome, email: s.email }; openStudent(f); }} title="Ver detalhes do aluno" aria-label="Ver detalhes do aluno"><Eye size={14} /></button></td></tr>)}</tbody></table></div>
    </Section>}
    {cademiView === 'alunos' && <Section title="Alunos" note={`${visible.length} de ${students.length}`}>
      <div className="table-wrap sticky-first"><table className="data-table"><thead><tr><th>Aluno</th><th>Email</th><th>Telem+Â¦vel</th><th>+Ãœltimo acesso</th><th /></tr></thead>
      <tbody>{visible.map(s => <tr key={s.id}><td style={{ fontWeight: 700 }}>{s.nome}</td><td>{s.email}</td><td>{s.celular || 'Ã”Ã‡Ã¶'}</td><td>{s.ultimo_acesso_em ? fmtD(s.ultimo_acesso_em) : 'Nunca'}</td><td><button className="btn-quiet" onClick={() => openStudent(s)} title="Ver acessos e progresso" aria-label="Ver acessos e progresso"><ChevronRight size={14} /></button></td></tr>)}</tbody></table></div>
    </Section>}
  </>}
  {selected && <div className="modal-backdrop" onClick={() => setSelected(null)}><div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '520px', padding: '1.2rem' }}>
    <h3 style={{ marginBottom: '.2rem' }}>{selected.nome}</h3>
    <div className="section-note" style={{ marginBottom: '1rem' }}>{selected.email}</div>
    {loadingDetail ? <div style={{ padding: '1.5rem', textAlign: 'center' }}>A carregar acessosÃ”Ã‡Âª</div> :
    (detail?.acesso?.length > 0 ? detail.acesso.map((ac: any, i: number) => {
      const pct = parseFloat(String(ac.progresso?.total || '0').replace('%', '')) || 0;
      return <div key={i} className="card" style={{ boxShadow: 'none', background: 'hsl(var(--secondary) / .6)', padding: '.8rem', marginBottom: '.6rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '.5rem' }}><strong style={{ fontSize: '.82rem', minWidth: 0 }}>{ac.produto?.nome}</strong><Status tone={ac.encerrado ? 'warn' : 'good'}>{ac.encerrado ? 'Encerrado' : (ac.duracao_tipo === 'vitalicio' ? 'Vital+Â¡cio' : 'Ativo')}</Status></div>
        <div style={{ fontSize: '.7rem', color: 'hsl(var(--muted-foreground))', marginTop: '.3rem' }}>In+Â¡cio: {fmtD(ac.comecou_em)}{ac.encerra_em ? ` -Ã€ Fim: ${fmtD(ac.encerra_em)}` : ''}</div>
        {ac.progresso && <div style={{ marginTop: '.5rem' }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.7rem' }}><span>Progresso</span><strong>{ac.progresso.total}</strong></div><div style={{ height: 6, borderRadius: 3, background: 'hsl(var(--muted))', marginTop: '.25rem' }}><div style={{ width: `${Math.min(pct, 100)}%`, height: '100%', borderRadius: 3, background: 'hsl(var(--accent))' }} /></div><div style={{ fontSize: '.68rem', color: 'hsl(var(--muted-foreground))', marginTop: '.25rem' }}>{ac.progresso.completas ?? 0} de {ac.totalAulas ?? '?'} aulas completas -Ã€ {ac.progresso.assistidas ?? 0} assistidas</div></div>}
      </div>;
    }) : <div style={{ padding: '1rem', textAlign: 'center', color: 'hsl(var(--muted-foreground))' }}>Sem acessos a cursos</div>)}
    <div style={{ display: 'flex', marginTop: '.5rem' }}><button className="btn-secondary" onClick={() => setSelected(null)} style={{ flex: 1 }}>Fechar</button></div>
  </div></div>}
  </>;
}

const INTEGRATION_CONFIG_FIELDS: Record<string, Array<{ key: string; label: string; type?: string; placeholder?: string }>> = {
  OVG: [
    { key: 'ovg_api_url', label: 'URL da API', placeholder: 'https://...' },
    { key: 'ovg_username', label: 'Utilizador' },
    { key: 'ovg_password', label: 'Password', type: 'password' },
    { key: 'ovg_club_code', label: 'C+Â¦digo do clube', placeholder: 'LUA' },
  ],
  'SamoraFit Workout': [
    { key: 'cademi_api_url', label: 'URL da API', placeholder: 'https://...' },
    { key: 'cademi_api_key', label: 'Chave de API', type: 'password' },
  ],
  Pay4All: [
    { key: 'ekwanza_client_id', label: 'Client ID' },
    { key: 'ekwanza_client_secret', label: 'Client Secret', type: 'password' },
    { key: 'ekwanza_resource', label: 'Resource' },
  ],
};

const INTEGRATION_HEALTH_URL: Record<string, string> = {
  OVG: '/api/v1/ovg/health',
  'SamoraFit Workout': '/api/v1/cademi/health',
  Pay4All: '/api/v1/pay4all/health',
};

function IntegrationConfigModal({ name, onClose }: { name: string; onClose: () => void }) {
  const { data: settingsData } = useGetSettings();
  const saveMut = useSaveSettings();
  const fields = INTEGRATION_CONFIG_FIELDS[name] || [];
  const [form, setForm] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testMsg, setTestMsg] = useState('');
  const [saveMsg, setSaveMsg] = useState('');

  useEffect(() => {
    if (!loaded && settingsData?.data) {
      const init: Record<string, string> = {};
      fields.forEach(f => {
        const v = (settingsData.data as any)[f.key];
        init[f.key] = typeof v === 'boolean' ? '' : (v || '');
      });
      setForm(init);
      setLoaded(true);
    }
  }, [settingsData, loaded, name]);

  const test = async () => {
    const url = INTEGRATION_HEALTH_URL[name];
    if (!url) return;
    setTesting(true);
    setTestMsg('');
    try {
      const token = localStorage.getItem('token');
      const base = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${base}${url}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      const json = await res.json();
      const d = json.data || json;
      setTestMsg((d.connected ? 'OK -Ã€ ' : 'FALHA -Ã€ ') + (d.message || ''));
    } catch (e: any) { setTestMsg('Erro: ' + e.message); }
    setTesting(false);
  };

  const save = () => {
    setSaveMsg('');
    saveMut.mutate(form, {
      onSuccess: () => setSaveMsg('Configura+Âº+Ãºo guardada'),
      onError: (e: any) => setSaveMsg('Erro: ' + (e.message || 'desconhecido')),
    });
  };

  return <div className="modal-backdrop" onClick={onClose}><div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '440px', padding: '1.2rem' }}>
    <h3 style={{ marginBottom: '.2rem' }}>Configurar {name}</h3>
    <div className="section-note" style={{ marginBottom: '1rem' }}>{fields.length > 0 ? 'Se a chave existir no servidor (Render), ela tem prioridade. O que guardares aqui serve de fallback.' : 'Sem op+Âº+Ães configur+Ã­veis de momento.'}</div>
    {fields.map(f => <div key={f.key} style={{ marginBottom: '.6rem' }}><label className="form-label">{f.label}</label>
      <input className="input" type={f.type || 'text'} placeholder={f.type === 'password' ? 'Ã”Ã‡Ã³Ã”Ã‡Ã³Ã”Ã‡Ã³Ã”Ã‡Ã³Ã”Ã‡Ã³Ã”Ã‡Ã³ (guardada Ã”Ã‡Ã¶ vazio mant+Â®m)' : (f.placeholder || '')} value={form[f.key] || ''} onChange={e => setForm({ ...form, [f.key]: e.target.value })} style={{ width: '100%' }} /></div>)}
    {testMsg && <div style={{ fontSize: '.75rem', marginBottom: '.6rem', color: testMsg.startsWith('OK') ? 'hsl(155 41% 35%)' : 'hsl(0 70% 50%)' }}>{testMsg}</div>}
    {saveMsg && <div style={{ fontSize: '.75rem', marginBottom: '.6rem' }}>{saveMsg}</div>}
    <div className="fila-dupla" style={{ marginTop: '.4rem' }}>
      <button className="btn-secondary" onClick={onClose} style={{ flex: 1 }}>Fechar</button>
      {INTEGRATION_HEALTH_URL[name] && <button className="btn-secondary" onClick={test} disabled={testing} style={{ flex: 1 }}>{testing ? 'A testarÃ”Ã‡Âª' : 'Testar liga+Âº+Ãºo'}</button>}
      {fields.length > 0 && <button className="btn-primary" onClick={save} disabled={saveMut.isPending} style={{ flex: 1 }}><Check size={14} /> Guardar</button>}
    </div>
  </div></div>;
}

function AutomationsPage() {
  const { data, refetch } = useListAutomations({ refetchInterval: 300000 });
  const toggleMut = useToggleAutomation();
  const deleteMut = useDeleteAutomation();
  const createMut = useCreateAutomation();
  const [open, setOpen] = useState(false);
  const [fName, setFName] = useState('');
  const [fTrigger, setFTrigger] = useState('pagamento.confirmado');
  const [fAction, setFAction] = useState('send_notification');
  const [fMsg, setFMsg] = useState('');
  const rules = data?.data ?? [];
  const save = () => {
    if (!fName.trim()) { setFMsg('Nome +Â® obrigat+Â¦rio'); return; }
    createMut.mutate({ name: fName.trim(), trigger: fTrigger, action: fAction }, {
      onSuccess: () => { setOpen(false); setFName(''); setFMsg(''); refetch(); },
      onError: (e: any) => setFMsg('Erro: ' + (e.message || 'desconhecido')),
    });
  };
  return <><PageHeader eyebrow="Ecossistema -Ã€ Orquestra+Âº+Ãºo" title="Automa+Âº+Ães" subtitle="Regras orientadas a eventos, com execu+Âº+Ãºo audit+Ã­vel." action={<button className="btn-primary" onClick={() => { setFMsg(''); setOpen(true); }}><Plus size={14} /> Nova automa+Âº+Ãºo</button>} /><Section title="Regras activas" note={`${rules.filter((x: any) => x.active).length} de ${rules.length} activas`}><div style={{ display: 'grid', gap: '.55rem' }}>{rules.map((r: any, i: number) => <div key={r.id} className="card" style={{ boxShadow: 'none', padding: '.8rem', display: 'grid', gridTemplateColumns: '1.1fr 1fr 1fr auto', gap: '.8rem', alignItems: 'center' }}><div style={{ display: 'flex', gap: '.6rem', alignItems: 'center' }}><div style={{ width: 29, height: 29, borderRadius: 7, display: 'grid', placeItems: 'center', background: r.active ? 'hsl(var(--accent) / .25)' : 'hsl(var(--muted))', color: r.active ? 'hsl(38 60% 35%)' : 'hsl(var(--muted-foreground))' }}><Zap size={14} /></div><div><div style={{ fontWeight: 700, fontSize: '.75rem' }}>{r.name}</div><div className="section-note">Regra {String(i + 1).padStart(2, '0')}</div></div></div><div><div className="eyebrow">Quando</div><div style={{ fontSize: '.71rem', marginTop: '.25rem' }}>{r.trigger}</div></div><div><div className="eyebrow">Executar</div><div style={{ fontSize: '.71rem', marginTop: '.25rem' }}>{r.action}</div></div><div style={{ textAlign: 'right' }}><button className="btn-quiet" onClick={() => toggleMut.mutate(r.id)}>{r.active ? <ToggleRight size={18} color="hsl(155 41% 43%)" /> : <ToggleLeft size={18} />} {r.active ? 'Activo' : 'Inactivo'}</button><button className="btn-quiet" onClick={() => { if (confirm('Eliminar automa+Âº+Ãºo?')) deleteMut.mutate(r.id); }}><Trash2 size={14} /></button></div></div>)}</div></Section>
  {open && <div className="modal-backdrop" onClick={() => setOpen(false)}><div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '420px', padding: '1.2rem' }}>
    <h3 style={{ marginBottom: '.2rem' }}>Nova automa+Âº+Ãºo</h3>
    <div className="section-note" style={{ marginBottom: '1rem' }}>Regra guardada como ativa. A execu+Âº+Ãºo agenda-se no motor.</div>
    <label className="form-label">Nome *</label>
    <input className="input" value={fName} onChange={e => setFName(e.target.value)} placeholder="Ex: Alertar aulas esgotadas" style={{ width: '100%' }} />
    <div className="fila-dupla" style={{ marginTop: '.6rem' }}>
      <div style={{ flex: 1 }}><label className="form-label">Quando</label>
      <select className="select" value={fTrigger} onChange={e => setFTrigger(e.target.value)}>{['pagamento.confirmado', 'pagamento.pendente', 'acesso.negado', 'aulas.esgotadas', 'cliente.bloqueado'].map(v => <option key={v}>{v}</option>)}</select></div>
      <div style={{ flex: 1 }}><label className="form-label">Executar</label>
      <select className="select" value={fAction} onChange={e => setFAction(e.target.value)}>{['send_notification', 'create_task', 'update_customer_state', 'sync_to_cademi', 'sync_to_ovg'].map(v => <option key={v}>{v}</option>)}</select></div>
    </div>
    {fMsg && <div style={{ fontSize: '.75rem', marginTop: '.6rem', color: 'hsl(0 70% 50%)' }}>{fMsg}</div>}
    <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem' }}>
      <button className="btn-secondary" onClick={() => setOpen(false)} style={{ flex: 1 }}>Cancelar</button>
      <button className="btn-primary" onClick={save} disabled={createMut.isPending} style={{ flex: 1 }}><Check size={14} /> Guardar</button>
    </div>
  </div></div>}</>;
}
function ApiPage() {
  const [copied, setCopied] = useState(false); const endpoint = (API_BASE_URL) + '/api';
  return <><PageHeader eyebrow="Ecossistema -Ã€ Desenvolvimento" title="API & Webhooks" subtitle="Visibilidade operacional sobre a camada de integra+Âº+Ãºo." action={<button className="btn-secondary" onClick={() => { navigator.clipboard?.writeText(endpoint); setCopied(true); }}><Code2 size={14} /> {copied ? 'Copiado' : 'Copiar endpoint'}</button>} /><div className="content-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.8rem', marginBottom: '.8rem' }}><Section title="Endpoint base" note="Autentica+Âº+Ãºo por chave de aplica+Âº+Ãºo"><div className="card" style={{ boxShadow: 'none', background: 'hsl(var(--secondary) / .7)', padding: '.8rem', display: 'flex', justifyContent: 'space-between', gap: '.6rem', alignItems: 'center' }}><code className="mono" style={{ fontSize: '.7rem', overflow: 'hidden', textOverflow: 'ellipsis' }}>{endpoint}</code><IconButton label="copiar endpoint" onClick={() => { navigator.clipboard?.writeText(endpoint); setCopied(true); }}><FileKey2 size={14} /></IconButton></div></Section></div></>;
}

function UsersPage() {
  const { data, refetch } = useListUsersAll({ refetchInterval: 300000 });
  const toggleMut = useToggleUser();
  const users = data?.data ?? [];
  const roles = ['Administrador', 'Gestor', 'Comercial', 'Financeiro', 'Operacional'];
  const [inviteOpen, setInviteOpen] = useState(false);
  const [iName, setIName] = useState(''); const [iEmail, setIEmail] = useState(''); const [iRole, setIRole] = useState('Operacional');
  const [iMsg, setIMsg] = useState(''); const [inviting, setInviting] = useState(false);
  const invite = async () => {
    if (!iName.trim() || !iEmail.trim()) { setIMsg('Nome e email s+Ãºo obrigat+Â¦rios'); return; }
    setInviting(true);
    try {
      const token = localStorage.getItem('token');
      const base = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${base}/api/v1/users/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ name: iName.trim(), email: iEmail.trim(), role: iRole }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || res.statusText);
      setIMsg(`Convite criado! Password tempor+Ã­ria: ${json.data?.tempPassword || 'Ã”Ã‡Ã¶'}`);
      setIName(''); setIEmail('');
      refetch();
    } catch (e: any) { setIMsg('Erro: ' + e.message); }
    setInviting(false);
  };
  const permissions = ['Ver dashboard', 'Gerir leads', 'Gerir clientes', 'Ver pagamentos', 'Editar planos', 'Executar integra+Âº+Ães', 'Gerir utilizadores', 'Ver auditoria'];
  const [active, setActive] = useState('Administrador');
  return <><PageHeader eyebrow="Governa+Âº+Ãºo -Ã€ Acesso" title="Utilizadores" subtitle="Equipa, pap+Â®is e permiss+Ães granulares." action={<button className="btn-primary" onClick={() => { setIMsg(''); setInviteOpen(true); }}><Plus size={14} /> Convidar utilizador</button>} /><div className="content-grid" style={{ display: 'grid', gridTemplateColumns: '.8fr 1.5fr', gap: '.8rem' }}><Section title="Equipa" note={`${users.length} utilizadores`}><div style={{ display: 'grid', gap: '.45rem' }}>{users.map((u: any) => <button key={u.id} className="btn-quiet" style={{ justifyContent: 'flex-start', padding: '.65rem', background: active === u.role ? 'hsl(var(--secondary))' : undefined }} onClick={() => setActive(u.role)}><div style={{ width: 29, height: 29, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'hsl(var(--primary))', color: 'white', fontSize: '.62rem', fontWeight: 700 }}>{u.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}</div><div style={{ textAlign: 'left' }}><div style={{ fontWeight: 700, fontSize: '.73rem' }}>{u.name}</div><div style={{ fontSize: '.65rem', color: 'hsl(var(--muted-foreground))' }}>{u.role}</div></div><span style={{ marginLeft: 'auto' }}><Status tone={u.active ? 'good' : 'warn'}>{u.active ? 'Activo' : 'Inactivo'}</Status></span></button>)}</div></Section><Section title={`Matriz de permiss+Ães -Ã€ ${active}`} note="Acesso efectivo deste papel"><div className="table-wrap"><table className="data-table"><thead><tr><th>Permiss+Ãºo</th>{roles.slice(0, 1).map(r => <th key={r}>{r}</th>)}</tr></thead><tbody>{permissions.map((p, i) => <tr key={p}><td>{p}</td><td>{i === 6 || i === 7 || active === 'Administrador' || (active === 'Financeiro' && i === 3) ? <CheckCircle2 size={16} color="hsl(155 41% 43%)" /> : <span style={{ color: 'hsl(var(--muted-foreground))' }}>Ã”Ã‡Ã¶</span>}</td></tr>)}</tbody></table></div></Section></div>
  {inviteOpen && <div className="modal-backdrop" onClick={() => setInviteOpen(false)}><div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '420px', padding: '1.2rem' }}>
    <h3 style={{ marginBottom: '.2rem' }}>Convidar utilizador</h3>
    <div className="section-note" style={{ marginBottom: '1rem' }}>Cria o acesso com password tempor+Ã­ria.</div>
    <label className="form-label">Nome *</label>
    <input className="input" value={iName} onChange={e => setIName(e.target.value)} placeholder="Nome completo" style={{ width: '100%' }} />
    <div className="fila-dupla" style={{ marginTop: '.6rem' }}>
      <div style={{ flex: 1 }}><label className="form-label">Email *</label>
      <input className="input" value={iEmail} onChange={e => setIEmail(e.target.value)} placeholder="email@..." /></div>
      <div style={{ flex: 1 }}><label className="form-label">Papel</label>
      <select className="select" value={iRole} onChange={e => setIRole(e.target.value)}>{roles.map(r => <option key={r}>{r}</option>)}</select></div>
    </div>
    {iMsg && <div style={{ fontSize: '.75rem', marginTop: '.6rem' }}>{iMsg}</div>}
    <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem' }}>
      <button className="btn-secondary" onClick={() => setInviteOpen(false)} style={{ flex: 1 }}>Fechar</button>
      <button className="btn-primary" onClick={invite} disabled={inviting} style={{ flex: 1 }}><Check size={14} /> {inviting ? 'A criarÃ”Ã‡Âª' : 'Criar acesso'}</button>
    </div>
  </div></div>}</>;
}
function MeuProgressoPage({ leads, userName }: { leads: Lead[]; userName?: string }) {
  const [, setLocation] = useLocation();
  const { user: me } = useAuth();
  const meId = (me as any)?.id as string | undefined;
  const mine = useMemo(() => (meId ? leads.filter((l) => l.owner === meId) : []), [leads, meId]);
  const trackOf = (l: Lead) => TRACK_PT[(l as any).statusApi || LEAD_PT_TO_API[l.status] || ''] || l.status;
  const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const hoje = hojeISO();
  const byStage = (s: string) => mine.filter((l) => trackOf(l) === s);
  const conv = byStage('Convertida').length;
  const taxa = mine.length > 0 ? Math.round((conv / mine.length) * 100) : 0;
  const novos7 = mine.filter((l) => { try { return Date.now() - new Date(l.createdAt).getTime() < 7 * 86400000; } catch { return false; } }).length;
  const semAcomp = mine.filter((l) => (l.contactosTotal ?? 0) === 0 || (!!l.proximoContato && l.proximoContato < hoje)).length;
  const paraHoje = mine.filter((l) => l.proximoContato === hoje).length;
  const emDia = mine.filter((l) => !!l.proximoContato && l.proximoContato >= hoje).length;
  const proximos = [...mine].filter((l) => !!l.proximoContato).sort((a, b) => String(a.proximoContato).localeCompare(String(b.proximoContato))).slice(0, 8);
  const recentes = [...mine].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 8);
  const firstName = (userName || 'Utilizador').split(' ')[0];
  const funnel = TRACK_FICHA_OPTS.map((label) => ({ label, count: byStage(label).length }));
  const maxFunnel = Math.max(...funnel.map((f) => f.count), 1);
  return <><PageHeader eyebrow="Equipa -Ã€ O meu trabalho" title={`O meu progresso, ${firstName}`} subtitle={`${mine.length} leads atribu+Â¡dos a mim -Ã€ ${taxa}% convers+Ãºo`} action={<div className="page-actions" style={{ display: 'flex', gap: '.45rem' }}><button className="btn-secondary" onClick={() => setLocation('/admin/pipeline')}><Filter size={14} /> Ver funil</button><button className="btn-primary" onClick={() => setLocation('/admin/leads')}><Plus size={14} /> Novo lead</button></div>} />
  <div className="metric-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '.8rem', marginBottom: '.8rem' }}>
    <Metric label="Meus leads" value={String(mine.length)} note={`${novos7} novos nos +Â¦ltimos 7 dias`} onClick={() => setLocation('/admin/leads')} />
    <Metric label="Convertidos" value={String(conv)} note={`${taxa}% taxa de convers+Ãºo`} onClick={() => setLocation('/admin/pipeline')} />
    <Metric label="Para hoje" value={String(paraHoje)} note="acompanhamentos com data de hoje" onClick={() => setLocation('/admin/leads')} />
    <Metric label="Sem acompanhamento" value={String(semAcomp)} note="precisam de contacto" negative={semAcomp > 0} onClick={() => setLocation('/admin/leads')} />
  </div>
  <div className="content-grid" style={{ display: 'grid', gridTemplateColumns: '1.1fr .9fr', gap: '.8rem', marginBottom: '.8rem' }}>
    <Section title="O meu funil" note="Por etapa, s+Â¦ os meus leads"><div style={{ display: 'grid', gap: '.5rem' }}>{funnel.map((f) => <div key={f.label} style={{ display: 'grid', gridTemplateColumns: '130px 1fr 32px', alignItems: 'center', gap: '.6rem', fontSize: '.72rem' }}><span style={{ fontWeight: 600 }}>{f.label}</span><div style={{ height: 8, background: 'hsl(var(--secondary))', borderRadius: 4 }}><div style={{ height: '100%', width: `${f.count > 0 ? Math.max((f.count / maxFunnel) * 100, 5) : 0}%`, background: f.label === 'Convertida' ? 'hsl(155 41% 43%)' : f.label === 'Perdida' ? 'hsl(0 84% 60%)' : 'hsl(var(--accent))', borderRadius: 4 }} /></div><span className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>{f.count}</span></div>)}</div></Section>
    <Section title="Pr+Â¦ximos acompanhamentos" note={emDia > 0 ? `${emDia} agendados` : 'Nada agendado'}>{proximos.length === 0 ? <EmptyState title="Sem pr+Â¦ximos passos" text="Abre a ficha do lead e regista o pr+Â¦ximo contacto." action={<Link href="/admin/leads" className="btn-primary">Ver leads</Link>} /> : <div style={{ display: 'grid', gap: '.45rem' }}>{proximos.map((l) => <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: '.6rem', padding: '.5rem .6rem', background: 'hsl(var(--secondary) / .5)', borderRadius: '.45rem' }}><div style={{ flex: 1 }}><div style={{ fontWeight: 700, fontSize: '.74rem' }}>{l.name}</div><div style={{ fontSize: '.65rem', color: 'hsl(var(--muted-foreground))' }}>{l.company} -Ã€ {trackOf(l)}</div></div><span className="mono" style={{ fontSize: '.68rem', whiteSpace: 'nowrap' }}>{fmtDateShort(l.proximoContato)}</span></div>)}</div>}</Section>
  </div>
  <Section title="Leads recentes" note="Os +Â¦ltimos atribu+Â¡dos a mim" action={<Link href="/admin/leads" className="btn-quiet">Ver todos</Link>}>{recentes.length === 0 ? <EmptyState title="Ainda sem leads" text="Quando um lead for atribu+Â¡do a ti, aparece aqui." action={<Link href="/admin/leads" className="btn-primary">Criar lead</Link>} /> : <div className="table-wrap"><table className="data-table"><thead><tr><th>Nome</th><th>Etapa</th><th>Pr+Â¦x. contacto</th><th>+Ãœltimo contacto</th></tr></thead><tbody>{recentes.map((l) => <tr key={l.id}><td><div style={{ fontWeight: 700 }}>{l.name}</div><div style={{ fontSize: '.65rem', color: 'hsl(var(--muted-foreground))' }}>{l.company}</div></td><td>{trackOf(l)}</td><td style={{ whiteSpace: 'nowrap' }}>{fmtDateShort(l.proximoContato)}</td><td style={{ whiteSpace: 'nowrap' }}>{l.ultimoContactoAt ? fmtDateShort(l.ultimoContactoAt) : '-'}</td></tr>)}</tbody></table></div>}</Section></>;
}
function EquipaPage({ leads }: { leads: Lead[] }) {
  const usersQ = useListUsersAll();
  const toggleMut = useToggleUser();
  const all = ((usersQ.data as any)?.data ?? []) as any[];
  const equipa = all.filter((u) => String(u.role || '').toLowerCase() === 'comercial');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [iName, setIName] = useState(''); const [iPhone, setIPhone] = useState('');
  const [iMsg, setIMsg] = useState(''); const [inviting, setInviting] = useState(false);
  const PASSE_PADRAO = '0987654321';
  const invite = async () => {
    if (!iName.trim() || !iPhone.trim()) { setIMsg('Nome e numero sao obrigatorios'); return; }
    setInviting(true);
    try {
      const token = localStorage.getItem('token');
      const base = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${base}/api/v1/users/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ name: iName.trim(), phone: iPhone.trim(), role: 'comercial', password: PASSE_PADRAO }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || res.statusText);
      setIMsg(`Acesso criado! Numero: ${iPhone.trim()} - Passe padrao: ${PASSE_PADRAO}`);
      setIName(''); setIPhone('');
      usersQ.refetch();
    } catch (e: any) { setIMsg('Erro: ' + (e.message || 'falha a criar')); }
    setInviting(false);
  };
  const stats = (id: string) => {
    const mine = leads.filter((l) => l.owner === id);
    return { total: mine.length, conv: mine.filter((l) => (l as any).statusApi === 'convertido').length };
  };
  const [ordem, setOrdem] = useState<'resultados' | 'acessos' | 'nome'>('resultados');
  const rows = equipa.map((u) => {
    const s = stats(u.id);
    return { u, ...s, taxa: s.total > 0 ? Math.round((s.conv / s.total) * 100) : 0, acessos: (u as any).loginCount ?? 0 };
  }).sort((a, b) => ordem === 'acessos' ? b.acessos - a.acessos : ordem === 'nome' ? a.u.name.localeCompare(b.u.name) : b.conv - a.conv || b.taxa - a.taxa);
  return <><PageHeader eyebrow="Governacao - Equipa" title="Equipa comercial" subtitle="Utilizadores com acesso apenas a Clientes e Leads." action={<button className="btn-primary" onClick={() => { setIMsg(''); setInviteOpen(true); }}><Plus size={14} /> Adicionar comercial</button>} /><Section title="Comerciais" note={`${equipa.length} utilizadores`} action={<div style={{ display: 'flex', gap: '.35rem' }}><button className="btn-quiet" onClick={() => setOrdem('resultados')} style={ordem === 'resultados' ? { color: 'hsl(var(--foreground))', fontWeight: 700 } : undefined}>Por resultados</button><button className="btn-quiet" onClick={() => setOrdem('acessos')} style={ordem === 'acessos' ? { color: 'hsl(var(--foreground))', fontWeight: 700 } : undefined}>Por acessos</button></div>}><div className="table-wrap"><table className="data-table"><thead><tr><th>#</th><th>Nome</th><th>Numero</th><th>Acessos</th><th>Ultimo acesso</th><th>Leads</th><th>Convertidas</th><th>Taxa</th><th>Estado</th><th /></tr></thead><tbody>{rows.map(({ u, total, conv, taxa, acessos }, i) => <tr key={u.id}><td className="mono">{i + 1}</td><td style={{ fontWeight: 700 }}>{u.name}</td><td style={{ fontSize: '.72rem' }} className="mono">{u.phone || '-'}</td><td className="mono">{acessos}</td><td style={{ whiteSpace: 'nowrap' }}>{(u as any).lastLoginAt ? fmtDateShort((u as any).lastLoginAt) : '-'}</td><td className="mono">{total}</td><td className="mono">{conv}</td><td className="mono">{taxa}%</td><td><Status tone={u.active ? 'good' : 'warn'}>{u.active ? 'Activo' : 'Inactivo'}</Status></td><td><button className="btn-quiet" onClick={() => toggleMut.mutate(u.id, { onSuccess: () => usersQ.refetch() })}>{u.active ? 'Desactivar' : 'Activar'}</button></td></tr>)}{rows.length === 0 ? <tr><td colSpan={10} style={{ textAlign: 'center', color: 'hsl(var(--muted-foreground))', padding: '1.5rem' }}>Sem comerciais. Adiciona o primeiro.</td></tr> : null}</tbody></table></div></Section>
  {inviteOpen && <Modal title="Adicionar comercial" subtitle="Acesso so a Clientes e Leads - passe padrao 0987654321" onClose={() => setInviteOpen(false)}><div style={{ display: 'grid', gap: '.6rem' }}><FormField label="Nome completo *" value={iName} onChange={setIName} placeholder="Nome completo" /><FormField label="Numero (login) *" value={iPhone} onChange={setIPhone} placeholder="Ex.: 943412688" type="tel" />{iMsg ? <div style={{ fontSize: '.75rem' }}>{iMsg}</div> : null}<div style={{ display: 'flex', gap: '.5rem' }}><button className="btn-secondary" onClick={() => setInviteOpen(false)} style={{ flex: 1 }}>Fechar</button><button className="btn-primary" onClick={invite} disabled={inviting} style={{ flex: 1 }}><Check size={14} /> {inviting ? 'A criar...' : 'Criar acesso'}</button></div></div></Modal>}</>;
}
function AuditPage() {
  // GET /audit-logs exige administrador/gestor no backend Ã”Ã‡Ã¶ sem o papel, o
  // pedido devolveria 403 (n+Ãºo mostrar dados de auditoria a toda a equipa).
  const { user } = useAuth();
  const papel = (user as any)?.role as string | undefined;
  const podeVerAuditoria = papel === 'administrador' || papel === 'gestor';
  const { data } = useListAuditLogs(undefined, { refetchInterval: 300000, enabled: podeVerAuditoria });
  const logs = data?.data ?? [];
  const [tab, setTab] = useState('Eventos');
  const [reprocMsg, setReprocMsg] = useState('');
  const [reprocessing, setReprocessing] = useState<string | null>(null);
  const reprocess = async (log: any) => {
    if (log.entity !== 'payment' || !log.entityId) return;
    setReprocessing(log.id); setReprocMsg('');
    try {
      const token = localStorage.getItem('token');
      const base = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${base}/api/v1/payments/ekwanza/check-status/${log.entityId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = await res.json();
      setReprocMsg(json.changed ? `Atualizado: ${json.status || ''}` : 'Sem altera+Âº+Ães');
    } catch (e: any) { setReprocMsg('Erro: ' + e.message); }
    setReprocessing(null);
  };
  const exportCsv = () => {
    const rows = [['quando', 'actor', 'evento', 'referencia', 'estado']].concat(
      logs.map((log: any) => [log.createdAt || '', log.actor || '', log.action || '', log.entityId || log.entity || '', 'Registado'])
    );
    const csv = rows.map(r => r.map((c: any) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `auditoria_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return <><PageHeader eyebrow="Governa+Âº+Ãºo -Ã€ Controlo" title="Auditoria" subtitle="Registo imut+Ã­vel de actividade, sa+Â¦de e recupera+Âº+Ãºo." action={<button className="btn-secondary" onClick={exportCsv}><Database size={14} /> Exportar registo</button>} /><div style={{ display: 'flex', gap: '.2rem', borderBottom: '1px solid hsl(var(--border))', marginBottom: '.8rem' }}>{['Eventos', 'Backups', 'Erros e reprocessamento'].map(x => <button key={x} className="btn-quiet" style={{ borderBottom: tab === x ? '2px solid hsl(var(--accent))' : '2px solid transparent', borderRadius: 0, color: tab === x ? 'hsl(var(--foreground))' : undefined }} onClick={() => setTab(x)}>{x}</button>)}</div>{tab === 'Eventos' && <Section title="Actividade registada" note={`${logs.length} eventos`}><div className="table-wrap"><table className="data-table"><thead><tr><th>Actor</th><th>Evento</th><th>Refer+Â¬ncia</th><th>Quando</th><th>Estado</th></tr></thead><tbody>{logs.map((log: any) => <tr key={log.id}><td style={{ fontWeight: 600 }}>{log.actor}</td><td>{log.action}</td><td className="mono" style={{ fontSize: '.65rem', color: 'hsl(var(--muted-foreground))' }}>{log.entityId || log.entity || 'Ã”Ã‡Ã¶'}</td><td style={{ color: 'hsl(var(--muted-foreground))' }}>{new Date(log.createdAt).toLocaleString('pt-AO')}</td><td><Status tone="good">Registado</Status></td></tr>)}{logs.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: 'hsl(var(--muted-foreground))', padding: '2rem' }}>Sem eventos de auditoria registados</td></tr>}</tbody></table></div></Section>}{tab === 'Backups' && <Section title="Backups autom+Ã­ticos" note="Pol+Â¡tica de reten+Âº+Ãºo: 90 dias"><div style={{ display: 'grid', gap: '.6rem' }}>{logs.length > 0 ? logs.slice(0, 10).map((log) => <div key={log.id} className="card" style={{ boxShadow: 'none', padding: '.75rem', display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: '.75rem' }}><Database size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />{log.action}</span><span className="mono" style={{ fontSize: '.65rem', color: 'hsl(var(--muted-foreground))' }}>{new Date(log.createdAt).toLocaleString('pt-AO')}</span></div>) : <div style={{ textAlign: 'center', padding: '2rem', color: 'hsl(var(--muted-foreground))', fontSize: '.75rem' }}>Sem registos de backup</div>}</div></Section>}{tab === 'Erros e reprocessamento' && <Section title="Erros recentes" note={`Integra+Âº+Ães com falha${reprocMsg ? ` -Ã€ ${reprocMsg}` : ''}`}><div style={{ display: 'grid', gap: '.5rem' }}>{logs.filter((l: any) => l.action?.includes('falha') || l.action?.includes('erro')).map((log: any) => <div key={log.id} className="card" style={{ boxShadow: 'none', padding: '.7rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div><div style={{ fontWeight: 600, fontSize: '.75rem' }}>{log.action}</div><div style={{ fontSize: '.65rem', color: 'hsl(var(--muted-foreground))' }}>{log.entity} -Ã€ {new Date(log.createdAt).toLocaleString('pt-AO')}</div></div><button className="btn-secondary" onClick={() => reprocess(log)} disabled={reprocessing === log.id || log.entity !== 'payment'} title={log.entity === 'payment' ? 'Recheck status' : 'S+Â¦ pagamentos s+Ãºo reprocess+Ã­veis'}><RefreshCw size={13} className={reprocessing === log.id ? 'animate-spin' : ''} /> Reprocessar</button></div>)}{logs.filter((l: any) => l.action?.includes('falha') || l.action?.includes('erro')).length === 0 && <div style={{ textAlign: 'center', color: 'hsl(var(--muted-foreground))', padding: '2rem' }}>Sem erros recentes</div>}</div></Section>}</>;
}
function SettingsPage() {
  const { data } = useGetSettings();
  const updateMut = useUpdateSettings();
  const settings = data?.data ?? {};
  const [orgName, setOrgName] = useState(settings.orgName || 'Solve Corporate');
  const [orgEmail, setOrgEmail] = useState(settings.orgEmail || 'operacoes@solvecorporate.ao');
  const [timezone, setTimezone] = useState(settings.timezone || 'Africa/Luanda (WAT)');
  const [alerts, setAlerts] = useState(settings.alerts ?? true);
  const [compact, setCompact] = useState(settings.compact ?? false);
  const [confirmCritical, setConfirmCritical] = useState(settings.confirmCritical ?? true);
  const [saved, setSaved] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const handleSave = () => {
    updateMut.mutate({ orgName, orgEmail, timezone, alerts, compact, confirmCritical }, { onSuccess: () => setSaved(true) });
  };
  return <><PageHeader eyebrow="Governa+Âº+Ãºo -Ã€ Workspace" title="Defini+Âº+Ães" subtitle="Prefer+Â¬ncias do espa+Âºo Solve Corporate." action={saved ? <Status tone="good">Altera+Âº+Ães guardadas</Status> : <button className="btn-primary" onClick={handleSave}><Check size={14} /> Guardar altera+Âº+Ães</button>} /><div className="content-grid" style={{ display: 'grid', gridTemplateColumns: '1.15fr .85fr', gap: '.8rem' }}><Section title="Perfil da organiza+Âº+Ãºo" note="Informa+Âº+Ãºo apresentada em documentos e notifica+Âº+Ães"><div className="form-grid"><FormField label="Nome da organiza+Âº+Ãºo" value={orgName} onChange={(v) => { setOrgName(v); setSaved(false); }} /><FormField label="Email operacional" value={orgEmail} onChange={(v) => { setOrgEmail(v); setSaved(false); }} /><FormField label="Fuso hor+Ã­rio" value={timezone} onChange={(v) => { setTimezone(v); setSaved(false); }} /></div></Section><Section title="Prefer+Â¬ncias" note="Comportamento da aplica+Âº+Ãºo"><div style={{ display: 'grid', gap: '.35rem' }}><Preference label="Alertas operacionais" detail="Notificar falhas de integra+Âº+Ãºo e pagamentos" on={alerts} setOn={(v) => { setAlerts(v); setSaved(false); }} /><Preference label="Vista compacta" detail="Mostrar mais linhas nas tabelas" on={compact} setOn={(v) => { setCompact(v); setSaved(false); }} /><Preference label="Confirma+Âº+Ãºo de ac+Âº+Ães cr+Â¡ticas" detail="Pedir confirma+Âº+Ãºo antes de reprocessar" on={confirmCritical} setOn={(v) => { setConfirmCritical(v); setSaved(false); }} /></div></Section></div><Section title="Dados e privacidade" note="Controlos do espa+Âºo de trabalho"><div style={{ display: 'flex', alignItems: 'center', gap: '.8rem', padding: '.2rem 0' }}><LockKeyhole size={18} color="hsl(var(--chart-2))" /><div style={{ flex: 1 }}><div style={{ fontSize: '.78rem', fontWeight: 700 }}>Reten+Âº+Ãºo de auditoria</div><div className="section-note">Os registos de auditoria s+Ãºo mantidos durante 90 dias.</div></div><button className="btn-secondary" onClick={() => setPolicyOpen(true)}>Ver pol+Â¡tica</button></div></Section>
  {policyOpen && <div className="modal-backdrop" onClick={() => setPolicyOpen(false)}><div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '440px', padding: '1.2rem' }}>
    <h3 style={{ marginBottom: '.5rem' }}>Pol+Â¡tica de reten+Âº+Ãºo</h3>
    <div style={{ fontSize: '.78rem', display: 'grid', gap: '.5rem' }}>
      <p>Os registos de auditoria s+Ãºo mantidos durante <strong>90 dias</strong> e depois eliminados automaticamente.</p>
      <p>Dados de acessos da catraca e s+Â¦cios s+Ãºo mantidos enquanto a conta estiver ativa.</p>
      <p>Pagamentos e faturas seguem o prazo legal contabil+Â¡stico.</p>
    </div>
    <div style={{ display: 'flex', marginTop: '1rem' }}><button className="btn-secondary" onClick={() => setPolicyOpen(false)} style={{ flex: 1 }}>Fechar</button></div>
  </div></div>}</>;
}
function Preference({ label, detail, on, setOn }: { label: string; detail: string; on: boolean; setOn: (v: boolean) => void }) { return <button className="btn-quiet" style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '.7rem .2rem' }} onClick={() => setOn(!on)}><div style={{ flex: 1 }}><div style={{ fontSize: '.76rem', fontWeight: 700, color: 'hsl(var(--foreground))' }}>{label}</div><div style={{ fontSize: '.66rem', color: 'hsl(var(--muted-foreground))', marginTop: '.18rem' }}>{detail}</div></div>{on ? <ToggleRight size={22} color="hsl(155 41% 43%)" /> : <ToggleLeft size={22} color="hsl(var(--muted-foreground))" />}</button>; }

function AppShell({ children, userName, auditCount, userRole }: { children: ReactNode; userName?: string; auditCount?: number; userRole?: string }) {
  const [menu, setMenu] = useState(false);
  const [location] = useLocation();
  const mainAreaRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    mainAreaRef.current?.scrollTo({ top: 0, behavior: 'instant' });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location]);
  return <div className="shell"><Sidebar open={menu} onClose={() => setMenu(false)} auditCount={auditCount} userRole={userRole} /><div className="main-area" ref={mainAreaRef}><Topbar onMenu={() => setMenu(true)} userName={userName} /><main className="page-content" style={{ maxWidth: 1200, margin: '0 auto', padding: '1.65rem 1.7rem 3rem' }}>{children}</main></div></div>;
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, token } = useAuth();
  const [, setLocation] = useLocation();
  // SEGURAN+Ã§A Set/2026: o CRM exige JWT (token). A sess+Ãºo da loja
  // (samora_user) sozinha n+Ãºo entra Ã”Ã‡Ã¶ sem token as queries dariam 401 e
  // parecia "entra e sai sozinho".
  const allowed = isAuthenticated && !!token;
  useEffect(() => {
    if (!allowed) {
      setLocation('/');
    }
  }, [allowed, setLocation]);
  if (!allowed) return null;
  return <>{children}</>;
}

function ProtectedPortal({ children }: { children: ReactNode }) {
  const [, setLocation] = useLocation();
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    const t = localStorage.getItem('portal_token');
    if (!t) {
      setOk(false);
      setLocation('/conta/login');
    } else {
      setOk(true);
    }
  }, [setLocation]);
  if (ok === null) return <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', color: 'hsl(var(--muted-foreground))', fontSize: '.8rem' }}>A verificar sess+ÃºoÃ”Ã‡Âª</div>;
  if (!ok) return null;
  return <>{children}</>;
}

function AccessPage() {
  const [filter, setFilter] = useState(() => {
    const f = new URLSearchParams(window.location.search).get('resultado');
    return ['todos', 'autorizado', 'negado'].includes(f ?? '') ? f as string : 'todos';
  });
  const [dateFilter, setDateFilter] = useState(() => {
    const d = new URLSearchParams(window.location.search).get('data');
    return ['hoje', 'ontem', 'semana', 'mes', 'todos'].includes(d ?? '') ? d as string : 'hoje';
  });
  const [search, setSearch] = useState(() => new URLSearchParams(window.location.search).get('search') || '');
  const [page, setPage] = useState(1);
  const limit = 100;
  const accessStats = useAccessStats();
  const solveDashboard = useSolveAccessDashboard();
  const solveTerminals = useSolveAccessTerminals();
  const solveHealth = useSolveAccessHealth();
  const unlockMutation = useUnlockTurnstile();
  const qc = useQueryClient();
  const [syncingAccess, setSyncingAccess] = useState(false);
  const syncAccess = () => {
    setSyncingAccess(true);
    Promise.all([
      qc.invalidateQueries({ queryKey: ['access-stats'] }),
      qc.invalidateQueries({ queryKey: ['access-logs'] }),
      qc.invalidateQueries({ queryKey: ['solve-access-dashboard'] }),
      qc.invalidateQueries({ queryKey: ['solve-access-terminals'] }),
      qc.invalidateQueries({ queryKey: ['customers-access'] }),
      qc.invalidateQueries({ queryKey: ['customers-manual'] }),
    ]).finally(() => setTimeout(() => setSyncingAccess(false), 800));
  };
  const access = accessStats.data?.data;
  const solveData = solveDashboard.data?.data;
  const terminals = solveTerminals.data?.data;
  const [realtimeEvents, setRealtimeEvents] = useState<any[]>([]);

  const { connected, history } = useSolveAccessStream((event) => {
    setRealtimeEvents(prev => [event, ...prev].slice(0, 100));
  });

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);

  const dateFrom = dateFilter === 'hoje' ? today : dateFilter === 'ontem' ? yesterday : dateFilter === 'semana' ? weekAgo : dateFilter === 'mes' ? monthAgo : undefined;
  const dateTo = dateFilter === 'hoje' ? today : dateFilter === 'ontem' ? yesterday : undefined;

  const accessLogsFiltered = useAccessLogs({ page, limit, date_from: dateFrom, date_to: dateTo, search: search || undefined });
  const logsFiltered = accessLogsFiltered.data?.data ?? [];
  const pagination = accessLogsFiltered.data?.pagination;

  const filteredLogs = logsFiltered.filter(l => filter === 'todos' || l.resultado === filter);
  const entradas = filteredLogs.filter(l => l.tipo_acesso === 'entrada');
  const saidas = filteredLogs.filter(l => l.tipo_acesso === 'saida');
  const isConnected = solveHealth.data?.success;

  const handleUnlock = (tipo: 'entrada' | 'saida') => {
    if (confirm(`Liberar catraca de ${tipo}?`)) {
      unlockMutation.mutate(tipo);
    }
  };
  const solveBanner = solveAtivo;

  return <>{solveBanner && <div className="card" style={{ padding: '.7rem 1rem', display: 'flex', gap: '.8rem', alignItems: 'center', marginBottom: '.8rem' }}><img src="/solve-access-logo.png" alt="Solve Access" style={{ height: 38, width: 'auto', objectFit: 'contain' }} /><div style={{ fontWeight: 700, fontSize: '.85rem' }}>Solve Access</div></div>}<PageHeader eyebrow="Controlo de Acesso -Ã€ Solve Access" title="Acesso F+Â¡sico" subtitle={`Solve Access: ${isConnected ? 'Conectado' : 'Desconectado'} -Ã€ ${solveHealth.data?.source ?? 'Ã”Ã‡Ã¶'}`} action={<div className="page-actions" style={{ display: 'flex', gap: '.45rem' }}><Status tone={connected ? 'live' : 'danger'}>{connected ? 'Ã”Ã¹Ã… Live' : 'Ã”Ã¹Ã¯ Offline'}</Status><button className="btn-secondary" onClick={syncAccess} disabled={syncingAccess}><RefreshCw size={14} className={syncingAccess ? 'animate-spin' : ''} /> {syncingAccess ? 'A sincronizarÃ”Ã‡Âª' : 'Sincronizar'}</button></div>} />
  <div className="metric-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '.8rem', marginBottom: '.8rem' }}>
    <Metric label="Clientes activos" value={access?.clients.active?.toString() ?? 'Ã”Ã‡Ã¶'} note={`${access?.clients.total ?? 0} total`} />
    <Metric label="Terminais online" value={terminals?.online ? '1' : '0'} note={terminals?.online ? (terminals.nome_terminal || 'Terminal') : 'Nenhum online'} />
    <Metric label="Acessos hoje" value={access?.accesses.today?.toString() ?? 'Ã”Ã‡Ã¶'} note={`${access?.accesses.authorizedToday ?? 0} autorizados`} />
  </div>
  <div style={{ display: 'flex', gap: '.5rem', marginBottom: '.8rem', alignItems: 'center', flexWrap: 'wrap' }}>
    <input type="text" placeholder="Pesquisar cliente..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} style={{ flex: '1 1 180px', padding: '.45rem .7rem', borderRadius: '.4rem', border: '1px solid hsl(var(--border))', background: 'hsl(var(--background))', fontSize: '.75rem', color: 'hsl(var(--foreground))' }} />
    <div style={{ display: 'flex', gap: '.3rem' }}>
      {[{ v: 'hoje', l: 'Hoje' }, { v: 'ontem', l: 'Ontem' }, { v: 'semana', l: '7 dias' }, { v: 'mes', l: '30 dias' }, { v: 'todos', l: 'Tudo' }].map(d => <button key={d.v} className={dateFilter === d.v ? 'btn-primary' : 'btn-quiet'} onClick={() => { setDateFilter(d.v); setPage(1); }} style={{ fontSize: '.68rem', padding: '.3rem .6rem' }}>{d.l}</button>)}
    </div>
    <div style={{ display: 'flex', gap: '.3rem' }}>
      {[{ v: 'todos', l: 'Todos' }, { v: 'autorizado', l: 'Autorizado' }, { v: 'negado', l: 'Negado' }].map(f => <button key={f.v} className={filter === f.v ? 'btn-primary' : 'btn-quiet'} onClick={() => { setFilter(f.v); setPage(1); }} style={{ fontSize: '.68rem', padding: '.3rem .6rem' }}>{f.l}</button>)}
    </div>
  </div>
  <div className="content-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.8rem' }}>
    <Section title="Entradas" note={`${entradas.length} registos`}>
    <div className="table-wrap"><table className="data-table"><thead><tr><th>Cliente</th><th>Data</th><th>Hora</th><th>Resultado</th><th>Motivo</th></tr></thead><tbody>{entradas.map(l => <tr key={l.id_acesso}><td style={{ fontWeight: 600 }}>{l.cliente_nome || `#${l.cliente_id}`}</td><td>{l.data_acesso}</td><td className="mono" style={{ fontSize: '.72rem' }}>{l.hora_acesso?.slice(0, 8)}</td><td><Status tone={l.resultado === 'autorizado' ? 'good' : 'danger'}>{l.resultado}</Status></td><td style={{ fontSize: '.72rem', color: 'hsl(var(--muted-foreground))' }}>{l.motivo || 'Ã”Ã‡Ã¶'}</td></tr>)}</tbody></table></div>
    </Section>
    <Section title="Sa+Â¡das" note={`${saidas.length} registos`}>
    <div className="table-wrap"><table className="data-table"><thead><tr><th>Cliente</th><th>Data</th><th>Hora</th><th>Resultado</th><th>Motivo</th></tr></thead><tbody>{saidas.map(l => <tr key={l.id_acesso}><td style={{ fontWeight: 600 }}>{l.cliente_nome || `#${l.cliente_id}`}</td><td>{l.data_acesso}</td><td className="mono" style={{ fontSize: '.72rem' }}>{l.hora_acesso?.slice(0, 8)}</td><td><Status tone={l.resultado === 'autorizado' ? 'good' : 'danger'}>{l.resultado}</Status></td><td style={{ fontSize: '.72rem', color: 'hsl(var(--muted-foreground))' }}>{l.motivo || 'Ã”Ã‡Ã¶'}</td></tr>)}</tbody></table></div>
    </Section>
  </div>
  {pagination && pagination.totalPages > 1 && <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '.5rem', marginTop: '.8rem', fontSize: '.75rem' }}>
    <button className="btn-quiet" disabled={page <= 1} onClick={() => setPage(p => p - 1)} style={{ padding: '.35rem .7rem' }}>Anterior</button>
    <span style={{ color: 'hsl(var(--muted-foreground))' }}>P+Ã­gina {pagination.page} de {pagination.totalPages} ({pagination.total} registos)</span>
    <button className="btn-quiet" disabled={page >= pagination.totalPages} onClick={() => setPage(p => p + 1)} style={{ padding: '.35rem .7rem' }}>Pr+Â¦xima</button>
  </div>}
  <div style={{ display: 'grid', gap: '.8rem', marginTop: '.8rem' }}>
    <div style={{ display: 'grid', gap: '.8rem' }}>
      <Section title="Terminal" note={terminals?.nome_terminal || 'A ligarÃ”Ã‡Âª'}>
        <div style={{ padding: '.7rem', background: 'hsl(var(--secondary) / .65)', borderRadius: '.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', marginBottom: '.5rem' }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: terminals?.online ? 'hsl(155 41% 43%)' : 'hsl(0 84% 60%)' }} />
            <span style={{ fontSize: '.75rem', fontWeight: 600 }}>{terminals?.online ? 'Online' : 'Offline'}</span>
          </div>
          <div style={{ fontSize: '.68rem', color: 'hsl(var(--muted-foreground))' }}>
            <div>IP: {terminals?.ip || 'Ã”Ã‡Ã¶'}</div>
            <div>Porta: {terminals?.porta || 'Ã”Ã‡Ã¶'}</div>
            <div>Modelo: {terminals?.modelo || 'Virtual'}</div>
            <div>Tipo: {terminals?.tipo || 'Ã”Ã‡Ã¶'}</div>
          </div>
          <div style={{ display: 'flex', gap: '.5rem', marginTop: '.7rem' }}>
            <button className="btn-primary" onClick={() => handleUnlock('entrada')} disabled={unlockMutation.isPending} style={{ flex: 1 }}>
              {unlockMutation.isPending ? 'A abrirÃ”Ã‡Âª' : 'Liberar Entrada'}
            </button>
            <button className="btn-primary" onClick={() => handleUnlock('saida')} disabled={unlockMutation.isPending} style={{ flex: 1 }}>
              {unlockMutation.isPending ? 'A abrirÃ”Ã‡Âª' : 'Liberar Sa+Â¡da'}
            </button>
          </div>
        </div>
      </Section>
      <Section title="Atividade por hora" note="Horas de pico (+Â¦ltimos 7 dias)">
        <div style={{ display: 'grid', gap: '.4rem' }}>{(access?.peakHours ?? []).map(h => <div key={h.hour} style={{ display: 'flex', alignItems: 'center', gap: '.6rem' }}><span className="mono" style={{ fontSize: '.7rem', width: 35 }}>{String(h.hour).padStart(2, '0')}:00</span><div style={{ flex: 1, height: 8, background: 'hsl(var(--secondary))', borderRadius: 4 }}><div style={{ height: '100%', width: `${Math.min((h.count / Math.max(...(access?.peakHours ?? []).map(x => x.count), 1)) * 100, 100)}%`, background: 'hsl(var(--accent))', borderRadius: 4 }} /></div><span className="mono" style={{ fontSize: '.65rem', color: 'hsl(var(--muted-foreground))' }}>{h.count}</span></div>)}</div>
      </Section>
      <Section title="Clientes online" note="Presen+Âºa actual no gin+Ã­sio">
        <div style={{ display: 'grid', gap: '.45rem' }}>{(access?.recentAccesses ?? []).filter(a => a.tipo_acesso === 'entrada' && a.resultado === 'autorizado').slice(0, 8).map(a => <div key={a.id_acesso} style={{ display: 'flex', alignItems: 'center', gap: '.55rem', padding: '.45rem .55rem', background: 'hsl(var(--secondary) / .5)', borderRadius: '.4rem' }}><div style={{ width: 6, height: 6, borderRadius: '50%', background: 'hsl(155 41% 43%)' }} /><span style={{ fontSize: '.74rem', fontWeight: 500 }}>{a.cliente_nome}</span><span className="mono" style={{ fontSize: '.62rem', color: 'hsl(var(--muted-foreground))', marginLeft: 'auto' }}>{a.hora_acesso?.slice(0, 5)}</span></div>)}</div>
      </Section>
    </div>
  </div></>;
}
function CRM() {
  const { user } = useAuth();
  const userName = user?.name || 'Utilizador';
  const userRole = (user as any)?.role as string | undefined;
  const [location, setLocation] = useLocation();
  // Comercial s+Â¦ entra no seu painel + Clientes + Leads (tabela, funil e ficha) Ã”Ã‡Ã¶ o resto redireciona.
  useEffect(() => {
    if (userRole === 'comercial') {
      const ok = ['/admin/meu-progresso', '/admin/leads', '/admin/pipeline', '/admin/clientes'].some((p) => location === p || location.startsWith(p + '/'));
      if (!ok) setLocation('/admin/meu-progresso');
    }
  }, [location, userRole]);
  const leadsQuery = useListLeads(undefined, REFETCH_5_MIN());
  const customersQuery = useListCustomersManual();
  // GET /audit-logs exige administrador/gestor no backend Ã”Ã‡Ã¶ s+Â¦ esses pap+Â®is fazem o pedido.
  const podeVerAuditoria = userRole === 'administrador' || userRole === 'gestor';
  const auditQuery = useListAuditLogs(undefined, { refetchInterval: 300000, enabled: podeVerAuditoria });
  const auditCount = auditQuery.data?.total ?? auditQuery.data?.data?.length ?? 0;

  const qc = useQueryClient();
  const leads = useMemo(() => {
    return (leadsQuery.data?.data ?? []).map(mapApiLead);
  }, [leadsQuery.data]);
  // Invalida a query partilhada + refetch: qualquer janela (Leads, Funil, Dashboard) reaprende o estado.
  const reloadLeads = () => { qc.invalidateQueries({ queryKey: ['/api/v1/leads'] }); leadsQuery.refetch(); };
  const customers = useMemo(() => {
    return (customersQuery.data?.data ?? []).map(mapApiCustomer);
  }, [customersQuery.data]);

  return <AppShell userName={userName} auditCount={auditCount} userRole={userRole}><Switch><Route path="/admin"><Dashboard leads={leads} customers={customers} userName={userName} /></Route><Route path="/admin/leads/:etapa?"><LeadsPage leads={leads} userName={userName} onChanged={reloadLeads} loading={leadsQuery.isLoading} erro={leadsQuery.isError} onRetry={() => leadsQuery.refetch()} /></Route><Route path="/admin/meu-progresso"><MeuProgressoPage leads={leads} userName={userName} /></Route><Route path="/admin/fit90-leads"><Fit90LeadsPage leads={leads} onChanged={reloadLeads} /></Route><Route path="/admin/pipeline"><PipelinePage leads={leads} userName={userName} onChanged={reloadLeads} /></Route><Route path="/admin/clientes/:id"><CustomerDetail customers={customers} onChanged={() => customersQuery.refetch()} /></Route><Route path="/admin/clientes"><CustomersPage customers={customers} loading={customersQuery.isLoading} onChanged={() => { reloadLeads(); customersQuery.refetch(); }} /></Route><Route path="/admin/planos" component={PlansPage} /><Route path="/admin/promocodes" component={PromoCodesPage} /><Route path="/admin/pagamentos" component={PaymentsPage} /><Route path="/admin/integracoes" component={IntegrationsPage} /><Route path="/admin/academia" component={AcademiaPage} /><Route path="/admin/automacoes" component={AutomationsPage} /><Route path="/admin/api-webhooks" component={ApiPage} /><Route path="/admin/utilizadores" component={UsersPage} /><Route path="/admin/equipa"><EquipaPage leads={leads} /></Route><Route path="/admin/auditoria" component={AuditPage} /><Route path="/admin/definicoes" component={SettingsPage} /><Route path="/admin/acesso-fisico" component={AccessPage} /><Route><EmptyState title="P+Ã­gina n+Ãºo encontrada" text="O endere+Âºo solicitado n+Ãºo existe neste espa+Âºo." action={<Link href="/admin" className="btn-primary">Voltar ao dashboard</Link>} /></Route></Switch></AppShell>;
}
function LandingLoginPage() {
  return (
    <LandingLayout>
      <LandingLogin />
    </LandingLayout>
  );
}

function LandingSubPage({ children }: { children: ReactNode }) {
  return (
    <LandingLayout>
      {children}
    </LandingLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <ErrorBoundary>
            <Switch>
              {/* Login (raiz) Ã”Ã¥Ã† CRM */}
              <Route path="/login" component={LandingLoginPage} />
              <Route path="/" component={LandingLoginPage} />
              <Route path="/fit-studio"><LandingSubPage><FitStudio /></LandingSubPage></Route>
              {/* Portal do Cliente (OTP, sess+Ãºo portal_token) */}
              <Route path="/conta/login" component={ContaLogin} />
              <Route path="/conta/pagamentos"><ProtectedPortal><PortalShell><PortalPagamentos /></PortalShell></ProtectedPortal></Route>
              <Route path="/conta/recibos/:id"><ProtectedPortal><PortalShell><PortalRecibo /></PortalShell></ProtectedPortal></Route>
              <Route path="/conta"><ProtectedPortal><PortalShell><MinhaConta /></PortalShell></ProtectedPortal></Route>
              {/* CRM (protected) */}
              <Route><ProtectedRoute><CRM /></ProtectedRoute></Route>
            </Switch>
          </ErrorBoundary>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
export default App;







import { useOVGGymHealth, useOVGGymStatus, useSyncOVGGym, useListOVGGymCustomers } from '@/hooks/use-api';


import OVGGymPage from './ovg-gym';

