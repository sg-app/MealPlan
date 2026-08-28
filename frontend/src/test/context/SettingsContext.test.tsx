import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SettingsProvider, useSettings } from '../../context/SettingsContext';

function Probe() {
  const { view, enabledSlots, setView, setSlotEnabled } = useSettings();
  return (
    <div>
      <span data-testid="view">{view}</span>
      <span data-testid="slots">{enabledSlots.join(',')}</span>
      <button onClick={() => setView('grid')}>set-grid</button>
      <button onClick={() => setSlotEnabled(0, false)}>hide-fruehstueck</button>
      <button onClick={() => setSlotEnabled(1, false)}>hide-mittag</button>
    </div>
  );
}

function renderProbe() {
  return render(
    <SettingsProvider>
      <Probe />
    </SettingsProvider>,
  );
}

describe('SettingsContext', () => {
  beforeEach(() => localStorage.clear());

  it('liefert Standardwerte: Cards-Ansicht und alle Slots aktiv', () => {
    renderProbe();

    expect(screen.getByTestId('view')).toHaveTextContent('cards');
    expect(screen.getByTestId('slots')).toHaveTextContent('0,1,2');
  });

  it('speichert Ansicht und Slots im localStorage', () => {
    renderProbe();

    fireEvent.click(screen.getByText('set-grid'));
    fireEvent.click(screen.getByText('hide-fruehstueck'));

    expect(screen.getByTestId('view')).toHaveTextContent('grid');
    expect(screen.getByTestId('slots')).toHaveTextContent('1,2');
    expect(localStorage.getItem('mealplan.view')).toBe('grid');
    expect(localStorage.getItem('mealplan.slots')).toBe('[1,2]');
  });

  it('liest gespeicherte Einstellungen beim Start', () => {
    localStorage.setItem('mealplan.view', 'grid');
    localStorage.setItem('mealplan.slots', '[0,2]');

    renderProbe();

    expect(screen.getByTestId('view')).toHaveTextContent('grid');
    expect(screen.getByTestId('slots')).toHaveTextContent('0,2');
  });

  it('verhindert das Deaktivieren des letzten aktiven Slots', () => {
    localStorage.setItem('mealplan.slots', '[1]');

    renderProbe();

    fireEvent.click(screen.getByText('hide-mittag'));
    expect(screen.getByTestId('slots')).toHaveTextContent('1');
  });
});
