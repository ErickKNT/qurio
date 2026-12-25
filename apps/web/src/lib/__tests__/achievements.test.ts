import { describe, it, expect } from 'vitest';
import { ACHIEVEMENTS_CATALOG, evaluateUserAchievements } from '@/lib/api';
import { UserProfile } from '@/types';

describe('evaluateUserAchievements', () => {
  const baseProfile: UserProfile = {
    id: 'user-123',
    username: 'test_student',
    total_xp: 0,
    current_level: 1,
    current_streak_days: 0,
    max_streak_days: 0,
    preferred_theme: 'dark',
    created_at: new Date().toISOString(),
  };

  it('un usuario recién registrado debe tener 0 logros desbloqueados y 0% de progreso', () => {
    const evaluated = evaluateUserAchievements(
      ACHIEVEMENTS_CATALOG,
      baseProfile,
      new Set<string>(),
      0
    );

    const unlocked = evaluated.filter((a) => !!a.unlocked_at || a.progress >= 100);
    expect(unlocked.length).toBe(0);

    const firstQuery = evaluated.find((a) => a.id === 'first-query');
    expect(firstQuery?.progress).toBe(0);
    expect(firstQuery?.unlocked_at).toBeNull();
  });

  it('desbloquea "first-query" tras realizar el primer intento de consulta', () => {
    const evaluated = evaluateUserAchievements(
      ACHIEVEMENTS_CATALOG,
      baseProfile,
      new Set<string>(),
      1 // 1 intento realizado
    );

    const firstQuery = evaluated.find((a) => a.id === 'first-query');
    expect(firstQuery?.progress).toBe(100);
    expect(firstQuery?.unlocked_at).not.toBeNull();
  });

  it('desbloquea "join-apprentice" al completar un ejercicio de INNER JOIN (m05)', () => {
    const completed = new Set<string>(['ex-m05-01']);
    const evaluated = evaluateUserAchievements(
      ACHIEVEMENTS_CATALOG,
      baseProfile,
      completed,
      1
    );

    const joinAch = evaluated.find((a) => a.id === 'join-apprentice');
    expect(joinAch?.progress).toBe(100);
    expect(joinAch?.unlocked_at).not.toBeNull();
  });

  it('calcula correctamente el progreso y desbloqueo de rachas (streak-3 y streak-7)', () => {
    const profileWithStreak: UserProfile = {
      ...baseProfile,
      current_streak_days: 2,
      max_streak_days: 2,
    };

    const evaluated2d = evaluateUserAchievements(
      ACHIEVEMENTS_CATALOG,
      profileWithStreak,
      new Set<string>(),
      5
    );

    const streak3 = evaluated2d.find((a) => a.id === 'streak-3');
    expect(streak3?.progress).toBe(67); // 2/3 = 66.67% -> 67%
    expect(streak3?.unlocked_at).toBeNull();

    // Con racha de 3 días
    const profile3d: UserProfile = {
      ...baseProfile,
      current_streak_days: 3,
      max_streak_days: 3,
    };
    const evaluated3d = evaluateUserAchievements(
      ACHIEVEMENTS_CATALOG,
      profile3d,
      new Set<string>(),
      5
    );
    const streak3Unlocked = evaluated3d.find((a) => a.id === 'streak-3');
    expect(streak3Unlocked?.progress).toBe(100);
    expect(streak3Unlocked?.unlocked_at).not.toBeNull();
  });

  it('exige 88 ejercicios completados (las 4 rutas formativas) para desbloquear "master-sql"', () => {
    const partial66 = new Set<string>(Array.from({ length: 66 }, (_, i) => `ex-${i + 1}`));
    const evaluated66 = evaluateUserAchievements(ACHIEVEMENTS_CATALOG, baseProfile, partial66, 66);
    const masterAt66 = evaluated66.find((a) => a.id === 'master-sql');
    expect(masterAt66?.required_threshold).toBe(88);
    expect(masterAt66?.progress).toBe(75); // 66/88 = 75%
    expect(masterAt66?.unlocked_at).toBeNull();

    const full88 = new Set<string>(Array.from({ length: 88 }, (_, i) => `ex-${i + 1}`));
    const evaluated88 = evaluateUserAchievements(ACHIEVEMENTS_CATALOG, baseProfile, full88, 88);
    const masterAt88 = evaluated88.find((a) => a.id === 'master-sql');
    expect(masterAt88?.progress).toBe(100);
    expect(masterAt88?.unlocked_at).not.toBeNull();
  });

  it('desbloquea logros con UUIDs canónicos reales de Ruta 1, 2, 3 y 4 sin falsos positivos por sort_order', () => {
    // 0025 pertenece a M03 (ORDER BY), NO debe desbloquear join-apprentice (M05)
    const orderByOnly = evaluateUserAchievements(
      ACHIEVEMENTS_CATALOG,
      baseProfile,
      new Set(['e0000000-0000-0000-0000-000000000025']),
      1
    );
    expect(orderByOnly.find((a) => a.id === 'join-apprentice')?.unlocked_at).toBeNull();

    const completed = new Set<string>([
      'e0000000-0000-0000-0000-000000000077', // M02 IS NULL
      'e0000000-0000-0000-0000-000000000005', // M05 INNER JOIN
      'e0000000-0000-0000-0000-000000000017', // M11 CTE WITH
      'e0000000-0000-0000-0000-000000000007', // M12 Window Functions
      'e0000000-0000-0000-0000-000000000080', // M13 UPSERT ON CONFLICT
      'e0000000-0000-0000-0000-000000000069', // M15 CREATE TABLE
      'e0000000-0000-0000-0000-000000000073', // M16 CREATE INDEX
    ]);

    const evaluated = evaluateUserAchievements(ACHIEVEMENTS_CATALOG, baseProfile, completed, 7);
    for (const id of ['null-detective', 'join-apprentice', 'cte-architect', 'window-wizard', 'dml-operator', 'ddl-designer', 'index-tuner']) {
      const ach = evaluated.find((a) => a.id === id);
      expect(ach?.progress).toBe(100);
      expect(ach?.unlocked_at).not.toBeNull();
    }
  });

  it('preserva unlocked_at real cuando existe en persistedUnlockedMap', () => {
    const persistedAt = '2026-10-15T12:30:00.000Z';
    const evaluated = evaluateUserAchievements(
      ACHIEVEMENTS_CATALOG,
      baseProfile,
      new Set<string>(),
      0,
      undefined,
      { 'first-query': persistedAt }
    );

    const firstQuery = evaluated.find((a) => a.id === 'first-query');
    expect(firstQuery?.progress).toBe(100);
    expect(firstQuery?.unlocked_at).toBe(persistedAt);
    expect(firstQuery?.current_value).toBe(firstQuery?.required_threshold);
  });

  it('alinea umbrales 22/44/88 y reconoce los nuevos retos 81..88', () => {
    const at21 = evaluateUserAchievements(
      ACHIEVEMENTS_CATALOG,
      baseProfile,
      new Set(Array.from({ length: 21 }, (_, i) => `ex-${i + 1}`)),
      21
    );
    expect(at21.find((a) => a.id === 'quarter-master')?.unlocked_at).toBeNull();

    const at22 = evaluateUserAchievements(
      ACHIEVEMENTS_CATALOG,
      baseProfile,
      new Set(Array.from({ length: 22 }, (_, i) => `ex-${i + 1}`)),
      22
    );
    expect(at22.find((a) => a.id === 'quarter-master')?.unlocked_at).not.toBeNull();
    expect(at22.find((a) => a.id === 'halfway-engineer')?.unlocked_at).toBeNull();

    const at44 = evaluateUserAchievements(
      ACHIEVEMENTS_CATALOG,
      baseProfile,
      new Set(Array.from({ length: 44 }, (_, i) => `ex-${i + 1}`)),
      44
    );
    expect(at44.find((a) => a.id === 'halfway-engineer')?.unlocked_at).not.toBeNull();

    const newIds = evaluateUserAchievements(
      ACHIEVEMENTS_CATALOG,
      baseProfile,
      new Set([
        'e0000000-0000-0000-0000-000000000081',
        'e0000000-0000-0000-0000-000000000083',
        'e0000000-0000-0000-0000-000000000084',
        'e0000000-0000-0000-0000-000000000088',
      ]),
      4
    );
    for (const id of ['null-detective', 'cte-architect', 'window-wizard', 'index-tuner']) {
      expect(newIds.find((a) => a.id === id)?.unlocked_at).not.toBeNull();
    }
  });
});
