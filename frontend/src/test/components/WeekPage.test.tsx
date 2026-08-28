import { describe, it, expect, beforeAll, beforeEach, afterEach, afterAll } from 'vitest';
import { render, screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMemo, type ReactNode } from 'react';
import { WeekPage } from '../../pages/WeekPage/WeekPage';
import { SettingsProvider } from '../../context/SettingsContext';
import {
  addDays,
  formatDateLocal,
  formatDateRange,
  getWeekDays,
  parseDate,
  todayString,
} from '../../utils/date';

const server = setupServer(http.get('/api/plans', () => HttpResponse.json([])));

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => localStorage.clear());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function TestProvider({ children }: { children: ReactNode }) {
  const qc = useMemo(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }), []);
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

function renderPage() {
  return render(
    <TestProvider>
      <SettingsProvider>
        <WeekPage />
      </SettingsProvider>
    </TestProvider>,
  );
}

/** Schließt den Einstellungs-Dialog und wartet, bis er aus dem DOM entfernt wurde. */
async function closeSettings() {
  await userEvent.click(screen.getByRole('button', { name: 'Fertig' }));
  await waitForElementToBeRemoved(() => screen.queryByRole('dialog'));
}

function cardDates(): string[] {
  return screen.getAllByTestId('week-card').map((card) => card.dataset.date!);
}

describe('WeekPage (7-Tage-Fenster ab heute)', () => {
  it('startet die Ansicht am heutigen Tag und zeigt 7 aufeinanderfolgende Tage', async () => {
    renderPage();

    await screen.findAllByTestId('week-card');

    const today = todayString();
    expect(cardDates()).toEqual(getWeekDays(today));
  });

  it('markiert den heutigen Tag als „Heute“', async () => {
    renderPage();

    const today = todayString();
    await screen.findAllByTestId('week-card');

    const todayCard = screen
      .getAllByTestId('week-card')
      .find((card) => card.dataset.date === today);
    expect(todayCard).toBeDefined();
    expect(todayCard).toHaveAttribute('data-today', 'true');
  });

  it('zeigt den sichtbaren Datumsbereich im Header an', async () => {
    renderPage();

    await screen.findAllByTestId('week-card');

    const days = getWeekDays(todayString());
    expect(screen.getByText(formatDateRange(days[0], days[6]))).toBeInTheDocument();
  });

  it('navigiert mit „Einen Tag vor“ um einen Tag nach vorne', async () => {
    renderPage();
    await screen.findAllByTestId('week-card');

    await userEvent.click(screen.getByRole('button', { name: 'Einen Tag vor' }));

    const nextStart = formatDateLocal(addDays(parseDate(todayString()), 1));
    await waitFor(() => {
      expect(cardDates()).toEqual(getWeekDays(nextStart));
    });
  });

  it('navigiert mit „Einen Tag zurück“ rückwärts und „Heute“ springt zurück', async () => {
    renderPage();
    await screen.findAllByTestId('week-card');

    const today = todayString();

    // Ein Tag zurück -> Fenster startet bei gestern
    await userEvent.click(screen.getByRole('button', { name: 'Einen Tag zurück' }));

    const prevStart = formatDateLocal(addDays(parseDate(today), -1));
    await waitFor(() => {
      expect(cardDates()).toEqual(getWeekDays(prevStart));
    });

    // „Heute“ => zurück zum heutigen Fenster
    await userEvent.click(screen.getByRole('button', { name: 'Heute' }));
    await waitFor(() => {
      expect(cardDates()).toEqual(getWeekDays(today));
    });
  });

  it('wechselt über die Einstellungen zwischen Cards- und Grid-Ansicht (gespeichert)', async () => {
    renderPage();
    await screen.findAllByTestId('week-card');

    // Zur Grid-Ansicht wechseln
    await userEvent.click(screen.getByRole('button', { name: 'Einstellungen' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Grid' }));
    await closeSettings();

    await waitFor(() => {
      expect(screen.queryAllByTestId('week-card')).toHaveLength(0);
    });
    expect(screen.getByTestId('week-grid')).toBeInTheDocument();
    expect(localStorage.getItem('mealplan.view')).toBe('grid');

    // Zurück zur Karten-Ansicht
    await userEvent.click(screen.getByRole('button', { name: 'Einstellungen' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Cards' }));
    await closeSettings();

    await waitFor(() => {
      expect(screen.getAllByTestId('week-card')).toHaveLength(7);
    });
    expect(localStorage.getItem('mealplan.view')).toBe('cards');
  });

  it('blendet Frühstück über die Einstellungen aus (gespeichert)', async () => {
    renderPage();
    await screen.findAllByTestId('week-card');

    expect(screen.getAllByRole('button', { name: /^Frühstück \d/ })).toHaveLength(7);

    await userEvent.click(screen.getByRole('button', { name: 'Einstellungen' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Frühstück' }));
    await closeSettings();

    expect(screen.queryAllByRole('button', { name: /^Frühstück \d/ })).toHaveLength(0);
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /^Mittag \d/ })).toHaveLength(7);
    });
    expect(localStorage.getItem('mealplan.slots')).toBe('[1,2]');
  });
});
