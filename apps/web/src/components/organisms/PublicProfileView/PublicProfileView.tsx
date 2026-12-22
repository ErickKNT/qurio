import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Flame,
  GraduationCap,
  Route as RouteIcon,
  ShieldCheck,
  Terminal,
  Trophy,
  Zap,
} from 'lucide-react';
import { Badge, Button, Skeleton, UserAvatar } from '@/components/atoms';
import { MetricTile } from '@/components/molecules/MetricTile/MetricTile';
import { api } from '@/lib/api';
import { PublicProfileData } from '@/types';
import { cn } from '@/lib/utils';

export interface PublicProfileViewProps {
  slug: string;
  onNavigateDashboard: () => void;
  onOpenVerifyPage?: (code: string) => void;
}

export const PublicProfileView: React.FC<PublicProfileViewProps> = ({
  slug,
  onNavigateDashboard,
  onOpenVerifyPage,
}) => {
  const [profile, setProfile] = useState<PublicProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    let active = true;
    const cleanSlug = (slug || '').trim().toLowerCase();

    if (!cleanSlug) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setNotFound(false);
    setProfile(null);

    api
      .getPublicProfile(cleanSlug)
      .then((data) => {
        if (!active) return;
        setProfile(data);
        document.title = `${data.display_name} (@${data.public_slug}) | Qurio`;
      })
      .catch(() => {
        if (!active) return;
        setNotFound(true);
        document.title = 'ERROR 404: Perfil no encontrado | Qurio';
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const recentActivitySummary = useMemo(() => {
    if (!profile?.daily_activity?.length) {
      return { activeDays: 0, totalSolved: 0, recent: [] };
    }
    const recent = [...profile.daily_activity].slice(-14).reverse();
    const activeDays = profile.daily_activity.filter((d) => d.exercises_solved > 0).length;
    const totalSolved = profile.daily_activity.reduce((sum, d) => sum + d.exercises_solved, 0);
    return { activeDays, totalSolved, recent };
  }, [profile]);

  const handleCopyUrl = async () => {
    if (!profile) return;
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}/u/${profile.public_slug}`
        : `https://qurio.dev/u/${profile.public_slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Sin alert() nativo
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 flex flex-col gap-6">
        <Skeleton variant="rect" className="h-36 w-full rounded-2xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton variant="rect" className="h-24 rounded-xl" />
          <Skeleton variant="rect" className="h-24 rounded-xl" />
          <Skeleton variant="rect" className="h-24 rounded-xl" />
          <Skeleton variant="rect" className="h-24 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton variant="rect" className="h-64 rounded-2xl" />
          <Skeleton variant="rect" className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (notFound || !profile) {
    const safeLabel = (slug || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '');
    return (
      <div className="max-w-2xl mx-auto w-full px-4 py-16 flex flex-col items-center text-center gap-5">
        <div className="w-14 h-14 rounded-2xl border border-[#ffb4ab]/30 bg-[#ffb4ab]/10 flex items-center justify-center text-[#ffb4ab]">
          <Terminal className="w-7 h-7" />
        </div>
        <div className="flex flex-col gap-2">
          <span className="font-mono text-xs text-[#ffb4ab] tracking-wide">
            {`ERROR 404: Relation 'profiles.u_${safeLabel}' is private or does not exist`}
          </span>
          <h1 className="text-2xl font-bold text-content-primary">
            Perfil público no disponible
          </h1>
          <p className="text-sm text-content-muted max-w-md mx-auto">
            Este enlace no existe o su propietario mantiene su perfil en modo privado.
          </p>
        </div>
        <Button
          variant="primary"
          leftIcon={<ArrowLeft className="w-4 h-4" />}
          onClick={onNavigateDashboard}
        >
          Volver al Inicio
        </Button>
      </div>
    );
  }

  const memberSinceLabel = (() => {
    try {
      return new Date(profile.member_since).toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'short',
      });
    } catch {
      return 'Reciente';
    }
  })();

  const globalPercent =
    profile.total_exercises > 0
      ? Math.round((profile.completed_exercises / profile.total_exercises) * 100)
      : 0;

  return (
    <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
      {/* Cabecera de Portafolio SQL */}
      <header className="rounded-2xl border border-border-subtle/70 bg-surface/85 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <UserAvatar
            alt={`Avatar de ${profile.display_name}`}
            fallbackSeed={profile.public_slug || profile.display_name}
            src={profile.avatar_url || undefined}
            size="xl"
            className="ring-2 ring-emerald/30 shrink-0"
          />
          <div className="flex flex-col gap-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-content-primary truncate">
                {profile.display_name}
              </h1>
              <Badge variant="emerald" size="sm">
                <ShieldCheck className="w-3 h-3 mr-1" />
                Portafolio público
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-content-muted">
              <span className="text-emerald">@{profile.public_slug}</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                Miembro desde {memberSinceLabel}
              </span>
            </div>
            {profile.bio && (
              <p className="text-sm text-content-secondary mt-1 max-w-2xl">
                {profile.bio}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            size="sm"
            variant="outline"
            leftIcon={
              copiedUrl ? (
                <Check className="w-3.5 h-3.5 text-emerald" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )
            }
            onClick={handleCopyUrl}
          >
            {copiedUrl ? 'Enlace copiado' : 'Copiar enlace'}
          </Button>
        </div>
      </header>

      {/* Grid de Métricas */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <MetricTile
          label="Nivel y XP"
          value={`Nv. ${profile.level}`}
          subValue={`${profile.xp.toLocaleString('es-ES')} XP acumulados`}
          icon={<Zap className="w-4 h-4 text-primary" />}
          accent="indigo"
        />
        <MetricTile
          label="Retos completados"
          value={`${profile.completed_exercises} / ${profile.total_exercises}`}
          subValue={`${globalPercent}% del plan de estudios`}
          icon={<CheckCircle2 className="w-4 h-4 text-emerald" />}
          accent="emerald"
        />
        <MetricTile
          label="Racha activa"
          value={`${profile.current_streak_days} d`}
          subValue={`Récord: ${profile.max_streak_days} días`}
          icon={<Flame className="w-4 h-4 text-amber-400" />}
          accent="amber"
        />
        <MetricTile
          label="Constancias"
          value={`${profile.certificates.length}`}
          subValue="Verificables con código"
          icon={<GraduationCap className="w-4 h-4 text-cyan-accent" />}
          accent="cyan"
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Progreso por Rutas de Aprendizaje */}
        <section className="rounded-2xl border border-border-subtle/70 bg-surface/80 p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <RouteIcon className="w-4 h-4 text-emerald" />
            <h2 className="text-sm sm:text-base font-semibold text-content-primary">
              Progreso por rutas SQL
            </h2>
          </div>

          <div className="flex flex-col gap-4">
            {profile.tracks.map((track) => (
              <div key={track.track_id} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-content-primary truncate">
                    {track.title}
                  </span>
                  <span className="font-mono text-content-muted shrink-0">
                    {track.completed_exercises}/{track.total_exercises} ({track.progress_percent}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-surface-dim overflow-hidden border border-border-subtle/40">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-500',
                      track.progress_percent === 100
                        ? 'bg-emerald'
                        : 'bg-primary'
                    )}
                    style={{ width: `${Math.min(100, Math.max(0, track.progress_percent))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Constancias Verificables */}
        <section className="rounded-2xl border border-border-subtle/70 bg-surface/80 p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-cyan-accent" />
            <h2 className="text-sm sm:text-base font-semibold text-content-primary">
              Constancias verificadas
            </h2>
          </div>

          {profile.certificates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border-subtle/70 bg-surface-dim/40 p-6 text-center text-xs text-content-muted">
              Aún no hay constancias públicas emitidas.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {profile.certificates.map((cert) => (
                <button
                  key={cert.verification_code}
                  type="button"
                  onClick={() => onOpenVerifyPage?.(cert.verification_code)}
                  className="text-left p-3.5 rounded-xl border border-emerald/25 bg-emerald/[0.05] hover:bg-emerald/[0.09] transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex flex-col min-w-0 gap-0.5">
                    <span className="text-xs sm:text-sm font-semibold text-content-primary truncate">
                      {cert.track_title}
                    </span>
                    <span className="text-[11px] font-mono text-content-muted">
                      Código: {cert.verification_code}
                    </span>
                  </div>
                  <Badge variant="emerald" size="sm" className="shrink-0">
                    Verificar
                  </Badge>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Logros y Actividad Reciente */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-border-subtle/70 bg-surface/80 p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm sm:text-base font-semibold text-content-primary">
                Logros desbloqueados
              </h2>
            </div>
            <span className="text-xs font-mono text-content-muted">
              {profile.achievements.length}
            </span>
          </div>

          {profile.achievements.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border-subtle/70 bg-surface-dim/40 p-6 text-center text-xs text-content-muted">
              Sin logros desbloqueados todavía.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {profile.achievements.map((ach) => (
                <div
                  key={ach.id}
                  className="p-3 rounded-xl border border-border-subtle/60 bg-surface-dim/45 flex flex-col gap-1"
                >
                  <span className="text-xs font-semibold text-content-primary">
                    {ach.name}
                  </span>
                  <span className="text-[11px] text-content-muted line-clamp-2">
                    {ach.description}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-border-subtle/70 bg-surface/80 p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" />
              <h2 className="text-sm sm:text-base font-semibold text-content-primary">
                Actividad reciente (90 días)
              </h2>
            </div>
            <span className="text-xs font-mono text-content-muted">
              {recentActivitySummary.activeDays} días activos
            </span>
          </div>

          {recentActivitySummary.recent.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border-subtle/70 bg-surface-dim/40 p-6 text-center text-xs text-content-muted">
              Sin actividad registrada en los últimos 90 días.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {recentActivitySummary.recent.slice(0, 7).map((item) => (
                <div
                  key={item.activity_date}
                  className="flex items-center justify-between text-xs py-1.5 px-3 rounded-lg bg-surface-dim/40 border border-border-subtle/40"
                >
                  <span className="font-mono text-content-muted">
                    {item.activity_date}
                  </span>
                  <span className="font-mono text-emerald">
                    +{item.exercises_solved} retos · +{item.xp_earned} XP
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
