import { describe, expect, it } from 'vitest';
import { BIOME_PALETTES, getBiomeForScore, lerpBiomePalette } from './biomes';

describe('biomes system', () => {
  it('cycles biomes smoothly every 50 points', () => {
    expect(getBiomeForScore(0)).toBe('forest');
    expect(getBiomeForScore(49)).toBe('forest');
    expect(getBiomeForScore(50)).toBe('ice');
    expect(getBiomeForScore(99)).toBe('ice');
    expect(getBiomeForScore(100)).toBe('autumn');
    expect(getBiomeForScore(150)).toBe('aurora');
    expect(getBiomeForScore(200)).toBe('forest');
  });

  it('interpolates biome palettes smoothly between endpoints', () => {
    const start = lerpBiomePalette('forest', 'ice', 0);
    expect(start.skyTop).toBe(BIOME_PALETTES.forest.skyTop);
    expect(start.snowAlpha).toBe(0);

    const mid = lerpBiomePalette('forest', 'ice', 0.5);
    expect(mid.snowAlpha).toBeCloseTo(0.5);
    expect(mid.skyTop.startsWith('rgb(')).toBe(true);

    const end = lerpBiomePalette('forest', 'ice', 1);
    expect(end.skyTop).toBe(BIOME_PALETTES.ice.skyTop);
    expect(end.snowAlpha).toBe(1);
  });
});
