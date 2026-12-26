(() => {
  const STORE_KEY = "verb-review-v1";
  const PEOPLE = ["ich", "du", "er/sie/es", "wir", "ihr", "sie/Sie"];
  const TENSE_LABELS = {
    present: "Präsens",
    preterite: "Präteritum",
    perfect: "Perfekt"
  };
  const moduleSelect = document.querySelector("#moduleSelect");
  const nounModule = document.querySelector("#nounModule");
  const verbModule = document.querySelector("#verbModule");
  const helpButton = document.querySelector("#helpBtn");
  const modeLabel = document.querySelector("#modeLabel");
  const levelSelect = document.querySelector("#verbLevelFilter");
  const tenseSelect = document.querySelector("#verbTense");

  let verbs = [];
  let level = "all";
  let tense = "present";
  let current = null;
  let lastTask = "";
  let lastFocusedInput = null;
  let study = loadStudy();

  function loadStudy() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY));
      if (saved && saved.tasks && typeof saved.tasks === "object") return saved;
    } catch {}
    return { day: "", today: 0, tasks: {} };
  }

  function saveStudy() {
    localStorage.setItem(STORE_KEY, JSON.stringify(study));
  }

  function dayKey() {
    const date = new Date();
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  }

  function taskKey(verb, mode = tense) {
    return `${verb.id}:${mode}`;
  }

  function answerCount() {
    return tense === "perfect" ? 1 : PEOPLE.length;
  }

  function normalizeAnswer(value) {
    return String(value || "")
      .normalize("NFC")
      .toLocaleLowerCase("de-DE")
      .trim()
      .replace(/\s+/g, " ")
      .replace(/[.!?]+$/, "");
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[char]));
  }

  function choose(ignoreDue = false) {
    if (study.day !== dayKey()) {
      study.day = dayKey();
      study.today = 0;
    }
    let pool = verbs.filter(verb => level === "all" || verb.level === level);
    const now = Date.now();
    if (!ignoreDue) {
      pool = pool.filter(verb => {
        const progress = study.tasks[taskKey(verb)] || {};
        return !progress.due || progress.due <= now;
      });
    }
    if (pool.length > 1) {
      const withoutLast = pool.filter(verb => taskKey(verb) !== lastTask);
      if (withoutLast.length) pool = withoutLast;
    }
    if (!pool.length) {
      current = null;
      renderEmpty();
      saveStudy();
      return;
    }
    pool.sort((a, b) => {
      const aProgress = study.tasks[taskKey(a)] || {};
      const bProgress = study.tasks[taskKey(b)] || {};
      return (aProgress.seen || 0) - (bProgress.seen || 0);
    });
    const unseen = pool.filter(verb => !(study.tasks[taskKey(verb)] || {}).seen);
    const choices = unseen.length ? unseen : pool;
    current = {
      verb: choices[Math.floor(Math.random() * Math.min(choices.length, 8))],
      answers: Array(answerCount()).fill(""),
      checked: false,
      results: []
    };
    lastTask = taskKey(current.verb);
    lastFocusedInput = null;
    render();
  }

  function renderEmpty() {
    const availableCount = verbs.filter(verb => level === "all" || verb.level === level).length;
    document.querySelector("#verbCardCount").textContent = `${availableCount} 个动词 · 今日 ${study.today || 0} 组`;
    document.querySelector("#verbQuizType").textContent = tense === "perfect" ? "助动词 + Partizip II" : "六个人称变位";
    document.querySelector("#verbLemma").textContent = availableCount ? "这一轮练完了" : "这个等级暂时没有词";
    document.querySelector("#verbMeaning").textContent = "";
    document.querySelector("#verbTags").replaceChildren();
    document.querySelector("#verbPrompt").textContent = availableCount
      ? "目前没有到期的练习组，可以继续练习或切换时态。"
      : "请选择其他等级继续。";
    document.querySelector("#verbRows").replaceChildren();
    document.querySelector(".umlaut-keys").hidden = true;
    document.querySelector("#verbCheck").hidden = true;
    document.querySelector("#verbAgain").hidden = true;
    document.querySelector("#verbNext").hidden = true;
    document.querySelector("#verbRedo").hidden = true;
    const result = document.querySelector("#verbResult");
    result.hidden = false;
    result.innerHTML = availableCount
      ? `所有到期组都完成了。<button id="verbContinue" type="button">继续练习</button>`
      : "词库正在加载，或当前等级没有条目。";
    document.querySelector("#verbContinue")?.addEventListener("click", () => choose(true));
  }

  function render() {
    const verb = current.verb;
    const tags = [verb.level, verb.kind, verb.category, verb.separable ? "可分动词" : ""].filter(Boolean);
    document.querySelector("#verbCardCount").textContent = `${verbs.filter(item => level === "all" || item.level === level).length} 个动词 · 今日 ${study.today || 0} 组`;
    document.querySelector("#verbQuizType").textContent = tense === "perfect" ? "助动词 + Partizip II" : "六个人称变位";
    document.querySelector("#verbLemma").textContent = verb.word;
    document.querySelector("#verbMeaning").textContent = `${verb.en} · ${verb.zh}`;
    document.querySelector("#verbTags").innerHTML = tags.map(tag => `<span class="verb-tag ${tag === "unregelmäßig" ? "irregular" : ""}">${escapeHtml(tag)}</span>`).join("");
    document.querySelector("#verbPrompt").textContent = tense === "perfect"
      ? "只填写助动词原形 + Partizip II，例如 haben gemacht 或 sein gegangen。"
      : `填写六个人称的 ${TENSE_LABELS[tense]} 形式。`;
    document.querySelector(".umlaut-keys").hidden = false;
    const rowLabels = tense === "perfect" ? ["haben / sein"] : PEOPLE;
    document.querySelector("#verbRows").innerHTML = rowLabels.map((person, index) => {
      const result = current.results[index];
      const status = current.checked ? (result.correct ? "correct" : "incorrect") : "";
      const mark = current.checked ? (result.correct ? "✓" : "×") : "";
      const expected = current.checked && !result.correct
        ? `<div class="verb-expected">正确形式：${escapeHtml(result.expected)}</div>` : "";
      return `<div class="verb-row ${status}">
        <label class="verb-person" for="verbInput${index}">${person}</label>
        <input id="verbInput${index}" data-index="${index}" type="text" inputmode="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" aria-label="${tense === "perfect" ? "助动词和过去分词" : `${person} 的 ${TENSE_LABELS[tense]} 变位`}" value="${escapeHtml(current.answers[index])}" ${current.checked ? "disabled" : ""}>
        <span class="verb-mark" aria-hidden="true">${mark}</span>${expected}
      </div>`;
    }).join("");
    document.querySelector("#verbCheck").hidden = current.checked;
    document.querySelector("#verbAgain").hidden = !current.checked;
    document.querySelector("#verbNext").hidden = !current.checked;
    document.querySelector("#verbRedo").hidden = !current.checked;
    const resultBox = document.querySelector("#verbResult");
    if (current.checked) {
      const score = current.results.filter(result => result.correct).length;
      resultBox.textContent = `${score}/${current.results.length} 正确。按「重做这组」可再输入一次。`;
      resultBox.hidden = false;
    } else {
      resultBox.hidden = true;
      resultBox.textContent = "";
    }
    current.results = current.results || [];
    document.querySelectorAll("#verbRows input").forEach(input => {
      input.addEventListener("focus", () => { lastFocusedInput = input; });
      input.addEventListener("input", event => {
        const index = Number(event.target.dataset.index);
        current.answers[index] = event.target.value;
      });
      input.addEventListener("keydown", event => {
        if (event.key === "Enter") {
          event.preventDefault();
          if (!current.checked) {
            const index = Number(event.target.dataset.index);
            if (index < answerCount() - 1) document.querySelector(`#verbInput${index + 1}`)?.focus();
            else checkAnswers();
          }
        }
      });
    });
  }

  function checkAnswers() {
    if (!current || current.checked) return;
    const expectedForms = tense === "perfect"
      ? [`${current.verb.auxiliary} ${current.verb.participle}`]
      : current.verb.forms[tense];
    current.answers = [...document.querySelectorAll("#verbRows input")].map(input => input.value);
    current.results = current.answers.map((answer, index) => {
      const expected = expectedForms[index];
      const alternatives = tense === "perfect" ? [] : current.verb.alternatives?.[tense]?.[index] || [];
      const accepted = [expected, ...alternatives].map(normalizeAnswer);
      return { expected, correct: accepted.includes(normalizeAnswer(answer)) };
    });
    current.checked = true;
    study.today = (study.today || 0) + 1;
    study.day = dayKey();
    saveStudy();
    render();
  }

  function recordAndNext(again) {
    if (!current || !current.checked) return;
    const key = taskKey(current.verb);
    const progress = study.tasks[key] || { seen: 0, due: 0 };
    const allCorrect = current.results.every(result => result.correct);
    progress.seen = (progress.seen || 0) + 1;
    progress.interval = !again && allCorrect ? 24 * 60 * 60 * 1000 : 0;
    progress.due = Date.now() + (progress.interval || 10 * 60 * 1000);
    study.tasks[key] = progress;
    saveStudy();
    current = null;
    choose();
  }

  function redoCurrent() {
    if (!current) return;
    current.answers = Array(answerCount()).fill("");
    current.checked = false;
    current.results = [];
    lastFocusedInput = null;
    render();
    document.querySelector("#verbInput0")?.focus();
  }

  function insertLetter(letter) {
    const input = lastFocusedInput;
    if (!input || input.disabled) return;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;
    input.setRangeText(letter, start, end, "end");
    input.focus();
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function setModule(moduleName) {
    const isVerb = moduleName === "verbs";
    nounModule.hidden = isVerb;
    verbModule.hidden = !isVerb;
    moduleSelect.value = isVerb ? "verbs" : "nouns";
    modeLabel.textContent = isVerb ? "模块 2 · 动词变位" : "模块 1 · 名词";
    helpButton.onclick = () => document.querySelector(isVerb ? "#verbHelpDialog" : "#helpDialog").showModal();
    localStorage.setItem("learning-module", moduleSelect.value);
  }

  document.querySelector("#closeVerbHelp").addEventListener("click", () => document.querySelector("#verbHelpDialog").close());
  moduleSelect.addEventListener("change", () => setModule(moduleSelect.value));
  levelSelect.addEventListener("change", () => { level = levelSelect.value; choose(); });
  tenseSelect.addEventListener("change", () => { tense = tenseSelect.value; choose(); });
  document.querySelector("#verbCheck").addEventListener("click", checkAnswers);
  document.querySelector("#verbAgain").addEventListener("click", () => recordAndNext(true));
  document.querySelector("#verbNext").addEventListener("click", () => recordAndNext(false));
  document.querySelector("#verbRedo").addEventListener("click", redoCurrent);
  document.querySelectorAll(".umlaut-keys [data-letter]").forEach(button => {
    button.addEventListener("click", () => insertLetter(button.dataset.letter));
  });

  setModule(localStorage.getItem("learning-module") || "nouns");
  fetch("./verbs.json")
    .then(response => {
      if (!response.ok) throw new Error("Could not load verbs");
      return response.json();
    })
    .then(items => {
      verbs = items;
      choose();
    })
    .catch(() => {
      verbs = [];
      renderEmpty();
      document.querySelector("#verbLemma").textContent = "动词词库暂时打不开";
      document.querySelector("#verbMeaning").textContent = "请保持网络连接后刷新页面。";
      document.querySelector("#verbPrompt").textContent = "动词词库加载失败。";
      document.querySelector("#verbResult").textContent = "恢复网络后刷新页面即可重试。";
    });
})();
