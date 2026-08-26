import { describe, it, expect, beforeAll, afterEach, afterAll } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMemo, type ReactNode } from 'react';
import { StatsPage } from '../../pages/StatsPage/StatsPage';

const initialStats = [
  {
    id: 1,
    name: 'Spätzle',
    total: 3,
    avg_per_week: 0.5,
    last_planned: '2026-08-20',
    weeks_since_last: 0,
  },
  { id: 2, name: 'Sushi', total: 0, avg_per_week: 0, last_planned: null, weeks_since_last: null },
  {
    id: 3,
    name: 'Tacos',
    total: 5,
    avg_per_week: 1.0,
    last_planned: '2026-07-28',
    weeks_since_last: 3,
  },
];

const patchLog: { id: number; name: string }[] = [];

const server = setupServer(
  http.get('/api/meals/stats', () => HttpResponse.json(initialStats)),
  http.patch('/api/meals/:id', async ({ request, params }) => {
    const body = (await request.json()) as { name: string };
    const id = Number(params.id);
    patchLog.push({ id, name: body.name });
    return HttpResponse.json({ id, name: body.name, created_at: '' });
  }),
  http.delete('/api/meals/:id', () => new HttpResponse(null, { status: 204 })),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  patchLog.length = 0;
});
afterAll(() => server.close());

function TestProvider({ children }: { children: ReactNode }) {
  const qc = useMemo(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }), []);
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

function renderStatsPage() {
  return render(
    <TestProvider>
      <StatsPage />
    </TestProvider>,
  );
}

describe('StatsPage', () => {
  it('sortiert nach „am längsten nicht geplant“ (nie geplant zuerst)', async () => {
    renderStatsPage();

    await screen.findByText('Sushi');

    const list = document.querySelector('.space-y-2');
    expect(list).not.toBeNull();
    const rows = Array.from(list!.querySelectorAll('li'));
    expect(rows).toHaveLength(3);
    expect(rows[0].textContent).toContain('Sushi'); // nie geplant -> zuerst
    expect(rows[1].textContent).toContain('Tacos'); // 3 Wochen
    expect(rows[2].textContent).toContain('Spätzle'); // 0 Wochen
  });

  it('zeigt Anzahl, Ø/Woche und letzte Planung an', async () => {
    renderStatsPage();

    await screen.findByText('Sushi');
    expect(screen.getByText(/∑ 5/)).toBeTruthy();
    expect(screen.getByText(/Ø 1\/Woche/)).toBeTruthy();
    // „vor X Wo.“-Anzeige
    expect(screen.getByText(/vor 3 Wo\./)).toBeTruthy();
  });

  it('benennt eine Mahlzeit über den Dialog um', async () => {
    renderStatsPage();

    await screen.findByText('Spätzle');
    await userEvent.click(screen.getByRole('button', { name: 'Spätzle umbenennen' }));

    const input = await screen.findByLabelText(/Name/);
    await userEvent.clear(input);
    await userEvent.type(input, 'Käsespätzle');
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }));

    await waitFor(() => expect(patchLog).toEqual([{ id: 1, name: 'Käsespätzle' }]));
  });
});
