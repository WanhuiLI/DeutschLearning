const KEY = "wortkarte-v1";
const colors = { der: "#c9e6f3", die: "#f5d3cf", das: "#f3e5b7" };
let data = loadLocal();
let genderFilter = "all";
let levelFilter = "all";
let declensionFilter = "all";
let showChinese = Boolean(data.showChinese);
let masteredReview = false;
let current = null;
let toastTimer;

const stage = document.querySelector("#stage");
const rating = document.querySelector("#rating");
const addDialog = document.querySelector("#addDialog");
const helpDialog = document.querySelector("#helpDialog");
const masteredDialog = document.querySelector("#masteredDialog");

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
      mastered: Boolean(previous.mastered),
      masteredAt: previous.masteredAt || 0,
      custom: false
    };
  });
  for (const card of data.cards) {
    if (card.custom && !knownIds.has(card.id)) {
      cards.push({
        ...card,
        en: card.en || "",
        level: card.level || "A1",
        plural: card.plural || "",
        pluralStatus: card.pluralStatus || (card.plural ? "known" : "unknown"),
        declension: card.declension || "strong"
      });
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
    Boolean(card.mastered) === masteredReview &&
    (genderFilter === "all" || card.gender === genderFilter) &&
    (levelFilter === "all" || card.level === levelFilter) &&
    (declensionFilter === "all" || card.declension === declensionFilter)
  );
}

function eligibleCards() {
  const now = Date.now();
  return filteredCards().filter(card => masteredReview || !card.due || card.due <= now);
}

function choose() {
  let pool = eligibleCards();
  if (masteredReview && current && pool.length > 1) {
    const withoutLast = pool.filter(card => card.id !== current.id);
    if (withoutLast.length) pool = withoutLast;
  }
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
  const activeCount = data.cards.filter(card => !card.mastered).length;
  const masteredCount = data.cards.filter(card => card.mastered).length;
  document.querySelector("#dailyLabel").textContent = masteredReview ? `已掌握复习 · ${masteredCount} 个词` : `今日复习 ${done} / 15`;
  document.querySelector("#dailySub").textContent = masteredReview ? "点按钮继续，或移回日常复习" : "已掌握的词可随时主动复习";
  document.querySelector("#dailyBar").style.width = masteredReview ? "100%" : `${Math.min(done / 15 * 100, 100)}%`;
  document.querySelector("#deckCount").textContent = masteredReview ? `主动复习 · ${masteredCount} 个名词` : `学习中 · ${activeCount} 个名词`;
  document.querySelector("#masteredBtn").textContent = masteredReview ? "退出主动复习" : `已掌握 ${masteredCount}`;
  document.querySelectorAll(".filter").forEach(button => button.classList.toggle("active", button.dataset.filter === genderFilter));
  document.querySelectorAll(".level-filter").forEach(button => button.classList.toggle("active", button.dataset.level === levelFilter));
  document.querySelectorAll(".declension-filter").forEach(button => button.classList.toggle("active", button.dataset.declension === declensionFilter));

  const list = filteredCards();
  if (!current) {
    rating.hidden = true;
    if (masteredReview && masteredCount === 0) {
      stage.innerHTML = `<div class="empty"><div class="empty-icon">✓</div><h2>还没有已掌握的词</h2><p>日常复习时，选择「再也别出现」的词会放在这里。</p><button id="returnToLearning">返回日常复习</button></div>`;
    } else if (masteredReview) {
      stage.innerHTML = `<div class="empty"><div class="empty-icon">✓</div><h2>这组词复习完了</h2><p>已掌握的词都看过了。你可以再开始一轮，或返回日常复习。</p><button id="restartMastered">再来一轮</button><button id="returnToLearning">返回日常复习</button></div>`;
    } else {
      const filterName = levelFilter === "all" ? "当前筛选" : levelFilter;
      stage.innerHTML = `<div class="empty"><div class="empty-icon">✓</div><h2>这一轮复习完成了</h2><p>${filterName}里到期的卡片都复习完了。</p><button id="showAll">继续看全部词卡</button></div>`;
    }
    document.querySelector("#returnToLearning")?.addEventListener("click", exitMasteredReview);
    document.querySelector("#restartMastered")?.addEventListener("click", choose);
    document.querySelector("#showAll")?.addEventListener("click", () => { genderFilter = "all"; levelFilter = "all"; declensionFilter = "all"; choose(); });
    return;
  }

  const index = list.findIndex(card => card.id === current.id) + 1;
  const flipped = Boolean(current._flipped);
  const sourceLabel = current.sources?.length ? current.sources.join(" · ") : "精选补充";
  const pluralText = current.pluralStatus === "no-common-plural"
    ? "无常用复数"
    : current.pluralStatus === "plural-only"
      ? `仅复数 · die ${current.plural || current.word}`
      : current.plural ? `${current.pluralStatus === "inferred" ? "推测 · " : ""}die ${current.plural}` : "复数待补";
  const declensionLabels = { strong: "强变化", weak: "弱变化 · N-Deklination", mixed: "混合变化", "plural-only": "仅复数" };
  const declensionText = declensionLabels[current.declension] || "变格待核";
  stage.innerHTML = `<article class="card ${flipped ? "flipped" : ""}" tabindex="0" role="button" aria-label="${flipped ? "德语答案，点击返回题面" : "英文提示，点击翻看答案"}">
    <div class="face front">
      <span class="tiny-label">EN → DE</span>
      <div class="front-tools"><span class="card-count">${String(index).padStart(2, "0")} / ${String(list.length).padStart(2, "0")}</span><button class="zh-toggle" type="button" aria-label="${showChinese ? "隐藏中文" : "显示中文"}">${showChinese ? "隐藏中文" : "中文 +"}</button></div>
      <div class="meaning-en">${escapeHtml(current.en || "Add an English meaning")}</div>
      <div class="meaning-zh" ${showChinese ? "" : "hidden"}>${escapeHtml(current.zh || current.meaning || "")}</div>
      <div class="flipmark">轻点卡片翻面 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 8h13l-3-3M20 16H7l3 3"/><path d="M17 5l3 3-3 3M7 13l-3 3 3 3"/></svg></div>
    </div>
    <div class="face back" style="--gender-bg:${colors[current.gender]}">
      <div class="answer-word"><span class="word-text"><span class="article">${current.gender}</span> ${escapeHtml(current.word)}</span><button class="speech-btn" type="button" aria-label="播放德语发音"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h4l5 4V6l-5 4H4z"/><path d="M17 9a5 5 0 010 6M19.5 6.5a9 9 0 010 11"/></svg>发音</button></div>
      <div class="plural-info"><small>复数</small>${escapeHtml(pluralText)}</div>
      <div class="declension-pill">${escapeHtml(declensionText)}</div>
      <div class="level-pill">${escapeHtml(current.level)} · CEFR</div>
      <div class="source-pill">${escapeHtml(sourceLabel)}</div>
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
  if (flipped && masteredReview) {
    rating.innerHTML = `<button class="rate" data-action="next">再看一个</button><button class="rate mastered" data-action="unmaster">移回日常复习</button>`;
  } else if (flipped) {
    rating.innerHTML = `<button class="rate again" data-action="again">再考我一次</button><button class="rate mastered" data-action="master">再也别出现</button>`;
  } else {
    rating.replaceChildren();
  }
}

function speakCurrent() {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
    showToast("这台设备暂不支持网页语音");
    return;
  }
  const synth = window.speechSynthesis;
  const utterance = new SpeechSynthesisUtterance(`${current.gender} ${current.word}`);
  utterance.lang = "de-DE";
  utterance.rate = 0.98;
  utterance.pitch = 1;
  const germanVoices = synth.getVoices().filter(voice => voice.lang.toLowerCase().startsWith("de"));
  const femaleName = /anna|marlene|vicki|viktoria|katja|petra|hedda|amala|female|frau/i;
  const qualityName = /premium|enhanced|natural|siri/i;
  const scoreVoice = voice =>
    (voice.lang.toLowerCase() === "de-de" ? 20 : 0) +
    (femaleName.test(`${voice.name} ${voice.voiceURI}`) ? 50 : 0) +
    (qualityName.test(`${voice.name} ${voice.voiceURI}`) ? 30 : 0) -
    (/compact/i.test(`${voice.name} ${voice.voiceURI}`) ? 10 : 0);
  const germanVoice = germanVoices.sort((a, b) => scoreVoice(b) - scoreVoice(a))[0];
  if (germanVoice) utterance.voice = germanVoice;
  synth.cancel();
  synth.speak(utterance);
}

function rate(action) {
  if (!current) return;
  if (masteredReview) {
    if (action === "unmaster") {
      current.mastered = false;
      current.masteredAt = 0;
      current.due = 0;
      save();
      showToast("已移回日常复习");
    }
    choose();
    return;
  }

  current.seen = (current.seen || 0) + 1;
  data.today = today() + 1;
  data.day = dayKey();
  if (action === "again") {
    current.due = Date.now() + 10 * 60 * 1000;
    current.interval = 0;
    showToast("已加入稍后复习");
  } else {
    current.mastered = true;
    current.masteredAt = Date.now();
    current.due = 0;
    showToast("已放入已掌握列表");
  }
  save();
  choose();
}

function exitMasteredReview() {
  masteredReview = false;
  current = null;
  choose();
}

function renderMasteredList() {
  const list = data.cards.filter(card => card.mastered).sort((a, b) => a.word.localeCompare(b.word, "de"));
  const container = document.querySelector("#masteredList");
  container.innerHTML = list.length ? list.map(card => `<button class="mastered-item" type="button" data-id="${escapeHtml(card.id)}"><strong>${escapeHtml(card.gender)} ${escapeHtml(card.word)}</strong><span>${escapeHtml(card.en || card.zh || "")}</span></button>`).join("") : `<p class="note">列表目前是空的。</p>`;
  container.querySelectorAll(".mastered-item").forEach(button => button.onclick = () => {
    const selected = data.cards.find(card => card.id === button.dataset.id);
    if (!selected) return;
    masteredReview = true;
    genderFilter = "all";
    levelFilter = "all";
    current = selected;
    delete current._flipped;
    declensionFilter = "all";
    masteredDialog.close();
    render();
  });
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
document.querySelectorAll(".declension-filter").forEach(button => button.onclick = () => { declensionFilter = button.dataset.declension; choose(); });
rating.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (button) rate(button.dataset.action);
});
document.querySelector("#addBtn").onclick = () => addDialog.showModal();
document.querySelector("#closeDialog").onclick = () => addDialog.close();
document.querySelector("#helpBtn").onclick = () => helpDialog.showModal();
document.querySelector("#closeHelp").onclick = () => helpDialog.close();
document.querySelector("#masteredBtn").onclick = () => {
  if (masteredReview) { exitMasteredReview(); return; }
  renderMasteredList();
  masteredDialog.showModal();
};
document.querySelector("#closeMastered").onclick = () => masteredDialog.close();
document.querySelector("#practiceMastered").onclick = () => {
  masteredDialog.close();
  masteredReview = true;
  genderFilter = "all";
  levelFilter = "all";
  declensionFilter = "all";
  choose();
};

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
  const plural = document.querySelector("#pluralInput").value.trim();
  const declension = document.querySelector("#declensionInput").value;
  const level = document.querySelector("#levelInput").value;
  if (!word || !en || !zh) return;
  data.cards.push({ id: `custom-${Date.now()}`, gender: chosenGender, word: word[0].toLocaleUpperCase() + word.slice(1), plural, pluralStatus: plural ? "known" : "unknown", declension, en, zh, meaning: zh, level, interval: 0, due: 0, seen: 0, mastered: false, custom: true });
  save();
  addDialog.close();
  event.target.reset();
  chosenGender = "der";
  document.querySelectorAll(".gender-choice").forEach(choice => choice.classList.toggle("selected", choice.dataset.g === "der"));
  genderFilter = "all";
  levelFilter = "all";
  declensionFilter = "all";
  masteredReview = false;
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
