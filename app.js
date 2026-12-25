const KEY = "wortkarte-v1";
const colors = { der: "#c9e6f3", die: "#f5d3cf", das: "#f3e5b7" };
let data = loadLocal();
let genderFilter = "all";
let levelFilter = "all";
let showChinese = Boolean(data.showChinese);
let current = null;
let toastTimer;

const stage = document.querySelector("#stage");
const rating = document.querySelector("#rating");
const addDialog = document.querySelector("#addDialog");
const helpDialog = document.querySelector("#helpDialog");

function loadLocal() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && Array.isArray(saved.cards)) return saved;
  } catch {}
  return { cards: [], day: "", today: 0, showChinese: false };
}

function save() {
  data.showChinese = showChinese;
  localStorage.setItem(KEY, JSON.stringify(data));
}

function dayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function today() {
  if (data.day !== dayKey()) {
    data.day = dayKey();
    data.today = 0;
    save();
  }
  return data.today || 0;
}

function mergeVocabulary(vocab) {
  const old = new Map(data.cards.map(card => [card.id, card]));
  const knownIds = new Set(vocab.map(card => card.id));
  const cards = vocab.map(card => {
    const previous = old.get(card.id) || {};
    return {
      ...card,
      interval: previous.interval || 0,
      due: previous.due || 0,
      seen: previous.seen || 0,
      custom: false
    };
  });
  for (const card of data.cards) {
    if (card.custom && !knownIds.has(card.id)) {
      cards.push({ ...card, en: card.en || "", level: card.level || "A1" });
    }
  }
  data.cards = cards;
  if (data.day !== dayKey()) {
    data.day = dayKey();
    data.today = 0;
  }
  save();
}

function filteredCards() {
  return data.cards.filter(card =>
    (genderFilter === "all" || card.gender === genderFilter) &&
    (levelFilter === "all" || card.level === levelFilter)
  );
}

function eligibleCards() {
  const now = Date.now();
  return filteredCards().filter(card => !card.due || card.due <= now);
}

function choose() {
  const pool = eligibleCards();
  if (!pool.length) {
    current = null;
    render();
    return;
  }
  pool.sort((a, b) => (a.interval - b.interval) || ((a.seen || 0) - (b.seen || 0)));
  const unseen = pool.filter(card => !card.seen);
  const choices = unseen.length ? unseen : pool;
  current = choices[Math.floor(Math.random() * Math.min(choices.length, 5))];
  delete current._flipped;
  render();
}

function render() {
  const done = today();
  document.querySelector("#dailyLabel").textContent = `今日复习 ${done} / 15`;
  document.querySelector("#dailySub").textContent = done >= 15 ? "今日目标完成，做得很好" : "每天一点点，积累看得见";
  document.querySelector("#dailyBar").style.width = `${Math.min(done / 15 * 100, 100)}%`;
  document.querySelector("#deckCount").textContent = `词库 · ${data.cards.length} 个名词`;
  document.querySelectorAll(".filter").forEach(button => button.classList.toggle("active", button.dataset.filter === genderFilter));
  document.querySelectorAll(".level-filter").forEach(button => button.classList.toggle("active", button.dataset.level === levelFilter));

  const list = filteredCards();
  if (!current) {
    rating.hidden = true;
    const filterName = levelFilter === "all" ? "当前筛选" : levelFilter;
    stage.innerHTML = `<div class="empty"><div class="empty-icon">☀️</div><h2>这一轮复习完成了</h2><p>${filterName}里到期的卡片都复习完啦。<br>明天再来，记忆会更牢。</p><button id="showAll">继续看全部词卡</button></div>`;
    document.querySelector("#showAll").onclick = () => { genderFilter = "all"; levelFilter = "all"; choose(); };
    return;
  }

  const index = list.findIndex(card => card.id === current.id) + 1;
  const flipped = Boolean(current._flipped);
  stage.innerHTML = `<article class="card ${flipped ? "flipped" : ""}" tabindex="0" role="button" aria-label="${flipped ? "德语答案，点击返回题面" : "英文提示，点击翻看答案"}">
    <div class="face front">
      <span class="tiny-label">EN → DE</span>
      <div class="front-tools"><span class="card-count">${String(index).padStart(2, "0")} / ${String(list.length).padStart(2, "0")}</span><button class="zh-toggle" type="button" aria-label="${showChinese ? "隐藏中文" : "显示中文"}">${showChinese ? "隐藏中文" : "中文 +"}</button></div>
      <div class="meaning-en">${escapeHtml(current.en || "Add an English meaning")}</div>
      <div class="meaning-zh" ${showChinese ? "" : "hidden"}>${escapeHtml(current.zh || current.meaning || "")}</div>
      <div class="hint">想一想：der、die 还是 das？</div>
      <div class="flipmark">轻点卡片翻面 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 8h13l-3-3M20 16H7l3 3"/><path d="M17 5l3 3-3 3M7 13l-3 3 3 3"/></svg></div>
    </div>
    <div class="face back" style="--gender-bg:${colors[current.gender]}">
      <span class="answer-label">${current.gender === "der" ? "阳性 · MASCULINE" : current.gender === "die" ? "阴性 · FEMININE" : "中性 · NEUTER"}</span>
      <div class="answer-word"><span class="word-text"><span class="article">${current.gender}</span> ${escapeHtml(current.word)}</span><button class="speech-btn" type="button" aria-label="播放德语发音"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h4l5 4V6l-5 4H4z"/><path d="M17 9a5 5 0 010 6M19.5 6.5a9 9 0 010 11"/></svg>发音</button></div>
      <div class="translation-en">${escapeHtml(current.en || "")}</div>
      <div class="translation">${escapeHtml(current.zh || current.meaning || "")}</div>
      <div class="gender-pill">${current.gender} · ${current.gender === "der" ? "阳性" : current.gender === "die" ? "阴性" : "中性"}</div>
      <div class="level-pill">${escapeHtml(current.level)} · CEFR</div>
      <div class="flipmark">轻点返回题面</div>
    </div>
  </article>`;

  const card = stage.querySelector(".card");
  card.onclick = () => { current._flipped = !current._flipped; render(); };
  card.onkeydown = event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      current._flipped = !current._flipped;
      render();
    }
  };
  stage.querySelector(".zh-toggle").onclick = event => {
    event.stopPropagation();
    showChinese = !showChinese;
    save();
    render();
  };
  stage.querySelector(".speech-btn").onclick = event => {
    event.stopPropagation();
    speakCurrent();
  };
  rating.hidden = !flipped;
  const intervals = [1, 3, 7, 14, 30];
  const next = `${intervals[Math.min(current.interval, intervals.length - 1)]} 天后复习`;
  document.querySelector("#nextInterval").textContent = next;
}

function speakCurrent() {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
    showToast("这台设备暂不支持网页语音");
    return;
  }
  const synth = window.speechSynthesis;
  const utterance = new SpeechSynthesisUtterance(`${current.gender} ${current.word}`);
  utterance.lang = "de-DE";
  utterance.rate = 0.88;
  const germanVoice = synth.getVoices().find(voice => voice.lang.toLowerCase().startsWith("de"));
  if (germanVoice) utterance.voice = germanVoice;
  synth.cancel();
  synth.speak(utterance);
}

function rate(kind) {
  if (!current) return;
  current.seen = (current.seen || 0) + 1;
  data.today = today() + 1;
  data.day = dayKey();
  if (kind === "again") {
    current.due = Date.now() + 10 * 60 * 1000;
    current.interval = 0;
    showToast("已加入稍后复习");
  } else if (kind === "hard") {
    current.due = Date.now() + 24 * 60 * 60 * 1000;
    current.interval = Math.max(1, current.interval);
    showToast("明天再复习这张");
  } else {
    const steps = [1, 3, 7, 14, 30];
    const index = Math.min(current.interval, steps.length - 1);
    current.interval = index + 1;
    current.due = Date.now() + steps[index] * 24 * 60 * 60 * 1000;
    showToast("记得不错，已安排下次复习");
  }
  save();
  choose();
}

function showToast(message) {
  const element = document.querySelector("#toast");
  element.textContent = message;
  element.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove("show"), 1800);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

document.querySelectorAll(".filter").forEach(button => button.onclick = () => { genderFilter = button.dataset.filter; choose(); });
document.querySelectorAll(".level-filter").forEach(button => button.onclick = () => { levelFilter = button.dataset.level; choose(); });
document.querySelectorAll(".rate").forEach(button => button.onclick = () => rate(button.dataset.rate));
document.querySelector("#addBtn").onclick = () => addDialog.showModal();
document.querySelector("#closeDialog").onclick = () => addDialog.close();
document.querySelector("#helpBtn").onclick = () => helpDialog.showModal();
document.querySelector("#closeHelp").onclick = () => helpDialog.close();

let chosenGender = "der";
document.querySelectorAll(".gender-choice").forEach(button => button.onclick = () => {
  chosenGender = button.dataset.g;
  document.querySelectorAll(".gender-choice").forEach(choice => choice.classList.toggle("selected", choice === button));
});

document.querySelector("#addForm").onsubmit = event => {
  event.preventDefault();
  const word = document.querySelector("#wordInput").value.trim();
  const en = document.querySelector("#englishInput").value.trim();
  const zh = document.querySelector("#meaningInput").value.trim();
  const level = document.querySelector("#levelInput").value;
  if (!word || !en || !zh) return;
  data.cards.push({ id: `custom-${Date.now()}`, gender: chosenGender, word: word[0].toLocaleUpperCase() + word.slice(1), en, zh, meaning: zh, level, interval: 0, due: 0, seen: 0, custom: true });
  save();
  addDialog.close();
  event.target.reset();
  chosenGender = "der";
  document.querySelectorAll(".gender-choice").forEach(choice => choice.classList.toggle("selected", choice.dataset.g === "der"));
  genderFilter = "all";
  levelFilter = "all";
  showToast("新词已加入词库");
  choose();
};

async function initialize() {
  try {
    const response = await fetch("./vocab.json");
    if (!response.ok) throw new Error("Vocabulary could not be loaded");
    mergeVocabulary(await response.json());
    choose();
  } catch {
    stage.innerHTML = `<div class="empty"><div class="empty-icon">📚</div><h2>词库暂时打不开</h2><p>请保持网络连接后刷新页面。</p></div>`;
    rating.hidden = true;
  }
}

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
initialize();
