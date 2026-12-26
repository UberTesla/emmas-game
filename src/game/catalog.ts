export type FoodKind = 'flake' | 'pellet' | 'kelp' | 'golden';

export interface FoodDefinition {
  id: FoodKind;
  name: string;
  value: number;
  weight: number;
  radius: number;
}

export const FOOD_DEFS: Record<FoodKind, FoodDefinition> = {
  flake: { id: 'flake', name: 'Classic Flake', value: 1, weight: 0.55, radius: 9 },
  pellet: { id: 'pellet', name: 'Berry Pellet', value: 3, weight: 0.28, radius: 10 },
  kelp: { id: 'kelp', name: 'Kelp Treat', value: 5, weight: 0.12, radius: 11 },
  golden: { id: 'golden', name: 'Golden Fish Food', value: 15, weight: 0.05, radius: 13 },
};

export type PowerUpKind = 'shield' | 'magnet_boost' | 'golden_frenzy';

export interface PowerUpDefinition {
  id: PowerUpKind;
  name: string;
  description: string;
  cost: number;
}

export const POWER_UP_LIST: PowerUpDefinition[] = [
  {
    id: 'shield',
    name: 'Bubble Shield',
    description: 'Start your next run with a bubble that blocks 1 bonk.',
    cost: 15,
  },
  {
    id: 'magnet_boost',
    name: 'Magnet Rush',
    description: 'Start your next run with 10s of strong food pull.',
    cost: 12,
  },
  {
    id: 'golden_frenzy',
    name: 'Golden Frenzy',
    description: 'Start your next run with 8s of all Golden Fish Food (+15)!',
    cost: 25,
  },
];

export type UpgradeId = 'magnet' | 'goldenLuck' | 'shieldStart' | 'finPower';

export interface UpgradeDefinition {
  id: UpgradeId;
  name: string;
  description: string;
  costs: readonly [number, number, number];
  levelLabels: readonly [string, string, string];
}

export const UPGRADE_LIST: UpgradeDefinition[] = [
  {
    id: 'magnet',
    name: 'Bubble Magnet',
    description: 'Passively pulls nearby fish food right to your fish.',
    costs: [20, 45, 85],
    levelLabels: ['Small pull', 'Medium pull', 'Wide pull'],
  },
  {
    id: 'goldenLuck',
    name: 'Golden Luck',
    description: 'Raises the chance of Golden Fish Food appearing.',
    costs: [25, 55, 100],
    levelLabels: ['+4% Golden', '+8% Golden', '+12% Golden'],
  },
  {
    id: 'shieldStart',
    name: 'Bubble Armor',
    description: 'Start every run shielded; higher levels recharge it!',
    costs: [30, 65, 110],
    levelLabels: ['Start shield', 'Recharge / 18', 'Recharge / 12'],
  },
  {
    id: 'finPower',
    name: 'Agile Fins',
    description: 'Snappier fins plus bonus food every 5 obstacles.',
    costs: [20, 45, 85],
    levelLabels: ['+1 food / 5', '+2 food / 5', '+3 food / 5'],
  },
];

export const UPGRADE_MAP: Record<UpgradeId, UpgradeDefinition> = {
  magnet: UPGRADE_LIST[0],
  goldenLuck: UPGRADE_LIST[1],
  shieldStart: UPGRADE_LIST[2],
  finPower: UPGRADE_LIST[3],
};

export type AccessoryId = 'none' | 'top_hat' | 'bow' | 'shades' | 'captain' | 'crown';

export interface AccessoryDefinition {
  id: AccessoryId;
  name: string;
  description: string;
  cost: number;
}

// Dapper Top Hat is listed prominently first among unlockable hats per Emma!
export const ACCESSORY_LIST: AccessoryDefinition[] = [
  { id: 'top_hat', name: 'Dapper Top Hat', description: 'A tall silk hat with a bold band & gold buckle.', cost: 35 },
  { id: 'bow', name: 'Polka Bow', description: 'A cheerful coral ribbon bow with cream dots.', cost: 30 },
  { id: 'shades', name: 'River Shades', description: 'Cool sunglasses for sunny rapids.', cost: 40 },
  { id: 'captain', name: "Captain's Cap", description: 'White nautical cap with a gold emblem.', cost: 55 },
  { id: 'crown', name: 'Golden Crown', description: 'Royal crown dotted with river jewels.', cost: 75 },
  { id: 'none', name: 'No Hat', description: 'Classic streamlined river fish.', cost: 0 },
];

export type FishSkinId = 'sunburst' | 'mint' | 'berry' | 'midnight' | 'golden';

export interface FishSkinPalette {
  top: string;
  mid: string;
  bottom: string;
  belly: string;
  fin: string;
  tail: string;
  stroke: string;
  scale: string;
  gill: string;
  sparkle: boolean;
}

export interface FishSkinDefinition {
  id: FishSkinId;
  name: string;
  description: string;
  cost: number;
  palette: FishSkinPalette;
}

export const FISH_SKIN_LIST: FishSkinDefinition[] = [
  {
    id: 'sunburst',
    name: 'Sunburst Koi',
    description: 'Warm tangerine scales with cream belly.',
    cost: 0,
    palette: {
      top: '#f06932',
      mid: '#ff9c42',
      bottom: '#ffe5b0',
      belly: 'rgba(255, 244, 214, 0.72)',
      fin: '#f28b3b',
      tail: '#e86832',
      stroke: '#6d2610',
      scale: 'rgba(196, 78, 28, 0.34)',
      gill: 'rgba(130, 44, 18, 0.65)',
      sparkle: false,
    },
  },
  {
    id: 'mint',
    name: 'Mint Splash',
    description: 'Fresh glacier-mint and seafoam shimmer.',
    cost: 30,
    palette: {
      top: '#1e9d8e',
      mid: '#4cd3b8',
      bottom: '#d7fff4',
      belly: 'rgba(235, 255, 249, 0.76)',
      fin: '#38bfa7',
      tail: '#198d82',
      stroke: '#0d4743',
      scale: 'rgba(16, 112, 102, 0.32)',
      gill: 'rgba(13, 86, 79, 0.65)',
      sparkle: false,
    },
  },
  {
    id: 'berry',
    name: 'Berry Pop',
    description: 'Vibrant raspberry coral with blush belly.',
    cost: 45,
    palette: {
      top: '#c9406c',
      mid: '#f26f94',
      bottom: '#ffd8e4',
      belly: 'rgba(255, 238, 243, 0.76)',
      fin: '#e85d86',
      tail: '#bd3361',
      stroke: '#5e142f',
      scale: 'rgba(153, 32, 74, 0.3)',
      gill: 'rgba(116, 20, 54, 0.62)',
      sparkle: false,
    },
  },
  {
    id: 'midnight',
    name: 'Midnight Star',
    description: 'Deep river-indigo with silver-sky flecks.',
    cost: 60,
    palette: {
      top: '#1d3c68',
      mid: '#386ca6',
      bottom: '#bad8f5',
      belly: 'rgba(220, 238, 255, 0.72)',
      fin: '#2f5e94',
      tail: '#173156',
      stroke: '#0d1b33',
      scale: 'rgba(205, 232, 255, 0.36)',
      gill: 'rgba(15, 36, 68, 0.7)',
      sparkle: true,
    },
  },
  {
    id: 'golden',
    name: 'Golden Legend',
    description: 'Pure gleaming gold that sparkles in the sun.',
    cost: 120,
    palette: {
      top: '#d48d11',
      mid: '#ffd147',
      bottom: '#fff6c2',
      belly: 'rgba(255, 252, 224, 0.84)',
      fin: '#f7bc28',
      tail: '#cf820c',
      stroke: '#663c04',
      scale: 'rgba(176, 108, 12, 0.34)',
      gill: 'rgba(130, 78, 8, 0.62)',
      sparkle: true,
    },
  },
];

export const FISH_SKINS: Record<FishSkinId, FishSkinDefinition> = {
  sunburst: FISH_SKIN_LIST[0],
  mint: FISH_SKIN_LIST[1],
  berry: FISH_SKIN_LIST[2],
  midnight: FISH_SKIN_LIST[3],
  golden: FISH_SKIN_LIST[4],
};

export interface PlayerUpgrades {
  magnet: number;
  goldenLuck: number;
  shieldStart: number;
  finPower: number;
}

export interface PowerUpStock {
  shield: number;
  magnet_boost: number;
  golden_frenzy: number;
}

export interface PlayerProfile {
  bestScore: number;
  food: number;
  totalFoodEarned: number;
  upgrades: PlayerUpgrades;
  powerUps: PowerUpStock;
  unlockedAccessories: AccessoryId[];
  equippedAccessory: AccessoryId;
  unlockedSkins: FishSkinId[];
  equippedSkin: FishSkinId;
}

const VALID_ACCESSORIES = new Set<AccessoryId>(ACCESSORY_LIST.map((a) => a.id));
const VALID_SKINS = new Set<FishSkinId>(FISH_SKIN_LIST.map((s) => s.id));

export function createDefaultProfile(legacyBestScore = 0): PlayerProfile {
  return {
    bestScore: Math.max(0, Math.floor(legacyBestScore)),
    food: 0,
    totalFoodEarned: 0,
    upgrades: {
      magnet: 0,
      goldenLuck: 0,
      shieldStart: 0,
      finPower: 0,
    },
    powerUps: {
      shield: 0,
      magnet_boost: 0,
      golden_frenzy: 0,
    },
    unlockedAccessories: ['none'],
    equippedAccessory: 'none',
    unlockedSkins: ['sunburst'],
    equippedSkin: 'sunburst',
  };
}

function clampNonNegInt(value: unknown, max = 999999): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0;
  }
  return Math.min(max, Math.max(0, Math.floor(value)));
}

export function sanitizeProfile(raw: unknown, legacyBestScore = 0): PlayerProfile {
  const base = createDefaultProfile(legacyBestScore);
  if (!raw || typeof raw !== 'object') {
    return base;
  }
  const obj = raw as Record<string, unknown>;

  base.bestScore = Math.max(base.bestScore, clampNonNegInt(obj.bestScore));
  base.food = clampNonNegInt(obj.food);
  base.totalFoodEarned = Math.max(base.food, clampNonNegInt(obj.totalFoodEarned));

  if (obj.upgrades && typeof obj.upgrades === 'object') {
    const up = obj.upgrades as Record<string, unknown>;
    base.upgrades.magnet = clampNonNegInt(up.magnet, 3);
    base.upgrades.goldenLuck = clampNonNegInt(up.goldenLuck, 3);
    base.upgrades.shieldStart = clampNonNegInt(up.shieldStart, 3);
    base.upgrades.finPower = clampNonNegInt(up.finPower, 3);
  }

  if (obj.powerUps && typeof obj.powerUps === 'object') {
    const pu = obj.powerUps as Record<string, unknown>;
    base.powerUps.shield = clampNonNegInt(pu.shield, 99);
    base.powerUps.magnet_boost = clampNonNegInt(pu.magnet_boost, 99);
    base.powerUps.golden_frenzy = clampNonNegInt(pu.golden_frenzy, 99);
  }

  if (Array.isArray(obj.unlockedAccessories)) {
    const set = new Set<AccessoryId>(['none']);
    for (const item of obj.unlockedAccessories) {
      if (typeof item === 'string' && VALID_ACCESSORIES.has(item as AccessoryId)) {
        set.add(item as AccessoryId);
      }
    }
    base.unlockedAccessories = [...set];
  }

  if (
    typeof obj.equippedAccessory === 'string' &&
    base.unlockedAccessories.includes(obj.equippedAccessory as AccessoryId)
  ) {
    base.equippedAccessory = obj.equippedAccessory as AccessoryId;
  }

  if (Array.isArray(obj.unlockedSkins)) {
    const set = new Set<FishSkinId>(['sunburst']);
    for (const item of obj.unlockedSkins) {
      if (typeof item === 'string' && VALID_SKINS.has(item as FishSkinId)) {
        set.add(item as FishSkinId);
      }
    }
    base.unlockedSkins = [...set];
  }

  if (
    typeof obj.equippedSkin === 'string' &&
    base.unlockedSkins.includes(obj.equippedSkin as FishSkinId)
  ) {
    base.equippedSkin = obj.equippedSkin as FishSkinId;
  }

  return base;
}

export function getUpgradeCost(id: UpgradeId, currentLevel: number): number | null {
  const def = UPGRADE_MAP[id];
  if (currentLevel < 0 || currentLevel >= def.costs.length) {
    return null;
  }
  return def.costs[currentLevel];
}

export function buyUpgrade(profile: PlayerProfile, id: UpgradeId): boolean {
  const current = profile.upgrades[id];
  const cost = getUpgradeCost(id, current);
  if (cost === null || profile.food < cost) {
    return false;
  }
  profile.food -= cost;
  profile.upgrades[id] = current + 1;
  return true;
}

export function buyPowerUp(profile: PlayerProfile, id: PowerUpKind): boolean {
  const def = POWER_UP_LIST.find((p) => p.id === id);
  if (!def || profile.food < def.cost) {
    return false;
  }
  profile.food -= def.cost;
  profile.powerUps[id] = Math.min(99, profile.powerUps[id] + 1);
  return true;
}

export function buyOrEquipAccessory(
  profile: PlayerProfile,
  id: AccessoryId,
): 'equipped' | 'bought' | 'insufficient' {
  if (profile.unlockedAccessories.includes(id)) {
    profile.equippedAccessory = id;
    return 'equipped';
  }
  const def = ACCESSORY_LIST.find((a) => a.id === id);
  if (!def || profile.food < def.cost) {
    return 'insufficient';
  }
  profile.food -= def.cost;
  profile.unlockedAccessories.push(id);
  profile.equippedAccessory = id;
  return 'bought';
}

export function buyOrEquipSkin(
  profile: PlayerProfile,
  id: FishSkinId,
): 'equipped' | 'bought' | 'insufficient' {
  if (profile.unlockedSkins.includes(id)) {
    profile.equippedSkin = id;
    return 'equipped';
  }
  const def = FISH_SKIN_LIST.find((s) => s.id === id);
  if (!def || profile.food < def.cost) {
    return 'insufficient';
  }
  profile.food -= def.cost;
  profile.unlockedSkins.push(id);
  profile.equippedSkin = id;
  return 'bought';
}

export function consumeQueuedPowerUps(profile: PlayerProfile): Record<PowerUpKind, boolean> {
  const used: Record<PowerUpKind, boolean> = {
    shield: false,
    magnet_boost: false,
    golden_frenzy: false,
  };
  for (const key of ['shield', 'magnet_boost', 'golden_frenzy'] as const) {
    if (profile.powerUps[key] > 0) {
      profile.powerUps[key] -= 1;
      used[key] = true;
    }
  }
  return used;
}

export function unlockAllInProfile(profile: PlayerProfile): void {
  profile.unlockedAccessories = ACCESSORY_LIST.map((a) => a.id);
  profile.unlockedSkins = FISH_SKIN_LIST.map((s) => s.id);
  profile.upgrades = {
    magnet: 3,
    goldenLuck: 3,
    shieldStart: 3,
    finPower: 3,
  };
  profile.powerUps = {
    shield: Math.max(profile.powerUps.shield, 3),
    magnet_boost: Math.max(profile.powerUps.magnet_boost, 3),
    golden_frenzy: Math.max(profile.powerUps.golden_frenzy, 3),
  };
}
