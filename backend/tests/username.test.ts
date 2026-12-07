import { describe, expect, it } from 'vitest';
import { buildUsernameBase, pickNextUsername, slugifyNamePart } from '../src/utils/username';

describe('username generation', () => {
  it('normalizes accents, spaces, hyphens, and apostrophes', () => {
    expect(slugifyNamePart('Élodie-Anne')).toBe('elodieanne');
    expect(slugifyNamePart("O'Connor")).toBe('oconnor');
    expect(buildUsernameBase('Mohammed Amine', 'El-Allaki')).toBe('mohammedamine.elallaki');
  });

  it('returns base username when no collision exists', () => {
    expect(pickNextUsername('mohammed.allaki', [])).toBe('mohammed.allaki');
    expect(pickNextUsername('mohammed.allaki', ['mohammed.allaki_other', 'ahmed.allaki'])).toBe(
      'mohammed.allaki'
    );
  });

  it('appends suffix starting at 2 on collision and increments from max', () => {
    expect(pickNextUsername('mohammed.allaki', ['mohammed.allaki'])).toBe('mohammed.allaki2');
    expect(
      pickNextUsername('mohammed.allaki', [
        'mohammed.allaki',
        'mohammed.allaki2',
        'mohammed.allaki3',
      ])
    ).toBe('mohammed.allaki4');
  });
});
