// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import React, { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { OnboardingCard } from '@/components/molecules/OnboardingCard/OnboardingCard';
import { AccountSecurityCard } from '@/components/molecules/AccountSecurityCard/AccountSecurityCard';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import {
  persistence,
  DRAFT_SQL_PREFIX,
  PLAYGROUND_HISTORY_STORAGE_KEY,
  PLAYGROUND_TABS_STORAGE_KEY,
  ONBOARDING_DISMISSED_STORAGE_KEY,
} from '@/lib/persistence';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('OnboardingCard', () => {
  it('dispara los 3 caminos y el botón de ocultar', () => {
    const onStartFromZero = vi.fn();
    const onExploreIntermediate = vi.fn();
    const onStartInterviews = vi.fn();
    const onDismiss = vi.fn();

    render(
      <OnboardingCard
        isAuthenticated={false}
        onStartFromZero={onStartFromZero}
        onExploreIntermediate={onExploreIntermediate}
        onStartInterviews={onStartInterviews}
        onDismiss={onDismiss}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Desde cero/i }));
    fireEvent.click(screen.getByRole('button', { name: /Ya sé lo básico/i }));
    fireEvent.click(screen.getByRole('button', { name: /Preparo entrevista técnica/i }));
    fireEvent.click(screen.getByRole('button', { name: /Ocultar guía de inicio/i }));

    expect(onStartFromZero).toHaveBeenCalledTimes(1);
    expect(onExploreIntermediate).toHaveBeenCalledTimes(1);
    expect(onStartInterviews).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});

describe('AccountSecurityCard', () => {
  it('valida longitud mínima y coincidencia inline al cambiar contraseña', async () => {
    const onUpdatePassword = vi.fn().mockResolvedValue({ success: true });
    render(
      <AccountSecurityCard
        email="student@qurio.dev"
        isCloudAuth={true}
        isAdmin={false}
        onUpdatePassword={onUpdatePassword}
      />
    );

    const newPwd = screen.getByLabelText(/Nueva contraseña/i);
    const confirmPwd = screen.getByLabelText(/Confirmar contraseña/i);
    const submitBtn = screen.getByRole('button', { name: /Actualizar contraseña/i });

    fireEvent.change(newPwd, { target: { value: '1234' } });
    fireEvent.change(confirmPwd, { target: { value: '1234' } });
    fireEvent.click(submitBtn);
    expect(await screen.findByText(/al menos 8 caracteres/i)).toBeInTheDocument();
    expect(onUpdatePassword).not.toHaveBeenCalled();

    fireEvent.change(newPwd, { target: { value: 'password123' } });
    fireEvent.change(confirmPwd, { target: { value: 'password999' } });
    fireEvent.click(submitBtn);
    expect(await screen.findByText(/no coinciden/i)).toBeInTheDocument();
    expect(onUpdatePassword).not.toHaveBeenCalled();

    fireEvent.change(confirmPwd, { target: { value: 'password123' } });
    fireEvent.click(submitBtn);
    expect(await screen.findByText(/actualizada correctamente/i)).toBeInTheDocument();
    expect(onUpdatePassword).toHaveBeenCalledWith('password123');
  });

  it('protege cuentas de administrador y permite cerrar sesión', () => {
    const onSignOut = vi.fn();
    render(
      <AccountSecurityCard
        email="admin@qurio.dev"
        isCloudAuth={true}
        isAdmin={true}
        onSignOut={onSignOut}
      />
    );

    expect(screen.getByText(/cuentas de administrador están protegidas/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /eliminar cuenta/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cerrar sesión/i }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it('ejecuta hold-to-confirm de 1500ms para auto-eliminar cuenta', async () => {
    vi.useFakeTimers();
    const onDeleteAccount = vi.fn().mockResolvedValue({ success: true });
    render(
      <AccountSecurityCard
        email="student@qurio.dev"
        isCloudAuth={true}
        isAdmin={false}
        onDeleteAccount={onDeleteAccount}
      />
    );

    const holdBtn = screen.getByRole('button', { name: /Mantener presionado para eliminar cuenta/i });
    fireEvent.pointerDown(holdBtn);
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(onDeleteAccount).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(550);
    });
    expect(onDeleteAccount).toHaveBeenCalledTimes(1);
  });
});

const TrapHost: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(isOpen, ref, onClose);
  if (!isOpen) return null;
  return (
    <div ref={ref} role="dialog" aria-modal="true" tabIndex={-1}>
      <button type="button">Primero</button>
      <button type="button">Segundo</button>
    </div>
  );
};

describe('useFocusTrap', () => {
  it('enfoca primer control, cierra con Escape y restaura foco al disparador', async () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <>
        <button type="button">Abrir modal</button>
        <TrapHost isOpen={false} onClose={onClose} />
      </>
    );

    const trigger = screen.getByRole('button', { name: 'Abrir modal' });
    trigger.focus();
    expect(trigger).toHaveFocus();

    rerender(
      <>
        <button type="button">Abrir modal</button>
        <TrapHost isOpen={true} onClose={onClose} />
      </>
    );

    const first = screen.getByRole('button', { name: 'Primero' });
    expect(first).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(
      <>
        <button type="button">Abrir modal</button>
        <TrapHost isOpen={false} onClose={onClose} />
      </>
    );

    await waitFor(() => {
      expect(trigger).toHaveFocus();
    });
  });

  it('mantiene el foco en el input al escribir aunque onClose cambie de referencia en cada render', () => {
    const FormDialog: React.FC = () => {
      const [text, setText] = React.useState('');
      const ref = useRef<HTMLDivElement>(null);
      useFocusTrap(true, ref, () => {});
      return (
        <div ref={ref} role="dialog" aria-modal="true" tabIndex={-1}>
          <button type="button" aria-label="Cerrar">X</button>
          <input
            aria-label="Correo"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
      );
    };

    render(<FormDialog />);
    const input = screen.getByLabelText('Correo');
    input.focus();
    expect(input).toHaveFocus();

    fireEvent.change(input, { target: { value: 'a' } });
    fireEvent.change(input, { target: { value: 'ab' } });
    expect(input).toHaveFocus();
    expect(input).toHaveValue('ab');
  });
});

describe('clearUserSessionStorage', () => {
  it('elimina historial y pestañas del Playground, borradores y perfil local pero preserva el tema', () => {
    localStorage.setItem(PLAYGROUND_HISTORY_STORAGE_KEY, JSON.stringify([{ id: '1', query: 'SELECT 1;' }]));
    localStorage.setItem(PLAYGROUND_TABS_STORAGE_KEY, JSON.stringify([{ id: 'tab-1', title: 'Q1', query: 'SELECT 1;' }]));
    localStorage.setItem(`${DRAFT_SQL_PREFIX}ex-1`, 'SELECT * FROM productos;');
    localStorage.setItem(ONBOARDING_DISMISSED_STORAGE_KEY, '1');
    localStorage.setItem('qurio_theme', 'dark');

    persistence.clearUserSessionStorage();

    expect(localStorage.getItem(PLAYGROUND_HISTORY_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(PLAYGROUND_TABS_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(`${DRAFT_SQL_PREFIX}ex-1`)).toBeNull();
    expect(localStorage.getItem(ONBOARDING_DISMISSED_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem('qurio_theme')).toBe('dark');
  });
});
