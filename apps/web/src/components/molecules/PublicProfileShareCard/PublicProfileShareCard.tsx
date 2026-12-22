import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Lock,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { Button, Skeleton } from '@/components/atoms';
import { api, ApiError } from '@/lib/api';
import { ProfileSharingSettings } from '@/types';
import { cn } from '@/lib/utils';

export interface PublicProfileShareCardProps {
  isCloudAuth?: boolean;
  onOpenPublicProfile?: (slug: string) => void;
  onSettingsChange?: (settings: ProfileSharingSettings) => void;
  variant?: 'card' | 'modal-content';
  className?: string;
}

function formatSharingError(err: unknown, fallback: string): string {
  if (
    (err instanceof ApiError && err.status === 404) ||
    (err instanceof Error && err.message.trim().toLowerCase() === 'not found')
  ) {
    return 'El servicio de perfiles públicos aún se está actualizando en el servidor. Recarga en unos segundos.';
  }
  return err instanceof Error ? err.message : fallback;
}

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$/;

function validateLocalSlug(raw: string): string | null {
  const slug = raw.trim().toLowerCase();
  if (!slug) return 'Elige un identificador para tu enlace público.';
  if (slug.length < 3 || slug.length > 40) {
    return 'Debe tener entre 3 y 40 caracteres.';
  }
  if (slug.includes('--') || !SLUG_PATTERN.test(slug)) {
    return 'Usa solo letras minúsculas, números y guiones simples.';
  }
  return null;
}

export const PublicProfileShareCard: React.FC<PublicProfileShareCardProps> = ({
  isCloudAuth = false,
  onOpenPublicProfile,
  onSettingsChange,
  variant = 'card',
  className,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [slugInput, setSlugInput] = useState('');
  const [savedSlug, setSavedSlug] = useState<string | null>(null);
  const [savedIsPublic, setSavedIsPublic] = useState(false);
  const [publicUrl, setPublicUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isCloudAuth) {
      setIsLoading(false);
      return;
    }

    let active = true;
    setIsLoading(true);
    setError(null);

    api
      .getMyProfileSharing()
      .then((settings) => {
        if (!active) return;
        setIsPublic(settings.is_public_profile);
        setSavedIsPublic(settings.is_public_profile);
        setSavedSlug(settings.public_slug);
        setSlugInput(settings.public_slug || settings.suggested_slug || '');
        setPublicUrl(settings.public_url);
        onSettingsChange?.(settings);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          formatSharingError(
            err,
            'No se pudo cargar tu configuración de enlace público.'
          )
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isCloudAuth]);

  if (!isCloudAuth) {
    return null;
  }

  const normalizedInput = slugInput.trim().toLowerCase();
  const hasChanges =
    isPublic !== savedIsPublic || normalizedInput !== (savedSlug || '');

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://qurio.dev';
  const effectiveUrl =
    publicUrl || (savedIsPublic && savedSlug ? `${origin}/u/${savedSlug}` : null);

  const handleSave = async () => {
    setError(null);
    setSuccessMsg(null);

    if (isPublic || normalizedInput) {
      const validationErr = validateLocalSlug(normalizedInput);
      if (validationErr) {
        setError(validationErr);
        return;
      }
    }

    setIsSaving(true);
    try {
      const updated = await api.updateMyProfileSharing({
        is_public_profile: isPublic,
        public_slug: normalizedInput || null,
      });
      setIsPublic(updated.is_public_profile);
      setSavedIsPublic(updated.is_public_profile);
      setSavedSlug(updated.public_slug);
      setSlugInput(updated.public_slug || updated.suggested_slug || '');
      setPublicUrl(updated.public_url);
      onSettingsChange?.(updated);
      setSuccessMsg(
        updated.is_public_profile
          ? 'Tu enlace público está activo y listo para compartir.'
          : 'Tu perfil volvió a modo privado.'
      );
    } catch (err: unknown) {
      setError(
        formatSharingError(
          err,
          'No se pudieron guardar los cambios de privacidad.'
        )
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!effectiveUrl) return;
    try {
      await navigator.clipboard.writeText(effectiveUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('No se pudo copiar automáticamente. Copia el enlace manualmente.');
    }
  };

  return (
    <section
      className={cn(
        variant === 'card'
          ? 'rounded-2xl border border-border-subtle/70 bg-surface/80 p-5 sm:p-6 flex flex-col gap-4'
          : 'flex flex-col gap-4',
        className
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              'w-10 h-10 rounded-xl border flex items-center justify-center shrink-0',
              savedIsPublic
                ? 'bg-emerald/10 border-emerald/35 text-emerald'
                : 'bg-surface-dim border-border-subtle/70 text-content-muted'
            )}
          >
            {savedIsPublic ? (
              <Globe className="w-5 h-5" />
            ) : (
              <Lock className="w-5 h-5" />
            )}
          </div>
          <div className="flex flex-col gap-0.5">
            <h3 className="text-sm sm:text-base font-semibold text-content-primary">
              Enlace público de perfil
            </h3>
            <p className="text-xs text-content-muted">
              Comparte tu avance en rutas, racha, logros y constancias verificables.
            </p>
          </div>
        </div>

        {!isLoading && (
          <button
            type="button"
            role="switch"
            aria-checked={isPublic}
            aria-label="Activar perfil público"
            onClick={() => {
              setError(null);
              setSuccessMsg(null);
              setIsPublic((prev) => !prev);
            }}
            className={cn(
              'inline-flex items-center gap-2.5 self-start sm:self-center px-3 py-1.5 rounded-full border text-xs font-medium transition-colors',
              isPublic
                ? 'bg-emerald/10 border-emerald/40 text-emerald'
                : 'bg-surface-dim border-border-subtle text-content-muted hover:text-content-primary'
            )}
          >
            <span
              className={cn(
                'relative inline-flex h-4 w-7 items-center rounded-full transition-colors',
                isPublic ? 'bg-emerald' : 'bg-border-subtle'
              )}
            >
              <span
                className={cn(
                  'inline-block h-3 w-3 transform rounded-full bg-canvas transition-transform',
                  isPublic ? 'translate-x-3.5' : 'translate-x-0.5'
                )}
              />
            </span>
            <span>{isPublic ? 'Público' : 'Privado'}</span>
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3">
          <Skeleton variant="rect" className="h-10 w-full" />
          <Skeleton variant="text" className="h-3.5 w-2/3" />
        </div>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <label className="flex-1 flex items-center rounded-xl border border-border-subtle bg-canvas/70 focus-within:border-emerald/60 overflow-hidden transition-colors">
              <span className="px-3 py-2.5 text-xs font-mono text-content-muted border-r border-border-subtle/70 bg-surface-dim/50 select-none shrink-0">
                /u/
              </span>
              <input
                type="text"
                value={slugInput}
                onChange={(e) => {
                  setError(null);
                  setSuccessMsg(null);
                  setSlugInput(e.target.value.toLowerCase().replace(/\s+/g, '-'));
                }}
                placeholder="tu-nombre-sql"
                maxLength={40}
                spellCheck={false}
                autoComplete="off"
                className="flex-1 bg-transparent px-3 py-2 text-sm font-mono text-content-primary placeholder:text-content-muted/50 focus:outline-none min-w-0"
              />
            </label>

            <Button
              size="sm"
              variant={hasChanges ? 'emerald' : 'secondary'}
              isLoading={isSaving}
              disabled={!hasChanges}
              leftIcon={<Save className="w-3.5 h-3.5" />}
              onClick={handleSave}
              className="shrink-0 h-[40px]"
            >
              Guardar
            </Button>
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs font-medium text-[#ffb4ab] bg-[#ffb4ab]/10 border border-[#ffb4ab]/25 rounded-lg px-3 py-2"
            >
              {error}
            </p>
          )}

          {successMsg && !error && (
            <p className="text-xs font-medium text-emerald bg-emerald/10 border border-emerald/25 rounded-lg px-3 py-2">
              {successMsg}
            </p>
          )}

          {savedIsPublic && savedSlug && effectiveUrl && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl border border-emerald/25 bg-emerald/[0.04]">
              <span className="text-xs font-mono text-emerald truncate">
                {effectiveUrl}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={
                    copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )
                  }
                  onClick={handleCopy}
                  className="text-xs"
                >
                  {copied ? 'Copiado' : 'Copiar'}
                </Button>
                {onOpenPublicProfile && (
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
                    onClick={() => onOpenPublicProfile(savedSlug)}
                    className="text-xs"
                  >
                    Ver perfil
                  </Button>
                )}
              </div>
            </div>
          )}

          <div className="flex items-start gap-2 text-[11px] text-content-muted">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald/80 shrink-0 mt-0.5" />
            <span>
              Solo se muestra tu avance, logros, racha y constancias verificadas. Nunca
              se expone tu correo ni tus consultas SQL.
            </span>
          </div>
        </>
      )}
    </section>
  );
};
