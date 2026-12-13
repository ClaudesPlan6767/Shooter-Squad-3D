```javascript
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $ = id => document.getElementById(id);

// SCENE
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87a9c2);
scene.fog = new THREE.Fog(0x87a9c2, 35, 100);

const camera = new THREE.PerspectiveCamera(
  75,
  innerWidth / innerHeight,
  0.1,
  150
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// LIGHTING
scene.add(new THREE.HemisphereLight(0xddeeff, 0x394454, 2));

const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(-15, 30, 12);
sun.castShadow = true;
scene.add(sun);

// MATERIALS
const mat = color => new THREE.MeshStandardMaterial({
  color,
  roughness: 0.85
});

// WORLD
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(110, 110),
  mat(0x536b55)
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const grid = new THREE.GridHelper(100, 50, 0x718a70, 0x718a70);
grid.position.y = 0.02;
scene.add(grid);

function box(x, y, z, sx, sy, sz, color) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(sx, sy, sz),
    mat(color)
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);

  return mesh;
}

// ARENA WALLS
for (let i = -4; i <= 4; i++) {
  box(i * 9, 1.5, -22, 5, 3, 4, 0x66727d);
  box(i * 9, 1.5, 22, 5, 3, 4, 0x66727d);
  box(-22, 1.5, i * 9, 4, 3, 5, 0x66727d);
  box(22, 1.5, i * 9, 4, 3, 5, 0x66727d);
}

// RANDOM OBSTACLES
for (let i = 0; i < 12; i++) {
  const x = (Math.random() - 0.5) * 38;
  const z = (Math.random() - 0.5) * 38;

  if (Math.abs(x) < 5 && Math.abs(z) < 5) continue;

  box(
    x, 0.8, z,
    2.5, 1.6, 2.5,
    [0x8b765b, 0x596c7d, 0x777b65][i % 3]
  );
}

// PLAYER
const player = {
  pos: new THREE.Vector3(0, 1.7, 0),
  vel: new THREE.Vector3(),
  yaw: 0,
  pitch: 0,
  hp: 100,
  score: 0
};

camera.position.copy(player.pos);

// GAME STATE
const keys = {};
let active = false;
let lastShot = 0;
let fireWas = false;
let prevJump = false;
let prevPause = false;

const targets = [];

// AVATAR
function makeAvatar(color) {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.42, 0.9, 4, 8),
    mat(color)
  );

  body.position.y = 0.85;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 12, 10),
    mat(0xd5b59b)
  );

  head.position.y = 1.65;
  group.add(head);

  scene.add(group);

  return group;
}

// PRACTICE TARGETS
function spawnTarget() {
  const obj = makeAvatar(0xe25b52);

  let x, z;

  do {
    x = (Math.random() - 0.5) * 36;
    z = (Math.random() - 0.5) * 36;
  } while (Math.abs(x) < 7 && Math.abs(z) < 7);

  obj.position.set(x, 0, z);

  targets.push({
    obj,
    hp: 100,
    dir: Math.random() * Math.PI * 2
  });
}

// NOTIFICATIONS
function notice(message) {
  $('notice').textContent = message;
  $('notice').style.display = 'block';

  setTimeout(() => {
    $('notice').style.display = 'none';
  }, 2200);
}

// START GAME
function start() {
  player.pos.set(0, 1.7, 0);
  player.vel.set(0, 0, 0);
  player.hp = 100;
  player.score = 0;
  player.yaw = 0;
  player.pitch = 0;

  $('menu').style.display = 'none';
  $('hud').style.display = 'block';

  $('top').textContent = 'PRACTICE MODE';
  $('kills').textContent = '0';
  $('hp').textContent = '100';
  $('players').textContent = '1';

  active = true;

  for (const target of targets) {
    scene.remove(target.obj);
  }

  targets.length = 0;

  for (let i = 0; i < 6; i++) {
    spawnTarget();
  }

  notice('Practice started!');

  renderer.domElement.requestPointerLock?.();
}

// PAUSE
function pause() {
  active = false;

  document.exitPointerLock?.();

  $('menu').style.display = 'flex';
  $('hud').style.display = 'none';
}

// BUTTONS
$('play').onclick = () => {
  notice('Multiplayer is not available in this rebuild yet.');
};

$('practice').onclick = start;

// KEYBOARD
document.addEventListener('keydown', event => {
  keys[event.code] = true;

  if (event.code === 'Escape' && active) {
    pause();
  }
});

document.addEventListener('keyup', event => {
  keys[event.code] = false;
});

// MOUSE LOOK
document.addEventListener('mousemove', event => {
  if (!active || document.pointerLockElement !== renderer.domElement) return;

  player.yaw -= event.movementX * 0.0022;
  player.pitch -= event.movementY * 0.0022;

  player.pitch = THREE.MathUtils.clamp(
    player.pitch,
    -1.45,
    1.45
  );
});

// CLICK TO RELOCK POINTER
renderer.domElement.addEventListener('click', () => {
  if (active && document.pointerLockElement !== renderer.domElement) {
    renderer.domElement.requestPointerLock?.();
  }
});

// TARGET INTERACTION
function shoot() {
  const now = performance.now();

  if (now - lastShot < 180) return;

  lastShot = now;

  const direction = new THREE.Vector3(0, 0, -1)
    .applyEuler(camera.rotation);

  const ray = new THREE.Raycaster(
    camera.position,
    direction,
    0,
    70
  );

  const hits = ray.intersectObjects(
    targets.flatMap(target => target.obj.children),
    true
  );

  if (!hits.length) return;

  const hitObject = hits[0].object;

  const target = targets.find(t =>
    t.obj === hitObject ||
    t.obj.children.includes(hitObject)
  );

  if (!target) return;

  target.hp -= 34;

  if (target.hp <= 0) {
    scene.remove(target.obj);

    targets.splice(targets.indexOf(target), 1);

    player.score++;

    $('kills').textContent = player.score;

    spawnTarget();
  }
}

// MOUSE CLICK
document.addEventListener('mousedown', event => {
  if (event.button === 0 && active) {
    shoot();
  }
});

// GAMEPAD
function getPad() {
  const pads = navigator.getGamepads?.() || [];

  for (const pad of pads) {
    if (pad && pad.connected) return pad;
  }

  return null;
}

function axis(value, dead = 0.16) {
  if (Math.abs(value) < dead) return 0;

  return (
    (Math.abs(value) - dead) /
    (1 - dead)
  ) * Math.sign(value);
}

// UPDATE
function update(dt) {
  if (!active) return;

  const pad = getPad();

  let mx =
    (keys.KeyD ? 1 : 0) -
    (keys.KeyA ? 1 : 0);

  let mz =
    (keys.KeyS ? 1 : 0) -
    (keys.KeyW ? 1 : 0);

  let jump = !!keys.Space;
  let fire = false;

  if (pad) {
    mx = axis(pad.axes[0] || 0);
    mz = axis(pad.axes[1] || 0);

    player.yaw -= axis(pad.axes[2] || 0) * dt * 2.5;
    player.pitch -= axis(pad.axes[3] || 0) * dt * 2.1;

    player.pitch = THREE.MathUtils.clamp(
      player.pitch,
      -1.45,
      1.45
    );

    fire = !!pad.buttons[7]?.pressed;
    jump = !!pad.buttons[0]?.pressed;

    const pausePressed = !!pad.buttons[9]?.pressed;

    if (pausePressed && !prevPause) {
      pause();
    }

    prevPause = pausePressed;
  }

  const forward = new THREE.Vector3(
    -Math.sin(player.yaw),
    0,
    -Math.cos(player.yaw)
  );

  const right = new THREE.Vector3(
    Math.cos(player.yaw),
    0,
    -Math.sin(player.yaw)
  );

  const movement = forward
    .multiplyScalar(-mz)
    .add(right.multiplyScalar(mx));

  if (movement.length() > 1) movement.normalize();

  player.pos.addScaledVector(movement, 8 * dt);

  player.pos.x = THREE.MathUtils.clamp(player.pos.x, -48, 48);
  player.pos.z = THREE.MathUtils.clamp(player.pos.z, -48, 48);

  if (jump && !prevJump && player.pos.y <= 1.701) {
    player.vel.y = 6;
  }

  prevJump = jump;

  player.vel.y -= 17 * dt;
  player.pos.y += player.vel.y * dt;

  if (player.pos.y < 1.7) {
    player.pos.y = 1.7;
    player.vel.y = 0;
  }

  if (fire && !fireWas) shoot();

  fireWas = fire;

  camera.position.copy(player.pos);

  camera.rotation.order = 'YXZ';

  camera.rotation.set(
    player.pitch,
    player.yaw,
    0
  );

  // MOVE TARGETS
  for (const target of targets) {
    target.dir += Math.sin(performance.now() * 0.0005 + target.dir) * dt * 0.4;

    target.obj.position.x += Math.cos(target.dir) * dt * 1.2;
    target.obj.position.z += Math.sin(target.dir) * dt * 1.2;
  }

  $('hp').textContent = player.hp;
}

// ANIMATION
let last = performance.now();

function loop(now) {
  requestAnimationFrame(loop);

  const dt = Math.min((now - last) / 1000, 0.04);

  last = now;

  update(dt);

  renderer.render(scene, camera);
}

requestAnimationFrame(loop);

// RESIZE
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(innerWidth, innerHeight);
});
```
