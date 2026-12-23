import React from 'react';
import {
  LayoutDashboard,
  GitBranch,
  Terminal,
  Award,
  User,
  Flame,
  ChevronLeft,
  ChevronRight,
  LogOut,
  UserPlus,
  ShieldAlert,
  X,
  BookMarked,
  Timer,
} from 'lucide-react';
import { Button } from '@/components/atoms/Button/Button';
import { UserAvatar } from '@/components/atoms/UserAvatar/UserAvatar';
import { AuthMode } from '@/components/molecules/AuthModal/AuthModal';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

export interface SidebarNavProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  onOpenAuth?: (mode?: AuthMode) => void;
  unseenAchievementsCount?: number;
  className?: string;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  currentPath,
  onNavigate,
  isCollapsed = false,
  onToggleCollapse,
  isMobileOpen = false,
  onCloseMobile,
  onOpenAuth,
  unseenAchievementsCount = 0,
  className,
}) => {
  const { profile, isAuthenticated, isAdmin, signOut } = useAuth();
  const effectiveCollapsed = isCollapsed && !isMobileOpen;

  const handleNavigate = (path: string) => {
    onNavigate(path);
    onCloseMobile?.();
  };

  const navItems = [
    { id: 'dashboard', label: 'Inicio', icon: LayoutDashboard },
    { id: 'tracks', label: 'Rutas de aprendizaje', icon: GitBranch },
    { id: 'interviews', label: 'Entrevistas', icon: Timer },
    { id: 'playground', label: 'Laboratorio SQL', icon: Terminal },
    { id: 'reference', label: 'Referencia SQL', icon: BookMarked },
    { id: 'achievements', label: 'Logros y rangos', icon: Award },
    { id: 'profile', label: 'Mi perfil', icon: User },
    ...(isAdmin ? [{ id: 'admin', label: 'Administración', icon: ShieldAlert }] : []),
  ];

  return (
    <aside
      aria-label="Navegación principal"
      className={cn(
        'fixed left-0 top-0 h-screen z-50 flex flex-col justify-between transition-all duration-300',
        'bg-surface-dim border-r border-border-subtle/60 select-none overflow-x-hidden',
        'w-64',
        isCollapsed ? 'lg:w-20' : 'lg:w-64',
        isMobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0',
        className
      )}
    >
      {/* Top Header & Brand */}
      <div className="flex flex-col">
        <div
          className={cn(
            'border-b border-border-subtle/40 transition-all duration-300',
            effectiveCollapsed
              ? 'py-3.5 px-2 flex flex-col items-center gap-2.5'
              : 'p-4 flex items-center justify-between'
          )}
        >
          <div className={cn('flex items-center min-w-0', effectiveCollapsed ? 'justify-center w-full' : 'gap-3.5')}>
            {/* Isotipo Oficial SVG de Qurio */}
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary/20 via-cyan-accent/15 to-emerald/20 border border-primary/30 flex items-center justify-center shrink-0 shadow-sm transition-all duration-200 hover:scale-105 hover:shadow-glow-primary">
              <svg className="w-7 h-7 shrink-0" width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                <ellipse cx="16" cy="9.5" rx="7.5" ry="3" fill="#7bd0ff" fillOpacity="0.25" stroke="#7bd0ff" strokeWidth="1.5" />
                <path d="M8.5 9.5V16C8.5 17.65 11.85 19 16 19C20.15 19 23.5 17.65 23.5 16V9.5" stroke="#8083ff" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M8.5 16V22.5C8.5 24.15 11.85 25.5 16 25.5C20.15 25.5 23.5 24.15 23.5 22.5V16" stroke="#7bd0ff" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="16" cy="16" r="1.75" fill="#22C55E" />
              </svg>
            </div>

            {!effectiveCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-sans font-bold text-xl tracking-tight text-content-primary leading-none">
                  Qurio
                </span>
                <span className="mt-1.5 text-[10px] font-mono flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald/10 text-emerald-600 dark:text-emerald border border-emerald/25 w-fit font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald shrink-0 animate-pulse" />
                  PostgreSQL 16
                </span>
              </div>
            )}
          </div>

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className={cn(
                'hidden lg:flex p-1.5 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-card transition-colors shrink-0',
                isCollapsed ? 'w-8 h-8 items-center justify-center' : ''
              )}
              title={isCollapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
            >
              {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          )}

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-card transition-colors shrink-0"
              aria-label="Cerrar menú de navegación"
              title="Cerrar menú"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Items */}
        <nav data-tour="sidebar-nav" className="p-2.5 flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPath === item.id;
            const showUnseenBadge =
              item.id === 'achievements' && unseenAchievementsCount > 0;
            const unseenLabel =
              unseenAchievementsCount > 9 ? '9+' : String(unseenAchievementsCount);

            const iconColors: Record<string, string> = {
              dashboard: isActive ? 'text-primary' : 'text-content-muted group-hover:text-primary',
              tracks: isActive ? 'text-primary' : 'text-content-muted group-hover:text-primary',
              playground: isActive ? 'text-cyan-accent' : 'text-content-muted group-hover:text-cyan-accent',
              reference: isActive ? 'text-cyan-accent' : 'text-content-muted group-hover:text-cyan-accent',
              achievements: isActive ? 'text-amber-streak' : 'text-content-muted group-hover:text-amber-streak',
              profile: isActive ? 'text-purple-500' : 'text-content-muted group-hover:text-purple-500',
              admin: isActive ? 'text-error' : 'text-error/80 group-hover:text-error',
            };

            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={cn(
                  'group relative flex items-center rounded-lg text-xs font-medium transition-all duration-150',
                  effectiveCollapsed
                    ? 'justify-center w-10 h-10 mx-auto'
                    : 'gap-3 px-3 py-2 w-full',
                  isActive
                    ? 'bg-primary/10 text-primary dark:text-primary-light font-semibold shadow-sm border border-primary/25'
                    : 'text-content-secondary hover:text-content-primary hover:bg-surface-card/60 border border-transparent'
                )}
                title={
                  effectiveCollapsed
                    ? showUnseenBadge
                      ? `${item.label} (${unseenAchievementsCount} ${unseenAchievementsCount === 1 ? 'nuevo' : 'nuevos'})`
                      : item.label
                    : undefined
                }
              >
                {isActive && !effectiveCollapsed && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-primary" />
                )}
                <Icon
                  className={cn(
                    'shrink-0 transition-colors',
                    effectiveCollapsed ? 'w-5 h-5' : 'w-4 h-4',
                    iconColors[item.id] || (isActive ? 'text-primary' : 'text-content-muted')
                  )}
                />
                {!effectiveCollapsed && (
                  <span className="flex-1 text-left truncate">{item.label}</span>
                )}
                {showUnseenBadge && !effectiveCollapsed && (
                  <span
                    aria-label={`${unseenAchievementsCount} ${unseenAchievementsCount === 1 ? 'logro nuevo' : 'logros nuevos'}`}
                    className="ml-auto bg-emerald/15 text-emerald border border-emerald/35 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full leading-none shrink-0"
                  >
                    {unseenLabel}
                  </span>
                )}
                {showUnseenBadge && effectiveCollapsed && (
                  <span
                    aria-label={`${unseenAchievementsCount} ${unseenAchievementsCount === 1 ? 'logro nuevo' : 'logros nuevos'}`}
                    className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald ring-2 ring-surface-dim"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer User Profile & Level/XP Card */}
      <div className="p-3 border-t border-border-subtle/40">
        {!isAuthenticated ? (
          !effectiveCollapsed ? (
            <div className="flex flex-col gap-2 p-3 rounded-xl bg-surface/50 border border-border-subtle/60 text-center items-center">
              <span className="text-[11px] font-mono text-content-muted uppercase tracking-wider font-semibold">Modo Invitado</span>
              <p className="text-[11px] text-content-secondary leading-tight">
                Crea una cuenta gratis para guardar tu avance y sincronizar tus retos en la nube.
              </p>
              {onOpenAuth && (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      onCloseMobile?.();
                      onOpenAuth('signup');
                    }}
                    leftIcon={<UserPlus className="w-3.5 h-3.5" />}
                    className="w-full text-xs py-1.5 mt-1 border-primary/40 hover:border-primary/70"
                  >
                    Crear cuenta gratis
                  </Button>
                  <div className="flex items-center gap-1 text-[11px] text-content-muted">
                    <span>¿Ya tienes cuenta?</span>
                    <button
                      type="button"
                      onClick={() => {
                        onCloseMobile?.();
                        onOpenAuth('signin');
                      }}
                      className="text-cyan-accent hover:underline font-semibold"
                    >
                      Iniciar sesión
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              {onOpenAuth && (
                <button
                  onClick={() => onOpenAuth('signup')}
                  className="p-2 rounded-xl text-primary hover:bg-surface-card transition-colors"
                  title="Crear cuenta"
                >
                  <UserPlus className="w-4 h-4" />
                </button>
              )}
            </div>
          )
        ) : !effectiveCollapsed ? (
          <div className="flex flex-col gap-2 p-2.5 rounded-xl bg-surface/60 border border-border-subtle/60 shadow-sm animate-fadeIn">
            <div className="flex items-center gap-2">
              <UserAvatar
                src={profile?.avatar_url}
                fallbackSeed={profile?.username || 'user'}
                alt={`Avatar de ${profile?.username || 'Usuario'}`}
                size="sm"
                className="border border-emerald/50"
              />
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-xs font-bold text-content-primary truncate font-mono">
                  {profile?.username || 'Estudiante'}
                </span>
                <span className="text-[10px] font-mono text-content-muted truncate">
                  Nivel {profile?.current_level || 1} • {profile?.total_xp || 0} XP
                </span>
              </div>
              <div className="flex items-center gap-1 text-[11px] font-mono font-medium text-amber-streak bg-amber-streak/10 px-1.5 py-0.5 rounded border border-amber-streak/20" title="Racha activa">
                <Flame className="w-3 h-3 fill-amber-streak" />
                <span>{profile?.current_streak_days || 0}d</span>
              </div>
            </div>

            {/* XP Bar minimal */}
            <div className="flex flex-col gap-1 pt-1 border-t border-border-subtle/30">
              <div className="flex justify-between text-[10px] font-mono text-content-muted">
                <span className="text-primary font-medium">{profile?.total_xp || 0} XP</span>
                <span>Nivel {profile?.current_level || 1}</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-surface-dim overflow-hidden border border-border-subtle/40">
                <div
                  className="h-full bg-gradient-to-r from-primary via-indigo-500 to-cyan-accent rounded-full"
                  style={{ width: `${Math.min(100, Math.max(10, ((profile?.total_xp || 0) % 500) / 5))}%` }}
                />
              </div>
            </div>

            <button
              onClick={signOut}
              className="mt-0.5 flex items-center justify-center gap-1.5 text-[10px] font-mono text-content-muted hover:text-error transition-colors pt-1 border-t border-border-subtle/30"
              title="Cerrar sesión"
            >
              <LogOut className="w-3 h-3" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 animate-fadeIn">
            <UserAvatar
              src={profile?.avatar_url}
              fallbackSeed={profile?.username || 'user'}
              alt={`Avatar de ${profile?.username || 'Estudiante'}`}
              size="sm"
              className="border border-emerald/50"
            />
            <button
              onClick={signOut}
              className="p-1.5 rounded-lg text-content-muted hover:text-error hover:bg-surface-card transition-colors"
              title="Cerrar sesión"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
