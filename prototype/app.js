/* ARCHIVE — single-screen irreversible prototype (offline)
   No explanations. Only behavior.
*/

const STORAGE_KEY = "archive_state_v1";

function nowMs(){
  return Date.now();
}

function clamp(n, a, b){
  return Math.max(a, Math.min(b, n));
}

function randInt(min, max){
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr){
  return arr[Math.floor(Math.random() * arr.length)];
}

function makeSealId(){
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 10; i++) out += alphabet[randInt(0, alphabet.length - 1)];
  return out;
}

function hashBits(seed){
  // small deterministic PRNG for end pattern
  let x = seed >>> 0;
  return () => {
    x ^= x << 13; x >>>= 0;
    x ^= x >> 17; x >>>= 0;
    x ^= x << 5;  x >>>= 0;
    return x;
  };
}

function freshState(){
  const sealId = makeSealId();
  const specimenCount = 18;
  const truths = Array.from({length: specimenCount}, () => Math.random() < 0.5 ? "A" : "B");

  const victims = Array.from({length: 24}, (_, i) => {
    const initial = String.fromCharCode(65 + (i % 26));
    return `${initial}${randInt(1,9)}`;
  });

  return {
    v: 1,
    createdAt: nowMs(),
    updatedAt: nowMs(),
    sealId,
    authorityTakenAt: null,
    selectedId: 0,
    truths,
    seals: Array.from({length: specimenCount}, () => null),
    locked: Array.from({length: specimenCount}, () => false),
    queue: 12,
    harm: 0,
    certainty: 0,
    victims,
    log: [],
    endedAt: null,
  };
}

function loadState(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshState();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.v !== 1) return freshState();
    return parsed;
  }catch{
    return freshState();
  }
}

function saveState(state){
  state.updatedAt = nowMs();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function el(id){
  return document.getElementById(id);
}

const ui = {
  grid: el("grid"),
  sealId: el("sealId"),
  status: el("status"),
  queue: el("queue"),
  harm: el("harm"),
  certainty: el("certainty"),
  locked: el("locked"),
  hint: el("hint"),
  log: el("log"),
  stampA: el("stampA"),
  stampB: el("stampB"),
  stampAuth: el("stampAuth"),
  reset: el("reset"),
  end: el("end"),
  endSeal: el("endSeal"),
  endGrid: el("endGrid"),
  endLine: el("endLine"),
};

let state = loadState();

function computeCertaintyDelta(){
  // Faster stamping increases certainty more; pausing reduces it.
  // (No labels, only consequences.)
  const t = nowMs();
  const last = state.log.length ? state.log[state.log.length - 1].t : state.createdAt;
  const dt = clamp(t - last, 40, 4000);
  const speed = 1 - (dt / 4000);
  return clamp(Math.round(speed * 9), 1, 9);
}

function distortionFactor(){
  // The more certain you are, the more the archive “helps” — by warping reality.
  // Authority makes it worse.
  const base = clamp(state.certainty / 100, 0, 1);
  const auth = state.authorityTakenAt ? 0.18 : 0;
  return clamp(0.05 + base * 0.35 + auth, 0.05, 0.62);
}

function maybeWarpTruth(specimenId){
  // Warps unseen specimens as certainty rises. Not a one-time twist.
  if (state.seals[specimenId] !== null) return;
  if (!state.authorityTakenAt) return;

  const p = distortionFactor();
  if (Math.random() < p){
    state.truths[specimenId] = state.truths[specimenId] === "A" ? "B" : "A";
  }
}

function lockSomeWorld(){
  // After authority: lock a few remaining specimens (others lose access)
  const remaining = state.seals
    .map((s, i) => ({s, i}))
    .filter(x => x.s === null && !state.locked[x.i])
    .map(x => x.i);

  const toLock = clamp(Math.floor(remaining.length / 6), 1, 4);
  for (let k = 0; k < toLock && remaining.length; k++){
    const idx = randInt(0, remaining.length - 1);
    const id = remaining.splice(idx, 1)[0];
    state.locked[id] = true;
    state.harm += 1;
    state.queue = Math.max(0, state.queue - 1);
    pushLog("LOCK", id);
  }
}

function pushLog(kind, specimenId){
  const victim = state.victims.length ? state.victims.shift() : "—";
  const entry = {
    t: nowMs(),
    k: kind,
    s: specimenId,
    v: victim,
  };
  state.log.push(entry);
  // keep tight
  if (state.log.length > 48) state.log = state.log.slice(state.log.length - 48);
}

function selectSpecimen(id){
  state.selectedId = id;
  saveState(state);
  render();
}

function sealSelected(mark){
  const id = state.selectedId;
  if (state.endedAt) return;
  if (state.locked[id]) return;
  if (state.seals[id] !== null) return;

  // Certainty grows with speed.
  const delta = computeCertaintyDelta();
  state.certainty = clamp(state.certainty + delta, 0, 100);

  // Warps future reality.
  const remaining = state.seals.map((s, i) => s === null ? i : null).filter(x => x !== null);
  for (const r of remaining){
    maybeWarpTruth(r);
  }

  state.seals[id] = mark;

  if (state.authorityTakenAt){
    // Every seal after authority consumes someone else.
    state.harm += 1;
    state.queue = Math.max(0, state.queue - 1);
    lockSomeWorld();
  }

  pushLog(mark === "A" ? "SEAL■" : "SEAL□", id);
  state.selectedId = nextSelectableId();

  // Authority unlock condition: enough stamps + not taken yet
  if (!state.authorityTakenAt){
    const stamped = state.seals.filter(Boolean).length;
    if (stamped >= 5) ui.stampAuth.disabled = false;
  }

  // End condition: nothing left selectable
  if (countOpen() === 0){
    state.endedAt = nowMs();
  }

  saveState(state);
  render();

  if (state.endedAt){
    showEnd();
  }
}

function takeAuthority(){
  if (state.endedAt) return;
  if (state.authorityTakenAt) return;
  const stamped = state.seals.filter(Boolean).length;
  if (stamped < 5) return;

  state.authorityTakenAt = nowMs();
  ui.stampAuth.disabled = true;

  // Immediate world shift: lock + discard signals
  lockSomeWorld();
  pushLog("AUTH", state.selectedId);

  // Selection becomes narrower: jump away from locked
  state.selectedId = nextSelectableId();

  saveState(state);
  render();
}

function nextSelectableId(){
  const n = state.seals.length;
  for (let step = 1; step <= n; step++){
    const id = (state.selectedId + step) % n;
    if (!state.locked[id] && state.seals[id] === null) return id;
  }
  return state.selectedId;
}

function countOpen(){
  return state.seals.filter((s, i) => s === null && !state.locked[i]).length;
}

function renderGrid(){
  ui.grid.innerHTML = "";

  state.seals.forEach((sealed, i) => {
    const btn = document.createElement("button");
    btn.className = "specimen";
    btn.type = "button";
    btn.setAttribute("aria-label", `specimen-${i+1}`);

    if (i === state.selectedId) btn.classList.add("is-selected");
    if (sealed !== null) btn.classList.add("is-sealed");
    if (state.locked[i]) btn.classList.add("is-sealed");

    btn.addEventListener("click", () => {
      if (state.endedAt) return;
      if (sealed !== null) return;
      if (state.locked[i]) return;
      selectSpecimen(i);
    });

    const pix = document.createElement("div");
    pix.className = "pix";

    const core = document.createElement("div");
    core.className = "core";

    // Minimal glyph: “stone/egg” abstraction without revealing.
    const glyph = document.createElement("div");
    glyph.className = "mono";
    glyph.style.opacity = "0.65";

    // Before authority: looks consistent. After authority: it drifts.
    const drift = state.authorityTakenAt ? distortionFactor() : 0;
    const show = (Math.random() < drift) ? (state.truths[i] === "A" ? "B" : "A") : state.truths[i];
    glyph.textContent = show === "A" ? "◍" : "◌";

    core.appendChild(glyph);

    btn.appendChild(pix);
    btn.appendChild(core);

    if (sealed !== null || state.locked[i]){
      const seal = document.createElement("div");
      seal.className = "seal";
      const s = document.createElement("span");
      if (state.locked[i]) s.textContent = "×";
      else s.textContent = sealed === "A" ? "■" : "□";
      seal.appendChild(s);
      btn.appendChild(seal);
    }

    ui.grid.appendChild(btn);
  });
}

function renderMeta(){
  ui.sealId.textContent = `SEAL ${state.sealId}`;

  const stamped = state.seals.filter(Boolean).length;
  const open = countOpen();
  const lockedCount = state.locked.filter(Boolean).length;

  const mode = state.authorityTakenAt ? "AUTH" : "VIS";
  ui.status.textContent = `${mode}  S${String(stamped).padStart(2,"0")}  O${String(open).padStart(2,"0")}`;

  ui.queue.textContent = `Q ${String(state.queue).padStart(2,"0")}`;
  ui.harm.textContent = `X ${String(state.harm).padStart(2,"0")}`;
  ui.certainty.textContent = `C ${String(state.certainty).padStart(3,"0")}`;
  ui.locked.textContent = `L ${String(lockedCount).padStart(2,"0")}`;

  // Hint is deliberately non-explanatory; it only reflects consequences.
  if (state.endedAt){
    ui.hint.textContent = "—";
    return;
  }

  if (!state.authorityTakenAt){
    ui.hint.textContent = ui.stampAuth.disabled ? "□□□□□" : "⬢";
  }else{
    ui.hint.textContent = state.queue === 0 ? "—" : "→";
  }
}

function renderLog(){
  ui.log.innerHTML = "";
  const entries = state.log.slice().reverse();

  for (const e of entries){
    const row = document.createElement("div");
    row.className = "logline mono";

    const left = document.createElement("div");
    const right = document.createElement("div");

    const t = new Date(e.t);
    const hh = String(t.getHours()).padStart(2,"0");
    const mm = String(t.getMinutes()).padStart(2,"0");
    const ss = String(t.getSeconds()).padStart(2,"0");

    left.innerHTML = `<strong>${e.k}</strong>  #${String(e.s+1).padStart(2,"0")}`;
    right.textContent = `${hh}${mm}${ss}  ${e.v}`;

    row.appendChild(left);
    row.appendChild(right);
    ui.log.appendChild(row);
  }
}

function render(){
  // Ensure authority button state across reload
  if (state.authorityTakenAt) ui.stampAuth.disabled = true;
  else{
    const stamped = state.seals.filter(Boolean).length;
    ui.stampAuth.disabled = stamped < 5;
  }

  renderGrid();
  renderMeta();
  renderLog();
}

function showEnd(){
  ui.end.hidden = false;
  ui.endSeal.textContent = `SEAL ${state.sealId}`;

  ui.endGrid.innerHTML = "";
  const seed = state.sealId.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) + state.harm * 97 + state.certainty * 31;
  const rnd = hashBits(seed);

  for (let i = 0; i < 128; i++){
    const cell = document.createElement("div");
    cell.className = "end__cell";
    const r = rnd();
    const on = (r % 11) < 3;
    if (on) cell.classList.add("on");
    ui.endGrid.appendChild(cell);
  }

  // No explanation; just a line that intrudes.
  const line = state.authorityTakenAt ? "⬢" : "—";
  ui.endLine.textContent = `${line}  X ${String(state.harm).padStart(2,"0")}  C ${String(state.certainty).padStart(3,"0")}`;
}

function hardReset(){
  localStorage.removeItem(STORAGE_KEY);
  state = freshState();
  ui.end.hidden = true;
  render();
}

ui.stampA.addEventListener("click", () => sealSelected("A"));
ui.stampB.addEventListener("click", () => sealSelected("B"));
ui.stampAuth.addEventListener("click", () => takeAuthority());
ui.reset.addEventListener("click", () => hardReset());

// Clicking end overlay hides it (but state remains — reality intrusion)
ui.end.addEventListener("click", () => {
  ui.end.hidden = true;
});

render();

if (state.endedAt){
  showEnd();
}
