import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * Visor 3D sutil e interactivo para `public/models/planetmodel.glb`.
 * Órbitas minimalistas en naranja con esferas sencillas unicolor.
 */
const ORBIT_ORANGE = 0xe39300;

const SECTOR_ANGLES = {
  '': { yaw: 0.4, pitch: 0.2 },
  'Cráter Norte': { yaw: -0.75, pitch: 0.62 },
  'Subsuelo Alpha': { yaw: 1.35, pitch: -0.08 },
  'Zona Abisal': { yaw: -2.2, pitch: -0.42 },
};

const container = document.getElementById('planet-canvas-container');
const loaderOverlay = document.getElementById('planet-loader');

if (container) {
  initPlanetScene(container);
}

function initPlanetScene(host) {
  const width = host.clientWidth || 460;
  const height = host.clientHeight || 390;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
  camera.position.set(0, 0.5, 4.95);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  host.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.45;

  // Iluminación neutra y acentos cálidos naranja
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xfff1e6, 2.4);
  sunLight.position.set(5, 3.5, 4);
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(ORBIT_ORANGE, 1.45);
  rimLight.position.set(-4.5, -1.5, -3.5);
  scene.add(rimLight);

  const accentLight = new THREE.PointLight(0xf5a623, 0.9, 12);
  accentLight.position.set(2.5, -2.2, 2.2);
  scene.add(accentLight);

  const planetGroup = new THREE.Group();
  scene.add(planetGroup);

  // Tres órbitas sencillas con esferas diferenciadas por color de bioma
  const orbitConfigs = [
    {
      sector: 'Cráter Norte',
      color: 0x02bfe7,
      emissive: 0x044e61,
      radius: 1.72,
      tiltX: Math.PI * 0.38,
      tiltY: 0.32,
      speed: 0.42,
      phase: 0.6,
    },
    {
      sector: 'Subsuelo Alpha',
      color: 0xfbbf24,
      emissive: 0x6b4a04,
      radius: 1.98,
      tiltX: Math.PI * 0.48,
      tiltY: -0.26,
      speed: -0.28,
      phase: 2.3,
    },
    {
      sector: 'Zona Abisal',
      color: 0x2dd4bf,
      emissive: 0x0b4f47,
      radius: 2.24,
      tiltX: Math.PI * 0.42,
      tiltY: 0.52,
      speed: 0.19,
      phase: 4.1,
    },
  ];

  const orbitEntries = orbitConfigs.map((cfg) => createSimpleSphereOrbit(cfg));
  orbitEntries.forEach((entry) => scene.add(entry.group));

  let mixer = null;
  let targetYaw = SECTOR_ANGLES[''].yaw;
  let targetPitch = SECTOR_ANGLES[''].pitch;

  const gltfLoader = new GLTFLoader();
  gltfLoader.load(
    '/models/planetmodel.glb',
    (gltf) => {
      const model = gltf.scene;
      centerAndScaleModel(model, 2.5);
      planetGroup.add(model);

      if (gltf.animations && gltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(model);
        gltf.animations.forEach((clip) => mixer.clipAction(clip).play());
      }

      if (loaderOverlay) loaderOverlay.classList.add('is-hidden');
    },
    undefined,
    (err) => {
      console.warn('No se pudo cargar /models/planetmodel.glb:', err);
      if (loaderOverlay) loaderOverlay.classList.add('is-hidden');
    },
  );

  window.addEventListener('planet:sector-change', (event) => {
    const sector = event.detail?.sector ?? '';
    const preset = SECTOR_ANGLES[sector] || SECTOR_ANGLES[''];
    targetYaw = preset.yaw;
    targetPitch = preset.pitch;

    orbitEntries.forEach((entry) => {
      const isAll = sector === '';
      const isFocused = entry.sector === sector;
      entry.ring.material.opacity = isAll ? 0.34 : isFocused ? 0.72 : 0.16;
      entry.sphere.scale.setScalar(isFocused ? 1.35 : 1.0);
    });
  });

  const resizeObserver = new ResizeObserver(() => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(host);

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const delta = clock.getDelta();
    const elapsed = clock.getElapsedTime();

    if (mixer) {
      mixer.update(delta);
    }

    planetGroup.rotation.y += (targetYaw - planetGroup.rotation.y) * 0.035 + 0.0012;
    planetGroup.rotation.x += (targetPitch - planetGroup.rotation.x) * 0.035;
    targetYaw += 0.0012;

    orbitEntries.forEach((entry) => {
      const angle = elapsed * entry.speed + entry.phase;
      entry.sphere.position.set(
        Math.cos(angle) * entry.radius,
        Math.sin(angle) * entry.radius,
        0,
      );
    });

    controls.update();
    renderer.render(scene, camera);
  }

  animate();
}

function createSimpleSphereOrbit({
  sector,
  color,
  emissive,
  radius,
  tiltX,
  tiltY,
  speed,
  phase,
}) {
  const group = new THREE.Group();
  group.rotation.x = tiltX;
  group.rotation.y = tiltY;

  const segments = 160;
  const points = [];
  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    points.push(
      new THREE.Vector3(Math.cos(theta) * radius, Math.sin(theta) * radius, 0),
    );
  }

  const ringGeometry = new THREE.BufferGeometry().setFromPoints(points);
  const ringMaterial = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.34,
  });
  const ring = new THREE.LineLoop(ringGeometry, ringMaterial);
  group.add(ring);

  const sphereGeometry = new THREE.SphereGeometry(0.068, 24, 24);
  const sphereMaterial = new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: 0.5,
    roughness: 0.32,
    metalness: 0.15,
  });
  const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
  sphere.position.set(Math.cos(phase) * radius, Math.sin(phase) * radius, 0);
  group.add(sphere);

  return { sector, group, ring, sphere, radius, speed, phase };
}

function centerAndScaleModel(model, targetDiameter) {
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const maxAxis = Math.max(size.x, size.y, size.z) || 1;
  const scale = targetDiameter / maxAxis;

  model.scale.setScalar(scale);
  model.position.set(
    -center.x * scale,
    -center.y * scale,
    -center.z * scale,
  );
}
