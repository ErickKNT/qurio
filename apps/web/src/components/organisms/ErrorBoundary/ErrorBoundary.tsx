import React from 'react';
import { AlertOctagon, Home, RefreshCw } from 'lucide-react';
import { Button } from '@/components/atoms/Button/Button';

export interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Error inesperado durante el renderizado de la interfaz.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[Qurio ErrorBoundary]', error, info.componentStack);
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private handleGoHome = (): void => {
    window.location.assign('/');
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen w-full bg-canvas text-content-primary flex items-center justify-center p-6">
        <div
          role="alert"
          className="w-full max-w-lg rounded-2xl bg-surface-card border border-error/40 shadow-2xl p-6 flex flex-col gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-error/15 border border-error/30 flex items-center justify-center shrink-0">
              <AlertOctagon className="w-5 h-5 text-error" />
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-mono uppercase tracking-wider text-error font-semibold">
                RUNTIME EXCEPTION: UI render aborted
              </span>
              <h1 className="text-lg font-bold text-content-primary">
                Algo falló en esta pantalla
              </h1>
            </div>
          </div>

          <p className="text-sm text-content-secondary leading-relaxed">
            Se detuvo el renderizado para evitar estados inconsistentes. Tu progreso y tus borradores locales siguen guardados.
          </p>

          <pre className="text-xs font-mono text-error/90 bg-canvas/80 border border-border-subtle rounded-lg p-3 whitespace-pre-wrap break-words max-h-36 overflow-auto">
            {this.state.errorMessage}
          </pre>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <Button
              variant="secondary"
              size="sm"
              onClick={this.handleGoHome}
              leftIcon={<Home className="w-4 h-4" />}
            >
              Volver al inicio
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={this.handleRetry}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Reintentar
            </Button>
          </div>
        </div>
      </div>
    );
  }
}
