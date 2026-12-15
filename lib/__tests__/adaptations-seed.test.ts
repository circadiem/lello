import { describe, expect, it } from 'vitest';
import {
  ADAPTATIONS_SEED_CATALOG,
  findSeedAdaptations,
  isSameBookTitle,
  normalizeBookTitle,
  searchSeedCatalog,
} from '@/lib/adaptations-seed';

describe('lib/adaptations-seed', () => {
  it('contains all 43 curated starter catalog entries with unique ids', () => {
    expect(ADAPTATIONS_SEED_CATALOG).toHaveLength(43);

    const ids = new Set(ADAPTATIONS_SEED_CATALOG.map((entry) => entry.id));
    expect(ids.size).toBe(43);

    const filmEntries = ADAPTATIONS_SEED_CATALOG.filter((e) => e.category === 'film');
    const shortEntries = ADAPTATIONS_SEED_CATALOG.filter((e) => e.category === 'short');
    const tvEntries = ADAPTATIONS_SEED_CATALOG.filter((e) => e.category === 'tv');
    expect(filmEntries).toHaveLength(29);
    expect(shortEntries).toHaveLength(6);
    expect(tvEntries).toHaveLength(8);
  });

  it('normalizes titles consistently across case, punctuation, apostrophes, and ampersands', () => {
    expect(normalizeBookTitle("  Charlotte’s Web  ")).toBe('charlottes web');
    expect(normalizeBookTitle("Charlotte's Web")).toBe('charlottes web');
    expect(normalizeBookTitle('Chitty-Chitty-Bang-Bang')).toBe('chitty chitty bang bang');
    expect(normalizeBookTitle('Duck & Goose')).toBe('duck and goose');
    expect(isSameBookTitle('Duck & Goose', 'duck and goose')).toBe(true);
    expect(isSameBookTitle("My Father's Dragon", 'my fathers dragon')).toBe(true);
    expect(isSameBookTitle('', '')).toBe(false);
  });

  it('matches book titles and aliases including multiple adaptations per book', () => {
    const pooh = findSeedAdaptations('The House at Pooh Corner');
    expect(pooh).toHaveLength(2);
    expect(pooh.map((a) => a.release_year)).toEqual([1977, 2011]);

    const hp = findSeedAdaptations("Harry Potter and the Sorcerer's Stone");
    expect(hp).toHaveLength(1);
    expect(hp[0].title).toBe("Harry Potter and the Philosopher's Stone");
    expect(hp[0].release_year).toBe(2001);

    const dragon = findSeedAdaptations('The Dragons of Blueland');
    expect(dragon).toHaveLength(1);
    expect(dragon[0].note).toBe('Cartoon Saloon');

    const paddington = findSeedAdaptations('Paddington');
    expect(paddington).toHaveLength(2);
    expect(paddington.map((a) => a.title)).toEqual(['Paddington', 'Paddington 2']);

    const borrowers = findSeedAdaptations('The Borrowers');
    expect(borrowers).toHaveLength(2);
    expect(borrowers[0].title).toBe('The Secret World of Arrietty');
    expect(borrowers[0].note).toBe('Studio Ghibli');

    const babar = findSeedAdaptations('Babar');
    expect(babar).toHaveLength(1);
    expect(babar[0].media_type).toBe('tv');

    expect(findSeedAdaptations('Nonexistent Book Title')).toEqual([]);
  });

  it('searches the starter catalog by book title, author, adaptation title, and notes', () => {
    expect(searchSeedCatalog('')).toHaveLength(43);

    const ghibli = searchSeedCatalog('Studio Ghibli');
    expect(ghibli.map((e) => e.id)).toEqual([
      'the-borrowers',
      'kikis-delivery-service',
      'howls-moving-castle',
    ]);

    const dahl = searchSeedCatalog('Roald Dahl');
    expect(dahl.length).toBeGreaterThanOrEqual(6);

    const wonka = searchSeedCatalog('Willy Wonka');
    expect(wonka).toHaveLength(1);
    expect(wonka[0].id).toBe('charlie-and-the-chocolate-factory');
  });
});
