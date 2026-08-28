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
import type { Meal } from '../../api/types';

const mealDb: Meal[] = [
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
    const meal: Meal = { id: 99, name: body.name, created_at: '' };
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

function renderPicker(
  onSelect = vi.fn(),
  currentMeal: Meal | null = null,
  currentBeilagen: string[] = [],
) {
  return render(
    <TestProvider>
      <MealPicker
        open
        title="Frühstück · 19.08.2026"
        currentMeal={currentMeal}
        currentBeilagen={currentBeilagen}
        onClose={() => {}}
        onSelect={onSelect}
      />
    </TestProvider>,
  );
}

describe('MealPicker', () => {
  it('wählt eine Mahlzeit aus und speichert sie samt Beilagen', async () => {
    const onSelect = vi.fn();
    renderPicker(onSelect);

    const input = await screen.findByLabelText(/Mahlzeit suchen/);
    await userEvent.type(input, 'spag');

    const option = await screen.findByText('Spaghetti Bolognese');
    await userEvent.click(option);

    const beilagen = screen.getByLabelText(/Beilagen/);
    await userEvent.type(beilagen, 'Pommes, Salat');

    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }));

    await waitFor(() =>
      expect(onSelect).toHaveBeenCalledWith({
        meal: expect.objectContaining({ id: 1, name: 'Spaghetti Bolognese' }),
        beilagen: ['Pommes', 'Salat'],
      }),
    );
  });

  it('legt eine unbekannte Mahlzeit an und speichert sie', async () => {
    const onSelect = vi.fn();
    renderPicker(onSelect);

    const input = await screen.findByLabelText(/Mahlzeit suchen/);
    await userEvent.type(input, 'Gulasch');

    const createOption = await screen.findByText(/Gulasch.*anlegen/);
    await userEvent.click(createOption);

    await screen.findByText('Gulasch');
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }));

    await waitFor(() =>
      expect(onSelect).toHaveBeenCalledWith({
        meal: expect.objectContaining({ id: 99, name: 'Gulasch' }),
        beilagen: [],
      }),
    );
  });

  it('legt eine unbekannte Mahlzeit direkt über „Speichern“ an', async () => {
    const onSelect = vi.fn();
    renderPicker(onSelect);

    const input = await screen.findByLabelText(/Mahlzeit suchen/);
    await userEvent.type(input, 'Käsespätzle');

    // Speichern muss aktiv sein, sobald ein (neuer) Name eingegeben wurde
    const saveBtn = screen.getByRole('button', { name: 'Speichern' });
    expect(saveBtn).toBeEnabled();

    await userEvent.click(saveBtn);

    await waitFor(() =>
      expect(onSelect).toHaveBeenCalledWith({
        meal: expect.objectContaining({ id: 99, name: 'Käsespätzle' }),
        beilagen: [],
      }),
    );
  });

  it('zeigt „Entfernen“ bei vorhandener Mahlzeit und ruft onSelect(null) auf', async () => {
    const onSelect = vi.fn();
    renderPicker(onSelect, { id: 1, name: 'Spaghetti Bolognese', created_at: '' });

    const removeButton = await screen.findByRole('button', { name: 'Entfernen' });
    await userEvent.click(removeButton);

    expect(onSelect).toHaveBeenCalledWith(null);
  });

  it('initialisiert Mahlzeit und Beilagen aus der aktuellen Planung', async () => {
    renderPicker(vi.fn(), { id: 2, name: 'Bircher Müsli', created_at: '' }, ['Honig', 'Nüsse']);

    expect(screen.getByText('Bircher Müsli')).toBeInTheDocument();
    const beilagen = screen.getByLabelText(/Beilagen/) as HTMLInputElement;
    expect(beilagen.value).toBe('Honig, Nüsse');
  });
});
