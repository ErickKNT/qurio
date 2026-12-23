import { useCallback, useEffect, useRef, useState } from 'react';
import { Achievement, NewlyUnlockedAchievement } from '@/types';
import { persistence } from '@/lib/persistence';

export interface UseAchievementNotificationsOptions {
  evaluatedAchievements: Achievement[];
  isProgressLoading: boolean;
  userId?: string;
  isAuthenticated: boolean;
  currentPath: string;
}

function toNewlyUnlocked(ach: Achievement): NewlyUnlockedAchievement {
  return {
    id: ach.id,
    title: ach.title,
    description: ach.description,
    icon: ach.icon,
    category: ach.category,
    xp_reward: ach.xp_reward,
    unlocked_at: ach.unlocked_at || new Date().toISOString(),
  };
}

export function useAchievementNotifications({
  evaluatedAchievements,
  isProgressLoading,
  userId,
  isAuthenticated,
  currentPath,
}: UseAchievementNotificationsOptions) {
  const scopeKey = isAuthenticated && userId && !userId.startsWith('demo-') ? userId : 'guest';

  const [toastQueue, setToastQueue] = useState<NewlyUnlockedAchievement[]>([]);
  const [unseenIds, setUnseenIds] = useState<Set<string>>(new Set());
  const [highlightedNewIds, setHighlightedNewIds] = useState<Set<string>>(new Set());

  const hydratedScopeRef = useRef<string | null>(null);
  const toastedInSessionRef = useRef<Set<string>>(new Set());
  const prevGuestUnlockedRef = useRef<Set<string>>(new Set());
  const prevPathRef = useRef<string>(currentPath);

  const enqueueAchievements = useCallback((items: NewlyUnlockedAchievement[]) => {
    if (!items || items.length === 0) return;

    const fresh: NewlyUnlockedAchievement[] = [];
    for (const item of items) {
      if (!item?.id || toastedInSessionRef.current.has(item.id)) continue;
      toastedInSessionRef.current.add(item.id);
      fresh.push(item);
    }

    if (fresh.length === 0) return;

    setToastQueue((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const toAppend = fresh.filter((item) => !existingIds.has(item.id));
      return toAppend.length > 0 ? [...prev, ...toAppend] : prev;
    });

    setUnseenIds((prev) => {
      const next = new Set(prev);
      for (const item of fresh) {
        next.add(item.id);
      }
      return next;
    });
  }, []);

  const dismissCurrentToast = useCallback(() => {
    setToastQueue((prev) => prev.slice(1));
  }, []);

  // Reset de sesión/usuario cuando cambia el scope
  useEffect(() => {
    if (hydratedScopeRef.current !== null && hydratedScopeRef.current !== scopeKey) {
      hydratedScopeRef.current = null;
      toastedInSessionRef.current = new Set();
      prevGuestUnlockedRef.current = new Set();
      setToastQueue([]);
      setUnseenIds(new Set());
      setHighlightedNewIds(new Set());
    }
  }, [scopeKey]);

  // Hidratación inicial por usuario/invitado sin disparar falsos positivos
  useEffect(() => {
    if (isProgressLoading) return;

    const unlockedIds = evaluatedAchievements
      .filter((a) => Boolean(a.unlocked_at) || a.progress >= 100)
      .map((a) => a.id);

    if (hydratedScopeRef.current !== scopeKey) {
      hydratedScopeRef.current = scopeKey;
      prevGuestUnlockedRef.current = new Set(unlockedIds);

      const storedSeen = persistence.getSeenAchievementIds(
        scopeKey === 'guest' ? undefined : scopeKey
      );
      if (storedSeen === null) {
        // Primera vez en este navegador: sembrar los logros existentes para evitar spam
        persistence.saveSeenAchievementIds(
          unlockedIds,
          scopeKey === 'guest' ? undefined : scopeKey
        );
        setUnseenIds(new Set());
      } else {
        const seenSet = new Set(storedSeen);
        const pendingUnseen = unlockedIds.filter((id) => !seenSet.has(id));
        setUnseenIds(new Set(pendingUnseen));
      }
      return;
    }

    // Fallback para invitados (3 retos de prueba sin backend auth)
    if (!isAuthenticated) {
      const newlyUnlockedForGuest = evaluatedAchievements.filter(
        (a) =>
          (Boolean(a.unlocked_at) || a.progress >= 100) &&
          !prevGuestUnlockedRef.current.has(a.id)
      );
      prevGuestUnlockedRef.current = new Set(unlockedIds);
      if (newlyUnlockedForGuest.length > 0) {
        enqueueAchievements(newlyUnlockedForGuest.map(toNewlyUnlocked));
      }
    }
  }, [evaluatedAchievements, isProgressLoading, scopeKey, isAuthenticated, enqueueAchievements]);

  // Al entrar a Logros y rangos, resaltar los nuevos y limpiar el contador no visto
  useEffect(() => {
    const prevPath = prevPathRef.current;
    prevPathRef.current = currentPath;

    if (currentPath === 'achievements') {
      if (unseenIds.size > 0) {
        setHighlightedNewIds((prev) => {
          const next = new Set(prev);
          unseenIds.forEach((id) => next.add(id));
          return next;
        });
        setUnseenIds(new Set());

        const allUnlockedIds = evaluatedAchievements
          .filter((a) => Boolean(a.unlocked_at) || a.progress >= 100)
          .map((a) => a.id);
        const storedSeen =
          persistence.getSeenAchievementIds(scopeKey === 'guest' ? undefined : scopeKey) ?? [];
        persistence.saveSeenAchievementIds(
          [...storedSeen, ...allUnlockedIds],
          scopeKey === 'guest' ? undefined : scopeKey
        );
      }
    } else if (prevPath === 'achievements') {
      setHighlightedNewIds(new Set());
    }
  }, [currentPath, unseenIds, evaluatedAchievements, scopeKey]);

  return {
    currentToast: toastQueue[0] ?? null,
    remainingCount: Math.max(0, toastQueue.length - 1),
    unseenCount: unseenIds.size,
    highlightedNewIds,
    enqueueAchievements,
    dismissCurrentToast,
  };
}
