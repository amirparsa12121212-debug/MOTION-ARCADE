import * as THREE from 'three';

export function mountPowerBattleScene(host, turn = 0) {
  if (!host) return { dispose() {} };
  const width = Math.max(320, host.clientWidth || 900);
  const height = Math.max(240, host.clientHeight || 320);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x071326, 12, 32);
  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 80);
  camera.position.set(0, 7.2, 13.5);
  camera.lookAt(0, 1.1, 0);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setSize(width, height);
  renderer.setClearColor(0x071326, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  host.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0x9fdfff, 0x10182c, 2.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(-5, 9, 7);
  scene.add(key);
  const cyan = new THREE.PointLight(0x34e7e0, 95, 18, 2);
  cyan.position.set(-5, 3, 0);
  scene.add(cyan);
  const violet = new THREE.PointLight(0x8866ff, 100, 18, 2);
  violet.position.set(5, 4, -1);
  scene.add(violet);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 80), new THREE.MeshStandardMaterial({ color: 0x0b1629, metalness: 0.48, roughness: 0.62 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.18;
  scene.add(floor);

  const platform = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.55, 0.32, 72), new THREE.MeshStandardMaterial({ color: 0x142947, metalness: 0.72, roughness: 0.32 }));
  platform.position.y = 0.02;
  scene.add(platform);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(5.08, 5.08, 0.08, 72), new THREE.MeshStandardMaterial({ color: 0x203c5c, metalness: 0.42, roughness: 0.48 }));
  top.position.y = 0.22;
  scene.add(top);
  const ringMaterial = new THREE.MeshStandardMaterial({ color: 0x42e7df, emissive: 0x1b999b, emissiveIntensity: 1.5, metalness: 0.55, roughness: 0.24 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(5.12, 0.055, 12, 100), ringMaterial);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.29;
  scene.add(ring);
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.018, 8, 90), new THREE.MeshBasicMaterial({ color: 0x8c7cff, transparent: true, opacity: 0.8 }));
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = 0.29;
  scene.add(innerRing);

  const pillars = [];
  for (const [x, z] of [[-5.8, -3.4], [5.8, -3.4], [-5.8, 3.4], [5.8, 3.4]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.22, 4.8, 12), new THREE.MeshStandardMaterial({ color: 0x233d61, metalness: 0.7, roughness: 0.28 }));
    post.position.set(x, 2.35, z);
    scene.add(post);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshBasicMaterial({ color: 0x62fff1 }));
    cap.position.set(x, 4.8, z);
    scene.add(cap);
    pillars.push(post, cap);
  }
  const beams = [];
  for (let i = 0; i < 6; i++) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 8.5, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x927cff : 0x48f5e8, transparent: true, opacity: 0.28 }));
    beam.position.set((i - 2.5) * 1.9, 4.5, -5.8);
    beam.rotation.z = (i - 2.5) * 0.07;
    scene.add(beam);
    beams.push(beam);
  }
  const particlesGeometry = new THREE.BufferGeometry();
  const positions = new Float32Array(180 * 3);
  for (let i = 0; i < 180; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 15;
    positions[i * 3 + 1] = Math.random() * 6 + 0.3;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 12;
  }
  particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particles = new THREE.Points(particlesGeometry, new THREE.PointsMaterial({ color: 0x91f9f0, size: 0.035, transparent: true, opacity: 0.68 }));
  scene.add(particles);

  let frame = 0, disposed = false, currentTurn = turn;
  const resize = () => {
    if (disposed) return;
    const w = Math.max(320, host.clientWidth || 900);
    const h = Math.max(240, host.clientHeight || 320);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  observer?.observe(host);
  const animate = () => {
    if (disposed) return;
    frame = requestAnimationFrame(animate);
    const t = performance.now() * 0.00022;
    ring.rotation.z = Math.sin(t) * 0.025;
    innerRing.rotation.z = -t * 0.14;
    particles.rotation.y = t * 0.035;
    camera.position.x = Math.sin(t + currentTurn * 0.42) * 0.72;
    camera.position.y = 7.1 + Math.sin(t * 0.7) * 0.16;
    camera.position.z = 13.5 - Math.min(currentTurn, 12) * 0.09 + Math.sin(t * 0.5) * 0.2;
    camera.lookAt(0, 1.05, 0);
    renderer.render(scene, camera);
  };
  resize();
  animate();
  return {
    setTurn(value) { currentTurn = Number(value) || 0; },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      renderer.dispose();
      scene.traverse(object => {
        object.geometry?.dispose();
        if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
        else object.material?.dispose();
      });
      host.replaceChildren();
    }
  };
}
