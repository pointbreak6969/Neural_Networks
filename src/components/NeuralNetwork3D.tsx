"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import gsap from "gsap";
import { Camera, Eye, FlaskConical, Tag } from "lucide-react";
import {
  NetworkConfig,
  NetworkSnapshot,
  SelectedElement,
  StepPhase,
} from "@/lib/nn/types";

interface NeuralNetwork3DProps {
  snapshot: NetworkSnapshot;
  config: NetworkConfig;
  selected: SelectedElement | null;
  onSelect: (el: SelectedElement | null) => void;
  stepPhase: StepPhase;
  pulseTrigger: { id: number; direction: "forward" | "backward" | "both" };
  cameraPreset: { id: number; view: "overview" | "side" | "front" | "top" };
  onCycleCamera: () => void;
  showLabels: boolean;
  onToggleLabels: () => void;
  onToggleEvalMode: () => void;
  /** Course view: no legend or viewport buttons, and plain layer names */
  plain?: boolean;
  children?: React.ReactNode; // For bottom floating 3B1B mathematical caption strip
}

interface NeuronVisual {
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  coreMat: THREE.MeshPhysicalMaterial;
  innerMesh: THREE.Mesh;
  innerMat: THREE.MeshBasicMaterial;
  deadRing: THREE.Mesh;
  ghostWireMesh: THREE.Mesh;
  ghostWireMat: THREE.MeshBasicMaterial;
  dropXGroup: THREE.Group;
  normRing: THREE.Mesh;
  normRingMat: THREE.MeshBasicMaterial;
  boostRing: THREE.Mesh;
  boostRingMat: THREE.MeshBasicMaterial;
  selectRing: THREE.Mesh;
  selectRingMat: THREE.MeshBasicMaterial;
  labelSprite: THREE.Sprite;
  labelCanvas: HTMLCanvasElement;
  labelCtx: CanvasRenderingContext2D;
  labelTex: THREE.CanvasTexture;
  lastLabelText: string;
  layerIdx: number;
  neuronIdx: number;
  position: THREE.Vector3;
}

interface EdgeVisual {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  curve: THREE.CubicBezierCurve3;
  layerIdx: number;
  fromIdx: number;
  toIdx: number;
}

interface LayerHeaderVisual {
  sprite: THREE.Sprite;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  layerNormBand?: THREE.Mesh;
  layerNormBandMat?: THREE.MeshBasicMaterial;
  lastText: string;
}

interface PulseParticle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  tween?: gsap.core.Tween;
}

// 3Blue1Brown / Manim Mathematical Semantic Colors
const COL_BLUE = 0x58c4dd; // Positive weight / forward / BatchNorm
const COL_GOLD = 0xf0c674; // Live activation peak / focus / selection
const COL_CORAL = 0xe06c75; // Negative weight / backward gradient / Dropout
const COL_SAGE = 0x73c991; // Target Class 1 / Output positive
const COL_LAVENDER = 0xb497e7; // LayerNorm / negative input

function drawMinimalLabel(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  primary: string,
  secondary: string,
  primaryColor: string,
  secondaryColor: string
) {
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Subtle matte radial halo (no cartoonish thick bordered pills!)
  const grad = ctx.createRadialGradient(w / 2, h / 2, 12, w / 2, h / 2, w * 0.46);
  grad.addColorStop(0, "rgba(9, 9, 11, 0.72)");
  grad.addColorStop(0.7, "rgba(9, 9, 11, 0.36)");
  grad.addColorStop(1, "rgba(9, 9, 11, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = primaryColor;
  ctx.font = "600 34px Inter, system-ui, sans-serif";
  ctx.fillText(primary, w / 2, h * 0.36);

  ctx.fillStyle = secondaryColor;
  ctx.font = "500 28px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillText(secondary, w / 2, h * 0.72);
}

function drawLayerHeader(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  title: string,
  sub: string,
  color: string
) {
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.font = "600 28px Inter, system-ui, sans-serif";
  ctx.fillText(title, w / 2, h * 0.34);

  ctx.fillStyle = "#a1a1aa";
  ctx.font = "500 23px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillText(sub, w / 2, h * 0.72);
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Sprite) {
      if ("geometry" in obj && obj.geometry) {
        // Shared geometries are kept separately; dispose only non-shared geometries marked userData.ownGeo
        if (obj.userData.ownGeo) {
          obj.geometry.dispose();
        }
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        if ("map" in m && m.map instanceof THREE.Texture) {
          m.map.dispose();
        }
        if (!obj.userData.sharedMat) {
          m.dispose();
        }
      }
    }
  });
}

export const NeuralNetwork3D: React.FC<NeuralNetwork3DProps> = ({
  snapshot,
  config,
  selected,
  onSelect,
  stepPhase,
  pulseTrigger,
  cameraPreset,
  onCycleCamera,
  showLabels,
  onToggleLabels,
  onToggleEvalMode,
  plain = false,
  children,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const netGroupRef = useRef<THREE.Group | null>(null);
  const pulseGroupRef = useRef<THREE.Group | null>(null);

  // Shared immutable geometries (allocated once, disposed on unmount)
  const sharedGeosRef = useRef<{
    sphere: THREE.SphereGeometry;
    outputSphere: THREE.SphereGeometry;
    innerCore: THREE.SphereGeometry;
    deadRing: THREE.TorusGeometry;
    ghost: THREE.IcosahedronGeometry;
    normRing: THREE.TorusGeometry;
    boostRing: THREE.TorusGeometry;
    selectRing: THREE.TorusGeometry;
    xBar: THREE.BoxGeometry;
    pulse: THREE.SphereGeometry;
  } | null>(null);

  const neuronsRef = useRef<NeuronVisual[][]>([]);
  const edgesRef = useRef<EdgeVisual[]>([]);
  const headersRef = useRef<LayerHeaderVisual[]>([]);
  const pulsesRef = useRef<PulseParticle[]>([]);
  const topologyKeyRef = useRef<string>("");
  const reducedMotionRef = useRef<boolean>(false);

  const snapshotRef = useRef(snapshot);
  const selectedRef = useRef(selected);
  const onSelectRef = useRef(onSelect);
  const showLabelsRef = useRef(showLabels);

  snapshotRef.current = snapshot;
  selectedRef.current = selected;
  onSelectRef.current = onSelect;
  showLabelsRef.current = showLabels;

  // Initialize Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Reactive prefers-reduced-motion observer (Three.js rule #49)
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mq.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener("change", onMotionChange);

    // A fresh scene is empty, so the network must be built again
    topologyKeyRef.current = "";
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x09090b, 0.018);
    sceneRef.current = scene;

    const width = container.clientWidth || 840;
    const height = container.clientHeight || 620;

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 140);
    const computeFitZ = (aspect: number, spanX = 13.4, spanY = 8.4) => {
      const vFov = THREE.MathUtils.degToRad(44);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(0.6, aspect));
      const zForX = spanX / 2 / Math.tan(hFov / 2);
      const zForY = spanY / 2 / Math.tan(vFov / 2);
      return Math.max(15, Math.min(34, Math.max(zForX, zForY) * 1.15));
    };
    camera.position.set(0, 1.1, computeFitZ(width / height));
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // Transparent alpha canvas over CSS radial spotlight backdrop (Three.js rule #8 & #40)
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);

    // Accessible WebGL canvas semantics (Three.js rule #50)
    renderer.domElement.setAttribute("role", "img");
    renderer.domElement.setAttribute(
      "aria-label",
      "Interactive 3D artificial neural network visualization. Drag to orbit, scroll to zoom, and click any neuron or synapse to inspect live mathematical equations."
    );
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.minDistance = 7;
    controls.maxDistance = 44;
    controls.target.set(0, -0.15, 0);
    controlsRef.current = controls;

    // Refined Architectural Studio Lighting (clean neutral + soft warm rim)
    const ambient = new THREE.AmbientLight(0xe4e4e7, 0.72);
    scene.add(ambient);

    const keyDir = new THREE.DirectionalLight(0xffffff, 1.15);
    keyDir.position.set(6, 10, 12);
    scene.add(keyDir);

    const coolRim = new THREE.PointLight(COL_BLUE, 18, 42);
    coolRim.position.set(-12, 4, 8);
    scene.add(coolRim);

    const warmRim = new THREE.PointLight(COL_GOLD, 12, 38);
    warmRim.position.set(12, -4, 9);
    scene.add(warmRim);

    // Subtle matte charcoal floor reference grid
    const grid = new THREE.GridHelper(32, 32, 0x27272a, 0x18181b);
    grid.position.y = -5.4;
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.28;
    scene.add(grid);

    // Allocate shared immutable geometries once (Rule #13 & #14)
    const sharedGeos = {
      sphere: new THREE.SphereGeometry(0.41, 32, 32),
      outputSphere: new THREE.SphereGeometry(0.52, 36, 36),
      innerCore: new THREE.SphereGeometry(0.22, 18, 18),
      deadRing: new THREE.TorusGeometry(0.44, 0.012, 8, 36),
      ghost: new THREE.IcosahedronGeometry(0.44, 1),
      normRing: new THREE.TorusGeometry(0.6, 0.018, 12, 48),
      boostRing: new THREE.TorusGeometry(0.53, 0.014, 10, 36),
      selectRing: new THREE.TorusGeometry(0.72, 0.028, 12, 48),
      xBar: new THREE.BoxGeometry(0.68, 0.036, 0.036),
      pulse: new THREE.SphereGeometry(0.085, 10, 10),
    };
    sharedGeosRef.current = sharedGeos;

    const netGroup = new THREE.Group();
    scene.add(netGroup);
    netGroupRef.current = netGroup;

    const pulseGroup = new THREE.Group();
    scene.add(pulseGroup);
    pulseGroupRef.current = pulseGroup;

    // Pool of 80 smooth signal pulse orbs
    const pool: PulseParticle[] = [];
    for (let i = 0; i < 80; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: COL_BLUE,
        transparent: true,
        opacity: 0,
      });
      const mesh = new THREE.Mesh(sharedGeos.pulse, mat);
      mesh.visible = false;
      pulseGroup.add(mesh);
      pool.push({ mesh, mat });
    }
    pulsesRef.current = pool;

    // Single shared Raycaster evaluated once per frame in animate() (Rules #25, #27, #29)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-99, -99);
    let pointerActive = false;
    let pointerDownPos = { x: 0, y: 0 };
    let hoveredMesh: THREE.Object3D | null = null;

    const updatePointerNDC = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const runRaycast = () => {
      raycaster.setFromCamera(pointer, camera);
      const neuronTargets: THREE.Object3D[] = [];
      for (const layer of neuronsRef.current) {
        for (const n of layer) neuronTargets.push(n.coreMesh);
      }
      const nHits = raycaster.intersectObjects(neuronTargets, false);
      if (nHits.length > 0) return nHits[0];

      const edgeTargets = edgesRef.current.map((e) => e.mesh);
      const eHits = raycaster.intersectObjects(edgeTargets, false);
      if (eHits.length > 0) return eHits[0];
      return null;
    };

    const handlePointerMove = (ev: PointerEvent) => {
      pointerActive = true;
      updatePointerNDC(ev.clientX, ev.clientY);
    };

    const handlePointerLeave = () => {
      pointerActive = false;
      if (hoveredMesh && hoveredMesh.userData.kind === "neuron") {
        gsap.to(hoveredMesh.scale, { x: 1, y: 1, z: 1, duration: 0.18 });
      }
      hoveredMesh = null;
      renderer.domElement.style.cursor = "grab";
    };

    const handlePointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
      updatePointerNDC(ev.clientX, ev.clientY);
    };

    const handlePointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(
        ev.clientX - pointerDownPos.x,
        ev.clientY - pointerDownPos.y
      );
      if (dist > 6) return;
      updatePointerNDC(ev.clientX, ev.clientY);
      const hit = runRaycast();
      if (!hit) {
        onSelectRef.current(null);
        return;
      }
      const ud = hit.object.userData;
      if (ud.kind === "neuron") {
        onSelectRef.current({
          type: "neuron",
          layerIdx: ud.layerIdx,
          neuronIdx: ud.neuronIdx,
        });
      } else if (ud.kind === "edge") {
        onSelectRef.current({
          type: "edge",
          layerIdx: ud.layerIdx,
          fromIdx: ud.fromIdx,
          toIdx: ud.toIdx,
        });
      }
    };

    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerleave", handlePointerLeave);
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);

    // Container-aware ResizeObserver (rAF-throttled)
    let resizeRaf = 0;
    const resizeObserver = new ResizeObserver(() => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        if (!container) return;
        const w = container.clientWidth || 800;
        const h = container.clientHeight || 540;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
    });
    resizeObserver.observe(container);

    // Display-synced loop using setAnimationLoop + visibility pause (Rules #30, #31, #34)
    let elapsed = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (!reducedMotionRef.current) {
        elapsed += dt;
      }

      // Per-frame hover raycast (Rule #25 & #29)
      if (pointerActive) {
        const hit = runRaycast();
        const hitObj = hit ? hit.object : null;
        if (hitObj !== hoveredMesh) {
          if (hoveredMesh && hoveredMesh.userData.kind === "neuron") {
            gsap.to(hoveredMesh.scale, { x: 1, y: 1, z: 1, duration: 0.18 });
          }
          hoveredMesh = hitObj;
          renderer.domElement.style.cursor = hoveredMesh ? "pointer" : "grab";
          if (hoveredMesh && hoveredMesh.userData.kind === "neuron") {
            gsap.to(hoveredMesh.scale, {
              x: 1.14,
              y: 1.14,
              z: 1.14,
              duration: 0.18,
            });
          }
        }
      }

      // Subtle architectural astrolabe ring motion (disabled if reduced-motion)
      if (!reducedMotionRef.current) {
        for (const layer of neuronsRef.current) {
          for (const nv of layer) {
            if (nv.normRing.visible) {
              nv.normRing.rotation.z = elapsed * 0.55 + nv.neuronIdx * 0.45;
              nv.normRing.rotation.x =
                Math.PI * 0.4 + Math.sin(elapsed * 0.9 + nv.neuronIdx) * 0.1;
            }
            if (nv.dropXGroup.visible) {
              nv.dropXGroup.rotation.z = elapsed * 0.45;
            }
            if (nv.selectRing.visible) {
              nv.selectRing.rotation.z = -elapsed * 1.1;
            }
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    renderer.setAnimationLoop(animate);

    const handleVisibility = () => {
      if (document.hidden) {
        renderer.setAnimationLoop(null);
      } else {
        lastTime = performance.now();
        renderer.setAnimationLoop(animate);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      renderer.setAnimationLoop(null);
      document.removeEventListener("visibilitychange", handleVisibility);
      mq.removeEventListener("change", onMotionChange);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerleave", handlePointerLeave);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);

      disposeObjectTree(netGroup);
      for (const p of pool) {
        p.tween?.kill();
        p.mat.dispose();
      }
      Object.values(sharedGeos).forEach((g) => g.dispose());
      grid.geometry.dispose();
      gridMat.dispose();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Smooth GSAP Camera Preset Transitions
  useEffect(() => {
    if (!cameraRef.current || !controlsRef.current || cameraPreset.id === 0) return;
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    const vFov = THREE.MathUtils.degToRad(44);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(0.6, cam.aspect));
    const fitZ = Math.max(15, Math.min(32, (14.2 / 2 / Math.tan(hFov / 2)) * 1.15));
    const targets: Record<typeof cameraPreset.view, [number, number, number]> = {
      overview: [0, 1.1, fitZ],
      side: [fitZ * 0.7, 1.2, fitZ * 0.65],
      front: [0, 0.1, fitZ * 1.06],
      top: [0, fitZ * 0.85, fitZ * 0.38],
    };
    const [tx, ty, tz] = targets[cameraPreset.view];
    const dur = reducedMotionRef.current ? 0.01 : 0.75;
    gsap.to(cam.position, { x: tx, y: ty, z: tz, duration: dur, ease: "power3.inOut" });
    gsap.to(ctrl.target, { x: 0, y: -0.15, z: 0, duration: dur, ease: "power3.inOut" });
  }, [cameraPreset]);

  // Topology rebuild + live visual sync
  useEffect(() => {
    const netGroup = netGroupRef.current;
    const sharedGeos = sharedGeosRef.current;
    if (!netGroup || !sharedGeos) return;

    const sizes = snapshot.layers.map((l) => l.length);
    const topoKey = sizes.join("-");

    if (topoKey !== topologyKeyRef.current) {
      topologyKeyRef.current = topoKey;

      // Properly dispose old GPU resources before rebuilding (Rules #15 & #20)
      disposeObjectTree(netGroup);
      while (netGroup.children.length > 0) {
        netGroup.remove(netGroup.children[0]);
      }
      for (const p of pulsesRef.current) {
        p.tween?.kill();
        p.mesh.visible = false;
      }

      const numLayers = sizes.length;
      const xSpan = Math.min(13.0, Math.max(8.0, (numLayers - 1) * 3.4));
      const xSpacing = numLayers > 1 ? xSpan / (numLayers - 1) : 0;

      // Auto-frame camera smoothly whenever layer topology changes
      if (cameraRef.current) {
        const cam = cameraRef.current;
        const vFov = THREE.MathUtils.degToRad(44);
        const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(0.6, cam.aspect));
        const totalW = xSpan + 4.4;
        const maxCount = Math.max(...sizes);
        const totalH = Math.max(8.2, maxCount * 1.62 + 2.8);
        const fitZ =
          Math.max(totalW / 2 / Math.tan(hFov / 2), totalH / 2 / Math.tan(vFov / 2)) *
          1.15;
        gsap.to(cam.position, {
          x: 0,
          y: 1.0,
          z: Math.max(14.5, Math.min(34, fitZ)),
          duration: reducedMotionRef.current ? 0.01 : 0.6,
          ease: "power2.out",
        });
      }

      const neuronVisuals: NeuronVisual[][] = [];
      const headerVisuals: LayerHeaderVisual[] = [];

      for (let lIdx = 0; lIdx < numLayers; lIdx++) {
        const layerNeurons = snapshot.layers[lIdx];
        const count = layerNeurons.length;
        const x = -xSpan / 2 + lIdx * xSpacing;
        const yStep = count > 6 ? 1.24 : count > 4 ? 1.48 : 1.78;
        const yStart = ((count - 1) * yStep) / 2 + 0.25;

        const colVisuals: NeuronVisual[] = [];

        for (let j = 0; j < count; j++) {
          const nData = layerNeurons[j];
          const y = yStart - j * yStep;
          const z =
            count >= 5
              ? Math.sin((j / Math.max(1, count - 1)) * Math.PI) * 0.65 - 0.32
              : 0;
          const pos = new THREE.Vector3(x, y, z);

          const group = new THREE.Group();
          group.position.copy(pos);

          if (!reducedMotionRef.current) {
            group.scale.set(0.01, 0.01, 0.01);
            gsap.to(group.scale, {
              x: 1,
              y: 1,
              z: 1,
              duration: 0.45,
              delay: lIdx * 0.05 + j * 0.02,
              ease: "back.out(1.4)",
            });
          }

          // Sculpted Glass Shell
          const coreMat = new THREE.MeshPhysicalMaterial({
            color: COL_BLUE,
            emissive: COL_BLUE,
            emissiveIntensity: 0.35,
            roughness: 0.22,
            metalness: 0.1,
            clearcoat: 0.65,
            clearcoatRoughness: 0.18,
            transparent: true,
            opacity: 0.92,
          });
          const coreMesh = new THREE.Mesh(
            nData.kind === "output" ? sharedGeos.outputSphere : sharedGeos.sphere,
            coreMat
          );
          coreMesh.userData = { kind: "neuron", layerIdx: lIdx, neuronIdx: j };
          group.add(coreMesh);

          // Inner luminous nucleus (scales with activation!)
          const innerMat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.6,
          });
          const innerMesh = new THREE.Mesh(sharedGeos.innerCore, innerMat);
          group.add(innerMesh);

          // Subtle dormant equatorial ring for Dead ReLU (0.00)
          const deadRingMat = new THREE.MeshBasicMaterial({
            color: 0x52525b,
            transparent: true,
            opacity: 0.55,
          });
          const deadRing = new THREE.Mesh(sharedGeos.deadRing, deadRingMat);
          deadRing.rotation.x = Math.PI / 2.2;
          deadRing.visible = false;
          group.add(deadRing);

          // Ghost wireframe for Dropped-Out neuron
          const ghostWireMat = new THREE.MeshBasicMaterial({
            color: COL_CORAL,
            wireframe: true,
            transparent: true,
            opacity: 0.58,
          });
          const ghostWireMesh = new THREE.Mesh(sharedGeos.ghost, ghostWireMat);
          ghostWireMesh.visible = false;
          group.add(ghostWireMesh);

          // Minimal crossed X-bars for Dropped-Out state
          const dropXGroup = new THREE.Group();
          const xMat = new THREE.MeshBasicMaterial({
            color: COL_CORAL,
            transparent: true,
            opacity: 0.9,
          });
          const bar1 = new THREE.Mesh(sharedGeos.xBar, xMat);
          bar1.rotation.z = Math.PI / 4;
          const bar2 = new THREE.Mesh(sharedGeos.xBar, xMat);
          bar2.rotation.z = -Math.PI / 4;
          bar2.userData.sharedMat = true;
          dropXGroup.add(bar1, bar2);
          dropXGroup.position.z = 0.42;
          dropXGroup.visible = false;
          group.add(dropXGroup);

          // Razor-thin BatchNorm / LayerNorm orbital ring
          const normRingMat = new THREE.MeshBasicMaterial({
            color: COL_BLUE,
            transparent: true,
            opacity: 0.72,
          });
          const normRing = new THREE.Mesh(sharedGeos.normRing, normRingMat);
          normRing.visible = false;
          group.add(normRing);

          // Inverted Dropout Survivor Boost Ring
          const boostRingMat = new THREE.MeshBasicMaterial({
            color: COL_GOLD,
            transparent: true,
            opacity: 0.65,
          });
          const boostRing = new THREE.Mesh(sharedGeos.boostRing, boostRingMat);
          boostRing.visible = false;
          group.add(boostRing);

          // Crisp Warm Gold Selection Halo
          const selectRingMat = new THREE.MeshBasicMaterial({
            color: COL_GOLD,
            transparent: true,
            opacity: 0.92,
          });
          const selectRing = new THREE.Mesh(sharedGeos.selectRing, selectRingMat);
          selectRing.visible = false;
          group.add(selectRing);

          // Clean Borderless 3Blue1Brown Floating Typography
          const labelCanvas = document.createElement("canvas");
          labelCanvas.width = 256;
          labelCanvas.height = 104;
          const labelCtx = labelCanvas.getContext("2d")!;
          const labelTex = new THREE.CanvasTexture(labelCanvas);
          labelTex.minFilter = THREE.LinearFilter;
          const spriteMat = new THREE.SpriteMaterial({
            map: labelTex,
            transparent: true,
            depthTest: false,
          });
          const labelSprite = new THREE.Sprite(spriteMat);
          labelSprite.scale.set(1.42, 0.58, 1);
          labelSprite.position.set(
            nData.kind === "input" ? -1.12 : nData.kind === "output" ? 1.24 : 0,
            nData.kind === "hidden" ? -0.76 : 0,
            0.35
          );
          group.add(labelSprite);

          netGroup.add(group);

          colVisuals.push({
            group,
            coreMesh,
            coreMat,
            innerMesh,
            innerMat,
            deadRing,
            ghostWireMesh,
            ghostWireMat,
            dropXGroup,
            normRing,
            normRingMat,
            boostRing,
            boostRingMat,
            selectRing,
            selectRingMat,
            labelSprite,
            labelCanvas,
            labelCtx,
            labelTex,
            lastLabelText: "",
            layerIdx: lIdx,
            neuronIdx: j,
            position: pos,
          });
        }

        neuronVisuals.push(colVisuals);

        // Minimal Layer Header Sprite
        const hCanvas = document.createElement("canvas");
        hCanvas.width = 360;
        hCanvas.height = 96;
        const hCtx = hCanvas.getContext("2d")!;
        const hTex = new THREE.CanvasTexture(hCanvas);
        hTex.minFilter = THREE.LinearFilter;
        const hSprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: hTex,
            transparent: true,
            depthTest: false,
          })
        );
        hSprite.position.set(x, Math.max(3.6, yStart + 1.35), 0);
        hSprite.scale.set(3.0, 0.8, 1);
        netGroup.add(hSprite);

        // LayerNorm subtle vertical wireframe column
        let layerNormBand: THREE.Mesh | undefined;
        let layerNormBandMat: THREE.MeshBasicMaterial | undefined;
        if (lIdx > 0 && lIdx < numLayers - 1) {
          const bandH = Math.max(1.8, (count - 1) * yStep + 1.3);
          const bandGeo = new THREE.BoxGeometry(0.08, bandH, 1.3);
          layerNormBandMat = new THREE.MeshBasicMaterial({
            color: COL_LAVENDER,
            transparent: true,
            opacity: 0.16,
            wireframe: true,
          });
          layerNormBand = new THREE.Mesh(bandGeo, layerNormBandMat);
          layerNormBand.userData.ownGeo = true;
          layerNormBand.position.set(x, 0.25, 0);
          layerNormBand.visible = false;
          netGroup.add(layerNormBand);
        }

        headerVisuals.push({
          sprite: hSprite,
          canvas: hCanvas,
          ctx: hCtx,
          tex: hTex,
          layerNormBand,
          layerNormBandMat,
          lastText: "",
        });
      }

      // Build smooth curved Cubic Bezier synaptic fibers (signature 3Blue1Brown flow!)
      const edgeVisuals: EdgeVisual[] = [];
      for (let lIdx = 0; lIdx < numLayers - 1; lIdx++) {
        const fromLayer = neuronVisuals[lIdx];
        const toLayer = neuronVisuals[lIdx + 1];
        for (let k = 0; k < fromLayer.length; k++) {
          for (let j = 0; j < toLayer.length; j++) {
            const start = fromLayer[k].position;
            const end = toLayer[j].position;
            const dx = end.x - start.x;
            const curve = new THREE.CubicBezierCurve3(
              start.clone(),
              new THREE.Vector3(start.x + dx * 0.44, start.y, start.z),
              new THREE.Vector3(end.x - dx * 0.44, end.y, end.z),
              end.clone()
            );
            const tubeGeo = new THREE.TubeGeometry(curve, 18, 0.022, 6, false);
            const mat = new THREE.MeshBasicMaterial({
              color: COL_BLUE,
              transparent: true,
              opacity: 0.3,
              depthWrite: false,
            });
            const mesh = new THREE.Mesh(tubeGeo, mat);
            mesh.userData = {
              kind: "edge",
              ownGeo: true,
              layerIdx: lIdx,
              fromIdx: k,
              toIdx: j,
            };
            netGroup.add(mesh);

            edgeVisuals.push({
              mesh,
              mat,
              curve,
              layerIdx: lIdx,
              fromIdx: k,
              toIdx: j,
            });
          }
        }
      }

      neuronsRef.current = neuronVisuals;
      edgesRef.current = edgeVisuals;
      headersRef.current = headerVisuals;
    }

    // =========================================================================
    // LIVE FRAME STATE SYNC
    // =========================================================================
    const isBN = config.normalization === "batchnorm";
    const isLN = config.normalization === "layernorm";
    const showNorm = isBN || isLN;

    for (let lIdx = 0; lIdx < snapshot.layers.length; lIdx++) {
      const layerData = snapshot.layers[lIdx];
      const layerVis = neuronsRef.current[lIdx];
      if (!layerVis) continue;

      for (let j = 0; j < layerData.length; j++) {
        const nd = layerData[j];
        const nv = layerVis[j];
        if (!nv) continue;

        const isSelected =
          selected?.type === "neuron" &&
          selected.layerIdx === lIdx &&
          selected.neuronIdx === j;

        nv.selectRing.visible = isSelected;
        nv.labelSprite.visible = showLabels;

        if (nd.dropped) {
          nv.coreMat.color.setHex(0x181014);
          nv.coreMat.emissive.setHex(0x3f1219);
          nv.coreMat.emissiveIntensity = 0.2;
          nv.coreMat.opacity = 0.22;
          nv.innerMesh.visible = false;
          nv.deadRing.visible = false;
          nv.ghostWireMesh.visible = true;
          nv.dropXGroup.visible = true;
          nv.boostRing.visible = false;
          nv.normRing.visible = false;
        } else {
          nv.ghostWireMesh.visible = false;
          nv.dropXGroup.visible = false;
          nv.coreMat.opacity = 0.92;

          const mag = Math.min(
            1,
            Math.abs(nd.activation) / (nd.kind === "output" ? 1 : 1.55)
          );

          if (nd.kind === "input") {
            const c = nd.activation >= 0 ? COL_BLUE : COL_LAVENDER;
            nv.coreMat.color.setHex(c);
            nv.coreMat.emissive.setHex(c);
            nv.coreMat.emissiveIntensity = 0.28 + mag * 0.65;
            nv.innerMesh.visible = true;
            nv.innerMesh.scale.setScalar(0.55 + mag * 0.6);
            nv.innerMat.color.setHex(0xf4f4f5);
            nv.innerMat.opacity = 0.35 + mag * 0.4;
            nv.deadRing.visible = false;
            nv.normRing.visible = false;
            nv.boostRing.visible = false;
          } else if (nd.kind === "output") {
            const p = Math.max(0, Math.min(1, nd.activation));
            const c = new THREE.Color(COL_CORAL).lerp(new THREE.Color(COL_SAGE), p);
            nv.coreMat.color.copy(c);
            nv.coreMat.emissive.copy(c);
            nv.coreMat.emissiveIntensity = 0.4 + Math.abs(p - 0.5) * 0.95;
            nv.innerMesh.visible = true;
            nv.innerMesh.scale.setScalar(0.8 + Math.abs(p - 0.5) * 0.55);
            nv.innerMat.color.setHex(0xffffff);
            nv.innerMat.opacity = 0.55;
            nv.deadRing.visible = false;
            nv.normRing.visible = false;
            nv.boostRing.visible = false;
          } else if (nd.dead) {
            nv.coreMat.color.setHex(0x1c1c22);
            nv.coreMat.emissive.setHex(0x09090b);
            nv.coreMat.emissiveIntensity = 0.05;
            nv.innerMesh.visible = false;
            nv.deadRing.visible = true;
            nv.boostRing.visible = false;
          } else {
            nv.deadRing.visible = false;
            nv.innerMesh.visible = true;
            nv.innerMesh.scale.setScalar(0.45 + mag * 0.72);

            if (stepPhase === "backward") {
              const gHeat = Math.min(1, Math.abs(nd.gradZ) * 16);
              const gCol = new THREE.Color(0x27272a).lerp(
                new THREE.Color(COL_CORAL),
                0.25 + gHeat * 0.75
              );
              nv.coreMat.color.copy(gCol);
              nv.coreMat.emissive.copy(gCol);
              nv.coreMat.emissiveIntensity = 0.25 + gHeat * 1.1;
              nv.innerMat.color.setHex(COL_GOLD);
              nv.innerMat.opacity = 0.3 + gHeat * 0.5;
            } else {
              // Blend Cerulean -> Warm Brass Gold as activation strengthens (iconic 3B1B warmth!)
              const baseCol =
                nd.activation >= 0
                  ? new THREE.Color(COL_BLUE).lerp(new THREE.Color(COL_GOLD), mag)
                  : new THREE.Color(COL_LAVENDER);
              nv.coreMat.color.copy(baseCol);
              nv.coreMat.emissive.copy(baseCol);
              nv.coreMat.emissiveIntensity = 0.22 + mag * 0.85;
              nv.innerMat.color.setHex(0xfffbeb);
              nv.innerMat.opacity = 0.25 + mag * 0.55;
            }

            nv.boostRing.visible =
              !config.evalMode && config.dropoutRate > 0 && nd.dropoutScale > 1.01;
          }

          if (nd.kind === "hidden" && showNorm) {
            nv.normRing.visible = true;
            nv.normRingMat.color.setHex(isBN ? COL_BLUE : COL_LAVENDER);
            const gScale = Math.max(0.68, Math.min(1.38, Math.abs(nd.gamma)));
            nv.normRing.scale.setScalar(gScale);
            nv.normRingMat.opacity = stepPhase === "normalize" ? 0.95 : 0.65;
          } else if (nd.kind === "hidden") {
            nv.normRing.visible = false;
          }
        }

        // Crisp borderless 3B1B label update
        let topText = nd.label;
        let subText = nd.activation.toFixed(2);
        let topCol = "#e4e4e7";
        let subCol = "#a1a1aa";

        if (nd.dropped) {
          subText = "DROP";
          topCol = "#fca5a5";
          subCol = "#e06c75";
        } else if (nd.dead) {
          subText = "0.00";
          topCol = "#71717a";
          subCol = "#52525b";
        } else if (nd.kind === "output") {
          topText = `ŷ = ${nd.activation.toFixed(2)}`;
          subText = `y=${snapshot.sampleLabel} · L=${snapshot.sampleLoss.toFixed(2)}`;
          topCol = nd.activation >= 0.5 ? "#73c991" : "#e06c75";
          subCol = "#d4d4d8";
        } else if (stepPhase === "backward") {
          subText = `∂z ${nd.gradZ >= 0 ? "+" : ""}${nd.gradZ.toFixed(3)}`;
          subCol = "#e06c75";
        } else if (nd.kind === "hidden" && nd.dropoutScale > 1.01) {
          subText = `${nd.activation.toFixed(2)} ×${nd.dropoutScale.toFixed(1)}`;
          subCol = "#f0c674";
        }

        const key = `${topText}|${subText}|${topCol}|${subCol}`;
        if (key !== nv.lastLabelText) {
          nv.lastLabelText = key;
          drawMinimalLabel(
            nv.labelCtx,
            nv.labelCanvas,
            topText,
            subText,
            topCol,
            subCol
          );
          nv.labelTex.needsUpdate = true;
        }
      }

      // Layer Header
      const hv = headersRef.current[lIdx];
      if (hv) {
        hv.sprite.visible = showLabels;
        const isFirst = lIdx === 0;
        const isLast = lIdx === snapshot.layers.length - 1;
        let title = isFirst ? "INPUT" : isLast ? "OUTPUT" : `HIDDEN ${lIdx}`;
        let sub = `${layerData.length} units`;
        let col = "#d4d4d8";

        if (!isFirst && !isLast) {
          const tel = snapshot.telemetry[lIdx - 1];
          if (isBN) {
            title = `HIDDEN ${lIdx} · BN`;
            sub = `μ ${tel?.bnMean.toFixed(2) ?? "0"}  σ² ${tel?.bnVar.toFixed(2) ?? "1"}`;
            col = "#58c4dd";
          } else if (isLN) {
            title = `HIDDEN ${lIdx} · LN`;
            sub = "per-sample norm";
            col = "#b497e7";
          } else {
            sub = `|∇| ${tel ? tel.meanAbsGrad.toFixed(4) : "0"}`;
          }
        } else if (isLast) {
          col = "#73c991";
          sub = config.loss === "bce" ? "Sigmoid · BCE" : "Sigmoid · MSE";
        }

        if (plain) sub = "";

        const key = `${title}|${sub}|${col}`;
        if (key !== hv.lastText) {
          hv.lastText = key;
          drawLayerHeader(hv.ctx, hv.canvas, title, sub, col);
          hv.tex.needsUpdate = true;
        }
        if (hv.layerNormBand) {
          hv.layerNormBand.visible = isLN;
        }
      }
    }

    // Update curved Bezier synapses
    const edgeLookup = new Map<string, (typeof snapshot.edges)[0]>();
    for (const e of snapshot.edges) {
      edgeLookup.set(`${e.layerIdx}-${e.fromIdx}-${e.toIdx}`, e);
    }

    for (const ev of edgesRef.current) {
      const ed = edgeLookup.get(`${ev.layerIdx}-${ev.fromIdx}-${ev.toIdx}`);
      if (!ed) continue;

      const isEdgeSelected =
        selected?.type === "edge" &&
        selected.layerIdx === ev.layerIdx &&
        selected.fromIdx === ev.fromIdx &&
        selected.toIdx === ev.toIdx;

      const connectedToSelected =
        selected?.type === "neuron" &&
        ((selected.layerIdx === ev.layerIdx && selected.neuronIdx === ev.fromIdx) ||
          (selected.layerIdx === ev.layerIdx + 1 && selected.neuronIdx === ev.toIdx));

      const hasSelection = selected !== null;

      if (ed.dropped) {
        ev.mat.color.setHex(COL_CORAL);
        ev.mat.opacity = 0.05;
      } else if (ed.pruned) {
        ev.mat.color.setHex(0x3f3f46);
        ev.mat.opacity = isEdgeSelected ? 0.85 : 0.04;
      } else if (isEdgeSelected) {
        ev.mat.color.setHex(COL_GOLD);
        ev.mat.opacity = 0.96;
      } else if (stepPhase === "backward") {
        const gAbs = Math.min(1, Math.abs(ed.gradWeight) * 14);
        ev.mat.color.setHex(gAbs > 0.1 ? COL_CORAL : 0x3f3f46);
        ev.mat.opacity = 0.09 + gAbs * 0.78;
      } else {
        const wAbs = Math.min(2.6, Math.abs(ed.weight));
        ev.mat.color.setHex(ed.weight >= 0 ? COL_BLUE : COL_CORAL);
        let alpha = 0.1 + Math.min(0.68, wAbs * 0.34);
        if (hasSelection) {
          alpha = connectedToSelected ? Math.max(0.75, alpha) : 0.04;
        }
        ev.mat.opacity = alpha;
      }
    }
  }, [snapshot, config, selected, stepPhase, showLabels]);

  // GSAP Signal Light Packets traveling cleanly along the Bezier synaptic curves!
  useEffect(() => {
    if (
      pulseTrigger.id === 0 ||
      edgesRef.current.length === 0 ||
      reducedMotionRef.current
    ) {
      return;
    }

    const snap = snapshotRef.current;
    const pool = pulsesRef.current;
    const edgeVisuals = edgesRef.current;
    const edgeDataMap = new Map<string, (typeof snap.edges)[0]>();
    for (const e of snap.edges) {
      edgeDataMap.set(`${e.layerIdx}-${e.fromIdx}-${e.toIdx}`, e);
    }

    const numWeightLayers = Math.max(1, snap.layers.length - 1);
    let cursor = 0;

    const launchDirection = (dir: "forward" | "backward", baseDelay: number) => {
      for (let l = 0; l < numWeightLayers; l++) {
        const layerIdx = dir === "forward" ? l : numWeightLayers - 1 - l;
        const ranked = edgeVisuals
          .filter((ev) => ev.layerIdx === layerIdx)
          .map((ev) => ({
            ev,
            ed: edgeDataMap.get(`${ev.layerIdx}-${ev.fromIdx}-${ev.toIdx}`),
          }))
          .filter((item) => item.ed && !item.ed.dropped && !item.ed.pruned)
          .sort((a, b) => {
            const va =
              dir === "forward" ? Math.abs(a.ed!.weight) : Math.abs(a.ed!.gradWeight);
            const vb =
              dir === "forward" ? Math.abs(b.ed!.weight) : Math.abs(b.ed!.gradWeight);
            return vb - va;
          })
          .slice(0, 12);

        for (const { ev, ed } of ranked) {
          if (!ed || cursor >= pool.length) break;
          const p = pool[cursor++];
          p.tween?.kill();

          const strength =
            dir === "forward"
              ? Math.min(1, 0.35 + Math.abs(ed.weight) * 0.42)
              : Math.min(1, Math.abs(ed.gradWeight) * 16);

          if (dir === "backward" && strength < 0.03) {
            p.mat.color.setHex(0x881337);
            p.mesh.scale.setScalar(0.35);
          } else {
            p.mat.color.setHex(
              dir === "forward"
                ? ed.weight >= 0
                  ? COL_BLUE
                  : COL_GOLD
                : COL_CORAL
            );
            p.mesh.scale.setScalar(0.55 + strength * 0.85);
          }

          const state = { t: dir === "forward" ? 0 : 1 };
          const targetT = dir === "forward" ? 1 : 0;
          const tmpPos = new THREE.Vector3();

          ev.curve.getPoint(state.t, tmpPos);
          p.mesh.position.copy(tmpPos);
          p.mesh.visible = true;
          p.mat.opacity = 0;

          const delay = baseDelay + l * 0.13 + Math.random() * 0.04;
          p.tween = gsap.to(state, {
            t: targetT,
            duration: 0.38,
            delay,
            ease: "power2.inOut",
            onStart: () => {
              p.mat.opacity = dir === "backward" ? Math.max(0.24, strength) : 0.95;
            },
            onUpdate: () => {
              ev.curve.getPoint(state.t, tmpPos);
              p.mesh.position.copy(tmpPos);
            },
            onComplete: () => {
              p.mat.opacity = 0;
              p.mesh.visible = false;
            },
          });
        }
      }
    };

    if (pulseTrigger.direction === "forward") {
      launchDirection("forward", 0);
    } else if (pulseTrigger.direction === "backward") {
      launchDirection("backward", 0);
    } else {
      launchDirection("forward", 0);
      launchDirection("backward", numWeightLayers * 0.13 + 0.18);
    }
  }, [pulseTrigger]);

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse 72% 62% at 50% 42%, #13141b 0%, #09090b 78%)",
      }}
    >
      {/* Full-bleed WebGL Stage */}
      <div ref={mountRef} className="h-full w-full flex-1" />

      {!plain && (<>
      {/* Top-Left Minimal Legend (Hairline, Non-Intrusive, Color + Shape) */}
      <div
        aria-label="3D network legend"
        className="pointer-events-none absolute left-3 top-3.5 right-44 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)] sm:left-4 sm:right-56 sm:gap-x-4"
      >
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#F0C674]" aria-hidden="true" />
          Live
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full border border-zinc-500 bg-zinc-900"
            aria-hidden="true"
          />
          Dead ReLU
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full border border-dashed border-[#E06C75]"
            aria-hidden="true"
          />
          Dropped
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-[2px] w-3.5 bg-[#58C4DD]" aria-hidden="true" />
          w &gt; 0
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-[2px] w-3.5 bg-[#E06C75]" aria-hidden="true" />
          w &lt; 0
        </span>
        {config.normalization !== "none" && (
          <span className="flex items-center gap-1.5">
            <span
              className={`h-2.5 w-2.5 rounded-full border ${
                config.normalization === "batchnorm"
                  ? "border-[#58C4DD]"
                  : "border-[#B497E7]"
              }`}
              aria-hidden="true"
            />
            {config.normalization === "batchnorm" ? "BatchNorm" : "LayerNorm"}
          </span>
        )}
      </div>

      {/* Top-Right Integrated 3D Viewport Controls (Blender/Figma style) */}
      <div className="absolute right-4 top-3 flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleEvalMode}
          aria-pressed={config.evalMode}
          aria-label={
            config.evalMode
              ? "Switch from Evaluation Mode to Training Mode"
              : "Switch from Training Mode to Evaluation Mode"
          }
          className={`flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition ${
            config.evalMode
              ? "border-[#73C991]/50 bg-[#73C991]/12 text-[#73C991]"
              : "border-[var(--border-default)] bg-[#101013]/85 text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          }`}
        >
          {config.evalMode ? (
            <>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Eval
            </>
          ) : (
            <>
              <FlaskConical className="h-3.5 w-3.5 text-[#58C4DD]" aria-hidden="true" />
              Train
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onCycleCamera}
          aria-label={`Cycle 3D camera view (currently ${cameraPreset.view})`}
          className="flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[#101013]/85 px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
        >
          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="capitalize">{cameraPreset.view}</span>
        </button>

        <button
          type="button"
          onClick={onToggleLabels}
          aria-pressed={showLabels}
          aria-label="Toggle 3D neuron value labels"
          className={`flex h-8 w-8 items-center justify-center rounded-md border transition ${
            showLabels
              ? "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
              : "border-[var(--border-default)] bg-[#101013]/85 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Tag className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      </>)}

      {/* Floating Bottom 3Blue1Brown Mathematical Subtitle Strip */}
      {children && (
        <div className="pointer-events-none absolute inset-x-4 bottom-3.5 z-10 flex justify-center">
          <div className="pointer-events-auto w-full max-w-3xl">{children}</div>
        </div>
      )}
    </div>
  );
};
