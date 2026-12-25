import React, { useRef } from 'react';
import {
  X,
  BrainCircuit,
  Layers,
  ShieldCheck,
  Database,
  AlertTriangle,
  ExternalLink,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/atoms/Button/Button';
import { Badge } from '@/components/atoms/Badge/Badge';
import { useFocusTrap } from '@/hooks/useFocusTrap';

export interface MethodologyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PRACTICE_MODES = [
  {
    step: 'Escribir',
    title: 'Consultas desde cero',
    badge: '69 retos',
    detail:
      'Resuelves problemas de negocio reales en un editor SQL limpio para ganar soltura y criterio propio.',
  },
  {
    step: 'Depurar',
    title: 'Encontrar el error',
    badge: '13 retos',
    detail:
      'Partes de una consulta que ya corre, pero devuelve un dato equivocado. Aprendes a detectar fallos silenciosos como en el trabajo real.',
  },
  {
    step: 'Completar',
    title: 'Arranque guiado',
    badge: '6 retos',
    detail:
      'Al entrar a un tema nuevo ves parte de la estructura ya armada para enfocarte en la lógica sin abrumarte.',
  },
] as const;

const COMMON_TRAPS = [
  {
    family: '1. Valores vacíos (NULL)',
    example: 'Usar IS NULL en vez de = NULL y evitar que NOT IN oculte resultados cuando falta un dato.',
  },
  {
    family: '2. Filas que se pierden o duplican',
    example: 'Elegir LEFT JOIN cuando necesitas conservar registros sin movimiento y no perderlos por filtrar en WHERE.',
  },
  {
    family: '3. Agrupar y filtrar a tiempo',
    example: 'Separar qué se filtra fila por fila (WHERE) de lo que se filtra ya agrupado (HAVING).',
  },
  {
    family: '4. Conteos y divisiones seguras',
    example: 'Distinguir COUNT(columna) de COUNT(*), mostrar ceros con COALESCE y evitar dividir entre cero con NULLIF.',
  },
  {
    family: '5. Orden estable',
    example: 'Añadir un desempate claro en ORDER BY y LIMIT para que los resultados no cambien al azar.',
  },
] as const;

const ACADEMIC_REFERENCES = [
  {
    citation: 'Brass, S. & Goldberg, C. (2006) — Semantic errors in SQL queries',
    note: 'Catálogo clásico de consultas que compilan bien, pero devuelven resultados equivocados.',
    url: 'https://doi.org/10.1016/j.jss.2005.06.028',
  },
  {
    citation: 'Taipalus, T. & Seppänen, V. (2020) — SQL Education (ACM TOCE)',
    note: 'Revisión sobre qué funciona mejor al enseñar SQL paso a paso.',
    url: 'https://doi.org/10.1145/3398377',
  },
  {
    citation: 'Mitrovic, A. et al. (2007) — Constraint-Based SQL Tutors',
    note: 'Base de la idea de evaluar el resultado de los datos en lugar de exigir una sola redacción.',
    url: 'https://doi.org/10.1109/MIS.2007.74',
  },
  {
    citation: 'Sweller, J. (1988) — Cognitive Load Theory',
    note: 'Reducir el ruido del enunciado ayuda a concentrarse en entender cómo se relacionan las tablas.',
    url: 'https://doi.org/10.1207/s15516709cog1202_4',
  },
  {
    citation: 'Renkl, A. (2014) — Example-Based Learning',
    note: 'Por qué ver ejemplos y completar consultas al inicio acelera el aprendizaje autónomo.',
    url: 'https://doi.org/10.1111/cogs.12086',
  },
  {
    citation: 'Wilson, G. (2019) — Teaching Tech Together',
    note: 'Guía abierta sobre explicaciones claras y ayudas que se retiran poco a poco.',
    url: 'https://teachtogether.tech/',
  },
] as const;

export const MethodologyModal: React.FC<MethodologyModalProps> = ({ isOpen, onClose }) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(isOpen, dialogRef, onClose);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="methodology-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-canvas/80 backdrop-blur-sm qurio-backdrop-enter"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-3xl max-h-[88vh] rounded-2xl bg-surface border border-border-subtle shadow-2xl flex flex-col overflow-hidden qurio-modal-enter"
      >
        {/* Header fijo */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-border-subtle/60 bg-surface-card/40 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shrink-0">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="methodology-modal-title"
                className="text-base sm:text-lg font-bold text-content-primary tracking-tight"
              >
                Cómo funciona Qurio
              </h2>
              <p className="text-xs text-content-secondary truncate">
                Cómo practicamos SQL, cómo damos pistas y cómo comprobamos tus respuestas.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de metodología"
            className="p-1.5 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-dim transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cuerpo desplazable */}
        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-6 text-xs text-content-secondary leading-relaxed">
          {/* Sección 1: Cómo aprendes paso a paso */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
              <Layers className="w-3.5 h-3.5" />
              <span>1. Tres formas de practicar</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {PRACTICE_MODES.map((mode) => (
                <div
                  key={mode.step}
                  className="p-3.5 rounded-xl bg-surface-dim/70 border border-border-subtle/50 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold text-cyan-accent uppercase">
                      {mode.step}
                    </span>
                    <Badge variant="mono" size="sm">
                      {mode.badge}
                    </Badge>
                  </div>
                  <h3 className="text-xs font-bold text-content-primary">{mode.title}</h3>
                  <p className="text-[11px] text-content-secondary leading-relaxed">
                    {mode.detail}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-content-secondary leading-relaxed">
              Además, cada reto trae una explicación breve sin spoilers y{' '}
              <strong className="text-content-primary">3 pistas graduales</strong> (idea general, qué cláusulas usar y una plantilla con huecos) para que solo pidas la ayuda que necesitas.
            </p>
          </section>

          {/* Sección 2: Cómo comprobamos tus consultas */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>2. Cómo comprobamos tus consultas</span>
            </div>

            <div className="p-4 rounded-xl bg-surface-dim/70 border border-emerald/25 flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-content-primary">
                <span className="px-2.5 py-1 rounded-md bg-surface border border-border-subtle">
                  Editor SQL
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-content-muted" />
                <span className="px-2.5 py-1 rounded-md bg-surface border border-border-subtle">
                  Revisión de seguridad
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-content-muted" />
                <span className="px-2.5 py-1 rounded-md bg-emerald/10 border border-emerald/30 text-emerald">
                  PostgreSQL 16 aislado
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-content-muted" />
                <span className="px-2.5 py-1 rounded-md bg-cyan-accent/10 border border-cyan-accent/30 text-cyan-accent">
                  Comparación del resultado
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-content-primary">Importa el resultado, no tu estilo:</strong> si usas otros alias o una forma distinta pero correcta de escribir la consulta, también cuenta como válida.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Database className="w-3.5 h-3.5 text-cyan-accent shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-content-primary">Práctica segura:</strong> cada ejecución corre en un entorno de prueba aparte y se deshace al terminar, incluso cuando insertas, actualizas o creas índices.
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Sección 3: Errores reales que vas a dominar */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-streak">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>3. Errores reales que vas a dominar</span>
            </div>

            <div className="flex flex-col gap-2">
              {COMMON_TRAPS.map((trap) => (
                <div
                  key={trap.family}
                  className="p-2.5 px-3.5 rounded-lg bg-surface-dim/50 border border-border-subtle/40 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4"
                >
                  <span className="font-mono text-[11px] font-semibold text-content-primary sm:w-56 shrink-0">
                    {trap.family}
                  </span>
                  <span className="text-[11px] text-content-secondary">{trap.example}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Sección 4: Referencias */}
          <section className="flex flex-col gap-2.5">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-content-muted">
              4. Referencias que inspiran el curso
            </span>

            <div className="grid grid-cols-1 gap-2">
              {ACADEMIC_REFERENCES.map((ref) => (
                <a
                  key={ref.url}
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 px-3 rounded-lg bg-surface-dim/40 hover:bg-surface-card border border-border-subtle/40 hover:border-primary/40 transition-colors flex items-center justify-between gap-3 group"
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-[11px] font-semibold text-content-primary group-hover:text-cyan-accent transition-colors">
                      {ref.citation}
                    </span>
                    <span className="text-[10px] text-content-muted">{ref.note}</span>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-content-muted group-hover:text-cyan-accent shrink-0" />
                </a>
              ))}
            </div>
          </section>
        </div>

        {/* Footer fijo */}
        <div className="px-6 py-3.5 border-t border-border-subtle/50 bg-surface-card/30 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] font-mono text-content-muted hidden sm:inline">
            88 retos validados • 4 rutas (DQL + DML + DDL) • 10 tablas canónicas • 264 pistas progresivas
          </span>
          <Button variant="primary" size="sm" onClick={onClose} className="ml-auto">
            Entendido
          </Button>
        </div>
      </div>
    </div>
  );
};
