import React, { useEffect, useRef, useState } from 'react';
import { KeyRound, LogOut, ShieldAlert, ShieldCheck, Trash2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/atoms/Button/Button';
import { FormField } from '@/components/molecules/FormField/FormField';
import { cn } from '@/lib/utils';

const HOLD_DURATION_MS = 1500;

export interface AccountSecurityCardProps {
  email?: string | null;
  isCloudAuth: boolean;
  isAdmin: boolean;
  onUpdatePassword?: (newPassword: string) => Promise<{ success: boolean; error?: string }>;
  onSignOut?: () => Promise<void> | void;
  onDeleteAccount?: () => Promise<{ success: boolean; error?: string }>;
}

export const AccountSecurityCard: React.FC<AccountSecurityCardProps> = ({
  email,
  isCloudAuth,
  isAdmin,
  onUpdatePassword,
  onSignOut,
  onDeleteAccount,
}) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdSuccess, setPwdSuccess] = useState<string | null>(null);
  const [isUpdatingPwd, setIsUpdatingPwd] = useState(false);

  const [isHoldingDelete, setIsHoldingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const holdTimerRef = useRef<number | null>(null);

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setIsHoldingDelete(false);
  };

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
      }
    };
  }, []);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError(null);
    setPwdSuccess(null);

    if (newPassword.length < 8) {
      setPwdError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('Las contraseñas no coinciden.');
      return;
    }
    if (!onUpdatePassword) return;

    setIsUpdatingPwd(true);
    try {
      const res = await onUpdatePassword(newPassword);
      if (!res.success) {
        setPwdError(res.error || 'No se pudo actualizar la contraseña.');
      } else {
        setNewPassword('');
        setConfirmPassword('');
        setPwdSuccess('Contraseña actualizada correctamente.');
      }
    } catch (err: any) {
      setPwdError(err?.message || 'No se pudo actualizar la contraseña.');
    } finally {
      setIsUpdatingPwd(false);
    }
  };

  const triggerDelete = async () => {
    clearHoldTimer();
    if (!onDeleteAccount || isDeleting) return;
    setDeleteError(null);
    setIsDeleting(true);
    try {
      const res = await onDeleteAccount();
      if (!res.success) {
        setDeleteError(res.error || 'No se pudo eliminar tu cuenta.');
      }
    } catch (err: any) {
      setDeleteError(err?.message || 'No se pudo eliminar tu cuenta.');
    } finally {
      setIsDeleting(false);
    }
  };

  const startHoldDelete = () => {
    if (isDeleting || isHoldingDelete || !onDeleteAccount) return;
    setDeleteError(null);
    setIsHoldingDelete(true);
    holdTimerRef.current = window.setTimeout(() => {
      void triggerDelete();
    }, HOLD_DURATION_MS);
  };

  return (
    <section
      aria-labelledby="account-security-title"
      className="rounded-2xl bg-surface border border-border-subtle/80 p-5 sm:p-6 flex flex-col gap-5"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border-subtle/50 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/25 flex items-center justify-center text-primary">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h2 id="account-security-title" className="text-sm sm:text-base font-bold text-content-primary">
              Cuenta y seguridad
            </h2>
            <p className="text-xs text-content-secondary">
              Gestiona tu contraseña, tu sesión activa y el estado de tu cuenta.
            </p>
          </div>
        </div>
      </div>

      {/* 1. Cambio de contraseña */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-content-primary">
          <KeyRound className="w-3.5 h-3.5 text-cyan-accent" />
          <span>Cambiar contraseña</span>
        </div>

        {isCloudAuth && onUpdatePassword ? (
          <form onSubmit={handlePasswordSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField
              label="Nueva contraseña"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              disabled={isUpdatingPwd}
            />
            <FormField
              label="Confirmar contraseña"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repite la nueva contraseña"
              disabled={isUpdatingPwd}
            />

            {(pwdError || pwdSuccess) && (
              <div className="md:col-span-2">
                {pwdError && (
                  <p role="alert" className="text-xs font-mono text-error bg-error/10 border border-error/30 rounded-lg px-3 py-2">
                    {pwdError}
                  </p>
                )}
                {pwdSuccess && (
                  <p role="status" className="text-xs font-mono text-emerald bg-emerald/10 border border-emerald/30 rounded-lg px-3 py-2 flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{pwdSuccess}</span>
                  </p>
                )}
              </div>
            )}

            <div className="md:col-span-2 flex justify-end">
              <Button type="submit" variant="secondary" size="sm" isLoading={isUpdatingPwd}>
                Actualizar contraseña
              </Button>
            </div>
          </form>
        ) : (
          <p className="text-xs text-content-muted bg-surface-dim/50 border border-border-subtle/50 rounded-lg px-3 py-2.5">
            El cambio de contraseña solo está disponible cuando tienes sesión iniciada en la nube.
          </p>
        )}
      </div>

      {/* 2. Sesión activa */}
      <div className="pt-4 border-t border-border-subtle/50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="text-xs font-semibold text-content-primary">Sesión activa</span>
          <span className="text-xs font-mono text-content-secondary truncate">
            {email || (isCloudAuth ? 'Cuenta en la nube' : 'Modo local / demo')}
          </span>
        </div>
        {onSignOut && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void onSignOut()}
            leftIcon={<LogOut className="w-3.5 h-3.5" />}
          >
            Cerrar sesión
          </Button>
        )}
      </div>

      {/* 3. Zona de peligro: Auto-eliminación de cuenta */}
      <div className="pt-4 border-t border-error/25 flex flex-col gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-error">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Zona de peligro</span>
        </div>

        {isAdmin ? (
          <p className="text-xs text-content-secondary bg-surface-dim/50 border border-border-subtle/50 rounded-lg px-3 py-2.5">
            Las cuentas de administrador están protegidas y no pueden auto-eliminarse desde el perfil.
          </p>
        ) : !isCloudAuth ? (
          <p className="text-xs text-content-muted bg-surface-dim/50 border border-border-subtle/50 rounded-lg px-3 py-2.5">
            Estás en modo local/demo. No hay ninguna cuenta remota que eliminar.
          </p>
        ) : (
          <div className="rounded-xl bg-error/[0.06] border border-error/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-semibold text-content-primary">
                Eliminar mi cuenta permanentemente
              </span>
              <span className="text-[11px] text-content-secondary">
                Mantén presionado 1.5 s para confirmar. Esta acción no se puede deshacer.
              </span>
            </div>

            <button
              type="button"
              disabled={isDeleting || !onDeleteAccount}
              onPointerDown={startHoldDelete}
              onPointerUp={clearHoldTimer}
              onPointerLeave={clearHoldTimer}
              onPointerCancel={clearHoldTimer}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                  e.preventDefault();
                  startHoldDelete();
                }
              }}
              onKeyUp={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  clearHoldTimer();
                }
              }}
              aria-label="Mantener presionado para eliminar cuenta"
              className={cn(
                'relative overflow-hidden inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-error/45 bg-surface-card text-error select-none shrink-0 transition-colors disabled:opacity-50',
                isHoldingDelete && 'text-white'
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'qurio-hold-fill absolute inset-0 bg-error/85 pointer-events-none',
                  isHoldingDelete ? 'qurio-hold-fill-active' : ''
                )}
                style={{
                  clipPath: isHoldingDelete ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)',
                  transitionDuration: isHoldingDelete ? `${HOLD_DURATION_MS}ms` : '120ms',
                }}
              />
              <Trash2 className="w-3.5 h-3.5 relative z-10" />
              <span className="relative z-10">
                {isDeleting
                  ? 'Eliminando...'
                  : isHoldingDelete
                  ? 'Mantén presionado...'
                  : 'Mantener para eliminar'}
              </span>
            </button>
          </div>
        )}

        {deleteError && (
          <p role="alert" className="text-xs font-mono text-error bg-error/10 border border-error/30 rounded-lg px-3 py-2">
            {deleteError}
          </p>
        )}
      </div>
    </section>
  );
};
