/* 신묘(神妙) 마스터 리포트 + 자미두수 + 직설 팩트체크 엔진 */
(function () {
  const SJ = window.SJ;
  const D = SJ.D;
  const STEMS = SJ.STEMS, BRANCHES = SJ.BRANCHES, ELEMENTS = SJ.ELEMENTS;
  const STAGE_MODERN = D.STAGE_MODERN;

  /* ================= 자미두수 ================= */
  function ziweiBranch(lunarDay, bureau) {
    const rem = lunarDay % bureau;
    if (rem === 0) {
      const q = Math.floor(lunarDay / bureau);
      return ((2 + q - 1) % 12 + 12) % 12;
    }
    const add = bureau - rem;
    const q = Math.floor((lunarDay + add) / bureau);
    if (add % 2 === 1) return ((2 + q - 1 - add) % 12 + 12) % 12;
    return ((2 + q - 1 + add) % 12 + 12) % 12;
  }

  SJ.computeZiweiChart = function (saju) {
    const [sy, sm, sd] = saju.profile.solar_date.split("-").map(Number);
    const [ly, lm, ld] = SJ.solarToLunar(sy, sm, sd);
    const yearStem = saju.pillars[3].stem_idx;
    const hourP = saju.pillars[0];
    const hourBranch = hourP.unknown ? 6 : hourP.branch_idx;

    const mingBranch = ((2 + (lm - 1) - hourBranch) % 12 + 12) % 12;
    const shenBranch = ((2 + (lm - 1) + hourBranch) % 12 + 12) % 12;
    const mingStem = (((yearStem % 5) * 2 + 2 + (((mingBranch - 2) % 12 + 12) % 12)) % 10 + 10) % 10;
    const bureau = D.NAYIN_BUREAU[mingStem + "-" + mingBranch] || 4;

    const zw = ziweiBranch(ld, bureau);
    const tf = ((4 - zw) % 12 + 12) % 12;

    const starsByBranch = {};
    for (let i = 0; i < 12; i++) starsByBranch[i] = [];
    [[0, "자미"], [-1, "천기"], [-3, "태양"], [-4, "무곡"], [-5, "천동"], [-8, "염정"]].forEach(([off, n]) => {
      starsByBranch[((zw + off) % 12 + 12) % 12].push(n);
    });
    [[0, "천부"], [1, "태음"], [2, "탐랑"], [3, "거문"], [4, "천상"], [5, "천량"], [6, "칠살"], [10, "파군"]].forEach(([off, n]) => {
      starsByBranch[((tf + off) % 12 + 12) % 12].push(n);
    });

    const sh = D.SIHUA_TABLE[String(yearStem)];
    const [lu, quan, ke, ji] = sh;
    // 녹존(祿存) · 경양(擎羊) · 타라(陀羅) — 자미두수 대표 살성
    const LUCUN = { 0: 2, 1: 3, 2: 5, 3: 6, 4: 5, 5: 6, 6: 8, 7: 9, 8: 11, 9: 0 };
    const lucunB = LUCUN[yearStem];
    const yangrenB = (lucunB + 1) % 12;
    const tuoluoB = ((lucunB - 1) % 12 + 12) % 12;
    const annualStars = {};
    for (let i = 0; i < 12; i++) annualStars[i] = [];
    annualStars[lucunB].push("녹존(祿存)");
    annualStars[yangrenB].push("경양(擎羊)");
    annualStars[tuoluoB].push("타라(陀羅)");
    const sihuaMap = {};
    sihuaMap[lu] = "화록(돈·복)"; sihuaMap[quan] = "화권(권력·주도)"; sihuaMap[ke] = "화과(명예·귀인)"; sihuaMap[ji] = "화기(집착·주의)";

    const palaces = {}, sihuaLoc = {};
    D.PALACE_NAMES.forEach((pname, i) => {
      const bIdx = ((mingBranch + i) % 12 + 12) % 12;
      const stList = starsByBranch[bIdx].slice();
      let borrowed = false;
      let eff = stList.slice();
      if (!eff.length) { eff = starsByBranch[((bIdx + 6) % 12 + 12) % 12].slice(); borrowed = true; }
      const tags = [];
      stList.forEach((s) => {
        if (sihuaMap[s]) { const tag = sihuaMap[s]; tags.push(s + " " + tag); sihuaLoc[tag] = pname.split("(")[0] + "(" + s + ")"; }
      });
      palaces[pname.split("(")[0]] = {
        palace: pname, branch: BRANCHES[bIdx].kr + "(" + BRANCHES[bIdx].hj + ")",
        stars: stList, effective_stars: eff, borrowed, is_shen: bIdx === shenBranch, sihua: tags,
        annual_stars: annualStars[bIdx] || [],
      };
    });

    function describe(pk, aspect) {
      const p = palaces[pk];
      const mainS = p.effective_stars[0] || "천부";
      const prof = D.STAR_PROFILES[mainS] || D.STAR_PROFILES["천부"];
      const starLabel = p.effective_stars.join(" · ") + (p.borrowed ? " (대궁 차용)" : "");
      const text = aspect === "self" ? prof[1] : aspect === "money" ? prof[2] : prof[3];
      return { palace: p.palace, stars: starLabel, sihua: p.sihua, keyword: prof[0], desc: text };
    }
    const core4 = {
      ming: describe("명궁", "self"), wealth: describe("재백궁", "money"),
      career: describe("관록궁", "money"), love: describe("부처궁", "love"),
    };
    const loc = (k) => sihuaLoc[k] || "보조궁 발동";
    return {
      lunar_used: "음력 " + ly + "." + String(lm).padStart(2, "0") + "." + String(ld).padStart(2, "0"),
      bureau: D.BUREAU_NAMES[String(bureau)],
      ming_branch: BRANCHES[mingBranch].kr,
      shen_branch: BRANCHES[shenBranch].kr,
      sihua: {
        "화록(돈·복)": lu + "성 (" + loc("화록(돈·복)") + ")",
        "화권(권력·주도)": quan + "성 (" + loc("화권(권력·주도)") + ")",
        "화과(명예·귀인)": ke + "성 (" + loc("화과(명예·귀인)") + ")",
        "화기(집착·주의)": ji + "성 (" + loc("화기(집착·주의)") + ")",
      },
      core_4: core4,
      palaces,
      annual_stars: {
        녹존: BRANCHES[lucunB].kr, 경양: BRANCHES[yangrenB].kr, 타라: BRANCHES[tuoluoB].kr,
        경양_궁: Object.keys(palaces).find((k) => palaces[k].annual_stars.indexOf("경양(擎羊)") >= 0) || "-",
        타라_궁: Object.keys(palaces).find((k) => palaces[k].annual_stars.indexOf("타라(陀羅)") >= 0) || "-",
        녹존_궁: Object.keys(palaces).find((k) => palaces[k].annual_stars.indexOf("녹존(祿存)") >= 0) || "-",
      },
    };
  };

  /* ================= 겉 vs 속 심리 ================= */
  function analyzeHiddenPsyche(saju) {
    const pillars = saju.pillars, dayP = pillars[1], monthP = pillars[2];
    const dayStage = dayP.twelve_stage;
    const sm = STAGE_MODERN[dayStage] || ["균형 에너지", "안정적인 에너지 흐름입니다."];
    const outerTgs = pillars.filter((p) => !p.unknown && p.stem_ten_god !== "일간(나)").map((p) => p.stem_ten_god);
    const hiddenTgs = (dayP.hidden_stems || []).map((h) => h.ten_god).concat((monthP.hidden_stems || []).map((h) => h.ten_god));
    const outerSet = new Set(outerTgs), hiddenSet = new Set(hiddenTgs);
    const has = (set, arr) => arr.some((x) => set.has(x));

    let title, desc;
    if (has(outerSet, ["정관", "정인", "식신"]) && has(hiddenSet, ["편재", "겁재", "상관", "편관"])) {
      title = "겉은 젠틀한 원칙주의자, 속은 판을 뒤집는 야망 승부사";
      desc = "남들 눈엔 예의 바르고 차분해 보이지만, 정작 지장간 속엔 큰돈(편재)이나 판을 깨는 승부욕(상관·겁재·편관)이 활활 타오르고 있습니다. 누가 나를 만만하게 보고 선을 넘으면 겉으론 웃으면서 속으로 이미 손절 각을 다 재고 있고, '언젠가 내 판을 크게 키우겠다'는 야망을 절대 숨기지 못하는 타입입니다.";
    } else if (has(outerSet, ["편재", "상관", "비견", "겁재"]) && has(hiddenSet, ["편인", "정인", "정관"])) {
      title = "밖에서는 쿨한 해결사·인싸, 문 닫으면 혼자 앓는 완벽주의자";
      desc = "사람들 앞에선 화끈하고 쿨하게 주도하지만, 지장간 속에 예민한 안테나(편인)와 책임감(정관)이 숨어 있습니다. 집에 들어오는 순간 배터리가 10%로 뚝 떨어지며 '아까 내가 그 말 괜히 했나?' 하고 새벽에 이불킥하거나 혼자 깊은 생각에 빠지는 반전 면모가 강합니다.";
    } else if (hiddenSet.has("편인") && hiddenSet.has("편재")) {
      title = "초직관 촉과 현실 돈 냄새를 동시에 맡는 이중 레이더";
      desc = "지장간 속에 신비한 직관(편인)과 현실 재물 감각(편재)이 공존합니다. 철학적·영적인 이야기에 끌리면서도 동시에 '그래서 이게 현실적으로 돈이 되나?'를 귀신같이 계산하는 희귀한 밸런스입니다.";
    } else {
      const dom = saju.dominant_ten_god.name;
      title = "겉과 속이 일치하는 직진형 · 핵심 본능 「" + dom + "」";
      desc = "겉으로 보이는 태도와 속마음의 결이 크게 다르지 않은 솔직한 구조입니다. 다만 원국 중심에 " + dom + "(" + saju.dominant_ten_god.info.title + ") 기운이 진하게 깔려 있어, 좋아하는 일엔 무섭게 몰입하지만 흥미 없는 일엔 1분도 억지로 못 버티는 극명한 온도 차가 있습니다.";
    }
    return {
      twist_title: title, twist_desc: desc, day_stage: dayStage,
      stage_title: sm[0], stage_desc: sm[1],
      hidden_summary: SJ.uniq(hiddenTgs).slice(0, 5).join(", "),
    };
  }

  /* ================= 십신 콤보 ================= */
  function analyzeTenGodCombos(saju) {
    const c = saju.ten_god_counts || {};
    const mySide = saju.elements.my_side_pct;
    const g = (k) => c[k] || 0;
    const bigeop = g("비견") + g("겁재"), siksang = g("식신") + g("상관"), jaeseong = g("편재") + g("정재");
    const gwanseong = g("편관") + g("정관"), inseong = g("편인") + g("정인");
    const out = [];
    if (siksang >= 1 && jaeseong >= 1) out.push({ name: "식상생재(食傷生財)", tag: "부자 파이프라인", fact: "아이디어·말·기획·기술(식상)이 곧바로 현금(재성)으로 꽂히는 타고난 수익 창출 구조입니다.", action: "남의 매뉴얼만 따르지 말고 내 콘텐츠·전문 스킬·자동화 수익 구조를 1개 이상 꼭 구축하세요." });
    if (g("편관") >= 1 && inseong >= 1) out.push({ name: "살인상생(殺印相生)", tag: "위기 돌파 엘리트", fact: "남들은 멘탈 터질 극한의 압박과 스트레스(편관)를 오히려 전문 자격·권위·내공(인성)으로 바꿔 먹는 강철 멘탈 구조입니다.", action: "편한 환경보다 책임이 크고 난이도 높은 핵심 포지션에 설수록 몸값이 2배씩 뜁니다." });
    if (g("상관") >= 1 && g("정관") >= 1) out.push({ name: "상관견관(傷官見官)", tag: "조직 파격·독립 본능", fact: "불합리한 규칙이나 꼰대 상사를 보면 참지 못하고 팩트로 들이받거나 스스로 판을 깨고 나오는 혁신가 기질입니다.", action: "수직적인 일반 조직에선 구설수 주의! 독립 권한이 큰 전문직·프리랜서·창업·투자 필드가 천직입니다." });
    if (bigeop >= 2 && jaeseong >= 1) out.push({ name: "군겁쟁재(群劫爭財)", tag: "재물 누수 경계", fact: "돈을 벌 줄은 아는데 들어오자마자 주변 사람·지인·충동 지출·과감한 베팅으로 훅 빠져나가기 쉬운 구조입니다.", action: "동업·금전 대여는 절대 금지! 수익이 나면 즉시 부동산·우량자산·별도 계좌로 강제 잠금 하세요." });
    if (jaeseong >= 2 && mySide < 42) out.push({ name: "재다신약(財多身弱)", tag: "기회 과다·체력 관리 필수", fact: "돈 될 아이디어와 기회는 사방에 보이는데, 내 체력과 멘탈이 다 감당 못 해 번아웃이 오기 쉬운 팔자입니다.", action: "혼자 다 하려 하지 말고 툴·AI·팀으로 위임하고, 운동으로 체력을 키우는 게 곧 10억 버는 지름길입니다." });
    if (g("편관") >= 1 && g("정관") >= 1) out.push({ name: "관살혼잡(官殺混雜)", tag: "선택지 과다·집중 필요", fact: "일·직장·연애에서 두 갈래 선택지가 자주 동시에 들어와 머리가 복잡해지고 책임감에 짓눌리기 쉽습니다.", action: "이것저것 다 잡으려다 놓치지 말고, 가장 승률 높은 메인 트랙 1개에 80% 에너지를 몰아주세요." });
    if (g("편인") >= 1 && g("식신") >= 1) out.push({ name: "도식(倒食 · 효신탈식)", tag: "완벽주의 실행 브레이크", fact: "머릿속 아이디어는 천재적인데, 막상 시작하려는 순간 '이거 안 되면 어떡하지?' 하고 스스로 판을 엎어버리는 패턴이 숨어 있습니다.", action: "생각이 3일 이상 길어지면 무조건 실패입니다. 70% 완성도에서 일단 작게 출시·실행하는 습관이 운을 바꿉니다." });
    if (jaeseong >= 1 && gwanseong >= 1) out.push({ name: "재생관(財生官) · 재관쌍미", tag: "신용·사회적 성공", fact: "현실 감각(재성)과 사회적 신용·직위(관성)가 매끄럽게 연결되어 중년 이후 사회적 기반이 매우 탄탄해지는 길격입니다.", action: "단기 꼼수보다 신용과 레퍼런스를 쌓을수록 큰돈과 귀인이 알아서 찾아옵니다." });
    if (!out.length) out.push({ name: "순수 단일 집중격", tag: "전문성 특화", fact: "복잡한 충돌 없이 한 가지 핵심 에너지가 깔끔하게 뻗어 있는 사주입니다.", action: "핵심 강점인 " + saju.dominant_ten_god.name + " 역량을 한 분야에 3년 이상 집중 투자하면 독보적 위치를 잡습니다." });
    return out.slice(0, 4);
  }

  /* ================= 재고 개고 · 대운 변곡점 ================= */
  function analyzeLifeInflections(saju) {
    const valid = saju.pillars.filter((p) => !p.unknown);
    const birthYear = Number(saju.profile.solar_date.split("-")[0]);
    const curYear = SJ.todayKST().y;
    const ysEl = saju.elements.yongshin.element;
    const gaego = [];
    const chartBranches = new Set(valid.map((p) => p.branch_idx));
    chartBranches.forEach((b) => {
      const map = D.GAEGO_MAP[String(b)];
      if (!map) return;
      const [triggerB, name, desc] = map;
      for (let yr = curYear; yr < curYear + 8; yr++) {
        if ((((yr - 4) % 12) + 12) % 12 === triggerB) {
          gaego.push({ year: yr, age: yr - birthYear + 1, title: yr + "년 (" + (yr - birthYear + 1) + "세) · " + name + " 개고(開庫) 발동!", desc });
        }
      }
    });
    const infl = [];
    saju.daeun.cycles.forEach((c) => {
      const startYr = birthYear + c.start_age - 1, endYr = birthYear + c.end_age - 1;
      if (endYr < curYear - 2) return;
      const isYs = c.stem_element === ysEl || c.branch_element === ysEl;
      infl.push({
        period: startYr + "~" + endYr + "년 (" + c.start_age + "~" + c.end_age + "세)",
        ganji: c.kr + "(" + c.hj + ") 대운", ten_god: c.stem_ten_god + "/" + c.branch_ten_god,
        mood: isYs ? "🚀 인생 급상승 황금 변곡점" : "🔄 판을 갈아엎는 환경 전환기",
        is_golden: isYs,
        note: isYs
          ? "용신(" + ELEMENTS[ysEl].name + ")이 대운에 직접 들어와 재물·지위·인생 스케일이 한 단계 점프하는 10년입니다."
          : c.stem_ten_god + "·" + c.branch_ten_god + "의 테마로 직업·거주지·인간관계의 판을 새로 재편하는 10년입니다.",
      });
    });
    return { gaego_events: gaego.slice(0, 2), inflections: infl.slice(0, 3) };
  }

  /* ================= 오늘의 브리핑 ================= */
  function analyzeDailyBriefing(saju) {
    const today = SJ.todayKST().dt;
    const [tStem, tBranch] = SJ.getDayGanji(today);
    const dayStem = saju.pillars[1].stem_idx, dayBranch = saju.pillars[1].branch_idx;
    const ysEl = saju.elements.yongshin.element, ysAdv = saju.elements.yongshin.advice;
    const base = saju.period_luck.today.score;
    const sTg = SJ.getTenGod(dayStem, tStem);
    const bTg = SJ.getTenGod(dayStem, SJ.BRANCH_MAIN_STEM[String(tBranch)]);
    const invest = SJ.clamp(base + (["편재", "정재", "식신"].indexOf(sTg) >= 0 || ["편재", "정재"].indexOf(bTg) >= 0 ? 10 : -4), 35, 98);
    const social = SJ.clamp(base + (D.YUKHAP_PAIRS[SJ.pk(dayBranch, tBranch)] ? 9 : 2), 35, 98);
    const mental = SJ.clamp(base - (D.YUKCHUNG_PAIRS[SJ.pk(dayBranch, tBranch)] ? 10 : 0), 35, 98);
    const hoursMap = {
      wood: "오전 05:30 ~ 07:30 (묘시) · 기획/아침 결단 최강",
      fire: "낮 11:30 ~ 13:30 (오시) · 미팅/제안/투자 체결 최강",
      earth: "오후 13:30 ~ 15:30 (미시) · 계약/자산 정리/협상 최강",
      metal: "오후 15:30 ~ 17:30 (신시) · 매매 결단/마감 승부 최강",
      water: "밤 21:30 ~ 23:30 (해시) · 전략 수립/직관/리서치 최강",
    };
    return {
      date_str: today.getUTCFullYear() + "년 " + String(today.getUTCMonth() + 1).padStart(2, "0") + "월 " + String(today.getUTCDate()).padStart(2, "0") + "일",
      ganji: saju.period_luck.today.kr + "(" + saju.period_luck.today.hj + ")일",
      invest_score: invest, social_score: social, mental_score: mental,
      golden_time: hoursMap[ysEl],
      lucky_coordi: ysAdv.lucky_colors[0] + " 포인트 코디 / 소품",
      dont_today: base < 68 ? "충동적인 고점 추격 매수 & 감정 섞인 장문 카톡 발송" : "완벽주의로 미루다가 좋은 타이밍(연락·제안·실행)을 내일로 넘기는 것",
    };
  }

  /* ================= 맹파 · 조후 · 물상 ================= */
  function analyzeMangpa(saju) {
    const pillars = saju.pillars;
    const host = [], guest = [];
    pillars.forEach((p, idx) => {
      if (p.unknown) return;
      const tgs = [p.branch_ten_god];
      if (p.stem_ten_god !== "일간(나)") tgs.push(p.stem_ten_god);
      (idx <= 1 ? host : guest).push.apply(idx <= 1 ? host : guest, tgs);
    });
    const wealth = ["편재", "정재"], power = ["편관", "정관"], tool = ["식신", "상관", "편인", "정인"];
    const hit = (arr, set) => arr.some((x) => set.indexOf(x) >= 0);
    const inter = saju.interactions || {};
    const hasHap = (inter.yukhaps || []).length + (inter.stem_haps || []).length + (inter.samhaps || []).length > 0;
    let pattern, desc;
    if (hit(host, wealth) && hit(host, tool)) {
      pattern = "내 집(주위) 자가 발전형 · 독자 사업/자산 축재 최강";
      desc = "맹파명리로 보면 돈(재성)과 돈을 만드는 기술(체·도구)이 모두 '내 집(일주·시주)' 안에 함께 앉아 있습니다. 남의 눈치 보며 조직에 매여 있기보다, 내 개인 브랜드·사업·전문 기술·개인 투자 계좌를 굴릴 때 수익 효율(주공)이 폭발적으로 높아집니다.";
    } else if (hit(guest, wealth) && hasHap) {
      pattern = "바깥(객위) 큰돈 포획형 · 대조직/시장 레버리지 승부사";
      desc = "큰돈과 기회는 바깥(년·월주, 즉 대기업·금융시장·대형 플랫폼)에 깔려 있고, 내 집(일주)이 합(合)의 힘으로 그 바깥 돈을 내 호주머니로 끌어당기는 고효율 주공 구조입니다. 혼자 골방에서 작게 일하기보다, 이미 돈이 많이 도는 큰 시장·플랫폼·대기업 자본 위에 올라타야 10배 크게 먹습니다.";
    } else if (hit(host, power) || hit(guest, power)) {
      pattern = "명예·직위 선점 후 재물 흡수형 · 권위/전문직 주공";
      desc = "돈을 직접 쫓기보다 자리·직위·전문 자격·신용(관살)을 먼저 장악(제복)할 때 돈이 알아서 줄 서서 들어오는 구조입니다. 당장의 푼돈보다 '이 분야에서 가장 신뢰받는 이름값'을 만드는 순간 몸값과 수익이 수직 상승합니다.";
    } else {
      pattern = "기술·지식 전환형 · 무형 자산을 현금화하는 주공";
      desc = "눈에 보이는 현금 쟁탈전보다 내 머릿속 지식·기획·콘텐츠·인적 네트워크(체)를 갈고닦아 시장에 팔 때 큰돈이 되는 구조입니다. 초반엔 느려 보여도 한 번 무기가 완성되면 남들이 절대 못 따라오는 독점 수익을 만듭니다.";
    }
    return { pattern, desc, host_summary: SJ.uniq(host).join(", ") || "일간 중심", guest_summary: SJ.uniq(guest).join(", ") || "안정" };
  }

  function analyzeJohu(saju) {
    const mb = saju.pillars[2].branch_idx;
    const pct = saju.elements.percentages;
    const fireP = pct.fire, waterP = pct.water;
    let climate, psyche, savior;
    if ([11, 0, 1].indexOf(mb) >= 0 && fireP < 22) {
      climate = "한냉(寒冷) · 겨울 추위형";
      psyche = "겉으론 침착하고 이성적이지만, 속으로는 이유 없는 쓸쓸함이나 '내가 지금 잘 가고 있나?' 하는 차가운 자기검열에 빠지기 쉽습니다.";
      savior = "화(火) 기운(햇볕, 따뜻한 조명, 운동으로 땀 내기, 밝은 사람들과 교류)이 들어오는 해/계절에 운과 기분이 확 살아납니다.";
    } else if ([5, 6, 7].indexOf(mb) >= 0 && waterP < 20) {
      climate = "조열(燥熱) · 한여름 과열형";
      psyche = "추진력과 열정은 최상급이지만, 일이 조금만 막히면 조급증이 치솟고 밤에 머리가 뜨거워져 번아웃·수면 부족이 오기 쉽습니다.";
      savior = "수(水) 기운(충분한 수분·반신욕·데이터 기반 냉정한 검증·하루 10분 고요한 산책)으로 열기를 식힐 때 판단력이 명품이 됩니다.";
    } else if (waterP >= 35 && pct.earth >= 20 && fireP < 18) {
      climate = "습탁(濕濁) · 안개·장마형";
      psyche = "생각과 감정이 깊고 공감력이 뛰어나지만, 결정을 앞두고 안개 낀 듯 우유부단해지거나 타인의 감정에 쉽게 무거워질 수 있습니다.";
      savior = "화(火)·목(木)의 밝고 명쾌한 에너지(아침 햇살, 명확한 데드라인, 빠른 실행)가 안개를 걷어내는 구원투수입니다.";
    } else {
      climate = "청량 조화(淸涼調和) · 쾌적 균형형";
      psyche = "온도와 습도가 극단으로 치우치지 않아 위기 상황에서도 멘탈 복원력이 좋고, 현실 감각과 감성의 밸런스가 뛰어납니다.";
      savior = "현재 균형을 유지하면서 부족한 " + saju.elements.yongshin.name + " 기운만 적재적소에 보태면 막힘없이 성장합니다.";
    }
    return { climate, psyche, savior };
  }

  function analyzeMulsang(saju) {
    const dmKr = saju.day_master.kr;
    const mb = saju.pillars[2].branch_idx;
    const season = [2, 3, 4].indexOf(mb) >= 0 ? "봄" : [5, 6, 7].indexOf(mb) >= 0 ? "여름" : [8, 9, 10].indexOf(mb) >= 0 ? "가을" : "겨울";
    const sceneMap = {
      갑: season + "의 대지 위에 우뚝 선 거대한 소나무(거목)",
      을: season + " 바람을 타고 유연하게 뻗어 나가는 생명력 강한 덩굴과 화초",
      병: season + " 하늘 한가운데서 세상을 환하게 비추는 뜨거운 태양",
      정: season + " 밤하늘 아래 어둠을 꿰뚫고 타오르는 정밀한 촛불과 용광로",
      무: season + "의 구름을 품고 흔들림 없이 버티는 거대한 태산",
      기: season + "의 만물을 길러내는 비옥하고 치밀한 정원과 옥토",
      경: season + "의 풍파 속에서 단련되어 날이 선 거대한 강철 명검",
      신: season + " 빛 아래 반짝이며 정교하게 세공된 보석과 메스(수술칼)",
      임: season + "의 대지를 가로질러 모든 것을 품고 흐르는 거대한 대양",
      계: season + "의 하늘에서 조용히 스며들어 핵심을 적시는 지혜로운 단비와 안개",
    };
    const healthMap = {
      wood: "간·담낭·눈 피로·목/어깨 근육 긴장 주의",
      fire: "심혈관·혈압·수면 부족·신경 과열(번아웃) 주의",
      earth: "위장·소화기·과식/불규칙 식사로 인한 피로 주의",
      metal: "호흡기·폐·피부 건조·대장/알레르기 주의",
      water: "신장·방광·하체 냉증·만성 피로 및 야간 불면 주의",
    };
    let weakEl = SJ.ELEMENT_ORDER[0], weakVal = 999;
    SJ.ELEMENT_ORDER.forEach((e) => { if (saju.elements.percentages[e] < weakVal) { weakVal = saju.elements.percentages[e]; weakEl = e; } });
    return { scene: sceneMap[dmKr] || season + "의 고유한 빛을 품은 자연의 형상", health_tip: "원국에서 가장 약한 " + ELEMENTS[weakEl].name + " 계통 — " + healthMap[weakEl] };
  }

  /* ================= 🔥 직설 팩트체크 (신규) ================= */
  function analyzeBluntTruth(saju) {
    const el = saju.elements, inter = saju.interactions, gw = saju.gwishin;
    const core = saju.pillars;
    const dayBranch = core[1].branch_idx, monthBranch = core[2].branch_idx, yearBranch = core[3].branch_idx;
    const branchName = (i) => BRANCHES[i].kr + "(" + BRANCHES[i].hj + ")";
    const nameOf = { 1: "일주", 2: "월주", 3: "년주", 0: "시주" };
    const ys = el.yongshin.element, gs = el.gishin.element;
    const pct = el.percentages;
    const tgs = saju.ten_god_counts || {};
    const g = (k) => tgs[k] || 0;
    const bigeop = g("비견") + g("겁재"), jaeseong = g("편재") + g("정재"), siksang = g("식신") + g("상관");
    const inseong = g("편인") + g("정인"), gwanseong = g("편관") + g("정관");
    const shinsalNames = gw.shinsals.map((s) => s.name.split("(")[0]);
    const hasSh = (n) => shinsalNames.indexOf(n) >= 0;
    const cur = saju.daeun.cycles.find((c) => c.is_current);
    const curIsGishin = cur ? cur.stem_element === gs || cur.branch_element === gs : false;
    const curIsYong = cur ? cur.stem_element === ys || cur.branch_element === ys : false;
    const wm = pct.water + pct.metal;
    const weakest = SJ.ELEMENT_ORDER.slice().sort((a, b) => pct[a] - pct[b])[0];
    const strongest = SJ.ELEMENT_ORDER.slice().sort((a, b) => pct[b] - pct[a])[0];

    const truths = [];
    const stop = [];
    const keeps = [];
    let money = 63, love = 63, health = 69, work = 63, mental = 65;

    /* --- 1) 신강/신약 --- */
    if (el.my_side_pct < 38) {
      mental -= 12; health -= 8;
      truths.push({
        title: "멘탈 배터리가 얇은데 욕심은 크다 — '혼자 다 하기'가 인생 최대 함정",
        fact: "내 편(비겁+인성)이 " + el.my_side_pct + "%밖에 안 되는 " + el.strength_label + " 구조다. 이건 '의지가 약하다'는 뜻이 아니라, 에너지를 혼자 짜내는 방식으로는 반드시 중간에 꺼진다는 뜻이다. 남들은 10시간 굴려도 버티는 일을 너는 4시간이면 판단력이 무너진다.",
        evidence: "신강신약: " + el.strength_label + " (내 편 " + el.my_side_pct + "%) · 기신 " + ELEMENTS[gs].name,
        fix: "결정은 오전에 몰아서 하고, 오후 4시 이후엔 큰 지출·계약·감정적 연락을 아예 금지해라. 부탁은 '지금은 못 한다'로 바로 답하는 게 네 건강을 지킨다.",
      });
      stop.push("혼자서 다 처리하려는 습관 — 위임 없이 3개월 더 가면 몸이 먼저 항복한다");
    } else if (el.my_side_pct >= 62) {
      work += 8; love -= 8;
      truths.push({
        title: "자기 확신이 너무 세서 '남의 말'이 안 들어온다",
        fact: "내 편이 " + el.my_side_pct + "%인 극신강. 추진력은 최상급이지만, 한 번 내 방식이 옳다고 믿으면 상대의 신호를 읽지 않고 밀어붙인다. 문제는 이게 실무에서 '고집'으로 보이고, 결정적 순간에 조언자를 잃게 만든다는 점이다.",
        evidence: "극신강(내 편 " + el.my_side_pct + "%) · " + saju.dominant_ten_god.name + " 우세",
        fix: "중요한 결정 전에 반대 의견을 1개 이상 강제로 듣는 룰을 걸어라. 회의에서 마지막에 발언하는 습관만 바꿔도 판이 달라진다.",
      });
      stop.push("내 방식이 맞다는 확신으로 반대 의견을 잘라내는 것");
    } else {
      keeps.push("신강도 신약도 아닌 중화 구조 — 극단으로 치우치지 않아 회복이 빠르다");
    }

    /* --- 2) 돈: 재다신약/군겁쟁재/재성 부재 --- */
    if (jaeseong >= 2 && el.my_side_pct < 42) {
      money -= 20;
      truths.push({
        title: "돈이 보이는데 몸이 못 버틴다 — 벌어도 새는 재다신약",
        fact: "재성(돈)은 " + jaeseong + "개인데 나를 받쳐주는 힘이 " + el.my_side_pct + "%뿐이다. 기회는 계속 보이는데 체력·멘탈이 못 따라가서 '수익은 나는데 몸이 망가지고, 결국 병원비로 나가는' 패턴이 반복된다. 게다가 돈이 들어와도 지키는 힘이 약해 큰돈일수록 오래 못 쥔다.",
        evidence: "재성 " + jaeseong + "개 · 내 편 " + el.my_side_pct + "% · 기신 " + ELEMENTS[gs].name + " " + pct[gs] + "%",
        fix: "수익이 나면 그날 바로 30%를 건드릴 수 없는 계좌로 옮겨라. 투자 규모는 '잃어도 하루 잠이 오는 금액'의 절반으로 제한한다.",
      });
      stop.push("수익금을 같은 통장에 두고 '한 번 더 굴리기' — 이 사주는 그 돈이 반드시 새어 나간다");
    } else if (bigeop >= 2 && jaeseong >= 1) {
      money -= 12;
      truths.push({
        title: "들어오는 돈마다 '사람'이 먼저 가져간다 — 군겁쟁재",
        fact: "비겁(경쟁자·지인·형제)이 " + bigeop + "개. 돈을 벌 줄은 아는데, 들어오는 순간 지인 부탁·동업·한턱·충동 지출로 빠져나간다. 특히 '이 사람 믿어도 되나' 싶은 순간에 믿어버리는 게 이 사주의 가장 비싼 버릇이다.",
        evidence: "비겁 " + bigeop + "개 + 재성 " + jaeseong + "개 · 지지 " + (inter.yukchungs[0] || "충 없음"),
        fix: "돈 빌려주기·동업·보증은 평생 금지 목록에 넣어라. 사람을 볼 때는 말이 아니라 '약속 시간, 돈 갚는 속도, 감정 기복' 3개만 봐라.",
      });
      stop.push("지인과의 동업·보증·큰 금액 대여 — 한 번이면 몇 년치가 날아간다");
    }
    if (jaeseong === 0) {
      money -= 14;
      truths.push({
        title: "재성이 원국에 없다 — '돈을 쫓는 방식'이 근본적으로 틀렸다",
        fact: "재성이 0개. 이런 사주는 돈을 직접 노리는 순간 인연·건강·평판이 같이 깨진다. 반대로 네 전문성·기술·이름값이 올라가면 돈이 뒤따라 들어오는 구조다. 즉 '돈 벌이'가 아니라 '대체 불가능한 실력'이 답이다.",
        evidence: "재성 0개 · 용신 " + ELEMENTS[ys].name + " · 추천 필드: " + el.yongshin.advice.career,
        fix: "수입원을 늘리려 하지 말고, 지금 하는 일에서 '남이 나 없으면 안 되는 지점' 1개를 만들어라. 가격은 그 뒤에 올린다.",
      });
      stop.push("단타·코인·급등주처럼 돈을 직접 쫓는 투자 — 이 사주엔 독이다");
    }
    if (money >= 65) keeps.push("재물 그릇 자체는 나쁘지 않다 — 원칙만 걸면 60대까지 자산이 남는 구조");

    /* --- 3) 관계: 원진/귀문/충/도화 --- */
    const wonjinN = inter.wonjins.length, chungN = inter.yukchungs.length;
    if (wonjinN) {
      love -= 11; mental -= 4;
      truths.push({
        title: "가까워질수록 서운함이 쌓인다 — 원진살",
        fact: "원국에 " + inter.wonjins.join(" / ") + "이 걸려 있다. 이 살은 '싫어서 멀어지는' 게 아니라 '좋아서 가까워졌는데 자꾸 서운해지는' 구조다. 상대는 이유를 모르고, 너는 말하지 않고, 결국 혼자 정리한다.",
        evidence: inter.wonjins.join(" · "),
        fix: "서운함이 생기면 24시간 안에 '사실+느낌'으로 한 문장 말해라. 돌려 말하거나 침묵으로 시험하는 순간 이 살이 그대로 발동한다.",
      });
      stop.push("서운한 걸 쌓아뒀다가 한 번에 폭발시키는 방식");
    }
    if (hasSh("귀문")) {
      love -= 7; mental -= 7;
      truths.push({
        title: "촉이 좋은 게 아니라 '상상'이 앞서는 것 — 귀문관살",
        fact: "귀문관살이 발동해 남의 표정·말투를 3초 만에 읽는다. 문제는 정보가 없을 때도 읽어버린다는 것. 상대가 답장을 2시간 늦으면 혼자 10가지 시나리오를 만들고, 그 상상이 사실이 되어 관계를 먼저 망친다.",
        evidence: "귀문관살 · 편인 " + g("편인") + "개 · 수금 " + wm + "%",
        fix: "'확인되지 않은 건 사실이 아니다'를 문자로 정리해두고, 추측이 3단계를 넘으면 무조건 직접 물어라. 밤 11시 이후 생각은 전부 폐기한다.",
      });
      stop.push("밤 11시 이후의 혼자만의 추측·카톡 해석");
    }
    if (chungN) {
      love -= 6; health -= 4; money -= 3;
      truths.push({
        title: "한 곳에 오래 머물면 몸과 돈이 같이 상한다 — 충",
        fact: "원국에 " + inter.yukchungs.join(" / ") + "이 있다. 이 구조는 환경을 바꿀 때 운이 트이는데, 반대로 한 자리·한 사람·한 회사에 오래 붙어 있으면 스트레스가 곪아서 터진다. 이직·이사가 잦은 게 아니라, 잦아야 정상인 팔자다.",
        evidence: inter.yukchungs.join(" · "),
        fix: "3년마다 환경을 리셋할 계획을 세워라(이직·이사·프로젝트 교체). 몸이 먼저 신호를 보내기 전에 움직이는 게 이 사주의 유일한 건강법이다.",
      });
    }
    if (hasSh("도화") || hasSh("홍염")) {
      love += 3;
      truths.push({
        title: "이성운이 화려한 게 아니라 '선택'이 문제다",
        fact: "도화·홍염이 있어 가만히 있어도 시선을 끈다. 그런데 이 사주는 사람이 몰리는 만큼 '아무나 들어오게 두는' 습관이 있어, 인연의 질보다 양이 먼저 늘어난다. 결국 에너지와 평판이 같이 소모된다.",
        evidence: (hasSh("도화") ? "도화살 " : "") + (hasSh("홍염") ? "홍염살 " : "") + " · 일지 " + branchName(dayBranch),
        fix: "새 인연은 3개월 관찰 후에만 가까이 둬라. 첫 달에 확 들어오는 사람일수록 3개월 뒤에 사라진다.",
      });
      stop.push("호감을 빨리 확신으로 바꾸는 것 — 3개월 전엔 아무것도 아니다");
    }
    if (!inter.yukhaps.length && !inter.stem_haps.length) {
      love -= 5;
      truths.push({
        title: "관계를 묶어두는 '합'이 없다 — 스스로 이어가야 유지된다",
        fact: "원국에 천간합도 육합도 없다. 이건 인연이 없다는 뜻이 아니라, 저절로 이어지는 힘이 없다는 뜻이다. 연락·약속·애정 표현을 의식적으로 하지 않으면 관계가 조용히 끊긴다.",
        evidence: "합 0개 · 충 " + chungN + "개",
        fix: "월 1회 정기 연락·만남을 캘린더에 고정해라. '마음이 있으면 알겠지'는 이 사주에서 통하지 않는다.",
      });
    }

    /* --- 4) 일/직장 --- */
    if (g("상관") >= 1 && g("정관") >= 1) {
      work -= 10;
      truths.push({
        title: "윗사람과 부딪히는 게 실력 문제가 아니다 — 상관견관",
        fact: "상관과 정관이 동시에 있어, 불합리한 지시를 보면 입이 먼저 나간다. 실력은 있는데 조직에서 '다루기 힘든 사람'으로 찍히는 구조다. 승진이 느린 게 아니라, 위에서 일부러 미루는 것이다.",
        evidence: "상관 " + g("상관") + "개 · 정관 " + g("정관") + "개",
        fix: "상사에게는 결론부터 '네 말이 맞다' → 대안 제시 순서로 말해라. 맞는 말을 틀린 타이밍에 하는 게 네 최대 손실이다.",
      });
      stop.push("회의에서 즉석으로 논리로 이기려 드는 것 — 이기고 나면 실무에서 진다");
    }
    if (g("편관") >= 1 && g("정관") >= 1) {
      work -= 6; mental -= 4;
      truths.push({
        title: "선택지가 두 개씩 오는 팔자 — 관살혼잡",
        fact: "편관·정관이 같이 있어 일과 관계에서 늘 두 갈래가 동시에 들어온다. 문제는 둘 다 놓치기 싫어서 결정을 미루다가, 결국 더 좋은 쪽을 양쪽 다 잃는다는 것.",
        evidence: "편관 " + g("편관") + "개 · 정관 " + g("정관") + "개",
        fix: "결정 기한을 72시간으로 못 박고, 그 안에 못 고르면 '지금 더 무서운 쪽'을 버린다. 이 사주는 완벽한 선택이 아니라 빠른 포기가 답이다.",
      });
    }

    /* --- 5) 건강 --- */
    const weakMap = {
      wood: "간·담·눈·근육(목): 술·야식·분노가 그대로 간에 꽂힌다",
      fire: "심장·혈압·수면(화): 흥분과 카페인이 혈압으로 돌아온다",
      earth: "위·장·소화(토): 불규칙 식사와 스트레스성 과식이 독",
      metal: "폐·피부·대장(금): 건조·미세먼지·알레르기에 취약",
      water: "신장·방광·허리(수): 냉증·만성피로·야간 각성이 온다",
    };
    if (pct[weakest] < 10) {
      health -= 12;
      truths.push({
        title: "제일 약한 오행이 거의 없다 — " + ELEMENTS[weakest].name + " 계통이 급소",
        fact: "원국에서 " + ELEMENTS[weakest].name + "이 " + pct[weakest] + "%뿐이다. 이건 '그 부위가 약하다'는 수준이 아니라, 피로가 쌓일 때 가장 먼저 무너지는 순서가 정해져 있다는 뜻이다. 40대 이후 한 번 크게 앓는 패턴이 여기서 나온다.",
        evidence: ELEMENTS[weakest].name + " " + pct[weakest] + "% (최약) / " + ELEMENTS[strongest].name + " " + pct[strongest] + "% (최강)",
        fix: weakMap[weakest] + " — 이 부위를 겨냥한 습관 1개(물·수면·산책·금주 중 택1)를 3개월만 고정해라.",
      });
      stop.push(ELEMENTS[weakest].name + " 기운을 더 빼는 생활(야식·과음·밤샘) — 몸이 먼저 청구서를 보낸다");
    }
    if (pct[strongest] >= 40) {
      health -= 6;
      truths.push({
        title: ELEMENTS[strongest].name + " 과다 — 넘치는 기운이 병이 된다",
        fact: ELEMENTS[strongest].name + "이 " + pct[strongest] + "%로 과열 상태다. 부족한 것보다 넘치는 게 더 위험하다. 이 기운이 강할 때 판단이 흐려지고, 몸에서는 염증·과열·불면으로 나타난다.",
        evidence: ELEMENTS[strongest].name + " " + pct[strongest] + "% (과다)",
        fix: "이 오행을 '더 채우는' 개운법은 역효과다. 반대 오행(" + ELEMENTS[el.heesin.element].name + ")으로 식히는 쪽으로 생활을 바꿔라.",
      });
    }
    if (health >= 70) keeps.push("오행이 고르게 퍼져 있어 큰 병으로 번지는 구조는 아니다 — 관리만 하면 오래 간다");

    /* --- 6) 현재 대운/세운 --- */
    let daeunNote;
    if (cur && curIsGishin) {
      mental -= 5; money -= 5;
      daeunNote = "지금 " + cur.kr + " 대운(" + cur.start_age + "~" + cur.end_age + "세)이 기신(" + ELEMENTS[gs].name + ") 구간이다. 이 10년은 '크게 벌리면 크게 잃는' 구간이지, 승부를 걸 구간이 아니다. 버티면서 실력을 쌓아야 다음 대운에 터진다.";
      stop.push("지금 대운에서의 무리한 확장·투자·창업 — 회복에 10년 걸린다");
    } else if (cur && curIsYong) {
      money += 8; work += 8;
      daeunNote = "지금 " + cur.kr + " 대운이 용신(" + ELEMENTS[ys].name + ") 구간이다. 인생에서 몇 번 없는 '판이 열리는 10년'이니, 미루던 승부수를 여기서 걸어야 한다. 다만 이때도 준비 없는 올인은 금물.";
    } else {
      daeunNote = "지금 " + (cur ? cur.kr : "-") + " 대운은 용신도 기신도 아닌 중립 구간이다. 극적인 변화보다 쌓는 시기 — 이 시기에 만든 습관이 다음 대운의 크기를 결정한다.";
    }

    /* --- 7) 자미두수 화기 --- */
    let ziweiNote = "";
    try {
      const zw = saju.master_pro && saju.master_pro.ziwei ? saju.master_pro.ziwei : SJ.computeZiweiChart(saju);
      const jiTxt = zw.sihua["화기(집착·주의)"];
      ziweiNote = "자미두수 생년 화기(집착·주의)는 " + jiTxt + ". 이 별이 앉은 영역이 네가 유독 집착하다가 한 번 크게 다치는 지점이다.";
    } catch (e) { ziweiNote = ""; }

    /* --- 8) 다중 유파 교차 검증 (자평 × 자미두수 × 토속 × 세운) --- */
    let ziwei = null;
    try { ziwei = (saju.master_pro && saju.master_pro.ziwei) || SJ.computeZiweiChart(saju); } catch (e) { ziwei = null; }
    const zpal = (n) => (ziwei && ziwei.palaces[n] ? ziwei.palaces[n] : null);
    const zstars = (n) => { const p = zpal(n); return p ? (p.effective_stars.join("·") || "공궁") : "-"; };
    const zrisk = (n) => { const p = zpal(n); return p ? (p.annual_stars.join(" ") || "-") : "-"; };
    const wealthStars = zstars("재백궁"), careerStars = zstars("관록궁"), loveStars = zstars("부처궁"), healthStars = zstars("질액궁"), mingStars = zstars("명궁");
    const wealthRisk = zrisk("재백궁"), careerRisk = zrisk("관록궁"), loveRisk = zrisk("부처궁");
    const moneyStarsGood = ["천부", "무곡", "태음", "자미", "천상", "록존"].some((s) => wealthStars.indexOf(s) >= 0);
    const moneyStarsBad = ["칠살", "파군", "거문", "탐랑", "경양", "타라", "화기"].some((s) => wealthStars.indexOf(s) >= 0 || wealthRisk.indexOf(s) >= 0);
    const careerStarsBad = ["칠살", "파군", "거문", "탐랑", "경양"].some((s) => careerStars.indexOf(s) >= 0 || careerRisk.indexOf(s) >= 0);
    const loveStarsBad = ["염정", "탐랑", "거문", "칠살"].some((s) => loveStars.indexOf(s) >= 0);

    const cross = [];
    const moneyVerdict = (() => {
      const jaPyeong = jaeseong >= 2 && el.my_side_pct < 42 ? "재다신약 — 돈은 보이는데 지킬 힘이 없다" : jaeseong === 0 ? "재성 0 — 돈을 직접 좇으면 오히려 샌다" : bigeop >= 2 ? "군겁쟁재 — 버는 만큼 사람이 가져간다" : "재성 구조는 무난하나 지키는 룰이 관건";
      const ziweiSay = moneyStarsGood && moneyStarsBad ? "재백궁에 " + wealthStars + " — 벌 줄 아는 별과 급하게 나가는 살(殺)이 같이 앉았다" : moneyStarsGood ? "재백궁 " + wealthStars + " — 돈그릇 자체는 좋다" : "재백궁 " + wealthStars + " — 돈이 머무는 힘이 약하다";
      const agree = (moneyStarsGood && !moneyStarsBad && money < 62) ? "엇갈림" : "일치";
      return {
        topic: "돈", icon: "💰", verdict: agree,
        schools: [
          { name: "자평명리", say: jaPyeong },
          { name: "자미두수", say: ziweiSay + (wealthRisk !== "-" ? " / 살성: " + wealthRisk : "") },
          { name: "토속 돈복", say: "돈복 동물: " + (D.DONBOK_ANIMALS[ys][0]) },
        ],
        conclusion: moneyStarsGood && moneyStarsBad
          ? "세 유파가 공통으로 말하는 건 '버는 능력은 있는데 새는 구멍이 정해져 있다'는 것이다. 돈이 없는 게 아니라, 들어온 돈이 머무는 시간이 짧다."
          : moneyStarsGood
            ? "자미두수는 돈그릇이 좋다고 하고 자평은 지키는 힘이 약하다고 본다. 결론은 '벌 줄은 아는데, 네 손에 남기는 못 한다'는 것 — 수익률보다 잔고 유지가 과제다."
            : "버는 힘과 지키는 힘이 따로 논다. 지키는 쪽을 시스템으로 강제하지 않으면 결국 남는 게 없다.",
        action: "월급·수익이 들어오면 24시간 안에 30%를 분리하고, '사람'에게 나가는 돈은 무조건 하루 미루고 결정해라.",
      };
    })();
    cross.push(moneyVerdict);

    const loveVerdict = {
      topic: "관계", icon: "🔥",
      verdict: (wonjinN > 0 && loveStarsBad) ? "강하게 일치" : "부분 일치",
      schools: [
        { name: "자평명리", say: wonjinN ? "원진 " + wonjinN + "개 — 가까울수록 서운함이 쌓인다" : chungN ? "일지 충 — 끌림과 생활 충돌이 동시에" : "합 " + (inter.yukhaps.length + inter.stem_haps.length) + "개 — 무난하나 표현을 줄이면 식는다" },
        { name: "자미두수", say: "부처궁 " + loveStars + (loveRisk !== "-" ? " / 살성: " + loveRisk : "") + (loveStarsBad ? " — 끌림과 파란을 동시에 가진 별" : " — 안정 쪽") },
        { name: "신살", say: (hasSh("도화") || hasSh("홍염")) ? "도화·홍염 — 사람이 몰리지만 고르는 눈이 문제" : "특수 도화 없음 — 인연의 폭보다 깊이 문제" },
      ],
      conclusion: "관계의 문제는 '만나는 사람'이 아니라 '네가 참고 말하지 않는 시간'이다. 세 유파 모두 관계 자체보다 거리 조절 실패를 리스크로 본다.",
      action: "서운함은 24시간 안에 말로 꺼내고, 새 인연은 3개월 관찰 후에만 가까이 둬라.",
    };
    cross.push(loveVerdict);

    cross.push({
      topic: "일·직장", icon: "💼",
      verdict: (careerStarsBad && (g("상관") >= 1 || g("칠살") >= 1 || g("편관") >= 1)) ? "일치" : "부분 일치",
      schools: [
        { name: "자평명리", say: g("상관") >= 1 && g("정관") >= 1 ? "상관견관 — 맞는 말을 틀린 타이밍에 해서 조직에서 깎인다" : g("편관") >= 1 ? "편관 — 압박이 강한 자리에서 오히려 강해진다" : "격국 " + saju.gyeokguk.name + " — 정면 승부보다 전문성" },
        { name: "자미두수", say: "관록궁 " + careerStars + (careerRisk !== "-" ? " / 살성: " + careerRisk : "") + " — 독립·전문직 쪽 기운" },
        { name: "맹파명리", say: (analyzeMangpa(saju).pattern) },
      ],
      conclusion: careerStarsBad
        ? "조직의 수직 구조에서 오래 버티는 팔자가 아니다. 실력은 상위인데 '정치'에서 지는 구조라, 권한이 큰 전문직·독립 트랙이 정답이다."
        : "조직에 남더라도 '대체 불가능한 전문 영역' 하나를 반드시 만들어야 한다. 그것 없이는 나이가 들수록 불리해진다.",
      action: "지금 하는 일에서 '나 없으면 안 되는 업무' 1개를 올해 안에 만들어라. 그게 몸값의 전부다.",
    });

    cross.push({
      topic: "건강", icon: "🫀",
      verdict: pct[weakest] < 10 ? "일치" : "부분 일치",
      schools: [
        { name: "자평명리", say: ELEMENTS[weakest].name + " " + pct[weakest] + "% (최약) — " + weakMap[weakest] },
        { name: "자미두수", say: "질액궁 " + healthStars + " — " + (function(){
          const map = { "태양": "눈·혈압·두면부", "태음": "신장·수면·여성질환", "천량": "위장·만성질환", "칠살": "수술·외상·염증", "파군": "간·손상·소화", "탐랑": "간·대사·중독", "거문": "신경·구설 스트레스", "무곡": "호흡기·금속 알레르기", "천동": "수분·부종·대사", "자미": "심혈관·과로", "천기": "신경·간", "염정": "피부·염증", "천부": "비만·축적", "천상": "피부·알레르기" };
          for (const k in map) { if (healthStars.indexOf(k) >= 0) return k + "은 " + map[k] + " 쪽 급소"; }
          return "이 영역의 별이 가리키는 부위가 먼저 신호를 보낸다";
        })() },
        { name: "궁통보감", say: saju.master_pro && saju.master_pro.johu ? saju.master_pro.johu.climate : analyzeJohu(saju).climate },
      ],
      conclusion: "세 유파가 모두 '한 곳'을 가리킨다. 병은 갑자기 오는 게 아니라, 네가 매일 반복하는 습관이 그 부위로 몰리는 것이다.",
      action: weakMap[weakest].split(":")[1] ? weakMap[weakest].split(":")[1].trim() + " — 이걸 3개월만 끊어라." : "수면·수분·금주 중 하나를 3개월 고정해라.",
    });

    const bestMonths = [], worstMonths = [];
    (function () {
      const coreLike = { day_stem: saju.pillars[1].stem_idx, day_branch: saju.pillars[1].branch_idx };
      const t = SJ.todayKST();
      for (let step = 1; step <= 36; step++) {
        const tm = ((t.m - 1 + step) % 12) + 1;
        const ty = t.y + Math.floor((t.m - 1 + step) / 12);
        const sajuYearM = tm === 1 ? ty - 1 : ty;
        const yearStemM = ((sajuYearM - 4) % 10 + 10) % 10;
        const mb2 = tm % 12;
        const off = ((mb2 - 2) % 12 + 12) % 12;
        const mstem = ((yearStemM % 5) * 2 + 2 + off) % 10;
        const r = SJ.analyzePeriodLuck(coreLike, el, mstem, mb2, ty + "년 " + tm + "월");
        bestMonths.push({ ym: ty + "년 " + String(tm) + "월", score: r.score, kr: r.kr, note: r.notes[0] });
        worstMonths.push({ ym: ty + "년 " + String(tm) + "월", score: r.score, kr: r.kr, note: r.notes[0] });
      }
      bestMonths.sort((a, b) => b.score - a.score);
      worstMonths.sort((a, b) => a.score - b.score);
    })();

    cross.push({
      topic: "시기", icon: "⏳",
      verdict: "일치",
      schools: [
        { name: "대운", say: daeunNote },
        { name: "세운", say: "2026년 " + saju.period_luck.year_2026.score + "점 / 2027년 " + saju.period_luck.year_2027.score + "점" },
        { name: "월운", say: "향후 3년 최고 " + bestMonths[0].ym + "(" + bestMonths[0].score + "점) / 최악 " + worstMonths[0].ym + "(" + worstMonths[0].score + "점)" },
      ],
      conclusion: curIsGishin
        ? "지금 대운이 기신(" + ELEMENTS[gs].name + ") 구간이다. 이 10년은 크게 벌리는 시기가 아니라, 새는 구멍을 막고 다음 판을 준비하는 시기다. " + bestMonths[0].ym + " 전후로만 승부수를 몰아라."
        : curIsYong
          ? "지금 대운이 용신(" + ELEMENTS[ys].name + ") 구간이다. 인생에서 몇 번 없는 '판이 열린 10년'이니 미루면 다음 기회는 10년 뒤다. " + bestMonths[0].ym + "에 가장 크게 걸어라."
          : "지금은 중립 대운 — 극적인 변화보다 실력을 쌓는 시기다. 그 위에 " + bestMonths[0].ym + "을 승부 달로 잡아라.",
      action: worstMonths[0].ym + "에는 큰 계약·투자·감정적 결단을 전부 다음 달로 미뤄라. 미루는 게 곧 돈 벌기다.",
    });

    const reliability = Math.min(92, 50 + cross.reduce((sum, c) => sum + (c.verdict === "일치" || c.verdict === "강하게 일치" ? 7 : 3), 0));

    if (truths.length < 3) {
      const dt = saju.dominant_ten_god;
      truths.push({
        title: dt.name + " 과다 — 가장 강한 무기가 곧 최대 약점이다",
        fact: "이 사주에서 제일 센 기운은 " + dt.name + "(" + dt.info.title + ")다. 이건 " + dt.info.strength + " 쪽으로는 남보다 앞선다는 뜻인데, 반대로 " + dt.info.caution + " 이 패턴이 나올 때마다 번번이 손해를 본다. 강점을 믿고 그대로 밀면 정확히 그 지점에서 깨진다.",
        evidence: "최다 십신 " + dt.name + " " + (saju.ten_god_counts[dt.name] || 0) + "개 · " + saju.gyeokguk.name,
        fix: dt.info.caution + " — 이게 나오려는 순간을 스스로 알아채고, 그때만 한 박자 멈추는 훈련을 해라.",
      });
    }
    if (truths.length < 3) {
      const jh = (saju.master_pro && saju.master_pro.johu) || analyzeJohu(saju);
      truths.push({
        title: "기후(" + jh.climate + ")가 네 판단을 흔든다",
        fact: jh.psyche + " 이건 성격이 아니라 '계절'이다. 지금 계절이 너를 이기고 있다는 걸 모르면, 기분이 판단을 대신하게 된다.",
        evidence: "궁통보감 조후 " + jh.climate,
        fix: jh.savior,
      });
    }

    /* --- 7.5) 강점 가산 (약점만 말하면 사주가 아니다) --- */
    if (siksang >= 2) { money += 6; keeps.push("식상(기획·기술·표현)이 " + siksang + "개 — 머리로 돈을 만드는 힘은 상위권이다. 문제는 그걸 '상품'으로 포장하지 않는 것."); }
    if (inseong >= 1 && gwanseong >= 1) { work += 5; }
    if (hasSh("천을")) { mental += 4; work += 3; keeps.push("천을귀인 — 막다른 순간에 사람이 살려주는 복은 진짜다. 다만 그 귀인도 네가 먼저 손을 뻗어야 온다."); }
    if (hasSh("문창")) { work += 4; }
    if (inter.yukhaps.length || inter.stem_haps.length) { love += 6; }
    if (hasSh("역마")) { work += 3; }
    money = SJ.clamp(money, 30, 92); love = SJ.clamp(love, 30, 92); health = SJ.clamp(health, 30, 92);
    work = SJ.clamp(work, 30, 92); mental = SJ.clamp(mental, 30, 92);

    /* --- 등급 --- */
    const gradeOf = (v) => (v >= 85 ? "S" : v >= 75 ? "A" : v >= 65 ? "B" : v >= 55 ? "C" : "D");
    const grades = [
      { key: "money", label: "💰 돈", grade: gradeOf(money), score: Math.round(money), comment: money >= 65 ? "원칙만 지키면 남는 구조. 단, 사람과 충동이 최대 변수." : "버는 것보다 지키는 게 문제. 시스템 없이 손대면 반드시 샌다." },
      { key: "love", label: "🔥 관계", grade: gradeOf(love), score: Math.round(love), comment: love >= 65 ? "끌림과 안정이 공존. 다만 표현을 줄이면 조용히 식는다." : "가까워질수록 서운함이 쌓이는 구조. 말하지 않으면 반드시 어긋난다." },
      { key: "health", label: "🫀 건강", grade: gradeOf(health), score: Math.round(health), comment: health >= 65 ? "치우침은 있지만 치명적 구조는 아니다. 습관이 곧 수명." : "약한 부위가 정해져 있다. 40대 이후 한 번 크게 앓을 수 있다." },
      { key: "work", label: "💼 일·직장", grade: gradeOf(work), score: Math.round(work), comment: work >= 65 ? "실력으로 인정받는 구조. 조직 정치만 피하면 크게 간다." : "실력보다 관계에서 깎이는 구조. 말하는 순서를 바꿔야 한다." },
      { key: "mental", label: "🧠 멘탈", grade: gradeOf(mental), score: Math.round(mental), comment: mental >= 65 ? "회복이 빠른 편. 다만 밤에 혼자 생각을 키우는 습관은 고쳐야 한다." : "생각이 몸을 먼저 소모시킨다. 수면과 밤 시간 통제가 생존 조건." },
    ];

    const headline = el.my_side_pct < 38
      ? "솔직히 말한다. 이 사주는 '혼자 다 하다가 몸이 먼저 무너지는' 구조다."
      : el.my_side_pct >= 62
        ? "솔직히 말한다. 이 사주는 '내가 맞다는 확신으로 사람을 잃는' 구조다."
        : "솔직히 말한다. 이 사주는 '평범해 보이지만 결정적 순간에 한 번 크게 새는' 구조다.";

    const summary = inter.yukchungs.length
      ? "충이 " + inter.yukchungs.length + "개 걸린 팔자다. 안정을 강요하면 병이 되고, 환경을 바꾸면 운이 트인다. 문제는 네가 '바꾸는 걸 두려워한다'는 것."
      : "크게 부딪히는 충은 없지만, " + (inter.wonjins.length ? "원진" : "내부 긴장") + "이 있어 사람과의 거리 조절이 인생의 핵심 과제다.";

    if (!keeps.length) keeps.push("유일하게 믿을 건 " + el.strength_label + "의 기본 체력과, 한 번 꽂히면 끝까지 가는 집중력이다");
    if (!stop.length) stop.push("결정을 미루는 습관 — 이 사주는 미룰수록 손해가 커진다");

    return {
      headline, summary, grades,
      truths: truths.slice(0, 5),
      stop: SJ.uniq(stop).slice(0, 4),
      keep: keeps.slice(0, 2),
      daeun_note: daeunNote,
      ziwei_note: ziweiNote,
      cross_check: { reliability, items: cross },
      periods: {
        best: bestMonths.slice(0, 3),
        worst: worstMonths.slice(0, 2),
        daeun: cur ? { kr: cur.kr, range: cur.start_age + "~" + cur.end_age + "세", is_yong: curIsYong, is_gishin: curIsGishin } : null,
      },
      career: {
        good: el.yongshin.advice.career,
        bad: careerStarsBad ? "수직적 조직·단순 반복·정치가 심한 부서" : "전문성 없는 일반 사무·대체 가능한 반복 업무",
        note: "dominant " + saju.dominant_ten_god.name + "(" + saju.dominant_ten_god.info.title + ") 기운이 강해, 이 결을 쓰는 일에서 성과가 2배로 나온다.",
      },
      facts: [
        "일주 " + saju.day_master.ilju_kr + "(" + saju.day_master.ilju_title + ")",
        "신강신약 " + el.strength_label + " (내 편 " + el.my_side_pct + "%)",
        "용신 " + el.yongshin.name + " / 기신 " + el.gishin.name,
        "합 " + (inter.yukhaps.length + inter.stem_haps.length + inter.samhaps.length) + " · 충 " + inter.yukchungs.length + " · 형 " + inter.samhyungs.length + " · 파 " + inter.pas.length + " · 해 " + inter.haes.length + " · 원진 " + inter.wonjins.length,
        "흉살 " + (gw.shinsals.filter((s) => s.type !== "luck").map((s) => s.name.split("(")[0]).join(", ") || "없음"),
      ],
    };
  }

  /* ================= 마스터 리포트 ================= */
  SJ.buildMasterProReport = function (saju) {
    const mp = {
      hidden_psyche: analyzeHiddenPsyche(saju),
      ten_god_combos: analyzeTenGodCombos(saju),
      life_inflections: analyzeLifeInflections(saju),
      daily_briefing: analyzeDailyBriefing(saju),
      mangpa: analyzeMangpa(saju),
      johu: analyzeJohu(saju),
      mulsang: analyzeMulsang(saju),
      ziwei: SJ.computeZiweiChart(saju),
    };
    mp.blunt = analyzeBluntTruth(Object.assign({}, saju, { master_pro: mp }));
    return mp;
  };

  SJ.analyzeBluntTruth = analyzeBluntTruth;
})();
