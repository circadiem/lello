import { ADAPTATIONS_SEED_CATALOG, type SeedCatalogEntry } from '@/lib/adaptations-seed';

// First run is for an account that has no family yet. A profile with readers
// already belongs to a household (migration 06 creates one on insert), so
// those accounts never see this flow.

export const DEFAULT_PARENT_NAME = 'Grown-ups';

const SAMPLE_IDS = ['the-gruffalo', 'winnie-the-pooh', 'charlottes-web'] as const;

export interface HouseholdProfile {
  readers?: unknown;
}

export interface FirstBookPick {
  title: string;
  author: string;
  coverUrl: string | null;
  sample: boolean;
}

export interface FirstRunHousehold {
  readers: [string, string];
  goals: Record<string, never>;
  avatars: Record<string, string>;
}

export function needsFirstRun(profile: HouseholdProfile | null | undefined): boolean {
  if (!profile) return true;
  if (!Array.isArray(profile.readers)) return true;
  return profile.readers.filter((name) => typeof name === 'string' && name.trim().length > 0).length === 0;
}

/** Child first, parent last, so the existing parent slot stays at the end. Goals stay empty. */
export function householdFromFirstRun(childName: string, parentName = DEFAULT_PARENT_NAME): FirstRunHousehold | null {
  const child = childName.trim();
  const parent = parentName.trim() || DEFAULT_PARENT_NAME;
  if (!child) return null;
  return { readers: [child, parent], goals: {}, avatars: {} };
}

export function sampleStarterBooks(catalog: SeedCatalogEntry[] = ADAPTATIONS_SEED_CATALOG): FirstBookPick[] {
  return SAMPLE_IDS.flatMap((id) => {
    const entry = catalog.find((item) => item.id === id);
    if (!entry) return [];
    return [{
      title: entry.book_title,
      author: entry.book_author,
      coverUrl: null,
      sample: true,
    }];
  });
}

export function firstReadLine(childName: string, title: string): string {
  return `${childName.trim()} read ${title.trim()}. That's one.`;
}

export function setupStorageKey(userId: string): string {
  return `lello:setup:${userId}`;
}

/** Only an explicit "open" flag shows the card. Missing means an existing household. */
export function shouldOfferSetup(stored: string | null): boolean {
  return stored === 'open';
}
