/* 신묘(神妙) 로컬 API — 서버 없이 브라우저에서 모든 분석을 즉시 실행 */
(function () {
  const SJ = window.SJ;
  const HIST_KEY = "saju_tarot_history_v1";
  const PROF_KEY = "saju_tarot_profiles_v2";

  const readJSON = (k, dflt) => { try { return JSON.parse(localStorage.getItem(k) || JSON.stringify(dflt)); } catch (e) { return dflt; } };
  const writeJSON = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const nowStr = () => {
    const t = new Date(Date.now() + 9 * 3600000);
    return t.getUTCFullYear() + "-" + String(t.getUTCMonth() + 1).padStart(2, "0") + "-" + String(t.getUTCDate()).padStart(2, "0") + " " +
      String(t.getUTCHours()).padStart(2, "0") + ":" + String(t.getUTCMinutes()).padStart(2, "0");
  };

  function listProfiles() { return readJSON(PROF_KEY, []); }
  function saveProfile(p) {
    const list = listProfiles();
    const item = Object.assign({ id: Date.now() }, p);
    list.unshift(item);
    writeJSON(PROF_KEY, list.slice(0, 30));
    return item.id;
  }

  function listHistory() {
    return readJSON(HIST_KEY, []).map((h) => ({ id: h.id, reading_type: h.reading_type, title: h.title, summary: h.summary, created_at: h.created_at }));
  }
  function saveHistory(type, title, summary, payload) {
    const list = readJSON(HIST_KEY, []);
    const id = Date.now();
    list.unshift({ id, reading_type: type, title, summary, payload, created_at: nowStr() });
    writeJSON(HIST_KEY, list.slice(0, 60));
    return id;
  }

  const needSaju = (r) => {
    const res = SJ.analyzeFullSaju({
      name: r.name || "나", birthYear: Number(r.birth_year), birthMonth: Number(r.birth_month), birthDay: Number(r.birth_day),
      birthHour: r.birth_hour === null || r.birth_hour === undefined ? null : Number(r.birth_hour),
      birthMinute: Number(r.birth_minute || 0), timeUnknown: !!r.time_unknown,
      gender: r.gender || "M", calendarType: r.calendar_type || "solar",
      isLeap: !!r.is_leap_month, useSeoulOffset: r.use_seoul_offset !== false,
    });
    res.master_pro = SJ.buildMasterProReport(res);
    return res;
  };

  async function handle(url, options) {
    options = options || {};
    const method = (options.method || "GET").toUpperCase();
    const body = options.body ? JSON.parse(options.body) : {};
    const key = (options.headers && (options.headers["X-Gemini-Key"] || options.headers["x-gemini-key"])) || "";
    const path = url.split("?")[0];

    if (path === "/api/auth/status") return { pin_required: false, server_ai_ready: false };
    if (path === "/api/auth/verify") return { ok: true };

    if (path === "/api/tarot/meta") {
      return {
        spreads: Object.keys(SJ.SPREADS).map((k) => SJ.SPREADS[k]),
        deck_count: SJ.TAROT_DECK.length,
        deck_preview: SJ.TAROT_DECK.map((c) => ({ id: c.id, code: c.code, name_kr: c.name_kr, name_en: c.name_en, arcana: c.arcana, suit: c.suit, element: c.element, symbol: c.symbol })),
      };
    }
    if (path === "/api/oracle/prompts") return { prompts: SJ.D.POPULAR_QUESTIONS };

    if (path === "/api/profiles") {
      if (method === "POST") return { ok: true, id: saveProfile(body), profiles: listProfiles() };
      return { profiles: listProfiles() };
    }
    if (path.indexOf("/api/profiles/") === 0 && method === "DELETE") {
      const id = Number(path.split("/").pop());
      writeJSON(PROF_KEY, listProfiles().filter((p) => Number(p.id) !== id));
      return { ok: true, profiles: listProfiles() };
    }

    if (path === "/api/history") {
      if (method === "POST") return { ok: true, id: saveHistory(body.reading_type, body.title, body.summary, body.payload) };
      return { items: listHistory() };
    }
    if (path.indexOf("/api/history/") === 0 && method === "DELETE") {
      const id = Number(path.split("/").pop());
      writeJSON(HIST_KEY, readJSON(HIST_KEY, []).filter((h) => Number(h.id) !== id));
      return { ok: true };
    }

    if (path === "/api/saju/analyze") {
      const res = needSaju(body);
      let profileId = null;
      if (body.save_to_profile) profileId = saveProfile(body);
      return { ok: true, profile_id: profileId, result: res };
    }

    if (path === "/api/saju/compatibility") {
      const a = needSaju(body.person_a || {});
      const b = needSaju(body.person_b || {});
      const comp = SJ.analyzeCompatibility(a, b, body.relation_type || "love");
      if (key) {
        const r = await SJ.AI.compatNarrative(comp, a, b, key);
        if (r.text) comp.ai_narrative = r.text; else if (r.error) comp.ai_error = r.error;
      }
      return { ok: true, result: comp, saju_a: a, saju_b: b };
    }

    if (path === "/api/tarot/reading") {
      const res = SJ.interpretTarotReading({
        spreadId: body.spread_id, question: body.question, category: body.category,
        allowReversed: body.allow_reversed !== false, pickedCards: body.picked_cards,
        choiceA: body.choice_a, choiceB: body.choice_b,
      });
      if (key) {
        const r = await SJ.AI.tarotNarrative(res, body.saju, key);
        if (r.text) res.ai_narrative = r.text; else if (r.error) res.ai_error = r.error;
      }
      let historyId = null;
      if (body.auto_save) {
        const cardNames = res.cards.map((c) => c.name_kr + "(" + (c.reversed ? "역" : "정") + ")").join(", ");
        historyId = saveHistory("tarot", "[" + res.spread.name + "] " + (res.question || "").slice(0, 40), "긍정지수 " + res.positivity_score + "점 · " + cardNames, res);
      }
      return { ok: true, history_id: historyId, result: res };
    }

    if (path === "/api/tarot/clarifier") {
      return { ok: true, result: SJ.drawClarifierCard(body.target_card_name, body.question, body.exclude_ids, body.allow_reversed !== false) };
    }

    if (path === "/api/cross/synthesize") return { ok: true, result: SJ.synthesizeSajuTarot(body.saju, body.tarot) };

    if (path === "/api/tosok/reading") {
      const res = SJ.generateTosokReading(body.saju, body.theme || "guija");
      if (key) {
        const r = await SJ.AI.tosokNarrative(body.saju, body.theme || "guija", res, key);
        if (r.text) res.ai_narrative = r.text; else if (r.error) res.ai_error = r.error;
      }
      return { ok: true, result: res };
    }

    if (path === "/api/oracle/ask") {
      const res = SJ.answerOracleQuestion({ question: body.question, saju: body.saju, category: body.category, persona: body.persona, chatHistory: body.chat_history });
      if (key) {
        const r = await SJ.AI.oracleReply(body.question, body.persona || "guija", res, body.saju, body.chat_history, key);
        if (r.text) res.ai_narrative = r.text; else if (r.error) res.ai_error = r.error;
      }
      return { ok: true, result: res };
    }

    throw new Error("알 수 없는 요청: " + path);
  }

  window.SJ_LOCAL = { handle };
})();
