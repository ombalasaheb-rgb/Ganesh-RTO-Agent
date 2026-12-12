import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import {
  ArrowRight,
  Bike,
  Car,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Rotate3d,
  Truck,
} from 'lucide-react';
import type { Language } from '../shared/rtoLogic.ts';
import type { Translations } from '../shared/i18n.ts';
import {
  SHOWCASE_PRESETS,
  computeScrollCameraOffset,
  expDamp,
  getShowcasePreset,
  type ShowcaseModelId,
  type ShowcasePreset,
} from '../three/rtoSceneLogic.ts';
import {
  buildAmbientParticles,
  buildFourWheelerAndDLModel,
  buildHeavyTruckModel,
  buildStudioTurntable,
  buildTwoWheelerModel,
  disposeObject3D,
  type BuiltVehicleModel,
} from '../three/rtoSceneBuilder.ts';

interface Rto3DShowcaseProps {
  lang: Language;
  t: Translations;
  onSelectServiceSlug: (slug: string) => void;
  embedded?: boolean;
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

function getPresetLabel(preset: ShowcasePreset, lang: Language): string {
  if (lang === 'mr') return preset.labelMr;
  if (lang === 'hi') return preset.labelHi;
  return preset.labelEn;
}

function getPresetShortLabel(preset: ShowcasePreset, lang: Language): string {
  if (lang === 'mr') return preset.shortLabelMr;
  if (lang === 'hi') return preset.shortLabelHi;
  return preset.shortLabelEn;
}

function PresetIcon({ id }: { id: ShowcaseModelId }) {
  if (id === 'truck') return <Truck className="w-4 h-4 shrink-0" />;
  if (id === 'bike') return <Bike className="w-4 h-4 shrink-0" />;
  return <Car className="w-4 h-4 shrink-0" />;
}

export const Rto3DShowcase: React.FC<Rto3DShowcaseProps> = ({
  lang,
  t,
  onSelectServiceSlug,
  embedded = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);

  const [activeModel, setActiveModel] = useState<ShowcaseModelId>('car');
  const [autoSpin, setAutoSpin] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  // Refs read by the isolated Three.js render loop (never tear down WebGL on React state changes)
  const activeModelRef = useRef<ShowcaseModelId>(activeModel);
  const autoSpinRef = useRef<boolean>(autoSpin);
  activeModelRef.current = activeModel;
  autoSpinRef.current = autoSpin;

  const activePreset = getShowcasePreset(activeModel);

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    const outerEl = containerRef.current;
    if (!mountEl || !outerEl) return;

    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = Math.max(mountEl.clientWidth, 320);
    const height = Math.max(mountEl.clientHeight, 360);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'pan-y';
    renderer.domElement.setAttribute('aria-label', 'Viraj Online Services 3D RTO Vehicle Studio');

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const handleContextRestored = () => {
      setWebglUnavailable(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, false);

    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    // Obsidian Black cinematic studio stage + matching horizon fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0d10);
    scene.fog = new THREE.FogExp2(0x0b0d10, 0.042);

    // Real-time studio reflections via RoomEnvironment on all devices
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    const initialPreset = getShowcasePreset(activeModelRef.current);
    const framingBoost = embedded ? 1.18 : 1.0;
    const initAspectBoost = width / height < 1 ? 1.28 : 1.0;
    const initRadius = initialPreset.cameraRadius * framingBoost * initAspectBoost;
    const initHeight = initialPreset.cameraHeight + (width / height < 1 ? 0.25 : 0.08);
    const initialYaw = 0.62;
    const lookAtTarget = new THREE.Vector3(0, 0.56, 0);
    camera.position.set(
      Math.sin(initialYaw) * initRadius,
      Math.max(0.95, initHeight),
      Math.cos(initialYaw) * initRadius,
    );
    camera.lookAt(lookAtTarget);

    // Balanced luxury 3-point + softbox studio lighting
    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.5);
    keyLight.position.set(5.4, 7.8, 5.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    // Muted Ice Blue cool hemisphere fill against Obsidian floor
    const hemiLight = new THREE.HemisphereLight(0xa9c7e8, 0x0b0d10, 0.92);
    scene.add(hemiLight);

    // Electric Blue crisp silhouette rim light
    const rimLight = new THREE.DirectionalLight(0x648cff, 1.35);
    rimLight.position.set(-5.8, 4.2, -4.6);
    scene.add(rimLight);

    // Soft Champagne Gold back-fill specular catchlight
    const champagneFill = new THREE.DirectionalLight(0xc6a878, 0.95);
    champagneFill.position.set(1.4, 3.0, -5.6);
    scene.add(champagneFill);

    // Overhead studio softbox panel on hardware GPUs (skipped cleanly on SwiftShader)
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const overheadSoftbox = new THREE.RectAreaLight(0xf8fafc, 2.2, 6.5, 2.4);
      overheadSoftbox.position.set(0, 5.4, 0.4);
      overheadSoftbox.lookAt(0, 0.6, 0);
      scene.add(overheadSoftbox);
    }

    // Turntable stage + subtle outer precision halo + floating ambient particles
    const stageRoot = new THREE.Group();
    scene.add(stageRoot);

    const { group: turntableGroup, outerRing } = buildStudioTurntable(isSoftwareGl);
    stageRoot.add(turntableGroup);

    const haloGeo = new THREE.TorusGeometry(3.46, 0.014, 12, 112);
    haloGeo.rotateX(Math.PI / 2);
    const haloMat = new THREE.MeshStandardMaterial({
      color: 0x648cff,
      emissive: 0x456fe6,
      emissiveIntensity: 0.68,
      metalness: 0.78,
      roughness: 0.2,
    });
    const studioHalo = new THREE.Mesh(haloGeo, haloMat);
    studioHalo.position.y = -0.18;
    scene.add(studioHalo);

    const particles = buildAmbientParticles();
    scene.add(particles);

    // Build all 3 composite PBR RTO vehicle models once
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
      const s = modelScales[key];
      m.root.scale.setScalar(s);
      m.root.visible = s > 0.02;
      stageRoot.add(m.root);
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Orbit + pointer parallax + scroll choreography state (zero GC in render loop)
    let yaw = initialYaw;
    let targetYaw = initialYaw;
    let pitchOffset = 0;
    let targetPitchOffset = 0;
    let scrollYawTarget = 0;
    let scrollHeightTarget = 0;
    let scrollYaw = 0;
    let scrollHeight = 0;
    let currentRadius = initRadius;
    let currentHeight = initHeight;
    let isDragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let isInViewport = true;
    let disposed = false;
    let rafId = 0;
    let timerId = 0;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const onScroll = () => {
      if (reducedMotion || disposed) return;
      const progress = Math.min(1, Math.max(0, window.scrollY / Math.max(window.innerHeight, 600)));
      const { yawDelta, heightDelta } = computeScrollCameraOffset(progress);
      scrollYawTarget = yawDelta;
      scrollHeightTarget = heightDelta;
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        targetYaw -= dx * 0.009;
        targetPitchOffset = Math.max(-0.48, Math.min(0.8, targetPitchOffset + dy * 0.0045));
      } else if (e.pointerType === 'mouse' && !reducedMotion) {
        const rect = renderer.domElement.getBoundingClientRect();
        const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
        targetPitchOffset = ny * 0.2;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      renderer.domElement.releasePointerCapture?.(e.pointerId);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const nextW = Math.max(Math.floor(entry.contentRect.width), 280);
      const nextH = Math.max(Math.floor(entry.contentRect.height), 320);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH, false);
    });
    resizeObserver.observe(mountEl);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isInViewport = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    intersectionObserver.observe(outerEl);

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

    let lastTime = performance.now();
    let elapsed = 0;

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

      if (document.hidden || !isInViewport) {
        timerId = window.setTimeout(tick, 220);
        return;
      }

      elapsed += dt;

      const currentId = activeModelRef.current;
      const preset = getShowcasePreset(currentId);

      if (autoSpinRef.current && !isDragging && !reducedMotion) {
        targetYaw += dt * 0.3;
      }

      const aspectBoost = camera.aspect < 1 ? 1.28 : 1.0;
      const targetRadius = preset.cameraRadius * framingBoost * aspectBoost;
      const targetHeight =
        preset.cameraHeight + (camera.aspect < 1 ? 0.25 : 0.08) + pitchOffset + scrollHeight;

      yaw = expDamp(yaw, targetYaw, 5.8, dt);
      pitchOffset = expDamp(pitchOffset, targetPitchOffset, 5.2, dt);
      scrollYaw = expDamp(scrollYaw, scrollYawTarget, 4.2, dt);
      scrollHeight = expDamp(scrollHeight, scrollHeightTarget, 4.2, dt);
      currentRadius = expDamp(currentRadius, targetRadius, 4.2, dt);
      currentHeight = expDamp(currentHeight, targetHeight, 4.2, dt);

      const finalYaw = yaw + scrollYaw;
      camera.position.set(
        Math.sin(finalYaw) * currentRadius,
        Math.max(0.95, currentHeight),
        Math.cos(finalYaw) * currentRadius,
      );
      camera.lookAt(lookAtTarget);

      // Smooth cinematic morphing scale + rotation settle between the 3 vehicle models
      (Object.keys(models) as ShowcaseModelId[]).forEach((key) => {
        const targetScale = key === currentId ? 1 : 0.001;
        modelScales[key] = expDamp(modelScales[key], targetScale, 7.5, dt);
        const s = modelScales[key];
        const m = models[key];
        m.root.visible = s > 0.025;
        if (m.root.visible) {
          m.root.scale.setScalar(s);
          m.root.position.y = (1 - s) * -0.32;
          m.root.rotation.y = (1 - s) * 0.45;

          if (!reducedMotion) {
            const wheelSpeed = autoSpinRef.current ? dt * 1.25 : dt * 0.22;
            for (let i = 0; i < m.wheels.length; i++) {
              m.wheels[i].rotation.x -= wheelSpeed;
            }
            for (let i = 0; i < m.floatingAccents.length; i++) {
              const accent = m.floatingAccents[i];
              accent.position.y = 1.58 + Math.sin(elapsed * 1.9 + i) * 0.065;
              accent.rotation.y = -0.25 + Math.sin(elapsed * 1.05) * 0.16;
            }
          }
        }
      });

      if (!reducedMotion) {
        outerRing.rotation.z = elapsed * 0.16;
        studioHalo.rotation.z = -elapsed * 0.1;
        particles.rotation.y = elapsed * 0.045;
        particles.position.y = Math.sin(elapsed * 0.6) * 0.08;
      }

      renderer.render(scene, camera);
      scheduleNext();
    };

    renderer.render(scene, camera);
    scheduleNext();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener('scroll', onScroll);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      disposeObject3D(stageRoot);
      disposeObject3D(studioHalo);
      disposeObject3D(particles);
      envTarget.dispose();
      renderer.dispose();
      mountEl.innerHTML = '';
    };
  }, []);

  const stageMarkup = (
    <div
      ref={containerRef}
      data-testid="rto-3d-showcase"
      data-active-model={activeModel}
      className={`relative w-full overflow-hidden rounded-3xl bg-[#0B0D10] border border-[#C7CBD1]/14 shadow-[0_28px_72px_rgba(0,0,0,0.68)] select-none ${
        embedded ? 'h-[430px] sm:h-[490px] lg:h-[530px]' : 'h-[440px] sm:h-[510px]'
      }`}
    >
      {webglUnavailable ? (
        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-[#F8FAFC] space-y-4">
          <Rotate3d className="w-12 h-12 text-[#C6A878]" />
          <p className="text-lg font-bold">{t.studio3dTitle}</p>
          <p className="text-sm text-[#C7CBD1] max-w-md">{t.studio3dSub}</p>
        </div>
      ) : (
        <div
          ref={canvasMountRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
        />
      )}

      {/* Top Minimal Static HUD (No backdrop-blur over WebGL, No pulsating dots) */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-start justify-between gap-2">
        <div className="rounded-2xl bg-[#0B0D10]/90 border border-[#C7CBD1]/14 px-3.5 py-2 text-[#F8FAFC]">
          <p className="text-[11px] font-semibold tracking-wider text-[#C6A878] font-mono-data">
            {activePreset.badgeText}
          </p>
          <p className="text-xs sm:text-sm font-bold text-[#F8FAFC] leading-tight mt-0.5">
            {getPresetLabel(activePreset, lang)}
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 rounded-2xl bg-[#0B0D10]/88 border border-[#C7CBD1]/14 px-3 py-2 text-xs font-medium text-[#C7CBD1]">
          <Rotate3d className="w-4 h-4 text-[#A9C7E8] shrink-0" />
          <span>{t.studio3dDragHint}</span>
        </div>
      </div>

      {/* Single Unified Collapsible Bottom Control Dock (Solid/RGBA Obsidian, NO backdrop-filter) */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-col items-center pointer-events-none">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          aria-expanded={dockOpen}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-t-xl bg-[#0B0D10]/94 border border-b-0 border-[#C7CBD1]/14 text-[11px] font-semibold text-[#C7CBD1] hover:text-[#F8FAFC] transition-colors cursor-pointer"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5 text-[#C6A878]" />
              <span>{t.studio3dHideControls}</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5 text-[#C6A878]" />
              <span>{t.studio3dShowControls}</span>
            </>
          )}
        </button>

        {dockOpen && (
          <div className="pointer-events-auto w-full max-w-4xl rounded-2xl bg-[#0B0D10]/94 border border-[#C7CBD1]/14 p-2 sm:p-2.5 shadow-[0_16px_40px_rgba(0,0,0,0.65)] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2">
            {/* 3 Switchable 3D Models */}
            <div
              className="grid grid-cols-3 gap-1.5 flex-1"
              role="tablist"
              aria-label="3D RTO Vehicle Models"
            >
              {SHOWCASE_PRESETS.map((preset) => {
                const selected = preset.id === activeModel;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    data-preset={preset.id}
                    onClick={() => setActiveModel(preset.id)}
                    className={`mac-btn min-h-[42px] px-2.5 sm:px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#242830] text-[#F8FAFC] border border-[#C6A878]/65 shadow-sm'
                        : 'bg-[#111827]/85 text-[#C7CBD1] hover:bg-[#1a2234] hover:text-[#F8FAFC] border border-transparent'
                    }`}
                  >
                    <PresetIcon id={preset.id} />
                    <span className="whitespace-nowrap">
                      {embedded ? getPresetShortLabel(preset, lang) : getPresetLabel(preset, lang)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Spin Toggle + Direct Apply Button */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setAutoSpin((s) => !s)}
                aria-pressed={autoSpin}
                aria-label={autoSpin ? t.studio3dPauseSpin : t.studio3dAutoSpin}
                title={autoSpin ? t.studio3dPauseSpin : t.studio3dAutoSpin}
                className="mac-btn min-h-[42px] px-3 py-2 rounded-xl bg-[#111827] text-[#C7CBD1] hover:bg-[#242830] hover:text-[#F8FAFC] border border-[#C7CBD1]/14 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {autoSpin ? (
                  <Pause className="w-3.5 h-3.5 text-[#C6A878]" />
                ) : (
                  <Play className="w-3.5 h-3.5 text-[#C6A878]" />
                )}
                {!embedded && (
                  <span className="hidden sm:inline">
                    {autoSpin ? t.studio3dPauseSpin : t.studio3dAutoSpin}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onSelectServiceSlug(activePreset.serviceSlug)}
                className="mac-btn flex-1 md:flex-none min-h-[42px] px-4 py-2 rounded-xl bg-[#648CFF] hover:bg-[#7A9DFF] text-[#0B0D10] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <span>{t.applyButton}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (embedded) {
    return stageMarkup;
  }

  return (
    <section
      className="max-w-6xl mx-auto px-4 sm:px-6 space-y-5"
      aria-labelledby="rto-3d-showcase-heading"
    >
      <div>
        <p className="text-xs font-semibold tracking-wider text-[#C6A878]">
          MH-13 Solapur · 3D RTO Interactive Studio
        </p>
        <h2
          id="rto-3d-showcase-heading"
          className="text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight mt-1"
        >
          {t.studio3dTitle}
        </h2>
        <p className="text-sm sm:text-base text-[#C7CBD1] mt-1">{t.studio3dSub}</p>
      </div>
      {stageMarkup}
    </section>
  );
};
