import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, beforeEach, describe, test, expect } from 'vitest';
import App from '../App';
import Songs from '../components/Songs';

const SONGS = [
  { id: '1', title: 'Wonderwall', key: 'F#m', bpm: 87, notes: '', status: 'ready' },
  { id: '2', title: 'Blackbird', key: 'G', bpm: 94, notes: 'Fingerpicked', status: 'learning' },
];

beforeEach(() => {
  global.fetch = vi.fn((url) =>
    Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve(url.includes('/api/songs') ? SONGS : []),
    })
  );
});

describe('App', () => {
  test('renders the BandRoom header and tabs', async () => {
    render(<App />);
    expect(screen.getByText('🎸 BandRoom')).toBeInTheDocument();
    expect(screen.getByText('🎵 Songs')).toBeInTheDocument();
    expect(screen.getByText('📝 Setlists')).toBeInTheDocument();
    expect(screen.getByText('📅 Practices')).toBeInTheDocument();
  });

  test('loads songs from the API', async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByText('Wonderwall')).toBeInTheDocument());
    expect(screen.getByText('Blackbird')).toBeInTheDocument();
  });

  test('switches to the Practices tab', async () => {
    render(<App />);
    fireEvent.click(screen.getByText('📅 Practices'));
    expect(await screen.findByText('Schedule a practice')).toBeInTheDocument();
  });
});

describe('Songs', () => {
  test('filters songs by status', () => {
    render(<Songs songs={SONGS} onChange={() => {}} />);
    fireEvent.change(screen.getByLabelText('Filter by status'), { target: { value: 'learning' } });
    expect(screen.getByText('Blackbird')).toBeInTheDocument();
    expect(screen.queryByText('Wonderwall')).not.toBeInTheDocument();
  });

  test('shows an empty message when there are no songs', () => {
    render(<Songs songs={[]} onChange={() => {}} />);
    expect(screen.getByText('No songs yet. Add your first one above.')).toBeInTheDocument();
  });
});

describe('Songs polish', () => {
  test('searches songs by title', () => {
    render(<Songs songs={SONGS} onChange={() => {}} />);
    fireEvent.change(screen.getByLabelText('Search songs'), { target: { value: 'black' } });
    expect(screen.getByText('Blackbird')).toBeInTheDocument();
    expect(screen.queryByText('Wonderwall')).not.toBeInTheDocument();
  });

  test('shows how many songs are performance-ready', () => {
    render(<Songs songs={SONGS} onChange={() => {}} />);
    expect(screen.getByText('1 of 2 songs performance-ready')).toBeInTheDocument();
  });
});
