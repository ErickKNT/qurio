// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { AchievementToast } from '../AchievementToast';
import type { NewlyUnlockedAchievement } from '@/types';

const sampleAchievement: NewlyUnlockedAchievement = {
  id: 'join-apprentice',
  title: 'Primer cruce con JOIN',
  description: 'Completaste tu primer reto cruzando tablas con INNER JOIN.',
  icon: 'GitBranch',
  category: 'habilidad',
  xp_reward: 75,
  unlocked_at: '2026-12-22T18:00:00Z',
};

describe('AchievementToast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('no renderiza nada cuando achievement es null o isSuppressed es true', () => {
    const onDismiss = vi.fn();
    const { rerender, container } = render(
      <AchievementToast
        achievement={null}
        onDismiss={onDismiss}
        onViewAchievements={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();

    rerender(
      <AchievementToast
        achievement={sampleAchievement}
        isSuppressed
        onDismiss={onDismiss}
        onViewAchievements={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('muestra el logro, contador de cola y permite navegar a logros', () => {
    const onViewAchievements = vi.fn();
    render(
      <AchievementToast
        achievement={sampleAchievement}
        remainingCount={2}
        onDismiss={vi.fn()}
        onViewAchievements={onViewAchievements}
      />
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('LOGRO DESBLOQUEADO')).toBeInTheDocument();
    expect(screen.getByText('Primer cruce con JOIN')).toBeInTheDocument();
    expect(screen.getByText('+75 XP')).toBeInTheDocument();
    expect(screen.getByText('+2 más')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Ver logros/i }));
    expect(onViewAchievements).toHaveBeenCalledTimes(1);
  });

  it('se autocierra tras 4.5s y se pausa al pasar el cursor', () => {
    const onDismiss = vi.fn();
    render(
      <AchievementToast
        achievement={sampleAchievement}
        onDismiss={onDismiss}
        onViewAchievements={vi.fn()}
      />
    );

    const toast = screen.getByRole('status');
    fireEvent.mouseEnter(toast);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onDismiss).not.toHaveBeenCalled();

    fireEvent.mouseLeave(toast);
    act(() => {
      vi.advanceTimersByTime(4500);
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
