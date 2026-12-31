import { expect, it } from 'vitest';
import { bars, SONGS } from '../src/client/songs';
import { GAME_IDS } from '../src/shared/types';

it('toda música é bem escrita e combina com seus acordes', () => {
  for (const id of GAME_IDS) expect(SONGS).toHaveProperty(id);
  for (const [id, song] of Object.entries(SONGS)) {
    expect(song.drums.every((d) => /^[kshwW.]{8}$/.test(d)), id).toBe(true);
    for (const [i, b] of bars(song).entries()) {
      const inChord = (n: number) => b.chord.some((c) => (n - c) % 12 === 0);
      // Notas de passagem são bem-vindas, mas a maioria tem de pertencer ao acorde.
      const all = b.tune.filter((n) => n);
      expect(all.filter(inChord).length / all.length, `${id}, compasso ${i + 1}`).toBeGreaterThanOrEqual(0.5);
    }
  }
});
