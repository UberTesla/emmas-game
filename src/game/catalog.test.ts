import { describe, expect, it } from 'vitest';
import {
  ACCESSORY_LIST,
  FOOD_DEFS,
  buyOrEquipAccessory,
  buyOrEquipSkin,
  buyPowerUp,
  buyUpgrade,
  consumeQueuedPowerUps,
  createDefaultProfile,
  getUpgradeCost,
  sanitizeProfile,
  unlockAllInProfile,
} from './catalog';

describe('economy and cosmetics catalog', () => {
  it('ranks Golden Fish Food highest among all food tiers', () => {
    expect(FOOD_DEFS.golden.value).toBeGreaterThan(FOOD_DEFS.kelp.value);
    expect(FOOD_DEFS.kelp.value).toBeGreaterThan(FOOD_DEFS.pellet.value);
    expect(FOOD_DEFS.pellet.value).toBeGreaterThan(FOOD_DEFS.flake.value);
  });

  it('lists Dapper Top Hat first among unlockable accessories', () => {
    expect(ACCESSORY_LIST[0].id).toBe('top_hat');
    expect(ACCESSORY_LIST[0].name).toBe('Dapper Top Hat');
  });

  it('buys and equips Top Hat and rejects purchases with insufficient funds', () => {
    const profile = createDefaultProfile(5);
    profile.food = 10;
    expect(buyOrEquipAccessory(profile, 'top_hat')).toBe('insufficient');
    expect(profile.equippedAccessory).toBe('none');

    profile.food = 50;
    expect(buyOrEquipAccessory(profile, 'top_hat')).toBe('bought');
    expect(profile.food).toBe(15);
    expect(profile.equippedAccessory).toBe('top_hat');
    expect(profile.unlockedAccessories).toContain('top_hat');

    expect(buyOrEquipAccessory(profile, 'none')).toBe('equipped');
    expect(buyOrEquipAccessory(profile, 'top_hat')).toBe('equipped');
    expect(profile.food).toBe(15);
  });

  it('buys and equips fish skins cleanly', () => {
    const profile = createDefaultProfile();
    profile.food = 40;
    expect(buyOrEquipSkin(profile, 'mint')).toBe('bought');
    expect(profile.food).toBe(10);
    expect(profile.equippedSkin).toBe('mint');
    expect(buyOrEquipSkin(profile, 'golden')).toBe('insufficient');
  });

  it('enforces upgrade levels and max cap of 3', () => {
    const profile = createDefaultProfile();
    profile.food = 500;
    expect(buyUpgrade(profile, 'magnet')).toBe(true);
    expect(buyUpgrade(profile, 'magnet')).toBe(true);
    expect(buyUpgrade(profile, 'magnet')).toBe(true);
    expect(profile.upgrades.magnet).toBe(3);
    expect(getUpgradeCost('magnet', 3)).toBeNull();
    expect(buyUpgrade(profile, 'magnet')).toBe(false);
  });

  it('stocks and consumes queued next-run power-ups', () => {
    const profile = createDefaultProfile();
    profile.food = 100;
    expect(buyPowerUp(profile, 'shield')).toBe(true);
    expect(buyPowerUp(profile, 'golden_frenzy')).toBe(true);
    expect(profile.powerUps.shield).toBe(1);
    expect(profile.powerUps.golden_frenzy).toBe(1);

    const used = consumeQueuedPowerUps(profile);
    expect(used).toEqual({ shield: true, magnet_boost: false, golden_frenzy: true });
    expect(profile.powerUps.shield).toBe(0);
    expect(profile.powerUps.golden_frenzy).toBe(0);
  });

  it('sanitizes malformed stored profiles and preserves legacy best score', () => {
    const sanitized = sanitizeProfile(
      {
        bestScore: 3,
        food: -5,
        upgrades: { magnet: 99, goldenLuck: 'bad' },
        equippedAccessory: 'nonexistent',
        unlockedSkins: ['mint', 123],
      },
      12,
    );
    expect(sanitized.bestScore).toBe(12);
    expect(sanitized.food).toBe(0);
    expect(sanitized.upgrades.magnet).toBe(3);
    expect(sanitized.upgrades.goldenLuck).toBe(0);
    expect(sanitized.equippedAccessory).toBe('none');
    expect(sanitized.unlockedSkins).toEqual(['sunburst', 'mint']);
  });

  it('unlocks all accessories, skins, max upgrades, and power-up stock for debug sandbox', () => {
    const profile = createDefaultProfile();
    profile.powerUps.shield = 5;
    unlockAllInProfile(profile);

    expect(profile.unlockedAccessories).toContain('top_hat');
    expect(profile.unlockedAccessories.length).toBe(ACCESSORY_LIST.length);
    expect(profile.unlockedSkins).toContain('golden');
    expect(profile.upgrades).toEqual({
      magnet: 3,
      goldenLuck: 3,
      shieldStart: 3,
      finPower: 3,
    });
    expect(profile.powerUps.shield).toBe(5);
    expect(profile.powerUps.magnet_boost).toBe(3);
    expect(profile.powerUps.golden_frenzy).toBe(3);
  });
});
