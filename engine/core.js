/* 신묘(神妙) 정적 엔진 코어 — 기존 파이썬 엔진의 데이터/공용 계산을 JS로 이식 */
(function () {
  const D = window.SJ_DATA;
  const SJ = (window.SJ = window.SJ || {});
  const STEMS = D.STEMS, BRANCHES = D.BRANCHES, ELEMENTS = D.ELEMENTS;

  SJ.D = D;
  SJ.STEMS = D.STEMS;
  SJ.BRANCHES = D.BRANCHES;
  SJ.ELEMENTS = D.ELEMENTS;
  SJ.ELEMENT_ORDER = D.ELEMENT_ORDER;
  SJ.ELEMENT_PRODUCES = D.ELEMENT_PRODUCES;
  SJ.ELEMENT_CONTROLS = D.ELEMENT_CONTROLS;
  SJ.ELEMENT_PRODUCED_BY = D.ELEMENT_PRODUCED_BY;
  SJ.ELEMENT_CONTROLLED_BY = D.ELEMENT_CONTROLLED_BY;
  SJ.HIDDEN_STEMS = D.HIDDEN_STEMS;
  SJ.BRANCH_MAIN_STEM = D.BRANCH_MAIN_STEM;
  SJ.TEN_GOD_INFO = D.TEN_GOD_INFO;
  SJ.TWELVE_STAGES_NAMES = D.TWELVE_STAGES_NAMES;
  SJ.STAGE_START_BRANCH = D.STAGE_START_BRANCH;
  SJ.YONGSHIN_ADVICE = D.YONGSHIN_ADVICE;
  SJ.GWIMUN_PAIRS = D.GWIMUN_PAIRS;
  SJ.WONJIN_PAIRS = D.WONJIN_PAIRS;
  SJ.YUKCHUNG_PAIRS = D.YUKCHUNG_PAIRS;
  SJ.YUKHAP_PAIRS = D.YUKHAP_PAIRS;
  SJ.STEM_HAP_PAIRS = D.STEM_HAP_PAIRS;
  SJ.SAMHAP_GROUPS = D.SAMHAP_GROUPS;
  SJ.ILJU_DATA = D.ILJU_DATA;

  /* ---------- 공용 수학 ---------- */
  SJ.pyr = function (x) {
    // Python3 round()와 동일한 half-to-even
    const f = Math.floor(x);
    const diff = x - f;
    if (Math.abs(diff - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1;
    return Math.round(x);
  };
  SJ.round1 = (x) => Math.round(x * 10) / 10;
  SJ.pk = (a, b) => (a <= b ? a + "-" + b : b + "-" + a);
  SJ.clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  SJ.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  SJ.sample = function (arr, n) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a.slice(0, n);
  };
  SJ.uniq = (arr) => Array.from(new Set(arr));
  SJ.countBy = function (arr) {
    const m = {};
    arr.forEach((v) => (m[v] = (m[v] || 0) + 1));
    return m;
  };

  /* ---------- 날짜(모두 KST 벽시계를 UTC 필드에 담아 사용) ---------- */
  SJ.mk = (y, mo, d, h, mi) => new Date(Date.UTC(y, mo - 1, d, h || 0, mi || 0));
  SJ.addDays = (dt, n) => new Date(dt.getTime() + n * 86400000);
  SJ.addHours = (dt, n) => new Date(dt.getTime() + n * 3600000);
  SJ.fmtDate = (dt) =>
    dt.getUTCFullYear() + "-" + String(dt.getUTCMonth() + 1).padStart(2, "0") + "-" + String(dt.getUTCDate()).padStart(2, "0");
  SJ.fmtTime = (h, m) => String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
  // 오늘(KST) 정보
  SJ.todayKST = function () {
    const t = new Date(Date.now() + 9 * 3600000);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), dt: new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())) };
  };
  SJ.dayNumber = (dt) => Math.floor(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()) / 86400000);

  /* ---------- 음양력 ---------- */
  const LUNAR_INFO = D.LUNAR_INFO;
  const BASE_DAYNUM = SJ.dayNumber(new Date(Date.UTC(1900, 0, 31)));

  function leapMonth(y) { return LUNAR_INFO[y - 1900] & 0xf; }
  function leapDays(y) { return leapMonth(y) ? (LUNAR_INFO[y - 1900] & 0x10000 ? 30 : 29) : 0; }
  function monthDays(y, m) { return LUNAR_INFO[y - 1900] & (0x10000 >> m) ? 30 : 29; }
  function yearDays(y) {
    let total = 348;
    const info = LUNAR_INFO[y - 1900];
    let mask = 0x8000;
    while (mask > 0x8) {
      if (info & mask) total += 1;
      mask >>= 1;
    }
    return total + leapDays(y);
  }
  SJ.leapMonth = leapMonth;
  SJ.leapDays = leapDays;

  SJ.solarToLunar = function (sy, sm, sd) {
    const dayNum = Math.floor(Date.UTC(sy, sm - 1, sd) / 86400000);
    let offset = dayNum - BASE_DAYNUM;
    if (offset < 0) return [sy, sm, sd, false];
    let ly = 1900;
    while (ly < 2100) {
      const yd = yearDays(ly);
      if (offset < yd) break;
      offset -= yd;
      ly += 1;
    }
    const lmLeap = leapMonth(ly);
    let isLeap = false;
    let lm = 1;
    while (lm <= 12) {
      let md;
      if (lmLeap > 0 && lm === lmLeap + 1 && !isLeap) {
        lm -= 1;
        isLeap = true;
        md = leapDays(ly);
      } else {
        md = monthDays(ly, lm);
      }
      if (offset < md) break;
      offset -= md;
      if (isLeap && lm === lmLeap) isLeap = false;
      lm += 1;
    }
    return [ly, lm, offset + 1, isLeap];
  };

  SJ.lunarToSolar = function (ly, lm, ld, isLeap) {
    if (!(ly >= 1900 && ly <= 2099)) throw new Error("지원 연도 범위는 1900~2099년입니다.");
    if (!(lm >= 1 && lm <= 12)) throw new Error("음력 월은 1~12 사이여야 합니다.");
    const lmLeap = leapMonth(ly);
    if (isLeap && lmLeap !== lm) throw new Error(ly + "년에는 윤" + lm + "월이 존재하지 않습니다.");
    const maxD = isLeap ? leapDays(ly) : monthDays(ly, lm);
    if (!(ld >= 1 && ld <= maxD)) throw new Error("해당 음력 월의 일자는 1~" + maxD + "일입니다.");
    let offset = 0;
    for (let y = 1900; y < ly; y++) offset += yearDays(y);
    for (let m = 1; m < lm; m++) {
      offset += monthDays(ly, m);
      if (lmLeap === m) offset += leapDays(ly);
    }
    if (isLeap) offset += monthDays(ly, lm);
    offset += ld - 1;
    const res = new Date((BASE_DAYNUM + offset) * 86400000);
    return [res.getUTCFullYear(), res.getUTCMonth() + 1, res.getUTCDate()];
  };

  /* ---------- 십신/12운성/공망 ---------- */
  SJ.getTenGod = function (dayStemIdx, targetStemIdx) {
    const dm = STEMS[dayStemIdx], tg = STEMS[targetStemIdx];
    const same = dm.yinyang === tg.yinyang;
    const a = dm.element, b = tg.element;
    if (a === b) return same ? "비견" : "겁재";
    if (SJ.ELEMENT_PRODUCES[a] === b) return same ? "식신" : "상관";
    if (SJ.ELEMENT_CONTROLS[a] === b) return same ? "편재" : "정재";
    if (SJ.ELEMENT_CONTROLLED_BY[a] === b) return same ? "편관" : "정관";
    if (SJ.ELEMENT_PRODUCED_BY[a] === b) return same ? "편인" : "정인";
    return "비견";
  };
  SJ.getTwelveStage = function (dayStemIdx, branchIdx) {
    const [startB, dir] = SJ.STAGE_START_BRANCH[String(dayStemIdx)];
    let offset = ((branchIdx - startB) * dir) % 12;
    if (offset < 0) offset += 12;
    return SJ.TWELVE_STAGES_NAMES[offset];
  };
  SJ.getGongmang = function (dayStemIdx, dayBranchIdx) {
    const xunStart = ((dayBranchIdx - dayStemIdx) % 12 + 12) % 12;
    return [(xunStart - 2 + 12) % 12, (xunStart - 1 + 12) % 12];
  };
  SJ.getDayGanji = function (dt) {
    const anchor = Math.floor(Date.UTC(2000, 0, 1) / 86400000);
    const idx = ((SJ.dayNumber(dt) - anchor + 54) % 60 + 60) % 60;
    return [idx % 10, idx % 12];
  };
})();
