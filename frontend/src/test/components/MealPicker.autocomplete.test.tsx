import { describe, it, expect, beforeAll, afterEach, afterAll, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMemo, type ReactNode } from 'react';

// Kein Mock: Hier wird die echte MUI-Autocomplete gerendert, um die
// Verkabelung (input id / role=combobox / label htmlFor) zu prüfen.
// Regression: Wurde `slotProps` in renderInput nicht mit ...params.slotProps
// gemischt, verlor MUI den Input („Unable to find the input element“) und
// das AutoComplete-Popup öffnete nie.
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
    return HttpResponse.json(mealDb.filter((m) => m.name.toLowerCase().includes(search)));
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function TestProvider({ children }: { children: ReactNode }) {
  const qc = useMemo(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }), []);
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe('MealPicker (echte MUI-Autocomplete)', () => {
  it('verkabelt Autocomplete-Input und Beschriftungen korrekt (href/id)', async () => {
    render(
      <TestProvider>
        <MealPicker
          open
          title="Frühstück · 19.08.2026"
          currentMeal={null}
          currentBeilagen={[]}
          onClose={() => {}}
          onSelect={vi.fn()}
        />
      </TestProvider>,
    );

    // MUI-Autocomplete-Input muss via htmlInput-slotProps verdrahtet sein
    const mealInput = (await screen.findByRole('combobox')) as HTMLInputElement;
    expect(mealInput.id).toBeTruthy();

    // Label muss auf das Input-Element verweisen (inputLabel-slotProps erhalten)
    const mealLabel = mealInput.closest('.MuiFormControl-root')?.querySelector('label');
    expect(mealLabel?.getAttribute('for')).toBe(mealInput.id);

    // Beilagen-Textfeld analog
    const beilagenInput = Array.from(document.querySelectorAll<HTMLInputElement>('input')).find(
      (i) => i !== mealInput,
    );
    const beilagenLabel = Array.from(document.querySelectorAll('label')).find((l) =>
      l.textContent?.includes('Beilagen'),
    );
    expect(beilagenInput?.id).toBeTruthy();
    expect(beilagenLabel?.getAttribute('for')).toBe(beilagenInput?.id);
  });
});
