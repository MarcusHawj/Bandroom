import { render, screen, waitFor } from '@testing-library/react';
import { vi, beforeEach, describe, test, expect } from 'vitest';
import Availability, { slotLabel, nextDateFor, formatHour } from '../components/Availability';

const MEMBERS = [
  { id: 'a', name: 'Marcus', instrument: 'Drums', slots: ['Mon-18', 'Wed-18'] },
  { id: 'b', name: 'Alex', instrument: 'Bass', slots: ['Mon-18'] },
];
const BEST = { memberCount: 2, everyone: ['Mon-18'], allButOne: ['Wed-18'], counts: { 'Mon-18': 2, 'Wed-18': 1 } };

beforeEach(() => {
  global.fetch = vi.fn((url) =>
    Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve(url.includes('/best') ? BEST : MEMBERS),
    })
  );
});

describe('Availability helpers', () => {
  test('formats hours and slot labels', () => {
    expect(formatHour(12)).toBe('12pm');
    expect(formatHour(10)).toBe('10am');
    expect(slotLabel('Mon-18')).toBe('Mon 6pm–8pm');
  });

  test('finds the next date for a weekday', () => {
    // Wednesday, Dec 16, 2026 -> next Monday is Dec 21
    expect(nextDateFor('Mon', new Date(2026, 11, 16))).toBe('2026-12-21');
    // Next Wednesday from a Wednesday is one week later
    expect(nextDateFor('Wed', new Date(2026, 11, 16))).toBe('2026-12-23');
  });
});

describe('Availability tab', () => {
  test('shows members and the best time for everyone', async () => {
    render(<Availability />);
    await waitFor(() => expect(screen.getByText('Marcus · Drums')).toBeInTheDocument());
    expect(screen.getByText('Alex · Bass')).toBeInTheDocument();
    expect(screen.getByText('Mon 6pm–8pm')).toBeInTheDocument();
    expect(screen.getByText('Schedule practice')).toBeInTheDocument();
  });
});
