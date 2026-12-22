import * as THREE from 'three';

type Race = { race_code: string; display_name_zh: string; trait_desc_zh: string };
type Actor = {
  id: string;
  display_name: string;
  race_code: string;
  origin_faction: string;
  active_role_code: string;
  alignment_score: number;
  alignment_title_zh: string;
  visual_mutation: string;
  copper_balance: number;
  controller_mode: string;
  proficiencies: Record<string, { role_code: string; level: number; xp: number; next_level_xp: number }>;
  achievements: Record<string, { code: string; current: number; target: number; completed_at?: string }>;
};

const FALLBACK_RACES: Race[] = [
  { race_code: 'human', display_name_zh: '人類', trait_desc_zh: '熟練度 +10%' },
  { race_code: 'dwarf', display_name_zh: '矮人', trait_desc_zh: '打鐵 QTE +15%' },
  { race_code: 'elf', display_name_zh: '精靈', trait_desc_zh: '定價上限 +10%' },
  { race_code: 'beastkin', display_name_zh: '獸人', trait_desc_zh: '移速 +10%' },
  { race_code: 'goblin', display_name_zh: '哥布林', trait_desc_zh: '造假成本 -15%' },
  { race_code: 'undead', display_name_zh: '骷髏', trait_desc_zh: '夜間收益 +15%' },
  { race_code: 'slimekin', display_name_zh: '史萊姆', trait_desc_zh: '偽裝冷卻 -20%' },
  { race_code: 'demonkin', display_name_zh: '魔族後裔', trait_desc_zh: '契約話術 +10%' },
];

const RACE_COLORS: Record<string, number> = {
  human: 0xf1c27d, dwarf: 0xd97706, elf: 0xfde68a, beastkin: 0xb45309,
  goblin: 0x4ade80, undead: 0xe2e8f0, slimekin: 0x38bdf8, demonkin: 0xf43f5e,
};

let apiOnline = false;
let selectedRace = 'goblin';
let actor: Actor | null = null;
let isMacroView = false;

// --- 3D Low-Poly Dual-Sided Frontier Town Setup ---
const wrap = document.getElementById('canvas-wrap')!;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b2336);
scene.fog = new THREE.FogExp2(0x1b2336, 0.011);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 220);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
wrap.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xfef3c7, 0x1e293b, 0.85));
const sun = new THREE.DirectionalLight(0xfffbeb, 1.15);
sun.position.set(18, 36, -18);
sun.castShadow = true;
scene.add(sun);

const flatMat = (color: number, emissive = 0x000000) =>
  new THREE.MeshStandardMaterial({ color, emissive, flatShading: true, roughness: 0.78 });

const addBox = (w: number, h: number, d: number, x: number, y: number, z: number, color: number, emissive = 0x000000) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flatMat(color, emissive));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  scene.add(m);
  return m;
};

// Ground & 5-Zone Dual-Sided Frontier Town Geometry
addBox(90, 1, 90, 0, -0.5, 0, 0x263242);
// North Highland: Light Town
addBox(36, 1.2, 22, 0, 0.2, -24, 0x4d7c0f);
addBox(6, 10, 6, -10, 5.5, -28, 0xfef08a); // Golden Church Spire
const spire = new THREE.Mesh(new THREE.ConeGeometry(4.2, 6, 4), flatMat(0xf59e0b, 0x451a03));
spire.position.set(-10, 13.5, -28);
scene.add(spire);
addBox(7, 4, 5, 4, 2.5, -24, 0xd97706); // Market Stall
addBox(5, 5, 5, 13, 3.0, -21, 0x3b82f6); // Guard Post

// Center Hub: Crossroads Tavern & Press + Wooden Bridge
addBox(22, 0.4, 16, 0, 0.05, 0, 0x334155);
addBox(9, 5.5, 7, -4, 2.9, -2, 0x92400e); // Crossroads Tavern
addBox(5, 4.5, 4, 6, 2.4, -3, 0x64748b); // Newspaper Press
addBox(12, 0.5, 4, 17, 0.2, 0, 0x78350f); // Wooden Bridge

// East Rift: AI Living Dungeon Gate (AI-controlled)
addBox(22, 0.5, 22, 34, 0.1, 0, 0x312e81);
addBox(2.5, 11, 2.5, 40, 5.5, -4, 0x4c1d95);
addBox(2.5, 11, 2.5, 40, 5.5, 4, 0x4c1d95);
addBox(3, 2.5, 11, 40, 11.5, 0, 0x581c87);
const portal = addBox(1, 9, 6, 40, 4.8, 0, 0xa855f7, 0x7e22ce);
const portalLight = new THREE.PointLight(0xc084fc, 4, 26);
portalLight.position.set(37, 6, 0);
scene.add(portalLight);

// South Canyon: Shadow Black Market + Secret Sewer
addBox(34, 0.4, 20, 0, -0.1, 24, 0x1e1b2e);
addBox(7, 4.5, 6, -8, 2.2, 24, 0x450a0a); // Black Market Alley
addBox(6, 4, 5, 6, 2.0, 24, 0x312e81); // Shadow HR Cave
const lanternLight = new THREE.PointLight(0xef4444, 3.5, 24);
lanternLight.position.set(-6, 5, 22);
scene.add(lanternLight);

// Contact Job-Change 3D Props (walk close & press E!)
type JobProp = { roleCode: string; label: string; x: number; z: number; mesh: THREE.Mesh };
const jobProps: JobProp[] = [
  { roleCode: 'street_vendor', label: '街邊雜貨販（穿圍裙）', x: 4, z: -19, mesh: addBox(1.2, 1.2, 1.2, 4, 1.2, -19, 0xf59e0b, 0x78350f) },
  { roleCode: 'town_guard', label: '城門實習衛兵（戴警帽）', x: 11, z: -16, mesh: addBox(1.2, 1.0, 1.2, 11, 1.1, -16, 0x38bdf8, 0x0369a1) },
  { roleCode: 'gossip_bard', label: '街頭八卦吟遊詩人（拿魯特琴）', x: -4, z: 4, mesh: addBox(1.1, 1.3, 1.1, -4, 1.1, 4, 0xf472b6, 0x831843) },
  { roleCode: 'dungeon_lookout', label: '地城口放風小弟（拿放風哨）', x: 28, z: 3, mesh: addBox(1.2, 1.2, 1.2, 28, 1.1, 3, 0xa855f7, 0x581c87) },
  { roleCode: 'gate_beggar', label: '鎮口職業老乞丐（端破碗）', x: -5, z: 18, mesh: addBox(1.2, 0.9, 1.2, -5, 0.9, 18, 0x94a3b8, 0x334155) },
];

// Player Low-Poly Rig + Dynamic Alignment Visuals
const playerGroup = new THREE.Group();
const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 0.8), flatMat(0x4ade80));
bodyMesh.position.y = 1.0;
const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), flatMat(0x4ade80));
headMesh.position.y = 2.3;
const haloMesh = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.08, 6, 12), flatMat(0xfacc15, 0xca8a04));
haloMesh.rotation.x = Math.PI / 2;
haloMesh.position.y = 3.15;
haloMesh.visible = false;
const hornsGroup = new THREE.Group();
const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 5), flatMat(0xef4444, 0x7f1d1d));
hornL.position.set(-0.32, 3.0, 0);
const hornR = hornL.clone();
hornR.position.x = 0.32;
hornsGroup.add(hornL, hornR);
hornsGroup.visible = false;
playerGroup.add(bodyMesh, headMesh, haloMesh, hornsGroup);
scene.add(playerGroup);

// Walking AI Adventurers patrolling between Light Town -> Tavern -> AI Dungeon
const aiHeroes: { mesh: THREE.Group; t: number; speed: number }[] = [];
for (let i = 0; i < 6; i++) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.7), flatMat(0x60a5fa));
  b.position.y = 0.9;
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), flatMat(0xfde68a));
  h.position.y = 2.0;
  g.add(b, h);
  scene.add(g);
  aiHeroes.push({ mesh: g, t: i * 1.1, speed: 0.28 + i * 0.04 });
}

// --- Input & Camera Smooth Lerp ---
const keys: Record<string, boolean> = {};
let nearProp: JobProp | null = null;
const promptEl = document.getElementById('prompt')!;

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Tab' && actor) {
    e.preventDefault();
    toggleCameraMode();
  }
  if (e.code === 'KeyE' && actor && nearProp) {
    void claimJob(nearProp.roleCode);
  }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

function toggleCameraMode() {
  isMacroView = !isMacroView;
  if (actor && apiOnline) {
    const ep = isMacroView ? 'handover' : 'possess';
    void fetch(`/api/v1/actors/${actor.id}/${ep}`, { method: 'POST' })
      .then((r) => r.ok ? r.json() : null)
      .then((a) => { if (a) { actor = a; renderHud(); } });
  }
  renderHud();
}

function updateAlignmentVisuals() {
  if (!actor) return;
  const col = RACE_COLORS[actor.race_code] ?? 0x94a3b8;
  (bodyMesh.material as THREE.MeshStandardMaterial).color.setHex(col);
  (headMesh.material as THREE.MeshStandardMaterial).color.setHex(col);

  haloMesh.visible = actor.alignment_score >= 30 || actor.visual_mutation === 'rusty_tilted_halo_smoke';
  hornsGroup.visible = actor.alignment_score <= -30;
  if (actor.visual_mutation === 'rusty_tilted_halo_smoke') {
    (haloMesh.material as THREE.MeshStandardMaterial).color.setHex(0x78350f);
    haloMesh.rotation.z = 0.45;
  } else {
    (haloMesh.material as THREE.MeshStandardMaterial).color.setHex(0xfacc15);
    haloMesh.rotation.z = 0;
  }
}

function renderHud() {
  if (!actor) return;
  document.getElementById('hudName')!.textContent = `${actor.display_name}（${actor.race_code} · 初始${actor.origin_faction === 'order' ? '秩序' : '混沌'}）`;
  document.getElementById('hudRole')!.textContent = `職業: ${actor.active_role_code}`;
  document.getElementById('hudAlign')!.textContent = `善惡: ${actor.alignment_score}（${actor.alignment_title_zh}）`;
  document.getElementById('hudCopper')!.textContent = `💰 ${actor.copper_balance} 銅幣`;
  document.getElementById('hudMode')!.textContent = isMacroView ? '🛰️ 宏觀 SOP 代班' : '🎮 微觀上身';
  const prof = actor.proficiencies[actor.active_role_code];
  const ach = actor.achievements['ach_legal_robbery'];
  document.getElementById('hudProf')!.textContent = prof
    ? `熟練度 Lv.${prof.level} (${prof.xp}/${prof.next_level_xp} XP) · 成就《合法搶劫》${ach ? `${ach.current}/${ach.target}` : '0/3'}`
    : '走到光柱道具旁按 [E] 接觸轉職！';
  updateAlignmentVisuals();
}

// --- API Wiring ---
async function bootstrap() {
  const note = document.getElementById('connNote')!;
  let races = FALLBACK_RACES;
  try {
    const res = await fetch('/api/v1/catalog/bootstrap');
    if (res.ok) {
      const data = await res.json();
      races = data.races;
      apiOnline = true;
      note.textContent = `✅ 已連線 Go 後端（載入 ${data.races.length} 種族 / ${data.roles.length} 職業配表）`;
      await refreshWorld();
    }
  } catch {
    note.textContent = '⚠️ 離線展示模式（啟動 LivingNPC-server Docker 後自動連線）';
  }
  const grid = document.getElementById('raceGrid')!;
  grid.innerHTML = '';
  for (const r of races) {
    const div = document.createElement('div');
    div.className = 'race-btn' + (r.race_code === selectedRace ? ' active' : '');
    div.innerHTML = `<b>${r.display_name_zh}</b><div style="font-size:10px;color:#94a3b8;margin-top:2px;">${r.trait_desc_zh}</div>`;
    div.onclick = () => {
      selectedRace = r.race_code;
      grid.querySelectorAll('.race-btn').forEach((n) => n.classList.remove('active'));
      div.classList.add('active');
    };
    grid.appendChild(div);
  }
}

async function createActor(originFaction: 'order' | 'chaos') {
  const displayName = (document.getElementById('playerName') as HTMLInputElement).value.trim() || '無名居民';
  if (apiOnline) {
    const res = await fetch('/api/v1/actors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ owner_account_id: 'local_steam', display_name: displayName, race_code: selectedRace, origin_faction: originFaction }),
    });
    actor = await res.json();
  } else {
    actor = {
      id: 'offline_1', display_name: displayName, race_code: selectedRace, origin_faction: originFaction,
      active_role_code: 'blank_resident', alignment_score: originFaction === 'order' ? 30 : -30,
      alignment_title_zh: originFaction === 'order' ? '秩序良民' : '專業惡棍',
      visual_mutation: originFaction === 'order' ? 'clean_citizen' : 'mini_devil_horns',
      copper_balance: 50, controller_mode: 'hot_player', proficiencies: {}, achievements: {},
    };
  }
  playerGroup.position.set(0, 0, originFaction === 'order' ? -18 : 20);
  document.getElementById('onboard')!.style.display = 'none';
  renderHud();
}

async function claimJob(roleCode: string) {
  if (!actor) return;
  if (apiOnline) {
    const res = await fetch(`/api/v1/actors/${actor.id}/jobs/claim`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role_code: roleCode }),
    });
    if (res.ok) actor = await res.json();
  } else {
    actor.active_role_code = roleCode;
  }
  renderHud();
}

async function executeTrade(itemCode: string, price: number) {
  if (!actor) return;
  if (apiOnline) {
    const res = await fetch('/api/v1/trades/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actor_id: actor.id, item_code: itemCode, price_copper: price, is_possessed: !isMacroView, hero_hp: 0.2, hero_skepticism: 0.35 }),
    });
    if (res.ok) {
      const data = await res.json();
      actor = data.actor;
      renderHud();
      await refreshWorld();
    }
  }
}

async function refreshWorld() {
  if (!apiOnline) return;
  const [dRes, nRes] = await Promise.all([fetch('/api/v1/ai-dungeon/today'), fetch('/api/v1/newspaper/today')]);
  if (dRes.ok) {
    const d = await dRes.json();
    document.getElementById('dungeonTitle')!.textContent = `🔥 第 ${d.game_day} 日 AI 地城：${d.display_name_zh}`;
    document.getElementById('dungeonDesc')!.textContent = d.headline_zh;
    document.getElementById('betInfo')!.textContent = `生還賠率 ${d.odds_survive}x ｜ 團滅賠率 ${d.odds_wipe}x（基礎生還 ${Math.round(d.base_survival_rate * 100)}%）`;
  }
  if (nRes.ok) {
    const n = await nRes.json();
    document.getElementById('newsList')!.innerHTML = (n.headlines || []).slice(0, 4)
      .map((h: { title_zh: string; body_zh: string }) => `<div class="news-item"><b>${h.title_zh}</b><br/>${h.body_zh}</div>`)
      .join('') || '尚無頭條';
  }
}

document.getElementById('btnOrder')!.onclick = () => void createActor('order');
document.getElementById('btnChaos')!.onclick = () => void createActor('chaos');
document.getElementById('btnSellReal')!.onclick = () => void executeTrade('red_potion', 10);
document.getElementById('btnSellFake')!.onclick = () => void executeTrade('expired_tomato_juice', 18);
document.getElementById('btnSwitchCam')!.onclick = () => toggleCameraMode();
document.getElementById('btnWash')!.onclick = async () => {
  if (!actor || !apiOnline) return;
  const res = await fetch('/api/v1/church/wash-alignment', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ actor_id: actor.id, delta: 5 }),
  });
  if (res.ok) { const d = await res.json(); actor = d.actor; renderHud(); }
};
const bet = async (pick: 'survived' | 'wiped') => {
  if (!actor || !apiOnline) return;
  const res = await fetch('/api/v1/betting/wagers', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ actor_id: actor.id, pick_outcome: pick, amount_copper: 20 }),
  });
  if (res.ok) {
    const aRes = await fetch(`/api/v1/actors/${actor.id}`);
    if (aRes.ok) { actor = await aRes.json(); renderHud(); }
  }
};
document.getElementById('btnBetSurv')!.onclick = () => void bet('survived');
document.getElementById('btnBetWipe')!.onclick = () => void bet('wiped');
document.getElementById('btnTick')!.onclick = async () => {
  if (!apiOnline) return;
  await fetch('/api/v1/world/tick', { method: 'POST' });
  if (actor) {
    const aRes = await fetch(`/api/v1/actors/${actor.id}`);
    if (aRes.ok) { actor = await aRes.json(); renderHud(); }
  }
  await refreshWorld();
};
document.getElementById('btnSaveSOP')!.onclick = async () => {
  if (!actor || !apiOnline) return;
  const [type, rawVal] = (document.getElementById('sopAction') as HTMLSelectElement).value.split(':');
  const val = type === 'adjust_price_pct' ? Number(rawVal) : rawVal;
  await fetch(`/api/v1/actors/${actor.id}/brain`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      safety_bounds: { min_price_ratio: 0.8, max_price_ratio: 1.6, pause_evil_rules_if_alignment_below: -25 },
      rules: [{ priority: 1, enabled: true, subject_cond: { type: 'hero_hp_below', value: 0.35 }, context_cond: { type: 'buying_category', value: 'healing_potion' }, action: { type, value: val } }],
    }),
  });
  if (!isMacroView) toggleCameraMode();
};

// --- Animation Loop ---
const clock = new THREE.Clock();
const targetCamPos = new THREE.Vector3();
const targetLook = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  portal.rotation.x = Math.sin(t * 2) * 0.04;
  for (const jp of jobProps) jp.mesh.rotation.y += dt * 1.4;

  // Move AI Adventurers between Light Town -> Tavern -> AI Dungeon
  for (const h of aiHeroes) {
    h.t += dt * h.speed;
    const x = Math.sin(h.t) * 18 + 14;
    const z = Math.cos(h.t * 0.7) * 14 - 4;
    h.mesh.position.set(x, 0, z);
  }

  // Player WASD movement in Micro mode
  if (actor && !isMacroView) {
    const speed = 13 * dt;
    if (keys['KeyW']) playerGroup.position.z -= speed;
    if (keys['KeyS']) playerGroup.position.z += speed;
    if (keys['KeyA']) playerGroup.position.x -= speed;
    if (keys['KeyD']) playerGroup.position.x += speed;
  }

  // Detect nearest contact job-change prop
  nearProp = null;
  for (const jp of jobProps) {
    const dist = Math.hypot(playerGroup.position.x - jp.x, playerGroup.position.z - jp.z);
    if (dist < 3.4) { nearProp = jp; break; }
  }
  if (nearProp && actor && !isMacroView) {
    promptEl.style.display = 'block';
    promptEl.textContent = `按 [E] 接觸轉職：${nearProp.label}`;
  } else {
    promptEl.style.display = 'none';
  }

  // Smooth 0.6s Macro <-> Micro Camera Lerp
  if (isMacroView) {
    targetCamPos.set(playerGroup.position.x + 4, 42, playerGroup.position.z + 32);
    targetLook.set(playerGroup.position.x + 4, 0, playerGroup.position.z);
  } else {
    targetCamPos.set(playerGroup.position.x, 8.5, playerGroup.position.z + 11.5);
    targetLook.set(playerGroup.position.x, 1.8, playerGroup.position.z);
  }
  camera.position.lerp(targetCamPos, Math.min(1, dt * 6));
  camera.lookAt(targetLook);

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

void bootstrap();
animate();
