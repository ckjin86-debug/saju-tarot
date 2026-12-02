/* 신묘(神妙) 토속 귀신사주 · 신당 직답 Q&A 엔진 */
(function () {
  const SJ = window.SJ;
  const D = SJ.D;
  const STEMS = SJ.STEMS, BRANCHES = SJ.BRANCHES, ELEMENTS = SJ.ELEMENTS;

  const CATEGORY_KEYWORDS = D.CATEGORY_KEYWORDS;

  function detectCategory(question, explicit) {
    if (explicit && explicit !== "auto") return explicit;
    const q = (question || "").trim();
    const cats = Object.keys(CATEGORY_KEYWORDS);
    for (let i = 0; i < cats.length; i++) {
      if (CATEGORY_KEYWORDS[cats[i]].some((k) => q.indexOf(k) >= 0)) return cats[i];
    }
    return "general";
  }
  SJ.detectCategory = detectCategory;

  function currentDaeunText(saju) {
    const cycles = (saju.daeun && saju.daeun.cycles) || [];
    const cur = cycles.find((c) => c.is_current);
    if (!cur) return "현재 인생의 전환 대운을 지나는 구간";
    return "대운인 **" + cur.kr + "(" + cur.hj + ") 대운 (" + cur.start_age + "~" + cur.end_age + "세 · " + cur.stem_ten_god + "/" + cur.branch_ten_god + " 흐름)**";
  }

  function followups(category, saju) {
    const base = {
      money: ["그럼 내 사주에서 돈 새는 구멍을 당장 막으려면 뭘 끊어야 해?", "주식·부동산·사업 중에 나한테 제일 승률 높은 건 뭐야?", "올해 안에 목돈이나 횡재수가 들어올 만한 달은 언제야?"],
      career: ["지금 직장 상사나 동료 중에 나를 깎아먹는 사람 대처법은?", "이직이나 독립을 한다면 정확히 몇 월에 움직이는 게 제일 유리해?", "내 사주 무기로 연봉/수익을 2배 올릴 포지션은 어디야?"],
      love: ["그 사람이 나한테 진짜 원하는 게 뭔지 뼈 때리게 말해줘", "내가 먼저 연락하면 역효과일까, 아니면 지금이 찬스일까?", "올해~내년 중에 결혼이나 진짜 평생 인연이 들어올 타이밍은?"],
      contract: ["계약서 쓸 때 내가 제일 많이 놓치는 독소 조항이나 함정은?", "이사나 매매를 한다면 어느 방위가 나한테 돈복을 불러와?", "지금 거래 상대방이 믿을 만한 사람인지 타로로 더 파헤쳐줘"],
      ghost: ["요즘 유독 피곤하고 예민한데, 오늘 밤 바로 할 수 있는 정화 루틴은?", "내 귀신사주 촉이 제일 잘 맞는 시간대와 활용법은 뭐야?", "올해 삼재나 액운을 돈과 성과로 뒤집는 개운법 알려줘"],
    };
    return base[category] || ["지금 이 상황에서 내가 절대 하면 안 되는 최악의 실수는 뭐야?", "이 문제가 완전히 해결되는 정확한 시기는 몇 년 몇 월이야?", "내 사주에서 지금 제일 먼저 써먹어야 할 숨은 무기가 뭐야?"];
  }

  /* ================= 4대 토속 점사 ================= */
  SJ.generateTosokReading = function (saju, theme) {
    theme = theme || "guija";
    const name = saju.profile.name, dm = saju.day_master, el = saju.elements, gw = saju.gwishin;
    const gk = saju.gyeokguk, domTg = saju.dominant_ten_god, inter = saju.interactions;
    const ysEl = el.yongshin.element, ysName = el.yongshin.name, hsName = el.heesin.name, gsName = el.gishin.name;
    const ysAdv = el.yongshin.advice;
    const missingTxt = el.missing_elements.length ? el.missing_elements.join(", ") : "뚜렷한 결핍 없음";
    const excessTxt = el.excess_elements.length ? el.excess_elements.join(", ") : "치우침 없이 고른 편";
    const shinsalNames = gw.shinsals.map((s) => s.name.split("(")[0]);
    const has = (kw) => shinsalNames.some((n) => n.indexOf(kw) >= 0);
    const hasGwimun = has("귀문"), hasDohwa = has("도화") || has("홍염"), hasBaekho = has("백호") || has("괴강"), hasCheoneul = has("천을"), hasYeokma = has("역마");
    const luck26 = saju.period_luck.year_2026, luck27 = saju.period_luck.year_2027;
    const daeunTxt = currentDaeunText(saju);
    const chungNote = inter.yukchungs.length
      ? "게다가 원국에 " + inter.yukchungs.join(", ") + "이 걸려 있어서, 한 곳에 오래 고여 있으면 오히려 스트레스가 터지고 환경 변화를 줄 때 운이 확 뚫리는 구조여."
      : "원국 지지에 큰 충돌이 없어 한 번 자리를 잡으면 묵직하게 내공을 쌓아 올리는 안정형 구조여.";
    const blunt = (saju.master_pro && saju.master_pro.blunt) || null;
    const bluntLine = blunt ? "할미가 팩트만 말한다. " + (blunt.headline || "").replace("솔직히 말한다. ", "") + " " + (blunt.truths[0] ? blunt.truths[0].fact : "") : "";

    if (theme === "guija") {
      const score = gw.gwishin_score;
      const verdict = score >= 60
        ? "「" + dm.ilju_kr + "일주 · 영적 감응 " + score + "점」 니는 남들 못 보는 속내와 기회를 먼저 꿰뚫어 보는 고감도 안테나 팔자라!"
        : "「" + dm.ilju_kr + "일주 · 영적 감응 " + score + "점」 잡기(雜氣)도 못 건드리는 단단한 현실 뚝심 팔자라!";
      const signalStr = hasGwimun ? "귀문관살의 영적 통로가 열려 있고" : domTg.name + "(" + domTg.info.title + ") 기운이 강하게 자리 잡아서";
      const sections = [
        {
          hanja: "鬼", title: "니 사주에 낀 기운과 현대적 멘탈 패턴",
          lines: [
            "어이구 " + name + "아, 할미가 니 팔자 여덟 글자를 딱 펼쳐놓고 보니 숨길 게 하나도 없구먼.",
            "니는 **" + dm.ilju_kr + "(" + dm.ilju_hj + ") 일주**, 한마디로 「" + dm.ilju_title + "」 형국에 격국은 **" + gk.name + "** 구조를 타고났어. " + dm.ilju_core,
            "원국에 " + signalStr + ", 회의실이나 모임에 들어가면 말 안 해도 '아, 저 사람 지금 기분 안 좋네 / 저 제안은 껍데기네' 하고 3초 만에 공기를 읽어버리지 않나?",
            "현대적으로 풀면 귀신이 붙은 게 아니라 **뇌의 위험 감지 레이더가 일반인보다 훨씬 예민한 상태**여. " + chungNote,
            bluntLine,
            "다만 밤 11시 넘어서까지 스마트폰 붙잡고 과거 일이나 미래 걱정을 곱씹으면, 그 좋은 촉이 '불안·불면·번아웃'으로 뒤집혀 버리니 밤 시간 멘탈 경계선이 제일 중요하다.",
          ],
          highlight: "감지된 특수 기운: " + (shinsalNames.slice(0, 5).join(", ") || "담백한 안정 기운") + " · 영적 감응도 " + score + "점 (" + gw.archetype + ")",
        },
        {
          hanja: "欲", title: "지금 잡아야 할 진짜 기회 vs 버려야 할 허상",
          lines: [
            "니 사주는 **" + el.strength_label + "** (부족 오행: " + missingTxt + " / 강한 오행: " + excessTxt + ") 구조여. " + el.strength_desc,
            "지금은 " + daeunTxt + "을 지나고 있어서, 예전 방식 그대로 버티기보다 판을 한 단계 업그레이드하고 싶은 욕구가 슬슬 올라오고 있을 거다.",
            "제일 조심해야 할 허상은 **" + gsName + "** 기운이 과열될 때야 — 감정적으로 조급해져서 '남들 다 하니까 나도 빨리 해야지' 하고 뛰어드는 순간 꼭 발목 잡힌다.",
            "반대로 니 운을 확 열어젖히는 진짜 열쇠는 **" + ysName + "**과 **" + hsName + "**이야. " + ysAdv.summary + " " + el.johu_note,
          ],
          highlight: "개운 핵심 키: " + ysName + " · 행운색 [" + ysAdv.lucky_colors.slice(0, 2).join(", ") + "] · 숫자 [" + ysAdv.lucky_numbers + "]",
        },
        {
          hanja: "情", title: "니 인연의 민낯 — 귀인과 에너지 뱀파이어 구별법",
          lines: [
            "인간관계와 연애에선 **" + dm.ilju_love + "**",
            "니는 겉으로 쿨한 척해도 한 번 내 사람이라고 선 안에 들이면 엄청 챙기는 스타일이여. 문제는 그걸 당연하게 여기는 '에너지 뱀파이어'한테 기를 잘 빨린다는 거지.",
            hasCheoneul ? "천을귀인이 원국에 버티고 있어서, 진짜 막다른 골목에 몰릴 때마다 뜻밖의 귀인이 손을 내밀어 주는 천운이 따라다닌다." : "수십 명의 얕은 인맥보다, 니 성향과 실력을 제대로 알아봐 주는 핵심 귀인 2~3명한테 집중하는 게 인생을 바꾼다.",
            "앞으로 사람 볼 땐 말 잘하는 사람 말고, **약속 시간·돈 문제·감정 기복이 일정한 사람**만 옆에 둬라. 첫 만남에서 쎄한 촉이 오면 100% 맞으니 억지로 끌고 가지 마라.",
          ],
          highlight: hasDohwa ? "도화·홍염의 매력이 살아있어 가만히 있어도 시선을 끄는 스타성이 크다. 단, 고르는 눈이 없으면 그게 곧 구설수다." : "넓은 사교보다 깊은 신뢰 관계에서 인생의 큰 기회가 열린다.",
        },
        {
          hanja: "財", title: "니 돈그릇의 크기와 2026~2027 재물 흐름",
          lines: [
            "재물 그릇을 보면 **" + dm.ilju_wealth + "**",
            "특히 " + domTg.name + " 성향(" + domTg.info.strength + ")을 현대 시장에 맞게 쓰면 수익이 확 커지는데, 반대로 " + domTg.info.caution + " 패턴이 나올 때 돈이 새어 나간다.",
            "올해 **2026 병오년은 " + luck26.score + "점**(" + luck26.stem_ten_god + "/" + luck26.branch_ten_god + ") — " + luck26.notes[0],
            "내년 **2027 정미년은 " + luck27.score + "점**(" + luck27.stem_ten_god + "/" + luck27.branch_ten_god + ") — " + luck27.notes[0],
            "현대적으로 돈이 제일 잘 붙는 필드는 **" + ysAdv.career + "** 쪽이니, 본업이든 부업·투자든 이 결을 타는 게 승률이 가장 높다.",
          ],
          highlight: "재물 상승 필드: " + ysAdv.career,
        },
        {
          hanja: "運", title: "할미의 현대식 개운 처방전 (오늘부터 바로 실행)",
          lines: [
            "1) **멘탈·촉 승화법**: " + gw.remedy,
            "2) **생활 개운 루틴**: " + ysAdv.lifestyle + " — 미신처럼 보이지만 니 사주에 부족한 " + ysName + " 에너지를 몸과 환경에 채우는 가장 현실적인 방법이여.",
            "3) **시기 리스크 체크**: " + gw.samjae_2026,
            "4) **결정 룰**: 앞으로 중요한 돈·사람 결정을 할 땐 밤에 결정하지 말고, 다음 날 아침 맑은 정신에 메모를 다시 보고 최종 사인해라. 그것만 지켜도 손해의 80%가 사라진다!",
          ],
          highlight: "니 팔자는 남 눈치 보며 작게 살 그릇이 아니다. 예리한 촉을 현실 전략으로 바꿔 판을 키워라!",
        },
      ];
      sections.forEach((sec) => { sec.lines = sec.lines.filter((x) => !!x); });
      return {
        theme: "guija", persona: "청송 귀자 할매", persona_tag: "귀신사주 · 심층 현대 직설점사",
        verdict_signal: luck26.score >= 72 ? "GO" : luck26.score >= 58 ? "WAIT" : "STOP",
        headline: verdict, sections,
      };
    }

    if (theme === "donbok") {
      const animal = D.DONBOK_ANIMALS[ysEl];
      const animalName = animal[0], animalDesc = animal[1];
      const isEntrepreneur = hasBaekho || hasYeokma || ["편재", "상관", "비견", "겁재"].indexOf(domTg.name) >= 0;
      const workFit = isEntrepreneur
        ? "솔직히 말할게. 니는 남이 짜놓은 틀 안에서 단순 반복 업무만 하면 3년 안에 번아웃 와서 때려치울 팔자야. 본업을 발판 삼되 **내 이름 걸고 하는 사업, 프리랜서, 콘텐츠, 투자·트레이딩, 혹은 성과급·인센티브가 확실한 포지션**으로 가야 돈그릇이 3배 커진다."
        : "니는 무턱대고 퇴사해서 올인 창업하는 것보다, **탄탄한 전문직·직장·고정 현금흐름을 방패로 깔아두고 그 위에 부동산·우량주·자동화 부업을 얹는 '투트랙 전략'**이 제일 빠르고 안전하게 10억 만드는 코스야.";
      const investFit = ["편재", "상관", "편관", "겁재", "편인"].indexOf(domTg.name) >= 0
        ? "투자 성향은 **흐름을 읽는 스윙·주도 섹터 집중형**이 잘 맞아. 다만 감이 좋다고 레버리지 몰빵하거나 손절 라인 없이 버티면 한 번에 크게 털리니, '분할 매수 + 기계적 손절/익절 룰'만 세우면 남들보다 수익률이 훨씬 높아."
        : "변동성 큰 잡코인이나 급등주 단타는 니 멘탈과 재물운을 갉아먹는 독이야. **우량 자산 적립, 배당·현금흐름형 자산, 실물·부동산, 확실한 데이터 기반 중장기 투자**로 가면 시간의 복리가 니 편이 된다.";
      const sections = [
        {
          hanja: "獸", title: "니 돈복 동물: 「" + animalName + "」",
          lines: [
            "어디 보자… " + name + ", 니 사주 돈줄과 " + daeunTxt + "을 같이 펼쳐보니 아주 흥미로운 그림이 나와.",
            "니 돈복은 한마디로 **" + animalDesc + "**이야.",
            "원국 격국이 **" + gk.name + "**이고 제일 강한 무기가 **" + domTg.name + "(" + domTg.info.strength + ")**인데, 이 조합은 머릿속 시뮬레이션만 돌리다 끝나면 평생 남 좋은 일만 시켜줘.",
            "내가 니 같은 팔자 가진 사람들 40년간 봐왔는데, **완벽하게 준비하려다 놓치는 돈이 제일 커.** 70%만 준비됐을 때 시장에 작게 던져서 숫자(피드백)를 확인하는 순간부터 돈이 붙기 시작해.",
            blunt && blunt.truths[0] ? "팩트로 말하면: " + blunt.truths[0].title + ". " + blunt.truths[0].fact : "",
          ].filter(Boolean),
          highlight: "핵심 돈줄 오행: " + ysName + " · 강점 무기: " + domTg.name + " (" + domTg.info.strength + ")",
        },
        {
          hanja: "業", title: "직장 vs 사업 vs 프리랜서 — 내 돈그릇에 딱 맞는 수익 모델",
          lines: [
            workFit,
            "일주(" + dm.ilju_kr + ") 재물 특성: " + dm.ilju_wealth,
            "특히 현대 시장에서 니 사주 용신(" + ysName + ")과 가장 잘 맞는 고수익 필드는 **" + ysAdv.career + "** 쪽이야. 여기서 니 감각을 쓰면 남들 3년 걸릴 걸 1년 만에 따라잡는다.",
          ],
          highlight: "최적 커리어/수익 필드: " + ysAdv.career,
        },
        {
          hanja: "投", title: "주식 · 코인 · 부동산 · 재테크 실전 궁합",
          lines: [
            investFit,
            "올해 **2026 병오년(" + luck26.score + "점)**은 " + luck26.notes[0],
            "내년 **2027 정미년(" + luck27.score + "점)**은 " + luck27.notes[0],
            "특히 기신인 **" + gsName + "** 기운이 몰리는 날엔 괜히 FOMO(나만 놓칠 것 같은 불안)가 올라와서 고점에 물리기 쉬우니, 매수 버튼 누르기 전 딱 10분만 자리에서 일어나 물 한 잔 마시고 다시 봐.",
          ],
          highlight: "재물 에너지 흐름: 2026년 " + luck26.score + "점 → 2027년 " + luck27.score + "점",
        },
        {
          hanja: "穴", title: "돈이 자꾸 새는 구멍 & 오늘 당장 바꿀 부자 루틴 3가지",
          lines: [
            "1) **가장 큰 누수 구멍**: " + domTg.info.caution + ". 특히 지인 추천 종목, 계약서 대충 보고 들어가는 동업, 스트레스성 충동 소비 이 3가지만 막아도 통장 잔고가 달라져.",
            "2) **개운 환경 세팅**: " + ysAdv.lifestyle + " — 행운색(" + ysAdv.lucky_colors[0] + ") 지갑/배경화면과 " + ysAdv.lucky_direction + " 방향 정리정돈이 의외로 집중력과 재무 판단력을 끌어올려.",
            "3) **이번 주 10분 미션**: 고정 지출·구독·비효율 자산 1개만 딱 잘라내고, 내 핵심 무기(기획/전문성/투자)로 추가 현금흐름 만들 아이디어 3줄만 적어봐. 돈은 움직이는 사람한테 붙어.",
          ],
          highlight: "돈은 감정으로 쫓으면 도망가고, 원칙과 시스템을 깔아놓으면 제 발로 굴러 들어온다!",
        },
      ];
      return {
        theme: "donbok", persona: "속리산 금복스님", persona_tag: "돈복사주 · 현대 실전 재물 멘토",
        verdict_signal: luck26.score >= 70 ? "GO" : "WAIT",
        headline: "「" + animalName + "」 " + (workFit.indexOf(".") >= 0 ? workFit.split(".")[1].trim() : workFit),
        sections,
      };
    }

    if (theme === "yeonbun") {
      const bestEl = ELEMENTS[ysEl].name, toxicEl = ELEMENTS[el.gishin.element].name;
      const sections = [
        {
          hanja: "緣", title: "그대의 타고난 연애 원형과 숨겨진 속마음",
          lines: [
            "그대(" + name + ")의 붉은 인연의 실을 가만히 들여다보니, 남들은 모르는 섬세한 결이 아주 선명하오.",
            dm.ilju_kr + "(" + dm.ilju_hj + ") 일주의 연애 본성은 **" + dm.ilju_love + "**",
            "겉으로는 쿨하고 독립적인 척 웃고 있어도, 속으로는 '이 사람이 진짜 내 편이고 나를 존중해 주는가?'를 카톡 답장 텀이나 사소한 말투 하나로도 예민하게 체크하는 구석이 있구려.",
            "원국에 " + domTg.name + " 기질이 강해서, 상대가 그대의 기준선이나 자존심을 건드리면 겉으로 티를 안 내도 마음속 셔터를 조용히 내려버리는 패턴이 반복되기 쉽소.",
          ],
          highlight: hasDohwa ? "도화·홍염의 매력이 짙어 가만히 있어도 이성의 시선을 끄는 흡입력이 강하오. 단, 그 매력이 사람을 고르는 능력까지 보장하진 않소." : "가벼운 만남보다 가치관과 대화가 깊게 통하는 '내 편'을 찾는 진중형 인연이오.",
        },
        {
          hanja: "合", title: "그대의 운과 일상을 함께 살려주는 1순위 찰떡 인연",
          lines: [
            "그대에게 꼭 맞는 1순위 인연은 원국에 부족한 **" + bestEl + "** 기운을 자연스럽게 품은 사람이오.",
            "현대적 특징으로 말하자면 — 감정 기복이 널뛰지 않고, 그대가 일이나 고민으로 지쳤을 때 해결책을 강요하기보다 묵직하게 옆을 지켜주며 현실 감각까지 갖춘 사람과 만나면 **연애도 편해지고 돈복까지 같이 터지오.**",
            "특히 그대와 유머 코드가 맞고, 서로의 개인 시간과 커리어를 존중해 주는 '건강한 거리감'을 가진 상대가 결혼·장기 인연으로 이어질 확률이 가장 높소.",
          ],
          highlight: "최고의 귀인 인연 키워드: " + bestEl + " 기운 · 정서 안정형 · 서로의 성장을 밀어주는 파트너",
        },
        {
          hanja: "毒", title: "절대 피해야 할 독(毒) 같은 인연과 반복 함정",
          lines: [
            "반대로 그대의 기신인 **" + toxicEl + "** 기운을 자극하는 상대 — 예를 들어 말만 화려하고 책임감이 없거나, 밀당으로 그대의 불안을 조종하려는 사람, 사사건건 자존심 싸움을 거는 상대는 인연이 아니라 액운이오.",
            "초반엔 자극적이고 강렬하게 끌릴 수 있으나, 3개월만 지나면 그대의 자존감과 일의 집중력까지 갉아먹게 되오.",
            "만약 어떤 사람을 만나면서 '내가 점점 작아지고 눈치를 보게 된다'는 느낌이 들면, 그건 사랑이 아니라 지금 당장 끊어내야 할 경고등이오.",
          ],
          highlight: "내 마음을 계속 불안하게 만드는 사람은 천생연분이 아니라 스쳐 지나갈 시험지일 뿐이오.",
        },
        {
          hanja: "時", title: "2026~2027 인연·연락·관계 전환 타이밍",
          lines: [
            "지금 지나는 " + daeunTxt + "과 맞물려, **2026 병오년(" + luck26.score + "점)**은 " + luck26.stem_ten_god + "·" + luck26.branch_ten_god + " 기운이 들어와 새로운 만남이나 관계의 속도감이 확 빨라지는 해요.",
            "**2027 정미년(" + luck27.score + "점)**은 " + luck27.stem_ten_god + "·" + luck27.branch_ten_god + " 흐름으로, 애매했던 썸·불안한 관계는 깔끔히 정리되고 진짜 내 사람과 안정적으로 자리를 잡는 해가 될 것이오.",
            "특정 상대와의 5대 현대 궁합(소통·속궁합·재물·화해법)이 궁금하면 **[💞 사주 궁합]** 탭에서 두 사람 생년월일을 바로 대조해 보시오.",
          ],
          highlight: "상대의 지금 속마음은 [🕯️ 신당 직답 Q&A]나 [🃏 속마음 타로 5장]으로 바로 확인 가능하오.",
        },
      ];
      return {
        theme: "yeonbun", persona: "단천 박수무당 박연", persona_tag: "연분사주 · 현대 인연·관계 심층풀이",
        verdict_signal: hasDohwa || luck26.score >= 70 ? "GO" : "WAIT",
        headline: "그대의 붉은 실은 「" + bestEl + " 기운의 정서 안정형 귀인」을 향해 뻗어 있소.",
        sections,
      };
    }

    /* 2027 정미년 신년예언 */
    const coreMock = { day_stem: saju.pillars[1].stem_idx, day_branch: saju.pillars[1].branch_idx };
    const monthly = D.MONTHS_2027.map(([mNum, mLabel, ms, mb]) => {
      const ml = SJ.analyzePeriodLuck(coreMock, el, ms, mb, mLabel);
      return { month: mNum, label: mLabel, score: ml.score, note: ml.notes[0], kr: ml.kr };
    });
    const best = monthly.slice().sort((a, b) => b.score - a.score).slice(0, 3);
    const worst = monthly.slice().sort((a, b) => a.score - b.score).slice(0, 2);
    const sections = [
      {
        hanja: "去", title: "지나가는 2026 병오(丙午)년 총정리 (" + luck26.score + "점)",
        lines: [
          "2026년 병오년은 " + luck26.stem_ten_god + "·" + luck26.branch_ten_god + "의 뜨거운 불 기운이 몰아치며 생각도 많고 변화도 컸던 해여.",
          luck26.notes[0],
          "올해 끝내지 못한 미련이나 비효율적인 인간관계·습관은 2026년 안에 털어내고 넘어가야 2027년 새 복이 제대로 들어앉는다.",
        ],
        highlight: "2026년은 씨앗을 고르고 잡초를 뽑는 해, 2027년은 진짜 열매를 수확하는 해!",
      },
      {
        hanja: "來", title: "다가오는 2027 정미(丁未)년 대예언 (" + luck27.score + "점)",
        lines: [
          "2027년 정미년은 뜨거운 불(정화)이 단단한 흙(미토)으로 굳어져 **말뿐이던 계획이 실제 돈·직위·자산으로 손에 잡히는 해**여.",
          daeunTxt + "과 맞물려 " + luck27.notes[0],
          "특히 니 사주의 개운 열쇠인 **" + ysName + "** 기운이 강해지는 달에 이직·계약·투자·프로젝트 론칭 같은 승부수를 띄우면 한 해 농사가 확 달라진다!",
        ],
        highlight: "2027년 핵심 테마: " + luck27.stem_ten_god + " · " + luck27.branch_ten_god + " (총운 " + luck27.score + "점)",
      },
      {
        hanja: "吉", title: "2027년 제일 크게 터지는 황금 달 TOP 3 (승부 타이밍)",
        lines: best.map((m) => "🌟 **" + m.label + " (" + m.score + "점)** — " + m.note + " 이 달엔 망설이지 말고 제안·계약·도전을 먼저 치고 나가라!"),
        highlight: "최고의 승부 달: " + best.map((m) => m.label.split(" ")[1]).join(", "),
      },
      {
        hanja: "戒", title: "2027년 돈·계약·구설 조심할 달 TOP 2 (수비 구간)",
        lines: worst.map((m) => "⚠️ **" + m.label + " (" + m.score + "점)** — 무리한 투자·감정적 퇴사/이별·보증이나 급한 계약서 사인은 무조건 다음 달로 미뤄라. 수비만 잘해도 돈 번다."),
        highlight: "조심할 두 달만 무사히 넘기면 2027년 전체 판은 완벽하게 니 편이다!",
      },
    ];
    return {
      theme: "newyear_2027", persona: "청송 귀자 할매 (豫言)", persona_tag: "2027 정미년 심층 신년예언",
      verdict_signal: luck27.score >= 74 ? "GO" : luck27.score >= 58 ? "WAIT" : "STOP",
      headline: "2027 정미년 총운 " + luck27.score + "점! " + best.slice(0, 2).map((m) => m.label.split(" ")[1]).join(", ") + "에 가장 큰 기회가 터진다!",
      sections, monthly_2027: monthly,
    };
  };

  /* ================= 36개월 타이밍 레이더 ================= */
  SJ.computeTimingRadar = function (saju, category) {
    category = category || "money";
    const dayStem = saju.pillars[1].stem_idx, dayBranch = saju.pillars[1].branch_idx;
    const el = saju.elements;
    const ysEl = el.yongshin.element, hsEl = el.heesin.element, gsEl = el.gishin.element;
    const catTgs = {
      money: ["편재", "정재", "식신", "상관"], career: ["정관", "편관", "정인", "식신"],
      love: ["정재", "편재", "정관", "편관", "식신"], contract: ["정인", "편인", "정재", "정관"],
      ghost: ["정인", "식신", "비견"], general: ["정재", "편재", "정관", "정인", "식신"],
    }[category] || ["정재", "편재", "정관"];

    const today = SJ.todayKST();
    const y = today.y, m = today.m;
    const scored = [];
    for (let step = 1; step <= 36; step++) {
      const tm = ((m - 1 + step) % 12) + 1;
      const ty = y + Math.floor((m - 1 + step) / 12);
      const sajuYear = tm === 1 ? ty - 1 : ty;
      const yearStem = ((sajuYear - 4) % 10 + 10) % 10;
      const mb = tm % 12;
      const off = ((mb - 2) % 12 + 12) % 12;
      const ms = ((yearStem % 5) * 2 + 2 + off) % 10;
      const sEl = STEMS[ms].element, bEl = BRANCHES[mb].element;
      const sTg = SJ.getTenGod(dayStem, ms);
      const bTg = SJ.getTenGod(dayStem, SJ.BRANCH_MAIN_STEM[String(mb)]);
      let score = 60;
      const reasons = [];
      if (sEl === ysEl) { score += 14; reasons.push("용신(" + ELEMENTS[ysEl].name + ") 천간 직격"); }
      if (bEl === ysEl) { score += 18; reasons.push("용신(" + ELEMENTS[ysEl].name + ") 지지 강력 발동"); }
      else if (sEl === hsEl || bEl === hsEl) { score += 8; reasons.push("희신(" + ELEMENTS[hsEl].name + ") 뒷받침"); }
      if (sEl === gsEl) { score -= 10; reasons.push("기신(" + ELEMENTS[gsEl].name + ") 천간 자극"); }
      if (bEl === gsEl) { score -= 12; reasons.push("기신(" + ELEMENTS[gsEl].name + ") 지지 자극"); }
      if (catTgs.indexOf(sTg) >= 0 || catTgs.indexOf(bTg) >= 0) {
        const hit = catTgs.indexOf(bTg) >= 0 ? bTg : sTg;
        score += 10;
        reasons.push(hit + " 에너지 활성화");
      }
      const key = SJ.pk(dayBranch, mb);
      if (D.YUKHAP_PAIRS[key]) { score += 10; reasons.push("일지 " + D.YUKHAP_PAIRS[key]); }
      if (D.YUKCHUNG_PAIRS[key]) { score -= 12; reasons.push("일지 " + D.YUKCHUNG_PAIRS[key] + "(변동/충돌)"); }
      score = Math.max(32, Math.min(99, score));
      scored.push({
        ym: ty + "년 " + tm + "월", year: ty, month: tm,
        ganji: STEMS[ms].kr + BRANCHES[mb].kr + "월", ten_god: sTg + "/" + bTg, score,
        reason: reasons.length ? reasons.slice(0, 3).join(" · ") : sTg + "/" + bTg + " 무난한 흐름",
      });
    }
    const best = scored.slice().sort((a, b) => b.score - a.score).slice(0, 3);
    const avoid = scored.slice().sort((a, b) => a.score - b.score).slice(0, 2);
    const birthYear = Number(saju.profile.solar_date.split("-")[0]);
    const curAge = saju.daeun.current_age;
    let bestDaeun = null, bestD = -1;
    saju.daeun.cycles.forEach((c) => {
      if (c.end_age < curAge) return;
      let ds = 60;
      if (c.stem_element === ysEl) ds += 16;
      if (c.branch_element === ysEl) ds += 22;
      if (c.stem_element === hsEl || c.branch_element === hsEl) ds += 10;
      if (catTgs.indexOf(c.stem_ten_god) >= 0 || catTgs.indexOf(c.branch_ten_god) >= 0) ds += 10;
      if (ds > bestD) {
        bestD = ds;
        const sy = birthYear + c.start_age - 1, ey = birthYear + c.end_age - 1;
        bestDaeun = { range: sy + "년 ~ " + ey + "년 (" + c.start_age + "~" + c.end_age + "세)", ganji: c.kr + "(" + c.hj + ") 대운", ten_god: c.stem_ten_god + "/" + c.branch_ten_god, score: Math.min(99, ds) };
      }
    });
    return { best_months: best, avoid_months: avoid, golden_daeun: bestDaeun };
  };

  /* ================= 신당 직답 ================= */
  SJ.answerOracleQuestion = function (opts) {
    const question = opts.question;
    const saju = opts.saju;
    const category = opts.category || "auto";
    const persona = opts.persona || "guija";
    const chatHistory = opts.chatHistory;
    const q = (question || "").trim() || "지금 나에게 가장 시급한 운의 흐름과 해야 할 선택은?";
    const cat = detectCategory(q, category);
    const tarotCat = cat === "love" ? "love" : ["money", "career", "contract"].indexOf(cat) >= 0 ? "money" : "general";
    const spreadId = ["money", "career", "contract", "ghost"].indexOf(cat) >= 0 ? "three_solution" : "three_flow";
    const tarot = SJ.interpretTarotReading({ spreadId, question: q, category: tarotCat, allowReversed: true, pickedCards: null });
    const c1 = tarot.cards[0], c2 = tarot.cards[1], c3 = tarot.cards[2];
    const domMeta = tarot.elements[tarot.dominant_element];
    const tScore = tarot.positivity_score;

    let sajuScore = 68, sajuOnly;
    if (saju) {
      const dm = saju.day_master, el = saju.elements, ysName = el.yongshin.name, gsName = el.gishin.name, ysAdv = el.yongshin.advice;
      const sToday = saju.period_luck.today.score, s26 = saju.period_luck.year_2026.score, s27 = saju.period_luck.year_2027.score;
      sajuScore = Math.round(sToday * 0.35 + s26 * 0.3 + s27 * 0.35);
      const radar = SJ.computeTimingRadar(saju, cat);
      const top1 = radar.best_months[0], top2 = radar.best_months[1], avoid1 = radar.avoid_months[0], gd = radar.golden_daeun;
      const signal = sajuScore >= 73 ? "GO" : sajuScore >= 58 ? "WAIT" : "STOP";
      const catNoun = { money: "돈과 큰 수익", career: "이직·승진·사업 성과", love: "인연·연락·관계 진전", contract: "부동산·계약·문서운", ghost: "운의 반전과 액운 해소", general: "가장 큰 기회" }[cat];
      const verdict = "사주 원국 기준, 제일 세게 터지는 달은 **" + top1.ym + "(" + top1.score + "점)**과 **" + top2.ym + "(" + top2.score + "점)** — " + catNoun + " 기준입니다.";
      const lines = [
        "내 사주(**" + dm.ilju_kr + "일주 · " + el.strength_label + " · 용신 " + ysName + "**)의 향후 36개월 월운을 쫙 돌려보니, 가장 폭발력이 큰 달은 정확히 **" + top1.ym + " (" + top1.ganji + ", " + top1.score + "점)**이야. (" + top1.reason + ")",
        "그 다음으로 치고 올라오는 찬스는 **" + top2.ym + " (" + top2.ganji + ", " + top2.score + "점)** — " + top2.reason + ". 이 두 달 전후로 승부수(투자·계약·이직·제안)를 몰아치는 게 사주상 승률이 압도적으로 높아.",
        gd ? "인생 전체 스케일로 보면 **" + gd.range + " [" + gd.ganji + ", " + gd.score + "점]** 구간이 너한테 돈과 성취가 제일 크게 몰리는 황금 대운이야." : "현재 대운에서 용신(" + ysName + ")을 쓰는 방향으로 갈수록 성과가 커져.",
        "반대로 **" + avoid1.ym + " (" + avoid1.ganji + ", " + avoid1.score + "점)**은 " + avoid1.reason + " 때문에 기신(" + gsName + ")이 발동하는 위험 달이야. 이 달엔 큰돈 베팅, 충동 퇴사, 보증/계약 사인은 무조건 피해라.",
        "현실적으로 너한테 제일 잘 맞는 승부 필드는 **" + ysAdv.career + "** 쪽이고, " + dm.ilju_wealth,
      ];
      sajuOnly = { available: true, score: sajuScore, signal, verdict, lines, best_months: radar.best_months, avoid_months: radar.avoid_months, golden_daeun: gd };
    } else {
      sajuOnly = {
        available: false, score: null, signal: "WAIT",
        verdict: "사주 생년월일이 아직 연동되지 않았습니다. [👻 토속·귀신사주] 탭에서 생년월일을 한 번만 입력하면 정확한 YYYY년 MM월 대박 타이밍까지 바로 계산됩니다!",
        lines: ["지금은 타로만으로 즉시 답변을 뽑아드렸습니다.", "[👻 토속·귀신사주] 탭에서 내 생년월일을 한 번만 분석해 두면, 향후 36개월 중 정확히 몇 년 몇 월에 돈·이직·연애가 제일 크게 터지는지까지 같이 계산해 드립니다."],
        best_months: [], avoid_months: [], golden_daeun: null,
      };
    }

    const tarotSignal = tScore >= 72 ? "GO" : tScore >= 52 ? "WAIT" : "STOP";
    const tarotVerdict = tarotSignal === "GO"
      ? "타로 단기 에너지(" + tScore + "점): **" + c3.name_kr + "(" + c3.orientation_kr + ")** — 지금 당장 흐름이 열리고 있습니다!"
      : tarotSignal === "WAIT"
        ? "타로 단기 에너지(" + tScore + "점): **" + c3.name_kr + "(" + c3.orientation_kr + ")** — 조건·변수부터 확인하고 움직이세요."
        : "타로 단기 에너지(" + tScore + "점): **" + c3.name_kr + "(" + c3.orientation_kr + ")** — 단기 역풍이 강하니 일단 멈추세요.";
    const tarotLines = [
      "1번 카드 [" + c1.position_name + "] **" + c1.name_kr + "(" + c1.orientation_kr + ")**: 지금 현실 상황은 '" + c1.keywords + "' 상태야. " + c1.meaning,
      "2번 카드 [" + c2.position_name + "] **" + c2.name_kr + "(" + c2.orientation_kr + ")**: 네가 놓치기 쉬운 숨은 변수는 '" + c2.keywords + "'라는 결이야. " + c2.meaning,
      "3번 카드 [" + c3.position_name + "] **" + c3.name_kr + "(" + c3.orientation_kr + ")**: 이대로 갔을 때 단기(1~3개월) 결론은 '" + c3.keywords + "' 쪽으로 꽂혀. " + c3.meaning,
      "타로 지배 원소는 **" + domMeta.kr + "(" + domMeta.meaning + ")**이고, " + tarot.destiny_weight,
    ];
    const tarotOnly = { score: tScore, signal: tarotSignal, verdict: tarotVerdict, lines: tarotLines };

    const combined = saju ? Math.round(tScore * 0.52 + sajuScore * 0.48) : tScore;
    const syncRate = saju ? Math.max(45, Math.min(98, 100 - Math.abs(tScore - sajuScore))) : 75;
    let signal, emoji, label, shortVerdict;
    if (combined >= 74) {
      signal = "GO"; emoji = "🟢"; label = "밀어붙여라 (GO · 청신호)";
      shortVerdict = { money: "사주·타로 쌍청신호! 지금 계획한 돈줄·투자·사업, 원칙대로 치고 들어가라.", career: "움직이면 판이 커진다! 이직·제안·프로젝트 지금 바로 실행해라.", love: "상대도 마음이 열렸다! 먼저 톡 보내거나 약속 잡으면 확 가까워진다.", contract: "문서·계약운이 깔끔하게 열렸다! 핵심 조건만 챙겨서 진행해라.", ghost: "막혔던 기운이 뚫리고 귀인이 붙는 타이밍이다! 네 첫 직관을 믿어라.", general: "운의 바람이 확실히 네 편이다! 지금 고민하는 그 선택, 실행해도 된다." }[cat];
    } else if (combined >= 55) {
      signal = "WAIT"; emoji = "🟡"; label = "조건 따지고 분할 진입 (WAIT · 황신호)";
      shortVerdict = { money: "돈이 될 판은 맞는데 단기 거품이 있다! 올인 금지, 분할·소액으로만 간 봐라.", career: "지금 당장 감정적으로 던지지 마라! 대안 카드부터 손에 쥐고 움직여라.", love: "호감은 있는데 템포가 어긋났다! 조급하게 재촉하지 말고 한 템포 여유 둬라.", contract: "겉조건은 그럴싸한데 숨은 조항이 보인다! 최소 3일 더 비교하고 사인해라.", ghost: "피로 때문에 촉이 살짝 흐려졌다! 오늘 밤 푹 자고 내일 아침에 결정해라.", general: "반은 기회고 반은 변수다! 속도만 한 박자 늦추면 훨씬 유리하게 가져간다." }[cat];
    } else {
      signal = "STOP"; emoji = "🔴"; label = "지금은 멈춰라 (STOP · 적신호)";
      shortVerdict = { money: "지금 들어가면 고점에 물린다! 현금 쥐고 사주 피크 달까지 버텨라.", career: "지금 밀어붙이면 손해 본다! 수비하면서 실탄과 경력부터 더 쌓아라.", love: "지금 먼저 매달리거나 따지면 역효과다! 잠시 거리 두고 네 일상 챙겨라.", contract: "계약·이사·큰 지출은 당장 보류해라! 더 좋은 매물·조건이 뒤에 나온다.", ghost: "멘탈과 체력이 바닥나서 판단 실수하기 딱 좋은 날이다! 무조건 쉬어라.", general: "지금은 정면 돌파할 타이밍이 아니다! 한 발 물러서서 판을 다시 짜라." }[cat];
    }

    const name = saju ? saju.profile.name : "그대";
    let syncComment;
    if (saju) {
      const top1Ym = sajuOnly.best_months[0].ym, avoid1Ym = sajuOnly.avoid_months[0].ym;
      syncComment = "사주 장기 흐름(" + sajuScore + "점)과 타로 단기 촉(" + tScore + "점)의 싱크로율이 **" + syncRate + "%**야. " +
        (syncRate >= 78 && combined >= 70
          ? "장기 판도 좋고 지금 타이밍도 딱 맞물렸어! 특히 **" + top1Ym + "**에 정점을 찍을 그림이니 지금부터 판을 깔아둬."
          : "사주상 진짜 크게 터지는 달은 **" + top1Ym + "**이고, **" + avoid1Ym + "**은 조심해야 해. 지금은 타로가 짚은 변수(" + c2.keywords + ")부터 정리하면서 피크 달을 노려라.");
    } else {
      syncComment = "현재 타로 3장 기준 긍정도는 **" + tScore + "점**이야. 사주까지 연동하면 '정확히 몇 년 몇 월에 터지는지'까지 합쳐서 보여줄게.";
    }

    const exampleMap = {
      money: "예를 들어 남들이 '이 종목 지금 안 타면 바보'라고 떠들거나 지인이 좋은 투자처 있다고 귀띔할 때, 평소 같으면 조급해서 바로 큰돈을 넣기 쉬운데 지금은 딱 반만 떼어 보고 나머지는 현금으로 쥐고 있어야 이기는 구간이야.",
      career: "예를 들어 회사에서 말도 안 되는 업무 지시나 정치질 때문에 '오늘 당장 사표 던질까?' 싶은 순간이 와도, 감정적으로 먼저 들이받지 말고 이력서·포트폴리오·면접 제안을 먼저 손에 쥐어 놓은 상태에서 협상해야 몸값이 확 올라가.",
      love: "예를 들어 상대방 카톡 답장이 평소보다 2~3시간 늦어지거나 말투가 살짝 건조할 때, '혹시 마음 식었나?' 하고 혼자 10가지 소설 쓰면서 먼저 톡 폭탄 보내면 오히려 분위기가 얼어붙어. 가볍고 담백하게 툭 던질 때 상대가 먼저 다가와.",
      contract: "예를 들어 부동산이나 사업 계약에서 '오늘 계약금 안 걸면 다른 사람이 채간다'고 재촉해도 절대 그 자리에서 사인하지 마. 하루만 집에 와서 등기부·조건·숨은 비용을 다시 훑어보면 훨씬 유리한 조건을 깎아낼 수 있어.",
      ghost: "예를 들어 새벽에 이유 없이 잠이 안 오거나 특정 사람을 만난 날 유독 어깨가 무겁고 기가 쭉 빠진다면, 그건 네 몸과 촉이 '저 상황·저 사람은 너랑 안 맞는다'고 경고등 켜는 거야. 그럴 땐 억지로 착한 척하지 말고 단호히 거리 두는 게 최고의 개운법이야.",
      general: "예를 들어 지금 눈앞에 두세 가지 할 일이 동시에 몰려 머리가 복잡할 때, 다 완벽하게 해내려고 밤새 고민하기보다 '당장 내일 결과가 나오는 제일 쉬운 1가지'부터 30분 만에 끝내 버리면 막혔던 운이 도미노처럼 풀리기 시작해.",
    };
    const example = exampleMap[cat] || exampleMap.general;
    let prevQ = "";
    if (chatHistory) {
      const userMsgs = chatHistory.filter((m) => m.role === "user").map((m) => m.text || "");
      if (userMsgs.length) prevQ = userMsgs[userMsgs.length - 1].slice(0, 45);
    }
    const bridge = prevQ ? "아까 물어본 「" + prevQ + "」 얘기에서 이어서 짚어줄게. " : "";
    let pName, talk;
    if (persona === "donbok") {
      pName = "속리산 금복스님";
      talk = [
        bridge + "딱 까놓고 말해줄게. 질문이 「" + q + "」 이거지? 어려운 사주 용어 다 빼고 현실 얘기로만 짚어줄게.",
        syncComment,
        "지금 당장 타로 끝자리에 **" + c3.name_kr + "** 카드가 떴는데, 쉽게 말하면 이거야: " + c3.meaning,
        "현실에 딱 대입해 보자. " + example,
        "딴소리 다 빼고 오늘부터 이 원칙 하나만 무조건 지켜: **" + c3.advice + "**",
      ];
    } else if (persona === "baksu") {
      pName = "단천 박수무당 박연";
      const conv = (s) => s.replace(/야\./g, "오.").replace(/어\./g, "소.");
      talk = [
        bridge + "그대가 물은 「" + q + "」에 대해 사주의 큰 물줄기와 타로의 당장 기운을 알기 쉽게 풀어주겠소.",
        conv(syncComment),
        "당장 눈앞의 결말은 **" + c3.name_kr + "**이 비추고 있구려. " + c3.meaning,
        "그대의 일상에 빗대어 말하자면 이렇소. " + conv(example),
        "그대가 지금 택해야 할 가장 현명한 수(手)는 이것이오: **" + c3.advice + "**",
      ];
    } else {
      pName = "청송 귀자 할매";
      talk = [
        bridge + "야" + (saju ? " " + name + "아" : "") + ", 「" + q + "」 이거 어차피 너 혼자 보는 거니까 할미가 어려운 말 싹 빼고 사람 말로 뼈 때리게 말해줄게.",
        syncComment,
        "지금 당장 타로 끝자리에 **" + c3.name_kr + "(" + c3.orientation_kr + ")**이 딱 앉았어. 쉽게 풀면 " + c3.meaning,
        "쉽게 예를 들어줄게. " + example,
        "할미 말 듣고 오늘부터 딱 이것만 실행해라: **" + c3.advice + "**",
      ];
    }

    const bestCase = "[" + c3.name_kr + "] 흐름을 타고 감정적 조급함을 뺀 뒤, " +
      (saju ? "사주 피크 달인 **" + sajuOnly.best_months[0].ym + "**에 맞춰 승부수를 집중하면 " : "핵심 조건부터 선점하면 ") +
      "기대 이상의 실질적 결과(수익·성사·관계 반전)를 손에 쥐게 됩니다.";
    const trapCase = "두 번째 카드 [" + c2.name_kr + "]가 경고하는 '" + c2.keywords + "' 변수를 무시하거나, " +
      (saju ? "위험 달(" + sajuOnly.avoid_months[0].ym + ")에 조급하게 올인/감정 폭발하면 " : "주변 소음에 휘둘려 즉흥 결정하면 ") +
      "안 봐도 될 손해와 후회를 떠안게 됩니다.";
    const actionSteps = [
      "1단계 (오늘 당장): " + c1.advice,
      "2단계 (리스크 차단): '" + c2.keywords + "' 변수를 1줄로 적고 최악의 경우 손절선·대안부터 확정하세요.",
      "3단계 (타이밍 승부): " + c3.advice + (saju ? " — 사주상 최고의 승부 타이밍은 **" + sajuOnly.best_months[0].ym + "**, 주의 달은 **" + sajuOnly.avoid_months[0].ym + "**입니다." : ""),
    ];
    const luckyTip = saju
      ? "오늘의 맞춤 개운: " + saju.elements.yongshin.name + " 기운 (" + saju.elements.yongshin.advice.lucky_colors[0] + ", 숫자 " + saju.elements.yongshin.advice.lucky_numbers + ") · " + saju.elements.yongshin.advice.lifestyle
      : "타로 지배 원소: " + domMeta.kr + " (" + domMeta.meaning + ")";

    return {
      question: q, category: cat, persona: pName, signal, signal_emoji: emoji, signal_label: label,
      confidence: combined, sync_rate: syncRate, short_verdict: shortVerdict,
      talk_lines: talk, best_case: bestCase, trap_case: trapCase, action_steps: actionSteps, lucky_tip: luckyTip,
      saju_linked: !!saju, saju_only: sajuOnly, tarot_only: tarotOnly, tarot,
      followups: followups(cat, saju),
    };
  };
})();
