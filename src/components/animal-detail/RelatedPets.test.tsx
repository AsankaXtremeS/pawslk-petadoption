import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import RelatedPets, { type RelatedPet } from './RelatedPets';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const pets = (n: number, postType: 'adopt' | 'lost' = 'adopt'): RelatedPet[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `p${i}`, type: 'dog', gender: 'female', photo_url: null, location_name: `Town ${i}`, post_type: postType,
  }));

const setup = (list: RelatedPet[]) => render(<MemoryRouter><RelatedPets pets={list} /></MemoryRouter>);

describe('RelatedPets', () => {
  it('shows 4 pets per page and pages with the arrows', () => {
    setup(pets(6));
    expect(screen.getAllByRole('article')).toHaveLength(4);
    expect(screen.getByText('Town 0')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'detail.relatedNext' }));
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(screen.getByText('Town 4')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'detail.relatedNext' }));
    expect(screen.getByText('Town 0')).toBeInTheDocument();
  });

  it('hides the arrows when everything fits on one page', () => {
    setup(pets(3));
    expect(screen.queryByRole('button', { name: 'detail.relatedNext' })).not.toBeInTheDocument();
  });

  it('links each pet to its page and labels lost pets as Lost', () => {
    setup(pets(1, 'lost'));
    expect(screen.getByText('home.recent.viewDetails').closest('a')).toHaveAttribute('href', '/animals/p0');
    expect(screen.getByText('browse.lost')).toBeInTheDocument();
  });

  it('shows 6 pets and no arrows on desktop', () => {
    const spy = vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: true, media: query, onchange: null,
      addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
    setup(pets(10));
    expect(screen.getAllByRole('article')).toHaveLength(6);
    expect(screen.queryByRole('button', { name: 'detail.relatedNext' })).not.toBeInTheDocument();
    spy.mockRestore();
  });

  it('says so when there are no related pets', () => {
    setup([]);
    expect(screen.getByText('detail.relatedEmpty')).toBeInTheDocument();
  });
});
