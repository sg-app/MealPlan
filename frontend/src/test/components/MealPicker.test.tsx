import { describe, it, expect, beforeAll, afterEach, afterAll, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMemo, type ReactNode } from 'react';

// MUI Autocomplete ist in jsdom fragil (Popper/Popup-Interaktionen).
// Wir mocken es als minimalen Combobox, um die Logik der MealPicker-
// Komponente zuverlässig zu testen.
vi.mock('@mui/material/Autocomplete', async () => {
  const { useState } = await import('react');
  return {
    __esModule: true,
    default: (props: any) => {
      const { options, onInputChange, onChange, getOptionLabel } = props;
      const [value, setValue] = useState('');
      return (
        <div>
          <input
            aria-label="Mahlzeit suchen"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              onInputChange?.(e, e.target.value, 'input');
            }}
          />
          <ul>
            {options.map((o: any, i: number) => (
              <li
                key={typeof o.id === 'number' ? o.id : i}
                role="option"
                onClick={() => onChange?.({}, o, 'selectOption')}
              >
                {getOptionLabel(o)}
              </li>
            ))}
          </ul>
        </div>
      );
    },
  };
});

import { MealPicker } from '../../components/MealPicker/MealPicker';

const mealDb: { id: number; name: string; created_at: string }[] = [
  { id: 1, name: 'Spaghetti Bolognese', created_at: '' },
  { id: 2, name: 'Bircher Müsli', created_at: '' },
];

const server = setupServer(
  http.get('/api/meals', ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').toLowerCase();
    const filtered = mealDb.filter((m) => m.name.toLowerCase().includes(search));
    return HttpResponse.json(filtered);
  }),
  http.post('/api/meals', async ({ request }) => {
    const body = (await request.json()) as { name: string };
    const meal = { id: 99, name: body.name, created_at: '' };
    mealDb.push(meal);
    return HttpResponse.json(meal, { status: 201 });
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function TestProvider({ children }: { children: ReactNode }) {
  const qc = useMemo(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }), []);
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

function renderPicker(onSelect = vi.fn(), currentMealId: number | null = null) {
  return render(
    <TestProvider>
      <MealPicker
        open
        title="Frühstück · 19.08.2026"
        currentMealId={currentMealId}
        onClose={() => {}}
        onSelect={onSelect}
      />
    </TestProvider>,
  );
}

describe('MealPicker', () => {
  it('sucht live und wählt eine vorhandene Mahlzeit aus', async () => {
    const onSelect = vi.fn();
    renderPicker(onSelect);

    const input = await screen.findByLabelText(/Mahlzeit suchen/);
    await userEvent.type(input, 'spag');

    const option = await screen.findByText('Spaghetti Bolognese');
    await userEvent.click(option);

    await waitFor(() =>
      expect(onSelect).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1, name: 'Spaghetti Bolognese' }),
      ),
    );
  });

  it('bietet „anlegen“ für unbekannte Eingaben an und legt die Mahlzeit an', async () => {
    const onSelect = vi.fn();
    renderPicker(onSelect);

    const input = await screen.findByLabelText(/Mahlzeit suchen/);
    await userEvent.type(input, 'Gulasch');

    const createOption = await screen.findByText(/Gulasch.*anlegen/);
    await userEvent.click(createOption);

    await waitFor(() =>
      expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 99, name: 'Gulasch' })),
    );
  });

  it('zeigt „Entfernen“, wenn eine Mahlzeit gesetzt ist und ruft onSelect(null) auf', async () => {
    const onSelect = vi.fn();
    renderPicker(onSelect, 1);

    const removeButton = await screen.findByRole('button', { name: 'Entfernen' });
    await userEvent.click(removeButton);

    expect(onSelect).toHaveBeenCalledWith(null);
  });
});
