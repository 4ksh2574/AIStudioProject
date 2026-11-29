import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

function loadWishCore() {
  const htmlPath = path.resolve(process.cwd(), 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, 'Expected inline <script> inside index.html');

  const sandbox: Record<string, unknown> = {
    globalThis: {},
    TextEncoder,
    TextDecoder,
    URLSearchParams,
    btoa,
    atob,
    Math,
    Number,
    String,
    JSON,
    Object,
  };
  sandbox.globalThis = sandbox;

  vm.runInNewContext(scriptMatch[1], sandbox);
  return sandbox.WishCore as {
    THEMES: Record<string, unknown>;
    getTheme: (id: string) => { id: string; label: string; accent: string };
    clampAge: (raw: unknown) => number | null;
    getBalloonRenderCount: (age: number) => number;
    getOrdinal: (n: number) => string;
    encodeWishPayload: (payload: Record<string, unknown>) => string;
    decodeWishPayload: (encoded: string) => Record<string, unknown> | null;
    extractWishFromUrl: (search: string, hash: string) => Record<string, unknown> | null;
    stepSpring: (spring: { current: number; velocity: number }, target: number, stiffness: number, damping: number) => {
      current: number;
      velocity: number;
    };
    computePullTension: (rawDelta: number) => number;
    getCandleDarkness: (remainingLit: number, totalCandles?: number) => number;
    STAGE_MUSIC_LEVELS: Record<string, number>;
    getStageMusicGain: (stage: string) => number;
    midiToFreq: (midi: number) => number;
    PIANO_LOOP_BEATS: number;
    PIANO_SEQUENCE: Array<{ beat: number; midi: number; dur: number; vel: number }>;
    getFireworkPalette: (themeId: string) => string[];
    createFireworkBurstSpecs: (
      style: string,
      count?: number
    ) => Array<{ angle: number; speed: number; drag: number; gravity: number; maxLife: number; size: number; twinkle: boolean }>;
  };
}

const WishCore = loadWishCore();

test('clampAge enforces 1..99 integer range', () => {
  assert.equal(WishCore.clampAge(0), null);
  assert.equal(WishCore.clampAge(-5), null);
  assert.equal(WishCore.clampAge('abc'), null);
  assert.equal(WishCore.clampAge('1'), 1);
  assert.equal(WishCore.clampAge('25'), 25);
  assert.equal(WishCore.clampAge(140), 99);
});

test('getBalloonRenderCount caps rendered balloons at 60 while preserving age <= 60', () => {
  assert.equal(WishCore.getBalloonRenderCount(1), 1);
  assert.equal(WishCore.getBalloonRenderCount(32), 32);
  assert.equal(WishCore.getBalloonRenderCount(60), 60);
  assert.equal(WishCore.getBalloonRenderCount(88), 60);
});

test('getOrdinal handles teens and standard suffixes accurately', () => {
  assert.equal(WishCore.getOrdinal(1), '1st');
  assert.equal(WishCore.getOrdinal(2), '2nd');
  assert.equal(WishCore.getOrdinal(3), '3rd');
  assert.equal(WishCore.getOrdinal(4), '4th');
  assert.equal(WishCore.getOrdinal(11), '11th');
  assert.equal(WishCore.getOrdinal(12), '12th');
  assert.equal(WishCore.getOrdinal(13), '13th');
  assert.equal(WishCore.getOrdinal(21), '21st');
  assert.equal(WishCore.getOrdinal(22), '22nd');
  assert.equal(WishCore.getOrdinal(23), '23rd');
});

test('URL payload round-trip preserves Unicode, theme, and trims safely', () => {
  const original = {
    name: 'Zoë-Mía ✨',
    age: 29,
    theme: 'emerald',
    msg: 'Wishing you joy & wonder! 🎂',
    from: 'Léo',
  };
  const encoded = WishCore.encodeWishPayload(original);
  assert.ok(!encoded.includes('=') && !encoded.includes('+') && !encoded.includes('/'));

  const fromSearch = WishCore.extractWishFromUrl(`?w=${encoded}`, '');
  assert.ok(fromSearch);
  assert.deepEqual({ ...fromSearch }, original);

  const fromHash = WishCore.extractWishFromUrl('', `#w=${encoded}`);
  assert.ok(fromHash);
  assert.deepEqual({ ...fromHash }, original);

  assert.equal(WishCore.extractWishFromUrl('', '#invalid-payload'), null);
});

test('stepSpring converges smoothly toward target with damped harmonic oscillation', () => {
  const spring = { current: -180, velocity: 0 };
  for (let i = 0; i < 240; i++) {
    WishCore.stepSpring(spring, 300, 0.085, 0.83);
  }
  assert.ok(Math.abs(spring.current - 300) < 0.5, `Expected convergence near 300, got ${spring.current}`);
  assert.ok(Math.abs(spring.velocity) < 0.5);
});

test('computePullTension applies realistic resistance for downward pulls', () => {
  const light = WishCore.computePullTension(60);
  const heavy = WishCore.computePullTension(240);
  assert.ok(light > 0 && light < 60);
  assert.ok(heavy > light && heavy < 240);
});

test('midiToFreq and ambient piano loop sequence are valid and ordered', () => {
  assert.equal(Math.round(WishCore.midiToFreq(69)), 440);
  assert.ok(Math.abs(WishCore.midiToFreq(60) - 261.6255) < 0.01);
  assert.ok(WishCore.PIANO_SEQUENCE.length >= 20);
  let prevBeat = -1;
  for (const note of WishCore.PIANO_SEQUENCE) {
    assert.ok(note.beat >= prevBeat && note.beat < WishCore.PIANO_LOOP_BEATS);
    assert.ok(note.dur > 0 && note.vel > 0 && note.vel <= 1);
    prevBeat = note.beat;
  }
});

test('getStageMusicGain returns gentle bounded levels for all stages', () => {
  const stages = [
    'STAGE_0_CREATOR',
    'STAGE_1_BALLOONS',
    'STAGE_2_CAKE',
    'STAGE_3_PULLCORD',
    'STAGE_4_GIFT',
    'STAGE_5_CARD',
  ];
  for (const s of stages) {
    const g = WishCore.getStageMusicGain(s);
    assert.ok(g > 0 && g <= 0.5);
  }
  assert.ok(WishCore.getStageMusicGain('STAGE_3_PULLCORD') < WishCore.getStageMusicGain('STAGE_5_CARD'));
  assert.equal(WishCore.getStageMusicGain('UNKNOWN_STAGE'), 0.22);
});

test('firework burst specs and theme palettes generate valid full-circle distributions', () => {
  const palette = WishCore.getFireworkPalette('sapphire');
  assert.equal(palette.length, 5);
  assert.equal(palette[1], '#3B82F6');

  for (const style of ['chrysanthemum', 'willow', 'ring']) {
    const specs = WishCore.createFireworkBurstSpecs(style, 60);
    assert.equal(specs.length, 60);
    for (const s of specs) {
      assert.ok(s.speed > 0 && s.drag > 0.9 && s.drag < 1 && s.gravity > 0 && s.maxLife > 0);
    }
  }
});

test('getCandleDarkness increases monotonically from 0 to 1 as candles are extinguished', () => {
  const levels = [5, 4, 3, 2, 1, 0].map((rem) => WishCore.getCandleDarkness(rem, 5));
  assert.equal(levels[0], 0);
  assert.equal(levels[5], 1);
  for (let i = 1; i < levels.length; i++) {
    assert.ok(levels[i] > levels[i - 1], `Expected darkness to increase at index ${i}`);
  }
});
