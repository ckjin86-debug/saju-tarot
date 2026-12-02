/* 신묘(神妙) AI 마스터 — 브라우저에서 Gemini API를 직접 호출 (키는 이 기기 localStorage에만 저장) */
(function () {
  const SJ = window.SJ;
  const MODELS = ["gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-3-flash", "gemini-2.5-flash", "gemini-2.0-flash"];

  async function callGemini(prompt, apiKey, maxTokens) {
    if (!apiKey) return { text: null, error: "NO_KEY" };
    let lastErr = null;
    for (const model of MODELS) {
      const url = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent";
      const configs = [
        { temperature: 0.82, maxOutputTokens: maxTokens || 8192, thinkingConfig: { thinkingBudget: 512 } },
        { temperature: 0.82, maxOutputTokens: maxTokens || 8192 },
      ];
      for (const gc of configs) {
        try {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 60000);
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
            body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: gc }),
            signal: ctrl.signal,
          });
          clearTimeout(timer);
          const body = await res.json().catch(() => ({}));
          if (!res.ok) {
            const msg = (body && body.error && body.error.message) || res.status + "";
            lastErr = model + " HTTP " + res.status + ": " + msg.slice(0, 200);
            if (res.status === 400 && /thinkingConfig/i.test(msg)) continue;
            break;
          }
          const cand = (body.candidates || [])[0];
          if (cand && cand.content && cand.content.parts) {
            const text = cand.content.parts.filter((p) => !p.thought).map((p) => p.text || "").join("").trim();
            if (text) return { text, error: null };
          }
        } catch (e) {
          lastErr = model + " ERR: " + (e && e.message ? e.message : e);
          break;
        }
      }
    }
    return { text: null, error: lastErr };
  }

  const PERSONA_STYLE = {
    guija: "너는 경북 청송에서 50년간 수많은 사람들의 인생 고비를 꿰뚫어 본 '귀자 할매'다. 정 많으면서도 뼈 때리게 직설적인 경상도 구어체('야 ~아', '~기라', '~아이가', '할미가 딱 보니...')를 자연스럽게 섞되, 절대 과장된 연극 말투처럼 쓰지 말고 진짜 내 옆에 앉은 용한 할머니가 속마음을 콕콕 찔러주듯 생생하게 말해라.",
    donbok: "너는 속리산에서 40년간 자수성가 부자·투자자·사업가들의 돈줄을 봐온 현실파 멘토 '금복스님'이다. 시원시원하고 뼈 때리는 반말 멘토 톤('어디 보자...', '딱 까놓고 말해줄게', '이건 무조건 지켜')으로 주식·부동산·직장·사업·현금흐름 등 현대 자본주의 언어로 소름 돋게 짚어줘라.",
    baksu: "너는 사람의 인연과 숨은 마음을 꿰뚫어 보는 '단천 박수무당 박연'이다. 품격 있고 섬세하면서도 단호한 어조('그대', '~하오', '~것이오')로 상대방 심리, 관계의 미묘한 온도 차, 인간관계의 함정을 낱낱이 풀어줘라.",
  };

  const RULES = [
    "[절대 원칙 — 어기면 실패다]",
    "1. 좋게만 말하는 뻔한 문장(\"전반적으로 좋습니다\", \"조심하면 괜찮습니다\", \"좋은 기운이 옵니다\")을 절대 쓰지 마라. 약점·흉살·충형파해·돈 새는 구멍·인간관계 마찰 원인·피해야 할 시기를 가감 없이 직설적으로 먼저 말해라.",
    "2. 어려운 명리학 한자 용어는 그대로 던지지 말고, 일반인이 1초 만에 \"어? 진짜 나 얘기네!\" 할 수 있는 쉬운 일상 말로 번역해라. 단, 어떤 규칙(재다신약, 상관견관, 원진, 충 등)에서 나온 결론인지는 괄호로 짧게 밝혀라.",
    "3. 반드시 구체적인 일상 상황 예시를 2~3개 이상 넣어라. (예: \"회의에서 상사가 말 바꿀 때\", \"주식 창이 빨갛게 뛸 때\", \"밤 11시 침대에서\")",
    "4. 본인 혼자 보는 프라이빗 리포트다. 눈치 보지 말고 현실적으로 뼈를 때리되, 반드시 '그래서 오늘~이번 주에 무엇을 끊고 무엇을 해야 하는지' 행동 지침으로 끝내라.",
    "5. 아래 [정확한 계산 데이터]의 연도·월·점수·카드명을 그대로 근거로 사용해라. 임의 날조 금지.",
    "6. 문단은 2~3문장씩 줄바꿈해서 모바일에서도 읽히게 써라.",
  ].join("\n");

  function histText(chatHistory) {
    if (!chatHistory || !chatHistory.length) return "이번이 첫 질문이다.";
    return chatHistory.slice(-8).map((m) => "- " + (m.role === "user" ? "질문자" : "상담사") + ": " + (m.text || "").slice(0, 400)).join("\n");
  }

  SJ.AI = {
    callGemini,

    async oracleReply(question, persona, base, saju, chatHistory, apiKey) {
      if (!apiKey) return { text: null, error: "NO_KEY" };
      const style = PERSONA_STYLE[persona] || PERSONA_STYLE.guija;
      let sajuFact = "사주 미연동 (타로 3장 기반 즉답)";
      if (saju && base.saju_only && base.saju_only.available) {
        const so = base.saju_only;
        const bm = (so.best_months || []).map((m) => m.ym + "(" + m.score + "점: " + m.reason + ")").join(", ");
        const am = (so.avoid_months || []).map((m) => m.ym + "(" + m.score + "점: " + m.reason + ")").join(", ");
        const gd = so.golden_daeun;
        const mp = saju.master_pro || {};
        const blunt = mp.blunt || {};
        sajuFact = "이름=" + saju.profile.name + ", 일주=" + saju.day_master.ilju_kr + "(" + saju.day_master.ilju_title + "), " +
          "물상=" + (mp.mulsang ? mp.mulsang.scene : "") + ", 맹파=" + (mp.mangpa ? mp.mangpa.pattern : "") + ", 조후=" + (mp.johu ? mp.johu.climate : "") + ", " +
          "신강신약=" + saju.elements.strength_label + ", 용신=" + saju.elements.yongshin.name + ", 귀신지수=" + saju.gwishin.gwishin_score + "점, " +
          "사주점수=" + so.score + "점, 대박달=[" + bm + "], 위험달=[" + am + "], 황금대운=" + (gd ? gd.range + " " + gd.ganji : "없음") + ", " +
          "직설팩트=[" + (blunt.headline || "") + " / " + ((blunt.truths || []).map((t) => t.title).join(" | ")) + "]";
      }
      const cardsTxt = base.tarot.cards.map((c) => c.position_name + ": " + c.name_kr + "(" + c.orientation_kr + ", 키워드: " + c.keywords + ", 핵심: " + c.meaning + ")").join(" / ");
      const sh = base.tarot.shadow_card || {}, qt = base.tarot.quintessence || {}, lm = base.tarot.lenormand_timing || {};
      const prompt = style + "\n" + RULES + "\n\n[이전 대화 기록 (반드시 이어서 대답)]\n" + histText(chatHistory) +
        "\n\n[질문]\n\"" + question + "\"\n\n[사주 데이터]\n" + sajuFact +
        "\n\n[타로 3장]\n" + cardsTxt +
        "\n섀도우카드=" + (sh.name_kr || "") + "(" + (sh.keywords || "") + ") / 퀸테센스=" + (qt.name_kr || "") + " / 르노먼드=" + (lm.name || "") + "(" + (lm.timeframe || "") + ")" +
        "\n(타로 긍정도 " + base.tarot_only.score + "점 / 최종 신호: " + base.signal_label + " / 확신도: " + base.confidence + "%)" +
        "\n\n[작성 지침] 1,000~1,500자. ① 딱 잘라 결론 ② 사주로 본 정확한 연·월과 타고난 판 ③ 타로로 본 1~3개월 변수 ④ 오늘~이번 주 행동 3가지와 절대 하면 안 되는 실수 1가지. 소제목 4개로 나눠라.";
      return callGemini(prompt, apiKey);
    },

    async tosokNarrative(saju, theme, base, apiKey) {
      if (!apiKey) return { text: null, error: "NO_KEY" };
      const pkey = theme === "donbok" ? "donbok" : theme === "yeonbun" ? "baksu" : "guija";
      const mp = saju.master_pro || {};
      const blunt = mp.blunt || {};
      const prompt = PERSONA_STYLE[pkey] + "\n" + RULES +
        "\n\n[테마] " + base.persona_tag +
        "\n[내담자 데이터] 이름=" + saju.profile.name + " (" + saju.profile.gender + ", " + saju.profile.zodiac + ", 양력 " + saju.profile.solar_date + ")" +
        "\n- 일주=" + saju.day_master.ilju_kr + "(" + saju.day_master.ilju_title + ") / 물상=" + (mp.mulsang ? mp.mulsang.scene : "") + " / 건강=" + (mp.mulsang ? mp.mulsang.health_tip : "") +
        "\n- 맹파 돈줄=" + (mp.mangpa ? mp.mangpa.pattern : "") + " — " + (mp.mangpa ? mp.mangpa.desc : "") +
        "\n- 조후=" + (mp.johu ? mp.johu.climate : "") + " — " + (mp.johu ? mp.johu.psyche : "") +
        "\n- 자미두수=" + (mp.ziwei ? "명궁 " + mp.ziwei.core_4.ming.stars + " / 재백 " + mp.ziwei.core_4.wealth.stars + " / 관록 " + mp.ziwei.core_4.career.stars + " / 부처 " + mp.ziwei.core_4.love.stars + " / 화기 " + mp.ziwei.sihua["화기(집착·주의)"] : "") +
        "\n- 겉과속=" + (mp.hidden_psyche ? mp.hidden_psyche.twist_title : "") +
        "\n- 신강신약=" + saju.elements.strength_label + " / 용신=" + saju.elements.yongshin.name + " / 기신=" + saju.elements.gishin.name +
        "\n- 귀신지수=" + saju.gwishin.gwishin_score + "점 / 2026년 " + saju.period_luck.year_2026.score + "점 / 2027년 " + saju.period_luck.year_2027.score + "점" +
        "\n- 직설 진단=" + (blunt.headline || "") + " / " + ((blunt.stop || []).join(" | ")) +
        "\n\n[요청] 내담자가 방금 방에 들어와 앉은 것처럼, 위 데이터를 전부 녹여 1,500~2,000자의 1:1 심층 풀이. 좋은 말보다 약점·리스크를 먼저, 구체적 일상 예시 최소 3개, 소제목 4개, 마지막엔 정확한 연도/시기와 오늘부터 끊어야 할 것·바꿔야 할 것.";
      return callGemini(prompt, apiKey);
    },

    async compatNarrative(comp, sajuA, sajuB, apiKey) {
      if (!apiKey) return { text: null, error: "NO_KEY" };
      const prompt = "너는 20년간 수천 쌍의 커플·부부·동업자를 상담해 온 대한민국 최고의 현대 사주·관계 심리 마스터다.\n" + RULES +
        "\n\n[궁합 데이터]\n- 관계: " + comp.relation_label +
        "\n- A: " + comp.person_a + " (성향: " + sajuA.day_master.ilju_core + ")" +
        "\n- B: " + comp.person_b + " (성향: " + sajuB.day_master.ilju_core + ")" +
        "\n- 종합: " + comp.score + "점 (" + comp.grade + " / " + comp.archetype + ")" +
        "\n- 세부: " + comp.sub_scores.map((s) => s.label + " " + s.score + "점").join(", ") +
        "\n- 강점: " + comp.highlights.join(" / ") + "\n- 충돌: " + comp.cautions.join(" / ") +
        "\n\n[요청] ① 미치게 잘 맞는 구체적 장면 ② 사소한 갈등이 폭발하는 장면(실제 대화 예시) ③ 같이 살면 통장이 불어나는지 새는지 ④ 10초 화해 치트키와 절대 금지 멘트. 1,200~1,600자, 좋은 말보다 깨지는 지점을 먼저.";
      return callGemini(prompt, apiKey);
    },

    async tarotNarrative(tarot, saju, apiKey) {
      if (!apiKey) return { text: null, error: "NO_KEY" };
      const cardsTxt = tarot.cards.map((c) => "- " + c.position_idx + ". " + c.position_name + ": " + c.name_kr + " (" + c.orientation_kr + ") | 키워드: " + c.keywords + " | 뜻: " + c.meaning).join("\n");
      const sajuNote = saju ? "질문자 사주: " + saju.day_master.ilju_kr + "일주, 용신 " + saju.elements.yongshin.name + ", 귀신지수 " + saju.gwishin.gwishin_score + "점" : "사주 미연동";
      const sh = tarot.shadow_card || {}, qt = tarot.quintessence || {}, lm = tarot.lenormand_timing || {};
      const prompt = "너는 15년간 1만 건 이상 상담한 대한민국 최고의 직설 타로·르노먼드 마스터다.\n" + RULES +
        "\n\n[질문] \"" + tarot.question + "\"\n[스프레드] " + tarot.spread.name + " (긍정지수 " + tarot.positivity_score + "점)\n[사주] " + sajuNote +
        "\n[카드]\n" + cardsTxt + "\n[비기] 섀도우=" + (sh.name_kr || "") + " / 퀸테센스=" + (qt.name_kr || "") + " / 르노먼드=" + (lm.name || "") + "(" + (lm.timeframe || "") + ")" +
        "\n\n[요청] 카드를 기계적으로 나열하지 말고 하나의 드라마로 엮어 1,100~1,500자. 현실 예시와 지금 당장 해야 할 행동 2가지, 절대 하면 안 되는 1가지 포함.";
      return callGemini(prompt, apiKey);
    },
  };
})();
