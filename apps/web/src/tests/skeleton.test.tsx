// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Skeleton } from '@/components/atoms';
import { InterviewsLobbyView } from '@/components/organisms/InterviewsLobbyView/InterviewsLobbyView';
import { DataGridResults } from '@/components/organisms/DataGridResults/DataGridResults';

describe('Skeleton Loaders', () => {
  beforeEach(() => {
    cleanup();
  });

  it('Skeleton renderiza con aria-hidden y clase qurio-skeleton', () => {
    const { container } = render(<Skeleton variant="text" className="w-32" />);
    const el = container.firstChild as HTMLElement;
    expect(el).toHaveAttribute('aria-hidden', 'true');
    expect(el.className).toContain('qurio-skeleton');
  });

  it('InterviewsLobbyView muestra 3 tarjetas skeleton cuando isLoading=true y sin plantillas', () => {
    render(
      <InterviewsLobbyView
        isAuthenticated={true}
        templates={[]}
        sessions={[]}
        isLoading={true}
        onStartTemplate={vi.fn()}
        onOpenSession={vi.fn()}
        onOpenAuth={vi.fn()}
      />
    );
    const status = screen.getByRole('status');
    expect(status).toBeInTheDocument();
    expect(screen.getByText(/Cargando simulacros.../i)).toBeInTheDocument();
    expect(status.querySelectorAll('.qurio-skeleton').length).toBeGreaterThanOrEqual(9);
  });

  it('DataGridResults muestra skeleton tabular y mensaje de límite PostgreSQL en status LOADING', () => {
    render(
      <DataGridResults
        status="LOADING"
        columns={[]}
        rows={[]}
      />
    );
    const status = screen.getByRole('status');
    expect(status).toBeInTheDocument();
    expect(
      screen.getByText(/Ejecutando consulta en PostgreSQL \(límite: 2,000 ms\).../i)
    ).toBeInTheDocument();
    expect(status.querySelectorAll('.qurio-skeleton').length).toBeGreaterThanOrEqual(20);
  });
});
