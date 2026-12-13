import { describe, expect, it } from 'vitest';
import { generateSalt, hashPin } from '@/lib/pin';

describe('lib/pin', () => {
  it('hashes deterministically for a given PIN and salt', async () => {
    const first = await hashPin('1234', 'fixed-salt');
    const second = await hashPin('1234', 'fixed-salt');
    expect(first).toBe(second);
    expect(first).toMatch(/^[0-9a-f]{64}$/);
  });

  it('produces different hashes for different PINs or salts', async () => {
    const base = await hashPin('1234', 'salt-a');
    const diffPin = await hashPin('4321', 'salt-a');
    const diffSalt = await hashPin('1234', 'salt-b');
    expect(base).not.toBe(diffPin);
    expect(base).not.toBe(diffSalt);
  });

  it('generates 32-char hex random salts', () => {
    const a = generateSalt();
    const b = generateSalt();
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(b).toMatch(/^[0-9a-f]{32}$/);
    expect(a).not.toBe(b);
  });
});
