export const PRODUCT_TOUR_STORAGE_KEY = 'qurio_product_tour_v1';

export type TourLayer = 'dashboard' | 'workspace';
export type TourLayerStatus = 'completed' | 'skipped';

export interface ProductTourStorageState {
  dashboard?: TourLayerStatus;
  workspace?: TourLayerStatus;
  updatedAt?: string;
}

export interface TourStep {
  id: string;
  layer: TourLayer;
  targetSelector?: string;
  title: string;
  description: string;
  shortcut?: string[];
  placement?: 'top' | 'bottom' | 'left' | 'right' | 'center';
}

export const TOUR_LAYER_LABELS: Record<TourLayer, string> = {
  dashboard: 'Plataforma',
  workspace: 'Editor SQL',
};

export const PRODUCT_TOUR_STEPS: Record<TourLayer, TourStep[]> = {
  dashboard: [
    {
      id: 'dashboard-nav',
      layer: 'dashboard',
      targetSelector: '[data-tour="sidebar-nav"]',
      title: 'Mapa de la plataforma',
      description:
        'Desde aquí accedes a Inicio, Rutas guiadas, Entrevistas cronometradas, Laboratorio SQL libre y la Referencia rápida.',
      placement: 'right',
    },
    {
      id: 'dashboard-search',
      layer: 'dashboard',
      targetSelector: '[data-tour="global-search"]',
      title: 'Búsqueda rápida',
      description:
        'Salta a cualquier reto, guía teórica o tabla del sandbox sin soltar el teclado.',
      shortcut: ['⌘', 'K'],
      placement: 'bottom',
    },
    {
      id: 'dashboard-hero',
      layer: 'dashboard',
      targetSelector: '[data-tour="dashboard-hero"]',
      title: 'Tu siguiente reto y progreso',
      description:
        'Aquí ves tu ruta activa sobre PostgreSQL 16, tu siguiente ejercicio recomendado y el acceso directo para continuar.',
      placement: 'bottom',
    },
    {
      id: 'dashboard-help',
      layer: 'dashboard',
      targetSelector: '[data-tour="tour-help-trigger"]',
      title: 'Vuelve a abrir este recorrido',
      description:
        'Puedes repetir esta guía cuando lo necesites desde la barra superior o pasar ahora al recorrido del editor SQL.',
      placement: 'bottom',
    },
  ],
  workspace: [
    {
      id: 'workspace-spec',
      layer: 'workspace',
      targetSelector: '[data-tour="workspace-spec"]',
      title: 'Consigna, esquema y pistas',
      description:
        'Consulta el enunciado, inspecciona las tablas y columnas reales del sandbox y desbloquea pistas progresivas si te atascas.',
      placement: 'right',
    },
    {
      id: 'workspace-editor',
      layer: 'workspace',
      targetSelector: '[data-tour="workspace-editor"]',
      title: 'Editor SQL con autocompletado',
      description:
        'Escribe tus consultas PostgreSQL con sugerencias de esquema y ejecuta tu evaluación al instante con teclado.',
      shortcut: ['⌘', '↵'],
      placement: 'bottom',
    },
    {
      id: 'workspace-results',
      layer: 'workspace',
      targetSelector: '[data-tour="workspace-results"]',
      title: 'Resultados y evaluación semántica',
      description:
        'Qurio evalúa el conjunto de datos devuelto (filas, columnas, tipos y nulos) y te muestra diferencias claras si falta algo.',
      placement: 'top',
    },
  ],
};

export function readProductTourState(): ProductTourStorageState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return {};
    }
    const raw = window.localStorage.getItem(PRODUCT_TOUR_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};

    const state: ProductTourStorageState = {};
    if (parsed.dashboard === 'completed' || parsed.dashboard === 'skipped') {
      state.dashboard = parsed.dashboard;
    }
    if (parsed.workspace === 'completed' || parsed.workspace === 'skipped') {
      state.workspace = parsed.workspace;
    }
    if (typeof parsed.updatedAt === 'string') {
      state.updatedAt = parsed.updatedAt;
    }
    return state;
  } catch {
    return {};
  }
}

export function saveProductTourLayerStatus(
  layer: TourLayer,
  status: TourLayerStatus
): ProductTourStorageState {
  const nextState: ProductTourStorageState = {
    ...readProductTourState(),
    [layer]: status,
    updatedAt: new Date().toISOString(),
  };
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PRODUCT_TOUR_STORAGE_KEY, JSON.stringify(nextState));
    }
  } catch {
    // Ignorar si localStorage no está disponible
  }
  return nextState;
}
