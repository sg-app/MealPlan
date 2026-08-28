import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WeekCards } from '../../components/WeekCards/WeekCards';
import type { PlanEntry } from '../../api/types';

const weekDays = [
  '2026-08-17',
  '2026-08-18',
  '2026-08-19',
  '2026-08-20',
  '2026-08-21',
  '2026-08-22',
  '2026-08-23',
];

const plans: PlanEntry[] = [
  { id: 1, meal_id: 1, slot: 0, plan_date: '2026-08-17', meal_name: 'Bircher Müsli' },
  {
    id: 2,
    meal_id: 2,
    slot: 1,
    plan_date: '2026-08-17',
    meal_name: 'Spaghetti Bolognese',
    beilagen: ['Parmesan', 'Salat'],
  },
  { id: 3, meal_id: 3, slot: 2, plan_date: '2026-08-18', meal_name: 'Gemüsecurry' },
];

function renderCards(onSelect = vi.fn(), today = '2026-08-19') {
  return render(<WeekCards weekDays={weekDays} plans={plans} today={today} onSelect={onSelect} />);
}

function cardFor(date: string): HTMLElement {
  const card = screen.getAllByTestId('week-card').find((card) => card.dataset.date === date);
  if (!card) throw new Error(`Keine Card für ${date} gefunden`);
  return card;
}

describe('WeekCards', () => {
  it('rendert eine Card pro Tag (7 Cards)', () => {
    renderCards();

    const cards = screen.getAllByTestId('week-card');
    expect(cards).toHaveLength(7);
  });

  it('zeigt die geplanten Mahlzeiten in der passenden Card', () => {
    renderCards();

    expect(screen.getByText('Bircher Müsli')).toBeInTheDocument();
    expect(screen.getByText('Spaghetti Bolognese')).toBeInTheDocument();
    expect(screen.getByText('Gemüsecurry')).toBeInTheDocument();
  });

  it('zeigt optionale Beilagen zur Mahlzeit', () => {
    renderCards();

    expect(screen.getByText('Parmesan · Salat')).toBeInTheDocument();
  });

  it('ordnet Frühstück, Mittag und Abend untereinander in einer Card an', () => {
    renderCards();

    const card = screen.getAllByTestId('week-card')[0]; // Montag, 17.08.2026
    const labels = within(card)
      .getAllByRole('button')
      .map((btn) => btn.getAttribute('aria-label'));
    expect(labels).toEqual(['Frühstück 17.8.2026', 'Mittag 17.8.2026', 'Abend 17.8.2026']);
  });

  it('hebt den aktiven Tag (heute) hervor und kennzeichnet ihn als „Heute“', () => {
    renderCards();

    const todayCard = cardFor('2026-08-19');
    expect(todayCard).toHaveAttribute('data-today', 'true');
    expect(within(todayCard).getByText('Heute')).toBeInTheDocument();

    // Andere Cards sind nicht aktiv
    const otherCards = screen.getAllByTestId('week-card').filter((card) => card !== todayCard);
    for (const card of otherCards) {
      expect(card).toHaveAttribute('data-today', 'false');
    }
  });

  it('ruft onSelect mit Slot und Datum auf, wenn eine Mahlzeit gewählt wird', async () => {
    const onSelect = vi.fn();
    renderCards(onSelect);

    await userEvent.click(screen.getByRole('button', { name: 'Mittag 19.8.2026' }));

    expect(onSelect).toHaveBeenCalledWith(1, '2026-08-19');
  });

  it('rendert bei deaktivierten Slots nur die aktivierten', () => {
    render(
      <WeekCards
        weekDays={weekDays}
        plans={plans}
        today="2026-08-19"
        slots={[1, 2]}
        onSelect={vi.fn()}
      />,
    );

    const card = screen.getAllByTestId('week-card')[0];
    const labels = within(card)
      .getAllByRole('button')
      .map((btn) => btn.getAttribute('aria-label'));
    expect(labels).toEqual(['Mittag 17.8.2026', 'Abend 17.8.2026']);
  });
});
