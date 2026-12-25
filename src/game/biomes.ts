export type BiomeId = 'forest' | 'ice' | 'autumn' | 'aurora';

export type WeatherKind = 'none' | 'snow' | 'leaves' | 'stars';

export const BIOME_ORDER: readonly BiomeId[] = ['forest', 'ice', 'autumn', 'aurora'];

export const BIOME_INTERVAL = 50;

export const BIOME_LABELS: Record<BiomeId, string> = {
  forest: 'Pine River',
  ice: 'Frozen River',
  autumn: 'Autumn Canyon',
  aurora: 'Aurora Rapids',
};

export interface BiomePalette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunColor: string;
  sunHalo: string;
  cloudColor: string;
  farMountain: string;
  nearHill: string;
  treeDark: string;
  treeLight: string;
  trunkColor: string;
  bankTop: string;
  bankBottom: string;
  pebbleColor: string;
  waterTop: string;
  waterMid: string;
  waterDeep: string;
  waterBottom: string;
  bedTop: string;
  bedBottom: string;
  earthDark: string;
  weedColor: string;
  rockTop: string;
  rockMid: string;
  rockDark: string;
  mossDark: string;
  mossLight: string;
  weather: WeatherKind;
  weatherAlpha: number;
  snowAlpha: number;
  leavesAlpha: number;
  starsAlpha: number;
  auroraAlpha: number;
}

export const BIOME_PALETTES: Record<BiomeId, BiomePalette> = {
  forest: {
    skyTop: '#78c3dc',
    skyMid: '#bfe6ee',
    skyBottom: '#faefd6',
    sunColor: '#fff5cf',
    sunHalo: '#ffe89c',
    cloudColor: '#fffdf6',
    farMountain: '#89b4b8',
    nearHill: '#6d9c76',
    treeDark: '#356046',
    treeLight: '#497d58',
    trunkColor: '#6c4d35',
    bankTop: '#78ab64',
    bankBottom: '#58894c',
    pebbleColor: '#c9b38f',
    waterTop: '#31a8b2',
    waterMid: '#1f8899',
    waterDeep: '#155e70',
    waterBottom: '#0f4454',
    bedTop: '#c4ad82',
    bedBottom: '#937b56',
    earthDark: '#4f3e2d',
    weedColor: '#2d8262',
    rockTop: '#a7b0b2',
    rockMid: '#6f7e85',
    rockDark: '#3b4e57',
    mossDark: '#4e8344',
    mossLight: '#72a85a',
    weather: 'none',
    weatherAlpha: 0,
    snowAlpha: 0,
    leavesAlpha: 0,
    starsAlpha: 0,
    auroraAlpha: 0,
  },
  ice: {
    skyTop: '#8fb9dc',
    skyMid: '#cbe4f4',
    skyBottom: '#eef7fc',
    sunColor: '#f5fbff',
    sunHalo: '#cbe9ff',
    cloudColor: '#f8fcff',
    farMountain: '#a7c3d9',
    nearHill: '#bcd4e6',
    treeDark: '#3c6878',
    treeLight: '#5a8899',
    trunkColor: '#5c5252',
    bankTop: '#eaf5fa',
    bankBottom: '#b9d6e5',
    pebbleColor: '#9eb8c7',
    waterTop: '#3394b5',
    waterMid: '#1e6e94',
    waterDeep: '#134766',
    waterBottom: '#0c2f47',
    bedTop: '#96b4c4',
    bedBottom: '#658191',
    earthDark: '#304352',
    weedColor: '#3f7c87',
    rockTop: '#dce6ed',
    rockMid: '#8fa3b3',
    rockDark: '#4c6375',
    mossDark: '#a7c9db',
    mossLight: '#e3f4fc',
    weather: 'snow',
    weatherAlpha: 1,
    snowAlpha: 1,
    leavesAlpha: 0,
    starsAlpha: 0,
    auroraAlpha: 0,
  },
  autumn: {
    skyTop: '#e08b63',
    skyMid: '#f2ba85',
    skyBottom: '#fce8c0',
    sunColor: '#fff1c4',
    sunHalo: '#ffbe6b',
    cloudColor: '#fff2de',
    farMountain: '#a87c76',
    nearHill: '#b06d47',
    treeDark: '#a34029',
    treeLight: '#d97a2b',
    trunkColor: '#593622',
    bankTop: '#c48643',
    bankBottom: '#8f5a2d',
    pebbleColor: '#bf9d78',
    waterTop: '#2f919c',
    waterMid: '#1f7180',
    waterDeep: '#164d59',
    waterBottom: '#0e3540',
    bedTop: '#b89468',
    bedBottom: '#826341',
    earthDark: '#453121',
    weedColor: '#6b7d3b',
    rockTop: '#bd9d88',
    rockMid: '#856556',
    rockDark: '#4d3931',
    mossDark: '#9e6828',
    mossLight: '#d49d3b',
    weather: 'leaves',
    weatherAlpha: 1,
    snowAlpha: 0,
    leavesAlpha: 1,
    starsAlpha: 0,
    auroraAlpha: 0,
  },
  aurora: {
    skyTop: '#162742',
    skyMid: '#244761',
    skyBottom: '#437d87',
    sunColor: '#f0f6ff',
    sunHalo: '#90e8d4',
    cloudColor: '#6893a8',
    farMountain: '#233b52',
    nearHill: '#1d4a52',
    treeDark: '#16383b',
    treeLight: '#235957',
    trunkColor: '#292229',
    bankTop: '#2b6b64',
    bankBottom: '#1c4a47',
    pebbleColor: '#5b7a82',
    waterTop: '#288f9e',
    waterMid: '#18677d',
    waterDeep: '#104459',
    waterBottom: '#0b2d40',
    bedTop: '#56747d',
    bedBottom: '#354b54',
    earthDark: '#1b2630',
    weedColor: '#2a8f7a',
    rockTop: '#8aa3b0',
    rockMid: '#516a78',
    rockDark: '#2a3d4a',
    mossDark: '#2a8c76',
    mossLight: '#5bd4b2',
    weather: 'stars',
    weatherAlpha: 1,
    snowAlpha: 0,
    leavesAlpha: 0,
    starsAlpha: 1,
    auroraAlpha: 0.72,
  },
};

export function getBiomeForScore(score: number): BiomeId {
  const safeScore = Math.max(0, Math.floor(score));
  const index = Math.floor(safeScore / BIOME_INTERVAL) % BIOME_ORDER.length;
  return BIOME_ORDER[index];
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = Number.parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerpHex(from: string, to: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(from);
  const [r2, g2, b2] = hexToRgb(to);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r}, ${g}, ${b})`;
}

export function lerpBiomePalette(
  fromId: BiomeId,
  toId: BiomeId,
  progress: number,
): BiomePalette {
  const a = BIOME_PALETTES[fromId];
  const b = BIOME_PALETTES[toId];
  const t = smoothstep(progress);

  if (t <= 0) return a;
  if (t >= 1) return b;

  return {
    skyTop: lerpHex(a.skyTop, b.skyTop, t),
    skyMid: lerpHex(a.skyMid, b.skyMid, t),
    skyBottom: lerpHex(a.skyBottom, b.skyBottom, t),
    sunColor: lerpHex(a.sunColor, b.sunColor, t),
    sunHalo: lerpHex(a.sunHalo, b.sunHalo, t),
    cloudColor: lerpHex(a.cloudColor, b.cloudColor, t),
    farMountain: lerpHex(a.farMountain, b.farMountain, t),
    nearHill: lerpHex(a.nearHill, b.nearHill, t),
    treeDark: lerpHex(a.treeDark, b.treeDark, t),
    treeLight: lerpHex(a.treeLight, b.treeLight, t),
    trunkColor: lerpHex(a.trunkColor, b.trunkColor, t),
    bankTop: lerpHex(a.bankTop, b.bankTop, t),
    bankBottom: lerpHex(a.bankBottom, b.bankBottom, t),
    pebbleColor: lerpHex(a.pebbleColor, b.pebbleColor, t),
    waterTop: lerpHex(a.waterTop, b.waterTop, t),
    waterMid: lerpHex(a.waterMid, b.waterMid, t),
    waterDeep: lerpHex(a.waterDeep, b.waterDeep, t),
    waterBottom: lerpHex(a.waterBottom, b.waterBottom, t),
    bedTop: lerpHex(a.bedTop, b.bedTop, t),
    bedBottom: lerpHex(a.bedBottom, b.bedBottom, t),
    earthDark: lerpHex(a.earthDark, b.earthDark, t),
    weedColor: lerpHex(a.weedColor, b.weedColor, t),
    rockTop: lerpHex(a.rockTop, b.rockTop, t),
    rockMid: lerpHex(a.rockMid, b.rockMid, t),
    rockDark: lerpHex(a.rockDark, b.rockDark, t),
    mossDark: lerpHex(a.mossDark, b.mossDark, t),
    mossLight: lerpHex(a.mossLight, b.mossLight, t),
    weather: t < 0.5 ? a.weather : b.weather,
    weatherAlpha: a.weatherAlpha + (b.weatherAlpha - a.weatherAlpha) * t,
    snowAlpha: a.snowAlpha + (b.snowAlpha - a.snowAlpha) * t,
    leavesAlpha: a.leavesAlpha + (b.leavesAlpha - a.leavesAlpha) * t,
    starsAlpha: a.starsAlpha + (b.starsAlpha - a.starsAlpha) * t,
    auroraAlpha: a.auroraAlpha + (b.auroraAlpha - a.auroraAlpha) * t,
  };
}
