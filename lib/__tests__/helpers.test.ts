import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  daysBetween,
  dueInDays,
  getAvatarUrl,
  getLastName,
  isToday,
} from '@/lib/helpers';

describe('lib/helpers', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, 15, 12, 0, 0)); // Local noon, July 15, 2026
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('isToday', () => {
    it('returns true for timestamps on the current calendar day', () => {
      expect(isToday(new Date(2026, 6, 15, 0, 5, 0).toISOString())).toBe(true);
      expect(isToday(new Date(2026, 6, 15, 23, 55, 0).toISOString())).toBe(true);
    });

    it('returns false for yesterday, tomorrow, or missing input', () => {
      expect(isToday(new Date(2026, 6, 14, 12, 0, 0).toISOString())).toBe(false);
      expect(isToday(new Date(2026, 6, 16, 12, 0, 0).toISOString())).toBe(false);
      expect(isToday(undefined)).toBe(false);
      expect(isToday('')).toBe(false);
    });
  });

  describe('dueInDays', () => {
    it('returns 0 when due today', () => {
      expect(dueInDays('2026-07-15')).toBe(0);
      expect(dueInDays('2026-07-15T18:30:00.000Z')).toBe(0);
    });

    it('returns positive days for future due dates and negative for overdue', () => {
      expect(dueInDays('2026-07-18')).toBe(3);
      expect(dueInDays('2026-07-12')).toBe(-3);
    });

    it('returns null for empty or invalid input', () => {
      expect(dueInDays(null)).toBeNull();
      expect(dueInDays(undefined)).toBeNull();
      expect(dueInDays('not-a-date')).toBeNull();
    });
  });

  describe('daysBetween', () => {
    it('counts inclusively so the same calendar day is day 1', () => {
      const morning = new Date(2026, 6, 10, 8, 0, 0).toISOString();
      const night = new Date(2026, 6, 10, 21, 0, 0).toISOString();
      expect(daysBetween(morning, night)).toBe(1);
    });

    it('counts multi-day spans inclusively', () => {
      const start = new Date(2026, 6, 10, 12, 0, 0).toISOString();
      const end = new Date(2026, 6, 15, 12, 0, 0).toISOString();
      expect(daysBetween(start, end)).toBe(6);
    });

    it('returns 0 when either timestamp is missing', () => {
      expect(daysBetween(null, new Date().toISOString())).toBe(0);
      expect(daysBetween(new Date().toISOString(), null)).toBe(0);
    });
  });

  describe('getLastName', () => {
    it('extracts the last token of an author name', () => {
      expect(getLastName('Roald Dahl')).toBe('Dahl');
      expect(getLastName('E. B. White')).toBe('White');
      expect(getLastName('  Madonna  ')).toBe('Madonna');
    });
  });

  describe('getAvatarUrl', () => {
    it('uses local avatar path when mapped and falls back to dicebear', () => {
      expect(getAvatarUrl('Leo', { Leo: '1.png' })).toBe('/avatars/1.png');
      expect(getAvatarUrl('Maya', {})).toContain('seed=Maya');
      expect(getAvatarUrl('', {})).toContain('seed=fallback');
    });
  });
});
