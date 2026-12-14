import { render, screen, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import RecentAnimals from './RecentAnimals';
import type { Animal } from '@/hooks/useAnimals';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

const makeAnimals = (n: number): Animal[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `a${i}`,
    created_at: '2026-12-01T00:00:00Z',
    type: 'dog',
    gender: 'male',
    photo_url: null,
    location_name: `Town ${i}`,
    description: null,
    reporter_name: null,
    is_adopted: false,
    adopted_at: null,
    user_id: null,
    contact_number: null,
    reaction_count: 0,
    comment_count: 0,
    post_type: 'adopt',
  }));

let observerCallback: IntersectionObserverCallback | null = null;

function mockScreen(isPhone: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
    matches: isPhone,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

function renderList(count: number) {
  return render(
    <MemoryRouter>
      <RecentAnimals animals={makeAnimals(count)} isLoading={false} />
    </MemoryRouter>,
  );
}

const cardCount = () => screen.getAllByRole('article').length;

describe('RecentAnimals', () => {
  beforeEach(() => {
    observerCallback = null;
    vi.stubGlobal('IntersectionObserver', class {
      constructor(cb: IntersectionObserverCallback) { observerCallback = cb; }
      observe() {}
      disconnect() {}
      unobserve() {}
      takeRecords() { return []; }
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('shows 10 cards on tablets and laptops', () => {
    mockScreen(false);
    renderList(25);
    expect(cardCount()).toBe(10);
  });

  it('keeps loading more cards on phones as the user scrolls, until all are shown', () => {
    mockScreen(true);
    renderList(25);
    expect(cardCount()).toBe(10);

    const scrollToEnd = () => act(() => observerCallback?.([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
    scrollToEnd();
    expect(cardCount()).toBe(20);
    scrollToEnd();
    expect(cardCount()).toBe(25);
  });

  it('has a View all link at the bottom as well as the top', () => {
    mockScreen(false);
    renderList(3);
    const links = screen.getAllByText('home.recent.viewAll').map(el => el.closest('a'));
    expect(links).toHaveLength(2);
    links.forEach(a => expect(a).toHaveAttribute('href', '/animals'));
  });
});
