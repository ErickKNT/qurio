// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ErrorBoundary } from '@/components/organisms/ErrorBoundary/ErrorBoundary';
import { DataGridResults } from '@/components/organisms/DataGridResults/DataGridResults';
import { buildCsvContent, buildJsonContent } from '@/lib/exportResults';

afterEach(() => {
  cleanup();
});

const ThrowingChild: React.FC<{ shouldThrow: boolean }> = ({ shouldThrow }) => {
  if (shouldThrow) {
    throw new Error('Fallo simulado de render');
  }
  return <div>Contenido recuperado</div>;
};

describe('ErrorBoundary', () => {
  it('captura errores de render y permite reintentar', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <ErrorBoundary>
        <ThrowingChild shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/Fallo simulado de render/i)).toBeInTheDocument();

    rerender(
      <ErrorBoundary>
        <ThrowingChild shouldThrow={false} />
      </ErrorBoundary>
    );
    fireEvent.click(screen.getByRole('button', { name: /Reintentar/i }));
    expect(screen.getByText('Contenido recuperado')).toBeInTheDocument();
    spy.mockRestore();
  });
});

describe('exportResults', () => {
  it('serializa CSV escapando comas, comillas dobles, saltos de línea y NULL', () => {
    const csv = buildCsvContent(
      ['nombre', 'nota', 'extra'],
      [
        ['Laptop, "Pro"', 'Línea 1\nLínea 2', null],
        ['Mouse', 'Simple', 42],
      ]
    );
    expect(csv).toBe(
      'nombre,nota,extra\r\n"Laptop, ""Pro""","Línea 1\nLínea 2",\r\nMouse,Simple,42'
    );
  });

  it('serializa JSON como arreglo de objetos con nulos preservados', () => {
    const json = buildJsonContent(['id', 'nombre'], [[1, 'Ana'], [2, null]]);
    expect(JSON.parse(json)).toEqual([
      { id: 1, nombre: 'Ana' },
      { id: 2, nombre: null },
    ]);
  });
});

describe('DataGridResults — Fase 25 UX', () => {
  it('muestra botón de reintento en ERROR y dispara onRetry', () => {
    const onRetry = vi.fn();
    render(
      <DataGridResults
        status="ERROR"
        error="Error de red temporal"
        onRetry={onRetry}
      />
    );
    const btn = screen.getByRole('button', { name: /Reintentar consulta/i });
    fireEvent.click(btn);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renderiza diagnóstico sugerido y tablas comparativas lado a lado en Comparativa Semántica', () => {
    render(
      <DataGridResults
        status="FAILED"
        rowCount={1}
        columns={[{ name: 'cliente', type: 'text' }]}
        rows={[['Ana']]}
        diff={{
          reason: 'Tu consulta devolvió 1 filas, pero se esperaban 2.',
          expected_columns: ['cliente', 'pedido_id'],
          actual_columns: ['cliente', 'pedido_id'],
          expected_row_count: 2,
          actual_row_count: 1,
          sample_expected_rows: [['Ana', 1], ['Luis', null]],
          sample_actual_rows: [['Ana', 1]],
          diagnostic_code: 'MISSING_NULL_JOIN_ROWS',
          diagnostic_hint: 'Revisa si usaste INNER JOIN en lugar de LEFT JOIN.',
        }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Comparativa Semántica/i }));
    expect(screen.getByText(/Diagnóstico sugerido/i)).toBeInTheDocument();
    expect(screen.getByText(/LEFT JOIN/i)).toBeInTheDocument();
    expect(screen.getByText(/Resultado esperado \(muestra\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Tu resultado \(muestra\)/i)).toBeInTheDocument();
  });

  it('muestra botones CSV y JSON solo en modo Playground con éxito y filas', () => {
    const { rerender } = render(
      <DataGridResults
        status="SUCCESS"
        isPlayground={true}
        rowCount={1}
        columns={[{ name: 'id', type: 'int' }]}
        rows={[[1]]}
      />
    );
    expect(screen.getByRole('button', { name: /Exportar resultados a CSV/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Exportar resultados a JSON/i })).toBeInTheDocument();

    rerender(
      <DataGridResults
        status="SUCCESS"
        isPlayground={false}
        rowCount={1}
        columns={[{ name: 'id', type: 'int' }]}
        rows={[[1]]}
      />
    );
    expect(screen.queryByRole('button', { name: /Exportar resultados a CSV/i })).not.toBeInTheDocument();
  });
});
