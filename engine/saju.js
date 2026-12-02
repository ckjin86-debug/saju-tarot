/* 신묘(神妙) 사주 엔진 — 만세력(절기) + 자평명리 + 신살/귀신사주 + 대운/세운 + 궁합 */
(function () {
  const SJ = window.SJ;
  const D = SJ.D;
  const STEMS = SJ.STEMS, BRANCHES = SJ.BRANCHES, ELEMENTS = SJ.ELEMENTS;

  /* ================= 만세력: 12절기(태양 황경) ================= */
  function datetimeToJd(dt) {
    let y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1;
    const d = dt.getUTCDate() + (dt.getUTCHours() + (dt.getUTCMinutes() + dt.getUTCSeconds() / 60) / 60) / 24;
    if (m <= 2) { y -= 1; m += 12; }
    const a = Math.floor(y / 100);
    const b = 2 - a + Math.floor(a / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5;
  }
  function solarLongitude(dt) {
    const jd = datetimeToJd(dt);
    const t = (jd - 2451545.0) / 36525.0;
    const l0 = (280.46646 + 36000.76983 * t + 0.0003032 * t * t) % 360;
    const m = (357.52911 + 35999.05029 * t - 0.0001537 * t * t) % 360;
    const mr = (m * Math.PI) / 180;
    const c =
      (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(mr) +
      (0.019993 - 0.000101 * t) * Math.sin(2 * mr) +
      0.000289 * Math.sin(3 * mr);
    const trueLong = (l0 + c) % 360;
    const omega = ((125.04 - 1934.136 * t) * Math.PI) / 180;
    return (trueLong - 0.00569 - 0.00478 * Math.sin(omega) + 360) % 360;
  }
  function angleDiff(a, target) {
    return ((a - target + 180) % 360 + 360) % 360 - 180;
  }
  function findSolarTermKST(year, month, day, targetDeg) {
    const center = Date.UTC(year, month - 1, day, 0, 0);
    let lo = center - 4 * 86400000;
    let hi = center + 4 * 86400000;
    for (let i = 0; i < 32; i++) {
      const mid = (lo + hi) / 2;
      const diff = angleDiff(solarLongitude(new Date(mid)), targetDeg);
      if (diff < 0) lo = mid; else hi = mid;
    }
    return new Date(hi + 9 * 3600000); // KST 벽시계
  }
  const JEOLGI_CACHE = {};
  SJ.getYearJeolgi = function (year) {
    if (JEOLGI_CACHE[year]) return JEOLGI_CACHE[year];
    const approx = [
      [year, 2, 4, 315, 2.0, "입춘"],
      [year, 3, 6, 345, 3, "경칩"],
      [year, 4, 5, 15, 4, "청명"],
      [year, 5, 5, 45, 5, "입하"],
      [year, 6, 6, 75, 6, "망종"],
      [year, 7, 7, 105, 7, "소서"],
      [year, 8, 7, 135, 8, "입추"],
      [year, 9, 8, 165, 9, "백로"],
      [year, 10, 8, 195, 10, "한로"],
      [year, 11, 7, 225, 11, "입동"],
      [year, 12, 7, 255, 0, "대설"],
      [year + 1, 1, 6, 285, 1, "소한"],
    ];
    const terms = approx.map(([y, m, d, deg, b, name]) => ({ dt: findSolarTermKST(y, m, d, deg), b, name }));
    JEOLGI_CACHE[year] = terms;
    return terms;
  };

  SJ.convertToSolar = function (year, month, day, calendarType, isLeap) {
    if (calendarType === "lunar") {
      const [sy, sm, sd] = SJ.lunarToSolar(year, month, day, !!isLeap);
      return [sy, sm, sd, "음력 " + year + "." + String(month).padStart(2, "0") + "." + String(day).padStart(2, "0") + (isLeap ? "(윤달)" : "")];
    }
    const [ly, lm, ld, leap] = SJ.solarToLunar(year, month, day);
    return [year, month, day, "음력 " + ly + "." + String(lm).padStart(2, "0") + "." + String(ld).padStart(2, "0") + (leap ? "(윤달)" : "")];
  };

  /* ================= 사주 원국 ================= */
  function makePillar(label, stemIdx, branchIdx, dayStemIdx) {
    if (stemIdx === null || stemIdx === undefined || branchIdx === null || branchIdx === undefined) {
      return { label, unknown: true, kr: "미상", hj: "--", stem: null, branch: null, stem_ten_god: "-", branch_ten_god: "-", twelve_stage: "-", hidden_stems: [] };
    }
    const st = STEMS[stemIdx], br = BRANCHES[branchIdx];
    const stemTg = label === "일주" ? "일간(나)" : SJ.getTenGod(dayStemIdx, stemIdx);
    const branchTg = SJ.getTenGod(dayStemIdx, SJ.BRANCH_MAIN_STEM[String(branchIdx)]);
    const hidden = D.HIDDEN_STEMS[String(branchIdx)].map(([hs, w]) => ({
      kr: STEMS[hs].kr, hj: STEMS[hs].hj, element: STEMS[hs].element,
      ten_god: SJ.getTenGod(dayStemIdx, hs), weight: Math.round(w * 100),
    }));
    return {
      label, unknown: false, stem_idx: stemIdx, branch_idx: branchIdx,
      kr: st.kr + br.kr, hj: st.hj + br.hj, stem: st, branch: br,
      stem_ten_god: stemTg, branch_ten_god: branchTg,
      twelve_stage: SJ.getTwelveStage(dayStemIdx, branchIdx), hidden_stems: hidden,
    };
  }

  SJ.computePillars = function (birthYear, birthMonth, birthDay, birthHour, birthMinute, timeUnknown, calendarType, isLeap, useSeoulOffset) {
    const [sy, sm, sd, lunarStr] = SJ.convertToSolar(birthYear, birthMonth, birthDay, calendarType, isLeap);
    const h = timeUnknown || birthHour === null || birthHour === undefined ? 12 : parseInt(birthHour);
    const mi = timeUnknown ? 0 : parseInt(birthMinute || 0);
    const dtKst = SJ.mk(sy, sm, sd, h, mi);
    const dtAdj = useSeoulOffset && !timeUnknown ? new Date(dtKst.getTime() - 30 * 60000) : dtKst;

    const termsCurr = SJ.getYearJeolgi(sy);
    let sajuYear, terms;
    if (dtKst.getTime() < termsCurr[0].dt.getTime()) {
      sajuYear = sy - 1;
      terms = SJ.getYearJeolgi(sy - 1);
    } else {
      sajuYear = sy;
      terms = termsCurr;
    }
    const yearStem = ((sajuYear - 4) % 10 + 10) % 10;
    const yearBranch = ((sajuYear - 4) % 12 + 12) % 12;

    let monthBranch = 2, currentName = "입춘";
    let prevTerm = terms[0].dt, nextTerm = terms[1].dt;
    for (let i = 0; i < terms.length; i++) {
      const t = terms[i];
      if (dtKst.getTime() >= t.dt.getTime()) {
        monthBranch = t.b; currentName = t.name; prevTerm = t.dt;
        nextTerm = i + 1 < terms.length ? terms[i + 1].dt : SJ.getYearJeolgi(sajuYear + 1)[0].dt;
      } else break;
    }
    const monthOffset = ((monthBranch - 2) % 12 + 12) % 12;
    const monthStem = (((yearStem % 5) * 2 + 2 + monthOffset) % 10 + 10) % 10;

    let calcDt = dtAdj;
    if (!timeUnknown && dtAdj.getUTCHours() >= 23) calcDt = SJ.addDays(dtAdj, 1);
    const [dayStem, dayBranch] = SJ.getDayGanji(calcDt);

    let hourStem = null, hourBranch = null;
    if (!timeUnknown) {
      hourBranch = (Math.floor((dtAdj.getUTCHours() + 1) / 2)) % 12;
      hourStem = (((dayStem % 5) * 2 + hourBranch) % 10 + 10) % 10;
    }

    const pillars = [
      makePillar("시주", hourStem, hourBranch, dayStem),
      makePillar("일주", dayStem, dayBranch, dayStem),
      makePillar("월주", monthStem, monthBranch, dayStem),
      makePillar("년주", yearStem, yearBranch, dayStem),
    ];

    return {
      solar_date: sy + "-" + String(sm).padStart(2, "0") + "-" + String(sd).padStart(2, "0"),
      lunar_date: lunarStr,
      birth_time_str: timeUnknown ? "시간 미상" : SJ.fmtTime(h, mi),
      saju_year: sajuYear, jeolgi: currentName,
      dt_kst: dtKst, prev_term_dt: prevTerm, next_term_dt: nextTerm,
      pillars, day_stem: dayStem, day_branch: dayBranch, month_branch: monthBranch,
      year_stem: yearStem, year_branch: yearBranch, hour_stem: hourStem, hour_branch: hourBranch,
    };
  };

  /* ================= 오행 분포 · 신강/신약 · 용신 ================= */
  SJ.analyzeElementsAndStrength = function (core) {
    const scores = {}, rawCounts = {};
    SJ.ELEMENT_ORDER.forEach((e) => { scores[e] = 0; rawCounts[e] = 0; });
    const weights = { 년주: [1.0, 1.2], 월주: [1.2, 2.8], 일주: [1.0, 1.6], 시주: [1.0, 1.2] };
    core.pillars.forEach((p) => {
      if (p.unknown) return;
      const [sw, bw] = weights[p.label];
      const sEl = p.stem.element, bEl = p.branch.element;
      scores[sEl] += sw; rawCounts[sEl] += 1; rawCounts[bEl] += 1;
      D.HIDDEN_STEMS[String(p.branch_idx)].forEach(([hs, hw]) => { scores[STEMS[hs].element] += bw * hw; });
    });
    let total = 0;
    SJ.ELEMENT_ORDER.forEach((e) => (total += scores[e]));
    if (!total) total = 1;
    const percentages = {};
    SJ.ELEMENT_ORDER.forEach((e) => (percentages[e] = SJ.round1((scores[e] / total) * 100)));

    const dmEl = STEMS[core.day_stem].element;
    const supportEl = SJ.ELEMENT_PRODUCED_BY[dmEl];
    const outputEl = SJ.ELEMENT_PRODUCES[dmEl];
    const wealthEl = SJ.ELEMENT_CONTROLS[dmEl];
    const powerEl = SJ.ELEMENT_CONTROLLED_BY[dmEl];
    const mySide = Math.round((percentages[dmEl] + percentages[supportEl]) * 10) / 10;

    let strengthLabel, strengthDesc, isStrong;
    if (mySide >= 62) {
      strengthLabel = "극신강(極身强)";
      strengthDesc = "자아 에너지와 추진력이 매우 강한 편입니다. 넘치는 기운을 밖으로 표출(식상)하거나 재물·조직(재관)으로 컨트롤할 때 대성합니다.";
      isStrong = true;
    } else if (mySide >= 50) {
      strengthLabel = "신강(身强)";
      strengthDesc = "자기 중심이 단단하고 주도력이 좋은 사주입니다. 적극적인 도전과 확장 전략이 잘 맞습니다.";
      isStrong = true;
    } else if (mySide >= 38) {
      strengthLabel = "중화(中和)";
      strengthDesc = "오행의 균형이 안정적으로 잡혀 있는 이상적인 흐름입니다. 상황에 맞춰 유연하게 대처하는 힘이 뛰어납니다.";
      isStrong = mySide >= 46;
    } else if (mySide >= 26) {
      strengthLabel = "신약(身弱)";
      strengthDesc = "주변 환경에 민감하고 섬세한 감각이 발달했습니다. 혼자 무리하기보다 귀인·팀워크·지식(인성)의 힘을 빌릴 때 크게 성장합니다.";
      isStrong = false;
    } else {
      strengthLabel = "극신약(極身弱)";
      strengthDesc = "외부 기운의 흐름을 타는 감각이 남다릅니다. 에너지 소모를 줄이고 나를 돕는 오행(용신)과 멘토·시스템을 적극 활용해야 합니다.";
      isStrong = false;
    }

    let yongshin, heesin, gishin;
    if (isStrong) {
      const candidates = [outputEl, wealthEl, powerEl];
      yongshin = candidates.reduce((a, b) => (scores[b] < scores[a] ? b : a));
      const produces = SJ.ELEMENT_PRODUCES[yongshin];
      heesin = candidates.indexOf(produces) >= 0 ? produces : candidates[1];
      gishin = scores[supportEl] >= scores[dmEl] ? supportEl : dmEl;
    } else {
      yongshin = scores[supportEl] <= scores[dmEl] + 1.0 ? supportEl : dmEl;
      heesin = yongshin === supportEl ? dmEl : supportEl;
      gishin = [outputEl, wealthEl, powerEl].reduce((a, b) => (scores[b] > scores[a] ? b : a));
    }

    const mb = core.month_branch;
    let johuNote;
    if ([11, 0, 1].indexOf(mb) >= 0) johuNote = "겨울철(한기)에 태어나 따뜻한 화(火) 기운이 들어올 때 운의 온도가 확 살아납니다.";
    else if ([5, 6, 7].indexOf(mb) >= 0) johuNote = "여름철(열기)에 태어나 시원한 수(水) 기운이 들어올 때 판단력이 맑아지고 재물이 모입니다.";
    else if ([2, 3, 4].indexOf(mb) >= 0) johuNote = "봄철 생동하는 기운에 태어나 적절한 빛(화)과 다듬기(금)가 더해지면 크게 성장합니다.";
    else johuNote = "가을철 결실의 기운에 태어나 부드러운 물(수)과 온기(화)가 조화를 이루면 품격이 높아집니다.";

    const missing = SJ.ELEMENT_ORDER.filter((e) => rawCounts[e] === 0).map((e) => ELEMENTS[e].name);
    const excess = SJ.ELEMENT_ORDER.filter((e) => percentages[e] >= 35).map((e) => ELEMENTS[e].name);
    const scoresOut = {};
    SJ.ELEMENT_ORDER.forEach((e) => (scoresOut[e] = Math.round(scores[e] * 100) / 100));

    return {
      scores: scoresOut, percentages, raw_counts: rawCounts, my_side_pct: mySide,
      strength_label: strengthLabel, strength_desc: strengthDesc,
      yongshin: { element: yongshin, name: ELEMENTS[yongshin].name, color: ELEMENTS[yongshin].color, advice: SJ.YONGSHIN_ADVICE[yongshin] },
      heesin: { element: heesin, name: ELEMENTS[heesin].name },
      gishin: { element: gishin, name: ELEMENTS[gishin].name },
      johu_note: johuNote, missing_elements: missing, excess_elements: excess,
    };
  };

  /* ================= 합충형파해 ================= */
  // 삼형(三刑) / 자형
  const SAMHYUNG = [
    { name: "인사신 삼형(寅巳申)", branches: [2, 5, 8], desc: "배신·사고·수술수, 크게 얻었다 크게 잃는 형" },
    { name: "축술미 삼형(丑戌未)", branches: [1, 10, 7], desc: "가족·재산·계약 분쟁, 배신과 소송수" },
    { name: "자묘 상형(子卯)", branches: [0, 3], desc: "인간관계 무례·성적 구설, 감정 소모" },
  ];
  const PAIRS_PA = { "0-9": "자유파(子酉破)", "1-4": "축진파(丑辰破)", "2-11": "인해파(寅亥破)", "3-6": "묘오파(卯午破)", "5-8": "사신파(巳申破)", "7-10": "미술파(未戌破)" };
  const PAIRS_HAE = { "0-7": "자미해(子未害)", "1-6": "축오해(丑午害)", "2-5": "인사해(寅巳害)", "3-4": "묘진해(卯辰害)", "8-11": "신해해(申亥害)", "9-10": "유술해(酉戌害)" };
  const STEM_CHUNG = { "0-6": "갑경충(甲庚沖)", "1-7": "을신충(乙辛沖)", "2-8": "병임충(丙壬沖)", "3-9": "정계충(丁癸沖)" };

  SJ.analyzeInteractions = function (core) {
    const valid = core.pillars.filter((p) => !p.unknown);
    const stems = valid.map((p) => [p.label, p.stem_idx]);
    const branches = valid.map((p) => [p.label, p.branch_idx]);
    const stemHaps = [], stemChungs = [], yukhaps = [], yukchungs = [], wonjins = [], samhaps = [], samhyungs = [], pas = [], haes = [], jahyungs = [];

    for (let i = 0; i < stems.length; i++)
      for (let j = i + 1; j < stems.length; j++) {
        const key = SJ.pk(stems[i][1], stems[j][1]);
        if (D.STEM_HAP_PAIRS[key]) stemHaps.push(stems[i][0] + "-" + stems[j][0] + ": " + D.STEM_HAP_PAIRS[key]);
        if (STEM_CHUNG[key]) stemChungs.push(stems[i][0] + "-" + stems[j][0] + ": " + STEM_CHUNG[key]);
      }
    for (let i = 0; i < branches.length; i++)
      for (let j = i + 1; j < branches.length; j++) {
        const key = SJ.pk(branches[i][1], branches[j][1]);
        const lb = branches[i][0] + "-" + branches[j][0] + ": ";
        if (D.YUKHAP_PAIRS[key]) yukhaps.push(lb + D.YUKHAP_PAIRS[key]);
        if (D.YUKCHUNG_PAIRS[key]) yukchungs.push(lb + D.YUKCHUNG_PAIRS[key]);
        if (D.WONJIN_PAIRS[key]) wonjins.push(lb + D.WONJIN_PAIRS[key]);
        if (PAIRS_PA[key]) pas.push(lb + PAIRS_PA[key]);
        if (PAIRS_HAE[key]) haes.push(lb + PAIRS_HAE[key]);
      }
    const branchSet = new Set(branches.map((b) => b[1]));
    D.SAMHAP_GROUPS.forEach((g) => {
      const grp = g[0], gname = g[1];
      const inter = grp.filter((x) => branchSet.has(x));
      if (inter.length === 3) samhaps.push("완전 삼합 성립: " + gname);
      else if (inter.length === 2) samhaps.push("반합 형성: " + gname);
    });
    SAMHYUNG.forEach((h) => {
      const inter = h.branches.filter((x) => branchSet.has(x));
      if (h.branches.length === 3 && inter.length >= 2) samhyungs.push(h.name + " — " + h.desc);
      else if (h.branches.length === 2 && inter.length === 2) samhyungs.push(h.name + " — " + h.desc);
    });
    branches.forEach(([lbl, b]) => {
      if ([4, 5, 6, 9, 10, 11].indexOf(b) >= 0 && branches.filter((x) => x[1] === b).length >= 2) {
        jahyungs.push(lbl + " 자형(自刑) — 스스로를 옥죄는 완벽주의·자책");
      }
    });
    return { stem_haps: stemHaps, stem_chungs: stemChungs, yukhaps, yukchungs, wonjins, samhaps, samhyungs, pas, haes, jahyungs: SJ.uniq(jahyungs) };
  };

  /* ================= 신살 · 귀신사주 ================= */
  SJ.analyzeGwishinAndShinsal = function (core, elInfo) {
    const valid = core.pillars.filter((p) => !p.unknown);
    const dayStem = core.day_stem, dayBranch = core.day_branch, yearBranch = core.year_branch;
    const allBranches = valid.map((p) => [p.label, p.branch_idx]);
    const shinsals = [];
    let score = 18;
    const reasons = [];

    // 1. 귀문관살
    const gwimunHits = [];
    for (let i = 0; i < allBranches.length; i++)
      for (let j = i + 1; j < allBranches.length; j++) {
        const pair = D.GWIMUN_PAIRS[SJ.pk(allBranches[i][1], allBranches[j][1])];
        if (pair) gwimunHits.push(allBranches[i][0] + "-" + allBranches[j][0] + " " + pair[0]);
      }
    if (gwimunHits.length) {
      const add = gwimunHits.length === 1 ? 30 : 40;
      score += add;
      reasons.push("귀문관살 발동 (" + gwimunHits.join(", ") + ") — 초고감도 영적 안테나 (+" + add + ")");
      shinsals.push({
        name: "귀문관살(鬼門關殺)", badge: "영감 최강", type: "ghost", positions: gwimunHits,
        modern: "남들이 못 보는 미세한 분위기·속마음·트렌드를 귀신같이 캐치하는 천재적 직관과 예술·심리 감각.",
        caution: "밤에 생각이 너무 많아지거나 타인의 감정에 쉽게 피로해질 수 있어 수면·멘탈 경계선 관리가 필수입니다.",
      });
    }
    // 2. 원진살
    const wonjinHits = [];
    for (let i = 0; i < allBranches.length; i++)
      for (let j = i + 1; j < allBranches.length; j++) {
        const nm = D.WONJIN_PAIRS[SJ.pk(allBranches[i][1], allBranches[j][1])];
        if (nm) wonjinHits.push(allBranches[i][0] + "-" + allBranches[j][0] + " " + nm);
      }
    if (wonjinHits.length) {
      score += 10;
      reasons.push("원진살 감응 (" + wonjinHits.join(", ") + ") — 미묘한 기류와 애증을 읽어내는 예민함 (+10)");
      shinsals.push({
        name: "원진살(怨嗔殺)", badge: "심리 예민", type: "ghost", positions: wonjinHits,
        modern: "인간관계의 미묘한 온도 차이를 즉각 감지하는 날카로운 심리 레이더.",
        caution: "사소한 오해가 큰 거리감으로 번지기 쉬우니 속으로 삭히기보다 명확히 소통하세요.",
      });
    }
    // 3. 도화/역마/화개
    const dohwaT = new Set(), yeokmaT = new Set(), hwagaeT = new Set();
    [yearBranch, dayBranch].forEach((base) => {
      D.SAMHAP_GROUPS.forEach((g) => {
        if (g[0].indexOf(base) >= 0) { dohwaT.add(g[2]); yeokmaT.add(g[3]); hwagaeT.add(g[4]); }
      });
    });
    const dohwaPos = allBranches.filter((x) => dohwaT.has(x[1])).map((x) => x[0]);
    const yeokmaPos = allBranches.filter((x) => yeokmaT.has(x[1])).map((x) => x[0]);
    const hwagaePos = allBranches.filter((x) => hwagaeT.has(x[1])).map((x) => x[0]);

    if (hwagaePos.length) {
      const add = Math.min(14, 7 * hwagaePos.length);
      score += add;
      reasons.push("화개살(" + hwagaePos.join(", ") + ") — 철학·영성·예술적 고독과 깊은 몰입력 (+" + add + ")");
      shinsals.push({ name: "화개살(華蓋殺)", badge: "예술·영성", type: "ghost", positions: hwagaePos, modern: "종교, 철학, 역학, 예술, 전문 연구 분야에서 독보적인 깊이를 만드는 고품격 영혼의 별.", caution: "혼자만의 동굴에 오래 머물 수 있으니 주기적으로 바깥 세계와 연결되세요." });
    }
    if (dohwaPos.length) {
      shinsals.push({ name: "도화살(桃花殺)", badge: "인기·매력", type: "charm", positions: dohwaPos, modern: "현대 사회 최고의 축복! 가만히 있어도 시선을 끄는 스타성, 인플루언서 기질, 치명적 매력.", caution: "관심이 몰리는 만큼 구설수나 복잡한 인연을 가려내는 안목이 중요합니다." });
    }
    if (yeokmaPos.length) {
      shinsals.push({ name: "역마살(驛馬殺)", badge: "이동·글로벌", type: "power", positions: yeokmaPos, modern: "한 곳에 묶여 있기보다 움직일수록 돈과 기회가 열리는 글로벌·트렌드·출장/유통의 기운.", caution: "변화가 잦아 정착감이 떨어질 수 있으니 핵심 거점 자산 하나는 단단히 두세요." });
    }
    // 4. 백호/괴강
    const baekhoPos = valid.filter((p) => D.BAEKHO_PILLARS.indexOf(p.kr) >= 0).map((p) => p.label);
    const goegangPos = valid.filter((p) => D.GOEGANG_PILLARS.indexOf(p.kr) >= 0).map((p) => p.label);
    if (baekhoPos.length) {
      score += 7;
      reasons.push("백호대살(" + baekhoPos.join(", ") + ") — 강렬한 기세와 위기 감지 본능 (+7)");
      shinsals.push({ name: "백호대살(白虎大殺)", badge: "하이퍼 파워", type: "power", positions: baekhoPos, modern: "위기 상황에서 초인적 집중력과 돌파력을 발휘하는 폭발적 추진력. 전문직·리더·금융/의료에 최강.", caution: "에너지가 과열되면 사고·건강 무리가 올 수 있어 정기 검진과 속도 조절이 좋습니다." });
    }
    if (goegangPos.length) {
      score += 8;
      reasons.push("괴강살(" + goegangPos.join(", ") + ") — 우두머리 카리스마와 비범한 기운 (+8)");
      shinsals.push({ name: "괴강살(魁罡殺)", badge: "카리스마", type: "power", positions: goegangPos, modern: "극단적 성취와 판을 뒤집는 카리스마. 한 분야의 최고 권위자나 대장부 리더로 대성하는 기운.", caution: "자존심 충돌과 극단적 결정을 경계하고 부드러운 화법을 익히면 무적이 됩니다." });
    }
    // 5. 길신/특수살
    const cheoneulPos = allBranches.filter((x) => (D.CHEONEUL_MAP[String(dayStem)] || []).indexOf(x[1]) >= 0).map((x) => x[0]);
    if (cheoneulPos.length) shinsals.push({ name: "천을귀인(天乙貴人)", badge: "최강 길신", type: "luck", positions: cheoneulPos, modern: "사주 최고의 수호천사! 결정적인 위기마다 귀인이 나타나 돕고 흉을 길로 바꾸는 대길의 별.", caution: "복을 믿고 방심하기보다 주변에 덕을 베풀수록 귀인운이 배로 커집니다." });
    const munchangPos = allBranches.filter((x) => x[1] === D.MUNCHANG_MAP[String(dayStem)]).map((x) => x[0]);
    if (munchangPos.length) shinsals.push({ name: "문창귀인(文昌貴人)", badge: "지혜·문서", type: "luck", positions: munchangPos, modern: "뛰어난 두뇌, 글쓰기·기획·시험·자격증·계약 문서운을 끌어올리는 엘리트 지성의 별.", caution: "생각만 하고 실행을 미루지 않도록 작은 결과물을 자주 발행하세요." });
    const hongyeomPos = allBranches.filter((x) => (D.HONGYEOM_MAP[String(dayStem)] || []).indexOf(x[1]) >= 0).map((x) => x[0]);
    if (hongyeomPos.length) shinsals.push({ name: "홍염살(紅艶殺)", badge: "치명적 매력", type: "charm", positions: hongyeomPos, modern: "도화보다 더 은밀하고 깊은 1:1 흡입력. 상대를 자연스럽게 무장해제시키는 감성적 매력.", caution: "감정적 몰입이 깊어질 수 있으니 건강한 관계 밸런스를 유지하세요." });
    if (D.YANGIN_MAP[String(dayStem)] !== undefined) {
      const yanginPos = allBranches.filter((x) => x[1] === D.YANGIN_MAP[String(dayStem)]).map((x) => x[0]);
      if (yanginPos.length) shinsals.push({ name: "양인살(羊刃殺)", badge: "승부사 칼날", type: "power", positions: yanginPos, modern: "불가능을 가능하게 만드는 강한 승부욕과 결단력. 경쟁 시장에서 승리를 거머쥐는 무기.", caution: "날카로운 언행이나 무리한 승부수를 다스리는 인내심이 성공의 열쇠입니다." });
    }
    const hyeonchimCnt = valid.filter((p) => D.HYEONCHIM_STEMS.indexOf(p.stem_idx) >= 0).length + allBranches.filter((x) => D.HYEONCHIM_BRANCHES.indexOf(x[1]) >= 0).length;
    if (hyeonchimCnt >= 2) {
      score += 6;
      reasons.push("현침살(" + hyeonchimCnt + "자) — 바늘처럼 예리한 관찰력과 팩트 폭격 안목 (+6)");
      shinsals.push({ name: "현침살(懸針殺)", badge: "예리한 통찰", type: "ghost", positions: ["원국 내 " + hyeonchimCnt + "글자"], modern: "남들이 놓치는 허점과 디테일을 송곳처럼 꿰뚫어 보는 분석력. IT·의료·디자인·비평·타로에 탁월.", caution: "너무 날카로운 지적은 상대에게 상처가 될 수 있으니 부드러운 표현을 곁들이세요." });
    }
    // 6. 십신/음기 보너스
    const tenGodsAll = [];
    valid.forEach((p) => {
      if (p.stem_ten_god !== "일간(나)") tenGodsAll.push(p.stem_ten_god);
      tenGodsAll.push(p.branch_ten_god);
    });
    const cnt = (v) => tenGodsAll.filter((x) => x === v).length;
    if (cnt("편인") >= 1) { const add = Math.min(14, cnt("편인") * 7); score += add; reasons.push("편인(偏印) " + cnt("편인") + "개 — 육감·비주류 통찰·신비적 감각 발달 (+" + add + ")"); }
    if (cnt("편관") >= 1) { const add = Math.min(8, cnt("편관") * 4); score += add; reasons.push("편관(칠살) " + cnt("편관") + "개 — 예민한 신경계와 긴장 감응력 (+" + add + ")"); }
    if (cnt("상관") >= 1) { score += 4; reasons.push("상관(傷官) " + cnt("상관") + "개 — 날카로운 직관과 번뜩이는 영감 (+4)"); }
    const wm = elInfo.percentages.water + elInfo.percentages.metal;
    if (wm >= 45) { score += 8; reasons.push("수·금(음기) 비중 " + wm.toFixed(1) + "% — 밤과 고요 속에서 살아나는 깊은 영적 수신력 (+8)"); }

    const gm = SJ.getGongmang(dayStem, dayBranch);
    const gmNames = gm.map((b) => BRANCHES[b].kr + "(" + BRANCHES[b].hj + ")");
    const gmInChart = allBranches.filter((x) => gm.indexOf(x[1]) >= 0 && x[0] !== "일주").map((x) => x[0]);
    score = Math.max(12, Math.min(99, score));

    let grade, archetype, summary, signals, remedy;
    if (score >= 80) {
      grade = "S급 · 영안 개방형 (초고감도 신기 안테나)";
      archetype = "신비로운 영매형 직관가";
      summary = "사주에 귀신사주 기운이 매우 진하게 흐릅니다. 실제로 귀신을 본다기보다 '뇌와 신경의 수신 감도'가 일반인의 5배 이상 열려 있어, 사람의 속마음·공간의 기운·다가올 변수를 소름 돋게 먼저 감지합니다.";
      signals = ["처음 본 사람이나 장소에서 이유 없이 '쎄한 느낌'이 들면 90% 이상 적중한다.", "꿈이 유독 생생하거나 예지몽·데자뷔를 자주 경험한다.", "낮보다 새벽·밤 시간에 집중력과 아이디어가 폭발적으로 살아난다.", "타로·사주·심리·투자 차트처럼 숨은 패턴을 읽는 분야에 천재적 촉이 발동한다."];
      remedy = "강한 영적 안테나를 걱정으로 태우지 말고 '콘텐츠·투자 통찰·상담·기획·예술' 같은 창조적 도구로 쓰세요. 잠들기 전 스마트폰을 멀리하고 따뜻한 물/조명으로 신경을 이완하면 최강의 무기가 됩니다.";
    } else if (score >= 60) {
      grade = "A급 · 족집게 직관형 (예리한 촉의 소유자)";
      archetype = "심리 투시형 전략가";
      summary = "귀신같은 촉과 현실 감각이 절묘하게 공존하는 황금 밸런스입니다. 남들이 눈치채지 못하는 미세한 거짓말이나 기회의 냄새를 한 박자 먼저 맡아내는 능력이 탁월합니다.";
      signals = ["상대방이 말하지 않아도 표정·말투만으로 속마음을 거의 다 읽어낸다.", "중요한 선택 앞에서 머리로 계산한 것보다 '첫 느낌'이 맞았던 적이 많다.", "혼자만의 조용한 충전 시간이 없으면 금방 기가 빨리는 느낌이 든다.", "복잡한 문제의 핵심을 단번에 짚어내 주변에서 '소름 돋는다'는 말을 듣는다."];
      remedy = "직관이 떠오를 때 바로 메모하는 습관을 들이세요. 예민함이 스트레스로 쌓이지 않도록 주기적인 산책과 명확한 인간관계 거리두기가 개운 포인트입니다.";
    } else if (score >= 40) {
      grade = "B급 · 반전 촉 발동형 (평소엔 현실파, 위기엔 초직관)";
      archetype = "균형 잡힌 현실 직관가";
      summary = "평소에는 합리적이고 현실적으로 판단하지만, 인생의 중요한 갈림길이나 위기 순간에 뜻밖의 강한 직관과 귀인의 기운이 발동하는 타입입니다.";
      signals = ["평소엔 미신이나 감을 잘 안 믿다가도 결정적 순간엔 묘하게 촉이 선다.", "사람을 보는 눈이 경험이 쌓일수록 매우 정확해진다.", "신비한 이야기나 사주·타로에서 은근히 자기 삶과 겹치는 포인트를 잘 찾는다.", "스트레스를 받아도 비교적 빠르게 현실 감각으로 회복하는 복원력이 좋다."];
      remedy = "데이터·논리에 가끔씩 찾아오는 직관의 힌트를 20%만 섞어 의사결정하면 실패 확률이 확 줄어듭니다.";
    } else {
      grade = "C급 · 강철 멘탈 현실파 (귀신도 피해가는 양기)";
      archetype = "단단한 대지형 개척자";
      summary = "잡귀나 음기가 감히 접근하기 어려운 단단하고 밝은 현실 에너지의 소유자입니다! 감정에 휘둘리지 않고 뚝심 있게 원하는 결과를 만들어내는 강한 멘탈이 최대 무기입니다.";
      signals = ["남들이 무서워하거나 예민해하는 상황에서도 대범하게 중심을 잡는다.", "꿈이나 잔걱정에 시달리기보다 현실적인 해결책을 빠르게 찾는다.", "주변의 예민한 사람들이 당신 옆에 있으면 묘하게 안정감을 느낀다.", "꾸준한 실행력과 뚝심으로 시간이 지날수록 판을 자기 것으로 만든다."];
      remedy = "강한 현실 감각이 최고의 장점입니다. 가끔 타로나 명상을 통해 내면의 부드러운 감수성을 열어주면 인간관계와 창의력이 한층 풍요로워집니다.";
    }
    const samjae = [8, 0, 4].indexOf(yearBranch) >= 0
      ? "2026 병오년 눌삼재 구간 (신·자·진 띠) — 무리한 확장보다 내실·건강·계약서 꼼꼼 점검 추천"
      : "2026 병오년 삼재 해당 없음 (안정 구간)";

    return {
      gwishin_score: score, grade, archetype, summary,
      reasons: reasons.length ? reasons : ["원국 내 과도한 흉살 없이 안정적이고 균형 잡힌 기운입니다."],
      signals, remedy, shinsals,
      gongmang: { branches: gmNames, in_chart: gmInChart },
      samjae_2026: samjae,
    };
  };

  /* ================= 대운 ================= */
  SJ.computeDaeun = function (core, gender) {
    const yearYy = STEMS[core.year_stem].yinyang;
    const isForward = (gender === "M" && yearYy === "yang") || (gender === "F" && yearYy === "yin");
    const dir = isForward ? 1 : -1;
    const dt = core.dt_kst;
    const diffDays = isForward
      ? Math.abs(core.next_term_dt.getTime() - dt.getTime()) / 86400000
      : Math.abs(dt.getTime() - core.prev_term_dt.getTime()) / 86400000;
    const daeunNum = Math.max(1, Math.min(10, SJ.pyr(diffDays / 3)));
    const mStem = core.pillars[2].stem_idx, mBranch = core.pillars[2].branch_idx;
    const dayStem = core.day_stem;
    const currentAge = SJ.todayKST().y - core.dt_kst.getUTCFullYear() + 1;
    const cycles = [];
    for (let i = 1; i < 10; i++) {
      const sIdx = ((mStem + dir * i) % 10 + 10) % 10;
      const bIdx = ((mBranch + dir * i) % 12 + 12) % 12;
      const startAge = daeunNum + (i - 1) * 10;
      const endAge = startAge + 9;
      cycles.push({
        start_age: startAge, end_age: endAge,
        kr: STEMS[sIdx].kr + BRANCHES[bIdx].kr, hj: STEMS[sIdx].hj + BRANCHES[bIdx].hj,
        stem_element: STEMS[sIdx].element, branch_element: BRANCHES[bIdx].element,
        stem_ten_god: SJ.getTenGod(dayStem, sIdx),
        branch_ten_god: SJ.getTenGod(dayStem, SJ.BRANCH_MAIN_STEM[String(bIdx)]),
        twelve_stage: SJ.getTwelveStage(dayStem, bIdx),
        is_current: startAge <= currentAge && currentAge <= endAge,
      });
    }
    return { direction: isForward ? "순행(順行)" : "역행(逆行)", daeun_number: daeunNum, current_age: currentAge, cycles };
  };

  /* ================= 세운/일진 ================= */
  SJ.analyzePeriodLuck = function (core, elInfo, targetStem, targetBranch, title) {
    const dayStem = core.day_stem, dayBranch = core.day_branch;
    const ysEl = elInfo.yongshin.element, hsEl = elInfo.heesin.element, gsEl = elInfo.gishin.element;
    const sEl = STEMS[targetStem].element, bEl = BRANCHES[targetBranch].element;
    const sTg = SJ.getTenGod(dayStem, targetStem);
    const bTg = SJ.getTenGod(dayStem, SJ.BRANCH_MAIN_STEM[String(targetBranch)]);
    let score = 68;
    const notes = [];
    if (sEl === ysEl || bEl === ysEl) { score += 18; notes.push("용신(" + ELEMENTS[ysEl].name + ") 기운이 강하게 들어와 막혔던 흐름이 시원하게 열리는 대길운입니다."); }
    else if (sEl === hsEl || bEl === hsEl) { score += 10; notes.push("희신(" + ELEMENTS[hsEl].name + ")의 도움으로 안정적인 성과와 귀인운이 따릅니다."); }
    if (sEl === gsEl && bEl === gsEl) { score -= 14; notes.push("기신(" + ELEMENTS[gsEl].name + ")이 겹쳐 무리한 확장보다 리스크 관리와 수비 전략이 유리합니다."); }
    const key = SJ.pk(dayBranch, targetBranch);
    if (D.YUKHAP_PAIRS[key]) { score += 8; notes.push("일지와 " + D.YUKHAP_PAIRS[key] + "을 이루어 귀인·계약·인연운이 반짝입니다."); }
    if (D.YUKCHUNG_PAIRS[key]) { score -= 6; notes.push("일지와 " + D.YUKCHUNG_PAIRS[key] + "이 걸려 이사·이직·환경 변화 등 역동적인 변동수가 있습니다."); }
    if (D.GWIMUN_PAIRS[key]) notes.push("운에서 " + D.GWIMUN_PAIRS[key][0] + "이 열려 촉과 영감이 평소보다 훨씬 예민해지는 시기입니다.");
    score = Math.max(35, Math.min(98, score));
    return {
      title, kr: STEMS[targetStem].kr + BRANCHES[targetBranch].kr,
      hj: STEMS[targetStem].hj + BRANCHES[targetBranch].hj,
      stem_ten_god: sTg, branch_ten_god: bTg, score,
      notes: notes.length ? notes : [sTg + "·" + bTg + "의 흐름이 중심이 되어 꾸준한 노력만큼 정직한 결실을 거두는 시기입니다."],
    };
  };

  /* ================= 종합 ================= */
  SJ.analyzeFullSaju = function (opts) {
    const { name, birthYear, birthMonth, birthDay, birthHour, birthMinute, timeUnknown, gender, calendarType, isLeap, useSeoulOffset } = opts;
    const core = SJ.computePillars(birthYear, birthMonth, birthDay, birthHour, birthMinute, timeUnknown, calendarType, isLeap, useSeoulOffset);
    const elInfo = SJ.analyzeElementsAndStrength(core);
    const inter = SJ.analyzeInteractions(core);
    const gwishin = SJ.analyzeGwishinAndShinsal(core, elInfo);
    const daeun = SJ.computeDaeun(core, gender);

    const dayKr = core.pillars[1].kr;
    const iljuTuple = D.ILJU_DATA[dayKr] || ["독자적인 빛의 일주", "고유한 개성과 잠재력을 지닌 사주입니다.", "진정성 있는 인연을 추구합니다.", "꾸준한 전문성으로 재물을 쌓습니다."];
    const monthTg = core.pillars[2].branch_ten_god;
    const gyeokguk = { name: monthTg + "격", info: SJ.TEN_GOD_INFO[monthTg] || SJ.TEN_GOD_INFO["비견"] };

    const tgCounts = {};
    core.pillars.forEach((p) => {
      if (p.unknown) return;
      if (p.stem_ten_god !== "일간(나)") tgCounts[p.stem_ten_god] = (tgCounts[p.stem_ten_god] || 0) + 1;
      tgCounts[p.branch_ten_god] = (tgCounts[p.branch_ten_god] || 0) + 1;
    });
    let dominant = "비견", best = -1;
    Object.keys(tgCounts).forEach((k) => { if (tgCounts[k] > best) { best = tgCounts[k]; dominant = k; } });

    const today = SJ.todayKST().dt;
    const [tStem, tBranch] = SJ.getDayGanji(today);
    const luckToday = SJ.analyzePeriodLuck(core, elInfo, tStem, tBranch, "오늘(" + SJ.fmtDate(today).replace(/-/g, ".") + ") 일진운");
    const luck2026 = SJ.analyzePeriodLuck(core, elInfo, 2, 6, "2026년 병오(丙午) 세운");
    const luck2027 = SJ.analyzePeriodLuck(core, elInfo, 3, 7, "2027년 정미(丁未) 세운");

    return {
      profile: {
        name: name || "나", gender: gender === "M" ? "남성" : "여성",
        solar_date: core.solar_date, lunar_date: core.lunar_date, birth_time: core.birth_time_str,
        jeolgi: core.jeolgi, zodiac: BRANCHES[core.year_branch].animal + "띠",
      },
      pillars: core.pillars,
      day_master: {
        kr: STEMS[core.day_stem].kr, hj: STEMS[core.day_stem].hj,
        element: STEMS[core.day_stem].element, element_name: ELEMENTS[STEMS[core.day_stem].element].name,
        symbol: STEMS[core.day_stem].symbol, ilju_kr: dayKr, ilju_hj: core.pillars[1].hj,
        ilju_title: iljuTuple[0], ilju_core: iljuTuple[1], ilju_love: iljuTuple[2], ilju_wealth: iljuTuple[3],
      },
      elements: elInfo,
      gyeokguk,
      ten_god_counts: tgCounts,
      dominant_ten_god: { name: dominant, info: SJ.TEN_GOD_INFO[dominant] || SJ.TEN_GOD_INFO["비견"] },
      interactions: inter,
      gwishin, daeun,
      period_luck: { today: luckToday, year_2026: luck2026, year_2027: luck2027 },
    };
  };

  /* ================= 궁합 ================= */
  SJ.analyzeCompatibility = function (sajuA, sajuB, relationType) {
    const pA = sajuA.pillars[1], pB = sajuB.pillars[1];
    const nameA = sajuA.profile.name, nameB = sajuB.profile.name;
    const dmA = sajuA.day_master, dmB = sajuB.day_master;
    const elA = sajuA.elements, elB = sajuB.elements;
    const el_a = pA.stem.element, el_b = pB.stem.element;
    const ys_a = elA.yongshin.element, ys_b = elB.yongshin.element;
    const strA = elA.my_side_pct, strB = elB.my_side_pct;
    const sPair = SJ.pk(pA.stem_idx, pB.stem_idx);
    const bPair = SJ.pk(pA.branch_idx, pB.branch_idx);

    let comm = 70, chem = 68, money = 68, conflict = 72, longevity = 70;
    const highlights = [], cautions = [];
    let commStory, chemStory, moneyStory, conflictManual;

    if (D.STEM_HAP_PAIRS[sPair]) {
      comm += 22; chem += 14;
      highlights.push("일간 천간합(" + D.STEM_HAP_PAIRS[sPair] + ")! 처음 대화할 때부터 '어? 이 사람이랑 코드가 미치게 잘 맞네' 싶은 자석 같은 끌림과 정신적 일체감이 강합니다.");
      commStory = nameA + "(" + dmA.kr + "·" + dmA.symbol + ")와 " + nameB + "(" + dmB.kr + "·" + dmB.symbol + ")은 천간합으로 묶인 조합입니다. 굳이 길게 설명하지 않아도 상대가 무슨 의도로 말하는지 금방 알아듣고, 함께 있을 때 텐션이 자연스럽게 올라갑니다. 다만 너무 가까워지면 기대치가 높아져 사소한 말 한마디에 서운함이 커질 수 있으니 '당연히 알겠지'보다 말로 한 번 더 확인해 주는 습관이 좋습니다.";
    } else if (SJ.ELEMENT_PRODUCES[el_a] === el_b || SJ.ELEMENT_PRODUCES[el_b] === el_a) {
      const giver = SJ.ELEMENT_PRODUCES[el_a] === el_b ? nameA : nameB;
      const receiver = giver === nameA ? nameB : nameA;
      comm += 15; longevity += 12;
      highlights.push("일간 오행 상생 구조 — " + giver + "님이 " + receiver + "님의 에너지를 자연스럽게 북돋아 주고, 대화가 건설적으로 흐르는 건강한 궁합입니다.");
      commStory = "두 사람은 서로의 생각을 키워주는 상생 대화 구조입니다. 특히 " + giver + "님이 아이디어나 정서적 지지를 건네면 " + receiver + "님이 그걸 현실로 받아 안는 호흡이 좋습니다. 현대적 관계에서는 " + giver + "님이 일방적으로 퍼주다 지치지 않도록, " + receiver + "님이 고마움과 피드백을 자주 표현해 줄수록 관계가 10배 단단해집니다.";
    } else if (el_a === el_b) {
      comm += 10; conflict -= 4;
      highlights.push("같은 오행의 일간이라 취향·유머 코드·라이프스타일이 비슷해 친구처럼 편안하고 빠른 공감대가 형성됩니다.");
      commStory = "둘 다 " + ELEMENTS[el_a].name + " 기질이라 세상을 바라보는 렌즈가 비슷합니다. 데이트 코스나 소비 기준, 일 처리 방식에서 큰 이견이 적어 초반 적응 속도가 매우 빠릅니다. 다만 둘 다 고집이 동시에 올라오면 한 발도 안 물러서려 하니, 의견이 갈릴 땐 누가 먼저 양보할지 룰을 정해 두는 게 핵심입니다.";
    } else {
      comm -= 4; chem += 8;
      cautions.push("일간 오행이 상극 구조라 서로 정반대의 매력에 강하게 끌리면서도, 의사결정 방식과 감정 표현 속도에서 온도 차가 생기기 쉽습니다.");
      commStory = nameA + "(" + ELEMENTS[el_a].name + ")와 " + nameB + "(" + ELEMENTS[el_b].name + ")은 서로 다른 세계를 가진 상극 조합입니다. 현대 사회에서는 오히려 이런 커플이나 동업자가 서로의 사각지대를 메워주며 크게 성장하는 경우가 많습니다. 핵심은 '왜 나처럼 생각 안 해?'가 아니라 '아, 저 사람은 저 방식으로 문제를 푸는구나'라고 역할을 나누는 것입니다.";
    }

    if (D.YUKHAP_PAIRS[bPair]) {
      chem += 22; longevity += 14;
      highlights.push("일지 육합(" + D.YUKHAP_PAIRS[bPair] + ")! 낮의 대화뿐 아니라 단둘이 있을 때의 스킨십·생활 리듬·정서적 안정감이 최상급인 '찐 속궁합'입니다.");
      chemStory = "일지가 육합으로 맞물려 있어 함께 같은 공간에 있기만 해도 마음이 풀리고 에너지가 충전됩니다. 생활 패턴이나 잠자리·휴식 취향까지 자연스럽게 맞춰지는 편이라, 오래 만날수록 '역시 이 사람만한 사람이 없다'는 확신이 강해집니다.";
    } else if (D.YUKCHUNG_PAIRS[bPair]) {
      chem += 6; conflict -= 18;
      cautions.push("일지 육충(" + D.YUKCHUNG_PAIRS[bPair] + ") — 첫눈에 스파크가 강하게 튀지만, 생활 습관·연락 빈도·감정 해소 방식이 정반대라 싸울 때 화력이 세집니다.");
      chemStory = "일지 충은 현대적으로 보면 '강렬한 끌림 + 생활 리듬 충돌'입니다. 한쪽은 바로 풀어야 직성이 풀리는데 다른 쪽은 혼자 식힐 시간이 필요한 식이죠. 같은 공간에 24시간 붙어 있기보다 각자의 취미·혼자만의 시간(개인 공간)을 존중해 주면 충의 에너지가 싸움이 아니라 짜릿한 활력으로 바뀝니다.";
    } else if (D.GWIMUN_PAIRS[bPair]) {
      chem += 16; conflict -= 8;
      highlights.push("일지 " + D.GWIMUN_PAIRS[bPair][0] + " — 말하지 않아도 표정·카톡 톤만으로 상대 속마음을 귀신같이 읽어내는 강렬한 텔레파시·중독적 끌림!");
      cautions.push("귀문 궁합은 서로에게 너무 깊게 몰입해 작은 변화에도 예민하게 의심·서운함이 번지기 쉬우니 솔직한 팩트 체크가 필수입니다.");
      chemStory = "남들은 절대 모르는 두 사람만의 은밀한 코드와 강한 흡입력이 있습니다. 한 번 빠지면 쉽게 못 헤어나는 마성의 케미지만, 예민함이 도지면 상상의 나래를 펼쳐 혼자 상처받기 쉬우니 '혹시 내가 오해한 건가?' 하고 바로 물어보는 습관이 관계를 살립니다.";
    } else {
      chem += 8;
      chemStory = "극단적인 충돌이나 과도한 집착 없이 담백하고 편안하게 스며드는 속궁합입니다. 초반의 요란한 불꽃보다 함께 여행을 가거나 일상을 공유할수록 신뢰와 애정이 복리처럼 쌓이는 안정형 케미입니다.";
    }

    const bHelpsA = elB.percentages[ys_a] >= 22;
    const aHelpsB = elA.percentages[ys_b] >= 22;
    if (bHelpsA && aHelpsB) {
      money += 24; longevity += 16;
      highlights.push("쌍방 용신 보완! " + nameA + "님과 " + nameB + "님은 서로에게 부족한 핵심 오행(" + ELEMENTS[ys_a].name + " ↔ " + ELEMENTS[ys_b].name + ")을 채워주어, 함께할수록 돈복과 커리어가 동반 상승하는 최강 귀인 궁합입니다.");
      moneyStory = "현대 궁합에서 가장 값진 '통장 키우는 부자 파트너' 구조입니다. 각자 혼자 있을 때보다 둘이 같이 의사결정을 하거나 가계·사업을 합칠 때 한 사람의 약점(충동 소비·우유부단 등)을 다른 사람이 자연스럽게 방어해 주어 자산이 탄탄하게 불어납니다.";
    } else if (bHelpsA || aHelpsB) {
      const helper = bHelpsA ? nameB : nameA;
      const helped = bHelpsA ? nameA : nameB;
      const helpedYs = bHelpsA ? ELEMENTS[ys_a].name : ELEMENTS[ys_b].name;
      money += 15; longevity += 8;
      highlights.push("편측 귀인 보완 — " + helper + "님이 " + helped + "님의 핵심 용신(" + helpedYs + ")을 채워주어, " + helped + "님이 이 사람을 만난 뒤 일과 재물이 풀리기 시작합니다.");
      moneyStory = "현실적인 운의 흐름에서 " + helper + "님이 " + helped + "님에게 든든한 방패이자 행운 부스터 역할을 합니다. 돈 관리나 큰 계약(부동산·투자·가계부)에서는 " + helper + "님의 감각을 적극 반영하고, " + helped + "님이 그 공을 충분히 인정해 줄 때 재물운이 오래 유지됩니다.";
    } else {
      money += 4;
      moneyStory = "두 사람의 용신(" + ELEMENTS[ys_a].name + ", " + ELEMENTS[ys_b].name + ")이 각자 다른 방향을 보고 있어, 재정이나 투자 스타일을 하나로 억지로 통일하기보다 '공동 생활비/공통 예산'과 '각자 자율 자금'을 명확히 분리해서 운영하는 현대식 관리가 훨씬 평화롭고 수익률도 좋습니다.";
    }

    if (strA >= 50 && strB >= 50) {
      conflict -= 10;
      cautions.push("두 사람 모두 신강(자아 에너지 강함)이라 의견이 부딪히면 자존심 대결로 번지기 쉽습니다. 영역 분담이 필수입니다.");
      conflictManual = "둘 다 자기 주관이 뚜렷한 '리더 × 리더' 조합입니다. 싸울 때 절대 하면 안 되는 말은 상대의 능력을 무시하거나 '네가 뭘 알아' 식으로 깎아내리는 것입니다. 대신 '이 파트는 네가 결정하고, 저 파트는 내가 맡을게'처럼 영역을 나누고, 감정이 올라오면 딱 30분만 냉각 시간을 가진 뒤 팩트로 대화하면 10분 만에 깔끔하게 풀립니다.";
    } else if (strA < 45 && strB < 45) {
      conflict += 6;
      conflictManual = "둘 다 배려심이 깊고 상처를 잘 받는 섬세한 조합입니다. 크게 소리 지르며 싸우진 않지만, 서운한 걸 속으로 꾹꾹 참다가 어느 날 한꺼번에 식어버리는 '잠수/회피 패턴'을 조심해야 합니다. 화해의 치트키는 거창한 논리가 아니라 '그때 내가 좀 서운했어, 안아줘' 같은 솔직하고 따뜻한 감정 표현 한마디입니다.";
    } else {
      conflict += 12;
      const leader = strA >= strB ? nameA : nameB;
      const supporter = leader === nameA ? nameB : nameA;
      conflictManual = leader + "님이 추진력과 결정을 이끌고, " + supporter + "님이 디테일과 감정을 조율하는 이상적인 '추진형 × 조율형' 밸런스입니다. 갈등이 생겼을 때 " + leader + "님은 목소리를 낮추고 결론을 강요하지 않는 것, " + supporter + "님은 빙빙 돌리지 말고 원하는 바를 1줄로 명확히 말해주는 것이 최고의 화해 공식입니다.";
    }

    let relLabel, modernRules;
    if (relationType === "business") {
      relLabel = "사업 · 동업 · 프로젝트 파트너";
      modernRules = [
        "지분·수익 배분·역할 경계(R&R)는 친할수록 처음에 문서로 명확히 못 박아 두세요.",
        "의사결정이 엇갈릴 때는 감이 아니라 데이터와 소규모 테스트 결과로 최종 판단하는 룰을 세우세요.",
        "두 사람의 공통 개운 오행(" + ELEMENTS[ys_a].name + "·" + ELEMENTS[ys_b].name + ")을 브랜드 컬러나 핵심 비즈니스 모델에 녹이면 시너지가 커집니다.",
      ];
    } else if (relationType === "marriage") {
      relLabel = "부부 · 결혼 · 장기 동반자";
      modernRules = [
        "가사·육아·재무 관리 중 각자 스트레스 덜 받는 영역을 명확히 분담하고 서로의 방식에 잔소리를 줄이세요.",
        "한 달에 최소 1번은 집·일 얘기를 빼고 두 사람만의 데이트와 통장·목표 점검 루틴을 따로 가지세요.",
        "갈등이 생겼을 때 양가/과거 얘기를 끌어오지 말고 '오늘 이 사건 하나'만 정리하고 끝내는 원칙이 백년해로의 비결입니다.",
      ];
    } else {
      relLabel = "연인 · 썸 · 애정 궁합";
      modernRules = [
        "연락 빈도와 혼자만의 시간 기준을 초반에 솔직히 맞춰두면 쓸데없는 오해의 80%가 사라집니다.",
        "서운할 때 테스트하거나 침묵으로 벌주지 말고 '이렇게 해주면 내가 더 고마울 것 같아'로 바로 요청하세요.",
        "서로의 일과 성장을 응원해 주는 '성장형 연애' 모드로 갈수록 인연이 결혼·귀인 단계까지 깊어집니다.",
      ];
    }

    comm = SJ.clamp(comm, 40, 98); chem = SJ.clamp(chem, 40, 98); money = SJ.clamp(money, 40, 98);
    conflict = SJ.clamp(conflict, 38, 98); longevity = SJ.clamp(longevity, 42, 98);
    const total = SJ.pyr(comm * 0.22 + chem * 0.22 + money * 0.22 + conflict * 0.16 + longevity * 0.18);

    let grade, archetype;
    if (total >= 86) { grade = "천생연분 · 서로의 운과 통장을 함께 키우는 S급 귀인 궁합"; archetype = "서로를 업그레이드하는 황금 시너지 콤비"; }
    else if (total >= 76) { grade = "상승 궁합 · 호흡이 찰떡이고 오래 갈수록 깊어지는 A급 인연"; archetype = "신뢰와 매력이 균형 잡힌 안정 성장형 파트너"; }
    else if (total >= 65) { grade = "불꽃 자극형 · 다름이 강렬한 매력이 되며 조율할수록 단단해지는 인연"; archetype = "서로의 사각지대를 채워주는 반전 케미 콤비"; }
    else { grade = "도전 조율형 · 끌림은 있으나 명확한 경계선과 소통 룰이 필수인 인연"; archetype = "룰만 세우면 강해지는 하이리스크·하이리턴 조합"; }

    return {
      score: total, grade, archetype, relation_label: relLabel,
      person_a: nameA + " (" + pA.kr + "일주 · " + ELEMENTS[el_a].name + " · 용신 " + ELEMENTS[ys_a].name + ")",
      person_b: nameB + " (" + pB.kr + "일주 · " + ELEMENTS[el_b].name + " · 용신 " + ELEMENTS[ys_b].name + ")",
      sub_scores: [
        { key: "comm", label: "💬 소통·가치관", score: comm },
        { key: "chem", label: "🔥 끌림·속궁합", score: chem },
        { key: "money", label: "💰 현실·재물·동업", score: money },
        { key: "conflict", label: "🛡️ 갈등 관리력", score: conflict },
        { key: "longevity", label: "⏳ 장기 지속성", score: longevity },
      ],
      deep_sections: [
        { icon: "💬", title: "1. 소통 코드 & 가치관 케미", body: commStory },
        { icon: "🔥", title: "2. 스킨십 · 생활 리듬 · 속궁합", body: chemStory },
        { icon: "💰", title: "3. 현실 생활력 · 재물 · 동업 시너지", body: moneyStory },
        { icon: "⚡", title: "4. 싸움 패턴 & 10초 화해 매뉴얼", body: conflictManual },
      ],
      modern_rules: modernRules,
      highlights: highlights.length ? highlights : ["서로 다른 오행의 조화로 새로운 자극과 균형을 주고받는 관계입니다."],
      cautions: cautions.length ? cautions : ["큰 충돌은 없지만 익숙해질수록 표현을 줄이지 않도록 의식적으로 챙기세요."],
    };
  };
})();
