// Çağlar Boyu Savaş — 3D Three.js (.glb/.gltf) + WebRTC Senkronizasyonu

const ERAS = [
  {
    name: 'Taş Devri',
    evolveCost: 400,
    castleColor: 0x78716c,
    turretCost: 100,
    turretDmg: 12,
    units: [
      { id: 'club', name: 'Sopalı', icon: '🦴', cost: 25, hp: 60, dmg: 8, speed: 0.14, range: 2.8, cooldown: 40, model: 'soldier', scale: 1.5, color: 0xd97706 },
      { id: 'slinger', name: 'Sapanlı', icon: '🪨', cost: 45, hp: 40, dmg: 10, speed: 0.12, range: 12, cooldown: 55, model: 'soldier', scale: 1.4, color: 0xb45309 },
      { id: 'dino', name: 'Ağır Savaşçı', icon: '🦖', cost: 110, hp: 160, dmg: 22, speed: 0.16, range: 3.4, cooldown: 50, model: 'horse', scale: 3.5, color: 0x15803d }
    ]
  },
  {
    name: 'Orta Çağ',
    evolveCost: 900,
    castleColor: 0x64748b,
    turretCost: 200,
    turretDmg: 22,
    units: [
      { id: 'knight', name: 'Şövalye', icon: '⚔️', cost: 60, hp: 130, dmg: 18, speed: 0.15, range: 3.0, cooldown: 38, model: 'soldier', scale: 3.0, color: 0x475569 },
      { id: 'archer', name: 'Okçu', icon: '🏹', cost: 90, hp: 80, dmg: 20, speed: 0.13, range: 15, cooldown: 45, model: 'soldier', scale: 2.8, color: 0x0369a1 },
      { id: 'catapult', name: 'Mancınık', icon: '🪵', cost: 200, hp: 260, dmg: 45, speed: 0.09, range: 18, cooldown: 85, model: 'truck', scale: 3.8, color: 0x92400e }
    ]
  },
  {
    name: 'Rönesans',
    evolveCost: 1800,
    castleColor: 0xa16207,
    turretCost: 350,
    turretDmg: 35,
    units: [
      { id: 'musketeer', name: 'Tüfekçi', icon: '🔫', cost: 110, hp: 170, dmg: 30, speed: 0.15, range: 14, cooldown: 42, model: 'soldier', scale: 3.0, color: 0x1d4ed8 },
      { id: 'cavalry', name: 'Süvari', icon: '🐎', cost: 180, hp: 280, dmg: 40, speed: 0.21, range: 3.5, cooldown: 35, model: 'horse', scale: 3.6, color: 0xb91c1c },
      { id: 'cannon', name: 'Topçu', icon: '💣', cost: 340, hp: 380, dmg: 75, speed: 0.095, range: 20, cooldown: 80, model: 'truck', scale: 4.0, color: 0x1e293b }
    ]
  },
  {
    name: 'Modern Çağ',
    evolveCost: 3200,
    castleColor: 0x334155,
    turretCost: 600,
    turretDmg: 55,
    units: [
      { id: 'soldier', name: 'Piyade', icon: '🪖', cost: 180, hp: 260, dmg: 45, speed: 0.17, range: 16, cooldown: 30, model: 'soldier', scale: 3.0, color: 0x15803d },
      { id: 'sniper', name: 'Keskin Nişancı', icon: '🎯', cost: 280, hp: 180, dmg: 85, speed: 0.14, range: 24, cooldown: 65, model: 'soldier', scale: 2.9, color: 0x0f172a },
      { id: 'tank', name: 'Tank Araç', icon: '🛡️', cost: 550, hp: 750, dmg: 110, speed: 0.11, range: 17, cooldown: 70, model: 'truck', scale: 4.2, color: 0x3f6212 }
    ]
  },
  {
    name: 'Gelecek Çağı',
    evolveCost: 999999,
    castleColor: 0x0ea5e9,
    turretCost: 1000,
    turretDmg: 90,
    units: [
      { id: 'cyborg', name: 'Siborg', icon: '🤖', cost: 300, hp: 450, dmg: 75, speed: 0.19, range: 17, cooldown: 25, model: 'robot', scale: 3.3, color: 0x0284c7 },
      { id: 'laser', name: 'Lazer Birlik', icon: '⚡', cost: 480, hp: 350, dmg: 120, speed: 0.16, range: 22, cooldown: 40, model: 'soldier', scale: 3.1, color: 0x7c3aed },
      { id: 'mech', name: 'Titan Mech', icon: '🦾', cost: 950, hp: 1400, dmg: 200, speed: 0.12, range: 19, cooldown: 55, model: 'robot', scale: 4.8, color: 0xdb2777 }
    ]
  }
];

// Dünya Koordinatları (-45 ile +45 arası)
const P1_CASTLE_X = -38;
const P2_CASTLE_X = 38;

const rtc = new WebRTCManager();
let isSingleplayer = false;
let mySide = 1;
let gameRunning = false;
let animFrameId = null;
let state = null;

// Three.js Değişkenleri
let scene, camera, renderer, clock;
let p1CastleMesh, p2CastleMesh, p1TurretMesh, p2TurretMesh;
const gltfCache = { soldier: null, robot: null, horse: null, truck: null };
const MODEL_URLS = {
  soldier: './models/Soldier.glb',
  robot: './models/RobotExpressive.glb',
  horse: './models/Horse.glb',
  truck: './models/CesiumMilkTruck.glb'
};

// DOM Elemanları
const lobbyScreen = document.getElementById('lobby-screen');
const gameScreen = document.getElementById('game-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const firebaseWarning = document.getElementById('firebase-warning');
const openRoomsList = document.getElementById('open-rooms-list');
const roomStatus = document.getElementById('room-status');
const statusText = document.getElementById('status-text');
const roomCodeDisplay = document.getElementById('room-code-display');

let canvas2d = null;
let ctx2d = null;

function initThree() {
  canvas2d = document.getElementById('game-canvas');
  if (!canvas2d) return;
  ctx2d = canvas2d.getContext('2d');
  const resize = () => {
    const wrap = document.getElementById('canvas-wrap');
    if (wrap && canvas2d) {
      canvas2d.width = wrap.clientWidth || window.innerWidth;
      canvas2d.height = wrap.clientHeight || 500;
    }
  };
  resize();
  window.addEventListener('resize', resize);
  clock = { getDelta: () => 0.016 };
  scene = { add: () => {}, remove: () => {} };
  p1TurretMesh = { visible: false };
  p2TurretMesh = { visible: false };
  return;
  const container = document.getElementById('three-container');
  container.innerHTML = '';

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f172a);
  scene.fog = new THREE.Fog(0x0f172a, 45, 110);

  camera = new THREE.PerspectiveCamera(45, container.clientWidth / (container.clientHeight || 500), 0.1, 200);
  camera.position.set(0, 18, 52);
  camera.lookAt(0, 3, 0);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight || 500);
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  clock = new THREE.Clock();

  // Işıklar
  const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 0.9);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfef08a, 1.2);
  dirLight.position.set(20, 40, 25);
  dirLight.castShadow = true;
  scene.add(dirLight);

  // Zemin
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 30),
    new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.9 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Yol şeridi
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.02;
  scene.add(road);

  // Kaleler
  p1CastleMesh = createCastleMesh(0x38bdf8);
  p1CastleMesh.position.set(P1_CASTLE_X, 0, 0);
  scene.add(p1CastleMesh);

  p2CastleMesh = createCastleMesh(0xef4444);
  p2CastleMesh.position.set(P2_CASTLE_X, 0, 0);
  scene.add(p2CastleMesh);

  p1TurretMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 1.2, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24 })
  );
  p1TurretMesh.position.set(P1_CASTLE_X + 2, 10, 0);
  p1TurretMesh.visible = false;
  scene.add(p1TurretMesh);

  p2TurretMesh = p1TurretMesh.clone();
  p2TurretMesh.position.set(P2_CASTLE_X - 2, 10, 0);
  p2TurretMesh.visible = false;
  scene.add(p2TurretMesh);

  // Ücretsiz .glb Modellerini Önbelleğe Al
  const loader = new THREE.GLTFLoader();
  Object.keys(MODEL_URLS).forEach((key) => {
    loader.load(MODEL_URLS[key], (gltf) => {
      gltfCache[key] = gltf;
    });
  });

  window.addEventListener('resize', () => {
    if (!renderer || !container) return;
    camera.aspect = container.clientWidth / (container.clientHeight || 500);
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight || 500);
  });
}

function createCastleMesh(flagColor) {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(7, 9, 7),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 })
  );
  base.position.y = 4.5;
  base.castShadow = true;
  group.add(base);

  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.2, 0.2),
    new THREE.MeshStandardMaterial({ color: flagColor })
  );
  flag.position.set(0, 11.5, 0);
  group.add(flag);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 3.5),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
  );
  pole.position.set(0, 10.5, 0);
  group.add(pole);

  return group;
}

function createUnitMesh(unitDef, side) {
  return { mesh: { position: { x: 0, y: 0, z: 0, set: () => {} }, rotation: { y: 0 }, children: [] } };
  const cached = gltfCache[unitDef.model];
  if (cached) {
    const wrapper = new THREE.Group();
    const model = THREE.SkeletonUtils ? THREE.SkeletonUtils.clone(cached.scene) : cached.scene.clone(true);
    model.updateMatrixWorld(true);

    // Modelin gerçek boyutunu ölç ve 3.2 birim yüksekliğe normalize et
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const targetHeight = unitDef.scale || 3.0;
    const normScale = targetHeight / maxDim;
    model.scale.setScalar(normScale);

    // Zemine oturt
    const scaledBox = new THREE.Box3().setFromObject(model);
    model.position.y = -scaledBox.min.y;
    model.rotation.y = side === 1 ? Math.PI / 2 : -Math.PI / 2;

    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
      }
    });

    wrapper.add(model);
    return { mesh: wrapper, mixer: null };
  }

  // Model henüz yüklenmediyse 3D fallback
  const fallback = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.6, 1.4),
    new THREE.MeshStandardMaterial({ color: unitDef.color })
  );
  fallback.position.y = 1.3;
  return { mesh: fallback, mixer: null };
}

function initGameState(p1Name, p2Name) {
  state = {
    p1: { name: p1Name, hp: 500, maxHp: 500, era: 0, gold: 150, xp: 0, turret: false, turretCd: 0, specialCd: 0 },
    p2: { name: p2Name, hp: 500, maxHp: 500, era: 0, gold: 150, xp: 0, turret: false, turretCd: 0, specialCd: 0 },
    units: [],
    projectiles: [],
    effects: [],
    tick: 0
  };
}

// Başlangıç
window.addEventListener('DOMContentLoaded', () => {
  if (!isFirebaseConfigured) {
    firebaseWarning.classList.remove('hidden');
    openRoomsList.innerHTML = '<p class="muted">Firebase yapılandırılmadığı için odalar listelenemiyor.</p>';
  } else {
    rtc.listOpenRooms((rooms) => {
      if (rooms.length === 0) {
        openRoomsList.innerHTML = '<p class="muted">Şu anda açık oda yok. İlk odayı sen kur!</p>';
        return;
      }
      openRoomsList.innerHTML = '';
      rooms.forEach((r) => {
        const div = document.createElement('div');
        div.className = 'room-item';
        div.innerHTML = `
          <span>🏰 <b>${r.hostName}</b> (${r.id})</span>
          <button class="btn accent" style="padding:4px 10px;font-size:0.8rem;" onclick="joinRoomById('${r.id}')">Katıl</button>
        `;
        openRoomsList.appendChild(div);
      });
    });
  }
});

// Lobi Butonları
document.getElementById('btn-singleplayer').addEventListener('click', () => {
  const name = document.getElementById('player-name').value.trim() || 'Komutan';
  isSingleplayer = true;
  mySide = 1;
  document.getElementById('conn-badge').textContent = '🤖 Bot Modu';
  startGame(name, 'Yapay Zeka');
});

document.getElementById('btn-create-room').addEventListener('click', async () => {
  if (!isFirebaseConfigured) {
    alert('Online oda kurmak için firebase-config.js dosyasını doldurmalısınız!');
    return;
  }
  const name = document.getElementById('player-name').value.trim() || 'Komutan';
  const password = document.getElementById('room-password-input').value.trim();
  isSingleplayer = false;
  mySide = 1;
  roomStatus.classList.remove('hidden');
  statusText.textContent = 'Oda oluşturuluyor...';

  try {
    const code = await rtc.createRoom(name, password);
    statusText.textContent = 'Rakip bekleniyor... Oda kodunu paylaş:';
    roomCodeDisplay.textContent = code;
    roomCodeDisplay.classList.remove('hidden');

    rtc.onConnected = () => {
      document.getElementById('conn-badge').textContent = '🟢 P2P Bağlı';
      document.getElementById('btn-admin-kick').classList.remove('hidden');
      rtc.send({ type: 'hello', name });
      startGame(name, 'Rakip');
    };
    setupRtcHandlers();
  } catch (err) {
    statusText.textContent = 'Hata: ' + err.message;
  }
});

document.getElementById('btn-join-room').addEventListener('click', () => {
  const code = document.getElementById('room-code-input').value.trim();
  if (code) joinRoomById(code);
});

window.joinRoomById = async function (code) {
  if (!isFirebaseConfigured) {
    alert('Online odaya katılmak için firebase-config.js dosyasını doldurmalısınız!');
    return;
  }
  const name = document.getElementById('player-name').value.trim() || 'Misafir';
  const password = document.getElementById('room-password-input').value.trim();
  isSingleplayer = false;
  mySide = 2;
  roomStatus.classList.remove('hidden');
  statusText.textContent = `${code} odasına bağlanılıyor...`;

  try {
    const hostName = await rtc.joinRoom(code, name, password);
    rtc.onConnected = () => {
      document.getElementById('conn-badge').textContent = '🟢 P2P Bağlı';
      rtc.send({ type: 'hello', name });
      startGame(hostName, name);
    };
    setupRtcHandlers();
  } catch (err) {
    statusText.textContent = 'Hata: ' + err.message;
  }
};

document.getElementById('btn-admin-kick').addEventListener('click', () => {
  if (mySide === 1 && !isSingleplayer) {
    rtc.send({ type: 'kick' });
    rtc.close();
    location.reload();
  }
});

function setupRtcHandlers() {
  rtc.onMessage = (msg) => {
    if (msg.type === 'kick') {
      rtc.close();
      alert('Oda yöneticisi tarafından odadan atıldınız.');
      location.reload();
      return;
    }
    if (!state) return;
    if (msg.type === 'hello') {
      if (mySide === 1) state.p2.name = msg.name;
      else state.p1.name = msg.name;
      updateHud();
    } else if (msg.type === 'spawn') {
      spawnUnit(msg.side, msg.unitIndex, true);
    } else if (msg.type === 'turret') {
      buyTurret(msg.side, true);
    } else if (msg.type === 'evolve') {
      evolveEra(msg.side, true);
    } else if (msg.type === 'special') {
      triggerSpecial(msg.side, true);
    }
  };

  rtc.onDisconnected = () => {
    if (gameRunning) {
      document.getElementById('conn-badge').textContent = '🔴 Bağlantı Koptu';
    }
  };
}

function startGame(p1Name, p2Name) {
  lobbyScreen.classList.add('hidden');
  gameoverScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');

  initThree();
  initGameState(p1Name, p2Name);
  renderUnitButtons();
  updateHud();
  gameRunning = true;

  if (animFrameId) cancelAnimationFrame(animFrameId);
  gameLoop();
}

document.getElementById('btn-back-lobby').addEventListener('click', () => {
  location.reload();
});

function renderUnitButtons() {
  const container = document.getElementById('unit-buttons');
  container.innerHTML = '';
  const me = mySide === 1 ? state.p1 : state.p2;
  const eraData = ERAS[me.era];

  eraData.units.forEach((u, idx) => {
    const btn = document.createElement('button');
    btn.className = 'action-btn';
    btn.innerHTML = `${u.icon} ${u.name} (${u.cost}💰)`;
    btn.onclick = () => spawnUnit(mySide, idx, false);
    container.appendChild(btn);
  });

  document.getElementById('turret-cost').textContent = eraData.turretCost;
  document.getElementById('evolve-cost').textContent = me.era < ERAS.length - 1 ? eraData.evolveCost : 'MAX';
}

document.getElementById('btn-buy-turret').onclick = () => buyTurret(mySide, false);
document.getElementById('btn-evolve').onclick = () => evolveEra(mySide, false);
document.getElementById('btn-special').onclick = () => triggerSpecial(mySide, false);

function spawnUnit(side, unitIndex, fromRemote) {
  const player = side === 1 ? state.p1 : state.p2;
  const unitDef = ERAS[player.era].units[unitIndex];
  if (!unitDef) return;

  if (!fromRemote) {
    if (player.gold < unitDef.cost) return;
    player.gold -= unitDef.cost;
    if (!isSingleplayer) rtc.send({ type: 'spawn', side, unitIndex });
  } else {
    player.gold = Math.max(0, player.gold - unitDef.cost);
  }

  const startX = side === 1 ? P1_CASTLE_X + 4 : P2_CASTLE_X - 4;
  const { mesh } = createUnitMesh(unitDef, side);
  mesh.position.set(startX, 0, (Math.random() - 0.5) * 3);
  scene.add(mesh);

  state.units.push({
    side,
    unitIndex,
    x: startX,
    hp: unitDef.hp,
    maxHp: unitDef.hp,
    dmg: unitDef.dmg,
    speed: unitDef.speed,
    range: unitDef.range,
    cooldown: unitDef.cooldown,
    cdTimer: 0,
    cost: unitDef.cost,
    mesh
  });
}

function buyTurret(side, fromRemote) {
  const player = side === 1 ? state.p1 : state.p2;
  const cost = ERAS[player.era].turretCost;
  if (player.turret) return;

  if (!fromRemote) {
    if (player.gold < cost) return;
    player.gold -= cost;
    if (!isSingleplayer) rtc.send({ type: 'turret', side });
  }
  player.turret = true;
  if (side === 1) p1TurretMesh.visible = true;
  else p2TurretMesh.visible = true;
}

function evolveEra(side, fromRemote) {
  const player = side === 1 ? state.p1 : state.p2;
  if (player.era >= ERAS.length - 1) return;
  const cost = ERAS[player.era].evolveCost;

  if (!fromRemote) {
    if (player.xp < cost) return;
    player.xp -= cost;
    if (!isSingleplayer) rtc.send({ type: 'evolve', side });
  }
  player.era++;
  player.maxHp += 250;
  player.hp += 250;
  if (side === mySide) renderUnitButtons();
}

function triggerSpecial(side, fromRemote) {
  const player = side === 1 ? state.p1 : state.p2;
  if (player.specialCd > 0) return;

  if (!fromRemote && !isSingleplayer) {
    rtc.send({ type: 'special', side });
  }
  player.specialCd = 600;

  for (let i = 0; i < 6; i++) {
    const meteor = { position: { x: (Math.random() - 0.5) * 60, y: 25, z: 0, set: () => {} } };
    state.effects.push({ mesh: meteor, life: 35 });
  }

  state.units.forEach((u) => {
    if (u.side !== side) {
      u.hp -= 60 + player.era * 30;
    }
  });
}

function gameLoop() {
  if (!gameRunning) return;
  update();
  draw2DScene();
  animFrameId = requestAnimationFrame(gameLoop);
}

const bgSkyImg = new Image();
bgSkyImg.src = 'sprites/blue_sky.png';
const bgTerrainImg = new Image();
bgTerrainImg.src = 'sprites/background.png';
const unitSpriteFrames = [
  [1,2,3,4,5,6].map(i => Object.assign(new Image(), { src: `sprites/cave_melee_${i}.png` })),
  [1,2,3,4,5,6].map(i => Object.assign(new Image(), { src: `sprites/cave_range_${i}.png` })),
  [1,2,3,4,5,6].map(i => Object.assign(new Image(), { src: `sprites/cave_tank_${i}.png` })),
];
const unitAttackFrames = [
  [1,2,3,4,5,6].map(i => Object.assign(new Image(), { src: `sprites/cave_melee_atk_${i}.png` })),
  [1,2,3,4,5,6].map(i => Object.assign(new Image(), { src: `sprites/cave_range_atk_${i}.png` })),
  [1,2,3,4,5,6].map(i => Object.assign(new Image(), { src: `sprites/cave_tank_atk_${i}.png` })),
];

function draw2DScene() {
  if (!ctx2d || !canvas2d || !state) return;
  const w = canvas2d.width;
  const h = canvas2d.height;
  const groundY = h * 0.78;

  if (bgSkyImg.complete && bgSkyImg.naturalWidth > 0) {
    ctx2d.drawImage(bgSkyImg, 0, 0, w, h);
  } else {
    const skyGrad = ctx2d.createLinearGradient(0, 0, 0, groundY);
    skyGrad.addColorStop(0, '#38b6ff');
    skyGrad.addColorStop(1, '#8ce0ff');
    ctx2d.fillStyle = skyGrad;
    ctx2d.fillRect(0, 0, w, groundY);
  }
  if (bgTerrainImg.complete && bgTerrainImg.naturalWidth > 0) {
    ctx2d.drawImage(bgTerrainImg, 0, 0, w, h);
  }

  ctx2d.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((w * 0.15 + i * w * 0.25 + Date.now() * 0.008) % (w + 160)) - 80;
    const cy = h * 0.16 + (i % 2) * 35;
    ctx2d.beginPath();
    ctx2d.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx2d.arc(cx + 22, cy - 8, 30, 0, Math.PI * 2);
    ctx2d.arc(cx + 46, cy, 24, 0, Math.PI * 2);
    ctx2d.fill();
  }

  ctx2d.fillStyle = '#9e7346';
  ctx2d.fillRect(0, groundY, w, h - groundY);

  const drawCave = (x, isRight) => {
    ctx2d.fillStyle = '#7b7d7f';
    ctx2d.beginPath();
    ctx2d.moveTo(x - 55, groundY);
    ctx2d.lineTo(x - 42, groundY - 95);
    ctx2d.lineTo(x + 42, groundY - 95);
    ctx2d.lineTo(x + 55, groundY);
    ctx2d.closePath();
    ctx2d.fill();
    ctx2d.strokeStyle = '#3c3e40';
    ctx2d.lineWidth = 3;
    ctx2d.stroke();
    ctx2d.fillStyle = '#1a1a1a';
    ctx2d.beginPath();
    ctx2d.arc(isRight ? x - 14 : x + 14, groundY - 22, 22, Math.PI, 0);
    ctx2d.lineTo(isRight ? x + 8 : x + 36, groundY);
    ctx2d.lineTo(isRight ? x - 36 : x - 8, groundY);
    ctx2d.fill();
  };
  drawCave(70, false);
  drawCave(w - 70, true);

  for (const u of state.units) {
    const sx = ((u.x + 40) / 80) * (w - 200) + 100;
    const sy = groundY - 2;
    const idx = (u.unitIndex || 0) % unitSpriteFrames.length;
    const frames = (u.cd > 0) ? unitAttackFrames[idx] : unitSpriteFrames[idx];
    const img = frames[Math.floor(Date.now() / 160) % frames.length];
    const drawW = idx === 2 ? 92 : 56;
    const drawH = idx === 2 ? 98 : 64;
    if (img && img.complete && img.naturalWidth > 0) {
      ctx2d.save();
      ctx2d.translate(sx, sy);
      if (u.side === 2) ctx2d.scale(-1, 1);
      ctx2d.drawImage(img, -drawW / 2, -drawH, drawW, drawH);
      ctx2d.restore();
    } else {
      ctx2d.fillStyle = u.side === 1 ? '#2563eb' : '#dc2626';
      ctx2d.fillRect(sx - 10, sy - 34, 20, 34);
    }
    const hpPct = Math.max(0, u.hp / u.maxHp);
    ctx2d.fillStyle = '#111';
    ctx2d.fillRect(sx - 14, sy - drawH - 8, 28, 5);
    ctx2d.fillStyle = u.side === 1 ? '#22c55e' : '#ef4444';
    ctx2d.fillRect(sx - 14, sy - drawH - 8, 28 * hpPct, 5);
  }
}

function update() {
  state.tick++;

  if (state.tick % 20 === 0) {
    state.p1.gold += 3 + state.p1.era * 2;
    state.p2.gold += 3 + state.p2.era * 2;
  }
  if (state.p1.specialCd > 0) state.p1.specialCd--;
  if (state.p2.specialCd > 0) state.p2.specialCd--;

  if (isSingleplayer && state.tick % 90 === 0) {
    const bot = state.p2;
    if (bot.era < ERAS.length - 1 && bot.xp >= ERAS[bot.era].evolveCost) {
      evolveEra(2, false);
    } else if (!bot.turret && bot.gold >= ERAS[bot.era].turretCost && Math.random() < 0.3) {
      buyTurret(2, false);
    } else {
      const idx = Math.floor(Math.random() * 3);
      if (bot.gold >= ERAS[bot.era].units[idx].cost) {
        spawnUnit(2, idx, false);
      }
    }
  }

  // Kule Ateşi
  [1, 2].forEach((side) => {
    const p = side === 1 ? state.p1 : state.p2;
    if (!p.turret) return;
    if (p.turretCd > 0) {
      p.turretCd--;
      return;
    }
    const castleX = side === 1 ? P1_CASTLE_X + 3 : P2_CASTLE_X - 3;
    const target = state.units.find((u) => u.side !== side && Math.abs(u.x - castleX) < 28);
    if (target) {
      p.turretCd = 45;
      const projMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
      );
      projMesh.position.set(castleX, 10, 0);
      scene.add(projMesh);
      state.projectiles.push({
        mesh: projMesh,
        tx: target.x,
        side,
        dmg: ERAS[p.era].turretDmg
      });
    }
  });

  // Birim Hareketi ve Savaş
  state.units.forEach((u) => {
    if (u.cdTimer > 0) u.cdTimer--;
    const dir = u.side === 1 ? 1 : -1;

    let targetUnit = null;
    let minDist = Infinity;
    state.units.forEach((other) => {
      if (other.side !== u.side && other.hp > 0) {
        const d = (other.x - u.x) * dir;
        if (d > 0 && d < minDist) {
          minDist = d;
          targetUnit = other;
        }
      }
    });

    const enemyCastleX = u.side === 1 ? P2_CASTLE_X - 3 : P1_CASTLE_X + 3;
    const castleDist = (enemyCastleX - u.x) * dir;

    if (targetUnit && minDist <= u.range) {
      if (u.cdTimer <= 0) {
        targetUnit.hp -= u.dmg;
        u.cdTimer = u.cooldown;
      }
    } else if (castleDist <= u.range) {
      if (u.cdTimer <= 0) {
        if (u.side === 1) state.p2.hp -= u.dmg;
        else state.p1.hp -= u.dmg;
        u.cdTimer = u.cooldown;
      }
    } else {
      u.x += u.speed * dir;
      u.mesh.position.x = u.x;
    }
  });

  // Ölen Birimler
  state.units = state.units.filter((u) => {
    if (u.hp <= 0) {
      scene.remove(u.mesh);
      const killer = u.side === 1 ? state.p2 : state.p1;
      killer.gold += Math.floor(u.cost * 0.6);
      killer.xp += Math.floor(u.cost * 1.2);
      return false;
    }
    return true;
  });

  // Mermiler
  state.projectiles = state.projectiles.filter((proj) => {
    const dx = proj.tx - proj.mesh.position.x;
    const dy = 1.5 - proj.mesh.position.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1.2) {
      const hit = state.units.find((u) => u.side !== proj.side && Math.abs(u.x - proj.tx) < 3.5);
      if (hit) hit.hp -= proj.dmg;
      scene.remove(proj.mesh);
      return false;
    }
    proj.mesh.position.x += (dx / dist) * 0.8;
    proj.mesh.position.y += (dy / dist) * 0.8;
    return true;
  });

  // Efektler
  state.effects = state.effects.filter((ef) => {
    ef.life--;
    ef.mesh.position.y -= 0.7;
    if (ef.life <= 0) {
      scene.remove(ef.mesh);
      return false;
    }
    return true;
  });

  // Oyun Bitişi
  if (state.p1.hp <= 0 || state.p2.hp <= 0) {
    gameRunning = false;
    const p1Won = state.p2.hp <= 0;
    const iWon = (mySide === 1 && p1Won) || (mySide === 2 && !p1Won);
    document.getElementById('gameover-title').textContent = iWon ? '🏆 Zafer!' : '💀 Yenilgi!';
    document.getElementById('gameover-desc').textContent = iWon
      ? 'Rakibin kalesini yerle bir ettin!'
      : 'Kalen yıkıldı, bir dahaki sefere!';
    gameoverScreen.classList.remove('hidden');
  }

  if (state.tick % 5 === 0) updateHud();
}

function updateHud() {
  document.getElementById('p1-name-tag').textContent = state.p1.name;
  document.getElementById('p2-name-tag').textContent = state.p2.name;

  const p1Pct = Math.max(0, (state.p1.hp / state.p1.maxHp) * 100);
  const p2Pct = Math.max(0, (state.p2.hp / state.p2.maxHp) * 100);
  document.getElementById('p1-hp-bar').style.width = p1Pct + '%';
  document.getElementById('p2-hp-bar').style.width = p2Pct + '%';
  document.getElementById('p1-hp-text').textContent = `${Math.max(0, Math.floor(state.p1.hp))} / ${state.p1.maxHp}`;
  document.getElementById('p2-hp-text').textContent = `${Math.max(0, Math.floor(state.p2.hp))} / ${state.p2.maxHp}`;

  document.getElementById('p1-era-tag').textContent = ERAS[state.p1.era].name;
  document.getElementById('p2-era-tag').textContent = ERAS[state.p2.era].name;

  const me = mySide === 1 ? state.p1 : state.p2;
  document.getElementById('gold-display').textContent = Math.floor(me.gold);
  document.getElementById('xp-display').textContent = Math.floor(me.xp);

  const specBtn = document.getElementById('btn-special');
  specBtn.disabled = me.specialCd > 0;
  specBtn.textContent = me.specialCd > 0 ? `☄️ Bekle (${Math.ceil(me.specialCd / 60)}s)` : '☄️ Özel Güç';
}
