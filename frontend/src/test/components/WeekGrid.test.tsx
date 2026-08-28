import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WeekGrid } from '../../components/WeekGrid/WeekGrid';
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

function renderGrid(onSelect = vi.fn(), today = '2026-08-19') {
  return render(<WeekGrid weekDays={weekDays} plans={plans} today={today} onSelect={onSelect} />);
}

describe('WeekGrid', () => {
  it('zeigt die Slots Frühstück, Mittag und Abend in der Kopfzeile', () => {
    renderGrid();

    expect(screen.getByText('Frühstück')).toBeInTheDocument();
    expect(screen.getByText('Mittag')).toBeInTheDocument();
    expect(screen.getByText('Abend')).toBeInTheDocument();
  });

  it('zeigt die geplanten Mahlzeiten', () => {
    renderGrid();

    expect(screen.getByText('Bircher Müsli')).toBeInTheDocument();
    expect(screen.getByText('Spaghetti Bolognese')).toBeInTheDocument();
    expect(screen.getByText('Gemüsecurry')).toBeInTheDocument();
  });

  it('zeigt optionale Beilagen unter der Mahlzeit', () => {
    renderGrid();

    expect(screen.getByText('Parmesan · Salat')).toBeInTheDocument();
  });

  it('hebt den heutigen Tag hervor', () => {
    renderGrid();

    const todayCell = screen
      .getAllByTestId('week-grid-day')
      .find((cell) => cell.dataset.date === '2026-08-19');
    expect(todayCell).toBeDefined();
    expect(todayCell).toHaveAttribute('data-today', 'true');
  });

  it('ruft onSelect mit Slot und Datum auf, wenn eine Mahlzeit gewählt wird', async () => {
    const onSelect = vi.fn();
    renderGrid(onSelect);

    await userEvent.click(screen.getByRole('button', { name: 'Mittag 19.8.2026' }));

    expect(onSelect).toHaveBeenCalledWith(1, '2026-08-19');
  });

  it('rendert bei deaktivierten Slots nur die aktiven', () => {
    render(
      <WeekGrid
        weekDays={weekDays}
        plans={plans}
        today="2026-08-19"
        slots={[1, 2]}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.queryByText('Frühstück')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Frühstück 17.8.2026' })).not.toBeInTheDocument();
    expect(screen.getByText('Mittag')).toBeInTheDocument();
    expect(screen.getByText('Abend')).toBeInTheDocument();
  });
});
