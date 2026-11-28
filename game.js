import * as THREE from 'three';

const container = document.getElementById('game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x78c7ed);
scene.fog = new THREE.Fog(0x78c7ed, 80, 240);

const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 500);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
container.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xddeeff, 0x556677, 2));
const sun = new THREE.DirectionalLight(0xffffff, 2.5);
sun.position.set(-40, 80, 30);
sun.castShadow = true;
scene.add(sun);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshStandardMaterial({ color: 0x33445a }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Ciudad procedural
const buildings = [];
const buildingMat = new THREE.MeshStandardMaterial({ color: 0x596b80, roughness: 0.8 });
for (let i = 0; i < 45; i++) {
  const w = 7 + Math.random() * 8;
  const d = 7 + Math.random() * 8;
  const h = 16 + Math.random() * 48;
  const x = (Math.random() - 0.5) * 210;
  const z = (Math.random() - 0.5) * 210;
  if (Math.abs(x) < 12 && Math.abs(z) < 12) continue;
  const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), buildingMat);
  building.position.set(x, h / 2, z);
  building.castShadow = true;
  building.receiveShadow = true;
  scene.add(building);
  buildings.push(building);

  const windows = new THREE.PointLight(0xffd36b, 0.12, 12);
  windows.position.set(x, h * 0.65, z);
  scene.add(windows);
}

// Spider-Man estilizado
const hero = new THREE.Group();
const red = new THREE.MeshStandardMaterial({ color: 0xc91818, roughness: 0.55 });
const blue = new THREE.MeshStandardMaterial({ color: 0x174c9c, roughness: 0.55 });
const dark = new THREE.MeshStandardMaterial({ color: 0x101014 });

const torso = new THREE.Mesh(new THREE.CapsuleGeometry(1.15, 2.1, 6, 12), red);
torso.position.y = 3.1;
hero.add(torso);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), red);
head.position.y = 5.25;
hero.add(head);
for (const x of [-0.3, 0.3]) {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), dark);
  eye.scale.set(1.2, 1.8, 0.3);
  eye.position.set(x, 5.35, 0.73);
  eye.rotation.z = x * 0.35;
  hero.add(eye);
}
for (const x of [-1.45, 1.45]) {
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 2.1, 5, 8), red);
  arm.position.set(x, 3.25, 0);
  arm.rotation.z = x > 0 ? -0.25 : 0.25;
  hero.add(arm);
}
for (const x of [-0.58, 0.58]) {
  const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 2.5, 5, 8), blue);
  leg.position.set(x, 1.25, 0);
  hero.add(leg);
}
hero.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
hero.position.set(0, 0, 0);
scene.add(hero);

const clock = new THREE.Clock();
const keys = {};
let velocityY = 0;
let grounded = true;
let score = 0;
let webLine = null;

addEventListener('keydown', e => keys[e.code] = true);
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('mousedown', launchWeb);

function launchWeb() {
  if (webLine) scene.remove(webLine);
  const points = [hero.position.clone().add(new THREE.Vector3(0, 4.8, 0)), hero.position.clone().add(new THREE.Vector3((Math.random()-.5)*18, 12+Math.random()*16, -20-Math.random()*25))];
  webLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0xffffff, linewidth: 2 }));
  scene.add(webLine);
  score++;
  document.getElementById('score').textContent = `TELARAÑAS: ${score}`;
  setTimeout(() => { if (webLine) scene.remove(webLine); webLine = null; }, 350);
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.03);
  const forward = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const side = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const input = new THREE.Vector2(side, forward);
  if (input.length() > 0) {
    input.normalize();
    hero.position.x += input.x * 16 * dt;
    hero.position.z -= input.y * 16 * dt;
    hero.rotation.y = Math.atan2(input.x, input.y);
  }
  if ((keys.Space) && grounded) { velocityY = 10; grounded = false; }
  velocityY -= 22 * dt;
  hero.position.y += velocityY * dt;
  if (hero.position.y <= 0) { hero.position.y = 0; velocityY = 0; grounded = true; }
  const speed = input.length() * 16;
  document.getElementById('speed').textContent = `VELOCIDAD: ${Math.round(speed)}`;

  hero.position.x = THREE.MathUtils.clamp(hero.position.x, -115, 115);
  hero.position.z = THREE.MathUtils.clamp(hero.position.z, -115, 115);
  const targetCamera = hero.position.clone().add(new THREE.Vector3(0, 9, 17));
  camera.position.lerp(targetCamera, 1 - Math.pow(0.001, dt));
  camera.lookAt(hero.position.clone().add(new THREE.Vector3(0, 3, -4)));
  renderer.render(scene, camera);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

animate();
