import { resolveApiBaseUrl } from '@/lib/apiBase';
import { supabase } from '@/lib/supabase';
import {
  InterviewRunResponse,
  InterviewSessionDetail,
  InterviewSessionSummary,
  InterviewSubmitResponse,
  InterviewTemplateSummary,
  TableSchemaInfo,
} from '@/types';

export const INTERVIEW_SAAS_TABLES_SCHEMA: TableSchemaInfo[] = [
  {
    tableName: 'cuentas',
    schema: 'interview_saas',
    rowCount: 12,
    columns: [
      { name: 'cuenta_id', type: 'INT', isPrimary: true },
      { name: 'nombre_empresa', type: 'VARCHAR(100)' },
      { name: 'industria', type: 'VARCHAR(50)' },
      { name: 'pais', type: 'VARCHAR(50)' },
      { name: 'fecha_alta', type: 'DATE' },
      { name: 'segmento', type: 'VARCHAR(20)' },
      { name: 'account_manager', type: 'VARCHAR(80)' },
    ],
  },
  {
    tableName: 'planes',
    schema: 'interview_saas',
    rowCount: 3,
    columns: [
      { name: 'plan_id', type: 'INT', isPrimary: true },
      { name: 'nombre_plan', type: 'VARCHAR(50)' },
      { name: 'precio_mensual', type: 'NUMERIC(10,2)' },
      { name: 'limite_asientos', type: 'INT' },
      { name: 'nivel_tier', type: 'INT' },
    ],
  },
  {
    tableName: 'suscripciones',
    schema: 'interview_saas',
    rowCount: 12,
    columns: [
      { name: 'suscripcion_id', type: 'INT', isPrimary: true },
      { name: 'cuenta_id', type: 'INT', isForeign: true },
      { name: 'plan_id', type: 'INT', isForeign: true },
      { name: 'fecha_inicio', type: 'DATE' },
      { name: 'fecha_fin', type: 'DATE' },
      { name: 'estado', type: 'VARCHAR(20)' },
      { name: 'asientos_contratados', type: 'INT' },
    ],
  },
  {
    tableName: 'facturas_saas',
    schema: 'interview_saas',
    rowCount: 32,
    columns: [
      { name: 'factura_id', type: 'INT', isPrimary: true },
      { name: 'suscripcion_id', type: 'INT', isForeign: true },
      { name: 'periodo_mes', type: 'DATE' },
      { name: 'monto', type: 'NUMERIC(10,2)' },
      { name: 'estado_cobro', type: 'VARCHAR(20)' },
      { name: 'fecha_pago', type: 'DATE' },
    ],
  },
  {
    tableName: 'eventos_uso',
    schema: 'interview_saas',
    rowCount: 24,
    columns: [
      { name: 'evento_id', type: 'INT', isPrimary: true },
      { name: 'cuenta_id', type: 'INT', isForeign: true },
      { name: 'usuario_email', type: 'VARCHAR(120)' },
      { name: 'tipo_evento', type: 'VARCHAR(40)' },
      { name: 'fecha_evento', type: 'TIMESTAMP' },
    ],
  },
  {
    tableName: 'tickets_soporte',
    schema: 'interview_saas',
    rowCount: 10,
    columns: [
      { name: 'ticket_id', type: 'INT', isPrimary: true },
      { name: 'cuenta_id', type: 'INT', isForeign: true },
      { name: 'prioridad', type: 'VARCHAR(20)' },
      { name: 'estado', type: 'VARCHAR(20)' },
      { name: 'creado_en', type: 'TIMESTAMP' },
      { name: 'resuelto_en', type: 'TIMESTAMP' },
    ],
  },
];

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return headers;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const baseUrl = resolveApiBaseUrl();
  const headers = await getAuthHeaders();
  const resp = await fetch(`${baseUrl}/interviews${path}`, {
    ...init,
    headers: { ...headers, ...(init?.headers || {}) },
  });
  if (!resp.ok) {
    let detail = `Error HTTP ${resp.status}`;
    try {
      const body = await resp.json();
      if (body?.detail) detail = String(body.detail);
    } catch {
      // ignore json parse error
    }
    const err = new Error(detail) as Error & { status?: number };
    err.status = resp.status;
    throw err;
  }
  return resp.json() as Promise<T>;
}

export const interviewApi = {
  getTemplates: () => request<InterviewTemplateSummary[]>('/templates'),
  getSessions: () => request<InterviewSessionSummary[]>('/sessions'),
  startOrResumeSession: (templateId: string) =>
    request<InterviewSessionDetail>('/sessions', {
      method: 'POST',
      body: JSON.stringify({ template_id: templateId }),
    }),
  getSessionDetail: (sessionId: string) => request<InterviewSessionDetail>(`/sessions/${sessionId}`),
  runQuery: (sessionId: string, challengeId: string, sql: string) =>
    request<InterviewRunResponse>(`/sessions/${sessionId}/run`, {
      method: 'POST',
      body: JSON.stringify({ challenge_id: challengeId, sql }),
    }),
  submitChallenge: (sessionId: string, challengeId: string, sql: string) =>
    request<InterviewSubmitResponse>(`/sessions/${sessionId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ challenge_id: challengeId, sql }),
    }),
  finishSession: (sessionId: string) =>
    request<InterviewSessionDetail>(`/sessions/${sessionId}/finish`, {
      method: 'POST',
    }),
};
