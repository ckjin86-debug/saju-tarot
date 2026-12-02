/* 신묘(神妙) 78장 타로 엔진 + 사주×타로 크로스 */
(function () {
  const SJ = window.SJ;
  const D = SJ.D;
  const TAROT_DECK = D.TAROT_DECK;
  const SPREADS = D.SPREADS;
  const TAROT_ELEMENTS = D.TAROT_ELEMENTS;
  const BY_ID = {};
  TAROT_DECK.forEach((c) => (BY_ID[c.id] = c));
  SJ.TAROT_DECK = TAROT_DECK;
  SJ.SPREADS = SPREADS;
  SJ.TAROT_BY_ID = BY_ID;

  const ELEMENT_SYNERGY = D.ELEMENT_SYNERGY;

  function computeQuintessence(cards) {
    let total = 0;
    cards.forEach((c) => (total += BY_ID[c.card_id].number));
    while (total > 21) total = String(total).split("").reduce((a, b) => a + Number(b), 0);
    if (total === 0) total = 21;
    const q = BY_ID[total];
    return { number: total, name_kr: q.name_kr, name_en: q.name_en, symbol: q.symbol, keywords: q.up_kw, meaning: q.up_general, advice: q.advice };
  }

  SJ.drawClarifierCard = function (targetCardName, question, excludeIds, allowReversed) {
    const ex = new Set(excludeIds || []);
    let pool = TAROT_DECK.filter((c) => !ex.has(c.id));
    if (!pool.length) pool = TAROT_DECK;
    const c = SJ.pick(pool);
    const rev = allowReversed ? Math.random() < 0.25 : false;
    return {
      target_card: targetCardName, card_id: c.id, name_kr: c.name_kr, name_en: c.name_en, symbol: c.symbol,
      reversed: rev, orientation_kr: rev ? "역방향" : "정방향",
      keywords: rev ? c.rev_kw : c.up_kw, meaning: rev ? c.rev_general : c.up_general, advice: c.advice,
      summary: "[" + targetCardName + "] 카드의 숨은 속뜻을 보충 카드 **" + c.name_kr + "(" + (rev ? "역방향" : "정방향") + ")**로 파헤쳐 보니: " + (rev ? c.rev_general : c.up_general) + " 핵심 행동: " + c.advice,
    };
  };

  function effectivePolarity(card, rev) {
    const p = Number(card.polarity);
    if (!rev) return p;
    if (p > 0) return -p * 0.55;
    if (p < 0) return -p * 0.35;
    return -0.3;
  }

  SJ.interpretTarotReading = function (opts) {
    const spreadId = opts.spreadId || "three_flow";
    const question = opts.question || "";
    const category = opts.category || "general";
    const allowReversed = opts.allowReversed !== false;
    const pickedCards = opts.pickedCards;
    const choiceA = opts.choiceA || "선택 A";
    const choiceB = opts.choiceB || "선택 B";
    const spread = SPREADS[spreadId] || SPREADS["three_flow"];
    const count = spread.count;

    const selected = [];
    if (pickedCards && pickedCards.length === count) {
      pickedCards.forEach((item) => {
        const cid = parseInt(item.id);
        const card = BY_ID[cid] || TAROT_DECK[cid % TAROT_DECK.length];
        selected.push({ card, reversed: allowReversed ? !!item.reversed : false });
      });
    } else {
      SJ.sample(TAROT_DECK, count).forEach((card) => {
        selected.push({ card, reversed: allowReversed ? Math.random() < 0.28 : false });
      });
    }

    const positionsOut = [];
    const elCounts = {}, numCounts = {};
    let majorCount = 0, reversedCount = 0, totalPol = 0;

    spread.positions.forEach((posMeta, idx) => {
      const sel = selected[idx];
      const c = sel.card, rev = sel.reversed;
      elCounts[c.element] = (elCounts[c.element] || 0) + 1;
      if (c.arcana === "major") majorCount += 1;
      else numCounts[c.number] = (numCounts[c.number] || 0) + 1;
      if (rev) reversedCount += 1;
      const pol = effectivePolarity(c, rev);
      totalPol += pol;

      let meaning;
      if (category === "love") meaning = rev ? c.rev_love : c.up_love;
      else if (category === "money") meaning = rev ? c.rev_money : c.up_money;
      else meaning = rev ? c.rev_general : c.up_general;

      let posName = posMeta.name;
      if (spreadId === "two_choice") posName = posName.replace("선택 A", choiceA || "선택 A").replace("선택 B", choiceB || "선택 B");

      positionsOut.push({
        position_idx: idx + 1, position_name: posName, position_role: posMeta.role,
        card_id: c.id, code: c.code, name_kr: c.name_kr, name_en: c.name_en,
        arcana: c.arcana, suit: c.suit, element: c.element,
        element_kr: TAROT_ELEMENTS[c.element].kr, element_color: TAROT_ELEMENTS[c.element].color,
        symbol: c.symbol, reversed: rev, orientation_kr: rev ? "역방향" : "정방향",
        keywords: rev ? c.rev_kw : c.up_kw, meaning,
        advice: rev ? c.rev_kw + " 상태다. 이 흐름을 멈추고 원래 계획을 다시 점검해라." : c.advice,
        polarity: Math.round(pol * 100) / 100,
      });
    });

    const elDist = {};
    Object.keys(TAROT_ELEMENTS).forEach((ek) => {
      const cnt = elCounts[ek] || 0;
      const meta = TAROT_ELEMENTS[ek];
      elDist[ek] = { kr: meta.kr, suit_kr: meta.suit_kr, color: meta.color, count: cnt, pct: SJ.round1((cnt / count) * 100), meaning: meta.meaning };
    });
    let dominantEl = Object.keys(TAROT_ELEMENTS)[0];
    Object.keys(TAROT_ELEMENTS).forEach((k) => { if ((elCounts[k] || 0) > (elCounts[dominantEl] || 0)) dominantEl = k; });

    const synergies = [], seen = new Set();
    for (let i = 0; i < positionsOut.length - 1; i++) {
      const e1 = positionsOut[i].element, e2 = positionsOut[i + 1].element;
      if (e1 !== e2) {
        const key = SJ.pk(0, 0) && (e1 < e2 ? e1 + "-" + e2 : e2 + "-" + e1);
        if (ELEMENT_SYNERGY[key] && !seen.has(key)) {
          seen.add(key);
          synergies.push({ pair_label: positionsOut[i].position_name + " → " + positionsOut[i + 1].position_name, title: ELEMENT_SYNERGY[key][0], desc: ELEMENT_SYNERGY[key][1] });
        }
      }
    }

    const majorRatio = SJ.round1((majorCount / count) * 100);
    const destinyWeight = majorRatio >= 60
      ? "매우 강함 (운명적 전환점) — 단순한 일상 변수가 아니라 인생의 큰 흐름이 작동하는 중요한 질문입니다."
      : majorRatio >= 30
        ? "중상 (의미 있는 변화) — 내 의지와 외부 운명의 흐름이 균형 있게 맞물려 움직입니다."
        : "현실 주도형 (마이너 중심) — 거창한 운명보다 지금 당신의 구체적 행동과 선택이 결과를 100% 바꿉니다.";

    const numerologyNotes = [];
    Object.keys(numCounts).forEach((n) => {
      if (numCounts[n] >= 2 && D.NUMEROLOGY_REPEAT[String(n)]) numerologyNotes.push(D.NUMEROLOGY_REPEAT[String(n)]);
    });

    const avgPol = totalPol / count;
    const positivity = Math.max(15, Math.min(98, SJ.pyr(58 + avgPol * 19)));

    let specialVerdict = {};
    if (spreadId === "one_card") {
      const p0 = positionsOut[0].polarity;
      let yn;
      if (p0 >= 1.5) yn = "강력한 YES ✨";
      else if (p0 >= 0.4) yn = "긍정적 YES (추진 추천)";
      else if (p0 > -0.5) yn = "보류 · 조건부 MAYBE (한 템포 점검)";
      else yn = "신중한 NO · 우회 전략 추천";
      specialVerdict = { type: "yes_no", verdict: yn };
    } else if (spreadId === "two_choice") {
      const scoreA = Math.max(20, Math.min(98, SJ.pyr(58 + (positionsOut[1].polarity * 0.4 + positionsOut[2].polarity * 0.6) * 20)));
      const scoreB = Math.max(20, Math.min(98, SJ.pyr(58 + (positionsOut[3].polarity * 0.4 + positionsOut[4].polarity * 0.6) * 20)));
      const winner = scoreA > scoreB ? choiceA : scoreB > scoreA ? choiceB : "박빙 (직관 우선)";
      specialVerdict = {
        type: "two_choice", choice_a: choiceA, score_a: scoreA, choice_b: choiceB, score_b: scoreB, winner,
        summary: "'" + choiceA + "'(" + scoreA + "점) vs '" + choiceB + "'(" + scoreB + "점) — 현재 에너지 흐름상 **" + winner + "** 쪽이 더 유리한 결실을 가리킵니다.",
      };
    }

    const first = positionsOut[0], last = positionsOut[positionsOut.length - 1];
    const domMeta = TAROT_ELEMENTS[dominantEl];
    const masterStory =
      "전체 리딩을 관통하는 핵심 원소는 **" + domMeta.kr + "(" + domMeta.meaning + ")**입니다. " +
      "출발점인 [" + first.position_name + "]의 **" + first.name_kr + "(" + first.orientation_kr + ")** 에너지가 " +
      "최종 국면인 [" + last.position_name + "]의 **" + last.name_kr + "(" + last.orientation_kr + ")** 흐름으로 수렴하고 있습니다. " + last.advice;

    const drawn = new Set(positionsOut.map((c) => c.card_id));
    let remaining = TAROT_DECK.filter((c) => !drawn.has(c.id));
    if (!remaining.length) remaining = TAROT_DECK;
    const sh = SJ.pick(remaining);
    const shadowCard = { card_id: sh.id, name_kr: sh.name_kr, name_en: sh.name_en, symbol: sh.symbol, keywords: sh.up_kw, meaning: sh.up_general, role: "덱 맨 밑바닥에 숨겨진 나의 무의식·진짜 속마음·이면의 원인" };
    const quintessence = computeQuintessence(positionsOut);
    const lm = SJ.pick(D.LENORMAND_36);
    const lenormand = { number: lm[0], name: lm[1], symbol: lm[2], timeframe: lm[3], desc: lm[4] };

    return {
      spread, question: question || "지금 나에게 가장 필요한 우주의 메시지", category,
      cards: positionsOut, elements: elDist, dominant_element: dominantEl,
      synergies, major_count: majorCount, major_ratio: majorRatio, reversed_count: reversedCount,
      destiny_weight: destinyWeight, numerology_notes: numerologyNotes, positivity_score: positivity,
      special_verdict: specialVerdict, master_story: masterStory,
      shadow_card: shadowCard, quintessence, lenormand_timing: lenormand,
    };
  };

  SJ.synthesizeSajuTarot = function (saju, tarot) {
    const ysEl = saju.elements.yongshin.element, ysName = saju.elements.yongshin.name;
    const hsEl = saju.elements.heesin.element, gsEl = saju.elements.gishin.element;
    const gwishinScore = saju.gwishin.gwishin_score;
    const todayScore = saju.period_luck.today.score;
    const tDom = tarot.dominant_element, tDomMeta = TAROT_ELEMENTS[tDom];
    const tPos = tarot.positivity_score;
    const matched = tDomMeta.saju_match || [];

    let sync = 62;
    const insights = [], dos = [], avoids = [];
    if (matched.indexOf(ysEl) >= 0) {
      sync += 22;
      insights.push("✨ 우주적 용신 공명! 내 사주의 핵심 개운 오행(" + ysName + ")과 타로의 지배 원소(" + tDomMeta.kr + ")가 정확히 일치했습니다. 지금 떠오른 직관과 기회는 '진짜 내 운'일 확률이 매우 높습니다.");
      dos.push("용신(" + ysName + ") 에너지가 타로에서도 확인되었으니 망설이지 말고 실행에 옮기세요.");
    } else if (matched.indexOf(hsEl) >= 0) {
      sync += 12;
      insights.push("🌿 희신 보조 공명: 사주의 희신(" + SJ.ELEMENTS[hsEl].name + ")과 타로 원소(" + tDomMeta.kr + ")가 부드럽게 호응하며 안정적인 성장 흐름을 만듭니다.");
      dos.push("무리한 올인보다 탄탄한 단계적 실행으로 성과를 쌓으세요.");
    } else if (matched.indexOf(gsEl) >= 0) {
      sync -= 10;
      insights.push("⚠️ 기신 경계 시그널: 타로의 " + tDomMeta.kr + " 에너지가 사주의 기신(" + SJ.ELEMENTS[gsEl].name + ")을 자극하고 있습니다. 감정적 과열이나 성급한 결정을 한 템포 늦추세요.");
      avoids.push("기신(" + SJ.ELEMENTS[gsEl].name + ")이 자극된 날이므로 즉흥 계약·충동 지출·감정적 연락은 하루 미루세요.");
    } else {
      sync += 6;
      insights.push("🔮 중립 보완 흐름: 사주의 " + ysName + " 기운에 타로의 " + tDomMeta.kr + "(" + tDomMeta.meaning + ") 시각이 더해져 시야를 넓혀주고 있습니다.");
    }

    const mystic = [2, 9, 12, 18, 17];
    const drawn = new Set(tarot.cards.map((c) => c.card_id));
    const mysticHit = mystic.some((x) => drawn.has(x));
    if (gwishinScore >= 60 && (mysticHit || tarot.major_ratio >= 40)) {
      sync += 10;
      insights.push("👻 귀신사주 × 타로 초직관 증폭! 당신의 영적 감응도(" + gwishinScore + "점)와 타로의 신비/메이저 에너지가 강하게 공명했습니다. 오늘 드는 '첫 느낌'과 꿈의 힌트를 절대 가볍게 넘기지 마세요.");
      dos.push("오늘 문득 떠오른 직관이나 아이디어는 잊기 전에 메모장에 바로 기록해 두세요.");
    } else if (gwishinScore < 45 && (tDom === "earth" || tDom === "fire")) {
      sync += 8;
      insights.push("🛡️ 현실 돌파 시너지: 단단한 현실파 사주에 타로의 " + tDomMeta.kr + " 실행 에너지가 붙어, 뚝심 있게 밀어붙이면 확실한 결과를 만듭니다.");
    }

    const combined = Math.round(todayScore * 0.45 + tPos * 0.55);
    let verdict;
    if (combined >= 78) { verdict = "🔥 골든 타임 (행동 개시 적기)"; dos.push("중요한 연락, 제안, 투자/계약 검토, 새로운 시작에 매우 유리한 날입니다."); }
    else if (combined >= 60) { verdict = "✨ 순항 모드 (안정적 추진)"; dos.push("계획한 루틴을 차분히 실행하고 주변 귀인의 조언에 귀를 기울이세요."); }
    else { verdict = "🌙 수비·재정비 모드 (속도 조절)"; avoids.push("무리한 승부수나 자존심 대결을 피하고 휴식과 정보 검증에 집중하세요."); }
    if (!avoids.length) avoids.push("지나친 완벽주의로 타이밍을 놓치거나 타인의 말에 쉽게 흔들리는 태도를 경계하세요.");
    sync = Math.max(35, Math.min(99, sync));
    const ysAdv = saju.elements.yongshin.advice;

    return {
      sync_score: sync, combined_luck_score: combined, verdict_badge: verdict,
      saju_summary: saju.profile.name + " · " + saju.day_master.ilju_kr + "일주 · 용신 " + ysName + " · 귀신지수 " + gwishinScore + "점",
      tarot_summary: tarot.spread.name + " · 지배원소 " + tDomMeta.kr + " · 긍정지수 " + tPos + "점",
      insights, do_actions: dos, avoid_actions: avoids,
      lucky_prescription: { colors: ysAdv.lucky_colors, direction: ysAdv.lucky_direction, numbers: ysAdv.lucky_numbers, ritual: ysAdv.lifestyle },
    };
  };
})();
