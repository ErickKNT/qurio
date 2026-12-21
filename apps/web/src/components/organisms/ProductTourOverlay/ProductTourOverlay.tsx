import React, { useEffect, useState, useRef, useCallback } from 'react';
import { ArrowLeft, ArrowRight, Compass, X, Code2 } from 'lucide-react';
import { Button, KbdShortcut } from '@/components/atoms';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { TOUR_LAYER_LABELS, TourLayer, TourStep } from '@/lib/productTour';
import { cn } from '@/lib/utils';

export interface ProductTourOverlayProps {
  isOpen: boolean;
  layer: TourLayer | null;
  step: TourStep | null;
  stepIndex: number;
  totalSteps: number;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
  onContinueToWorkspace?: () => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const SPOTLIGHT_PADDING = 6;
const VIEWPORT_MARGIN = 12;
const CARD_GAP = 14;
const CARD_DEFAULT_WIDTH = 340;
const CARD_ESTIMATED_HEIGHT = 230;

function isRectVisible(rect: DOMRect): boolean {
  if (typeof window === 'undefined') return false;
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    rect.right > 0 &&
    rect.left < window.innerWidth &&
    rect.bottom > 0 &&
    rect.top < window.innerHeight
  );
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

function computeCardPosition(
  rect: SpotlightRect,
  placement: TourStep['placement'] = 'bottom',
  cardHeight: number
): React.CSSProperties {
  if (typeof window === 'undefined') {
    return {};
  }
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(CARD_DEFAULT_WIDTH, vw - VIEWPORT_MARGIN * 2);
  const height = cardHeight || CARD_ESTIMATED_HEIGHT;

  let top = rect.top + rect.height + CARD_GAP;
  let left = rect.left;

  switch (placement) {
    case 'right': {
      const fitsRight = rect.left + rect.width + CARD_GAP + width <= vw - VIEWPORT_MARGIN;
      if (fitsRight) {
        left = rect.left + rect.width + CARD_GAP;
        top = rect.top;
      } else {
        left = rect.left;
        top = rect.top + rect.height + CARD_GAP;
      }
      break;
    }
    case 'left': {
      const fitsLeft = rect.left - CARD_GAP - width >= VIEWPORT_MARGIN;
      if (fitsLeft) {
        left = rect.left - CARD_GAP - width;
        top = rect.top;
      } else {
        left = rect.left;
        top = rect.top + rect.height + CARD_GAP;
      }
      break;
    }
    case 'top': {
      const fitsTop = rect.top - CARD_GAP - height >= VIEWPORT_MARGIN;
      if (fitsTop) {
        top = rect.top - CARD_GAP - height;
        left = rect.left + rect.width / 2 - width / 2;
      } else {
        top = rect.top + rect.height + CARD_GAP;
        left = rect.left + rect.width / 2 - width / 2;
      }
      break;
    }
    case 'bottom':
    default: {
      const fitsBottom = rect.top + rect.height + CARD_GAP + height <= vh - VIEWPORT_MARGIN;
      if (fitsBottom) {
        top = rect.top + rect.height + CARD_GAP;
      } else {
        top = rect.top - CARD_GAP - height;
      }
      left = rect.left + rect.width / 2 - width / 2;
      break;
    }
  }

  return {
    top: `${clamp(top, VIEWPORT_MARGIN, vh - height - VIEWPORT_MARGIN)}px`,
    left: `${clamp(left, VIEWPORT_MARGIN, vw - width - VIEWPORT_MARGIN)}px`,
    width: `${width}px`,
  };
}

export const ProductTourOverlay: React.FC<ProductTourOverlayProps> = ({
  isOpen,
  layer,
  step,
  stepIndex,
  totalSteps,
  onNext,
  onPrev,
  onSkip,
  onContinueToWorkspace,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);
  const [cardHeight, setCardHeight] = useState<number>(CARD_ESTIMATED_HEIGHT);

  useFocusTrap(isOpen, cardRef, onSkip);

  const measureTarget = useCallback(() => {
    if (!isOpen || !step?.targetSelector) {
      setTargetRect(null);
      return;
    }

    const el = document.querySelector(step.targetSelector) as HTMLElement | null;
    if (!el) {
      setTargetRect(null);
      return;
    }

    const rawRect = el.getBoundingClientRect();
    if (!isRectVisible(rawRect)) {
      setTargetRect(null);
      return;
    }

    setTargetRect({
      top: Math.max(0, rawRect.top - SPOTLIGHT_PADDING),
      left: Math.max(0, rawRect.left - SPOTLIGHT_PADDING),
      width: rawRect.width + SPOTLIGHT_PADDING * 2,
      height: rawRect.height + SPOTLIGHT_PADDING * 2,
    });
  }, [isOpen, step?.targetSelector]);

  // Al cambiar de paso, intentar hacer scroll suave al objetivo si existe y medir
  useEffect(() => {
    if (!isOpen || !step) {
      setTargetRect(null);
      return;
    }

    const selector = step.targetSelector;
    const el = selector ? (document.querySelector(selector) as HTMLElement | null) : null;

    if (el) {
      const rect = el.getBoundingClientRect();
      const isOffscreenVertically =
        rect.width > 0 &&
        rect.height > 0 &&
        (rect.top < 0 || rect.bottom > window.innerHeight);

      if (isOffscreenVertically && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
    }

    measureTarget();

    let resizeObserver: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => measureTarget());
      resizeObserver.observe(el);
    }

    const handleViewportChange = () => measureTarget();
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [isOpen, step, measureTarget]);

  // Medir la altura real de la tarjeta para evitar desbordamientos
  useEffect(() => {
    if (!isOpen || !cardRef.current) return;
    const height = cardRef.current.getBoundingClientRect().height;
    if (height > 0) {
      setCardHeight(height);
    }
  }, [isOpen, stepIndex, layer]);

  // Atajos de teclado ArrowRight y ArrowLeft mientras el tour está abierto
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        onNext();
      } else if (event.key === 'ArrowLeft') {
        if (stepIndex > 0) {
          event.preventDefault();
          onPrev();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, stepIndex, onNext, onPrev]);

  if (!isOpen || !layer || !step) return null;

  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex >= totalSteps - 1;
  const layerNumber = layer === 'dashboard' ? '1/2' : '2/2';
  const showContinueToWorkspace =
    layer === 'dashboard' && isLastStep && Boolean(onContinueToWorkspace);

  const hasSpotlight = Boolean(targetRect);
  const cardPositionStyle =
    targetRect && step.placement !== 'center'
      ? computeCardPosition(targetRect, step.placement, cardHeight)
      : undefined;

  return (
    <div
      className="fixed inset-0 z-[70]"
      role="presentation"
      aria-live="polite"
    >
      {/* Capa bloqueadora / backdrop */}
      {hasSpotlight && targetRect ? (
        <>
          <div
            role="presentation"
            onClick={onSkip}
            className="fixed inset-0 z-[70] bg-transparent"
          />
          <div
            aria-hidden="true"
            className="fixed z-[70] pointer-events-none rounded-xl border-2 border-primary/80 shadow-[0_0_0_9999px_rgba(9,11,16,0.72)] transition-all duration-200 ease-out"
            style={{
              top: `${targetRect.top}px`,
              left: `${targetRect.left}px`,
              width: `${targetRect.width}px`,
              height: `${targetRect.height}px`,
            }}
          />
        </>
      ) : (
        <div
          role="presentation"
          onClick={onSkip}
          className="fixed inset-0 z-[70] bg-canvas/75 backdrop-blur-sm"
        />
      )}

      {/* Tarjeta del paso */}
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-tour-title"
        aria-describedby="product-tour-description"
        tabIndex={-1}
        style={cardPositionStyle}
        className={cn(
          'fixed z-[71] rounded-2xl bg-surface border border-border-subtle/80 shadow-2xl p-5 flex flex-col gap-4 focus:outline-none',
          !cardPositionStyle &&
            'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(22rem,calc(100vw-1.5rem))]'
        )}
      >
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-primary/10 border border-primary/25 text-[10px] font-mono font-semibold text-primary uppercase tracking-wider whitespace-nowrap">
              <Compass className="w-3 h-3 shrink-0" />
              <span>
                Capa {layerNumber} • {TOUR_LAYER_LABELS[layer]}
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={onSkip}
            aria-label="Cerrar recorrido"
            className="p-1 -mr-1 -mt-1 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-card transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Contenido */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3
              id="product-tour-title"
              className="text-sm sm:text-base font-bold text-content-primary leading-snug"
            >
              {step.title}
            </h3>
            {step.shortcut && step.shortcut.length > 0 && (
              <KbdShortcut keys={step.shortcut} className="shrink-0" />
            )}
          </div>
          <p
            id="product-tour-description"
            className="text-xs text-content-secondary leading-relaxed"
          >
            {step.description}
          </p>
        </div>

        {/* Progreso */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {Array.from({ length: totalSteps }).map((_, idx) => (
              <span
                key={idx}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-200',
                  idx === stepIndex
                    ? 'w-5 bg-primary'
                    : idx < stepIndex
                      ? 'w-1.5 bg-emerald'
                      : 'w-1.5 bg-border-subtle'
                )}
              />
            ))}
          </div>
          <span className="text-[11px] font-mono text-content-muted">
            Paso {stepIndex + 1} de {totalSteps}
          </span>
        </div>

        {/* Acción extra al final de Capa 1 para enlazar con Capa 2 */}
        {showContinueToWorkspace && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onContinueToWorkspace}
            leftIcon={<Code2 className="w-3.5 h-3.5 text-cyan-accent" />}
            className="w-full justify-center"
          >
            Ir al Editor (Capa 2)
          </Button>
        )}

        {/* Controles */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border-subtle/50">
          <button
            type="button"
            onClick={onSkip}
            className="text-xs font-mono text-content-muted hover:text-content-primary transition-colors px-1.5 py-1"
          >
            Saltar
          </button>

          <div className="flex items-center gap-2">
            {!isFirstStep && (
              <Button
                variant="outline"
                size="sm"
                onClick={onPrev}
                leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
                className="text-xs px-2.5 py-1"
              >
                Anterior
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              onClick={onNext}
              rightIcon={!isLastStep ? <ArrowRight className="w-3.5 h-3.5" /> : undefined}
              className="text-xs px-3 py-1"
            >
              {isLastStep ? 'Finalizar' : 'Siguiente'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
