import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundFX } from '../audio/soundEngine';
import {
  IntensityId,
  StageId,
  ThemeId,
  WorldId,
  getIntensitySpec,
  getTheme,
  getWorld,
} from '../core/wishCore';

const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _mat4 = new THREE.Matrix4();
const _scale = new THREE.Vector3(1, 1, 1);
const _color = new THREE.Color();
const _pointerNdc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
_raycaster.layers.set(1);

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export interface WorldController {
  setTheme: (themeId: ThemeId) => void;
  setWorld: (worldId: WorldId) => void;
  setStage: (stage: StageId) => void;
  setIntensity: (intensity: IntensityId) => void;
  setDarknessFactor: (factor: number) => void;
  pulseShockwave: (strength?: number) => void;
  toggleDiscoBall: (forceState?: boolean) => boolean;
  setPointerTilt: (nx: number, ny: number) => void;
  raycastClick: (clientX: number, clientY: number) => boolean;
  dispose: () => void;
}

export function mountCelebrationWorld3D(
  container: HTMLElement,
  initial: {
    theme: ThemeId;
    world: WorldId;
    stage: StageId;
    intensity: IntensityId;
  },
  onChimeHit?: (label: string) => void
): WorldController {
  const isSoftwareGl = detectSoftwareGl();

  const scene = new THREE.Scene();
  const initialWorldSpec = getWorld(initial.world);
  const fogColor = new THREE.Color(initialWorldSpec.fogHex);
  scene.background = fogColor.clone();
  const fog = new THREE.FogExp2(initialWorldSpec.fogHex, 0.036);
  scene.fog = fog;

  const width = Math.max(1, container.clientWidth || window.innerWidth);
  const height = Math.max(1, container.clientHeight || window.innerHeight);

  const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 140);
  camera.position.set(0, 3.2, 12.2);
  camera.lookAt(0, 0.4, 0);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
  scene.environment = envTex;
  roomEnv.dispose();
  pmrem.dispose();

  // Balanced 3-Point Warm / Cool Studio Lighting Rig
  const hemiLight = new THREE.HemisphereLight(0x9fc2ff, 0x1a141e, 0.72);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffe7c4, 1.85);
  keyLight.position.set(8, 12, 7);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -9;
    keyLight.shadow.camera.right = 9;
    keyLight.shadow.camera.top = 9;
    keyLight.shadow.camera.bottom = -9;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 32;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xe8a898, 1.15);
  rimLight.position.set(-7, 4, -8);
  scene.add(rimLight);

  const coreGlowLight = new THREE.PointLight(0xd4af6a, 2.4, 20, 1.8);
  coreGlowLight.position.set(0, 1.4, 0);
  scene.add(coreGlowLight);

  // Shared PBR Materials
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4af6a,
    metalness: 0.92,
    roughness: 0.18,
    clearcoat: 0.35,
  });
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x151c2d,
    metalness: 0.35,
    roughness: 0.62,
  });
  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x202a42,
    metalness: 0.18,
    roughness: 0.74,
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: getTheme(initial.theme).hexPrimary,
    emissive: getTheme(initial.theme).hexDeep,
    emissiveIntensity: 0.45,
    metalness: 0.4,
    roughness: 0.2,
    clearcoat: 0.85,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfff2d2,
    emissive: 0xffc870,
    emissiveIntensity: 1.5,
    roughness: 0.35,
    metalness: 0.05,
  });
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: getTheme(initial.theme).hexHighlight,
    emissive: getTheme(initial.theme).hexPrimary,
    emissiveIntensity: 0.42,
    metalness: 0.15,
    roughness: 0.12,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.58 : 0.92,
    ior: 1.58,
    thickness: 1.2,
    clearcoat: 1.0,
  });

  // Ground contact shadow plane under hero island
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sctx = shadowCanvas.getContext('2d');
  if (sctx) {
    const grad = sctx.createRadialGradient(128, 128, 12, 128, 128, 126);
    grad.addColorStop(0, 'rgba(0,0,0,0.75)');
    grad.addColorStop(0.6, 'rgba(0,0,0,0.28)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 256, 256);
  }
  const contactTex = new THREE.CanvasTexture(shadowCanvas);
  const contactPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(9.5, 9.5),
    new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.55 })
  );
  contactPlane.rotation.x = -Math.PI / 2;
  contactPlane.position.y = -2.25;
  scene.add(contactPlane);

  // Master Island Group (rotates slightly with pointer tilt)
  const islandRoot = new THREE.Group();
  scene.add(islandRoot);

  // Shared 3-Tier Architectural Floating Island Base (Composite 5-part grounding plinth)
  const plinthGroup = new THREE.Group();
  const baseCone = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 0.95, 1.55, 12), obsidianMat);
  baseCone.position.y = -1.45;
  baseCone.receiveShadow = true;

  const deckSlab = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.25, 0.34, 24), slateMat);
  deckSlab.position.y = -0.52;
  deckSlab.receiveShadow = true;

  const brassRim = new THREE.Mesh(new THREE.TorusGeometry(3.38, 0.065, 12, 48), brassMat);
  brassRim.rotation.x = Math.PI / 2;
  brassRim.position.y = -0.35;

  const innerDais = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, 0.24, 18), obsidianMat);
  innerDais.position.y = -0.24;

  const innerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.04, 10, 42), accentMat);
  innerTrim.rotation.x = Math.PI / 2;
  innerTrim.position.y = -0.12;

  plinthGroup.add(baseCone, deckSlab, brassRim, innerDais, innerTrim);
  islandRoot.add(plinthGroup);

  // ==============================================================
  // WORLD 0: PASTEL CLOUDLAND (Rainbow Arch, Clouds & 3D Companions)
  // ==============================================================
  const cloudlandGroup = new THREE.Group();

  const cloudWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xfff8fb,
    roughness: 0.72,
    metalness: 0.02,
  });
  const cloudBlushMat = new THREE.MeshStandardMaterial({
    color: 0xffdfe9,
    roughness: 0.7,
    metalness: 0.02,
  });

  // Pastel 4-band rainbow arch behind the centerpiece
  const rainbowBands: { radius: number; color: number }[] = [
    { radius: 2.88, color: 0xffadc6 },
    { radius: 2.71, color: 0xffe09c },
    { radius: 2.54, color: 0xa6eed4 },
    { radius: 2.37, color: 0xc5b8ff },
  ];
  const rainbowMats: THREE.MeshStandardMaterial[] = [];
  rainbowBands.forEach((band) => {
    const rMat = new THREE.MeshStandardMaterial({
      color: band.color,
      emissive: band.color,
      emissiveIntensity: 0.18,
      roughness: 0.35,
      metalness: 0.05,
    });
    rainbowMats.push(rMat);
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(band.radius, 0.09, 14, 48, Math.PI),
      rMat
    );
    arc.position.set(0, 0.1, -0.9);
    cloudlandGroup.add(arc);
  });

  // Multi-puff cloud clusters anchored around the pastel island
  const cloudClusterCoords: { x: number; y: number; z: number; scale: number; blush: boolean }[] = [
    { x: -2.45, y: -0.05, z: -0.75, scale: 0.92, blush: false },
    { x: 2.45, y: -0.05, z: -0.75, scale: 0.92, blush: true },
    { x: -1.75, y: -0.22, z: 1.55, scale: 0.72, blush: true },
    { x: 1.85, y: -0.2, z: 1.45, scale: 0.74, blush: false },
    { x: 0, y: -0.3, z: -2.35, scale: 1.05, blush: false },
  ];
  const puffOffsets: [number, number, number, number][] = [
    [0, 0.14, 0, 0.44],
    [-0.36, 0.02, 0.06, 0.32],
    [0.36, 0.04, -0.04, 0.34],
    [0.08, 0.24, 0.14, 0.28],
  ];
  cloudClusterCoords.forEach((c) => {
    const cluster = new THREE.Group();
    const mat = c.blush ? cloudBlushMat : cloudWhiteMat;
    puffOffsets.forEach(([ox, oy, oz, rad]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(rad, 16, 14), mat);
      puff.position.set(ox, oy, oz);
      cluster.add(puff);
    });
    cluster.position.set(c.x, c.y, c.z);
    cluster.scale.setScalar(c.scale);
    cloudlandGroup.add(cluster);
  });

  // Floating pastel star crystals (raycastable)
  const cloudStarCoords: [number, number, number][] = [
    [-1.4, 2.15, -0.6],
    [1.45, 2.25, -0.5],
    [0, 2.85, -0.8],
  ];
  const cloudStars: THREE.Mesh[] = [];
  cloudStarCoords.forEach(([sx, sy, sz], i) => {
    const starCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), crystalMat);
    starCrystal.position.set(sx, sy, sz);
    starCrystal.layers.enable(1);
    starCrystal.userData.chimeIndex = i + 4;
    starCrystal.userData.label = 'Sugar Star';
    cloudlandGroup.add(starCrystal);
    cloudStars.push(starCrystal);
  });

  // Companion 1: Mochi Bunny (Composite 12-part smiling kawaii buddy)
  const eyeInkMat = new THREE.MeshStandardMaterial({ color: 0x2b1e2e, roughness: 0.2, metalness: 0.1 });
  const cheekPinkMat = new THREE.MeshStandardMaterial({ color: 0xff8fb1, roughness: 0.65 });
  const bunnyFurMat = new THREE.MeshStandardMaterial({ color: 0xfffafd, roughness: 0.6 });
  const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xffb3cb, roughness: 0.55 });
  const partyHatMat = new THREE.MeshStandardMaterial({ color: 0xff8fab, roughness: 0.4 });
  const pomGoldMat = new THREE.MeshStandardMaterial({
    color: 0xffe082,
    emissive: 0xffd54f,
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });

  const bunnyGroup = new THREE.Group();
  const bunnyBody = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 16), bunnyFurMat);
  bunnyBody.scale.set(1, 1.08, 0.92);
  bunnyBody.position.y = 0.42;
  bunnyBody.layers.enable(1);
  bunnyBody.userData.chimeIndex = 2;
  bunnyBody.userData.label = 'Mochi Bunny';

  const bunnyHead = new THREE.Mesh(new THREE.SphereGeometry(0.39, 18, 16), bunnyFurMat);
  bunnyHead.scale.set(1.06, 0.96, 0.96);
  bunnyHead.position.y = 0.98;
  bunnyHead.layers.enable(1);
  bunnyHead.userData.chimeIndex = 2;
  bunnyHead.userData.label = 'Mochi Bunny';

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 6, 12), bunnyFurMat);
    ear.position.set(side * 0.18, 1.48, -0.02);
    ear.rotation.z = side * -0.16;
    const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.24, 6, 10), innerEarMat);
    inner.position.set(side * 0.18, 1.47, 0.05);
    inner.rotation.z = side * -0.16;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), eyeInkMat);
    eye.position.set(side * 0.14, 1.01, 0.35);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), cheekPinkMat);
    cheek.scale.set(1.2, 0.7, 0.5);
    cheek.position.set(side * 0.23, 0.91, 0.31);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), bunnyFurMat);
    paw.position.set(side * 0.38, 0.58, 0.16);
    bunnyGroup.add(ear, inner, eye, cheek, paw);
  }
  const bunnyNose = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), cheekPinkMat);
  bunnyNose.position.set(0, 0.96, 0.38);
  const bunnyTail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), bunnyFurMat);
  bunnyTail.position.set(0, 0.26, -0.38);
  const bunnyHat = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 14), partyHatMat);
  bunnyHat.position.set(0.03, 1.44, 0.05);
  bunnyHat.rotation.z = -0.12;
  const bunnyPom = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), pomGoldMat);
  bunnyPom.position.set(0.05, 1.59, 0.05);
  bunnyGroup.add(bunnyBody, bunnyHead, bunnyNose, bunnyTail, bunnyHat, bunnyPom);
  bunnyGroup.position.set(-1.12, -0.1, 0.72);
  bunnyGroup.rotation.y = 0.36;

  // Companion 2: Pudding Bear (Composite pastel bear friend)
  const bearFurMat = new THREE.MeshStandardMaterial({ color: 0xf7dfb9, roughness: 0.62 });
  const muzzleMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.6 });
  const bowMintMat = new THREE.MeshStandardMaterial({ color: 0x7ce8c1, roughness: 0.4 });

  const bearGroup = new THREE.Group();
  const bearBody = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 16), bearFurMat);
  bearBody.scale.set(1.04, 1.04, 0.92);
  bearBody.position.y = 0.4;
  bearBody.layers.enable(1);
  bearBody.userData.chimeIndex = 5;
  bearBody.userData.label = 'Pudding Bear';

  const bearHead = new THREE.Mesh(new THREE.SphereGeometry(0.37, 18, 16), bearFurMat);
  bearHead.scale.set(1.06, 0.95, 0.96);
  bearHead.position.y = 0.94;
  bearHead.layers.enable(1);
  bearHead.userData.chimeIndex = 5;
  bearHead.userData.label = 'Pudding Bear';

  for (const side of [-1, 1]) {
    const bEar = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), bearFurMat);
    bEar.position.set(side * 0.28, 1.24, -0.02);
    const bInner = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), innerEarMat);
    bInner.position.set(side * 0.28, 1.24, 0.07);
    const bEye = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), eyeInkMat);
    bEye.position.set(side * 0.13, 0.98, 0.33);
    const bCheek = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), cheekPinkMat);
    bCheek.scale.set(1.2, 0.7, 0.5);
    bCheek.position.set(side * 0.22, 0.89, 0.29);
    const bPaw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), bearFurMat);
    bPaw.position.set(side * 0.36, 0.54, 0.15);
    const bowWing = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 10), bowMintMat);
    bowWing.rotation.z = side * (Math.PI / 2);
    bowWing.position.set(side * 0.09, 0.65, 0.34);
    bearGroup.add(bEar, bInner, bEye, bCheek, bPaw, bowWing);
  }
  const bearMuzzle = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), muzzleMat);
  bearMuzzle.scale.set(1.15, 0.88, 0.7);
  bearMuzzle.position.set(0, 0.88, 0.34);
  const bearNose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), eyeInkMat);
  bearNose.position.set(0, 0.92, 0.41);
  bearGroup.add(bearBody, bearHead, bearMuzzle, bearNose);
  bearGroup.position.set(1.12, -0.1, 0.68);
  bearGroup.rotation.y = -0.36;

  cloudlandGroup.add(bunnyGroup, bearGroup);
  islandRoot.add(cloudlandGroup);

  // ==============================================================
  // WORLD 1: CELESTIAL OBSERVATORY (Composite Gimballed Astrolabe)
  // ==============================================================
  const observatoryGroup = new THREE.Group();
  const astroOuter = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.065, 14, 64), brassMat);
  const astroMid = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.055, 14, 56), accentMat);
  const astroInner = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.045, 12, 48), brassMat);
  const astroCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), crystalMat);
  astroCore.layers.enable(1);
  astroCore.userData.chimeIndex = 0;
  astroCore.userData.label = 'Celestial Core';

  const astroCenterGroup = new THREE.Group();
  astroCenterGroup.position.set(0, 1.65, 0);
  astroCenterGroup.add(astroOuter, astroMid, astroInner, astroCore);

  // Four floating observatory spire pillars
  const spireGeo = new THREE.ConeGeometry(0.18, 1.25, 6);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const pillar = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.9, 6), obsidianMat);
    base.position.y = 0.45;
    const cap = new THREE.Mesh(spireGeo, crystalMat);
    cap.position.y = 1.65;
    cap.layers.enable(1);
    cap.userData.chimeIndex = i + 1;
    cap.userData.label = 'Observatory Prism';
    pillar.add(base, cap);
    pillar.position.set(Math.cos(a) * 2.55, -0.28, Math.sin(a) * 2.55);
    observatoryGroup.add(pillar);
  }
  observatoryGroup.add(astroCenterGroup);
  islandRoot.add(observatoryGroup);

  // ==============================================================
  // WORLD 2: SKYLINE ROOFTOP PAVILION
  // ==============================================================
  const rooftopGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.6, 0.24), slateMat);
    post.position.set(Math.cos(a) * 2.7, 0.45, Math.sin(a) * 2.7);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), lanternMat);
    bulb.position.set(Math.cos(a) * 2.7, 1.42, Math.sin(a) * 2.7);
    bulb.layers.enable(1);
    bulb.userData.chimeIndex = i + 2;
    bulb.userData.label = 'Terrace Lantern';
    rooftopGroup.add(post, bulb);
  }
  const rooftopArch = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.04, 10, 56), brassMat);
  rooftopArch.rotation.x = Math.PI / 2;
  rooftopArch.position.y = 1.28;
  const centerBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.8, 8), accentMat);
  centerBeacon.position.y = 0.78;
  const beaconCrown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), lanternMat);
  beaconCrown.position.y = 2.05;
  beaconCrown.layers.enable(1);
  beaconCrown.userData.chimeIndex = 0;
  beaconCrown.userData.label = 'Rooftop Beacon';
  rooftopGroup.add(rooftopArch, centerBeacon, beaconCrown);
  islandRoot.add(rooftopGroup);

  // ==============================================================
  // WORLD 3: BOTANICAL FLOATING SANCTUARY
  // ==============================================================
  const sanctuaryGroup = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 2.7, -0.25, Math.sin(a) * 2.7),
      new THREE.Vector3(Math.cos(a) * 1.9, 1.55, Math.sin(a) * 1.9),
      new THREE.Vector3(Math.cos(a + 0.5) * 0.65, 2.35, Math.sin(a + 0.5) * 0.65),
    ]);
    const vine = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 20, 0.055, 8, false), brassMat);
    const blossom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), crystalMat);
    blossom.position.set(Math.cos(a) * 1.9, 1.55, Math.sin(a) * 1.9);
    blossom.layers.enable(1);
    blossom.userData.chimeIndex = i + 3;
    blossom.userData.label = 'Crystal Blossom';
    sanctuaryGroup.add(vine, blossom);
  }
  const lotusCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 1), accentMat);
  lotusCore.position.y = 1.15;
  lotusCore.layers.enable(1);
  lotusCore.userData.chimeIndex = 1;
  lotusCore.userData.label = 'Sanctuary Heart';
  sanctuaryGroup.add(lotusCore);
  islandRoot.add(sanctuaryGroup);

  // ==============================================================
  // AUDIO-REACTIVE EQUALIZER HALO (32 Instanced Crystal Bars)
  // ==============================================================
  const EQ_COUNT = 32;
  const eqGeo = new THREE.BoxGeometry(0.11, 1, 0.11);
  const eqMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: getTheme(initial.theme).hexPrimary,
    emissiveIntensity: 0.7,
    roughness: 0.25,
    metalness: 0.6,
  });
  const eqMesh = new THREE.InstancedMesh(eqGeo, eqMat, EQ_COUNT);
  eqMesh.frustumCulled = false;
  islandRoot.add(eqMesh);

  // ==============================================================
  // INSTANCED STARFIELD & FLOATING SKY LANTERNS
  // ==============================================================
  const STAR_COUNT = 220;
  const starGeo = new THREE.OctahedronGeometry(0.06, 0);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xfff3d8 });
  const starInstanced = new THREE.InstancedMesh(starGeo, starMat, STAR_COUNT);
  const starPositions: { x: number; y: number; z: number; phase: number; scale: number }[] = [];
  for (let i = 0; i < STAR_COUNT; i++) {
    const r = 10 + Math.random() * 24;
    const theta = Math.random() * Math.PI * 2;
    const phi = (Math.random() - 0.35) * Math.PI * 0.72;
    const x = Math.cos(theta) * Math.cos(phi) * r;
    const y = Math.sin(phi) * r * 0.75 + 2.2;
    const z = Math.sin(theta) * Math.cos(phi) * r - 4;
    const sc = 0.55 + Math.random() * 1.15;
    starPositions.push({ x, y, z, phase: Math.random() * Math.PI * 2, scale: sc });
    _vec3.set(x, y, z);
    _scale.setScalar(sc);
    _quat.identity();
    _mat4.compose(_vec3, _quat, _scale);
    starInstanced.setMatrixAt(i, _mat4);
  }
  starInstanced.instanceMatrix.needsUpdate = true;
  starInstanced.computeBoundingSphere();
  scene.add(starInstanced);

  const LANTERN_COUNT = 28;
  const floatLanternGeo = new THREE.CylinderGeometry(0.14, 0.1, 0.26, 8);
  const floatLanternInst = new THREE.InstancedMesh(floatLanternGeo, lanternMat, LANTERN_COUNT);
  floatLanternInst.frustumCulled = false;
  const lanternSeeds = Array.from({ length: LANTERN_COUNT }, (_, i) => ({
    angle: (i / LANTERN_COUNT) * Math.PI * 2,
    radius: 4.4 + (i % 4) * 1.35,
    baseY: -0.4 + ((i * 37) % 60) * 0.08,
    speed: 0.12 + (i % 5) * 0.035,
    bobPhase: i * 0.9,
  }));
  scene.add(floatLanternInst);

  // ==============================================================
  // INTERACTIVE 3D SHOCKWAVE RING
  // ==============================================================
  const shockMat = new THREE.MeshBasicMaterial({
    color: getTheme(initial.theme).hexHighlight,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 48), shockMat);
  shockRing.rotation.x = -Math.PI / 2;
  shockRing.position.y = -0.2;
  islandRoot.add(shockRing);
  let shockProgress = 1;

  // ==============================================================
  // EASTER EGG: DISCO MIRROR-BALL DROP
  // ==============================================================
  const discoGroup = new THREE.Group();
  const discoRod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.5, 8), brassMat);
  discoRod.position.y = 2.25;
  const discoBall = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.78, 2),
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      metalness: 0.98,
      roughness: 0.05,
      flatShading: true,
      clearcoat: 1.0,
    })
  );
  const discoSpot = new THREE.PointLight(0xffd7a8, 0, 18, 1.5);
  discoGroup.add(discoRod, discoBall, discoSpot);
  discoGroup.position.set(0, 12, 0);
  discoGroup.visible = false;
  scene.add(discoGroup);

  // ==============================================================
  // STATE & STAGE CHOREOGRAPHY TARGETS
  // ==============================================================
  let activeWorld: WorldId = initial.world;
  let activeStage: StageId = initial.stage;
  let activeIntensity: IntensityId = initial.intensity;
  let darknessFactor = 0;
  let discoActive = false;
  let discoY = 12;
  let pointerTiltX = 0;
  let pointerTiltY = 0;
  let smoothTiltX = 0;
  let smoothTiltY = 0;
  let smoothBass = 0;
  let smoothMid = 0;
  let chimeFlash = 0;

  const camTargetPos = new THREE.Vector3(0, 3.2, 12.2);
  const camTargetLook = new THREE.Vector3(0, 0.4, 0);
  const currentLook = new THREE.Vector3(0, 0.4, 0);

  function syncWorldVisibility() {
    const isCloud = activeWorld === 'cloudland';
    cloudlandGroup.visible = isCloud;
    observatoryGroup.visible = activeWorld === 'observatory';
    rooftopGroup.visible = activeWorld === 'rooftop';
    sanctuaryGroup.visible = activeWorld === 'sanctuary';

    const w = getWorld(activeWorld);
    fogColor.setHex(w.fogHex);
    scene.background = fogColor;
    fog.color.setHex(w.fogHex);

    if (isCloud) {
      obsidianMat.color.setHex(0xffeaf2);
      obsidianMat.roughness = 0.58;
      obsidianMat.metalness = 0.05;
      slateMat.color.setHex(0xfff9fc);
      slateMat.roughness = 0.55;
      slateMat.metalness = 0.05;
      brassMat.color.setHex(0xf9d88b);
      starMat.color.setHex(0xffb7d5);
      lanternMat.color.setHex(0xfff5d8);
      lanternMat.emissive.setHex(0xffb5d8);
      lanternMat.emissiveIntensity = 0.85;
      contactPlane.material.opacity = 0.16;
      hemiLight.color.setHex(0xfff6fa);
      hemiLight.groundColor.setHex(0xeadcf8);
    } else {
      obsidianMat.color.setHex(0x151c2d);
      obsidianMat.roughness = 0.62;
      obsidianMat.metalness = 0.35;
      slateMat.color.setHex(0x202a42);
      slateMat.roughness = 0.74;
      slateMat.metalness = 0.18;
      brassMat.color.setHex(0xd4af6a);
      starMat.color.setHex(0xfff3d8);
      lanternMat.color.setHex(0xfff2d2);
      lanternMat.emissive.setHex(0xffc870);
      lanternMat.emissiveIntensity = 1.5;
      contactPlane.material.opacity = 0.55;
      hemiLight.color.setHex(0x9fc2ff);
      hemiLight.groundColor.setHex(0x1a141e);
    }
  }

  function syncStageCamera() {
    switch (activeStage) {
      case 'STAGE_0_CREATOR':
        camTargetPos.set(0, 3.0, 12.6);
        camTargetLook.set(0, 0.5, 0);
        break;
      case 'STAGE_1_BALLOONS':
        camTargetPos.set(0, 2.8, 13.5);
        camTargetLook.set(0, 0.6, 0);
        break;
      case 'MINIGAME_PINATA':
        camTargetPos.set(0, 2.5, 11.2);
        camTargetLook.set(0, 0.9, 0);
        break;
      case 'STAGE_2_CAKE':
        camTargetPos.set(0, 2.2, 10.6);
        camTargetLook.set(0, 0.85, 0);
        break;
      case 'STAGE_3_PULLCORD':
        camTargetPos.set(0, 1.5, 14.5);
        camTargetLook.set(0, 0.3, 0);
        break;
      case 'MINIGAME_LANTERNS':
        camTargetPos.set(0, 3.8, 12.4);
        camTargetLook.set(0, 1.4, 0);
        break;
      case 'STAGE_4_GIFT':
        camTargetPos.set(0, 2.6, 10.8);
        camTargetLook.set(0, 0.75, 0);
        break;
      case 'STAGE_4B_PLUSH':
        camTargetPos.set(0, 2.5, 11.4);
        camTargetLook.set(0, 0.85, 0);
        break;
      case 'STAGE_5_CARD':
        camTargetPos.set(0, 3.4, 12.6);
        camTargetLook.set(0, 1.1, 0);
        break;
    }
  }

  syncWorldVisibility();
  syncStageCamera();

  // Resize & Context Loss Safety
  function handleResize() {
    const w = Math.max(1, container.clientWidth || window.innerWidth);
    const h = Math.max(1, container.clientHeight || window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', handleResize);
  const resizeObserver =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => handleResize()) : null;
  resizeObserver?.observe(container);

  let contextLost = false;
  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
  };
  const onContextRestored = () => {
    contextLost = false;
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

  // Render Loop with mandatory Software WebGL fenceSync pacing
  let disposed = false;
  let frameId = 0;
  let lastTime = performance.now();
  let elapsed = 0;

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (st === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick() {
    if (disposed) return;
    const now = performance.now();
    const delta = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += delta;

    if (!contextLost) {
      const levels = SoundFX.getAudioLevels();
      smoothBass += (levels.bass - smoothBass) * 0.2;
      smoothMid += (levels.mid - smoothMid) * 0.18;
      chimeFlash = Math.max(0, chimeFlash - delta * 2.4);

      const intensityMul = getIntensitySpec(activeIntensity).particleMultiplier;
      const isBlackout = activeStage === 'STAGE_3_PULLCORD';
      const cakeDim = activeStage === 'STAGE_2_CAKE' ? darknessFactor * 0.72 : 0;
      const stageLightFactor = isBlackout ? 0.08 : 1 - cakeDim;

      const isCloud = activeWorld === 'cloudland';
      const baseHemi = isCloud ? 1.05 : 0.72;
      const baseKey = isCloud ? 1.55 : 1.85;

      keyLight.intensity = baseKey * stageLightFactor;
      hemiLight.intensity = baseHemi * stageLightFactor;
      rimLight.intensity = (1.15 + smoothMid * 0.6 * intensityMul) * stageLightFactor;
      coreGlowLight.intensity =
        ((isCloud ? 1.4 : 2.2) + smoothBass * 1.6 * intensityMul + chimeFlash * 1.8) * stageLightFactor;
      fog.density = isBlackout ? 0.095 : isCloud ? 0.022 : 0.036;

      // Smooth pointer tilt
      smoothTiltX = THREE.MathUtils.damp(smoothTiltX, pointerTiltX, 4.5, delta);
      smoothTiltY = THREE.MathUtils.damp(smoothTiltY, pointerTiltY, 4.5, delta);
      islandRoot.rotation.y = smoothTiltX * 0.22 + Math.sin(elapsed * 0.28) * 0.06;
      islandRoot.rotation.x = smoothTiltY * 0.11;
      islandRoot.position.y = Math.sin(elapsed * 0.75) * 0.14;

      // World animations
      if (cloudlandGroup.visible) {
        const hopA = Math.abs(Math.sin(elapsed * 2.2)) * (0.12 + smoothBass * 0.22 + chimeFlash * 0.2);
        const hopB = Math.abs(Math.sin(elapsed * 2.2 + 1.2)) * (0.12 + smoothBass * 0.22 + chimeFlash * 0.2);
        bunnyGroup.position.y = -0.1 + hopA;
        bunnyGroup.rotation.z = Math.sin(elapsed * 2.4) * 0.08;
        bearGroup.position.y = -0.1 + hopB;
        bearGroup.rotation.z = -Math.sin(elapsed * 2.4) * 0.08;
        cloudStars.forEach((sc, idx) => {
          sc.rotation.y += delta * (0.85 + idx * 0.18);
          sc.position.y = cloudStarCoords[idx][1] + Math.sin(elapsed * 1.7 + idx * 1.3) * 0.14;
          sc.scale.setScalar(1 + smoothBass * 0.18 + chimeFlash * 0.22);
        });
      } else if (observatoryGroup.visible) {
        astroOuter.rotation.x = elapsed * 0.24;
        astroOuter.rotation.y = elapsed * 0.32;
        astroMid.rotation.y = -elapsed * 0.42;
        astroMid.rotation.z = elapsed * 0.26;
        astroInner.rotation.x = -elapsed * 0.55;
        astroCore.rotation.y += delta * (0.9 + smoothBass * 2.2);
        const coreScale = 1 + smoothBass * 0.22 * intensityMul + chimeFlash * 0.25;
        astroCore.scale.setScalar(coreScale);
      } else if (rooftopGroup.visible) {
        beaconCrown.rotation.y += delta * (0.7 + smoothMid * 1.5);
        beaconCrown.position.y = 2.05 + Math.sin(elapsed * 1.6) * 0.1 + smoothBass * 0.16;
      } else if (sanctuaryGroup.visible) {
        lotusCore.rotation.y += delta * 0.55;
        lotusCore.rotation.z = Math.sin(elapsed * 0.8) * 0.22;
        lotusCore.scale.setScalar(1 + smoothBass * 0.18 * intensityMul);
      }

      // Equalizer halo bars around plinth
      for (let i = 0; i < EQ_COUNT; i++) {
        const angle = (i / EQ_COUNT) * Math.PI * 2;
        const wave = 0.5 + 0.5 * Math.sin(elapsed * 3.4 + i * 0.55);
        const band = i % 3 === 0 ? levels.bass : i % 3 === 1 ? levels.mid : levels.high;
        const barH = Math.max(0.14, (0.18 + band * 1.35 * intensityMul + wave * 0.14) * stageLightFactor);
        const rad = 3.68;
        _vec3.set(Math.cos(angle) * rad, -0.3 + barH * 0.5, Math.sin(angle) * rad);
        _euler.set(0, -angle, 0);
        _quat.setFromEuler(_euler);
        _scale.set(1, barH, 1);
        _mat4.compose(_vec3, _quat, _scale);
        eqMesh.setMatrixAt(i, _mat4);
      }
      eqMesh.instanceMatrix.needsUpdate = true;

      // Floating lanterns
      for (let i = 0; i < LANTERN_COUNT; i++) {
        const l = lanternSeeds[i];
        const a = l.angle + elapsed * l.speed;
        const y = l.baseY + Math.sin(elapsed * 0.9 + l.bobPhase) * 0.55 + smoothBass * 0.25;
        _vec3.set(Math.cos(a) * l.radius, y, Math.sin(a) * l.radius);
        _quat.identity();
        const sc = (0.7 + 0.3 * Math.sin(elapsed * 1.4 + l.bobPhase)) * (isBlackout ? 0.35 : 1);
        _scale.setScalar(sc);
        _mat4.compose(_vec3, _quat, _scale);
        floatLanternInst.setMatrixAt(i, _mat4);
      }
      floatLanternInst.instanceMatrix.needsUpdate = true;

      // Shockwave ring expansion
      if (shockProgress < 1) {
        shockProgress = Math.min(1, shockProgress + delta * 1.5);
        const rScale = 1 + shockProgress * 7.5;
        shockRing.scale.setScalar(rScale);
        shockMat.opacity = (1 - shockProgress) * 0.72 * stageLightFactor;
      } else {
        shockMat.opacity = 0;
      }

      // Disco Ball Easter Egg
      const discoTargetY = discoActive ? 4.2 : 12.0;
      discoY = THREE.MathUtils.damp(discoY, discoTargetY, 4.2, delta);
      discoGroup.visible = discoActive || discoY < 11.4;
      if (discoGroup.visible) {
        discoGroup.position.y = discoY;
        discoBall.rotation.y += delta * 1.35;
        discoSpot.intensity = discoActive ? 3.5 + smoothBass * 2.5 : 0;
        const hue = (elapsed * 0.22) % 1;
        discoSpot.color.setHSL(hue, 0.85, 0.65);
      }

      // Smooth damped camera tracking
      _vec3.set(
        camTargetPos.x + smoothTiltX * 0.9,
        camTargetPos.y - smoothTiltY * 0.45,
        camTargetPos.z
      );
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _vec3.x, 3.8, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _vec3.y, 3.8, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _vec3.z, 3.8, delta);
      currentLook.x = THREE.MathUtils.damp(currentLook.x, camTargetLook.x, 4.2, delta);
      currentLook.y = THREE.MathUtils.damp(currentLook.y, camTargetLook.y, 4.2, delta);
      currentLook.z = THREE.MathUtils.damp(currentLook.z, camTargetLook.z, 4.2, delta);
      camera.lookAt(currentLook);

      renderer.render(scene, camera);
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  tick();

  return {
    setTheme(themeId: ThemeId) {
      const theme = getTheme(themeId);
      accentMat.color.setHex(theme.hexPrimary);
      accentMat.emissive.setHex(theme.hexDeep);
      crystalMat.color.setHex(theme.hexHighlight);
      crystalMat.emissive.setHex(theme.hexPrimary);
      eqMat.emissive.setHex(theme.hexPrimary);
      rimLight.color.setHex(theme.hexPrimary);
      shockMat.color.setHex(theme.hexHighlight);
    },
    setWorld(worldId: WorldId) {
      activeWorld = worldId;
      syncWorldVisibility();
    },
    setStage(stage: StageId) {
      activeStage = stage;
      syncStageCamera();
    },
    setIntensity(intensity: IntensityId) {
      activeIntensity = intensity;
    },
    setDarknessFactor(factor: number) {
      darknessFactor = Math.max(0, Math.min(1, factor));
    },
    pulseShockwave(strength = 1) {
      shockProgress = Math.max(0, 0.25 - strength * 0.2);
      chimeFlash = Math.min(1, chimeFlash + 0.55 * strength);
    },
    toggleDiscoBall(forceState?: boolean) {
      discoActive = typeof forceState === 'boolean' ? forceState : !discoActive;
      return discoActive;
    },
    setPointerTilt(nx: number, ny: number) {
      pointerTiltX = Math.max(-1, Math.min(1, nx));
      pointerTiltY = Math.max(-1, Math.min(1, ny));
    },
    raycastClick(clientX: number, clientY: number) {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(islandRoot.children, true);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        const idx = typeof hitObj.userData.chimeIndex === 'number' ? hitObj.userData.chimeIndex : 0;
        SoundFX.noteByIndex(idx);
        shockProgress = 0;
        chimeFlash = 1;
        if (onChimeHit && hitObj.userData.label) {
          onChimeHit(String(hitObj.userData.label));
        }
        return true;
      }
      return false;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
      envTex.dispose();
      contactTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
