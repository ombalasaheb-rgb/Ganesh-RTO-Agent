import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  computeCinematicOrbit,
  expDamp,
  type ShowcaseModelId,
} from '../three/rtoSceneLogic.ts';
import {
  buildFourWheelerAndDLModel,
  buildHeavyTruckModel,
  buildTwoWheelerModel,
  disposeObject3D,
  type BuiltVehicleModel,
} from '../three/rtoSceneBuilder.ts';

interface CinematicBackdrop3DProps {
  activeModel: ShowcaseModelId;
  /** When false (e.g., on Form Wizard / Admin / Track), hides the center sculpture while keeping the calm dark wave shader & sparks */
  showSculpture: boolean;
  /** Pixel height of the 4-chapter cinematic scroll stage (0..1 orbit range) */
  storyScrollHeightRatio?: number;
}

interface SparkParticleState {
  speedX: number;
  speedY: number;
  speedZ: number;
  swaySpeed: number;
  swayRadius: number;
  phase: number;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = String(
      dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    );
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return true;
  }
}

function createSparkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.25, 'rgba(255, 255, 255, 0.85)');
  gradient.addColorStop(0.6, 'rgba(255, 255, 255, 0.3)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 16, 16);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Elevates primary metallic body panels to the signature semi-polished molten satin-bronze finish
 * (roughness 0.42, metalness 0.92) while preserving crisp HSRP number plates, Smart DL cards,
 * truck livery textures, tires, glass, and glowing headlights.
 */
function applySculpturalBronzePatina(root: THREE.Group, maxAnisotropy: number): void {
  const visited = new Set<THREE.Material>();
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.castShadow = true;
    child.receiveShadow = true;

    const mats = Array.isArray(child.material) ? child.material : [child.material];
    for (const mat of mats) {
      if (visited.has(mat)) continue;
      visited.add(mat);

      if (
        !(mat instanceof THREE.MeshStandardMaterial) &&
        !(mat instanceof THREE.MeshPhysicalMaterial)
      ) {
        continue;
      }
      if (mat.map) {
        mat.map.anisotropy = maxAnisotropy;
        continue;
      }
      // Keep truly luminous headlights / taillights / DRLs glowing (Three.js defaults emissiveIntensity=1 even when emissive is black!)
      const isGlowing =
        mat.emissive.r + mat.emissive.g + mat.emissive.b > 0.05 && mat.emissiveIntensity > 0.3;
      if (isGlowing) continue;

      // Keep dark windshield/window glass smoky obsidian-bronze
      const hsl = { h: 0, s: 0, l: 0 };
      mat.color.getHSL(hsl);
      const isGlass =
        mat.transparent ||
        (mat instanceof THREE.MeshPhysicalMaterial && mat.roughness <= 0.1 && hsl.l < 0.1);
      if (isGlass) {
        mat.color.set('#0a0c12');
        mat.roughness = 0.14;
        mat.metalness = 0.35;
        if (mat instanceof THREE.MeshPhysicalMaterial) {
          mat.clearcoat = 0.6;
        }
        mat.needsUpdate = true;
        continue;
      }

      // Preserve matte rubber tires & dark underbody trim
      if (mat.roughness >= 0.7 && mat.metalness <= 0.32) {
        mat.color.set('#141313');
        mat.needsUpdate = true;
        continue;
      }

      // Transform painted vehicle body panels & metallic trim into signature Molten Satin Bronze
      // (roughness 0.42, metalness 0.92 — matching the Laocoön bronze shader aesthetic)
      if (mat instanceof THREE.MeshPhysicalMaterial) {
        mat.clearcoat = 0.18;
        mat.clearcoatRoughness = 0.32;
      }
      if (hsl.l > 0.62 && mat.metalness >= 0.7) {
        // Bright chrome trim -> warm champagne bronze
        mat.color.set('#e5c398');
        mat.roughness = 0.30;
        mat.metalness = 0.94;
      } else {
        // Primary vehicle bodywork -> rich sculptural molten bronze
        mat.color.set('#c48952');
        mat.roughness = 0.42;
        mat.metalness = 0.92;
      }
      mat.flatShading = false;
      mat.needsUpdate = true;
    }
  });
}

const WAVE_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Exact liquid-bronze -> deep-sapphire wave shader calibrated to the Laocoön cinematic spec
const WAVE_FRAGMENT_SHADER = `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uScroll;

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution.xy) / max(uResolution.y, 1.0);
    float aspect = uResolution.x / max(uResolution.y, 1.0);

    float time = uTime * 0.08;
    float scroll = uScroll;

    float angle1 = 0.6;
    float angle2 = -0.7;
    float angle3 = 1.2;

    float freq1 = 2.4;
    float freq2 = 3.2;
    float freq3 = 4.0;

    vec2 warpedUv = uv;
    float scrollDeform = scroll * 5.0;

    warpedUv.x += sin(uv.y * 2.5 + time * 0.2 + scrollDeform) * 0.35;
    warpedUv.y += cos(uv.x * 2.5 - time * 0.15 - scrollDeform * 0.8) * 0.35;

    warpedUv.x += sin(uv.y * 1.2 - time * 0.1 - scrollDeform * 1.5) * 0.25;
    warpedUv.y += cos(uv.x * 1.2 + time * 0.18 + scrollDeform * 1.2) * 0.25;

    vec2 scrollDrift = vec2(scroll * 0.04, -scroll * 0.02);
    vec2 mouseShift = vec2(uMouse.x * aspect * 0.05, uMouse.y * 0.05);
    warpedUv += scrollDrift + mouseShift;

    vec2 dir1 = vec2(cos(angle1), sin(angle1));
    vec2 dir2 = vec2(cos(angle2), sin(angle2));
    vec2 dir3 = vec2(cos(angle3), sin(angle3));

    float w1 = sin(dot(warpedUv, dir1) * freq1 + time * 1.0);
    float w2 = cos(dot(warpedUv, dir2) * freq2 - time * 1.4 + w1 * 0.4);
    float w3 = sin(dot(warpedUv, dir3) * freq3 + time * 1.8 + w2 * 0.5);

    float waveField = w1 * 0.50 + w2 * 0.35 + w3 * 0.15;

    float wideSheen = pow(max(0.0, 1.0 - abs(waveField - 0.1)), 2.5);
    float crispSpecular = pow(max(0.0, 1.0 - abs(waveField - 0.15)), 8.0);
    float crest = wideSheen * 0.5 + crispSpecular * 0.9;

    // Top Palette (Scroll = 0.0): Rich Molten Bronze
    vec3 c0_shadow = vec3(0.0010, 0.0006, 0.0004);
    vec3 c0_wave1  = vec3(0.085, 0.040, 0.015);
    vec3 c0_wave2  = vec3(0.050, 0.022, 0.008);
    vec3 c0_crest  = vec3(0.45, 0.30, 0.18);

    // Bottom Palette (Scroll = 1.0): Deep Sapphire Blue
    vec3 c1_shadow = vec3(0.0004, 0.0006, 0.0012);
    vec3 c1_wave1  = vec3(0.015, 0.035, 0.065);
    vec3 c1_wave2  = vec3(0.008, 0.020, 0.045);
    vec3 c1_crest  = vec3(0.18, 0.35, 0.55);

    float t = smoothstep(0.0, 1.0, scroll);
    vec3 colShadow = mix(c0_shadow, c1_shadow, t);
    vec3 colWave1  = mix(c0_wave1, c1_wave1, t);
    vec3 colWave2  = mix(c0_wave2, c1_wave2, t);
    vec3 colCrest  = mix(c0_crest, c1_crest, t);

    vec3 color = colShadow;
    color = mix(color, colWave2, smoothstep(-0.6, 0.2, waveField));
    color = mix(color, colWave1, smoothstep(0.0, 0.8, waveField));
    color += colCrest * crest * 1.4;

    float vignette = 1.0 - dot(uv, uv) * 0.12;
    color *= vignette;

    gl_FragColor = vec4(color, 1.0);
  }
`;

export const CinematicBackdrop3D: React.FC<CinematicBackdrop3DProps> = ({
  activeModel,
  showSculpture,
  storyScrollHeightRatio = 0.62,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const activeModelRef = useRef<ShowcaseModelId>(activeModel);
  const showSculptureRef = useRef<boolean>(showSculpture);
  const storyRatioRef = useRef<number>(storyScrollHeightRatio);

  activeModelRef.current = activeModel;
  showSculptureRef.current = showSculpture;
  storyRatioRef.current = storyScrollHeightRatio;

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const sizes = {
      width: window.innerWidth,
      height: window.innerHeight,
    };

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(sizes.width, sizes.height, false);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.75;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    renderer.domElement.id = 'webgl';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('aria-label', 'Viraj Online Services 3D Cinematic Stage');

    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#000000');
    scene.fog = new THREE.FogExp2('#000000', 0.01);

    // PMREM Studio Environment so satin-bronze metalness (0.92) gleams with real reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(46, sizes.width / Math.max(sizes.height, 1), 0.1, 100);
    const initOrbit = computeCinematicOrbit(0, sizes.width / Math.max(sizes.height, 1));
    camera.position.set(initOrbit.x, initOrbit.y, initOrbit.z);
    camera.lookAt(initOrbit.lookAtX, initOrbit.lookAtY, 0);
    scene.add(camera);

    // Background Liquid-Bronze -> Deep Sapphire Wave Shader attached to camera
    const shaderUniforms = {
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(sizes.width, sizes.height) },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uScroll: { value: 0 },
    };

    const bgMaterial = new THREE.ShaderMaterial({
      vertexShader: WAVE_VERTEX_SHADER,
      fragmentShader: WAVE_FRAGMENT_SHADER,
      uniforms: shaderUniforms,
      depthWrite: false,
      depthTest: false,
    });
    const bgGeometry = new THREE.PlaneGeometry(36, 36);
    const bgMesh = new THREE.Mesh(bgGeometry, bgMaterial);
    bgMesh.position.set(0, 0, -10);
    bgMesh.renderOrder = -10;
    camera.add(bgMesh);

    // Chiaroscuro Dramatic Lighting Rig (Exact Laocoön Spec Proportions)
    const ambientLight = new THREE.AmbientLight('#ffffff', 0.14);
    scene.add(ambientLight);

    const keyLight = new THREE.SpotLight('#fff6eb', 22.0, 26, Math.PI / 4, 0.9, 1.3);
    keyLight.position.set(4.5, 6.8, 3.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1.0;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.bias = -0.0008;
    }
    scene.add(keyLight);

    // Cool Icy-Blue Rim Light carving silhouette from behind-left
    const rimLight = new THREE.DirectionalLight('#c9e4ff', 3.4);
    rimLight.position.set(-5.2, 3.4, -4.4);
    scene.add(rimLight);

    // Warm Bronze-Cream Fill Light from below-front
    const fillLight = new THREE.DirectionalLight('#ffd7ad', 1.15);
    fillLight.position.set(-2.0, -3.2, 2.8);
    scene.add(fillLight);

    // 450 Molten Forge Sparks (60% Fiery Orange / 40% Icy Light-Blue)
    const sparkCount = 450;
    const sparkGeo = new THREE.BufferGeometry();
    const sparkPositions = new Float32Array(sparkCount * 3);
    const sparkColors = new Float32Array(sparkCount * 3);
    const sparkData: SparkParticleState[] = [];

    for (let i = 0; i < sparkCount; i++) {
      sparkPositions[i * 3] = (Math.random() - 0.5) * 7.5;
      sparkPositions[i * 3 + 1] = (Math.random() - 0.5) * 5.2 - 0.3;
      sparkPositions[i * 3 + 2] = (Math.random() - 0.5) * 7.5;

      if (Math.random() < 0.6) {
        sparkColors[i * 3] = 1.0;
        sparkColors[i * 3 + 1] = 0.42 + Math.random() * 0.16;
        sparkColors[i * 3 + 2] = 0.06 + Math.random() * 0.1;
      } else {
        sparkColors[i * 3] = 0.55 + Math.random() * 0.15;
        sparkColors[i * 3 + 1] = 0.82 + Math.random() * 0.12;
        sparkColors[i * 3 + 2] = 1.0;
      }

      sparkData.push({
        speedX: (Math.random() - 0.5) * 0.36,
        speedY: 0.16 + Math.random() * 0.28,
        speedZ: (Math.random() - 0.5) * 0.36,
        swaySpeed: 0.5 + Math.random() * 1.4,
        swayRadius: 0.05 + Math.random() * 0.14,
        phase: Math.random() * Math.PI * 2,
      });
    }

    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
    sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkColors, 3));

    const sparkTex = createSparkTexture();
    const sparkMat = new THREE.PointsMaterial({
      size: 0.042,
      vertexColors: true,
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      map: sparkTex,
    });
    const sparkParticles = new THREE.Points(sparkGeo, sparkMat);
    scene.add(sparkParticles);

    // Sculptural Pivot floating cleanly above the liquid wave shader (subtle whisper-thin bronze halo ring, NO bright solid disc)
    const modelPivot = new THREE.Group();
    modelPivot.position.y = -0.18;
    scene.add(modelPivot);

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(2.35, 2.385, 96),
      new THREE.MeshBasicMaterial({
        color: '#d49b63',
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = -0.02;
    modelPivot.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 1.77, 72),
      new THREE.MeshBasicMaterial({
        color: '#648cff',
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = -0.025;
    modelPivot.add(innerRing);

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const models: Record<ShowcaseModelId, BuiltVehicleModel> = {
      car: buildFourWheelerAndDLModel(maxAnisotropy),
      truck: buildHeavyTruckModel(maxAnisotropy),
      bike: buildTwoWheelerModel(maxAnisotropy),
    };

    const modelScales: Record<ShowcaseModelId, number> = {
      car: activeModelRef.current === 'car' ? 1 : 0.001,
      truck: activeModelRef.current === 'truck' ? 1 : 0.001,
      bike: activeModelRef.current === 'bike' ? 1 : 0.001,
    };

    (Object.keys(models) as ShowcaseModelId[]).forEach((key) => {
      const m = models[key];
      applySculpturalBronzePatina(m.root, maxAnisotropy);
      const s = modelScales[key];
      m.root.scale.setScalar(s);
      m.root.visible = s > 0.02;
      modelPivot.add(m.root);
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Smooth inertia state (zero allocations inside render loop)
    const targetCamPos = new THREE.Vector3(initOrbit.x, initOrbit.y, initOrbit.z);
    const currentLookAt = new THREE.Vector3(initOrbit.lookAtX, initOrbit.lookAtY, 0);
    const targetLookAt = new THREE.Vector3(initOrbit.lookAtX, initOrbit.lookAtY, 0);

    let currentScroll = 0;
    let mouseX = 0;
    let mouseY = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let pivotVisibility = showSculptureRef.current ? 1 : 0;
    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let elapsed = 0;
    let lastTime = performance.now();

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const onMouseMove = (e: MouseEvent) => {
      if (reducedMotion) return;
      targetMouseX = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      targetMouseY = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    };

    const onResize = () => {
      if (disposed) return;
      sizes.width = window.innerWidth;
      sizes.height = window.innerHeight;
      camera.aspect = sizes.width / Math.max(sizes.height, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(sizes.width, sizes.height, false);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      shaderUniforms.uResolution.value.set(sizes.width, sizes.height);
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext();
      if (gl instanceof WebGL2RenderingContext) {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl.flush();
          const poll = () => {
            if (disposed) {
              gl.deleteSync(sync);
              return;
            }
            const status = gl.clientWaitSync(sync, 0, 0);
            if (status === gl.TIMEOUT_EXPIRED) {
              timerId = window.setTimeout(poll, 16);
            } else {
              gl.deleteSync(sync);
              timerId = window.setTimeout(cb, 80);
            }
          };
          timerId = window.setTimeout(poll, 16);
          return;
        }
      }
      timerId = window.setTimeout(cb, 80);
    };

    const scheduleNext = () => {
      if (disposed) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (document.hidden) {
        timerId = window.setTimeout(tick, 220);
        return;
      }

      elapsed += dt;

      // Normalized overall scroll [0..1]
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      const targetScroll = Math.max(0, Math.min(1, scrollTop / maxScroll));

      // Smooth inertia lerp (identical responsiveness feel to Laocoön)
      currentScroll = expDamp(currentScroll, targetScroll, 4.2, dt);
      mouseX = expDamp(mouseX, targetMouseX, 5.0, dt);
      mouseY = expDamp(mouseY, targetMouseY, 5.0, dt);

      // Compute story scroll [0..1] across the 4-chapter cinematic stage
      const storyEl = document.getElementById('cinematic-story-track');
      let storyProgress = currentScroll;
      let beyondStory = 0;
      if (storyEl && showSculptureRef.current) {
        const rect = storyEl.getBoundingClientRect();
        const storySpan = Math.max(1, storyEl.offsetHeight - window.innerHeight);
        const scrolledInStory = -rect.top;
        storyProgress = Math.max(0, Math.min(1, scrolledInStory / storySpan));
        // Smoothly recede sculpture once user scrolls into the interactive Services Hub below
        const pastPx = Math.max(0, scrolledInStory - storySpan);
        beyondStory = Math.min(1, pastPx / Math.max(window.innerHeight * 0.65, 320));
      } else if (!showSculptureRef.current) {
        storyProgress = storyRatioRef.current;
        beyondStory = 1;
      }

      // Interactive pointer tilt + gentle recede when below the story section
      const targetVis = showSculptureRef.current ? 1 - beyondStory : 0;
      pivotVisibility = expDamp(pivotVisibility, targetVis, 5.5, dt);
      modelPivot.visible = pivotVisibility > 0.02;
      if (modelPivot.visible) {
        modelPivot.scale.setScalar(0.78 + pivotVisibility * 0.22);
        modelPivot.position.y = -0.18 - (1 - pivotVisibility) * 2.4;
        modelPivot.rotation.y = mouseX * 0.24;
        modelPivot.rotation.x = mouseY * 0.12;
      }

      // Update 450 rising forge sparks with scroll-velocity turbulence burst
      const posAttr = sparkGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const scrollVelocity = Math.abs(targetScroll - currentScroll);
      const speedMultiplier = reducedMotion ? 0.2 : 1.0 + scrollVelocity * 9.0;
      const turbulence = reducedMotion ? 0 : scrollVelocity * 0.8;

      for (let i = 0; i < sparkCount; i++) {
        const idx = i * 3;
        const d = sparkData[i];
        arr[idx] += d.speedX * dt * speedMultiplier;
        arr[idx + 1] += d.speedY * dt * speedMultiplier;
        arr[idx + 2] += d.speedZ * dt * speedMultiplier;

        const currentSway = d.swayRadius * (1.0 + turbulence * 4.0);
        arr[idx] += Math.sin(elapsed * d.swaySpeed + d.phase) * currentSway * dt;
        arr[idx + 2] += Math.cos(elapsed * d.swaySpeed + d.phase) * currentSway * dt;

        if (arr[idx + 1] > 3.2 || Math.abs(arr[idx]) > 4.2 || Math.abs(arr[idx + 2]) > 4.2) {
          arr[idx + 1] = -2.6;
          arr[idx] = (Math.random() - 0.5) * 3.8;
          arr[idx + 2] = (Math.random() - 0.5) * 3.8;
        }
      }
      posAttr.needsUpdate = true;

      // 360-degree scroll-driven cinematic camera orbit
      const orbit = computeCinematicOrbit(storyProgress, camera.aspect);
      targetCamPos.set(orbit.x, orbit.y, orbit.z);
      targetLookAt.set(orbit.lookAtX, orbit.lookAtY, 0);

      camera.position.lerp(targetCamPos, 1 - Math.exp(-4.5 * dt));
      currentLookAt.lerp(targetLookAt, 1 - Math.exp(-5.0 * dt));
      camera.lookAt(currentLookAt);

      // Smooth morphing scale between active 3D vehicle models
      const currentId = activeModelRef.current;
      (Object.keys(models) as ShowcaseModelId[]).forEach((key) => {
        const targetScale = key === currentId ? 1 : 0.001;
        modelScales[key] = expDamp(modelScales[key], targetScale, 12.0, dt);
        const s = modelScales[key];
        const m = models[key];
        m.root.visible = s > 0.025;
        if (m.root.visible) {
          m.root.scale.setScalar(s);
          m.root.position.y = (1 - s) * -0.32;
          m.root.rotation.y = (1 - s) * 0.45;

          if (!reducedMotion) {
            for (let i = 0; i < m.wheels.length; i++) {
              m.wheels[i].rotation.x -= dt * 0.85;
            }
            for (let i = 0; i < m.floatingAccents.length; i++) {
              const accent = m.floatingAccents[i];
              accent.position.y = 1.56 + Math.sin(elapsed * 1.9 + i) * 0.065;
              accent.rotation.y = -0.25 + Math.sin(elapsed * 1.05) * 0.16;
            }
          }
        }
      });

      if (!reducedMotion) {
        outerRing.rotation.z = elapsed * 0.14;
      }

      // Update wave shader uniforms (palette migrates Molten Bronze -> Deep Sapphire across Chapters 0..3)
      shaderUniforms.uTime.value = elapsed;
      shaderUniforms.uMouse.value.set(mouseX, -mouseY);
      shaderUniforms.uScroll.value = showSculptureRef.current ? storyProgress : 0.92;

      renderer.render(scene, camera);
      scheduleNext();
    };

    renderer.render(scene, camera);
    scheduleNext();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      disposeObject3D(modelPivot);
      bgGeometry.dispose();
      bgMaterial.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      sparkTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      mountEl.innerHTML = '';
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="cinematic-webgl-stage"
      data-active-model={activeModel}
      aria-hidden="true"
      className="fixed inset-0 z-[1] pointer-events-none"
    />
  );
};
