// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, renderHook, act, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { useProductTour } from '@/hooks/useProductTour';
import { ProductTourOverlay } from '@/components/organisms/ProductTourOverlay/ProductTourOverlay';
import { OnboardingCard } from '@/components/molecules/OnboardingCard/OnboardingCard';
import {
  PRODUCT_TOUR_STEPS,
  PRODUCT_TOUR_STORAGE_KEY,
  readProductTourState,
} from '@/lib/productTour';
import { persistence } from '@/lib/persistence';

describe('Product Tour (2 capas, opt-in)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('no abre el recorrido ni escribe en localStorage cuando enabled es false (no-admin)', () => {
    const { result } = renderHook(() => useProductTour({ enabled: false }));

    expect(result.current.isOpen).toBe(false);

    act(() => {
      result.current.startTour('dashboard');
    });

    expect(result.current.isOpen).toBe(false);
    expect(result.current.activeLayer).toBeNull();
    expect(window.localStorage.getItem(PRODUCT_TOUR_STORAGE_KEY)).toBeNull();
  });

  it('no se auto-abre al montar con enabled=true y solo inicia bajo demanda', () => {
    const { result } = renderHook(() => useProductTour({ enabled: true }));

    expect(result.current.isOpen).toBe(false);
    expect(result.current.currentStep).toBeNull();

    act(() => {
      result.current.startTour('workspace');
    });

    expect(result.current.isOpen).toBe(true);
    expect(result.current.activeLayer).toBe('workspace');
    expect(result.current.stepIndex).toBe(0);
    expect(result.current.totalSteps).toBe(PRODUCT_TOUR_STEPS.workspace.length);
  });

  it('navega por todos los pasos de Capa 1 y guarda completed en localStorage', () => {
    const { result } = renderHook(() => useProductTour({ enabled: true }));

    act(() => {
      result.current.startTour('dashboard');
    });

    expect(result.current.stepIndex).toBe(0);
    expect(result.current.totalSteps).toBe(4);

    act(() => {
      result.current.nextStep();
    });
    expect(result.current.stepIndex).toBe(1);

    act(() => {
      result.current.prevStep();
    });
    expect(result.current.stepIndex).toBe(0);

    // Avanzar los 4 pasos hasta finalizar
    act(() => {
      result.current.nextStep();
      result.current.nextStep();
      result.current.nextStep();
    });
    expect(result.current.stepIndex).toBe(3);

    act(() => {
      result.current.nextStep();
    });

    expect(result.current.isOpen).toBe(false);
    expect(readProductTourState().dashboard).toBe('completed');
  });

  it('guarda skipped al omitir el recorrido y sobrevive a clearUserSessionStorage', () => {
    const { result } = renderHook(() => useProductTour({ enabled: true }));

    act(() => {
      result.current.startTour('dashboard');
    });

    act(() => {
      result.current.skipTour();
    });

    expect(result.current.isOpen).toBe(false);
    expect(readProductTourState().dashboard).toBe('skipped');

    persistence.clearUserSessionStorage();

    expect(readProductTourState().dashboard).toBe('skipped');
  });

  it('ProductTourOverlay renderiza modal centrado como fallback, responde a teclado y muestra CTA a Capa 2', () => {
    const onNext = vi.fn();
    const onPrev = vi.fn();
    const onSkip = vi.fn();
    const onContinueToWorkspace = vi.fn();

    const lastDashboardStep =
      PRODUCT_TOUR_STEPS.dashboard[PRODUCT_TOUR_STEPS.dashboard.length - 1];

    render(
      <ProductTourOverlay
        isOpen={true}
        layer="dashboard"
        step={lastDashboardStep}
        stepIndex={3}
        totalSteps={4}
        onNext={onNext}
        onPrev={onPrev}
        onSkip={onSkip}
        onContinueToWorkspace={onContinueToWorkspace}
      />
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText('Capa 1/2 • Plataforma')).toBeInTheDocument();
    expect(screen.getByText('Paso 4 de 4')).toBeInTheDocument();
    expect(screen.getByText(lastDashboardStep.title)).toBeInTheDocument();

    // Fallback centrado porque [data-tour="tour-help-trigger"] no está en el DOM
    expect(dialog.className).toContain('left-1/2');
    expect(dialog.className).toContain('top-1/2');

    // CTA para enlazar con Capa 2
    const continueBtn = screen.getByRole('button', { name: /Ir al Editor \(Capa 2\)/i });
    fireEvent.click(continueBtn);
    expect(onContinueToWorkspace).toHaveBeenCalledTimes(1);

    // Atajos de teclado
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(onNext).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(onPrev).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it('OnboardingCard muestra el botón Ver recorrido también para invitados', () => {
    const onStartTour = vi.fn();

    render(
      <OnboardingCard
        isAuthenticated={false}
        onStartFromZero={vi.fn()}
        onExploreIntermediate={vi.fn()}
        onStartInterviews={vi.fn()}
        onDismiss={vi.fn()}
        onStartTour={onStartTour}
      />
    );

    const tourBtn = screen.getByRole('button', { name: /Ver recorrido/i });
    expect(tourBtn).toBeInTheDocument();
    fireEvent.click(tourBtn);
    expect(onStartTour).toHaveBeenCalledTimes(1);
  });
});
