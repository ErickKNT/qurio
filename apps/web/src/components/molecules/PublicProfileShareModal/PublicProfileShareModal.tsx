import React, { useRef } from 'react';
import { Globe, X } from 'lucide-react';
import { Button } from '@/components/atoms';
import { PublicProfileShareCard } from '@/components/molecules/PublicProfileShareCard/PublicProfileShareCard';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { ProfileSharingSettings } from '@/types';

export interface PublicProfileShareModalProps {
  isOpen: boolean;
  isCloudAuth?: boolean;
  onClose: () => void;
  onOpenPublicProfile?: (slug: string) => void;
  onSettingsChange?: (settings: ProfileSharingSettings) => void;
  onOpenAuth?: () => void;
}

export const PublicProfileShareModal: React.FC<PublicProfileShareModalProps> = ({
  isOpen,
  isCloudAuth = false,
  onClose,
  onOpenPublicProfile,
  onSettingsChange,
  onOpenAuth,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap(isOpen, dialogRef, onClose);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-canvas/80 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-profile-modal-title"
        className="w-full max-w-lg rounded-2xl border border-border-subtle bg-surface shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-border-subtle/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary-light shrink-0">
              <Globe className="w-4 h-4" />
            </div>
            <h2
              id="share-profile-modal-title"
              className="text-base font-bold text-content-primary truncate"
            >
              Compartir perfil público
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="p-1.5 rounded-lg text-content-muted hover:text-content-primary hover:bg-surface-dim transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {isCloudAuth ? (
            <PublicProfileShareCard
              variant="modal-content"
              isCloudAuth={isCloudAuth}
              onSettingsChange={onSettingsChange}
              onOpenPublicProfile={
                onOpenPublicProfile
                  ? (slug) => {
                      onClose();
                      onOpenPublicProfile(slug);
                    }
                  : undefined
              }
            />
          ) : (
            <div className="flex flex-col items-center text-center gap-4 py-4">
              <p className="text-sm text-content-secondary max-w-sm">
                Inicia sesión o crea tu cuenta en Qurio para activar tu enlace público
                y compartir tu avance en rutas, racha y constancias verificables.
              </p>
              {onOpenAuth && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    onClose();
                    onOpenAuth();
                  }}
                >
                  Iniciar sesión
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
