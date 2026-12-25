import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Database,
  Lightbulb,
  Zap,
  Table2,
  Sparkles,
  CheckCircle2,
  Copy,
  Check,
  Code2,
  Layers,
  Lock,
  Unlock,
  GitFork,
} from 'lucide-react';
import { Exercise, SampleTableData } from '@/types';
import { Badge } from '@/components/atoms/Badge/Badge';
import { Button } from '@/components/atoms/Button/Button';
import { ErDiagramModal } from '@/components/organisms/ErDiagramModal/ErDiagramModal';
import { ModuleGuideModal } from '@/components/organisms/ModuleGuideModal/ModuleGuideModal';
import { getModuleGuide } from '@/lib/moduleGuides';
import { persistence } from '@/lib/persistence';
import { SAMPLE_TABLE_PRODUCTOS, SAMPLE_TABLE_CLIENTES } from '@/lib/fallbackCurriculum';
import { cn } from '@/lib/utils';
import { formatSqlProse, highlightSqlBlock } from '@/lib/format';

export interface ExerciseSpecPanelProps {
  exercise: Exercise;
  unlockedHintsCount: number;
  onUnlockHint: () => void;
  isCompleted?: boolean;
  failedAttemptsCount?: number;
  isSolutionRevealed?: boolean;
  solutionQuery?: string | null;
  onOpenRevealModal?: () => void;
  onLoadSolutionIntoEditor?: (sql: string) => void;
  isAdmin?: boolean;
  onAdminUnlockAllHints?: () => void;
  onAdminInstantReveal?: () => void;
  guideReadVersion?: number;
  className?: string;
}

type SpecTab = 'guide' | 'sample' | 'schema' | 'hints' | 'solution';

export const ExerciseSpecPanel: React.FC<ExerciseSpecPanelProps> = ({
  exercise,
  unlockedHintsCount,
  onUnlockHint,
  isCompleted,
  failedAttemptsCount = 0,
  isSolutionRevealed = false,
  solutionQuery,
  onOpenRevealModal,
  onLoadSolutionIntoEditor,
  isAdmin = false,
  onAdminUnlockAllHints,
  onAdminInstantReveal,
  guideReadVersion = 0,
  className,
}) => {
  const [activeTab, setActiveTab] = useState<SpecTab>('guide');
  const [selectedTableIndex, setSelectedTableIndex] = useState(0);
  const [checkedObjectives, setCheckedObjectives] = useState<Record<number, boolean>>({});
  const [copiedCol, setCopiedCol] = useState<string | null>(null);
  const [copiedSolution, setCopiedSolution] = useState(false);
  const [erDiagramOpen, setErDiagramOpen] = useState(false);
  const [moduleGuideOpen, setModuleGuideOpen] = useState(false);
  const [isGuideRead, setIsGuideRead] = useState(() =>
    persistence.isModuleGuideRead(exercise.module_id)
  );

  const activeModuleGuide = getModuleGuide(exercise.module_id) || null;

  useEffect(() => {
    setIsGuideRead(persistence.isModuleGuideRead(exercise.module_id));
  }, [exercise.module_id, guideReadVersion]);

  // Cambiar a la pestaña de solución automáticamente si se acaba de desbloquear
  useEffect(() => {
    if (isSolutionRevealed && solutionQuery) {
      setActiveTab('solution');
    }
  }, [isSolutionRevealed, solutionQuery]);

  // Reiniciar el índice de tabla de muestra al cambiar de ejercicio
  useEffect(() => {
    setSelectedTableIndex(0);
  }, [exercise.id]);

  // Sincronizar checklist automáticamente si el reto está completado o aprobado
  useEffect(() => {
    if ((isCompleted || exercise.is_completed) && exercise.objectives) {
      const allChecked: Record<number, boolean> = {};
      exercise.objectives.forEach((_, idx) => {
        allChecked[idx] = true;
      });
      setCheckedObjectives(allChecked);
    } else {
      setCheckedObjectives({});
    }
  }, [isCompleted, exercise.id, exercise.is_completed]);

  // Esquema de tablas del dataset relacional para consulta rápida (10 tablas canónicas)
  const schemaTables = [
    {
      name: 'clientes',
      columns: ['cliente_id (PK, INT)', 'nombre (VARCHAR)', 'apellido (VARCHAR)', 'email (VARCHAR)', 'ciudad (VARCHAR)', 'pais (VARCHAR)', 'fecha_registro (DATE)'],
    },
    {
      name: 'categorias',
      columns: ['categoria_id (PK, INT)', 'nombre_categoria (VARCHAR)', 'descripcion (TEXT)'],
    },
    {
      name: 'proveedores',
      columns: ['proveedor_id (PK, INT)', 'nombre_proveedor (VARCHAR)', 'pais (VARCHAR)', 'telefono (VARCHAR)'],
    },
    {
      name: 'productos',
      columns: ['producto_id (PK, INT)', 'categoria_id (FK)', 'proveedor_id (FK)', 'nombre_producto (VARCHAR)', 'precio (NUMERIC)', 'stock (INT)'],
    },
    {
      name: 'pedidos',
      columns: ['pedido_id (PK, INT)', 'cliente_id (FK)', 'fecha_pedido (DATE)', 'estado_pedido (VARCHAR)', 'total (NUMERIC)'],
    },
    {
      name: 'detalle_pedidos',
      columns: ['detalle_id (PK, INT)', 'pedido_id (FK)', 'producto_id (FK)', 'cantidad (INT)', 'precio_unitario (NUMERIC)'],
    },
    {
      name: 'almacenes',
      columns: ['almacen_id (PK, INT)', 'nombre_almacen (VARCHAR)', 'ciudad (VARCHAR)', 'capacidad_m2 (INT)'],
    },
    {
      name: 'inventario',
      columns: ['almacen_id (PK, FK)', 'producto_id (PK, FK)', 'cantidad_disponible (INT)', 'ultima_actualizacion (TIMESTAMP)'],
    },
    {
      name: 'facturas',
      columns: ['factura_id (PK, INT)', 'pedido_id (FK)', 'fecha_emision (DATE)', 'monto_total (NUMERIC)', 'estado_factura (VARCHAR)'],
    },
    {
      name: 'pagos',
      columns: ['pago_id (PK, INT)', 'factura_id (FK)', 'metodo_pago (VARCHAR)', 'monto (NUMERIC)', 'fecha_pago (DATE)', 'estado_pago (VARCHAR)'],
    },
  ];

  const totalHints = exercise.hints ? exercise.hints.length : 0;
  const nextPenaltyPercent = Math.min(45, (unlockedHintsCount + 1) * 15);
  const nextAwardedXp = Math.max(
    0,
    Math.floor((exercise.xp_reward || 0) * (1 - nextPenaltyPercent / 100))
  );

  const sampleTables: SampleTableData[] =
    exercise.sample_tables && exercise.sample_tables.length > 0
      ? exercise.sample_tables
      : [SAMPLE_TABLE_PRODUCTOS, SAMPLE_TABLE_CLIENTES];

  const activeSampleTable = sampleTables[selectedTableIndex] || sampleTables[0];

  const toggleObjective = (index: number) => {
    setCheckedObjectives((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const handleCopyColumn = (colName: string) => {
    navigator.clipboard.writeText(colName);
    setCopiedCol(colName);
    setTimeout(() => setCopiedCol(null), 1500);
  };

  return (
    <div className={cn('flex flex-col h-full bg-surface-dim select-none overflow-hidden', className)}>
      {/* Header del Reto: Módulo, Título y Recompensa */}
      <div className="p-4 border-b border-border-subtle bg-surface-card/40 flex flex-col gap-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge
              variant={
                exercise.difficulty === 'Principiante'
                  ? 'emerald'
                  : exercise.difficulty === 'Intermedio'
                  ? 'cyan'
                  : 'amber'
              }
              size="sm"
            >
              {exercise.difficulty}
            </Badge>
            <Badge
              variant={
                exercise.exercise_type === 'debug'
                  ? 'amber'
                  : exercise.exercise_type === 'complete'
                  ? 'cyan'
                  : 'mono'
              }
              size="sm"
            >
              {exercise.exercise_type === 'debug'
                ? 'Depurar'
                : exercise.exercise_type === 'complete'
                ? 'Completar'
                : 'Escribir'}
            </Badge>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-amber-streak shrink-0">
            <Zap className="w-3.5 h-3.5 fill-amber-streak" />
            <span>+{exercise.xp_reward} XP</span>
          </div>
        </div>

        <h1 className="text-sm sm:text-base font-bold text-content-primary tracking-tight leading-snug">
          {exercise.title}
        </h1>
      </div>

      {/* Barra de Pestañas de Navegación Didáctica (Estilo SQLBolt) */}
      <div className="flex items-center px-3 pt-2 border-b border-border-subtle/70 bg-surface/40 gap-1 shrink-0 overflow-x-auto text-[11px] font-mono">
        <button
          type="button"
          onClick={() => setActiveTab('guide')}
          className={cn(
            'flex items-center gap-1.5 px-2.5 py-1.5 rounded-t-lg transition-all border-b-2',
            activeTab === 'guide'
              ? 'text-primary border-primary bg-surface/80 font-semibold'
              : 'text-content-muted border-transparent hover:text-content-primary hover:bg-surface/30'
          )}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Guía & Reto</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sample')}
          className={cn(
            'flex items-center gap-1.5 px-2.5 py-1.5 rounded-t-lg transition-all border-b-2',
            activeTab === 'sample'
              ? 'text-cyan-accent border-cyan-accent bg-surface/80 font-semibold'
              : 'text-content-muted border-transparent hover:text-content-primary hover:bg-surface/30'
          )}
          title="Ver datos reales de muestra en la tabla"
        >
          <Table2 className="w-3.5 h-3.5 text-cyan-accent" />
          <span>Muestra</span>
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-accent animate-pulse" />
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('schema')}
          className={cn(
            'flex items-center gap-1.5 px-2.5 py-1.5 rounded-t-lg transition-all border-b-2',
            activeTab === 'schema'
              ? 'text-indigo-400 border-indigo-400 bg-surface/80 font-semibold'
              : 'text-content-muted border-transparent hover:text-content-primary hover:bg-surface/30'
          )}
        >
          <Database className="w-3.5 h-3.5" />
          <span>Esquema</span>
        </button>

        {isSolutionRevealed && (
          <button
            type="button"
            onClick={() => setActiveTab('solution')}
            className={cn(
              'flex items-center gap-1.5 px-2.5 py-1.5 rounded-t-lg transition-all border-b-2',
              activeTab === 'solution'
                ? 'text-amber-streak border-amber-streak bg-surface/80 font-semibold'
                : 'text-amber-streak/70 border-transparent hover:text-amber-streak hover:bg-surface/30'
            )}
            title="Ver la solución oficial desbloqueada"
          >
            <Unlock className="w-3.5 h-3.5 text-amber-streak" />
            <span>Solución</span>
            <span className="w-1.5 h-1.5 rounded-full bg-amber-streak animate-pulse" />
          </button>
        )}

        {totalHints > 0 && (
          <button
            type="button"
            onClick={() => setActiveTab('hints')}
            className={cn(
              'flex items-center gap-1.5 px-2.5 py-1.5 rounded-t-lg transition-all border-b-2 ml-auto',
              activeTab === 'hints'
                ? 'text-amber-streak border-amber-streak bg-surface/80 font-semibold'
                : 'text-content-muted border-transparent hover:text-content-primary hover:bg-surface/30'
            )}
          >
            <Lightbulb className="w-3.5 h-3.5 text-amber-streak" />
            <span>Pistas ({unlockedHintsCount}/{totalHints})</span>
          </button>
        )}
      </div>

      {/* Contenido Dinámico de la Pestaña Activa */}
      <div className="p-4 flex flex-col gap-5 flex-1 overflow-y-auto">
        {/* ==================================================================== */}
        {/* PESTAÑA 1: GUÍA & RETO DIDÁCTICO */}
        {/* ==================================================================== */}
        {activeTab === 'guide' && (
          <div className="flex flex-col gap-5 animate-fadeIn">
            {/* Aviso contextual de modalidad (Depurar / Completar) */}
            {exercise.exercise_type === 'debug' && (
              <div className="p-3 rounded-xl bg-amber-streak/10 border border-amber-streak/30 text-[11px] text-content-secondary leading-relaxed">
                <strong className="text-amber-streak font-semibold">Modo Depuración:</strong>{' '}
                el editor ya contiene una consulta inicial que puede ejecutarse, pero devuelve un resultado incorrecto. Encuentra el error lógico y corrígela.
              </div>
            )}
            {exercise.exercise_type === 'complete' && (
              <div className="p-3 rounded-xl bg-cyan-accent/10 border border-cyan-accent/30 text-[11px] text-content-secondary leading-relaxed">
                <strong className="text-cyan-accent font-semibold">Modo Completación:</strong>{' '}
                ya tienes la estructura base en el editor. Completa los bloques marcados con{' '}
                <code className="font-mono text-cyan-accent">/* completa aquí */</code> para resolver el reto.
              </div>
            )}

            {/* Banner contextual de guía no leída */}
            {activeModuleGuide && !isGuideRead && (
              <div className="flex flex-col gap-2.5 p-3.5 rounded-xl bg-primary/[0.08] border border-primary/30 shadow-sm">
                <div className="flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center shrink-0 mt-0.5">
                    <BookOpen className="w-3.5 h-3.5 text-primary-light" />
                  </div>
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="text-xs font-bold text-content-primary leading-snug">
                      ¿Primera vez en {activeModuleGuide.title}?
                    </span>
                    <p className="text-[11px] text-content-secondary leading-relaxed">
                      Revisa el diagrama visual y 2 ejemplos resueltos antes de escribir tu consulta. No consume XP.
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setModuleGuideOpen(true)}
                    leftIcon={<BookOpen className="w-3.5 h-3.5" />}
                    className="text-xs"
                  >
                    Leer guía (~2 min)
                  </Button>
                </div>
              </div>
            )}

            {/* Tarjeta de Concepto Clave y Sintaxis de Referencia (Micro-Learning) */}
            {exercise.concept && (
              <div className="flex flex-col gap-2.5 p-3.5 rounded-xl bg-gradient-to-br from-surface to-primary/[0.04] border border-border-subtle/80 shadow-sm">
                <div className="flex items-center justify-between text-[11px] font-mono font-semibold uppercase tracking-wider text-primary gap-2">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-primary" />
                    Concepto clave y sintaxis
                  </span>
                  {activeModuleGuide ? (
                    <button
                      type="button"
                      onClick={() => setModuleGuideOpen(true)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 hover:bg-primary/20 border border-primary/25 text-[10px] font-mono text-primary-light normal-case transition-colors"
                      title="Abrir guía teórica completa y diagrama visual de este módulo"
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>Guía del módulo</span>
                    </button>
                  ) : (
                    <span className="text-[10px] text-content-muted font-normal">Guía paso a paso</span>
                  )}
                </div>

                <p className="text-xs text-content-secondary leading-relaxed">
                  {formatSqlProse(exercise.concept.summary)}
                </p>

                {/* Bloque de Sintaxis */}
                {exercise.concept.syntax && (
                  <div className="p-2.5 rounded-lg bg-surface-card border border-border-subtle font-mono text-[11px] overflow-x-auto leading-relaxed shadow-inner [font-variant-ligatures:none]">
                    <pre className="m-0 font-mono">
                      <code>{highlightSqlBlock(exercise.concept.syntax)}</code>
                    </pre>
                  </div>
                )}

                {/* Puntos Clave */}
                {exercise.concept.key_points && exercise.concept.key_points.length > 0 && (
                  <ul className="flex flex-col gap-1.5 pt-1 border-t border-border-subtle/40 text-[11px] text-content-secondary font-sans">
                    {exercise.concept.key_points.map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-1.5 leading-relaxed">
                        <span className="text-primary font-bold shrink-0 mt-0.5">•</span>
                        <span>{formatSqlProse(pt)}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Nota de Orden de Ejecución y Respaldo de Motor */}
                {exercise.concept.execution_order_note && (
                  <div className="mt-1 p-2.5 rounded-lg bg-cyan-accent/10 border border-cyan-accent/25 text-[11px] text-cyan-600 dark:text-cyan-accent leading-relaxed flex flex-col gap-1.5">
                    <div className="flex items-start gap-2">
                      <Layers className="w-3.5 h-3.5 shrink-0 text-cyan-accent mt-0.5" />
                      <span>{formatSqlProse(exercise.concept.execution_order_note)}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-cyan-accent/15 text-[10px] font-mono text-content-muted">
                      <span>PostgreSQL 16 Sandbox</span>
                      <span>Evaluación Semántica de Conjuntos</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Instrucciones del Reto */}
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-cyan-accent flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                Instrucciones
              </span>
              <div className="text-xs text-content-secondary leading-relaxed bg-surface/50 p-3 rounded-xl border border-border-subtle/60 shadow-sm">
                <p>{formatSqlProse(exercise.prompt)}</p>

                {/* Botón rápido para inspeccionar la tabla en la pestaña muestra */}
                <div className="mt-3 pt-2.5 border-t border-border-subtle/40 flex items-center justify-between text-[11px] font-mono text-content-muted">
                  <span>¿Quieres ver los datos reales?</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('sample')}
                    className="text-cyan-accent hover:underline flex items-center gap-1 font-semibold"
                  >
                    <Table2 className="w-3 h-3 text-cyan-accent" />
                    <span>Ver datos de muestra</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Sub-Objetivos Progresivos (Checklist estilo SQLBolt) */}
            {exercise.objectives && exercise.objectives.length > 0 && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-[11px] font-mono font-semibold uppercase tracking-wider text-content-secondary">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className={cn("w-3.5 h-3.5", Object.values(checkedObjectives).filter(Boolean).length === exercise.objectives.length ? "text-emerald" : "text-cyan-accent")} />
                    <span>Objetivos ({Object.values(checkedObjectives).filter(Boolean).length}/{exercise.objectives.length})</span>
                    {Object.values(checkedObjectives).filter(Boolean).length === exercise.objectives.length && (
                      <span className="text-[10px] text-emerald bg-emerald/10 px-1.5 py-0.2 rounded border border-emerald/30 font-bold ml-1 animate-fadeIn">
                        ✓ Cumplidos
                      </span>
                    )}
                  </span>
                  <span className="text-[10px] text-content-muted font-normal">Checklist interactivo</span>
                </div>

                <div className="flex flex-col gap-1.5">
                  {exercise.objectives.map((obj, idx) => {
                    const isChecked = !!checkedObjectives[idx];
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleObjective(idx)}
                        className={cn(
                          'flex items-center gap-2.5 p-2 rounded-lg border text-left text-xs font-mono transition-all',
                          isChecked
                            ? 'bg-emerald/10 border-emerald/30 text-content-primary line-through opacity-80'
                            : 'bg-surface-card border-border-subtle/70 text-content-secondary hover:text-content-primary hover:border-primary/40'
                        )}
                      >
                        <span
                          className={cn(
                            'w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors',
                            isChecked
                              ? 'bg-emerald border-emerald text-canvas'
                              : 'border-border-subtle bg-surface'
                          )}
                        >
                          {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span className="leading-snug font-sans">{formatSqlProse(obj)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================================================================== */}
        {/* PESTAÑA 2: DATOS DE MUESTRA REALES DE LA TABLA (Novedad SQLBolt) */}
        {/* ==================================================================== */}
        {activeTab === 'sample' && (
          <div className="flex flex-col gap-4 animate-fadeIn">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-cyan-accent flex items-center gap-1.5">
                <Table2 className="w-3.5 h-3.5 text-cyan-accent" />
                Previsualización de Filas de Muestra
              </span>
              <p className="text-xs text-content-secondary">
                Registros reales del Sandbox PostgreSQL para entender la estructura de datos antes de escribir tu consulta.
              </p>
            </div>

            {/* Selector de Tabla si hay múltiples tablas relacionadas */}
            {sampleTables.length > 1 && (
              <div className="flex items-center gap-1.5 p-1 rounded-lg bg-surface border border-border-subtle/80 overflow-x-auto">
                {sampleTables.map((tbl, idx) => (
                  <button
                    key={tbl.tableName}
                    type="button"
                    onClick={() => setSelectedTableIndex(idx)}
                    className={cn(
                      'px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors shrink-0',
                      selectedTableIndex === idx
                        ? 'bg-primary text-white font-semibold shadow-sm'
                        : 'text-content-muted hover:text-content-primary hover:bg-surface-dim'
                    )}
                  >
                    {tbl.tableName}
                  </button>
                ))}
              </div>
            )}

            {/* Grid Tabular de Muestra */}
            <div className="flex flex-col rounded-xl border border-border-subtle/80 bg-surface overflow-hidden shadow-sm">
              <div className="px-3 py-2 bg-surface-card border-b border-border-subtle/80 flex items-center justify-between text-xs font-mono">
                <span className="font-bold text-content-primary flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5 text-cyan-accent" />
                  <span>Tabla: {activeSampleTable.tableName}</span>
                </span>
                <span className="text-[10px] text-content-muted">
                  {activeSampleTable.rows.length} filas de ejemplo
                </span>
              </div>

              <div className="overflow-x-auto max-h-64">
                <table className="w-full text-left font-mono text-[11px] border-collapse">
                  <thead>
                    <tr className="bg-surface-dim/80 border-b border-border-subtle/70 text-content-muted uppercase tracking-wider text-[10px]">
                      {activeSampleTable.columns.map((col) => (
                        <th key={col} className="p-2 whitespace-nowrap font-medium">
                          <div className="flex items-center justify-between gap-1 group">
                            <span>{col}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyColumn(col)}
                              className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-surface transition-opacity"
                              title={`Copiar nombre '${col}'`}
                            >
                              {copiedCol === col ? (
                                <Check className="w-3 h-3 text-emerald" />
                              ) : (
                                <Copy className="w-3 h-3 text-content-muted" />
                              )}
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle/40">
                    {activeSampleTable.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-surface-hover/50 transition-colors">
                        {row.map((val, cIdx) => (
                          <td key={cIdx} className="p-2 whitespace-nowrap text-content-secondary">
                            {val === null ? (
                              <span className="text-[10px] px-1 py-0.5 rounded bg-surface-card text-content-muted italic">
                                NULL
                              </span>
                            ) : typeof val === 'number' ? (
                              <span className="text-amber-streak font-medium">{val}</span>
                            ) : (
                              <span>{String(val)}</span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <p className="text-[11px] text-content-muted font-mono italic">
              💡 Haz hover sobre el nombre de cualquier columna para copiar su identificador al portapapeles.
            </p>
          </div>
        )}

        {/* ==================================================================== */}
        {/* PESTAÑA 3: ESQUEMA RELACIONAL Y TIPOS POSTGRESQL */}
        {/* ==================================================================== */}
        {activeTab === 'schema' && (
          <div className="flex flex-col gap-3 font-mono text-[11px] animate-fadeIn">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-indigo-400" />
                Esquema Completo (Ecommerce DB)
              </span>

              <button
                type="button"
                onClick={() => setErDiagramOpen(true)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-surface-card border border-border-subtle hover:border-cyan-accent/50 text-[10px] text-cyan-accent font-semibold transition-colors"
                title="Ver Diagrama Entidad-Relación de las 10 tablas"
              >
                <GitFork className="w-3 h-3" />
                <span>Diagrama ER</span>
              </button>
            </div>

            {schemaTables.map((tbl) => (
              <div
                key={tbl.name}
                className="p-2.5 rounded-lg bg-surface-card border border-border-subtle/80 flex flex-col gap-1.5 shadow-sm"
              >
                <div className="flex items-center justify-between text-content-primary font-bold">
                  <span className="flex items-center gap-1.5">
                    <Table2 className="w-3.5 h-3.5 text-indigo-400" />
                    {tbl.name}
                  </span>
                  <span className="text-[10px] text-content-muted font-normal">public</span>
                </div>
                <div className="flex flex-col gap-0.5 pt-1.5 border-t border-border-subtle/30">
                  {tbl.columns.map((col, idx) => {
                    const parts = col.split(' ');
                    const colName = parts[0];
                    const colType = parts.slice(1).join(' ');
                    return (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-[11px] py-0.5 px-1 rounded hover:bg-surface-hover/40"
                      >
                        <span className="text-content-secondary font-mono">{colName}</span>
                        <span className="text-[10px] text-content-muted font-mono">{colType}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ==================================================================== */}
        {/* PESTAÑA 4: PISTAS PROGRESIVAS */}
        {/* ==================================================================== */}
        {activeTab === 'hints' && totalHints > 0 && (
          <div className="flex flex-col gap-3 animate-fadeIn">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-amber-streak flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-streak" />
                Pistas Progresivas ({unlockedHintsCount}/{totalHints})
              </span>

              {unlockedHintsCount < totalHints && (
                <button
                  type="button"
                  onClick={onUnlockHint}
                  className="text-[11px] font-mono text-cyan-accent hover:underline flex items-center gap-1"
                >
                  <span>
                    Revelar pista (-{nextPenaltyPercent}% de este reto → +{nextAwardedXp} XP)
                  </span>
                </button>
              )}
            </div>

            {unlockedHintsCount < totalHints && (
              <p className="text-[11px] text-content-muted leading-relaxed -mt-1">
                Las pistas nunca restan tu XP acumulado; solo reducen la recompensa al resolver este reto.
              </p>
            )}

            {isAdmin && (
              <div className="p-3 rounded-xl bg-cyan-accent/10 border border-cyan-accent/30 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-cyan-accent font-semibold">QA Admin:</span>
                <div className="flex items-center gap-2 flex-wrap">
                  {onAdminUnlockAllHints && unlockedHintsCount < totalHints && (
                    <button
                      type="button"
                      onClick={onAdminUnlockAllHints}
                      className="px-2 py-1 rounded bg-surface-card border border-cyan-accent/40 text-cyan-accent hover:bg-cyan-accent/15 transition-colors"
                    >
                      Desbloquear {totalHints} pistas
                    </button>
                  )}
                  {onAdminInstantReveal && !isSolutionRevealed && (
                    <button
                      type="button"
                      onClick={onAdminInstantReveal}
                      className="px-2 py-1 rounded bg-surface-card border border-amber-streak/40 text-amber-streak hover:bg-amber-streak/15 transition-colors"
                    >
                      Revelar Solución (QA)
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2">
              {exercise.hints?.slice(0, unlockedHintsCount).map((hint, index) => {
                const levelLabels = [
                  'Nivel 1 • Idea general',
                  'Nivel 2 • Estructura SQL',
                  'Nivel 3 • Plantilla guiada',
                ];
                return (
                  <div
                    key={index}
                    className="p-3 rounded-lg bg-surface-card border border-amber-streak/30 text-xs text-content-secondary flex flex-col gap-1 animate-fadeIn shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-amber-streak font-semibold">
                        Pista #{index + 1} ({levelLabels[index] || 'Ayuda progresiva'})
                      </span>
                    </div>
                    <p className="leading-relaxed">{formatSqlProse(hint)}</p>
                  </div>
                );
              })}

              {unlockedHintsCount === 0 && (
                <div className="p-4 rounded-xl bg-surface-card/40 border border-border-subtle/50 text-center flex flex-col items-center gap-2">
                  <Lightbulb className="w-6 h-6 text-amber-streak opacity-80" />
                  <p className="text-xs text-content-muted">
                    ¿Te trabaste? Las pistas van de menor a mayor detalle (idea general → estructura → plantilla con huecos).
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-1 text-cyan-accent"
                    onClick={onUnlockHint}
                  >
                    Desbloquear Nivel 1: Enfoque Conceptual (-15% XP)
                  </Button>
                </div>
              )}

              {/* Sección de Solución Oficial (Bloqueada a 2 intentos fallidos) */}
              <div className="pt-3 border-t border-border-subtle/40 flex flex-col gap-2">
                {isSolutionRevealed ? (
                  <div className="p-3.5 rounded-xl bg-surface-card border border-emerald/30 flex flex-col gap-2 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-mono font-semibold text-emerald">
                      <span className="flex items-center gap-1.5">
                        <Unlock className="w-3.5 h-3.5" />
                        Solución Oficial Desbloqueada
                      </span>
                      <Badge variant="mono" size="sm">0 XP</Badge>
                    </div>
                    <p className="text-[11px] text-content-secondary leading-relaxed">
                      La consulta oficial de referencia está disponible para su estudio en la pestaña dedicada.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveTab('solution')}
                      className="text-xs border-emerald/40 text-emerald hover:bg-emerald/10 mt-1"
                    >
                      Ver solución oficial
                    </Button>
                  </div>
                ) : failedAttemptsCount < 2 ? (
                  <div className="p-3.5 rounded-xl bg-surface-card/50 border border-border-subtle/60 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs font-mono text-content-muted">
                      <span className="flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-content-muted" />
                        Solución oficial
                      </span>
                      <span className="text-[10px] font-mono">{failedAttemptsCount}/2 intentos fallidos</span>
                    </div>
                    <p className="text-[11px] text-content-muted leading-relaxed">
                      La solución oficial se desbloquea después de 2 intentos fallidos en este ejercicio.
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled
                      className="text-xs opacity-50 cursor-not-allowed justify-start px-0 text-content-muted"
                    >
                      Ver solución (bloqueado • {failedAttemptsCount}/2 intentos)
                    </Button>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-amber-streak/10 border border-amber-streak/30 flex flex-col gap-2 animate-fadeIn shadow-sm">
                    <div className="flex items-center justify-between text-xs font-mono font-semibold text-amber-streak">
                      <span className="flex items-center gap-1.5">
                        <Unlock className="w-3.5 h-3.5" />
                        ¿Atascado tras varios intentos?
                      </span>
                      <Badge variant="amber" size="sm">{failedAttemptsCount} intentos</Badge>
                    </div>
                    <p className="text-[11px] text-content-secondary leading-relaxed">
                      Ya acumulaste 2 intentos fallidos. Puedes ver la solución oficial ahora (otorgará 0 XP).
                    </p>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={onOpenRevealModal}
                      leftIcon={<Unlock className="w-3.5 h-3.5" />}
                      className="text-xs bg-amber-streak text-canvas font-bold hover:bg-amber-streak/90 border-transparent shadow-glow-amber mt-1"
                    >
                      Ver solución oficial
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* PESTAÑA 5: SOLUCIÓN OFICIAL DESBLOQUEADA */}
        {/* ==================================================================== */}
        {activeTab === 'solution' && isSolutionRevealed && solutionQuery && (
          <div className="flex flex-col gap-4 animate-fadeIn font-mono">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-streak flex items-center gap-1.5">
                <Unlock className="w-3.5 h-3.5 text-amber-streak" />
                Solución oficial
              </span>
              <Badge variant="amber" size="sm">
                0 XP
              </Badge>
            </div>

            <div className="p-3 rounded-lg bg-surface-card border border-amber-streak/30 text-xs text-content-secondary leading-relaxed">
              <span className="font-semibold text-content-primary">Explicación de la solución:</span>
              <p className="mt-1 font-sans">
                {formatSqlProse(
                  exercise.concept?.summary ||
                    'Esta consulta resuelve el reto con cláusulas estándar de PostgreSQL.'
                )}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-[11px] text-content-muted">
                <span>Consulta SQL:</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(solutionQuery);
                    setCopiedSolution(true);
                    setTimeout(() => setCopiedSolution(false), 1500);
                  }}
                  className="hover:text-content-primary flex items-center gap-1 transition-colors"
                >
                  {copiedSolution ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald" />
                      <span className="text-emerald">Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar SQL</span>
                    </>
                  )}
                </button>
              </div>

              <pre className="p-3.5 rounded-xl bg-canvas border border-border-subtle text-xs overflow-x-auto whitespace-pre font-mono leading-relaxed shadow-inner [font-variant-ligatures:none]">
                <code>{highlightSqlBlock(solutionQuery)}</code>
              </pre>

              {onLoadSolutionIntoEditor && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onLoadSolutionIntoEditor(solutionQuery)}
                  leftIcon={<Code2 className="w-3.5 h-3.5 text-cyan-accent" />}
                  className="mt-2 text-xs border-cyan-accent/30 text-content-primary hover:border-cyan-accent hover:bg-cyan-accent/10"
                >
                  Cargar en el editor y ejecutar
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      <ErDiagramModal
        isOpen={erDiagramOpen}
        onClose={() => setErDiagramOpen(false)}
      />

      <ModuleGuideModal
        guide={activeModuleGuide}
        isOpen={moduleGuideOpen}
        onClose={() => setModuleGuideOpen(false)}
        onGuideRead={() => setIsGuideRead(true)}
      />
    </div>
  );
};
