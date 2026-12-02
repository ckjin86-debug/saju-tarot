/* 신묘(神妙) · 토속 귀신사주 · 신당 직답 Q&A · 78장 타로 */

const STATE = {
  pin: localStorage.getItem("saju_tarot_pin") || "",
  geminiKey: localStorage.getItem("saju_tarot_gemini_key") || "",
  serverAiReady: false,
  lastSaju: null,
  lastTosok: null,
  lastTarot: null,
  lastOracle: null,
  chatHistory: [],
  selectedPersona: "guija",
  selectedOracleCat: "auto",
  selectedTosokTheme: "guija",
  prompts: {},
  spreads: [],
  deck: [],
  profiles: [],
  pickPool: [],
  pickedCards: [],
  pickTargetCount: 1,
};

const LOCAL_PROFILES_KEY = "saju_tarot_profiles_v2";
function getLocalProfiles() {
  try { return JSON.parse(localStorage.getItem(LOCAL_PROFILES_KEY) || "[]"); } catch { return []; }
}
function setLocalProfiles(list) {
  localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(list));
}
function mergeProfiles(serverList, localList) {
  const map = new Map();
  [...localList, ...serverList].forEach((p) => {
    const key = `${p.name}_${p.birth_year}_${p.birth_month}_${p.birth_day}_${p.birth_hour ?? "u"}`;
    if (!map.has(key)) map.set(key, p);
  });
  return Array.from(map.values());
}

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function showToast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
}

function mdBold(text) {
  return (text || "").replace(/\*\*(.*?)\*\*/g, '<strong class="gold">$1</strong>');
}

function showLoading(title, sub = "정확한 만세력·36개월 타이밍·타로 기운을 AI 마스터가 1:1로 풀어내는 중입니다 (약 8~15초)") {
  const ov = $("#loadingOverlay");
  if (!ov) return;
  $("#loadingTitle").textContent = title;
  $("#loadingSub").textContent = sub;
  ov.classList.remove("hidden");
}
function hideLoading() {
  const ov = $("#loadingOverlay");
  if (ov) ov.classList.add("hidden");
}

function formatAiProse(text) {
  if (!text) return "";
  const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const lines = esc.split(/\r?\n/);
  let html = "";
  let inList = false;

  const inline = (s) => s.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      if (inList) { html += "</ul>"; inList = false; }
      continue;
    }
    if (/^---+$/.test(line)) {
      if (inList) { html += "</ul>"; inList = false; }
      html += '<hr class="ai-hr" />';
    } else if (/^#{1,4}\s+/.test(line)) {
      if (inList) { html += "</ul>"; inList = false; }
      const title = line.replace(/^#{1,4}\s+/, "");
      html += `<h4 class="ai-h">✦ ${inline(title)}</h4>`;
    } else if (/^([-*•]|\d+\.)\s+/.test(line)) {
      if (!inList) { html += '<ul class="ai-ul">'; inList = true; }
      const item = line.replace(/^([-*•]|\d+\.)\s+/, "");
      html += `<li>${inline(item)}</li>`;
    } else {
      if (inList) { html += "</ul>"; inList = false; }
      html += `<p>${inline(line)}</p>`;
    }
  }
  if (inList) html += "</ul>";
  return html;
}

async function apiFetch(url, options = {}) {
  // 정적 배포판: 서버 대신 브라우저 안의 로컬 엔진이 즉시 계산한다.
  const headers = Object.assign({}, options.headers || {});
  if (STATE.geminiKey) headers["X-Gemini-Key"] = STATE.geminiKey;
  try {
    return await window.SJ_LOCAL.handle(url, { ...options, headers });
  } catch (e) {
    throw new Error((e && e.message) || "요청 처리 중 오류가 발생했습니다.");
  }
}

/* ==================== PIN AUTH ==================== */
async function initAuth() {
  // 정적 배포판: PIN 잠금 없이 바로 시작 (모든 데이터는 이 브라우저 안에만 저장)
  $("#pinOverlay").classList.add("hidden");
  STATE.serverAiReady = false;
  updateAiStatusUI();
  try {
    await bootApp();
  } catch (e) {
    console.error(e);
    showToast("앱 초기화 오류: " + e.message);
  }
}

$("#pinSubmitBtn").addEventListener("click", async () => {
  const pin = $("#pinInput").value.trim();
  if (!pin) return;
  try {
    const res = await fetch("/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    });
    if (!res.ok) {
      $("#pinError").textContent = "비밀번호(PIN)가 올바르지 않습니다.";
      return;
    }
    STATE.pin = pin;
    localStorage.setItem("saju_tarot_pin", pin);
    $("#pinOverlay").classList.add("hidden");
    $("#pinError").textContent = "";
    await bootApp();
  } catch (e) {
    $("#pinError").textContent = "서버 연결 오류";
  }
});

$("#pinInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") $("#pinSubmitBtn").click();
});

/* ==================== TABS ==================== */
function switchTab(tabName) {
  $$(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
  $$(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${tabName}`));
  if (tabName === "archive") loadArchive();
}

$$(".tab-btn[data-tab]").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

/* ==================== AI MASTER MODAL ==================== */
function updateAiStatusUI() {
  const active = STATE.serverAiReady || !!STATE.geminiKey;
  const btn = $("#openAiModalBtn");
  if (btn) btn.textContent = active ? "✨ AI 도사 ON" : "✨ AI 도사 설정";
  const banner = $("#aiStatusBanner");
  if (banner) {
    banner.innerHTML = active
      ? `<strong style="color:#86efac;">✅ AI 마스터 실시간 상담 활성화됨!</strong> (진짜 사람처럼 일상 예시와 꼬리물기 대화를 생성합니다)`
      : `<strong class="gold">⚡ 현재 기본 엔진 모드</strong> — 무료 Gemini API 키를 넣으면 진짜 사람처럼 훨씬 길고 생생한 1:1 대화가 열립니다.`;
  }
}
$("#openAiModalBtn").addEventListener("click", () => {
  $("#geminiKeyInput").value = STATE.geminiKey;
  updateAiStatusUI();
  $("#aiModal").classList.remove("hidden");
});
$("#closeAiModalBtn").addEventListener("click", () => $("#aiModal").classList.add("hidden"));
$("#saveGeminiKeyBtn").addEventListener("click", () => {
  const k = $("#geminiKeyInput").value.trim();
  if (!k) return showToast("API 키를 입력해 주세요.");
  STATE.geminiKey = k;
  localStorage.setItem("saju_tarot_gemini_key", k);
  updateAiStatusUI();
  $("#aiModal").classList.add("hidden");
  showToast("✨ AI 마스터 모드가 활성화되었습니다!");
});
$("#clearGeminiKeyBtn").addEventListener("click", () => {
  STATE.geminiKey = "";
  localStorage.removeItem("saju_tarot_gemini_key");
  $("#geminiKeyInput").value = "";
  updateAiStatusUI();
  showToast("AI 키가 해제되었습니다.");
});

$("#quickLinkSaju").addEventListener("click", (e) => {
  e.preventDefault();
  switchTab("saju");
});

/* ==================== BOOT ==================== */
async function bootApp() {
  const [meta, profData, promptData] = await Promise.all([
    apiFetch("/api/tarot/meta"),
    apiFetch("/api/profiles"),
    apiFetch("/api/oracle/prompts"),
  ]);
  STATE.spreads = meta.spreads;
  STATE.deck = meta.deck_preview;
  STATE.prompts = promptData.prompts || {};
  renderSpreadOptions();
  const merged = mergeProfiles(profData.profiles || [], getLocalProfiles());
  setLocalProfiles(merged);
  renderProfileDropdown(merged);
  renderPopularPrompts("auto");

  // 저장된 내 프로필이 있으면 앱 열자마자 자동 로드 & 사주 자동 연동!
  if (merged.length > 0 && !STATE.lastSaju) {
    applyProfileToForm(merged[0]);
    try {
      const p = merged[0];
      const res = await apiFetch("/api/saju/analyze", {
        method: "POST",
        body: JSON.stringify({
          name: p.name,
          gender: p.gender,
          calendar_type: p.calendar_type || "solar",
          is_leap_month: !!p.is_leap_month,
          birth_year: Number(p.birth_year),
          birth_month: Number(p.birth_month),
          birth_day: Number(p.birth_day),
          birth_hour: p.time_unknown ? null : Number(p.birth_hour ?? 12),
          birth_minute: p.time_unknown ? 0 : Number(p.birth_minute ?? 0),
          time_unknown: !!p.time_unknown,
          use_seoul_offset: p.use_seoul_offset !== 0 && p.use_seoul_offset !== false,
          save_to_profile: false,
        }),
      });
      STATE.lastSaju = res.result;
      renderSajuExpertAccordion(res.result);
      renderBluntReport(res.result.master_pro && res.result.master_pro.blunt);
      renderMasterProReport(res.result.master_pro);
      updateOracleSajuBadge();
    } catch (e) {
      console.warn("Auto-saju link skipped:", e);
    }
  }
}

function applyProfileToForm(p) {
  if (!p) return;
  $("#sajuName").value = p.name;
  $("#sajuGender").value = p.gender;
  $("#sajuCalType").value = p.calendar_type === "lunar" ? (p.is_leap_month ? "lunar_leap" : "lunar") : "solar";
  $("#sajuYear").value = p.birth_year;
  $("#sajuMonth").value = p.birth_month;
  $("#sajuDay").value = p.birth_day;
  $("#sajuTimeUnknown").checked = !!p.time_unknown;
  $("#sajuHour").disabled = !!p.time_unknown;
  $("#sajuMinute").disabled = !!p.time_unknown;
  if (!p.time_unknown) {
    $("#sajuHour").value = p.birth_hour ?? 12;
    $("#sajuMinute").value = p.birth_minute ?? 0;
  }
  $("#sajuSeoulOffset").checked = p.use_seoul_offset !== 0 && p.use_seoul_offset !== false;
}

/* ==================== TAB 1: 신당 직답 Q&A ==================== */
$$("#personaPicker .persona-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$("#personaPicker .persona-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    STATE.selectedPersona = btn.dataset.persona;
  });
});

$$("#oracleCategoryChips .cat-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$("#oracleCategoryChips .cat-chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    STATE.selectedOracleCat = btn.dataset.cat;
    renderPopularPrompts(btn.dataset.cat);
  });
});

function renderPopularPrompts(cat) {
  let list = [];
  if (cat === "auto") {
    list = [
      ...(STATE.prompts.money || []).slice(0, 2),
      ...(STATE.prompts.career || []).slice(0, 1),
      ...(STATE.prompts.love || []).slice(0, 1),
      ...(STATE.prompts.ghost || []).slice(0, 1),
      ...(STATE.prompts.general || []).slice(0, 1),
    ];
  } else {
    list = STATE.prompts[cat] || STATE.prompts.general || [];
  }
  $("#popularQuestionChips").innerHTML = list
    .map((q) => `<button type="button" class="prompt-chip" data-q="${q.replace(/"/g, "&quot;")}">💬 ${q}</button>`)
    .join("");
  $$("#popularQuestionChips .prompt-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      $("#oracleQuestionInput").value = btn.dataset.q;
      askOracle();
    });
  });
}

function updateOracleSajuBadge() {
  if (STATE.lastSaju) {
    const s = STATE.lastSaju;
    $("#oracleSajuBadge").innerHTML = `✅ 사주 연동됨: <strong class="gold">${s.profile.name} (${s.day_master.ilju_kr}일주 · 귀신 ${s.gwishin.gwishin_score}점)</strong>`;
  }
}

function renderChatLog() {
  const box = $("#oracleChatLog");
  if (!STATE.chatHistory.length) {
    box.classList.add("hidden");
    $("#resetChatBtn").classList.add("hidden");
    return;
  }
  box.classList.remove("hidden");
  $("#resetChatBtn").classList.remove("hidden");
  box.innerHTML = STATE.chatHistory
    .map((m) => `<div class="chat-bubble ${m.role}">${m.role === "user" ? "나: " : `${m.persona || "도사"}: `}${m.text}</div>`)
    .join("");
  box.scrollTop = box.scrollHeight;
}

$("#resetChatBtn").addEventListener("click", () => {
  STATE.chatHistory = [];
  renderChatLog();
  showToast("새 상담 대화를 시작합니다.");
});

async function askOracle() {
  const q = $("#oracleQuestionInput").value.trim() || "지금 나에게 가장 시급한 운의 흐름과 선택은?";
  const askBtn = $("#oracleAskBtn");
  askBtn.disabled = true;
  askBtn.textContent = "🕯️ 점사 풀이 중...";
  showLoading("🕯️ 신당에서 사주와 타로를 겹쳐 점사를 푸는 중...");
  try {
    const data = await apiFetch("/api/oracle/ask", {
      method: "POST",
      body: JSON.stringify({
        question: q,
        category: STATE.selectedOracleCat,
        persona: STATE.selectedPersona,
        saju: STATE.lastSaju,
        chat_history: STATE.chatHistory.slice(-8),
      }),
    });
    STATE.lastOracle = data.result;
    STATE.chatHistory.push({ role: "user", text: q });
    const aiSummary = data.result.ai_narrative
      ? data.result.ai_narrative.replace(/[#*\n]+/g, " ").slice(0, 200) + "..."
      : `${data.result.signal_emoji} ${data.result.short_verdict}`;
    STATE.chatHistory.push({
      role: "ai",
      persona: data.result.persona,
      text: aiSummary,
    });
    renderChatLog();
    renderOracleResult(data.result);
    $("#oracleQuestionInput").value = "";
    showToast(`${data.result.persona}의 직답이 도착했습니다!`);
  } catch (err) {
    showToast("오류: " + err.message);
  } finally {
    hideLoading();
    askBtn.disabled = false;
    askBtn.textContent = "🕯️ 신당 직답 받기";
  }
}

$("#oracleAskBtn").addEventListener("click", askOracle);
$("#oracleQuestionInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") askOracle();
});

/* ==================== ORACLE VIEW FILTER ==================== */
$$("#oracleViewFilter .cat-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$("#oracleViewFilter .cat-chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const v = btn.dataset.view;
    $("#oraclePanelCombined").classList.toggle("hidden", v !== "all" && v !== "combined");
    $("#oraclePanelSaju").classList.toggle("hidden", v !== "all" && v !== "saju");
    $("#oraclePanelTarot").classList.toggle("hidden", v !== "all" && v !== "tarot");
  });
});

function renderOracleResult(res) {
  $("#oracleResultArea").classList.remove("hidden");
  const banner = $("#oracleSignalBanner");
  banner.className = `signal-banner sig-${res.signal}`;
  banner.innerHTML = `
    <div>
      <span class="pill gold-pill">${res.signal_emoji} ${res.signal_label}</span>
      <div class="signal-verdict-text">${res.short_verdict}</div>
    </div>
    <div class="signal-conf">
      <div class="small muted">종합 확신 · 싱크로 ${res.sync_rate || 75}%</div>
      ${res.confidence}%
    </div>
  `;

  // ✨ AI 마스터 실시간 심층 풀이 표시 (AI 응답이 있으면 중복 정형화 텍스트 숨김 -> 깔끔한 단일 UX!)
  const aiCard = $("#oracleAiNarrativeCard");
  const hasAi = !!res.ai_narrative;
  if (hasAi && aiCard) {
    aiCard.classList.remove("hidden");
    $("#oracleAiNarrativeBody").innerHTML = formatAiProse(res.ai_narrative);
  } else if (aiCard) {
    aiCard.classList.add("hidden");
  }

  // ③ 사주 + 타로 통합 결론 (AI 응답이 있으면 중복 talk_lines 숨기고 핵심 액션/꼬리물기만 깔끔히 표시)
  $("#oraclePersonaLabel").textContent = `🕯️ ${res.persona}`;
  $("#oracleSajuLinkedTag").textContent = res.saju_linked ? "⚡ 사주 + 타로 통합 결론" : "타로 기반 즉답 (사주 연동 시 YYYY년 MM월 타이밍 표시)";
  $("#oracleResQuestion").textContent = `Q. ${res.question}`;
  $("#oracleTalkFeed").classList.toggle("hidden", hasAi);
  $("#oracleTalkFeed").innerHTML = hasAi ? "" : res.talk_lines.map((line) => `<p class="tosok-line">${mdBold(line)}</p>`).join("");
  $("#oracleBestCase").innerHTML = mdBold(res.best_case || "");
  $("#oracleTrapCase").innerHTML = mdBold(res.trap_case || "");
  $("#oracleActionSteps").innerHTML = (res.action_steps || []).map((st) => `<li>${mdBold(st)}</li>`).join("");
  $("#oracleLuckyTip").innerHTML = `<strong>🍀 ${res.lucky_tip}</strong>`;

  // 꼬리물기 후속 질문 칩
  const fEl = $("#oracleFollowups");
  if (fEl) {
    fEl.innerHTML = (res.followups || [])
      .map((fq) => `<button type="button" class="prompt-chip" data-fq="${fq.replace(/"/g, "&quot;")}">↳ ${fq}</button>`)
      .join("");
    $$("#oracleFollowups .prompt-chip").forEach((b) => {
      b.addEventListener("click", () => {
        $("#oracleQuestionInput").value = b.dataset.fq;
        askOracle();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  }

  // ① 사주로만 본 답 (정확한 YYYY년 MM월 타이밍 레이더)
  const so = res.saju_only || {};
  $("#oracleSajuVerdict").innerHTML = mdBold(so.verdict || "");
  $("#oracleSajuScore").textContent = so.available ? so.score : "-";
  $("#oracleSajuLines").innerHTML = (so.lines || []).map((ln) => `<p class="tosok-line">${mdBold(ln)}</p>`).join("");

  if (so.available && so.best_months && so.best_months.length) {
    $("#oracleExactTimingBox").innerHTML = `
      <div class="sub-box" style="border-color:rgba(34,197,94,0.45);background:rgba(34,197,94,0.06);">
        <h4 style="color:#86efac;">🏆 향후 3년 대박 피크 달 TOP 3</h4>
        <ul class="bullet-list small">
          ${so.best_months
            .map((m) => `<li><strong class="gold">${m.ym} (${m.ganji}) · ${m.score}점</strong><br/><span class="muted">${m.reason}</span></li>`)
            .join("")}
        </ul>
      </div>
      <div class="sub-box" style="border-color:rgba(239,68,68,0.45);background:rgba(239,68,68,0.06);">
        <h4 style="color:#fca5a5;">⛔ 절대 무리 금지 위험 달 TOP 2</h4>
        <ul class="bullet-list small">
          ${so.avoid_months
            .map((m) => `<li><strong style="color:#fca5a5;">${m.ym} (${m.ganji}) · ${m.score}점</strong><br/><span class="muted">${m.reason}</span></li>`)
            .join("")}
        </ul>
      </div>
    `;
  } else {
    $("#oracleExactTimingBox").innerHTML = `<div class="sub-box" style="grid-column:1/-1;"><p class="small muted">💡 [👻 토속·귀신사주] 탭에서 생년월일을 한 번만 입력하면 여기에 <strong>정확히 몇 년 몇 월에 돈/이직/인연이 제일 크게 터지는지</strong> TOP 3 달과 위험 달이 자동으로 뜹니다!</p></div>`;
  }

  const gdBox = $("#oracleGoldenDaeunBox");
  if (so.golden_daeun) {
    gdBox.classList.remove("hidden");
    gdBox.innerHTML = `<strong>🌊 인생 최대 황금 10년 대운:</strong> <span class="gold">${so.golden_daeun.range} · ${so.golden_daeun.ganji} (${so.golden_daeun.ten_god}, ${so.golden_daeun.score}점)</span>`;
  } else {
    gdBox.classList.add("hidden");
  }

  // ② 타로로만 본 답
  const to = res.tarot_only || {};
  $("#oracleTarotVerdict").innerHTML = mdBold(to.verdict || "");
  $("#oracleTarotScore").textContent = to.score ?? "-";
  $("#oracleTarotLines").innerHTML = (to.lines || []).map((ln) => `<p class="tosok-line">${mdBold(ln)}</p>`).join("");

  $("#oracleMiniCards").innerHTML = res.tarot.cards
    .map(
      (c) => `<div class="sub-box">
        <div class="shinsal-head">
          <span class="pill gold-pill">${c.position_name}</span>
          <span class="tarot-orient ${c.reversed ? "orient-rev" : "orient-up"}">${c.orientation_kr}</span>
        </div>
        <div style="font-weight:800;margin:4px 0;">${c.symbol} ${c.name_kr}</div>
        <div class="small muted">${c.keywords}</div>
      </div>`
    )
    .join("");
}

$("#saveOracleHistoryBtn").addEventListener("click", async () => {
  if (!STATE.lastOracle) return;
  const o = STATE.lastOracle;
  await apiFetch("/api/history", {
    method: "POST",
    body: JSON.stringify({
      reading_type: "oracle",
      title: `[신당직답·${o.persona}] ${o.question.slice(0, 34)}`,
      summary: `${o.signal_emoji} ${o.short_verdict} (${o.confidence}%)`,
      payload: o,
    }),
  });
  showToast("신당 직답이 아카이브에 저장되었습니다!");
});

/* ==================== TAB 2: 토속·귀신사주 ==================== */
$("#sajuTimeUnknown").addEventListener("change", (e) => {
  $("#sajuHour").disabled = e.target.checked;
  $("#sajuMinute").disabled = e.target.checked;
});

$$("#tosokThemePicker .tosok-theme-card").forEach((btn) => {
  btn.addEventListener("click", async () => {
    $$("#tosokThemePicker .tosok-theme-card").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    STATE.selectedTosokTheme = btn.dataset.theme;
    // 이미 사주가 분석되어 있으면 즉시 테마만 바꿔서 새로 풀이!
    if (STATE.lastSaju) {
      await fetchAndRenderTosok(STATE.lastSaju, STATE.selectedTosokTheme);
    }
  });
});

function renderProfileDropdown(profiles) {
  STATE.profiles = profiles;
  const opts =
    `<option value="">저장된 프로필 불러오기 (${profiles.length})</option>` +
    profiles
      .map(
        (p) =>
          `<option value="${p.id}">${p.name} (${p.birth_year}.${p.birth_month}.${p.birth_day} ${
            p.gender === "M" ? "남" : "여"
          })</option>`
      )
      .join("");
  $("#profileSelect").innerHTML = opts;
  if ($("#compAProfileSelect")) $("#compAProfileSelect").innerHTML = opts;
  if ($("#compBProfileSelect")) $("#compBProfileSelect").innerHTML = opts;
}

function bindCompatProfileSelect(prefix) {
  const sel = $(`#comp${prefix}ProfileSelect`);
  const chk = $(`#comp${prefix}TimeUnknown`);
  if (chk) {
    chk.addEventListener("change", (e) => {
      $(`#comp${prefix}Hour`).disabled = e.target.checked;
      $(`#comp${prefix}Minute`).disabled = e.target.checked;
    });
  }
  if (sel) {
    sel.addEventListener("change", (e) => {
      const p = STATE.profiles.find((x) => x.id === Number(e.target.value));
      if (!p) return;
      $(`#comp${prefix}Name`).value = p.name;
      $(`#comp${prefix}Gender`).value = p.gender;
      $(`#comp${prefix}CalType`).value = p.calendar_type === "lunar" ? (p.is_leap_month ? "lunar_leap" : "lunar") : "solar";
      $(`#comp${prefix}Year`).value = p.birth_year;
      $(`#comp${prefix}Month`).value = p.birth_month;
      $(`#comp${prefix}Day`).value = p.birth_day;
      $(`#comp${prefix}TimeUnknown`).checked = !!p.time_unknown;
      $(`#comp${prefix}Hour`).disabled = !!p.time_unknown;
      $(`#comp${prefix}Minute`).disabled = !!p.time_unknown;
      if (!p.time_unknown) {
        $(`#comp${prefix}Hour`).value = p.birth_hour ?? 12;
        $(`#comp${prefix}Minute`).value = p.birth_minute ?? 0;
      }
      showToast(`${prefix}에 '${p.name}' 프로필을 불러왔습니다.`);
    });
  }
}
bindCompatProfileSelect("A");
bindCompatProfileSelect("B");

$("#profileSelect").addEventListener("change", (e) => {
  const pid = Number(e.target.value);
  const p = STATE.profiles.find((x) => x.id === pid);
  if (!p) return;
  $("#sajuName").value = p.name;
  $("#sajuGender").value = p.gender;
  $("#sajuCalType").value = p.calendar_type === "lunar" ? (p.is_leap_month ? "lunar_leap" : "lunar") : "solar";
  $("#sajuYear").value = p.birth_year;
  $("#sajuMonth").value = p.birth_month;
  $("#sajuDay").value = p.birth_day;
  $("#sajuTimeUnknown").checked = !!p.time_unknown;
  $("#sajuHour").disabled = !!p.time_unknown;
  $("#sajuMinute").disabled = !!p.time_unknown;
  if (!p.time_unknown) {
    $("#sajuHour").value = p.birth_hour ?? 12;
    $("#sajuMinute").value = p.birth_minute ?? 0;
  }
  $("#sajuSeoulOffset").checked = !!p.use_seoul_offset;
  showToast(`'${p.name}' 프로필을 불러왔습니다.`);
});

function collectSajuFormPayload(forceSave = false) {
  const calVal = $("#sajuCalType").value;
  return {
    name: $("#sajuName").value.trim() || "나",
    gender: $("#sajuGender").value,
    calendar_type: calVal.startsWith("lunar") ? "lunar" : "solar",
    is_leap_month: calVal === "lunar_leap",
    birth_year: Number($("#sajuYear").value),
    birth_month: Number($("#sajuMonth").value),
    birth_day: Number($("#sajuDay").value),
    birth_hour: $("#sajuTimeUnknown").checked ? null : Number($("#sajuHour").value),
    birth_minute: $("#sajuTimeUnknown").checked ? 0 : Number($("#sajuMinute").value),
    time_unknown: $("#sajuTimeUnknown").checked,
    use_seoul_offset: $("#sajuSeoulOffset").checked,
    save_to_profile: forceSave || $("#sajuSaveProfile").checked,
  };
}

async function persistProfileForever(payload) {
  const localItem = {
    id: Date.now(),
    ...payload,
    time_unknown: payload.time_unknown ? 1 : 0,
    is_leap_month: payload.is_leap_month ? 1 : 0,
    use_seoul_offset: payload.use_seoul_offset ? 1 : 0,
  };
  const updated = mergeProfiles([localItem], getLocalProfiles());
  setLocalProfiles(updated);
  renderProfileDropdown(updated);
  try {
    await apiFetch("/api/profiles", { method: "POST", body: JSON.stringify(payload) });
  } catch (e) {
    console.warn("Server profile sync skipped:", e);
  }
}

$("#saveProfileNowBtn").addEventListener("click", async () => {
  const payload = collectSajuFormPayload(true);
  await persistProfileForever(payload);
  showToast(`💾 '${payload.name}' 생년월일이 영구 저장되었습니다! (다음 접속 시 자동 불러오기)`);
});

$("#sajuForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = collectSajuFormPayload(false);

  try {
    const data = await apiFetch("/api/saju/analyze", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    STATE.lastSaju = data.result;
    renderSajuExpertAccordion(data.result);
    renderBluntReport(data.result.master_pro && data.result.master_pro.blunt);
    renderMasterProReport(data.result.master_pro);
    await fetchAndRenderTosok(data.result, STATE.selectedTosokTheme);
    updateOracleSajuBadge();
    $("#saveSajuHistoryBtn").classList.remove("hidden");
    if (payload.save_to_profile) {
      await persistProfileForever(payload);
      $("#sajuSaveProfile").checked = false;
    }
    showToast("토속사주 풀이 완료!");
  } catch (err) {
    showToast("오류: " + err.message);
  }
});

async function fetchAndRenderTosok(saju, theme) {
  showLoading("👻 토속·귀신사주 심층 풀이를 작성하고 있습니다...");
  try {
    const tData = await apiFetch("/api/tosok/reading", {
      method: "POST",
      body: JSON.stringify({ saju, theme }),
    });
    STATE.lastTosok = tData.result;
    const r = tData.result;
    $("#sajuResultArea").classList.remove("hidden");
    const hasAi = !!r.ai_narrative;
    const tAiCard = $("#tosokAiNarrativeCard");
    if (hasAi && tAiCard) {
      tAiCard.classList.remove("hidden");
      $("#tosokAiNarrativeBody").innerHTML = formatAiProse(r.ai_narrative);
    } else if (tAiCard) {
      tAiCard.classList.add("hidden");
    }
    $("#tosokPersonaTag").textContent = `${r.persona} · ${r.persona_tag}`;
    $("#tosokIljuPill").textContent = `${saju.day_master.ilju_kr}(${saju.day_master.ilju_hj}) 일주 · ${saju.profile.zodiac}`;
    $("#tosokHeadline").textContent = r.headline;
    $("#ghostScoreNum").textContent = saju.gwishin.gwishin_score;

    // AI 심층 풀이가 있으면 중복되는 정형화 챕터는 숨겨서 깔끔한 단일 읽기 흐름 유지!
    $("#tosokSections").classList.toggle("hidden", hasAi);
    $("#tosokSections").innerHTML = hasAi
      ? ""
      : r.sections
          .map(
            (sec) => `<div class="tosok-chapter">
              <div class="tosok-chapter-head">
                <div class="chapter-seal">${sec.hanja}</div>
                <h3 class="serif-title">${sec.title}</h3>
              </div>
              <div class="tosok-feed">
                ${sec.lines.map((ln) => `<p class="tosok-line">${mdBold(ln)}</p>`).join("")}
              </div>
              <div class="chapter-highlight">✦ ${sec.highlight}</div>
            </div>`
          )
          .join("");

    const mGrid = $("#monthly2027Grid");
    if (r.monthly_2027 && r.monthly_2027.length) {
      mGrid.classList.remove("hidden");
      mGrid.innerHTML = r.monthly_2027
        .map(
          (m) => `<div class="month-card ${m.score >= 78 ? "good" : m.score <= 62 ? "warn" : ""}">
            <div class="shinsal-head">
              <strong class="small">${m.label.split(" ")[1] || m.label}</strong>
              <span class="gold small">${m.score}점</span>
            </div>
            <div class="small muted">${m.kr}월</div>
          </div>`
        )
        .join("");
    } else {
      mGrid.classList.add("hidden");
    }
    $("#sajuResultArea").scrollIntoView({ behavior: "smooth", block: "start" });
  } finally {
    hideLoading();
  }
}

function renderBluntReport(b) {
  const card = $("#bluntCard");
  if (!card) return;
  if (!b) { card.classList.add("hidden"); return; }
  card.classList.remove("hidden");

  $("#bluntHeadline").textContent = b.headline || "";
  $("#bluntSummary").textContent = b.summary || "";
  $("#bluntFacts").innerHTML = (b.facts || []).map((f) => `<span class="blunt-fact">${f}</span>`).join("");

  const gradeCls = (g) => "grade-" + String(g || "C").toLowerCase();
  $("#bluntGrades").innerHTML = (b.grades || [])
    .map(
      (g) => `<div class="blunt-grade ${gradeCls(g.grade)}">
        <div class="blunt-grade-head"><span>${g.label}</span><strong>${g.grade}</strong></div>
        <div class="blunt-grade-bar"><i style="width:${g.score}%"></i></div>
        <div class="blunt-grade-num">${g.score}점</div>
        <p class="small muted">${g.comment}</p>
      </div>`
    )
    .join("");

  $("#bluntTruths").innerHTML = (b.truths || [])
    .map(
      (t, i) => `<div class="blunt-truth">
        <div class="blunt-truth-title"><span class="blunt-num">${String(i + 1).padStart(2, "0")}</span>${t.title}</div>
        <p class="blunt-fact-line">${t.fact}</p>
        <div class="blunt-evidence">근거 · ${t.evidence}</div>
        <div class="blunt-fix"><strong>그래서 지금:</strong> ${t.fix}</div>
      </div>`
    )
    .join("");

  const cc = b.cross_check || {};
  $("#bluntCross").innerHTML =
    `<div class="cross-meta">교차 일치 신뢰도 <strong class="gold">${cc.reliability || 0}%</strong> · 서로 다른 체계가 같은 결론을 가리킬수록 적중률이 올라갑니다.</div>` +
    (cc.items || [])
      .map(
        (c) => `<div class="cross-item">
          <div class="cross-head"><strong>${c.icon || ""} ${c.topic}</strong><span class="cross-badge ${c.verdict.indexOf("일치") >= 0 ? "on" : "part"}">${c.verdict}</span></div>
          <ul class="cross-schools">${(c.schools || []).map((s) => `<li><span class="school-name">${s.name}</span> ${s.say}</li>`).join("")}</ul>
          <p class="cross-conclusion">${c.conclusion}</p>
          <div class="blunt-fix"><strong>행동:</strong> ${c.action}</div>
        </div>`
      )
      .join("");

  $("#bluntStop").innerHTML =
    `<h5>⛔ 지금 당장 끊어야 할 것</h5><ul class="blunt-stop-list">` +
    (b.stop || []).map((x) => `<li>${x}</li>`).join("") +
    `</ul>`;
  $("#bluntKeep").innerHTML =
    `<h5>✅ 그래도 이건 믿어도 된다</h5><ul class="blunt-keep-list">` +
    (b.keep || []).map((x) => `<li>${x}</li>`).join("") +
    `</ul>` +
    (b.daeun_note ? `<p class="small muted" style="margin-top:10px;">${b.daeun_note}</p>` : "") +
    (b.ziwei_note ? `<p class="small muted" style="margin-top:6px;">${b.ziwei_note}</p>` : "");

  const p = b.periods || {};
  const best = (p.best || []).map((m) => `<li><strong class="gold">${m.ym}</strong> <span class="small muted">${m.kr} · ${m.score}점</span><br/><span class="small">${m.note}</span></li>`).join("");
  const worst = (p.worst || []).map((m) => `<li><strong style="color:#fca5a5;">${m.ym}</strong> <span class="small muted">${m.kr} · ${m.score}점</span><br/><span class="small">${m.note}</span></li>`).join("");
  $("#bluntPeriods").innerHTML =
    `<div class="blunt-two-col" style="gap:14px;">
      <div class="period-box good"><h5>🟢 노려야 할 달 (향후 2년)</h5><ul>${best}</ul></div>
      <div class="period-box bad"><h5>🔴 피해야 할 달 (향후 2년)</h5><ul>${worst}</ul></div>
    </div>`;
}

function renderMasterProReport(mp) {
  const card = $("#masterProCard");
  if (!mp || !card) return;
  card.classList.remove("hidden");

  // 1. 오늘의 실전 데일리 브리핑
  const db = mp.daily_briefing;
  $("#dailyBriefingBox").innerHTML = `
    <div class="shinsal-head" style="margin-bottom:8px;">
      <h4>📍 오늘의 실전 데일리 브리핑 (${db.date_str} · ${db.ganji})</h4>
      <span class="pill gold-pill">투자 ${db.invest_score}점 · 대인 ${db.social_score}점 · 멘탈 ${db.mental_score}점</span>
    </div>
    <ul class="bullet-list small">
      <li><strong>⏰ 오늘 최고의 황금 2시간대:</strong> <span class="gold">${db.golden_time}</span></li>
      <li><strong>👔 오늘의 개운 코디:</strong> ${db.lucky_coordi}</li>
      <li><strong>⛔ 오늘 절대 하지 말아야 할 1가지:</strong> <span style="color:#fca5a5;">${db.dont_today}</span></li>
    </ul>
  `;

  // 2. 지장간 겉·속 반전 심리 투시 + 일지 12운성
  const hp = mp.hidden_psyche;
  $("#hiddenPsycheBox").innerHTML = `
    <div class="tosok-chapter">
      <h4 style="color:var(--gold);margin-bottom:6px;">🧠 겉 vs 속(지장간) 반전 심리 투시</h4>
      <div style="font-weight:800;margin-bottom:6px;">「${hp.twist_title}」</div>
      <p class="tosok-line" style="font-size:0.93rem;">${hp.twist_desc}</p>
      <div class="small muted" style="margin-top:8px;">지장간 숨은 기운: ${hp.hidden_summary}</div>
    </div>
    <div class="tosok-chapter">
      <h4 style="color:var(--gold);margin-bottom:6px;">🔋 일지 12운성 에너지: 「${hp.day_stage} · ${hp.stage_title}」</h4>
      <p class="tosok-line" style="font-size:0.93rem;">${hp.stage_desc}</p>
    </div>
  `;

  // 2.5 맹파명리 + 궁통보감 조후 + 물상론
  const mg = mp.mangpa || {};
  const jh = mp.johu || {};
  const ms = mp.mulsang || {};
  if ($("#advancedSajuBox")) {
    $("#advancedSajuBox").innerHTML = `
      <div class="sub-box">
        <span class="pill gold-pill">⚔️ 맹파명리 (빈주·주공)</span>
        <div style="font-weight:800;margin:8px 0 4px;">${mg.pattern || ""}</div>
        <p class="small">${mg.desc || ""}</p>
      </div>
      <div class="sub-box">
        <span class="pill ghost-pill">🌡️ 궁통보감 조후 (계절 심리)</span>
        <div style="font-weight:800;margin:8px 0 4px;">${jh.climate || ""}</div>
        <p class="small">${jh.psyche || ""}</p>
        <p class="small gold" style="margin-top:6px;">구원투수: ${jh.savior || ""}</p>
      </div>
      <div class="sub-box">
        <span class="pill">🎨 물상론 (한 폭의 풍경)</span>
        <div style="font-weight:800;margin:8px 0 4px;">${ms.scene || ""}</div>
        <p class="small muted">${ms.health_tip || ""}</p>
      </div>
    `;
  }

  // 2.8 자미두수 4대 핵심궁 + 생년 사화
  const zw = mp.ziwei;
  if ($("#ziweiBox") && zw) {
    const c4 = zw.core_4 || {};
    const sh = zw.sihua || {};
    $("#ziweiBox").innerHTML = `
      <div class="remedy-box" style="margin-bottom:12px;">
        <strong>⭐ 자미두수 명반 (${zw.lunar_used} · ${zw.bureau} · 명궁 ${zw.ming_branch} / 신궁 ${zw.shen_branch})</strong><br/>
        <span class="small">💰 <strong>화록(돈·복):</strong> ${sh["화록(돈·복)"] || "-"} &nbsp;|&nbsp; ⚡ <strong>화권(주도):</strong> ${sh["화권(권력·주도)"] || "-"} &nbsp;|&nbsp; ✨ <strong>화과(귀인):</strong> ${sh["화과(명예·귀인)"] || "-"} &nbsp;|&nbsp; ⚠️ <strong>화기(주의):</strong> ${sh["화기(집착·주의)"] || "-"}</span>
      </div>
      <div class="two-col">
        ${[c4.ming, c4.wealth, c4.career, c4.love]
          .filter(Boolean)
          .map(
            (p) => `<div class="sub-box">
              <div class="shinsal-head">
                <strong>${p.palace}</strong>
                <span class="pill gold-pill">${p.stars}</span>
              </div>
              <div class="small gold" style="margin:4px 0;">${p.keyword} ${p.sihua && p.sihua.length ? "· " + p.sihua.join(", ") : ""}</div>
              <p class="small">${p.desc}</p>
            </div>`
          )
          .join("")}
      </div>
    `;
  }

  // 3. 십신 핵심 콤보 진단
  $("#tenGodCombosGrid").innerHTML = (mp.ten_god_combos || [])
    .map(
      (cb) => `<div class="sub-box">
        <div class="shinsal-head" style="margin-bottom:6px;">
          <strong>${cb.name}</strong>
          <span class="pill gold-pill">${cb.tag}</span>
        </div>
        <p class="small">${cb.fact}</p>
        <div class="remedy-box" style="margin-top:8px;font-size:0.83rem;"><strong>💡 현실 처방:</strong> ${cb.action}</div>
      </div>`
    )
    .join("");

  // 4. 재고 개고년 & 인생 대운 변곡점
  const li = mp.life_inflections || {};
  const gaegoHtml = (li.gaego_events || []).length
    ? `<div class="remedy-box" style="margin-bottom:12px;border-color:#22c55e;background:rgba(34,197,94,0.1);">
        <strong style="color:#86efac;">💰 재고(돈 창고) 문이 열리는 개고(開庫) 연도 포착!</strong>
        <ul class="bullet-list small" style="margin-top:6px;">
          ${li.gaego_events.map((g) => `<li><strong class="gold">${g.title}</strong> — ${g.desc}</li>`).join("")}
        </ul>
      </div>`
    : "";

  const inflHtml = `<div class="three-col">
    ${(li.inflections || [])
      .map(
        (inf) => `<div class="sub-box" style="${inf.is_golden ? "border-color:var(--gold);background:rgba(229,193,88,0.08);" : ""}">
          <span class="pill ${inf.is_golden ? "gold-pill" : "ghost-pill"}">${inf.mood}</span>
          <div style="font-weight:800;margin-top:8px;">${inf.period}</div>
          <div class="small gold">${inf.ganji} · ${inf.ten_god}</div>
          <p class="small muted" style="margin-top:6px;">${inf.note}</p>
        </div>`
      )
      .join("")}
  </div>`;

  $("#lifeInflectionsBox").innerHTML = gaegoHtml + inflHtml;
}

function renderSajuExpertAccordion(res) {
  $("#resStrengthYongshin").textContent = `${res.elements.strength_label} · 용신 ${res.elements.yongshin.name}`;
  $("#resBirthDates").textContent = `${res.profile.name} · 양력 ${res.profile.solar_date} · ${res.profile.lunar_date} · ${res.profile.birth_time} · ${res.profile.jeolgi} 절기`;

  $("#pillarsGrid").innerHTML = res.pillars
    .map((p) => {
      if (p.unknown) {
        return `<div class="pillar-col"><div class="pillar-label">${p.label}</div><div class="glyph-box"><span class="glyph-hj">?</span><span class="glyph-kr">미상</span></div></div>`;
      }
      const hiddenStr = p.hidden_stems.map((h) => `${h.kr}(${h.ten_god})`).join(" · ");
      return `<div class="pillar-col ${p.label === "일주" ? "day-pillar" : ""}">
        <div class="pillar-label">${p.label}</div>
        <div class="tengod-tag">${p.stem_ten_god}</div>
        <div class="glyph-box el-${p.stem.element}"><span class="glyph-hj">${p.stem.hj}</span><span class="glyph-kr">${p.stem.kr}</span></div>
        <div class="glyph-box el-${p.branch.element}"><span class="glyph-hj">${p.branch.hj}</span><span class="glyph-kr">${p.branch.kr}</span></div>
        <div class="tengod-tag" style="margin-top:6px;">${p.branch_ten_god}</div>
        <div class="stage-tag">12운성: ${p.twelve_stage}</div>
        <div class="hidden-stems-row">${hiddenStr}</div>
      </div>`;
    })
    .join("");

  const elMap = [
    ["wood", "목(木)", "#22c55e"],
    ["fire", "화(火)", "#ef4444"],
    ["earth", "토(土)", "#eab308"],
    ["metal", "금(金)", "#cbd5e1"],
    ["water", "수(水)", "#38bdf8"],
  ];
  $("#elementBars").innerHTML = elMap
    .map(([k, label, color]) => {
      const pct = res.elements.percentages[k];
      return `<div class="el-bar-row">
        <span class="el-bar-label" style="color:${color}">${label}</span>
        <div class="el-bar-track"><div class="el-bar-fill" style="width:${Math.min(100, pct)}%;background:${color};"></div></div>
        <span class="el-bar-val">${pct}%</span>
      </div>`;
    })
    .join("");
  $("#elementExtraNote").textContent = `${res.elements.strength_desc} ${res.elements.johu_note}`;

  const ys = res.elements.yongshin;
  $("#yongshinDetail").innerHTML = `
    <ul class="bullet-list small">
      <li><strong>핵심 용신:</strong> ${ys.name} / <strong>희신:</strong> ${res.elements.heesin.name} / <strong>기신:</strong> ${res.elements.gishin.name}</li>
      <li><strong>행운색 · 방위 · 숫자:</strong> ${ys.advice.lucky_colors.join(", ")} · ${ys.advice.lucky_direction} · ${ys.advice.lucky_numbers}</li>
      <li><strong>개운 루틴:</strong> ${ys.advice.lifestyle}</li>
      <li><strong>추천 분야:</strong> ${ys.advice.career}</li>
    </ul>
  `;

  const gw = res.gwishin;
  $("#shinsalGrid").innerHTML = gw.shinsals.length
    ? gw.shinsals
        .map(
          (sh) => `<div class="shinsal-item type-${sh.type}">
          <div class="shinsal-head"><strong>${sh.name}</strong><span class="pill ${sh.type === "ghost" ? "ghost-pill" : "gold-pill"}">${sh.badge}</span></div>
          <div class="small muted">위치: ${sh.positions.join(", ")}</div>
          <p class="small" style="margin-top:4px;">${sh.modern}</p>
          ${sh.caution ? `<p class="small" style="margin-top:6px;color:#fca5a5;">⚠️ ${sh.caution}</p>` : ""}
        </div>`
        )
        .join("")
    : `<div class="muted small">특수 흉살 없이 깔끔한 원국입니다.</div>`;

  const gmTxt = gw.gongmang.branches.join(", ") + (gw.gongmang.in_chart.length ? ` (${gw.gongmang.in_chart.join(", ")})` : " (원국 내 없음)");
  $("#gongmangSamjae").innerHTML = `<strong>공망:</strong> ${gmTxt} &nbsp;|&nbsp; <strong>삼재:</strong> ${gw.samjae_2026}`;

  $("#daeunMeta").textContent = `(${res.daeun.direction} · 대운수 ${res.daeun.daeun_number} · 현재 약 ${res.daeun.current_age}세)`;
  $("#daeunTimeline").innerHTML = res.daeun.cycles
    .map(
      (c) => `<div class="daeun-box ${c.is_current ? "current" : ""}">
        <div class="daeun-age">${c.start_age}~${c.end_age}세</div>
        <div class="daeun-hj">${c.hj}</div>
        <div class="small">${c.kr}</div>
        <div class="daeun-tg">${c.stem_ten_god}/${c.branch_ten_god}</div>
      </div>`
    )
    .join("");
}

$("#askWithThisSajuBtn").addEventListener("click", () => {
  const inlineQ = ($("#sajuInlineFollowup")?.value || "").trim();
  switchTab("oracle");
  if (inlineQ) {
    $("#oracleQuestionInput").value = inlineQ;
    $("#sajuInlineFollowup").value = "";
    askOracle();
  } else {
    $("#oracleQuestionInput").focus();
  }
});
$("#sajuInlineFollowup")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") $("#askWithThisSajuBtn").click();
});

$("#saveSajuHistoryBtn").addEventListener("click", async () => {
  if (!STATE.lastSaju || !STATE.lastTosok) return;
  await apiFetch("/api/history", {
    method: "POST",
    body: JSON.stringify({
      reading_type: "saju",
      title: `[${STATE.lastTosok.persona_tag}] ${STATE.lastSaju.profile.name} (${STATE.lastSaju.day_master.ilju_kr}일주)`,
      summary: STATE.lastTosok.headline,
      payload: { saju: STATE.lastSaju, tosok: STATE.lastTosok },
    }),
  });
  showToast("토속사주 풀이가 아카이브에 저장되었습니다!");
});

/* ==================== TAB 3: 78장 타로 ==================== */
const TAROT_PRESETS = {
  today: { spread: "one_card", cat: "general", q: "오늘 나에게 가장 중요한 한 마디와 운의 흐름은?" },
  money: { spread: "three_flow", cat: "money", q: "내 재물·주식·투자 흐름은 앞으로 어떻게 풀릴까?" },
  career: { spread: "three_solution", cat: "money", q: "지금 직장·이직·사업 고민의 원인과 해결책은?" },
  love: { spread: "inner_thoughts", cat: "love", q: "그 사람의 진짜 속마음과 우리 관계의 앞으로 흐름은?" },
  choice: { spread: "two_choice", cat: "general", q: "두 가지 선택지 중 어느 쪽이 나에게 더 유리할까?" },
  master: { spread: "horseshoe", cat: "general", q: "지금 내 인생의 전환점에서 가장 중요한 흐름과 최종 결말은?" },
};

function renderSpreadOptions() {
  const sel = $("#tarotSpread");
  sel.innerHTML = STATE.spreads.map((s) => `<option value="${s.id}">[${s.badge}] ${s.name}</option>`).join("");
  sel.value = "one_card";
  updateSpreadUI();
}

function updateSpreadUI() {
  const sid = $("#tarotSpread").value;
  const sp = STATE.spreads.find((s) => s.id === sid);
  if (!sp) return;
  $("#spreadDescBox").innerHTML = `<strong>${sp.name}</strong> (${sp.count}장) — ${sp.desc}`;
  $("#twoChoiceInputs").classList.toggle("hidden", sid !== "two_choice");
  $("#pickBoardWrap").classList.add("hidden");
}
$("#tarotSpread").addEventListener("change", updateSpreadUI);

$$("#tarotPresetChips .cat-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$("#tarotPresetChips .cat-chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const p = TAROT_PRESETS[btn.dataset.preset];
    if (!p) return;
    $("#tarotSpread").value = p.spread;
    $("#tarotCategory").value = p.cat;
    $("#tarotQuestion").value = p.q;
    updateSpreadUI();
  });
});

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function setupInteractivePickBoard() {
  const sid = $("#tarotSpread").value;
  const sp = STATE.spreads.find((s) => s.id === sid);
  STATE.pickTargetCount = sp ? sp.count : 3;
  STATE.pickedCards = [];

  const shuffled = shuffleArray(STATE.deck).slice(0, 24);
  const allowRev = $("#tarotAllowRev").checked;
  STATE.pickPool = shuffled.map((c) => ({ id: c.id, reversed: allowRev ? Math.random() < 0.28 : false }));

  $("#pickBoardWrap").classList.remove("hidden");
  updatePickStatus();

  $("#cardFanGrid").innerHTML = STATE.pickPool.map((_, idx) => `<div class="tarot-back-card" data-idx="${idx}">✦</div>`).join("");
  $$("#cardFanGrid .tarot-back-card").forEach((el) => {
    el.addEventListener("click", async () => {
      if (el.classList.contains("picked") || STATE.pickedCards.length >= STATE.pickTargetCount) return;
      el.classList.add("picked");
      STATE.pickedCards.push(STATE.pickPool[Number(el.dataset.idx)]);
      updatePickStatus();
      if (STATE.pickedCards.length === STATE.pickTargetCount) {
        await executeTarotReading(STATE.pickedCards);
      }
    });
  });
}

function updatePickStatus() {
  const rem = STATE.pickTargetCount - STATE.pickedCards.length;
  $("#pickStatusText").textContent =
    rem > 0 ? `질문을 떠올리며 직관으로 ${rem}장을 더 선택하세요 (${STATE.pickedCards.length}/${STATE.pickTargetCount})` : "선택 완료! 해석을 불러옵니다...";
}

$("#startPickBtn").addEventListener("click", setupInteractivePickBoard);
$("#reshuffleBtn").addEventListener("click", setupInteractivePickBoard);
$("#quickDrawBtn").addEventListener("click", () => {
  $("#pickBoardWrap").classList.add("hidden");
  executeTarotReading(null);
});

async function executeTarotReading(pickedCards) {
  const payload = {
    spread_id: $("#tarotSpread").value,
    question: $("#tarotQuestion").value.trim(),
    category: $("#tarotCategory").value,
    allow_reversed: $("#tarotAllowRev").checked,
    picked_cards: pickedCards,
    choice_a: $("#choiceAInput").value.trim() || "선택 A",
    choice_b: $("#choiceBInput").value.trim() || "선택 B",
    auto_save: $("#tarotAutoSave").checked,
    saju: STATE.lastSaju,
  };
  showLoading("🃏 78장 타로 카드의 인과 스토리를 엮는 중...");
  try {
    const data = await apiFetch("/api/tarot/reading", { method: "POST", body: JSON.stringify(payload) });
    STATE.lastTarot = data.result;
    renderTarotResult(data.result);
    showToast("타로 리딩 완료!");
  } catch (err) {
    showToast("오류: " + err.message);
  } finally {
    hideLoading();
  }
}

function renderTarotResult(res) {
  $("#tarotResultArea").classList.remove("hidden");
  const pos = res.positivity_score;
  const sig = pos >= 72 ? "GO" : pos >= 52 ? "WAIT" : "STOP";
  const sigText =
    sig === "GO"
      ? "🟢 청신호 (GO) — 에너지가 활짝 열렸습니다. 자신 있게 추진하세요!"
      : sig === "WAIT"
      ? "🟡 황신호 (WAIT) — 가능성은 있으나 조건과 타이밍을 한 번 더 점검하세요."
      : "🔴 적신호 (STOP) — 지금은 무리한 돌파보다 수비와 우회 전략이 안전합니다.";
  const tBanner = $("#tarotSignalBanner");
  tBanner.className = `signal-banner sig-${sig}`;
  tBanner.innerHTML = `
    <div>
      <span class="pill gold-pill">🎯 타로 1초 직관 결론</span>
      <div class="signal-verdict-text">${sigText}</div>
    </div>
    <div class="signal-conf"><div class="small muted">긍정 지수</div>${pos}점</div>
  `;

  $("#tarotSpreadBadge").textContent = `${res.spread.name} · 메이저 ${res.major_count}장 (${res.major_ratio}%)`;
  $("#tarotResQuestion").textContent = `Q. ${res.question}`;
  $("#tarotPosScore").textContent = pos;

  const svEl = $("#tarotSpecialVerdict");
  if (res.special_verdict && res.special_verdict.type === "yes_no") {
    svEl.classList.remove("hidden");
    svEl.innerHTML = `<div class="verdict-banner"><strong>🎯 원카드 판정:</strong> <span class="gold" style="font-size:1.15rem;">${res.special_verdict.verdict}</span></div>`;
  } else if (res.special_verdict && res.special_verdict.type === "two_choice") {
    const v = res.special_verdict;
    svEl.classList.remove("hidden");
    svEl.innerHTML = `<div class="verdict-banner">
      <strong>⚖️ 양자택일 A vs B 승률 비교</strong>
      <p style="margin:6px 0 10px;">${mdBold(v.summary)}</p>
      <div class="element-bars">
        <div class="el-bar-row"><span class="el-bar-label">${v.choice_a}</span><div class="el-bar-track"><div class="el-bar-fill" style="width:${v.score_a}%;background:#e5c158;"></div></div><span class="el-bar-val">${v.score_a}점</span></div>
        <div class="el-bar-row"><span class="el-bar-label">${v.choice_b}</span><div class="el-bar-track"><div class="el-bar-fill" style="width:${v.score_b}%;background:#c084fc;"></div></div><span class="el-bar-val">${v.score_b}점</span></div>
      </div>
    </div>`;
  } else {
    svEl.classList.add("hidden");
  }

  $("#tarotCardsGrid").innerHTML = res.cards
    .map(
      (c) => `<div class="tarot-card-result">
        <div class="shinsal-head">
          <span class="pill gold-pill">${c.position_idx}. ${c.position_name}</span>
          <span class="tarot-orient ${c.reversed ? "orient-rev" : "orient-up"}">${c.orientation_kr}</span>
        </div>
        <div class="tarot-card-visual">
          <div class="tarot-emblem ${c.reversed ? "reversed" : ""}">${c.symbol}</div>
          <div>
            <div style="font-weight:800;font-size:1.02rem;">${c.name_kr}</div>
            <div class="small muted">${c.name_en} · <span style="color:${c.element_color}">${c.element_kr}</span></div>
            <div class="small" style="color:var(--gold);margin-top:4px;">${c.keywords}</div>
          </div>
        </div>
        <p class="small">${c.meaning}</p>
        <div class="remedy-box" style="margin-top:auto;"><strong>💡 조언:</strong> ${c.advice}</div>
        <button type="button" class="btn-ghost clarifier-btn" data-card="${c.name_kr.replace(/"/g, "&quot;")}" style="margin-top:6px;width:100%;">🔍 이 카드 속뜻 +1장 더 파헤치기</button>
        <div class="clarifier-slot small hidden"></div>
      </div>`
    )
    .join("");

  // 클러리파이어 보충 카드 버튼 연결
  $$("#tarotCardsGrid .clarifier-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const slot = btn.nextElementSibling;
      btn.disabled = true;
      btn.textContent = "🔍 보충 카드 뽑는 중...";
      try {
        const drawnIds = res.cards.map((x) => x.card_id);
        const cl = await apiFetch("/api/tarot/clarifier", {
          method: "POST",
          body: JSON.stringify({
            target_card_name: btn.dataset.card,
            question: res.question,
            exclude_ids: drawnIds,
            allow_reversed: $("#tarotAllowRev").checked,
          }),
        });
        const r = cl.result;
        slot.classList.remove("hidden");
        slot.innerHTML = `<div class="remedy-box" style="border-color:var(--ghost);background:rgba(168,85,247,0.12);margin-top:6px;">
          <strong>🔍 보충: ${r.symbol} ${r.name_kr} (${r.orientation_kr})</strong><br/>
          ${mdBold(r.summary)}
        </div>`;
        btn.textContent = "✅ 보충 리딩 완료";
      } catch (err) {
        showToast("오류: " + err.message);
        btn.disabled = false;
        btn.textContent = "🔍 이 카드 속뜻 +1장 더 파헤치기";
      }
    });
  });

  // 프로 타로 3대 비기: 섀도우 카드 · 퀸테센스 · 르노먼드 시기 예측
  const triad = $("#tarotProTriad");
  if (triad && res.shadow_card && res.quintessence && res.lenormand_timing) {
    const sh = res.shadow_card;
    const qt = res.quintessence;
    const lm = res.lenormand_timing;
    triad.innerHTML = `
      <div class="sub-box" style="border-color:rgba(192,132,252,0.45);">
        <span class="pill ghost-pill">🌑 섀도우 카드 (숨은 무의식)</span>
        <div style="font-weight:800;margin:8px 0 4px;">${sh.symbol} ${sh.name_kr}</div>
        <div class="small gold">${sh.keywords}</div>
        <p class="small muted" style="margin-top:6px;">${sh.meaning}</p>
      </div>
      <div class="sub-box" style="border-color:rgba(229,193,88,0.45);">
        <span class="pill gold-pill">✨ 퀸테센스 (수비학 최종 결론)</span>
        <div style="font-weight:800;margin:8px 0 4px;">${qt.symbol} ${qt.name_kr}</div>
        <div class="small gold">${qt.keywords}</div>
        <p class="small muted" style="margin-top:6px;">${qt.meaning}</p>
      </div>
      <div class="sub-box" style="border-color:rgba(56,189,248,0.45);">
        <span class="pill" style="background:rgba(56,189,248,0.18);color:#7dd3fc;">⏱️ 르노먼드 시기 예측 (#${lm.number})</span>
        <div style="font-weight:800;margin:8px 0 4px;">${lm.symbol} ${lm.name} · <span class="gold">${lm.timeframe}</span></div>
        <p class="small muted" style="margin-top:6px;">${lm.desc}</p>
      </div>
    `;
  }

  $("#tarotMasterStory").innerHTML = res.ai_narrative
    ? `<strong>✨ AI 타로 마스터 실시간 심층 리딩</strong><div class="ai-prose" style="margin-top:8px;">${formatAiProse(res.ai_narrative)}</div>`
    : `<strong>🌌 종합 마스터 스토리</strong><br/>${mdBold(res.master_story)}`;

  $("#tarotElementBars").innerHTML = Object.values(res.elements)
    .map(
      (e) => `<div class="el-bar-row">
        <span class="el-bar-label" style="color:${e.color}">${e.kr}</span>
        <div class="el-bar-track"><div class="el-bar-fill" style="width:${e.pct}%;background:${e.color};"></div></div>
        <span class="el-bar-val">${e.count}장 (${e.pct}%)</span>
      </div>`
    )
    .join("");
  $("#tarotDestinyWeight").textContent = `운명 무게감: ${res.destiny_weight}`;
  $("#tarotSynergies").innerHTML = res.synergies.length
    ? `<ul class="bullet-list small">${res.synergies.map((s) => `<li><strong>[${s.pair_label}] ${s.title}:</strong> ${s.desc}</li>`).join("")}</ul>`
    : `<p class="small muted">단일 원소 에너지가 일관되게 흐르는 리딩입니다.</p>`;
  $("#tarotNumerology").innerHTML = res.numerology_notes.length
    ? `<div class="remedy-box"><strong>🔢 수비학 패턴:</strong><br/>${res.numerology_notes.join("<br/>")}</div>`
    : "";
}

$("#saveTarotHistoryBtn").addEventListener("click", async () => {
  if (!STATE.lastTarot) return;
  const t = STATE.lastTarot;
  const names = t.cards.map((c) => `${c.name_kr}(${c.reversed ? "역" : "정"})`).join(", ");
  await apiFetch("/api/history", {
    method: "POST",
    body: JSON.stringify({
      reading_type: "tarot",
      title: `[타로] ${t.question.slice(0, 36)}`,
      summary: `${t.spread.name} · ${t.positivity_score}점 · ${names}`,
      payload: t,
    }),
  });
  showToast("타로 리딩이 아카이브에 저장되었습니다!");
});

/* ==================== TAB 4: 궁합 ==================== */
STATE.selectedCompatRel = "love";
$$("#compatRelTypeChips .cat-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    $$("#compatRelTypeChips .cat-chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    STATE.selectedCompatRel = btn.dataset.rel;
  });
});

$("#runCompatBtn").addEventListener("click", async () => {
  const makeP = (prefix) => {
    const calVal = $(`#comp${prefix}CalType`).value;
    const tUnknown = $(`#comp${prefix}TimeUnknown`).checked;
    return {
      name: $(`#comp${prefix}Name`).value.trim() || prefix,
      gender: $(`#comp${prefix}Gender`).value,
      calendar_type: calVal.startsWith("lunar") ? "lunar" : "solar",
      is_leap_month: calVal === "lunar_leap",
      birth_year: Number($(`#comp${prefix}Year`).value),
      birth_month: Number($(`#comp${prefix}Month`).value),
      birth_day: Number($(`#comp${prefix}Day`).value),
      birth_hour: tUnknown ? null : Number($(`#comp${prefix}Hour`).value),
      birth_minute: tUnknown ? 0 : Number($(`#comp${prefix}Minute`).value),
      time_unknown: tUnknown,
      use_seoul_offset: true,
    };
  };
  showLoading("💞 두 사람의 사주와 현대 궁합을 심층 대조하는 중...");
  try {
    const data = await apiFetch("/api/saju/compatibility", {
      method: "POST",
      body: JSON.stringify({
        person_a: makeP("A"),
        person_b: makeP("B"),
        relation_type: STATE.selectedCompatRel,
      }),
    });
    const r = data.result;
    $("#compatResultArea").classList.remove("hidden");
    $("#compatRelBadge").textContent = r.relation_label;
    $("#compatArchetypeBadge").textContent = r.archetype;
    $("#compatPairLabel").textContent = `${r.person_a}  💞  ${r.person_b}`;
    $("#compatGrade").textContent = r.grade;
    $("#compatScore").textContent = r.score;

    const barColors = { comm: "#38bdf8", chem: "#f472b6", money: "#eab308", conflict: "#a855f7", longevity: "#22c55e" };
    $("#compatSubScores").innerHTML = (r.sub_scores || [])
      .map(
        (s) => `<div class="el-bar-row">
          <span class="el-bar-label" style="width:130px;">${s.label}</span>
          <div class="el-bar-track"><div class="el-bar-fill" style="width:${s.score}%;background:${barColors[s.key] || "#e5c158"};"></div></div>
          <span class="el-bar-val">${s.score}점</span>
        </div>`
      )
      .join("");

    const hasAi = !!r.ai_narrative;
    const cAiBox = $("#compatAiNarrativeBox");
    if (hasAi && cAiBox) {
      cAiBox.classList.remove("hidden");
      $("#compatAiNarrativeBody").innerHTML = formatAiProse(r.ai_narrative);
    } else if (cAiBox) {
      cAiBox.classList.add("hidden");
    }

    $("#compatDeepGrid").classList.toggle("hidden", hasAi);
    $("#compatDeepGrid").innerHTML = hasAi
      ? ""
      : (r.deep_sections || [])
          .map(
            (sec) => `<div class="tosok-chapter">
              <h4 style="color:var(--gold);margin-bottom:8px;">${sec.icon} ${sec.title}</h4>
              <p class="tosok-line" style="font-size:0.95rem;">${sec.body}</p>
            </div>`
          )
          .join("");

    $("#compatHighlights").innerHTML = r.highlights.map((h) => `<li>${h}</li>`).join("");
    $("#compatCautions").innerHTML = r.cautions.map((c) => `<li>${c}</li>`).join("");
    $("#compatModernRules").innerHTML = (r.modern_rules || []).map((m) => `<li>${m}</li>`).join("");
    showToast("현대식 심층 사주 궁합 분석 완료!");
  } catch (err) {
    showToast("오류: " + err.message);
  } finally {
    hideLoading();
  }
});

/* ==================== TAB 5: 아카이브 ==================== */
async function loadArchive() {
  try {
    const [pf, hist] = await Promise.all([apiFetch("/api/profiles"), apiFetch("/api/history")]);
    const merged = mergeProfiles(pf.profiles || [], getLocalProfiles());
    setLocalProfiles(merged);
    renderProfileDropdown(merged);
    $("#profilesList").innerHTML = merged.length
      ? merged
          .map(
            (p) => `<div class="archive-item">
            <div><strong>${p.name}</strong> <span class="small muted">(${p.gender === "M" ? "남" : "여"})</span>
            <div class="small muted">${p.calendar_type === "lunar" ? "음력" : "양력"} ${p.birth_year}.${p.birth_month}.${p.birth_day} ${p.time_unknown ? "시간미상" : `${p.birth_hour ?? 12}시`}</div></div>
            <button class="btn-del" onclick="deleteProfileItem(${p.id})">삭제</button>
          </div>`
          )
          .join("")
      : `<p class="muted small">저장된 프로필이 없습니다.</p>`;

    $("#historyList").innerHTML = (hist.items || []).length
      ? hist.items
          .map(
            (h) => `<div class="archive-item">
            <div><strong>${h.title}</strong><div class="small muted">${h.summary}</div><div class="small muted">${h.created_at}</div></div>
            <button class="btn-del" onclick="deleteHistoryItem(${h.id})">삭제</button>
          </div>`
          )
          .join("")
      : `<p class="muted small">저장된 기록이 없습니다.</p>`;
  } catch (e) {
    console.error(e);
  }
}

window.deleteProfileItem = async (id) => {
  const remaining = getLocalProfiles().filter((p) => Number(p.id) !== Number(id));
  setLocalProfiles(remaining);
  try { await apiFetch(`/api/profiles/${id}`, { method: "DELETE" }); } catch {}
  showToast("프로필이 삭제되었습니다.");
  loadArchive();
};

window.deleteHistoryItem = async (id) => {
  await apiFetch(`/api/history/${id}`, { method: "DELETE" });
  showToast("기록이 삭제되었습니다.");
  loadArchive();
};

initAuth();
