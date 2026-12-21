import { useState, useCallback, useEffect } from 'react';
import {
  PRODUCT_TOUR_STEPS,
  ProductTourStorageState,
  TourLayer,
  TourStep,
  readProductTourState,
  saveProductTourLayerStatus,
} from '@/lib/productTour';

export interface UseProductTourOptions {
  enabled: boolean;
}

export interface UseProductTourReturn {
  isOpen: boolean;
  activeLayer: TourLayer | null;
  stepIndex: number;
  steps: TourStep[];
  currentStep: TourStep | null;
  totalSteps: number;
  tourState: ProductTourStorageState;
  startTour: (layer: TourLayer) => void;
  nextStep: () => void;
  prevStep: () => void;
  skipTour: () => void;
  completeTour: () => void;
}

export function useProductTour({ enabled }: UseProductTourOptions): UseProductTourReturn {
  const [activeLayer, setActiveLayer] = useState<TourLayer | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [tourState, setTourState] = useState<ProductTourStorageState>(() =>
    readProductTourState()
  );

  // Cerrar inmediatamente si el acceso deja de estar habilitado (ej. cierre de sesión)
  useEffect(() => {
    if (!enabled) {
      setActiveLayer(null);
      setStepIndex(0);
    }
  }, [enabled]);

  const steps = activeLayer ? PRODUCT_TOUR_STEPS[activeLayer] : [];
  const totalSteps = steps.length;
  const currentStep = activeLayer && steps[stepIndex] ? steps[stepIndex] : null;

  const startTour = useCallback(
    (layer: TourLayer) => {
      if (!enabled) return;
      setActiveLayer(layer);
      setStepIndex(0);
    },
    [enabled]
  );

  const completeTour = useCallback(() => {
    if (!activeLayer) return;
    const nextState = saveProductTourLayerStatus(activeLayer, 'completed');
    setTourState(nextState);
    setActiveLayer(null);
    setStepIndex(0);
  }, [activeLayer]);

  const skipTour = useCallback(() => {
    if (!activeLayer) return;
    const nextState = saveProductTourLayerStatus(activeLayer, 'skipped');
    setTourState(nextState);
    setActiveLayer(null);
    setStepIndex(0);
  }, [activeLayer]);

  const nextStep = useCallback(() => {
    if (!activeLayer) return;
    const layerSteps = PRODUCT_TOUR_STEPS[activeLayer];
    if (stepIndex < layerSteps.length - 1) {
      setStepIndex((prev) => prev + 1);
      return;
    }
    const nextState = saveProductTourLayerStatus(activeLayer, 'completed');
    setTourState(nextState);
    setActiveLayer(null);
    setStepIndex(0);
  }, [activeLayer, stepIndex]);

  const prevStep = useCallback(() => {
    setStepIndex((prev) => Math.max(0, prev - 1));
  }, []);

  return {
    isOpen: Boolean(enabled && activeLayer),
    activeLayer,
    stepIndex,
    steps,
    currentStep,
    totalSteps,
    tourState,
    startTour,
    nextStep,
    prevStep,
    skipTour,
    completeTour,
  };
}
