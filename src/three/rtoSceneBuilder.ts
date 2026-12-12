import * as THREE from 'three';

export interface BuiltVehicleModel {
  root: THREE.Group;
  wheels: THREE.Object3D[];
  floatingAccents: THREE.Object3D[];
}

/**
 * Generates a razor-sharp Indian HSRP MH-13 Solapur licence plate CanvasTexture.
 */
function createPlateTexture(
  plateText: string,
  commercialYellow: boolean,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = commercialYellow ? '#d8b774' : '#f8fafc';
  ctx.fillRect(0, 0, 512, 128);

  // Outer obsidian border
  ctx.strokeStyle = '#0b0d10';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 120);

  // Electric-navy IND left strip
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(8, 8, 66, 112);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('IND', 41, 82);

  // Champagne chakra circle accent
  ctx.strokeStyle = '#c6a878';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(41, 40, 14, 0, Math.PI * 2);
  ctx.stroke();

  // Registration text
  ctx.fillStyle = '#0b0d10';
  ctx.font = '900 58px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plateText, 290, 68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp Obsidian & Champagne Gold luxury Smart Driving Licence Card texture.
 */
function createSmartLicenceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  // Obsidian-to-Midnight Navy metallic gradient base
  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  grad.addColorStop(0, '#0f131b');
  grad.addColorStop(0.55, '#162033');
  grad.addColorStop(1, '#0b0d10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  // Subtle diagonal champagne sheen band
  ctx.fillStyle = 'rgba(198, 168, 120, 0.08)';
  ctx.beginPath();
  ctx.moveTo(280, 0);
  ctx.lineTo(440, 0);
  ctx.lineTo(260, 320);
  ctx.lineTo(120, 320);
  ctx.closePath();
  ctx.fill();

  // Precision hairline border
  ctx.strokeStyle = 'rgba(198, 168, 120, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 304);

  // Header band
  ctx.fillStyle = '#111827';
  ctx.fillRect(10, 10, 492, 66);
  ctx.fillStyle = '#c6a878';
  ctx.fillRect(10, 74, 492, 3);
  ctx.fillStyle = '#648cff';
  ctx.fillRect(10, 77, 170, 2);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('MAHARASHTRA RTO · MH-13', 28, 38);
  ctx.fillStyle = '#c6a878';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('SMART DRIVING LICENCE · SOLAPUR', 28, 60);

  // Brushed Champagne Gold EMV chip
  const chipGrad = ctx.createLinearGradient(32, 108, 110, 166);
  chipGrad.addColorStop(0, '#e3cb9d');
  chipGrad.addColorStop(0.5, '#c6a878');
  chipGrad.addColorStop(1, '#9c7f4f');
  ctx.fillStyle = chipGrad;
  ctx.fillRect(32, 108, 78, 56);
  ctx.strokeStyle = '#5c4828';
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 108, 78, 56);
  ctx.beginPath();
  ctx.moveTo(58, 108);
  ctx.lineTo(58, 164);
  ctx.moveTo(84, 108);
  ctx.lineTo(84, 164);
  ctx.moveTo(32, 136);
  ctx.lineTo(110, 136);
  ctx.stroke();

  // Crisp platinum & pure white data typography
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('MH13 2026 0093091', 132, 132);

  ctx.fillStyle = '#a9c7e8';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('CLASS: MCWG · LMV · TRANS', 132, 162);

  ctx.fillStyle = '#c6a878';
  ctx.font = '900 20px sans-serif';
  ctx.fillText('VIRAJ ONLINE SERVICES', 32, 222);
  ctx.fillStyle = '#c7cbd1';
  ctx.font = '600 15px sans-serif';
  ctx.fillText('New RTO Gate No. 1, Vijapur Rd, Solapur', 32, 248);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('Mo: 9309177810 · 7775077050', 32, 280);

  // Right MH-13 emblem ring
  ctx.strokeStyle = '#c6a878';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(434, 232, 40, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 19px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('MH-13', 434, 238);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a refined Midnight Navy & Champagne Gold cargo livery for the Heavy Commercial Truck.
 */
function createCargoPanelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#111827');
  grad.addColorStop(1, '#0b0f18');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Precision architectural vertical ribs
  ctx.fillStyle = 'rgba(199, 203, 209, 0.05)';
  for (let x = 16; x < 512; x += 32) {
    ctx.fillRect(x, 0, 8, 256);
  }

  // Champagne Gold & Electric Blue precision trim bands
  ctx.fillStyle = '#1c2434';
  ctx.fillRect(0, 186, 512, 40);
  ctx.fillStyle = '#c6a878';
  ctx.fillRect(0, 184, 512, 4);
  ctx.fillStyle = '#648cff';
  ctx.fillRect(0, 226, 512, 5);

  ctx.fillStyle = '#c6a878';
  ctx.font = '900 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VIRAJ RTO SOLAPUR', 256, 98);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 23px sans-serif';
  ctx.fillText('HEAVY LICENCE · PERMIT · FITNESS', 256, 146);

  ctx.fillStyle = '#c7cbd1';
  ctx.font = 'bold 21px monospace';
  ctx.fillText('9309177810  ·  MH-13', 256, 213);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft radial contact-shadow texture so grounded models never float.
 */
function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(3, 5, 9, 0.84)');
  grad.addColorStop(0.55, 'rgba(3, 5, 9, 0.42)');
  grad.addColorStop(1, 'rgba(3, 5, 9, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft luminous radial sprite texture for ambient luxury studio particles.
 */
function createParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(248, 250, 252, 1)');
  grad.addColorStop(0.35, 'rgba(198, 168, 120, 0.55)');
  grad.addColorStop(1, 'rgba(11, 13, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a sophisticated drifting 3D particle atmosphere in Champagne Gold & Muted Ice Blue.
 */
export function buildAmbientParticles(): THREE.Points {
  const count = 180;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  const gold = new THREE.Color(0xc6a878);
  const ice = new THREE.Color(0xa9c7e8);
  const silver = new THREE.Color(0xc7cbd1);

  for (let i = 0; i < count; i++) {
    // Distribute around a wide cylindrical studio volume outside the center car core
    const angle = (i / count) * Math.PI * 2 * 5.3 + (i % 7) * 0.41;
    const radius = 2.9 + ((i * 37) % 100) / 100 * 5.2;
    const y = 0.25 + ((i * 53) % 100) / 100 * 3.9;

    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(angle) * radius;

    const c = i % 3 === 0 ? gold : i % 3 === 1 ? ice : silver;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.085,
    map: createParticleTexture(),
    vertexColors: true,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return points;
}

/**
 * Builds a reusable composite wheel (tire + platinum alloy rim + spokes + champagne center cap).
 */
function createWheel(
  radius: number,
  width: number,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  accentMat: THREE.Material,
  hubAccentMat?: THREE.Material,
): THREE.Group {
  const wheel = new THREE.Group();

  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 28);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  wheel.add(tire);

  const rimGeo = new THREE.CylinderGeometry(radius * 0.64, radius * 0.64, width + 0.015, 24);
  rimGeo.rotateZ(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, rimMat);
  wheel.add(rim);

  // Precision multi-spoke alloy geometry
  const spokeGeo = new THREE.BoxGeometry(width + 0.024, radius * 1.08, radius * 0.14);
  const spoke1 = new THREE.Mesh(spokeGeo, accentMat);
  const spoke2 = new THREE.Mesh(spokeGeo, accentMat);
  spoke2.rotation.x = Math.PI / 3;
  const spoke3 = new THREE.Mesh(spokeGeo, accentMat);
  spoke3.rotation.x = (2 * Math.PI) / 3;
  wheel.add(spoke1, spoke2, spoke3);

  const hubGeo = new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, width + 0.036, 16);
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, hubAccentMat ?? accentMat);
  wheel.add(hub);

  return wheel;
}

/**
 * Creates the machined Obsidian Titanium studio turntable plinth with Champagne Gold & Electric Blue rings
 * plus 48 instanced precision horological bezel markers.
 */
export function buildStudioTurntable(isSoftwareGl: boolean): {
  group: THREE.Group;
  outerRing: THREE.Mesh;
} {
  const group = new THREE.Group();

  // Main brushed Obsidian Titanium plinth (top sits at y = 0)
  const plinthGeo = new THREE.CylinderGeometry(2.88, 3.12, 0.24, 72);
  const plinthMat = new THREE.MeshPhysicalMaterial({
    color: 0x11151d,
    metalness: 0.84,
    roughness: 0.28,
    clearcoat: 0.4,
    clearcoatRoughness: 0.22,
  });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = -0.12;
  plinth.receiveShadow = !isSoftwareGl;
  group.add(plinth);

  // Inner satin Midnight Navy top inlay (offset +0.008 to prevent z-fighting)
  const inlayGeo = new THREE.CylinderGeometry(2.58, 2.58, 0.016, 72);
  const inlayMat = new THREE.MeshPhysicalMaterial({
    color: 0x141b28,
    metalness: 0.68,
    roughness: 0.2,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  const inlay = new THREE.Mesh(inlayGeo, inlayMat);
  inlay.position.y = 0.008;
  inlay.receiveShadow = !isSoftwareGl;
  group.add(inlay);

  // Precision Soft Champagne Gold primary ring
  const ringGeo = new THREE.TorusGeometry(2.68, 0.024, 16, 112);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xc6a878,
    emissive: 0x8f7145,
    emissiveIntensity: 0.42,
    metalness: 0.88,
    roughness: 0.18,
  });
  const outerRing = new THREE.Mesh(ringGeo, ringMat);
  outerRing.position.y = 0.022;
  group.add(outerRing);

  // Electric Blue subtle perimeter accent ring
  const blueRingGeo = new THREE.TorusGeometry(2.98, 0.016, 14, 112);
  blueRingGeo.rotateX(Math.PI / 2);
  const blueRingMat = new THREE.MeshStandardMaterial({
    color: 0x648cff,
    emissive: 0x3b67e6,
    emissiveIntensity: 0.55,
    metalness: 0.72,
    roughness: 0.22,
  });
  const blueRing = new THREE.Mesh(blueRingGeo, blueRingMat);
  blueRing.position.y = -0.025;
  group.add(blueRing);

  // 48 Instanced horological micro-markers around the bezel (1 draw call!)
  const tickCount = 48;
  const tickGeo = new THREE.BoxGeometry(0.018, 0.012, 0.095);
  const tickMat = new THREE.MeshStandardMaterial({
    color: 0xc7cbd1,
    metalness: 0.9,
    roughness: 0.2,
  });
  const ticks = new THREE.InstancedMesh(tickGeo, tickMat, tickCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < tickCount; i++) {
    const theta = (i / tickCount) * Math.PI * 2;
    const isMajor = i % 4 === 0;
    dummy.position.set(Math.sin(theta) * 2.8, 0.016, Math.cos(theta) * 2.8);
    dummy.rotation.set(0, theta, 0);
    dummy.scale.set(isMajor ? 1.4 : 0.8, 1, isMajor ? 1.45 : 0.75);
    dummy.updateMatrix();
    ticks.setMatrixAt(i, dummy.matrix);
  }
  ticks.instanceMatrix.needsUpdate = true;
  ticks.computeBoundingSphere();
  group.add(ticks);

  // Grounded radial contact shadow disc sitting cleanly above top surface (y = 0.022)
  const shadowGeo = new THREE.CircleGeometry(2.28, 48);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.position.y = 0.022;
  group.add(shadowDisc);

  return { group, outerRing };
}

/**
 * Model 1: Executive Midnight Sapphire 4-Wheeler + Orbiting Champagne & Obsidian Smart Driving Licence Card.
 */
export function buildFourWheelerAndDLModel(maxAnisotropy: number): BuiltVehicleModel {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const floatingAccents: THREE.Object3D[] = [];

  const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: 0x1b2d4e,
    metalness: 0.82,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const darkTrim = new THREE.MeshStandardMaterial({
    color: 0x161a22,
    metalness: 0.28,
    roughness: 0.76,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x090d14,
    metalness: 0.2,
    roughness: 0.06,
    clearcoat: 1.0,
  });
  const platinumMat = new THREE.MeshStandardMaterial({
    color: 0xc7cbd1,
    metalness: 0.94,
    roughness: 0.16,
  });
  const champagneMat = new THREE.MeshStandardMaterial({
    color: 0xc6a878,
    metalness: 0.88,
    roughness: 0.2,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111317,
    metalness: 0.05,
    roughness: 0.9,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xa9c7e8,
    emissiveIntensity: 1.55,
    roughness: 0.12,
  });
  const drlMat = new THREE.MeshStandardMaterial({
    color: 0x648cff,
    emissive: 0x648cff,
    emissiveIntensity: 1.35,
    roughness: 0.15,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0xbe123c,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });

  const carGroup = new THREE.Group();
  carGroup.position.set(-0.22, 0.02, 0);

  // 1. Sculpted beveled lower chassis
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.56, 0.32);
  hullShape.lineTo(1.54, 0.32);
  hullShape.quadraticCurveTo(1.68, 0.39, 1.63, 0.68);
  hullShape.lineTo(1.1, 0.88);
  hullShape.lineTo(-1.42, 0.88);
  hullShape.quadraticCurveTo(-1.64, 0.78, -1.61, 0.44);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 1.32,
    bevelEnabled: true,
    bevelThickness: 0.075,
    bevelSize: 0.052,
    bevelSegments: 4,
  });
  hullGeo.translate(0, 0, -0.66);
  const hull = new THREE.Mesh(hullGeo, bodyPaint);
  hull.castShadow = true;
  carGroup.add(hull);

  // 2. Sculpted cabin greenhouse
  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(-1.05, 0.86);
  cabinShape.lineTo(0.84, 0.86);
  cabinShape.lineTo(0.46, 1.34);
  cabinShape.lineTo(-0.76, 1.34);
  cabinShape.closePath();

  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: 1.14,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
  cabinGeo.translate(0, 0, -0.57);
  const cabin = new THREE.Mesh(cabinGeo, bodyPaint);
  cabin.castShadow = true;
  carGroup.add(cabin);

  // 3. Tinted obsidian glasshouse
  const windowBand = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.36, 1.24), glassMat);
  windowBand.position.set(-0.12, 1.09, 0);
  carGroup.add(windowBand);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.38, 1.14), glassMat);
  windshield.position.set(0.62, 1.09, 0);
  windshield.rotation.z = -0.68;
  carGroup.add(windshield);

  // 4. Lower matte rocker trim & champagne sill accent
  const lowerTrim = new THREE.Mesh(new THREE.BoxGeometry(3.36, 0.14, 1.44), darkTrim);
  lowerTrim.position.set(0, 0.3, 0);
  carGroup.add(lowerTrim);

  // 5. Machined Platinum front grille with subtle electric-blue light bar
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.72), platinumMat);
  grille.position.set(1.67, 0.56, 0);
  carGroup.add(grille);

  const frontDrlBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.032, 1.22), drlMat);
  frontDrlBar.position.set(1.66, 0.71, 0);
  carGroup.add(frontDrlBar);

  // 6. Twin LED Headlights, Taillights, Mirrors & Platinum Roof Rails
  for (const zSign of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.26), headlightMat);
    hl.position.set(1.65, 0.62, zSign * 0.48);
    carGroup.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.36), taillightMat);
    tl.position.set(-1.63, 0.68, zSign * 0.44);
    carGroup.add(tl);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.18), bodyPaint);
    mirror.position.set(0.42, 0.96, zSign * 0.74);
    carGroup.add(mirror);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.038, 0.048), champagneMat);
    rail.position.set(-0.16, 1.42, zSign * 0.46);
    carGroup.add(rail);
  }

  // 7. Crisp MH-13 Front & Rear HSRP Number Plates
  const plateTex = createPlateTexture('MH 13 V 9309', false, maxAnisotropy);
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: plateTex,
    roughness: 0.3,
    metalness: 0.1,
  });
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.12), plateMat);
  frontPlate.position.set(1.7, 0.39, 0);
  frontPlate.rotation.y = Math.PI / 2;
  carGroup.add(frontPlate);

  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.12), plateMat);
  rearPlate.position.set(-1.69, 0.46, 0);
  rearPlate.rotation.y = -Math.PI / 2;
  carGroup.add(rearPlate);

  // 8. 4 Grounded Luxury Alloy Wheels (radius 0.34 -> center y = 0.34)
  const wheelCoords: [number, number][] = [
    [1.02, 0.71],
    [1.02, -0.71],
    [-1.02, 0.71],
    [-1.02, -0.71],
  ];
  for (const [wx, wz] of wheelCoords) {
    const w = createWheel(0.34, 0.22, tireMat, platinumMat, darkTrim, champagneMat);
    w.position.set(wx, 0.34, wz);
    w.rotation.y = Math.PI / 2;
    carGroup.add(w);
    wheels.push(w);
  }

  root.add(carGroup);

  // 9. Orbiting Obsidian & Champagne Gold Smart Driving Licence Card
  const dlCardGroup = new THREE.Group();
  const dlTex = createSmartLicenceTexture(maxAnisotropy);
  const dlFrontMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: dlTex,
    roughness: 0.32,
    metalness: 0.18,
  });
  const dlEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xc6a878,
    metalness: 0.92,
    roughness: 0.16,
  });
  const dlBackMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    metalness: 0.5,
    roughness: 0.3,
  });
  const dlMesh = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.62, 0.03), [
    dlEdgeMat,
    dlEdgeMat,
    dlEdgeMat,
    dlEdgeMat,
    dlFrontMat,
    dlBackMat,
  ]);
  dlMesh.castShadow = true;
  dlCardGroup.add(dlMesh);
  dlCardGroup.position.set(1.22, 1.58, -0.45);
  dlCardGroup.rotation.y = -0.25;
  root.add(dlCardGroup);
  floatingAccents.push(dlCardGroup);

  return { root, wheels, floatingAccents };
}

/**
 * Model 2: Satin Champagne Gold & Midnight Navy Heavy Commercial Truck / Eicher (MH-13 Transport).
 */
export function buildHeavyTruckModel(maxAnisotropy: number): BuiltVehicleModel {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const floatingAccents: THREE.Object3D[] = [];

  const cabChampagne = new THREE.MeshPhysicalMaterial({
    color: 0xc6a878,
    metalness: 0.62,
    roughness: 0.24,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x1a1f28,
    metalness: 0.55,
    roughness: 0.58,
  });
  const cargoNavy = new THREE.MeshStandardMaterial({
    color: 0x111827,
    metalness: 0.42,
    roughness: 0.38,
  });
  const platinumMat = new THREE.MeshStandardMaterial({
    color: 0xc7cbd1,
    metalness: 0.94,
    roughness: 0.16,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x090d14,
    metalness: 0.2,
    roughness: 0.08,
    clearcoat: 1.0,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111317,
    metalness: 0.05,
    roughness: 0.9,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xa9c7e8,
    emissiveIntensity: 1.5,
  });

  const truckGroup = new THREE.Group();
  truckGroup.position.y = 0.02;

  // 1. Heavy steel chassis rails
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.18, 1.18), chassisMat);
  chassis.position.set(0, 0.48, 0);
  chassis.castShadow = true;
  truckGroup.add(chassis);

  // 2. Forward-control executive Champagne Gold cab
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.38, 1.38), cabChampagne);
  cab.position.set(1.32, 1.24, 0);
  cab.castShadow = true;
  truckGroup.add(cab);

  // 3. Cab windshield + side glass + graphite aerodynamic fairing
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 1.24), glassMat);
  windshield.position.set(1.86, 1.48, 0);
  truckGroup.add(windshield);

  const sideWindows = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 1.41), glassMat);
  sideWindows.position.set(1.36, 1.48, 0);
  truckGroup.add(sideWindows);

  const roofFairing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.72, 1.22, 4),
    new THREE.MeshPhysicalMaterial({
      color: 0x242830,
      roughness: 0.26,
      metalness: 0.72,
      clearcoat: 0.65,
    }),
  );
  roofFairing.rotation.y = Math.PI / 4;
  roofFairing.scale.set(0.72, 0.35, 1.08);
  roofFairing.position.set(1.25, 2.06, 0);
  truckGroup.add(roofFairing);

  // 4. Platinum front bumper + grille + LED headlights
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 1.48), platinumMat);
  bumper.position.set(1.92, 0.62, 0);
  truckGroup.add(bumper);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.96), chassisMat);
  grille.position.set(1.89, 0.96, 0);
  truckGroup.add(grille);

  for (const zSign of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 16), headlightMat);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(1.92, 0.86, zSign * 0.52);
    truckGroup.add(hl);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.12), chassisMat);
    mirror.position.set(1.66, 1.46, zSign * 0.82);
    truckGroup.add(mirror);
  }

  // 5. Midnight Navy & Champagne cargo container box
  const cargoTex = createCargoPanelTexture(maxAnisotropy);
  const cargoSideMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: cargoTex,
    roughness: 0.34,
    metalness: 0.24,
  });
  const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.62, 1.62, 1.46), [
    cargoNavy,
    cargoNavy,
    cargoNavy,
    chassisMat,
    cargoSideMat,
    cargoSideMat,
  ]);
  cargo.position.set(-0.66, 1.42, 0);
  cargo.castShadow = true;
  truckGroup.add(cargo);

  // 6. Platinum exhaust stack & fuel cylinder
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.65, 12), platinumMat);
  exhaust.position.set(0.7, 1.35, -0.74);
  truckGroup.add(exhaust);

  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.72, 16), platinumMat);
  tank.rotation.z = Math.PI / 2;
  tank.position.set(0.22, 0.45, 0.68);
  truckGroup.add(tank);

  // 7. Commercial MH-13 HSRP Plate
  const yellowPlateTex = createPlateTexture('MH 13 T 7750', true, maxAnisotropy);
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: yellowPlateTex,
    roughness: 0.3,
  });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.14), plateMat);
  plate.position.set(2.02, 0.62, 0);
  plate.rotation.y = Math.PI / 2;
  truckGroup.add(plate);

  // 8. 6 Heavy-Duty Truck Wheels (radius 0.4 -> center y = 0.4)
  const wheelCoords: [number, number][] = [
    [1.36, 0.72],
    [1.36, -0.72],
    [-0.56, 0.72],
    [-0.56, -0.72],
    [-1.44, 0.72],
    [-1.44, -0.72],
  ];
  for (const [wx, wz] of wheelCoords) {
    const w = createWheel(0.4, 0.25, tireMat, platinumMat, chassisMat, cabChampagne);
    w.position.set(wx, 0.4, wz);
    w.rotation.y = Math.PI / 2;
    truckGroup.add(w);
    wheels.push(w);
  }

  root.add(truckGroup);
  return { root, wheels, floatingAccents };
}

/**
 * Model 3: Electric Blue & Champagne Gold Two-Wheeler Motorcycle (MH-13 MCWG).
 */
export function buildTwoWheelerModel(maxAnisotropy: number): BuiltVehicleModel {
  const root = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const floatingAccents: THREE.Object3D[] = [];

  const electricPaint = new THREE.MeshPhysicalMaterial({
    color: 0x3b67d6,
    metalness: 0.72,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const champagneAccent = new THREE.MeshStandardMaterial({
    color: 0xc6a878,
    metalness: 0.88,
    roughness: 0.2,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color: 0x181c24,
    metalness: 0.08,
    roughness: 0.86,
  });
  const platinumMat = new THREE.MeshStandardMaterial({
    color: 0xc7cbd1,
    metalness: 0.94,
    roughness: 0.16,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111317,
    metalness: 0.05,
    roughness: 0.9,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xa9c7e8,
    emissiveIntensity: 1.65,
  });

  const bikeGroup = new THREE.Group();
  bikeGroup.position.y = 0.02;

  // 1. Front & Rear Wheels (radius 0.44 -> center y = 0.44)
  for (const wx of [1.02, -0.96]) {
    const w = createWheel(0.44, 0.18, tireMat, platinumMat, seatMat, champagneAccent);
    w.position.set(wx, 0.44, 0);
    w.rotation.y = Math.PI / 2;
    bikeGroup.add(w);
    wheels.push(w);
  }

  // 2. Brushed Platinum engine block
  const engine = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.5, 0.34), platinumMat);
  engine.position.set(0.04, 0.54, 0);
  engine.castShadow = true;
  bikeGroup.add(engine);

  // 3. Sculpted Electric Blue fuel tank + Champagne Gold racing stripe
  const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.48, 12, 20), electricPaint);
  tank.rotation.z = Math.PI / 2 - 0.16;
  tank.scale.set(1.0, 1.0, 0.95);
  tank.position.set(0.26, 1.02, 0);
  tank.castShadow = true;
  bikeGroup.add(tank);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.048, 0.46), champagneAccent);
  stripe.position.set(0.26, 1.06, 0);
  stripe.rotation.z = -0.14;
  bikeGroup.add(stripe);

  // 4. Tail cowl & matte ergonomic seat
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.34), seatMat);
  seat.position.set(-0.56, 0.94, 0);
  seat.rotation.z = 0.08;
  seat.castShadow = true;
  bikeGroup.add(seat);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.28), electricPaint);
  tail.position.set(-0.98, 0.96, 0);
  tail.rotation.z = 0.22;
  bikeGroup.add(tail);

  // 5. Inverted Champagne Gold telescopic front forks
  for (const zSign of [-1, 1]) {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.96, 12), champagneAccent);
    fork.position.set(0.84, 0.84, zSign * 0.14);
    fork.rotation.z = 0.34;
    bikeGroup.add(fork);
  }

  // 6. Handlebars, visor & LED projector headlamp
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.86, 12), platinumMat);
  handlebar.rotation.x = Math.PI / 2;
  handlebar.position.set(0.64, 1.32, 0);
  bikeGroup.add(handlebar);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.32), electricPaint);
  visor.position.set(0.86, 1.18, 0);
  visor.rotation.z = -0.35;
  bikeGroup.add(visor);

  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 20), headlightMat);
  lamp.rotation.z = Math.PI / 2;
  lamp.position.set(0.98, 1.12, 0);
  bikeGroup.add(lamp);

  // 7. Brushed Platinum exhaust muffler
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 1.05, 14), platinumMat);
  muffler.rotation.z = Math.PI / 2 - 0.22;
  muffler.position.set(-0.48, 0.48, 0.24);
  bikeGroup.add(muffler);

  // 8. Rear MH-13 plate
  const plateTex = createPlateTexture('MH 13 B 7810', false, maxAnisotropy);
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: plateTex,
    roughness: 0.3,
  });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.11), plateMat);
  plate.position.set(-1.34, 0.82, 0);
  plate.rotation.y = -Math.PI / 2;
  plate.rotation.x = -0.25;
  bikeGroup.add(plate);

  root.add(bikeGroup);
  return { root, wheels, floatingAccents };
}

/**
 * Cleanly disposes all geometries, materials, and textures inside a Three.js Object3D tree.
 */
export function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const renderable = child as THREE.Mesh | THREE.Points;
    if ((renderable as THREE.Mesh).isMesh || (renderable as THREE.Points).isPoints) {
      renderable.geometry?.dispose();
      const mats = Array.isArray(renderable.material)
        ? renderable.material
        : [renderable.material];
      for (const m of mats) {
        if (!m) continue;
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.normalMap?.dispose();
        std.roughnessMap?.dispose();
        m.dispose();
      }
    }
  });
}
