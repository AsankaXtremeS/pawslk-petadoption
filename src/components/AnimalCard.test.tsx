import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import AnimalCard from './AnimalCard';
import type { Animal } from '@/hooks/useAnimals';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));

const baseAnimal: Animal = {
  id: 'a1',
  created_at: '2026-12-01T00:00:00Z',
  type: 'dog',
  gender: 'female',
  photo_url: null,
  location_name: 'Galle',
  description: 'A friendly and active dog waiting for a kind family.',
  reporter_name: null,
  is_adopted: false,
  adopted_at: null,
  user_id: 'owner',
  contact_number: '94771234567',
  reaction_count: 0,
  comment_count: 0,
  post_type: 'adopt',
};

function setup(animal: Partial<Animal> = {}) {
  return render(
    <MemoryRouter>
      <AnimalCard animal={{ ...baseAnimal, ...animal }} />
    </MemoryRouter>,
  );
}

describe('AnimalCard', () => {
  it('shows the Available badge instead of Waiting', () => {
    setup();
    expect(screen.getByText('home.recent.available')).toBeInTheDocument();
    expect(screen.queryByText('browse.waiting')).not.toBeInTheDocument();
  });

  it('has no like/heart button', () => {
    setup();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows the title, description and location, but not the phone number as text', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'report.female report.dog' })).toBeInTheDocument();
    expect(screen.getByText(baseAnimal.description!)).toBeInTheDocument();
    expect(screen.getByText('Galle')).toBeInTheDocument();
    expect(screen.queryByText(/77\s?123\s?4567/)).not.toBeInTheDocument();
  });

  it('links Call to the phone number and both Details labels to the animal page', () => {
    setup();
    expect(screen.getByText('home.recent.call').closest('a')).toHaveAttribute('href', 'tel:+94771234567');
    expect(screen.getByText('home.recent.details').closest('a')).toHaveAttribute('href', '/animals/a1');
    expect(screen.getByText('home.recent.viewDetails').closest('a')).toHaveAttribute('href', '/animals/a1');
  });

  it('hides the Call button when there is no contact number', () => {
    setup({ contact_number: null });
    expect(screen.queryByText('home.recent.call')).not.toBeInTheDocument();
    expect(screen.getByText('home.recent.viewDetails')).toBeInTheDocument();
  });

  it('labels lost pets as Lost and still offers Call', () => {
    setup({ post_type: 'lost' });
    expect(screen.getByText('browse.lost')).toBeInTheDocument();
    expect(screen.getByText('home.recent.call')).toBeInTheDocument();
  });

  it('labels adopted pets as Adopted and hides Call', () => {
    setup({ is_adopted: true });
    expect(screen.getByText('browse.adopted')).toBeInTheDocument();
    expect(screen.queryByText('home.recent.available')).not.toBeInTheDocument();
    expect(screen.queryByText('home.recent.call')).not.toBeInTheDocument();
  });

  it('labels found lost pets as Reunited', () => {
    setup({ post_type: 'lost', is_adopted: true });
    expect(screen.getByText('browse.reunited')).toBeInTheDocument();
  });

  it('shows the post date next to the status badge', () => {
    setup({ created_at: '2026-12-14T10:00:00Z' });
    const date = screen.getByText('Dec 14');
    expect(date.tagName).toBe('TIME');
    expect(date.parentElement).toContainElement(screen.getByText('home.recent.available'));
  });
});
