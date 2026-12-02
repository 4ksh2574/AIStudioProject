import test from 'node:test';
import assert from 'node:assert/strict';
import { WishCore, DEFAULT_SECRET_GIFT } from '../src/core/wishCore.ts';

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

test('URL payload round-trip preserves Unicode, Studio presets, and backward compatibility with 5-field links', () => {
  const fullPayload = {
    name: 'Zoë-Mía ✨',
    age: 29,
    theme: 'emerald' as const,
    msg: 'Wishing you joy & wonder! 🎂',
    from: 'Léo',
    world: 'sanctuary' as const,
    sound: 'synthwave' as const,
    intensity: 'overdrive' as const,
    gift: 'cloud-puppy' as const,
    secret: 'Weekend trip to Kyoto!',
    games: false,
  };
  const encoded = WishCore.encodeWishPayload(fullPayload);
  assert.ok(!encoded.includes('=') && !encoded.includes('+') && !encoded.includes('/'));

  const fromSearch = WishCore.extractWishFromUrl(`?w=${encoded}`, '');
  assert.ok(fromSearch);
  assert.deepEqual({ ...fromSearch }, fullPayload);

  const fromHash = WishCore.extractWishFromUrl('', `#w=${encoded}`);
  assert.ok(fromHash);
  assert.deepEqual({ ...fromHash }, fullPayload);

  // Backward compatibility: older 5-field payload gets Studio defaults cleanly
  const legacyEncoded = WishCore.encodeWishPayload({
    name: 'Sam',
    age: 30,
    theme: 'amber',
    msg: 'Cheers!',
    from: 'Maya',
  });
  const legacyDecoded = WishCore.extractWishFromUrl(`?w=${legacyEncoded}`, '');
  assert.ok(legacyDecoded);
  assert.equal(legacyDecoded.world, 'observatory');
  assert.equal(legacyDecoded.sound, 'piano');
  assert.equal(legacyDecoded.intensity, 'festive');
  assert.equal(legacyDecoded.gift, 'mochi-bunny');
  assert.equal(legacyDecoded.secret, DEFAULT_SECRET_GIFT);
  assert.equal(legacyDecoded.games, true);

  assert.equal(WishCore.extractWishFromUrl('', '#invalid-payload'), null);
});

test('getNextStage respects mini-games toggle for both classic and wild party flows', () => {
  assert.equal(WishCore.getNextStage('STAGE_0_CREATOR', true), 'STAGE_1_BALLOONS');
  assert.equal(WishCore.getNextStage('STAGE_1_BALLOONS', true), 'MINIGAME_PINATA');
  assert.equal(WishCore.getNextStage('MINIGAME_PINATA', true), 'STAGE_2_CAKE');
  assert.equal(WishCore.getNextStage('STAGE_3_PULLCORD', true), 'MINIGAME_LANTERNS');
  assert.equal(WishCore.getNextStage('MINIGAME_LANTERNS', true), 'STAGE_4_GIFT');
  assert.equal(WishCore.getNextStage('STAGE_4_GIFT', true), 'STAGE_4B_PLUSH');
  assert.equal(WishCore.getNextStage('STAGE_4B_PLUSH', true), 'STAGE_5_CARD');

  // Classic flow skips interlude mini-games while still unboxing the plush gift
  assert.equal(WishCore.getNextStage('STAGE_1_BALLOONS', false), 'STAGE_2_CAKE');
  assert.equal(WishCore.getNextStage('STAGE_3_PULLCORD', false), 'STAGE_4_GIFT');
  assert.equal(WishCore.getNextStage('STAGE_4_GIFT', false), 'STAGE_4B_PLUSH');
  assert.equal(WishCore.getNextStage('STAGE_4B_PLUSH', false), 'STAGE_5_CARD');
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

test('midiToFreq and all soundtrack sequences are valid and beat-ordered', () => {
  assert.equal(Math.round(WishCore.midiToFreq(69)), 440);
  assert.ok(Math.abs(WishCore.midiToFreq(60) - 261.6255) < 0.01);

  for (const seq of [
    WishCore.MUSIC_BOX_SEQUENCE,
    WishCore.PIANO_SEQUENCE,
    WishCore.SYNTHWAVE_SEQUENCE,
    WishCore.ORCHESTRAL_SEQUENCE,
  ]) {
    assert.ok(seq.length >= 16);
    let prevBeat = -1;
    for (const note of seq) {
      assert.ok(note.beat >= prevBeat && note.beat < WishCore.PIANO_LOOP_BEATS);
      assert.ok(note.dur > 0 && note.vel > 0 && note.vel <= 1);
      prevBeat = note.beat;
    }
  }
});

test('cute default presets and classic worlds/themes/sounds/gifts resolve cleanly', () => {
  assert.equal(WishCore.getWorld('cloudland').isLight, true);
  assert.equal(WishCore.getWorld('observatory').isLight, false);
  assert.equal(WishCore.getWorld('unknown-world').id, 'cloudland');
  assert.equal(WishCore.getTheme('unknown-theme').id, 'cotton-candy');
  assert.equal(WishCore.getSoundSpec('unknown-sound').id, 'music-box');
  assert.equal(WishCore.getGift('unknown-gift').id, 'mochi-bunny');
  assert.equal(WishCore.getGift('pudding-bear').shortLabel, 'Pudding Bear');
  assert.equal(WishCore.getGift('berry-kitty').treatName, 'Matcha Boba');
  assert.ok(WishCore.THEMES['cotton-candy'].balloons.length >= 4);
  assert.ok(WishCore.THEMES['lavender-mint'].balloons.length >= 4);
});

test('getStageMusicGain returns gentle bounded levels for all stages', () => {
  const stages = [
    'STAGE_0_CREATOR',
    'STAGE_1_BALLOONS',
    'MINIGAME_PINATA',
    'STAGE_2_CAKE',
    'STAGE_3_PULLCORD',
    'MINIGAME_LANTERNS',
    'STAGE_4_GIFT',
    'STAGE_4B_PLUSH',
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
  assert.equal(palette[1], WishCore.THEMES.sapphire.accent);

  for (const style of ['chrysanthemum', 'willow', 'ring', 'heart', 'peony']) {
    const specs = WishCore.createFireworkBurstSpecs(style, 60);
    assert.equal(specs.length, 60);
    for (const s of specs) {
      assert.ok(s.speed > 0 && s.drag > 0.9 && s.drag < 1 && s.gravity > 0 && s.maxLife > 0);
    }
  }
});

test('getStageBgTrack provides distinct cross-fading tracks from balloons through card reveal', () => {
  const progression = [
    'STAGE_0_CREATOR',
    'STAGE_1_BALLOONS',
    'MINIGAME_PINATA',
    'STAGE_2_CAKE',
    'STAGE_3_PULLCORD',
    'MINIGAME_LANTERNS',
    'STAGE_4_GIFT',
    'STAGE_4B_PLUSH',
    'STAGE_5_CARD',
  ] as const;

  const seenIds = new Set<string>();
  for (const s of progression) {
    const track = WishCore.getStageBgTrack(s);
    assert.ok(track.chordMidi.length >= 3);
    assert.ok(track.motifMidi.length >= 3);
    assert.ok(track.tempoBpm >= 50 && track.tempoBpm <= 140);
    assert.ok(track.bgGain > 0 && track.bgGain <= 0.35);
    assert.ok(track.crossfadeSec >= 1.0 && track.crossfadeSec <= 2.0);
    seenIds.add(track.id);
  }
  assert.equal(seenIds.size, progression.length);
  assert.equal(WishCore.getStageBgTrack('UNKNOWN').id, 'breeze');
});

test('getCandleDarkness increases monotonically from 0 to 1 as candles are extinguished', () => {
  const levels = [5, 4, 3, 2, 1, 0].map((rem) => WishCore.getCandleDarkness(rem, 5));
  assert.equal(levels[0], 0);
  assert.equal(levels[5], 1);
  for (let i = 1; i < levels.length; i++) {
    assert.ok(levels[i] > levels[i - 1], `Expected darkness to increase at index ${i}`);
  }
});

test('computeBalloonWind produces smooth, bounded, time-varying horizontal and vertical sway', () => {
  const samples = [0, 1.8, 3.6, 5.4].map((t) => WishCore.computeBalloonWind(t, 320, 240, 0.75));
  for (const s of samples) {
    assert.ok(Number.isFinite(s.windX) && Math.abs(s.windX) <= 36);
    assert.ok(Number.isFinite(s.windY) && Math.abs(s.windY) <= 5);
  }
  const uniqueX = new Set(samples.map((s) => s.windX.toFixed(3)));
  assert.ok(uniqueX.size >= 3, 'Expected windX to vary over time');
});

test('createBalloonFieldSpecs randomizes balloon sizes, floating speeds, and keeps safe viewport bounds', () => {
  for (const [vw, vh] of [
    [1440, 900],
    [390, 844],
  ]) {
    const specs = WishCore.createBalloonFieldSpecs(24, vw, vh);
    assert.equal(specs.length, 24);
    assert.equal(specs.filter((s) => s.isGolden).length, 1);

    const radii = specs.map((s) => s.r);
    const minR = Math.min(...radii);
    const maxR = Math.max(...radii);
    assert.ok(minR >= 22, `Expected tappable min radius >= 22, got ${minR}`);
    assert.ok(maxR / minR >= 1.35, `Expected diverse balloon sizes, got ${minR}..${maxR}`);

    const floatSpeeds = specs.map((s) => s.floatSpeed);
    const bobSpeeds = specs.map((s) => s.bobSpeed);
    assert.ok(Math.max(...floatSpeeds) - Math.min(...floatSpeeds) >= 0.45);
    assert.ok(Math.max(...bobSpeeds) - Math.min(...bobSpeeds) >= 0.55);

    const bottomSafe = vw < 640 ? 196 : 154;
    for (let i = 0; i < specs.length; i++) {
      const s = specs[i];
      assert.ok(s.x - s.r >= 23.9 && s.x + s.r <= vw - 23.9);
      assert.ok(s.y - s.r >= 109.9 && s.y + s.r <= vh - bottomSafe + 0.1);
      assert.ok([0, 1, 2, 3].includes(s.faceVariant));
      if (i > 0) {
        assert.ok(specs[i - 1].r <= s.r, 'Expected specs sorted small-to-large for natural layering');
      }
    }
  }
});

test('getThemeCssVariables and applyThemeCssVariables propagate every theme palette cleanly', () => {
  const themeIds = Object.keys(WishCore.THEMES);
  assert.ok(themeIds.length >= 6);

  for (const themeId of themeIds) {
    const spec = WishCore.getTheme(themeId);
    const props = new Map<string, string>();
    const fakeRoot = {
      style: {
        setProperty: (k: string, v: string) => props.set(k, v),
      },
    };
    const vars = WishCore.applyThemeCssVariables(themeId, fakeRoot);
    assert.equal(vars['--accent'], spec.accent);
    assert.equal(vars['--accent-deep'], spec.accentDeep);
    assert.equal(vars['--accent-highlight'], spec.accentHighlight);
    assert.equal(vars['--accent-glow'], spec.accentGlow);
    assert.match(vars['--accent-soft'], /^#[0-9a-f]{6}$/i);
    assert.match(vars['--accent-surface'], /^#[0-9a-f]{6}$/i);
    assert.match(vars['--accent-trim'], /^#[0-9a-f]{6}$/i);
    assert.equal(props.get('--accent'), spec.accent);
    assert.equal(props.get('--accent-trim'), vars['--accent-trim']);
  }
});

test('recipient photos validate safely, preserve round-trip encoding, and loop stack indices', () => {
  assert.equal(WishCore.normalizePhotoSrc('javascript:alert(1)'), null);
  assert.equal(WishCore.normalizePhotoSrc('data:image/svg+xml;base64,PHN2Zz4='), null);
  assert.equal(WishCore.normalizePhotoSrc('https://example.com/photo.jpg'), 'https://example.com/photo.jpg');
  assert.equal(
    WishCore.normalizePhotoSrc('data:image/jpeg;base64,/9j/4AAQSkZJRg=='),
    'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
  );
  const crispPhoto = `data:image/webp;base64,${'A'.repeat(180000)}`;
  assert.equal(WishCore.normalizePhotoSrc(crispPhoto), crispPhoto);
  const oversizedPhoto = `data:image/jpeg;base64,${'A'.repeat(WishCore.MAX_PHOTO_DATA_URL_LENGTH + 100)}`;
  assert.equal(WishCore.normalizePhotoSrc(oversizedPhoto), null);

  const photos = [
    'data:image/png;base64,iVBORw0KGgo=',
    'https://cdn.example.org/p1.webp',
    'javascript:evil()',
    'https://cdn.example.org/p2.jpg',
    'https://cdn.example.org/p3.jpg',
    'https://cdn.example.org/p4.jpg',
    'https://cdn.example.org/p5.jpg',
    'https://cdn.example.org/p6-over-limit.jpg',
  ];
  const normalized = WishCore.normalizePhotos(photos);
  assert.equal(normalized.length, WishCore.MAX_RECIPIENT_PHOTOS);
  assert.ok(!normalized.some((p) => p.startsWith('javascript:')));

  const encoded = WishCore.encodeWishPayload({
    name: 'Aria',
    age: 24,
    theme: 'cotton-candy',
    msg: 'Happy Birthday!',
    from: 'Elena',
    photos: ['data:image/png;base64,iVBORw0KGgo=', 'https://cdn.example.org/p2.jpg'],
  });
  const decoded = WishCore.extractWishFromUrl(`?w=${encoded}`, '');
  assert.ok(decoded);
  assert.deepEqual(decoded.photos, [
    'data:image/png;base64,iVBORw0KGgo=',
    'https://cdn.example.org/p2.jpg',
  ]);

  // Looping photo stack index progression
  assert.equal(WishCore.getNextPhotoIndex(0, 1), 0);
  assert.equal(WishCore.getNextPhotoIndex(0, 3), 1);
  assert.equal(WishCore.getNextPhotoIndex(1, 3), 2);
  assert.equal(WishCore.getNextPhotoIndex(2, 3), 0);
});

test('wish ID generation and URL extraction support short ?id= share links safely', () => {
  const ids = new Set<string>();
  for (let i = 0; i < 20; i++) {
    const id = WishCore.generateWishId();
    assert.equal(WishCore.isValidWishId(id), true);
    ids.add(id);
  }
  assert.equal(ids.size, 20);

  assert.equal(WishCore.isValidWishId('short'), false);
  assert.equal(WishCore.isValidWishId('bad$id_12345'), false);
  assert.equal(WishCore.isValidWishId('w_abcDEF1234567890'), true);

  assert.equal(WishCore.extractWishIdFromUrl('?id=w_abcDEF1234567890', ''), 'w_abcDEF1234567890');
  assert.equal(WishCore.extractWishIdFromUrl('', '#id=w_abcDEF1234567890'), 'w_abcDEF1234567890');
  assert.equal(WishCore.extractWishIdFromUrl('?id=bad', ''), null);
  assert.equal(WishCore.extractWishIdFromUrl('', ''), null);

  assert.equal(
    WishCore.normalizePhotoSrc('DATA:IMAGE/PNG;base64,iVBORw0KGgo='),
    'data:image/png;base64,iVBORw0KGgo='
  );
});



