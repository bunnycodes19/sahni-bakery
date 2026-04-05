/* ═══════════════════════════════════════════════════
   SAHNI BAKERY — 3D Hero Scene (Three.js r128)
   - Multiple torus rings with independent 3D rotation axes
   - Gold particle field
   - Floating cake image plane
═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  let renderer, scene, camera, clock;
  let rings = [];
  let particles;
  let cakeMesh;
  let animFrame;
  let canvas;

  const GOLD = new THREE.Color(0xC9A84C);
  const GOLD_LIGHT = new THREE.Color(0xE8C87A);

  function init() {
    canvas = document.getElementById('hero-canvas');
    if (!canvas) return;

    // Renderer
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(canvas.offsetWidth, canvas.offsetHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    // Scene
    scene = new THREE.Scene();

    // Camera
    camera = new THREE.PerspectiveCamera(45, canvas.offsetWidth / canvas.offsetHeight, 0.1, 100);
    camera.position.set(0, 0, 9);

    // Clock
    clock = new THREE.Clock();

    // Lights
    const ambientLight = new THREE.AmbientLight(0xC9A84C, 0.4);
    scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(0xC9A84C, 1.8, 20);
    pointLight1.position.set(4, 3, 5);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0xE8C87A, 0.8, 15);
    pointLight2.position.set(-4, -2, 3);
    scene.add(pointLight2);

    const pointLight3 = new THREE.PointLight(0xffffff, 0.3, 10);
    pointLight3.position.set(0, 5, 2);
    scene.add(pointLight3);

    buildRings();
    buildParticles();
    buildCakePlane();
    animate();

    window.addEventListener('resize', onResize);
  }

  /* ─── TORUS RINGS ─── */
  function buildRings() {
    // Each ring: [radius, tubeRadius, rotSpeed, tiltX, tiltZ, colorMix]
    const configs = [
      { r: 2.8, tube: 0.025, speedX: 0.28, speedY: 0.14, speedZ: 0.07,  ax: 0.2,  az: 0.0,  bright: 1.0 },
      { r: 2.0, tube: 0.022, speedX: -0.18, speedY: 0.32, speedZ: -0.12, ax: 1.1,  az: 0.3,  bright: 0.85 },
      { r: 3.6, tube: 0.018, speedX: 0.10, speedY: -0.20, speedZ: 0.16,  ax: 0.5,  az: 0.7,  bright: 0.65 },
      { r: 1.4, tube: 0.020, speedX: -0.35, speedY: 0.15, speedZ: 0.22,  ax: 1.5,  az: -0.5, bright: 0.95 },
      { r: 4.2, tube: 0.014, speedX: 0.08, speedY: 0.11, speedZ: -0.09,  ax: 0.8,  az: 1.2,  bright: 0.4  },
    ];

    configs.forEach(cfg => {
      const geo = new THREE.TorusGeometry(cfg.r, cfg.tube, 20, 120);
      const mat = new THREE.MeshStandardMaterial({
        color: GOLD.clone().lerp(GOLD_LIGHT, cfg.bright * 0.5),
        metalness: 0.92,
        roughness: 0.08,
        emissive: new THREE.Color(0xC9A84C),
        emissiveIntensity: 0.12 * cfg.bright,
        transparent: true,
        opacity: 0.55 + cfg.bright * 0.35,
      });
      const mesh = new THREE.Mesh(geo, mat);
      // Initial orientation — tilt each ring differently so they span 3D
      mesh.rotation.x = cfg.ax;
      mesh.rotation.z = cfg.az;
      scene.add(mesh);
      rings.push({ mesh, ...cfg });
    });
  }

  /* ─── PARTICLE FIELD ─── */
  function buildParticles() {
    const COUNT = 180;
    const positions = new Float32Array(COUNT * 3);
    const sizes = new Float32Array(COUNT);

    for (let i = 0; i < COUNT; i++) {
      // Distribute in a sphere shell
      const theta = Math.random() * Math.PI * 2;
      const phi   = Math.acos(2 * Math.random() - 1);
      const r     = 2.5 + Math.random() * 3.5;
      positions[i * 3    ] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
      sizes[i] = 0.03 + Math.random() * 0.07;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    // Sprite-like circular point material
    const mat = new THREE.PointsMaterial({
      color: 0xC9A84C,
      size: 0.055,
      transparent: true,
      opacity: 0.7,
      sizeAttenuation: true,
      depthWrite: false,
    });

    particles = new THREE.Points(geo, mat);
    scene.add(particles);
  }

  /* ─── CAKE IMAGE PLANE ─── */
  function buildCakePlane() {
    // We create a soft glowing disc beneath the cake as a visual anchor
    const glowGeo = new THREE.CircleGeometry(1.6, 64);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xC9A84C,
      transparent: true,
      opacity: 0.07,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    cakeMesh = new THREE.Mesh(glowGeo, glowMat);
    cakeMesh.position.set(2.2, -0.6, 1);
    cakeMesh.rotation.x = -0.4;
    scene.add(cakeMesh);
  }

  /* ─── ANIMATE LOOP ─── */
  function animate() {
    animFrame = requestAnimationFrame(animate);
    const elapsed = clock.getElapsedTime();
    const delta   = clock.getDelta();

    // Each ring rotates on all three axes independently → true 3D tumble
    rings.forEach(r => {
      r.mesh.rotation.x += r.speedX * 0.016;
      r.mesh.rotation.y += r.speedY * 0.016;
      r.mesh.rotation.z += r.speedZ * 0.016;
    });

    // Particles drift slowly
    particles.rotation.y += 0.0008;
    particles.rotation.x  = Math.sin(elapsed * 0.12) * 0.08;

    // Glow disc breathes
    if (cakeMesh) {
      const pulse = 0.05 + Math.abs(Math.sin(elapsed * 0.8)) * 0.06;
      cakeMesh.material.opacity = pulse;
      cakeMesh.rotation.z += 0.003;
    }

    renderer.render(scene, camera);
  }

  function onResize() {
    if (!canvas || !renderer) return;
    const w = canvas.offsetWidth;
    const h = canvas.offsetHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }

  // Boot when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
