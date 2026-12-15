import type { AdaptationMediaType } from '@/lib/types';

export interface SeedAdaptationItem {
  title: string;
  media_type: Extract<AdaptationMediaType, 'film' | 'tv' | 'short'>;
  release_year: number;
  note?: string;
}

export interface SeedCatalogEntry {
  id: string;
  book_title: string;
  aliases?: string[];
  book_author: string;
  category: 'film' | 'short' | 'tv';
  adaptations: SeedAdaptationItem[];
}

export interface SeedSuggestion extends SeedAdaptationItem {
  catalog_id: string;
  book_title: string;
  book_author: string;
}

/**
 * Normalize a book title for matching across library rows, reading logs,
 * adaptations, and the bundled starter catalog (trim, case-insensitive,
 * punctuation/apostrophe/ampersand tolerant).
 */
export function normalizeBookTitle(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\u2018\u2019\u201B\u2032']/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isSameBookTitle(a?: string | null, b?: string | null): boolean {
  if (!a || !b) return false;
  const na = normalizeBookTitle(a);
  const nb = normalizeBookTitle(b);
  return na.length > 0 && na === nb;
}

/**
 * Bundled 43-title curated Read Then Watch starter catalog.
 * Metadata only (book title + aliases, author, adaptation title, media type,
 * release year, optional studio/format note). No external API key required.
 */
export const ADAPTATIONS_SEED_CATALOG: SeedCatalogEntry[] = [
  // --- Books to Feature Films (1–29) ---
  {
    id: 'winnie-the-pooh',
    book_title: 'Winnie-the-Pooh',
    aliases: ['The House at Pooh Corner', 'Winnie the Pooh'],
    book_author: 'A. A. Milne',
    category: 'film',
    adaptations: [
      {
        title: 'The Many Adventures of Winnie the Pooh',
        media_type: 'film',
        release_year: 1977,
      },
      {
        title: 'Winnie the Pooh',
        media_type: 'film',
        release_year: 2011,
      },
    ],
  },
  {
    id: 'james-and-the-giant-peach',
    book_title: 'James and the Giant Peach',
    book_author: 'Roald Dahl',
    category: 'film',
    adaptations: [
      {
        title: 'James and the Giant Peach',
        media_type: 'film',
        release_year: 1996,
      },
    ],
  },
  {
    id: 'my-fathers-dragon',
    book_title: "My Father's Dragon",
    aliases: ['Elmer and the Dragon', 'The Dragons of Blueland'],
    book_author: 'Ruth Stiles Gannett',
    category: 'film',
    adaptations: [
      {
        title: "My Father's Dragon",
        media_type: 'film',
        release_year: 2022,
        note: 'Cartoon Saloon',
      },
    ],
  },
  {
    id: 'the-wind-in-the-willows',
    book_title: 'The Wind in the Willows',
    book_author: 'Kenneth Grahame',
    category: 'film',
    adaptations: [
      {
        title: 'The Adventures of Ichabod and Mr. Toad',
        media_type: 'film',
        release_year: 1949,
      },
      {
        title: 'The Wind in the Willows',
        media_type: 'film',
        release_year: 1983,
        note: 'stop-motion',
      },
    ],
  },
  {
    id: 'the-indian-in-the-cupboard',
    book_title: 'The Indian in the Cupboard',
    book_author: 'Lynne Reid Banks',
    category: 'film',
    adaptations: [
      {
        title: 'The Indian in the Cupboard',
        media_type: 'film',
        release_year: 1995,
      },
    ],
  },
  {
    id: 'stuart-little',
    book_title: 'Stuart Little',
    book_author: 'E. B. White',
    category: 'film',
    adaptations: [
      {
        title: 'Stuart Little',
        media_type: 'film',
        release_year: 1999,
      },
    ],
  },
  {
    id: 'fantastic-mr-fox',
    book_title: 'Fantastic Mr. Fox',
    book_author: 'Roald Dahl',
    category: 'film',
    adaptations: [
      {
        title: 'Fantastic Mr. Fox',
        media_type: 'film',
        release_year: 2009,
      },
    ],
  },
  {
    id: 'the-borrowers',
    book_title: 'The Borrowers',
    book_author: 'Mary Norton',
    category: 'film',
    adaptations: [
      {
        title: 'The Secret World of Arrietty',
        media_type: 'film',
        release_year: 2010,
        note: 'Studio Ghibli',
      },
      {
        title: 'The Borrowers',
        media_type: 'film',
        release_year: 1997,
      },
    ],
  },
  {
    id: 'chitty-chitty-bang-bang',
    book_title: 'Chitty-Chitty-Bang-Bang',
    aliases: ['Chitty Chitty Bang Bang'],
    book_author: 'Ian Fleming',
    category: 'film',
    adaptations: [
      {
        title: 'Chitty Chitty Bang Bang',
        media_type: 'film',
        release_year: 1968,
      },
    ],
  },
  {
    id: 'charlottes-web',
    book_title: "Charlotte's Web",
    book_author: 'E. B. White',
    category: 'film',
    adaptations: [
      {
        title: "Charlotte's Web",
        media_type: 'film',
        release_year: 1973,
        note: 'animated',
      },
      {
        title: "Charlotte's Web",
        media_type: 'film',
        release_year: 2006,
      },
    ],
  },
  {
    id: 'the-mouse-and-the-motorcycle',
    book_title: 'The Mouse and the Motorcycle',
    book_author: 'Beverly Cleary',
    category: 'film',
    adaptations: [
      {
        title: 'The Mouse and the Motorcycle',
        media_type: 'film',
        release_year: 1986,
      },
    ],
  },
  {
    id: 'charlie-and-the-chocolate-factory',
    book_title: 'Charlie and the Chocolate Factory',
    book_author: 'Roald Dahl',
    category: 'film',
    adaptations: [
      {
        title: 'Willy Wonka & the Chocolate Factory',
        media_type: 'film',
        release_year: 1971,
      },
      {
        title: 'Charlie and the Chocolate Factory',
        media_type: 'film',
        release_year: 2005,
      },
    ],
  },
  {
    id: 'the-twits',
    book_title: 'The Twits',
    book_author: 'Roald Dahl',
    category: 'film',
    adaptations: [
      {
        title: 'The Twits',
        media_type: 'film',
        release_year: 2025,
      },
    ],
  },
  {
    id: 'alices-adventures-in-wonderland',
    book_title: "Alice's Adventures in Wonderland",
    aliases: ['Alice in Wonderland'],
    book_author: 'Lewis Carroll',
    category: 'film',
    adaptations: [
      {
        title: 'Alice in Wonderland',
        media_type: 'film',
        release_year: 1951,
      },
    ],
  },
  {
    id: 'the-wonderful-wizard-of-oz',
    book_title: 'The Wonderful Wizard of Oz',
    aliases: ['The Wizard of Oz'],
    book_author: 'L. Frank Baum',
    category: 'film',
    adaptations: [
      {
        title: 'The Wizard of Oz',
        media_type: 'film',
        release_year: 1939,
      },
    ],
  },
  {
    id: 'harry-potter-philosophers-stone',
    book_title: "Harry Potter and the Philosopher's Stone",
    aliases: [
      "Harry Potter and the Sorcerer's Stone",
      "Philosopher's Stone",
      "Sorcerer's Stone",
    ],
    book_author: 'J. K. Rowling',
    category: 'film',
    adaptations: [
      {
        title: "Harry Potter and the Philosopher's Stone",
        media_type: 'film',
        release_year: 2001,
      },
    ],
  },
  {
    id: 'harry-potter-chamber-of-secrets',
    book_title: 'Harry Potter and the Chamber of Secrets',
    aliases: ['Chamber of Secrets'],
    book_author: 'J. K. Rowling',
    category: 'film',
    adaptations: [
      {
        title: 'Harry Potter and the Chamber of Secrets',
        media_type: 'film',
        release_year: 2002,
      },
    ],
  },
  {
    id: 'the-wild-robot',
    book_title: 'The Wild Robot',
    book_author: 'Peter Brown',
    category: 'film',
    adaptations: [
      {
        title: 'The Wild Robot',
        media_type: 'film',
        release_year: 2024,
      },
    ],
  },
  {
    id: 'a-bear-called-paddington',
    book_title: 'A Bear Called Paddington',
    aliases: ['Paddington', 'Paddington Bear'],
    book_author: 'Michael Bond',
    category: 'film',
    adaptations: [
      {
        title: 'Paddington',
        media_type: 'film',
        release_year: 2014,
      },
      {
        title: 'Paddington 2',
        media_type: 'film',
        release_year: 2017,
      },
    ],
  },
  {
    id: 'matilda',
    book_title: 'Matilda',
    book_author: 'Roald Dahl',
    category: 'film',
    adaptations: [
      {
        title: 'Matilda',
        media_type: 'film',
        release_year: 1996,
      },
      {
        title: "Roald Dahl's Matilda the Musical",
        media_type: 'film',
        release_year: 2022,
      },
    ],
  },
  {
    id: 'the-bfg',
    book_title: 'The BFG',
    aliases: ['BFG'],
    book_author: 'Roald Dahl',
    category: 'film',
    adaptations: [
      {
        title: 'The BFG',
        media_type: 'film',
        release_year: 1989,
        note: 'animated',
      },
      {
        title: 'The BFG',
        media_type: 'film',
        release_year: 2016,
      },
    ],
  },
  {
    id: 'kikis-delivery-service',
    book_title: "Kiki's Delivery Service",
    book_author: 'Eiko Kadono',
    category: 'film',
    adaptations: [
      {
        title: "Kiki's Delivery Service",
        media_type: 'film',
        release_year: 1989,
        note: 'Studio Ghibli',
      },
    ],
  },
  {
    id: 'howls-moving-castle',
    book_title: "Howl's Moving Castle",
    book_author: 'Diana Wynne Jones',
    category: 'film',
    adaptations: [
      {
        title: "Howl's Moving Castle",
        media_type: 'film',
        release_year: 2004,
        note: 'Studio Ghibli',
      },
    ],
  },
  {
    id: 'the-iron-man',
    book_title: 'The Iron Man',
    aliases: ['The Iron Giant'],
    book_author: 'Ted Hughes',
    category: 'film',
    adaptations: [
      {
        title: 'The Iron Giant',
        media_type: 'film',
        release_year: 1999,
      },
    ],
  },
  {
    id: 'the-lion-the-witch-and-the-wardrobe',
    book_title: 'The Lion, the Witch and the Wardrobe',
    aliases: [
      'The Chronicles of Narnia: The Lion, the Witch and the Wardrobe',
      'Narnia: The Lion, the Witch and the Wardrobe',
    ],
    book_author: 'C. S. Lewis',
    category: 'film',
    adaptations: [
      {
        title: 'The Chronicles of Narnia: The Lion, the Witch and the Wardrobe',
        media_type: 'film',
        release_year: 2005,
      },
    ],
  },
  {
    id: 'the-secret-garden',
    book_title: 'The Secret Garden',
    book_author: 'Frances Hodgson Burnett',
    category: 'film',
    adaptations: [
      {
        title: 'The Secret Garden',
        media_type: 'film',
        release_year: 1993,
      },
    ],
  },
  {
    id: 'the-hobbit',
    book_title: 'The Hobbit',
    aliases: ['The Hobbit, or There and Back Again'],
    book_author: 'J. R. R. Tolkien',
    category: 'film',
    adaptations: [
      {
        title: 'The Hobbit',
        media_type: 'film',
        release_year: 1977,
        note: 'animated',
      },
    ],
  },
  {
    id: 'peter-pan',
    book_title: 'Peter Pan',
    aliases: ['Peter and Wendy'],
    book_author: 'J. M. Barrie',
    category: 'film',
    adaptations: [
      {
        title: 'Peter Pan',
        media_type: 'film',
        release_year: 1953,
      },
    ],
  },
  {
    id: 'the-trumpet-of-the-swan',
    book_title: 'The Trumpet of the Swan',
    book_author: 'E. B. White',
    category: 'film',
    adaptations: [
      {
        title: 'The Trumpet of the Swan',
        media_type: 'film',
        release_year: 2001,
      },
    ],
  },

  // --- Picture Books to Short Films (30–35) ---
  {
    id: 'here-we-are',
    book_title: 'Here We Are: Notes for Living on Planet Earth',
    aliases: ['Here We Are'],
    book_author: 'Oliver Jeffers',
    category: 'short',
    adaptations: [
      {
        title: 'Here We Are: Notes for Living on Planet Earth',
        media_type: 'short',
        release_year: 2020,
      },
    ],
  },
  {
    id: 'the-fantastic-flying-books-of-mr-morris-lessmore',
    book_title: 'The Fantastic Flying Books of Mr. Morris Lessmore',
    aliases: ['Mr. Morris Lessmore'],
    book_author: 'William Joyce',
    category: 'short',
    adaptations: [
      {
        title: 'The Fantastic Flying Books of Mr. Morris Lessmore',
        media_type: 'short',
        release_year: 2011,
      },
    ],
  },
  {
    id: 'the-gruffalo',
    book_title: 'The Gruffalo',
    book_author: 'Julia Donaldson',
    category: 'short',
    adaptations: [
      {
        title: 'The Gruffalo',
        media_type: 'short',
        release_year: 2009,
      },
    ],
  },
  {
    id: 'room-on-the-broom',
    book_title: 'Room on the Broom',
    book_author: 'Julia Donaldson',
    category: 'short',
    adaptations: [
      {
        title: 'Room on the Broom',
        media_type: 'short',
        release_year: 2012,
      },
    ],
  },
  {
    id: 'the-snowman',
    book_title: 'The Snowman',
    book_author: 'Raymond Briggs',
    category: 'short',
    adaptations: [
      {
        title: 'The Snowman',
        media_type: 'short',
        release_year: 1982,
      },
    ],
  },
  {
    id: 'the-velveteen-rabbit',
    book_title: 'The Velveteen Rabbit',
    book_author: 'Margery Williams',
    category: 'short',
    adaptations: [
      {
        title: 'The Velveteen Rabbit',
        media_type: 'short',
        release_year: 2023,
      },
    ],
  },

  // --- Books to TV Series (36–43) ---
  {
    id: 'little-bear',
    book_title: 'Little Bear',
    book_author: 'Else Holmelund Minarik',
    category: 'tv',
    adaptations: [
      {
        title: 'Little Bear',
        media_type: 'tv',
        release_year: 1995,
      },
    ],
  },
  {
    id: 'frog-and-toad',
    book_title: 'Frog and Toad',
    aliases: [
      'Frog and Toad Are Friends',
      'Frog and Toad Together',
      'Frog and Toad All Year',
      'Days with Frog and Toad',
    ],
    book_author: 'Arnold Lobel',
    category: 'tv',
    adaptations: [
      {
        title: 'Frog and Toad',
        media_type: 'tv',
        release_year: 2023,
      },
    ],
  },
  {
    id: 'duck-and-goose',
    book_title: 'Duck & Goose',
    aliases: ['Duck and Goose'],
    book_author: 'Tad Hills',
    category: 'tv',
    adaptations: [
      {
        title: 'Duck & Goose',
        media_type: 'tv',
        release_year: 2022,
      },
    ],
  },
  {
    id: 'the-story-of-babar',
    book_title: 'The Story of Babar',
    aliases: ['Babar', 'The Story of Babar, the Little Elephant'],
    book_author: 'Jean de Brunhoff',
    category: 'tv',
    adaptations: [
      {
        title: 'Babar',
        media_type: 'tv',
        release_year: 1989,
      },
    ],
  },
  {
    id: 'toot-and-puddle',
    book_title: 'Toot & Puddle',
    aliases: ['Toot and Puddle'],
    book_author: 'Holly Hobbie',
    category: 'tv',
    adaptations: [
      {
        title: 'Toot & Puddle',
        media_type: 'tv',
        release_year: 2008,
      },
    ],
  },
  {
    id: 'the-tale-of-peter-rabbit',
    book_title: 'The Tale of Peter Rabbit',
    aliases: ['Peter Rabbit'],
    book_author: 'Beatrix Potter',
    category: 'tv',
    adaptations: [
      {
        title: 'The World of Peter Rabbit and Friends',
        media_type: 'tv',
        release_year: 1992,
      },
    ],
  },
  {
    id: 'hilda',
    book_title: 'Hilda',
    aliases: ['Hildafolk', 'Hilda and the Troll'],
    book_author: 'Luke Pearson',
    category: 'tv',
    adaptations: [
      {
        title: 'Hilda',
        media_type: 'tv',
        release_year: 2018,
      },
    ],
  },
  {
    id: 'pippi-longstocking',
    book_title: 'Pippi Longstocking',
    book_author: 'Astrid Lindgren',
    category: 'tv',
    adaptations: [
      {
        title: 'Pippi Longstocking',
        media_type: 'tv',
        release_year: 1969,
      },
    ],
  },
];

/**
 * Find bundled adaptation suggestions matching a book title (or any of its aliases).
 */
export function findSeedAdaptations(bookTitle: string): SeedSuggestion[] {
  const target = normalizeBookTitle(bookTitle);
  if (!target) return [];

  const matches: SeedSuggestion[] = [];
  for (const entry of ADAPTATIONS_SEED_CATALOG) {
    const candidates = [entry.book_title, ...(entry.aliases || [])];
    const isMatch = candidates.some((c) => normalizeBookTitle(c) === target);
    if (isMatch) {
      for (const item of entry.adaptations) {
        matches.push({
          ...item,
          catalog_id: entry.id,
          book_title: entry.book_title,
          book_author: entry.book_author,
        });
      }
    }
  }
  return matches;
}

/**
 * Filter the bundled starter catalog by book title, alias, author, or adaptation title.
 */
export function searchSeedCatalog(query: string): SeedCatalogEntry[] {
  const q = normalizeBookTitle(query);
  if (!q) return ADAPTATIONS_SEED_CATALOG;

  return ADAPTATIONS_SEED_CATALOG.filter((entry) => {
    const fields = [
      entry.book_title,
      entry.book_author,
      ...(entry.aliases || []),
      ...entry.adaptations.map((a) => a.title),
      ...entry.adaptations.map((a) => a.note || ''),
    ];
    return fields.some((f) => normalizeBookTitle(f).includes(q));
  });
}
