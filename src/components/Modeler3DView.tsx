import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { ChevronDown, ChevronUp, Flame, RotateCcw } from 'lucide-react';
import { NOZZLE_DIMENSIONS } from '../data/interactiveProductData';
import type { ModelerPreset } from '../types/app';

interface Modeler3DViewProps {
  initialPreset: ModelerPreset | null;
  onSendLengthToDilatation: (lengthMm: number, label: string) => void;
}

type FinishMode = 'steel' | 'inox' | 'titanium' | 'thermal';
type CameraViewPreset = 'iso' | 'front' | 'top' | 'nozzle';

interface ModelerConfig {
  nozzleLetter: 'A' | 'B' | 'C' | 'D';
  drops: 1 | 2 | 4 | 8;
  nozzleLengthMm: number;
  pitchXMm: number;
  pitchZMm: number;
  exploded: number; // 0..1
  finish: FinishMode;
  showMoldPlate: boolean;
  showPins: boolean;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();

function createBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c8cfd8';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const shade = 185 + Math.floor(Math.sin(y * 0.45) * 16 + (Math.random() - 0.5) * 18);
    ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 10})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
  grad.addColorStop(0, 'rgba(10, 15, 28, 0.55)');
  grad.addColorStop(0.55, 'rgba(10, 15, 28, 0.20)');
  grad.addColorStop(1, 'rgba(10, 15, 28, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  const step = 32;
  for (let i = 0; i <= 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getDropPositions(drops: 1 | 2 | 4 | 8, pitchX: number, pitchZ: number): [number, number][] {
  // Coordinates in scene units (1 unit = 50 mm)
  const px = pitchX / 50;
  const pz = pitchZ / 50;
  if (drops === 1) return [[0, 0]];
  if (drops === 2) return [[-px / 2, 0], [px / 2, 0]];
  if (drops === 4) {
    return [
      [-px / 2, -pz / 2],
      [px / 2, -pz / 2],
      [-px / 2, pz / 2],
      [px / 2, pz / 2],
    ];
  }
  // 8 drops: 4x2 grid
  const xs = [-1.5 * px * 0.65, -0.5 * px * 0.65, 0.5 * px * 0.65, 1.5 * px * 0.65];
  const zs = [-pz / 2, pz / 2];
  const res: [number, number][] = [];
  for (const x of xs) {
    for (const z of zs) {
      res.push([x, z]);
    }
  }
  return res;
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry.dispose();
      if (Array.isArray(m.material)) {
        m.material.forEach((mat) => mat.dispose());
      } else {
        m.material.dispose();
      }
    }
  });
}

export function Modeler3DView({
  initialPreset,
  onSendLengthToDilatation,
}: Modeler3DViewProps) {
  const [config, setConfig] = useState<ModelerConfig>({
    nozzleLetter: 'C',
    drops: 4,
    nozzleLengthMm: 125,
    pitchXMm: 140,
    pitchZMm: 110,
    exploded: 0,
    finish: 'steel',
    showMoldPlate: true,
    showPins: true,
  });

  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);

  // Refs for imperative Three.js bridge without remounting WebGL
  const configRef = useRef(config);
  configRef.current = config;

  const sceneRefs = useRef<{
    rebuildAssembly: () => void;
    setExplodedTarget: (val: number) => void;
    triggerCameraPreset: (preset: CameraViewPreset) => void;
  } | null>(null);

  // Sync incoming Interactive Product preset
  useEffect(() => {
    if (!initialPreset) return;
    const dim = NOZZLE_DIMENSIONS[initialPreset.nozzleLetter];
    setConfig((prev) => ({
      ...prev,
      nozzleLetter: initialPreset.nozzleLetter,
      drops: initialPreset.drops,
      nozzleLengthMm: dim.stdLengthsMm[1] ?? 125,
      showPins: initialPreset.energyKey !== 'no_energy',
    }));
  }, [initialPreset]);

  // Mount Three.js scene once
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('Contexte WebGL indisponible dans ce navigateur.');
      return;
    }

    const width = container.clientWidth || 1000;
    const height = container.clientHeight || 620;

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Contexte WebGL suspendu.');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const bgHex = 0x0f172a;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.042);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(5.4, 4.2, 6.2);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.2;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 1.4, 0);

    // Three-point warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x1e293b, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1e0, 1.85);
    keyLight.position.set(6, 9, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.9);
    rimLight.position.set(-6, 5, -6);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xffffff, 2.5, 5, 2);
      softbox.position.set(0, 6.5, 4);
      softbox.lookAt(0, 1.4, 0);
      scene.add(softbox);
    }

    // Procedural textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const metalTex = createBrushedMetalTexture();
    metalTex.anisotropy = maxAniso;
    const gridTex = createFloorGridTexture();
    gridTex.anisotropy = maxAniso;
    const shadowTex = createContactShadowTexture();

    // Floor plane + contact shadow
    const floorGeo = new THREE.PlaneGeometry(40, 40);
    const floorMat = new THREE.MeshStandardMaterial({
      map: gridTex,
      roughness: 0.85,
      metalness: 0.1,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const contactPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 8),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.7,
      })
    );
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = 0.015;
    scene.add(contactPlane);

    // Assembly root & animated sub-groups for exploded view
    const assemblyGroup = new THREE.Group();
    scene.add(assemblyGroup);

    let explodedCurrent = 0;
    let explodedTarget = 0;
    let camTransition: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;

    // Layer refs updated on rebuild
    let layers: {
      moldPlate?: THREE.Group;
      nozzleTips?: THREE.Group;
      heaters?: THREE.Group;
      nozzleBodies?: THREE.Group;
      manifold?: THREE.Group;
      valvePins?: THREE.Group;
      actuators?: THREE.Group;
      sprue?: THREE.Group;
      baseHeights: {
        nozzleH: number;
        manifoldY: number;
      };
    } = { baseHeights: { nozzleH: 2.5, manifoldY: 2.8 } };

    function rebuildAssembly() {
      const cfg = configRef.current;
      disposeObjectTree(assemblyGroup);
      assemblyGroup.clear();

      const dim = NOZZLE_DIMENSIONS[cfg.nozzleLetter];
      const scaleRadius = dim.outerMm / 50; // e.g. 28mm -> 0.56
      const nozzleH = cfg.nozzleLengthMm / 50; // e.g. 125mm -> 2.5
      const drops = getDropPositions(cfg.drops, cfg.pitchXMm, cfg.pitchZMm);

      // Compute bounding span for manifold
      let minX = 0;
      let maxX = 0;
      let minZ = 0;
      let maxZ = 0;
      drops.forEach(([x, z]) => {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minZ = Math.min(minZ, z);
        maxZ = Math.max(maxZ, z);
      });

      const margin = Math.max(0.6, scaleRadius * 1.45);
      const manifoldW = Math.max(1.4, maxX - minX + margin * 2);
      const manifoldD = Math.max(1.2, maxZ - minZ + margin * 2);
      const manifoldThickness = 0.72;
      const manifoldY = 0.35 + nozzleH + manifoldThickness / 2;

      // PBR Material Palette based on finish mode
      const isThermal = cfg.finish === 'thermal';
      const primaryColor =
        cfg.finish === 'titanium'
          ? 0x8b95a5
          : cfg.finish === 'inox'
          ? 0xdbe3ec
          : cfg.finish === 'thermal'
          ? 0x475569
          : 0x64748b;

      const manifoldMat = new THREE.MeshPhysicalMaterial({
        color: primaryColor,
        map: metalTex,
        metalness: cfg.finish === 'inox' ? 0.94 : 0.84,
        roughness: cfg.finish === 'inox' ? 0.16 : 0.32,
        anisotropy: 0.75,
        clearcoat: cfg.finish === 'inox' ? 0.25 : 0,
      });

      const nozzleBodyMat = new THREE.MeshPhysicalMaterial({
        color: cfg.finish === 'titanium' ? 0x9ca3af : 0x94a3b8,
        metalness: 0.9,
        roughness: 0.22,
        anisotropy: 0.6,
      });

      const tipMat = new THREE.MeshPhysicalMaterial({
        color: isThermal ? 0xf97316 : 0xd97706, // CuBe2 / Thermal highlight
        metalness: isThermal ? 0.45 : 0.92,
        roughness: 0.2,
        emissive: isThermal ? new THREE.Color(0xea580c) : new THREE.Color(0x000000),
        emissiveIntensity: isThermal ? 0.65 : 0,
      });

      const heaterMat = new THREE.MeshPhysicalMaterial({
        color: isThermal ? 0xfb923c : 0xb45309,
        metalness: isThermal ? 0.3 : 0.85,
        roughness: 0.28,
        emissive: isThermal ? new THREE.Color(0xf97316) : new THREE.Color(0x000000),
        emissiveIntensity: isThermal ? 0.85 : 0,
      });

      const darkCapMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.55,
        roughness: 0.48,
      });

      const pinMat = new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        metalness: 0.96,
        roughness: 0.12,
      });

      // Groups
      const moldPlateGroup = new THREE.Group();
      const tipsGroup = new THREE.Group();
      const heatersGroup = new THREE.Group();
      const bodiesGroup = new THREE.Group();
      const manifoldGroup = new THREE.Group();
      const pinsGroup = new THREE.Group();
      const actuatorsGroup = new THREE.Group();
      const sprueGroup = new THREE.Group();

      // 1. Optional Mold Cavity Reference Plate (y = 0.04..0.28)
      if (cfg.showMoldPlate) {
        const plateGeo = new THREE.BoxGeometry(manifoldW + 1.2, 0.22, manifoldD + 1.2);
        const plateMat = new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          roughness: 0.25,
          metalness: 0.1,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
        });
        const plate = new THREE.Mesh(plateGeo, plateMat);
        plate.position.y = 0.15;
        moldPlateGroup.add(plate);

        const edges = new THREE.EdgesGeometry(plateGeo);
        const wire = new THREE.LineSegments(
          edges,
          new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
        );
        wire.position.copy(plate.position);
        moldPlateGroup.add(wire);

        // Cooling channel tubes inside plate
        const coolMat = new THREE.MeshStandardMaterial({
          color: 0x0284c7,
          roughness: 0.35,
          metalness: 0.4,
        });
        [-manifoldD * 0.36, manifoldD * 0.36].forEach((cz) => {
          const tube = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, manifoldW + 1.15, 14),
            coolMat
          );
          tube.rotation.z = Math.PI / 2;
          tube.position.set(0, 0.15, cz);
          moldPlateGroup.add(tube);
        });
      }

      // 2. Manifold Block (ExtrudeGeometry with bevels)
      const hw = manifoldW / 2;
      const hd = manifoldD / 2;
      const cr = 0.14;
      const shape = new THREE.Shape();
      shape.moveTo(-hw + cr, -hd);
      shape.lineTo(hw - cr, -hd);
      shape.quadraticCurveTo(hw, -hd, hw, -hd + cr);
      shape.lineTo(hw, hd - cr);
      shape.quadraticCurveTo(hw, hd, hw - cr, hd);
      shape.lineTo(-hw + cr, hd);
      shape.quadraticCurveTo(-hw, hd, -hw, hd - cr);
      shape.lineTo(-hw, -hd + cr);
      shape.quadraticCurveTo(-hw, -hd, -hw + cr, -hd);

      const manifoldGeo = new THREE.ExtrudeGeometry(shape, {
        depth: manifoldThickness,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
      });
      manifoldGeo.rotateX(Math.PI / 2);
      manifoldGeo.center();
      const manifoldMesh = new THREE.Mesh(manifoldGeo, manifoldMat);
      manifoldMesh.position.y = manifoldY;
      manifoldMesh.castShadow = true;
      manifoldMesh.receiveShadow = true;
      manifoldGroup.add(manifoldMesh);

      // Manifold thermal runner groove lines / embedded heater strip
      const stripGeo = new THREE.BoxGeometry(manifoldW * 0.84, 0.06, manifoldD * 0.84);
      const stripEdges = new THREE.EdgesGeometry(stripGeo);
      const stripLines = new THREE.LineSegments(
        stripEdges,
        new THREE.LineBasicMaterial({
          color: isThermal ? 0xfb923c : 0x94a3b8,
          transparent: true,
          opacity: isThermal ? 0.9 : 0.45,
        })
      );
      stripLines.position.y = manifoldY + manifoldThickness / 2 + 0.042;
      manifoldGroup.add(stripLines);

      // 3. Sprue Bushing (LatheGeometry stepped profile on top of manifold)
      const spruePts = [
        new THREE.Vector2(0.08, 0),
        new THREE.Vector2(0.36, 0),
        new THREE.Vector2(0.36, 0.16),
        new THREE.Vector2(0.24, 0.18),
        new THREE.Vector2(0.24, 0.62),
        new THREE.Vector2(0.42, 0.62),
        new THREE.Vector2(0.42, 0.78),
        new THREE.Vector2(0.14, 0.78),
        new THREE.Vector2(0.14, 0.1),
      ];
      const sprueGeo = new THREE.LatheGeometry(spruePts, 32);
      const sprueMesh = new THREE.Mesh(sprueGeo, nozzleBodyMat);
      sprueMesh.position.y = manifoldY + manifoldThickness / 2 + 0.03;
      sprueMesh.castShadow = true;
      sprueGroup.add(sprueMesh);

      // Locating ring around sprue
      const ringGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.08, 32, 1, false);
      const ringMesh = new THREE.Mesh(ringGeo, darkCapMat);
      ringMesh.position.y = manifoldY + manifoldThickness / 2 + 0.06;
      sprueGroup.add(ringMesh);

      // 4. Per-drop Nozzles, Tips, Heaters, Valve Pins, Actuators
      drops.forEach(([dx, dz]) => {
        // Nozzle Body (LatheGeometry)
        const rOut = scaleRadius * 0.5;
        const rHead = rOut * 1.35;
        const bodyPts = [
          new THREE.Vector2(rOut * 0.4, 0.25),
          new THREE.Vector2(rOut * 0.85, 0.25),
          new THREE.Vector2(rOut, 0.42),
          new THREE.Vector2(rOut, nozzleH - 0.22),
          new THREE.Vector2(rHead, nozzleH - 0.18),
          new THREE.Vector2(rHead, nozzleH),
          new THREE.Vector2(rOut * 0.4, nozzleH),
        ];
        const bodyGeo = new THREE.LatheGeometry(bodyPts, 28);
        const bodyMesh = new THREE.Mesh(bodyGeo, nozzleBodyMat);
        bodyMesh.position.set(dx, 0.35, dz);
        bodyMesh.castShadow = true;
        bodiesGroup.add(bodyMesh);

        // Conical Nozzle Tip (CuBe2 / TZM)
        const tipPts = [
          new THREE.Vector2(0.015, 0),
          new THREE.Vector2(rOut * 0.35, 0.12),
          new THREE.Vector2(rOut * 0.72, 0.28),
          new THREE.Vector2(rOut * 0.72, 0.38),
          new THREE.Vector2(0.015, 0.38),
        ];
        const tipGeo = new THREE.LatheGeometry(tipPts, 24);
        const tipMesh = new THREE.Mesh(tipGeo, tipMat);
        tipMesh.position.set(dx, 0.26, dz);
        tipMesh.castShadow = true;
        tipsGroup.add(tipMesh);

        // Helical Heater Coil (TubeGeometry)
        const coilPts: THREE.Vector3[] = [];
        const turns = Math.max(5, Math.round(nozzleH * 3.2));
        const steps = turns * 12;
        const coilStartY = 0.72;
        const coilEndY = 0.35 + nozzleH - 0.34;
        const coilR = rOut * 1.08;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const angle = u * turns * Math.PI * 2;
          const y = coilStartY + u * (coilEndY - coilStartY);
          coilPts.push(new THREE.Vector3(dx + Math.cos(angle) * coilR, y, dz + Math.sin(angle) * coilR));
        }
        const coilCurve = new THREE.CatmullRomCurve3(coilPts);
        const coilGeo = new THREE.TubeGeometry(coilCurve, steps, 0.032, 8, false);
        const coilMesh = new THREE.Mesh(coilGeo, heaterMat);
        coilMesh.castShadow = true;
        heatersGroup.add(coilMesh);

        // Thermocouple wire lead to manifold
        const wireCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(dx + coilR, coilEndY, dz),
          new THREE.Vector3(dx + rHead * 1.15, coilEndY + 0.15, dz),
          new THREE.Vector3(dx + rHead * 1.15, manifoldY - 0.25, dz),
        ]);
        const wireMesh = new THREE.Mesh(
          new THREE.TubeGeometry(wireCurve, 12, 0.018, 6, false),
          darkCapMat
        );
        heatersGroup.add(wireMesh);

        // Valve Pin & Top Cylinder Actuator
        if (cfg.showPins) {
          const pinLen = nozzleH + manifoldThickness + 0.35;
          const pinGeo = new THREE.CylinderGeometry(
            rOut * 0.16,
            rOut * 0.14,
            pinLen,
            16
          );
          const pinMesh = new THREE.Mesh(pinGeo, pinMat);
          pinMesh.position.set(dx, 0.32 + pinLen / 2, dz);
          pinsGroup.add(pinMesh);

          // Hydraulic/Pneumatic Actuator cap above manifold
          const actGeo = new THREE.CylinderGeometry(rHead * 0.95, rHead * 0.95, 0.45, 24);
          const actMesh = new THREE.Mesh(actGeo, darkCapMat);
          actMesh.position.set(dx, manifoldY + manifoldThickness / 2 + 0.26, dz);
          actMesh.castShadow = true;
          actuatorsGroup.add(actMesh);

          const portGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.16, 12);
          const portMesh = new THREE.Mesh(portGeo, tipMat);
          portMesh.rotation.z = Math.PI / 2;
          portMesh.position.set(dx + rHead * 0.95, manifoldY + manifoldThickness / 2 + 0.28, dz);
          actuatorsGroup.add(portMesh);
        }
      });

      // Instanced manifold bolts (socket cap screws)
      const boltGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.12, 12);
      const boltPositions: [number, number][] = [
        [-hw + 0.2, -hd + 0.2],
        [hw - 0.2, -hd + 0.2],
        [-hw + 0.2, hd - 0.2],
        [hw - 0.2, hd - 0.2],
      ];
      const bolts = new THREE.InstancedMesh(boltGeo, darkCapMat, boltPositions.length);
      const dummy = new THREE.Object3D();
      boltPositions.forEach(([bx, bz], i) => {
        dummy.position.set(bx, manifoldY + manifoldThickness / 2 + 0.05, bz);
        dummy.updateMatrix();
        bolts.setMatrixAt(i, dummy.matrix);
      });
      bolts.instanceMatrix.needsUpdate = true;
      bolts.computeBoundingSphere();
      manifoldGroup.add(bolts);

      assemblyGroup.add(
        moldPlateGroup,
        tipsGroup,
        heatersGroup,
        bodiesGroup,
        manifoldGroup,
        pinsGroup,
        actuatorsGroup,
        sprueGroup
      );

      layers = {
        moldPlate: moldPlateGroup,
        nozzleTips: tipsGroup,
        heaters: heatersGroup,
        nozzleBodies: bodiesGroup,
        manifold: manifoldGroup,
        valvePins: pinsGroup,
        actuators: actuatorsGroup,
        sprue: sprueGroup,
        baseHeights: { nozzleH, manifoldY },
      };

      applyExplodedOffsets(explodedCurrent);
    }

    function applyExplodedOffsets(e: number) {
      if (layers.moldPlate) layers.moldPlate.position.y = -e * 0.45;
      if (layers.nozzleTips) layers.nozzleTips.position.y = -e * 0.15;
      if (layers.heaters) layers.heaters.position.y = e * 0.25;
      if (layers.nozzleBodies) layers.nozzleBodies.position.y = e * 0.55;
      if (layers.manifold) layers.manifold.position.y = e * 1.15;
      if (layers.valvePins) layers.valvePins.position.y = e * 1.85;
      if (layers.actuators) layers.actuators.position.y = e * 2.35;
      if (layers.sprue) layers.sprue.position.y = e * 2.55;
    }

    // Coalesced render loop & software WebGL pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const delta = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        let needsMore = false;

        // Smooth exploded damping
        if (Math.abs(explodedCurrent - explodedTarget) > 0.002) {
          explodedCurrent = THREE.MathUtils.damp(explodedCurrent, explodedTarget, 10, delta);
          applyExplodedOffsets(explodedCurrent);
          needsMore = true;
        } else if (explodedCurrent !== explodedTarget) {
          explodedCurrent = explodedTarget;
          applyExplodedOffsets(explodedCurrent);
        }

        // Smooth camera preset transition
        if (camTransition) {
          const factor = 1 - Math.exp(-8 * delta);
          camera.position.lerp(camTransition.pos, factor);
          controls.target.lerp(camTransition.target, factor);
          if (
            camera.position.distanceTo(camTransition.pos) < 0.03 &&
            controls.target.distanceTo(camTransition.target) < 0.03
          ) {
            camera.position.copy(camTransition.pos);
            controls.target.copy(camTransition.target);
            camTransition = null;
          } else {
            needsMore = true;
          }
        }

        const ctrlMoving = controls.update();
        if (ctrlMoving && !isSoftwareGl) {
          // OrbitControls damping settles over a few frames
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMore) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      camTransition = null;
    });

    rebuildAssembly();
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    sceneRefs.current = {
      rebuildAssembly: () => {
        rebuildAssembly();
        requestRender();
      },
      setExplodedTarget: (val: number) => {
        explodedTarget = val;
        requestRender();
      },
      triggerCameraPreset: (preset: CameraViewPreset) => {
        const midY = (layers.baseHeights.manifoldY || 2.8) * 0.55;
        if (preset === 'iso') {
          _vec3A.set(5.4, midY + 2.6, 6.2);
          _vec3B.set(0, midY, 0);
        } else if (preset === 'front') {
          _vec3A.set(0, midY + 0.4, 7.6);
          _vec3B.set(0, midY, 0);
        } else if (preset === 'top') {
          _vec3A.set(0.01, midY + 7.2, 0.2);
          _vec3B.set(0, midY, 0);
        } else {
          // nozzle closeup
          _vec3A.set(2.4, 1.35, 2.7);
          _vec3B.set(0, 0.9, 0);
        }
        camTransition = {
          pos: _vec3A.clone(),
          target: _vec3B.clone(),
        };
        requestRender();
      },
    };

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      disposeObjectTree(assemblyGroup);
      floorGeo.dispose();
      floorMat.dispose();
      metalTex.dispose();
      gridTex.dispose();
      shadowTex.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
      sceneRefs.current = null;
    };
  }, []);

  // Rebuild geometry when structural parameters change
  useEffect(() => {
    sceneRefs.current?.rebuildAssembly();
  }, [
    config.nozzleLetter,
    config.drops,
    config.nozzleLengthMm,
    config.pitchXMm,
    config.pitchZMm,
    config.finish,
    config.showMoldPlate,
    config.showPins,
  ]);

  // Smoothly animate exploded slider
  useEffect(() => {
    sceneRefs.current?.setExplodedTarget(config.exploded);
  }, [config.exploded]);

  const activeDim = NOZZLE_DIMENSIONS[config.nozzleLetter];

  return (
    <div className="max-w-[1400px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
      <div className="relative w-full h-[calc(100dvh-132px)] min-h-[500px] sm:min-h-[580px] rounded-2xl overflow-hidden border border-slate-800 bg-slate-900">
        {/* Isolated 3D WebGL mount */}
        <div ref={canvasMountRef} className="w-full h-full" />

        {webglError && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900 text-slate-200 text-sm">
            {webglError}
          </div>
        )}

        {/* Minimal Top-Left Dimensional Readout (no backdrop-filter over WebGL) */}
        <div
          className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10 rounded-xl border border-white/15 px-3.5 py-2.5 sm:px-4 sm:py-3 text-white max-w-[calc(100%-24px)] sm:max-w-sm"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)' }}
        >
          <p className="text-[11px] text-slate-400">
            Modélisateur 3D · Bloc Chaud & Buses
          </p>
          <h1 className="text-sm sm:text-base font-bold mt-0.5">
            Série {config.nozzleLetter} · {config.drops}{' '}
            {config.drops > 1 ? 'points' : 'point'}
          </h1>
          <div className="mt-2 grid grid-cols-3 gap-2.5 sm:gap-3 text-xs font-mono tabular-nums border-t border-white/10 pt-2">
            <div>
              <span className="block text-[10px] text-slate-400 font-sans">
                Longueur
              </span>
              <span className="text-sky-300 font-semibold">
                {config.nozzleLengthMm} mm
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-400 font-sans">
                Ø Canal / Corps
              </span>
              <span className="text-slate-100 font-semibold">
                {activeDim.boreMm}/{activeDim.outerMm} mm
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-400 font-sans">
                Entraxe
              </span>
              <span className="text-slate-100 font-semibold">
                {config.drops === 1
                  ? 'Mono'
                  : `${config.pitchXMm}×${config.pitchZMm}`}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onSendLengthToDilatation(
                config.nozzleLengthMm,
                `Buse 3D Série ${config.nozzleLetter} (L=${config.nozzleLengthMm} mm)`
              )
            }
            className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-orange-300 hover:text-orange-200 cursor-pointer"
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Calculer ΔL pour {config.nozzleLengthMm} mm</span>
          </button>
        </div>

        {/* Collapsible Unified Bottom Control Dock */}
        <div
          className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-10 w-[min(960px,95%)] transition-transform duration-200"
          style={{
            transform: hudCollapsed
              ? 'translate(-50%, calc(100% - 34px))'
              : 'translate(-50%, 0)',
          }}
        >
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setHudCollapsed((c) => !c)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-t-lg border border-b-0 border-white/15 text-[11px] font-semibold text-slate-200 cursor-pointer"
              style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
            >
              {hudCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Afficher les contrôles</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Masquer les contrôles</span>
                </>
              )}
            </button>
          </div>

          <div
            className="rounded-xl border border-white/15 p-3 sm:p-4 text-white space-y-3 max-h-[42dvh] overflow-y-auto"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
          >
            {/* Row 1: Series, Drops, Length, Exploded */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              {/* Nozzle Series */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400">Série</span>
                <div className="flex items-center gap-1 p-0.5 bg-slate-800 rounded-md">
                  {(['A', 'B', 'C', 'D'] as const).map((letter) => (
                    <button
                      key={letter}
                      type="button"
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          nozzleLetter: letter,
                          nozzleLengthMm: NOZZLE_DIMENSIONS[letter].stdLengthsMm[1],
                        }))
                      }
                      className={`px-2.5 py-1 text-xs font-mono font-bold rounded transition-colors cursor-pointer ${
                        config.nozzleLetter === letter
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {letter}
                    </button>
                  ))}
                </div>
              </div>

              {/* Drops */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400">Buses</span>
                <div className="flex items-center gap-1 p-0.5 bg-slate-800 rounded-md">
                  {([1, 2, 4, 8] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, drops: d }))}
                      className={`px-2.5 py-1 text-xs font-mono font-semibold rounded transition-colors cursor-pointer ${
                        config.drops === d
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              {/* Length Slider */}
              <div className="flex items-center gap-2.5 min-w-[170px] flex-1">
                <span className="text-[11px] text-slate-400 whitespace-nowrap">
                  Long.
                </span>
                <input
                  type="range"
                  min={60}
                  max={300}
                  step={5}
                  value={config.nozzleLengthMm}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      nozzleLengthMm: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-sky-500 cursor-pointer"
                />
                <span className="text-xs font-mono tabular-nums text-slate-200 w-12 text-right">
                  {config.nozzleLengthMm}
                </span>
              </div>

              {/* Exploded Slider */}
              <div className="flex items-center gap-2.5 min-w-[170px] flex-1">
                <span className="text-[11px] text-slate-400 whitespace-nowrap">
                  Éclatée
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={config.exploded}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      exploded: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-orange-500 cursor-pointer"
                />
                <span className="text-xs font-mono tabular-nums text-slate-200 w-9 text-right">
                  {Math.round(config.exploded * 100)}%
                </span>
              </div>
            </div>

            {/* Row 2: Finishes, Toggles, Camera Presets */}
            <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              {/* Finishes */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { id: 'steel', label: 'Acier P20' },
                    { id: 'inox', label: 'Inox Poli' },
                    { id: 'titanium', label: 'Titane' },
                    { id: 'thermal', label: 'Vue Thermique' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, finish: f.id }))}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      config.finish === f.id
                        ? 'border-sky-500 bg-sky-600/30 text-sky-200'
                        : 'border-white/10 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Option toggles */}
              <div className="flex items-center gap-3 text-[11px] text-slate-300">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showMoldPlate}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, showMoldPlate: e.target.checked }))
                    }
                    className="accent-sky-500"
                  />
                  <span>Plaque empreinte</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showPins}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, showPins: e.target.checked }))
                    }
                    className="accent-sky-500"
                  />
                  <span>Obturation</span>
                </label>
              </div>

              {/* Camera views */}
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'iso', label: 'Iso' },
                    { id: 'front', label: 'Face' },
                    { id: 'top', label: 'Dessus' },
                    { id: 'nozzle', label: 'Buse' },
                  ] as const
                ).map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => sceneRefs.current?.triggerCameraPreset(cam.id)}
                    className="px-2.5 py-1 text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {cam.label}
                  </button>
                ))}
                <button
                  type="button"
                  title="Réinitialiser vue"
                  onClick={() => {
                    setConfig((prev) => ({ ...prev, exploded: 0 }));
                    sceneRefs.current?.triggerCameraPreset('iso');
                  }}
                  className="p-1.5 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
