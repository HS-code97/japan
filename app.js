/* ============ 삿포로 겨울 동화 — 앱 ============ */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const planId = window.CURRENT_PLAN || "1";
  // 쇼핑·준비물·환율은 이 폰의 공통 체크, 날짜·팀·가족 미션은 안별 저장.
  const storageKey = k => /^(day$|team$|mission:)/.test(k) ? "sp27:plan:" + planId + ":" + k : "sp27:" + k;
  const store = {
    get(k, d) { try { let v = localStorage.getItem(storageKey(k)); if (v === null && planId === "1") v = localStorage.getItem("sp27:" + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(storageKey(k), JSON.stringify(v)); } catch {} },
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const gmap = q => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
  const TYPE_LABEL = { spot: "SIGHT · 관광", food: "EAT · 식사", shop: "SHOP · 쇼핑", stay: "STAY · 숙소" };
  const SHOP_TIPS = window.SHOPPING_TIPS || { concept: [], spots: [], courses: [], nearbyMoments: [], closingSummary: [], taxRefund2026: null, coupons: [], wishlist: [] };
  const SHOP_SPOT_MAP = Object.fromEntries((SHOP_TIPS.spots || []).map(s => [s.id, { ...s, type: "shop", isShopTip: true }]));
  const getPlace = id => PLACES[id] || SHOP_SPOT_MAP[id];

  // 일정 카드의 선택지: options가 있으면 1·2번 식당, 없으면 카드 자체가 하나의 선택지
  const optsOf = it => it.options || [{ title: it.title, text: it.text, place: it.place, timetable: it.timetable }];

  // 장소가 등장하는 날짜 매핑
  const placeDays = {};
  DAYS.forEach((d, i) => d.items.forEach(it => optsOf(it).forEach(o => {
    if (!o.place) return;
    (placeDays[o.place] ||= new Set()).add(i);
  })));

  /* ---------- 눈 내리는 캔버스 ---------- */
  function snow() {
    const cv = $("#snow"), ctx = cv.getContext("2d");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W, H, flakes = [], dpr = Math.min(devicePixelRatio || 1, 2), running = true;
    function resize() {
      W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = reduce ? 0 : Math.round(Math.min(110, W * H / 9000));
      flakes = Array.from({ length: n }, () => mk(true));
    }
    function mk(any) {
      const r = Math.random() * 2.4 + .6;
      return { x: Math.random() * W, y: any ? Math.random() * H : -10, r, s: r * .35 + .25, w: Math.random() * Math.PI * 2, o: Math.random() * .5 + .35 };
    }
    function tick() {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      for (const f of flakes) {
        f.w += .01; f.y += f.s; f.x += Math.sin(f.w) * .35;
        if (f.y > H + 5) Object.assign(f, mk(false));
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fillStyle = `rgba(255,255,255,${f.o})`; ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    addEventListener("resize", resize);
    document.addEventListener("visibilitychange", () => { running = !document.hidden; if (running) tick(); });
    resize(); tick();
  }

  /* ---------- 카운트다운 ---------- */
  function countdown() {
    const el = $("#countdown"), start = new Date(TRIP.start), end = new Date(TRIP.end);
    function draw() {
      const now = new Date();
      if (now >= start && now <= end) {
        const dayIdx = todayIndex();
        el.innerHTML = `<div class="cd-msg">❄️ 지금 삿포로 여행 중! 오늘은 ${DAYS[dayIdx]?.label || ""} · ${esc(DAYS[dayIdx]?.title || "")}</div>`;
        return;
      }
      if (now > end) { el.innerHTML = `<div class="cd-msg">📸 추억 저장 완료! 다음 겨울에 또 만나요.</div>`; return; }
      let s = Math.floor((start - now) / 1000);
      const d = Math.floor(s / 86400); s %= 86400;
      const h = Math.floor(s / 3600); s %= 3600;
      const m = Math.floor(s / 60);
      el.innerHTML = [[`D-${d}`, "DAYS"], [String(h).padStart(2, "0"), "HOURS"], [String(m).padStart(2, "0"), "MIN"]]
        .map(([v, l]) => `<div class="cd-box"><b>${v}</b><span>${l}</span></div>`).join("");
    }
    draw(); setInterval(draw, 30000);
  }
  function todayIndex() {
    const t = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });
    return DAYS.findIndex(d => d.date === t);
  }

  /* ---------- 이미지 ---------- */
  function bg(el, p) {
    if (!p.img) { el.textContent = p.emoji; el.style.background = "linear-gradient(135deg,#cfe0f3,#eaf2fb)"; return; }
    const im = new Image();
    im.onload = () => { el.style.backgroundImage = `url("${p.img}")`; el.textContent = ""; };
    im.onerror = () => { el.textContent = p.emoji; el.style.background = "linear-gradient(135deg,#cfe0f3,#eaf2fb)"; };
    el.textContent = p.emoji;
    im.src = p.img;
  }
  // 화면에 들어올 때 로드
  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target); bg(e.target, PLACES[e.target.dataset.img]);
  }), { rootMargin: "300px" }) : null;
  function lazy(root) { $$("[data-img]", root).forEach(el => io ? io.observe(el) : bg(el, PLACES[el.dataset.img])); }

  /* ---------- 개요 ---------- */
  function overview() {
    $("#overview").innerHTML = `
      <h2 class="ov-title">한눈에 보는 5일</h2>
      <div class="ov-list">
        ${DAYS.map((d, i) => `
          <button class="ov-item" data-go="${i}">
            <div class="ov-date"><b>${+d.date.slice(8)}</b><small>1월 · ${d.dow}</small></div>
            <div class="ov-main"><b>${esc(d.title)}</b><span>${esc(d.subtitle)}</span></div>
            <i class="ov-dot" style="background:${d.hue};color:${d.hue}"></i>
          </button>`).join("")}
      </div>
      <button class="ov-meal-btn" id="openMealPlanBtn" type="button">
        <span>🍽️ 이번 일정 뭐 먹지? <b>1순위 식단표 한눈에 보기</b></span>
        <i aria-hidden="true">›</i>
      </button>
      <button class="ov-shop-btn" id="openGirlsShopBtn" type="button">
        <span>🎀 중2 딸들 취향저격! <b>여중생 삿포로 쇼핑 로드</b></span>
        <i aria-hidden="true">›</i>
      </button>`;
    $$(".ov-item").forEach(b => b.onclick = () => goDay(+b.dataset.go));
    const mealBtn = $("#openMealPlanBtn");
    if (mealBtn) mealBtn.onclick = () => {
      foodFilter = "plan1";
      renderFood();
      showView("food");
    };
    const shopBtn = $("#openGirlsShopBtn");
    if (shopBtn) shopBtn.onclick = () => showView("shop");
  }

  /* ---------- 일정 ---------- */
  let curDay = 0, team = store.get("team", "all");
  function daybar() {
    const ti = todayIndex();
    $("#daybar").innerHTML = DAYS.map((d, i) => `
      <button class="day-chip" role="tab" data-i="${i}">
        <b style="color:${d.hue}">${d.label}${i === ti ? '<span class="today">TODAY</span>' : ""}</b>
        <span>1/${+d.date.slice(8)}</span><small>${d.dow}</small>
      </button>`).join("");
    $$(".day-chip").forEach(b => b.onclick = () => selectDay(+b.dataset.i));
  }
  function scrollDayChipToCenter(chip, smooth = true) {
    const bar = $("#daybar");
    if (!chip || !bar) return;
    const targetLeft = chip.offsetLeft - (bar.clientWidth - chip.clientWidth) / 2;
    bar.scrollTo({ left: Math.max(0, targetLeft), behavior: smooth ? "smooth" : "auto" });
  }
  function selectDay(i) {
    curDay = i;
    $$(".day-chip").forEach(b => b.classList.toggle("active", +b.dataset.i === i));
    const activeChip = $(".day-chip.active");
    if (activeChip) scrollDayChipToCenter(activeChip, true);
    store.set("day", i);
    renderDay();
    updatePlanLinks();
  }
  function getDayScheduleTop() {
    const bar = $("#daybarWrap");
    if (!bar) return 0;
    const ov = $("#overview");
    if (ov) {
      return ov.getBoundingClientRect().bottom + window.scrollY;
    }
    let top = 0, el = bar;
    while (el) { top += el.offsetTop; el = el.offsetParent; }
    return top;
  }
  // 선택한 날의 하루 시작 일정이 고정된 날짜 막대 바로 아래에 오도록 스크롤
  function scrollToDayTop(smooth = true) {
    requestAnimationFrame(() => {
      const targetY = getDayScheduleTop();
      window.scrollTo({ top: Math.max(0, targetY), behavior: smooth ? "smooth" : "auto" });
    });
  }
  function goDay(i) { selectDay(i); scrollToDayTop(true); }
  function nowItemIndex(d, items) {
    if (todayIndex() !== DAYS.indexOf(d)) return -1;
    const hm = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit" });
    let idx = -1; items.forEach((it, k) => { if (it.time <= hm) idx = k; });
    return idx;
  }
  // 카드별 선택된 식당 번호 (날짜 탭을 오가도 유지, 새로고침하면 1번으로)
  const optSel = {};
  // 시간표 데이터 조회용 맵
  const timetableMap = {};
  const busReservationMap = {};
  function optBodyHTML(o, ttKey) {
    const p = o.place && PLACES[o.place];
    if (o.timetable && ttKey) timetableMap[ttKey] = o.timetable;
    if (o.busReservation && ttKey) busReservationMap[ttKey] = o.busReservation;
    return `
      <h4>${esc(o.title)}</h4>
      <p>${esc(o.text)}</p>
      ${o.busReservation ? `
        <button class="btn rsv-btn bus-rsv-btn" type="button" data-bus-rsv="${esc(ttKey)}">🚌 예약증 보기 (일본어 · 기사님 제시용)</button>` : ""}
      ${o.timetable ? `
        <button class="tl-jr-btn" type="button" data-tt="${esc(ttKey)}">
          <span>${esc(o.timetable.btnLabel || "🚆 JR시간")}</span>
          <span class="tl-arrow">›</span>
        </button>` : ""}
      ${p ? `
        <button class="tl-place" data-open="${o.place}">
          <div class="tl-thumb" data-img="${o.place}"></div>
          <div class="tl-place-main"><b>${esc(p.name)}</b><span>${esc(p.area || "")}</span>${p.menu ? `<br><em>${p.menu.adult ? "👨‍👩‍👧 우리 가족 맞춤 메뉴 보기" : "📝 주문 팁 보기"}</em>` : ""}</div>
          <span class="tl-arrow">›</span>
        </button>` : ""}`;
  }
  function bindOptTabs(card, d, items) {
    const key = card.dataset.key;
    const it = items.find(x => d.id + ":" + x.k === key);
    const opts = it.options;
    const tabs = $$(".opt-tab", card), wrap = $(".opt-wrap", card), body = $(".opt-body", card);
    const bindBody = () => {
      lazy(body);
      $$("[data-open]", body).forEach(b => b.onclick = () => openSheet(b.dataset.open));
      $$("[data-tt]", body).forEach(b => b.onclick = () => openTimetable(b.dataset.tt));
      $$("[data-bus-rsv]", body).forEach(b => b.onclick = () => openBusReservation(b.dataset.busRsv));
    };
    let timer;
    function select(n, focus) {
      if (n === (optSel[key] || 0)) { if (focus) tabs[n].focus(); return; }
      optSel[key] = n;
      tabs.forEach((t, i) => {
        t.classList.toggle("active", i === n);
        t.setAttribute("aria-selected", i === n);
        t.tabIndex = i === n ? 0 : -1;
      });
      body.setAttribute("aria-labelledby", tabs[n].id);
      if (focus) tabs[n].focus();
      // 가벼운 페이드 + 높이 보간
      clearTimeout(timer);
      wrap.style.height = wrap.offsetHeight + "px";
      body.classList.add("fade");
      timer = setTimeout(() => {
        body.innerHTML = optBodyHTML(opts[n], `${key}:${n}`);
        bindBody();
        wrap.style.height = body.offsetHeight + "px";
        body.classList.remove("fade");
        timer = setTimeout(() => { wrap.style.height = ""; }, 280);
      }, 130);
    }
    tabs.forEach((t, i) => {
      t.onclick = () => select(i);
      t.onkeydown = e => {
        const last = tabs.length - 1;
        const to = e.key === "ArrowRight" ? (i + 1) % tabs.length : e.key === "ArrowLeft" ? (i - 1 + tabs.length) % tabs.length
          : e.key === "Home" ? 0 : e.key === "End" ? last : -1;
        if (to < 0) return;
        e.preventDefault(); select(to, true);
      };
    });
  }

  function renderDay() {
    const d = DAYS[curDay];
    let items = d.items.map((it, k) => ({ ...it, k }));
    if (d.split) {
      if (team !== "all") items = items.filter(it => it.team === "all" || it.team === team);
      items.sort((a, b) => a.time.localeCompare(b.time) || a.k - b.k);
    }
    const nowIdx = nowItemIndex(d, items);
    const missionDone = store.get("mission:" + d.id, []);
    $("#dayPanel").innerHTML = `
      <div class="day-head" style="--hue:${d.hue}">
        <div class="dh-label">${d.label} · 1월 ${+d.date.slice(8)}일 (${d.dow})</div>
        <div class="dh-title">${esc(d.title)}</div>
        <div class="dh-sub">${esc(d.subtitle)}</div>
        <div class="dh-meta">
          <span>🌡️ ${d.temp}</span><span>🌇 일몰 ${d.sunset}</span>
          <span>🚶 체력 ${"●".repeat(d.stamina)}${"○".repeat(3 - d.stamina)}</span>
          ${d.holiday ? `<span class="dh-holiday">🎌 ${esc(d.holiday)}</span>` : ""}
        </div>
      </div>
      ${d.split ? `
        <div class="team-switch" id="teamSwitch">
          <button data-team="all">👨‍👩‍👧‍👦 전체</button>
          <button data-team="girls">🎀 소녀팀</button>
          <button data-team="boy">🎮 소년팀</button>
        </div>
        <p class="team-note">${esc((d.teamNotes && d.teamNotes[team]) || (team === "girls" ? "🎀 소녀팀: 중2 딸 3명 + 어른 5명 → 오전 삿포로역 쇼핑" : team === "boy" ? "🎮 소년팀: 초4 아들 + 어른 1명 → 포켓몬센터" : "오전엔 두 팀, 12시 반 삿포로역에서 합류해 다 같이 오타루로 가요."))}</p>` : ""}
      <div class="timeline">
        ${items.map((it, k) => {
          const opts = optsOf(it), multi = !!it.options;
          const key = d.id + ":" + it.k;
          const sel = multi ? Math.min(optSel[key] || 0, opts.length - 1) : 0;
          const badge = it.team === "girls" ? '<span class="tl-badge girls">🎀 소녀팀</span>' : it.team === "boy" ? '<span class="tl-badge boy">🎮 소년팀</span>' : "";
          return `
          <div class="tl-item">
            <div class="tl-time"><b>${it.time}</b><div class="tl-icon">${it.icon}</div></div>
            <div class="tl-card${k === nowIdx ? " now" : ""}" ${multi ? `data-key="${key}"` : ""}>
              ${multi ? `<div class="opt-row">
                <div class="opt-tabs" role="tablist" aria-label="식당 선택">
                  ${opts.map((o, n) => {
                    const nm = PLACES[o.place]?.name || o.title;
                    return `<button type="button" class="opt-tab${n === sel ? " active" : ""}" role="tab" id="ot-${key.replace(":", "-")}-${n}" aria-controls="op-${key.replace(":", "-")}" aria-selected="${n === sel}" tabindex="${n === sel ? 0 : -1}" data-n="${n}" title="${esc(nm)}" aria-label="${n + 1}번 ${esc(nm)}">${n + 1}</button>`;
                  }).join("")}
                </div>${badge}</div>` : badge}
              <div class="opt-wrap">
                <div class="opt-body"${multi ? ` role="tabpanel" id="op-${key.replace(":", "-")}" aria-labelledby="ot-${key.replace(":", "-")}-${sel}"` : ""}>${optBodyHTML(opts[sel], `${key}:${sel}`)}</div>
              </div>
            </div>
          </div>`;
        }).join("")}
      </div>
      <div class="mission">
        <h3>✨ 오늘의 가족 미션</h3>
        ${d.mission.map((m, k) => `
          <label class="check"><input type="checkbox" data-m="${k}" ${missionDone.includes(k) ? "checked" : ""}><span>${esc(m)}</span></label>`).join("")}
      </div>
      <div class="day-nav">
        <button id="prevDay" ${curDay === 0 ? "disabled" : ""}>‹ 이전 날</button>
        <button id="nextDay" ${curDay === DAYS.length - 1 ? "disabled" : ""}>다음 날 ›</button>
      </div>`;
    lazy($("#dayPanel"));
    $$("[data-open]", $("#dayPanel")).forEach(b => b.onclick = () => openSheet(b.dataset.open));
    $$("[data-tt]", $("#dayPanel")).forEach(b => b.onclick = () => openTimetable(b.dataset.tt));
    $$("[data-bus-rsv]", $("#dayPanel")).forEach(b => b.onclick = () => openBusReservation(b.dataset.busRsv));
    $$(".tl-card[data-key]", $("#dayPanel")).forEach(card => bindOptTabs(card, d, items));
    $$(".mission input").forEach(cb => cb.onchange = () => {
      const done = $$(".mission input").filter(x => x.checked).map(x => +x.dataset.m);
      store.set("mission:" + d.id, done);
      if (cb.checked) toast("미션 완료! ❄️");
    });
    if (d.split) {
      $$("#teamSwitch button").forEach(b => {
        b.classList.toggle("active", b.dataset.team === team);
        b.onclick = () => { team = b.dataset.team; store.set("team", team); renderDay(); };
      });
    }
    $("#prevDay").onclick = () => goDay(curDay - 1);
    $("#nextDay").onclick = () => goDay(curDay + 1);
  }

  /* ---------- 바텀시트 ---------- */
  const sheet = $("#sheet"), backdrop = $("#sheetBackdrop");
  let sheetOpen = false;
  function openSheet(id) {
    const p = getPlace(id); if (!p) return;
    const days = [...(placeDays[id] || [])].map(i => DAYS[i].label);
    const sheetImg = p.detailImg || p.img;
    const sheetImgNote = p.detailImg ? (p.detailImgNote || p.imgNote) : p.imgNote;
    $("#sheetBody").innerHTML = `
      <div class="sh-img${p.isShopTip ? " shop-tip-hero" : ""}" id="shImg">${sheetImgNote ? `<span class="note">${esc(sheetImgNote)}</span>` : ""}</div>
      ${p.photoCredit ? `<p class="photo-credit">${esc(p.photoCredit)}</p>` : ""}
      <div class="sh-content">
        <div class="sh-type${p.isShopTip ? " girl" : ""}">${p.isShopTip ? `GIRLS SHOPPING · ${esc(p.tierLabel || "쇼핑 스팟")}` : TYPE_LABEL[p.type]}</div>
        <h2>${esc(p.name)}</h2>
        <div class="sh-jp">${esc(p.jp)}</div>
        <div class="sh-meta">
          ${p.area ? `<span>📍 ${esc(p.area)}</span>` : ""}
          ${days.length ? `<span>🗓️ ${days.join(", ")}</span>` : ""}
          ${p.price ? `<span>💴 ${esc(p.price)}</span>` : ""}
          ${p.hours ? `<span>🕒 ${esc(p.hours)}</span>` : ""}
          ${p.stay ? `<span>⏱️ 권장 ${esc(p.stay)}</span>` : ""}
          ${p.coupon ? `<span>🎟️ ${esc(p.coupon)}</span>` : ""}
        </div>
        ${p.closingWarn ? `<div class="sh-warn-banner">⏰ ${esc(p.closingWarn)}</div>` : ""}
        ${p.access ? `<p class="sh-access">🚇 ${esc(p.access)}</p>` : ""}
        <p>${esc(p.desc)}</p>
        ${p.highlights?.length ? `<div class="sh-tags">${p.highlights.map(h => `<span>✨ ${esc(h)}</span>`).join("")}</div>` : ""}
        ${p.menu ? `<h4>${p.menu.adult ? "🍽️ 우리 가족 맞춤 메뉴" : "🍽️ 주문 팁"}</h4>${menuHTML(p)}` : ""}
        ${p.tips?.length ? `<h4>💡 알아두면 좋은 팁</h4><ul class="sh-tips">${p.tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
        ${p.reservation ? `<div class="sh-rsv-wrap"><button class="btn rsv-btn" type="button" data-rsv="${id}">🎫 예약 확인증 보기 (일본어 · 직원 제시용)</button></div>` : ""}
        ${p.taxiCard ? `<div class="sh-rsv-wrap"><button class="btn taxi-btn" type="button" data-taxi="${id}">🚕 숙소 주소 보기 (일본어 · 택시 기사님 제시용)</button></div>` : ""}
        <div class="sh-actions">
          <a class="btn dark" href="${gmap(p.q || p.jp)}" target="_blank" rel="noopener">🗺️ 구글맵 길찾기</a>
          <button class="btn light" id="shOnMap">📍 지도에서 보기</button>
        </div>
      </div>`;
    const img = $("#shImg");
    loadBgImg(img, { img: sheetImg, fallbackImg: p.img || p.fallbackImg }, () => { img.insertAdjacentText("beforeend", p.emoji); });
    $("#shOnMap").onclick = () => { closeSheet(); showView("map"); setTimeout(() => focusPlace(id), 350); };
    const shRsv = $("[data-rsv]", $("#sheetBody"));
    if (shRsv) shRsv.onclick = () => openReservation(id);
    const shTaxi = $("[data-taxi]", $("#sheetBody"));
    if (shTaxi) shTaxi.onclick = () => openTaxiCard(id);
    $("#sheetBody").scrollTop = 0;
    backdrop.hidden = false;
    requestAnimationFrame(() => { backdrop.classList.add("show"); sheet.classList.add("open"); });
    sheet.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (!sheetOpen) history.pushState({ sheet: 1 }, "");
    sheetOpen = true;
  }
  function closeSheet(fromPop) {
    if (!sheetOpen) return;
    sheetOpen = false;
    sheet.classList.remove("open"); backdrop.classList.remove("show");
    sheet.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    setTimeout(() => { backdrop.hidden = true; }, 300);
    if (!fromPop && history.state?.sheet) history.back();
  }
  addEventListener("popstate", () => closeSheet(true));
  backdrop.onclick = () => closeSheet();
  $("#sheetClose").onclick = () => closeSheet();
  // 아래로 스와이프해서 닫기
  (() => {
    let y0 = null, dy = 0;
    const body = $("#sheetBody");
    sheet.addEventListener("touchstart", e => { if (body.scrollTop <= 0) { y0 = e.touches[0].clientY; dy = 0; sheet.style.transition = "none"; } }, { passive: true });
    sheet.addEventListener("touchmove", e => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); if (dy > 0) sheet.style.transform = `translateY(${dy}px)`; }, { passive: true });
    sheet.addEventListener("touchend", () => { if (y0 === null) return; sheet.style.transition = ""; sheet.style.transform = ""; if (dy > 110) closeSheet(); y0 = null; });
  })();

  function menuHTML(p) {
    if (!p.menu.adult) return `<div class="menu-col a"><h5>📝 주문 팁</h5><ul>${p.menu.order.map(m => `<li>${esc(m)}</li>`).join("")}</ul></div>`;
    return `<div class="menu-grid">
      <div class="menu-col a"><h5>👨‍👩 어른 6명</h5><ul>${p.menu.adult.map(m => `<li>${esc(m)}</li>`).join("")}</ul></div>
      <div class="menu-col t"><h5>🎒 아이 4명 (중2·초4)</h5><ul>${p.menu.teen.map(m => `<li>${esc(m)}</li>`).join("")}</ul></div>
    </div>`;
  }

  /* ---------- 맛집 ---------- */
  const FOOD_FILTERS = [
    ["plan1", "📋 1순위 식단표"], ["all", "전체"], ["meal", "🍽️ 식사"], ["sweet", "🍰 디저트·간식"],
    ["d0", "DAY 1"], ["d1", "DAY 2"], ["d2", "DAY 3"], ["d3", "DAY 4"], ["d4", "DAY 5"],
  ];
  const SWEET = new Set(["kinotoya", "letao", "parfait", "parfaitMil", "shiawaseSweetPlus", "cafeNoymond", "parfaitSato", "airportSweets", "shiroi", "seico", "umier", "kitaichiHall"]);
  const DISH_META = {
    rikyu: { dish: "양고기 징기스칸", cat: "징기스칸", emoji: "🐑" },
    shibetsuBbq: { dish: "양고기 징기스칸", cat: "징기스칸", emoji: "🐑" },
    hassen: { dish: "시오 징기스칸", cat: "징기스칸", emoji: "🐑" },
    yukidaruma: { dish: "양고기 징기스칸", cat: "징기스칸", emoji: "🐑" },
    beergarden: { dish: "징기스칸", cat: "징기스칸", emoji: "🐑" },
    hanamaruCocono: { dish: "회전초밥", cat: "초밥", emoji: "🍣" },
    katsuissen: { dish: "회전초밥", cat: "초밥", emoji: "🍣" },
    hanamaru: { dish: "회전초밥", cat: "초밥", emoji: "🍣" },
    toriton: { dish: "회전초밥", cat: "초밥", emoji: "🍣" },
    otaruTatsumi: { dish: "오타루 초밥", cat: "초밥", emoji: "🍣" },
    kokageLounge: { dish: "오도리 뷰 카페", cat: "카페", emoji: "☕" },
    tokumitsuBisse: { dish: "핸드드립 커피", cat: "카페", emoji: "☕" },
    cafeKanon: { dish: "팬케이크 카페", cat: "카페", emoji: "🥞" },
    morihicoArt: { dish: "감성 로컬 커피", cat: "카페", emoji: "☕" },
    soraNorbesa: { dish: "삿포로 미소라멘", cat: "라멘", emoji: "🍜" },
    ajiTokeidai: { dish: "정통 미소라멘", cat: "라멘", emoji: "🍜" },
    ramenFushimi: { dish: "스미레풍 미소라멘", cat: "라멘", emoji: "🍜" },
    ramendojo: { dish: "공항 라멘 골목", cat: "라멘", emoji: "🍜" },
    ramenYokocho: { dish: "삿포로 라멘", cat: "라멘", emoji: "🍜" },
    shirakaba: { dish: "미소라멘", cat: "라멘", emoji: "🍜" },
    shikiHanamaruKitaguchi: { dish: "초밥·로바타야키", cat: "초밥", emoji: "🍣" },
    kanihonkeEkimae: { dish: "게 요리 코스", cat: "게요리", emoji: "🦀" },
    kaniya: { dish: "게 요리 코스", cat: "게요리", emoji: "🦀" },
    kaniShogun: { dish: "게 요리", cat: "게요리", emoji: "🦀" },
    kushidoriChuo: { dish: "숯불 닭꼬치·솥밥", cat: "야키토리", emoji: "🍢" },
    samuraiApia: { dish: "삿포로 스프카레", cat: "스프카레", emoji: "🍛" },
    tenmaStellar: { dish: "스프카레·카레", cat: "스프카레", emoji: "🍛" },
    garaku: { dish: "삿포로 스프카레", cat: "스프카레", emoji: "🍛" },
    treasure: { dish: "삿포로 스프카레", cat: "스프카레", emoji: "🍛" },
    umiheMinami4: { dish: "홋카이도 해산물·향토요리", cat: "해산물·이자카야", emoji: "🐟" },
    kaihe: { dish: "해산물 정식·이자카야", cat: "해산물·이자카야", emoji: "🐟" },
    ippin: { dish: "숯불 부타동", cat: "부타동", emoji: "🥩" },
    cocono: { dish: "실내 푸드홀", cat: "푸드홀", emoji: "🍽️" },
    hotelDinner: { dish: "온천 료칸 석식", cat: "료칸 석식", emoji: "🍱" },
    otaruNo1: { dish: "비어홀·양식", cat: "양식·비어홀", emoji: "🍺" },
    naruto: { dish: "반마리 닭튀김", cat: "치킨", emoji: "🍗" },
    seico: { dish: "로컬 편의점 아침", cat: "편의점", emoji: "🏪" },
    kitaichiHall: { dish: "램프 카페·디저트", cat: "카페·디저트", emoji: "☕" },
    letao: { dish: "치즈케이크 카페", cat: "카페·디저트", emoji: "🍰" },
    parfait: { dish: "삿포로 시메 파르페", cat: "시메 파르페", emoji: "🍨" },
    parfaitMil: { dish: "삿포로 시메 파르페", cat: "시메 파르페", emoji: "🍨" },
    shiawaseSweetPlus: { dish: "동화 시메 파르페", cat: "시메 파르페", emoji: "🍨" },
    cafeNoymond: { dish: "젤라토 시메 파르페", cat: "시메 파르페", emoji: "🍨" },
    parfaitSato: { dish: "시메 파르페·커피", cat: "시메 파르페", emoji: "🍨" },
    kinotoya: { dish: "치즈타르트·소프트", cat: "간식·디저트", emoji: "🍦" },
  };
  function inferMealLabel(time, title, placeId) {
    if (placeId === "__hotelBreakfast" || /조식/.test(title)) return { label: "조식", kind: "light" };
    if (/아침/.test(title)) return { label: "아침", kind: "light" };
    if (/점심/.test(title)) return { label: "점심", kind: "main" };
    if (/저녁/.test(title)) return { label: "저녁", kind: "main" };
    if (/파르페/.test(title) || placeId === "parfait") return { label: "야식·파르페", kind: "sweet" };
    if (/카페/.test(title) || placeId === "kitaichiHall" || placeId === "letao") return { label: "카페", kind: "sweet" };
    if (/간식/.test(title) || SWEET.has(placeId)) return { label: "간식", kind: "sweet" };
    const h = parseInt((time || "12").split(":")[0], 10);
    if (h < 11) return { label: "아침", kind: "light" };
    if (h < 15) return { label: "점심", kind: "main" };
    if (h < 17) return { label: "카페", kind: "sweet" };
    return { label: "저녁", kind: "main" };
  }
  function inferMealStatus(title, text, place) {
    const combined = `${title || ""} ${text || ""} ${place?.desc || ""}`;
    if (place?.reservation || /✅\s*예약\s*확정|예약\s*확정/.test(combined)) return { text: "✅ 예약확정", cls: "ok" };
    if (/⏳|예약\s*예정|예약\s*요청/.test(combined)) return { text: "⏳ 예약예정", cls: "wait" };
    if (/숙박\s*플랜\s*포함|호텔\s*조식|호텔\s*저녁/.test(combined)) return { text: "🏨 숙박포함", cls: "stay" };
    if (/발권기|번호표/.test(combined)) return { text: "🎟️ 현장발권", cls: "walk" };
    if (/예약을?\s*(권장|추천)|예약\s*가능|사전\s*예약|예약이\s*매우\s*수월/.test(combined) && !/예약\s*불가/.test(combined)) return { text: "📞 예약권장", cls: "rec" };
    if (/세이코마트/.test(combined)) return { text: "🏪 숙소식사", cls: "stay" };
    return { text: "🚶 선착순", cls: "walk" };
  }
  function collectPlan1Meals() {
    return DAYS.map((d, di) => {
      const meals = [];
      d.items.forEach(it => {
        const first = it.options ? it.options[0] : it;
        const pid = first.place || "";
        const p = pid ? PLACES[pid] : null;
        if (p && p.type === "food") {
          const meta = DISH_META[pid] || { dish: p.name, cat: p.name, emoji: p.emoji || "🍽️" };
          const slot = inferMealLabel(it.time, first.title || it.title, pid);
          const status = inferMealStatus(first.title || it.title, first.text || it.text, p);
          meals.push({
            dayIndex: di, time: it.time, slot: slot.label, kind: slot.kind,
            placeId: pid, name: p.name, emoji: meta.emoji || p.emoji || it.icon,
            dish: meta.dish, cat: meta.cat, status, hasRsv: !!p.reservation,
          });
        } else if (!pid && (it.icon === "🍳" || /호텔\s*조식/.test(first.title || ""))) {
          meals.push({
            dayIndex: di, time: it.time, slot: "조식", kind: "light",
            placeId: "", name: "하나모미지 호텔 조식", emoji: "🍳",
            dish: "료칸 조식 뷔페", cat: "료칸 조식",
            status: { text: "🏨 숙박포함", cls: "stay" }, hasRsv: false,
          });
        }
      });
      return { day: d, dayIndex: di, meals };
    });
  }
  function renderMealPlanTable() {
    const groups = collectPlan1Meals();
    const mainCats = new Map();
    let mainCount = 0;
    groups.forEach(g => g.meals.forEach(m => {
      if (m.kind === "main") {
        mainCount++;
        const prev = mainCats.get(m.cat) || { cat: m.cat, emoji: m.emoji, count: 0 };
        prev.count++;
        mainCats.set(m.cat, prev);
      }
    }));
    const uniqueCount = mainCats.size;
    const dupList = [...mainCats.values()].filter(c => c.count > 1);
    const summaryHTML = `
      <section class="mp-summary" aria-label="음식 다양성 요약">
        <div class="mp-sum-head">
          <span class="mp-ratio">본식 ${mainCount}끼 · <b>${uniqueCount}종류</b></span>
        </div>
        <div class="mp-cats">
          ${[...mainCats.values()].map(c => `
            <span class="mp-cat ${c.count > 1 ? "dup" : ""}">${c.emoji} ${esc(c.cat)}${c.count > 1 ? ` <b>×${c.count}</b>` : ""}</span>
          `).join("")}
        </div>
        <p class="mp-sum-note">${dupList.length
          ? `겹치는 본식 메뉴는 <b>${dupList.map(c => `${esc(c.cat)}(${c.count}회)`).join(", ")}</b>뿐이에요. 식당을 누르면 상세 메뉴·팁이 열립니다.`
          : "5일 동안 점심·저녁 본식이 한 끼도 겹치지 않아요! 식당을 누르면 상세 메뉴·팁이 열립니다."
        }</p>
      </section>`;
    const daysHTML = groups.map(({ day, meals }) => `
      <section class="mp-day">
        <header class="mp-day-head">
          <span class="mp-day-badge" style="background:${day.hue};color:#0a1628">${day.label}</span>
          <strong>1/${+day.date.slice(8)} (${day.dow})</strong>
          <span class="mp-day-sub">${esc(day.title)}</span>
        </header>
        <div class="mp-rows">
          ${meals.map(m => m.placeId ? `
            <button class="mp-row ${m.kind}" type="button" data-open="${m.placeId}">
              <div class="mp-when"><b>${esc(m.time)}</b><span class="mp-slot ${m.kind}">${esc(m.slot)}</span></div>
              <div class="mp-info">
                <div class="mp-name">${m.emoji} ${esc(m.name)}</div>
                <div class="mp-meta">
                  <span class="mp-dish">${esc(m.dish)}</span>
                  <span class="mp-st ${m.status.cls}">${esc(m.status.text)}</span>
                </div>
              </div>
              <i class="mp-go" aria-hidden="true">›</i>
            </button>
          ` : `
            <div class="mp-row ${m.kind} static">
              <div class="mp-when"><b>${esc(m.time)}</b><span class="mp-slot ${m.kind}">${esc(m.slot)}</span></div>
              <div class="mp-info">
                <div class="mp-name">${m.emoji} ${esc(m.name)}</div>
                <div class="mp-meta">
                  <span class="mp-dish">${esc(m.dish)}</span>
                  <span class="mp-st ${m.status.cls}">${esc(m.status.text)}</span>
                </div>
              </div>
            </div>
          `).join("")}
        </div>
      </section>
    `).join("");
    $("#foodList").innerHTML = `<div class="mp-wrap">${summaryHTML}${daysHTML}</div>`;
    $$("#foodList [data-open]").forEach(b => b.onclick = () => openSheet(b.dataset.open));
  }
  let foodFilter = "plan1";
  function foodView() {
    $("#foodFilters").innerHTML = FOOD_FILTERS.map(([k, l]) => `<button class="chip" data-f="${k}">${l}</button>`).join("");
    $$("#foodFilters .chip").forEach(b => b.onclick = () => { foodFilter = b.dataset.f; renderFood(); });
    renderFood();
  }
  function renderFood() {
    $$("#foodFilters .chip").forEach(b => b.classList.toggle("active", b.dataset.f === foodFilter));
    if (foodFilter === "plan1") return renderMealPlanTable();
    const ids = Object.keys(PLACES).filter(id => PLACES[id].menu).filter(id => {
      if (foodFilter === "all") return true;
      if (foodFilter === "meal") return !SWEET.has(id);
      if (foodFilter === "sweet") return SWEET.has(id);
      return placeDays[id]?.has(+foodFilter.slice(1));
    }).sort((a, b) => Math.min(...(placeDays[a] || [9])) - Math.min(...(placeDays[b] || [9])));
    $("#foodList").innerHTML = ids.map(id => {
      const p = PLACES[id];
      const days = [...(placeDays[id] || [])].sort().map(i => `<span style="background:${DAYS[i].hue};color:#0a1628">${DAYS[i].label}</span>`).join("");
      return `
      <article class="food-card">
        <div class="fc-img" data-img="${id}">
          <div class="days">${days}</div>
          ${p.price ? `<span class="price">${esc(p.price)}</span>` : ""}
          ${p.imgNote ? `<span class="note">${esc(p.imgNote)}</span>` : ""}
        </div>
        ${p.photoCredit ? `<p class="photo-credit">${esc(p.photoCredit)}</p>` : ""}
        <div class="fc-body">
          <h3>${p.emoji} ${esc(p.name)}</h3>
          <div class="fc-jp">${esc(p.jp)} · ${esc(p.area || "")}</div>
          <p>${esc(p.desc)}</p>
          ${menuHTML(p)}
          <div class="fc-actions">
            ${p.reservation ? `<button class="btn rsv-btn" type="button" data-rsv="${id}">🎫 예약증(日本語)</button>` : ""}
            <button class="btn light" data-open="${id}">자세히 · 팁</button>
            <a class="btn dark" href="${gmap(p.q || p.jp)}" target="_blank" rel="noopener">🗺️ 길찾기</a>
          </div>
        </div>
      </article>`;
    }).join("");
    // fc-img 안의 배지가 지워지지 않도록 전용 로더
    $$("#foodList .fc-img").forEach(el => {
      const p = PLACES[el.dataset.img]; el.removeAttribute("data-img");
      const load = () => {
        if (!p.img) return fallback();
        const im = new Image();
        im.onload = () => { el.style.backgroundImage = `url("${p.img}")`; };
        im.onerror = fallback; im.src = p.img;
      };
      const fallback = () => { el.insertAdjacentText("beforeend", p.emoji); el.style.background = "linear-gradient(135deg,#cfe0f3,#eaf2fb)"; };
      if (io) { const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { o.disconnect(); load(); } }, { rootMargin: "300px" }); o.observe(el); } else load();
    });
    $$("#foodList [data-open]").forEach(b => b.onclick = () => openSheet(b.dataset.open));
    $$("#foodList [data-rsv]").forEach(b => b.onclick = () => openReservation(b.dataset.rsv));
  }

  /* ---------- 일본어 예약 확인증 모달 ---------- */
  const rsvModal = $("#rsvModal"), rsvBackdrop = $("#rsvBackdrop");
  let rsvOpen = false;
  function openReservation(id) {
    const p = PLACES[id];
    const r = p?.reservation;
    if (!r) return;
    rsvModal.setAttribute("lang", "ja");
    $(".rsv-head span", rsvModal).textContent = "🇯🇵 店員提示用 · 직원 제시용";
    $("#rsvBody").innerHTML = `
      <div class="rsv-badge">✅ 予約確定済み（Reservation Confirmed）</div>
      <h2 class="rsv-title">${esc(p.jp)}</h2>
      <p class="rsv-greet">予約しております。<br>確認をお願いいたします。</p>
      <dl class="rsv-list">
        <div><dt>予約サイト</dt><dd>${esc(r.platform)}</dd></div>
        <div><dt>予約番号</dt><dd class="rsv-code">${esc(r.reservationNo)}</dd></div>
        <div><dt>お名前</dt><dd><b>${esc(r.name)}</b> 様</dd></div>
        <div><dt>来店日時</dt><dd><b>${esc(r.dateJp)}</b></dd></div>
        <div><dt>人数</dt><dd><b>${esc(r.guestsJp)}</b></dd></div>
        ${r.phone ? `<div><dt>電話番号</dt><dd>${esc(r.phone)}</dd></div>` : ""}
        ${r.requestJp ? `<div><dt>ご要望・備考</dt><dd>${esc(r.requestJp)}</dd></div>` : ""}
      </dl>
      ${(r.addressJp || r.shopTel) ? `<div class="rsv-shop">${r.addressJp ? `📍 ${esc(r.addressJp)}<br>` : ""}${r.shopTel ? `📞 TEL: ${esc(r.shopTel)}` : ""}</div>` : ""}
      <button class="btn dark rsv-done" type="button" id="rsvDoneBtn">閉じる · 닫기</button>
    `;
    $("#rsvDoneBtn").onclick = () => closeReservation();
    rsvBackdrop.hidden = false;
    requestAnimationFrame(() => { rsvBackdrop.classList.add("show"); rsvModal.classList.add("open"); });
    rsvModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (!rsvOpen) history.pushState({ rsv: 1 }, "");
    rsvOpen = true;
  }
  function openBusReservation(key) {
    const r = busReservationMap[key];
    if (!r) return;
    rsvModal.setAttribute("lang", "ja");
    $(".rsv-head span", rsvModal).textContent = "🚌 運転手様提示用 · 기사님 제시용";
    $("#rsvBody").innerHTML = `
      <div class="rsv-badge">✅ 予約確定済み</div>
      <h2 class="rsv-title">かっぱライナー号 ご予約内容</h2>
      <p class="bus-rsv-summary" lang="ko">予約内容メモ · 예약 내용 요약</p>
      <p class="rsv-greet">予約しております。<br>予約内容の確認をお願いいたします。</p>
      <div class="bus-rsv-key"><span>予約番号</span><strong class="rsv-code">${esc(r.reservationNo)}</strong></div>
      <div class="bus-rsv-route"><span>乗車 → 降車</span><strong>${esc(r.routeJp)}</strong></div>
      <dl class="rsv-list">
        <div><dt>お名前</dt><dd><b>${esc(r.name)}</b> 様</dd></div>
        <div><dt>予約日時</dt><dd><b>${esc(r.dateJp)}</b></dd></div>
        <div><dt>人数</dt><dd><b>${esc(r.guestsJp)}</b></dd></div>
        <div><dt>お支払い</dt><dd><b>お支払い済み · ${esc(r.paidJp)}</b></dd></div>
        <div><dt>運行会社</dt><dd>${esc(r.operatorJp)}</dd></div>
      </dl>
      <a class="btn dark bus-rsv-official" href="${esc(r.officialUrl)}" target="_blank" rel="noopener noreferrer">公式予約票を開く · 공식 예약서 열기 ↗</a>
      <p class="bus-rsv-help" lang="ko">공식 예약서 확인이 필요하면 이 버튼을 누르세요. 로그인 화면이 나오면 예약에 사용한 계정으로 로그인하세요.</p>
      <button class="btn dark rsv-done" type="button" id="rsvDoneBtn">閉じる · 닫기</button>
    `;
    $("#rsvBody").scrollTop = 0;
    $("#rsvDoneBtn").onclick = () => closeReservation();
    rsvBackdrop.hidden = false;
    requestAnimationFrame(() => { rsvBackdrop.classList.add("show"); rsvModal.classList.add("open"); });
    rsvModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (!rsvOpen) history.pushState({ rsv: 1 }, "");
    rsvOpen = true;
  }
  function openTaxiCard(id) {
    const p = PLACES[id];
    const t = p?.taxiCard;
    if (!t) return;
    rsvModal.setAttribute("lang", "ja");
    $(".rsv-head span", rsvModal).textContent = "🚕 運転手様提示用 · 택시 기사님 제시용";
    $("#rsvBody").innerHTML = `
      <div class="rsv-badge taxi-badge">${esc(t.badge)}</div>
      <p class="taxi-lead">${esc(t.title)}</p>
      <div class="taxi-addr-box">${esc(t.addressJp)}</div>
      <dl class="rsv-list">
        ${t.buildingJp ? `<div><dt>施設名</dt><dd><b>${esc(t.buildingJp)}</b></dd></div>` : ""}
        ${t.landmarkJp ? `<div><dt>目印</dt><dd>${esc(t.landmarkJp)}</dd></div>` : ""}
        ${t.noteJp ? `<div><dt>備考</dt><dd>${esc(t.noteJp)}</dd></div>` : ""}
      </dl>
      <button class="btn dark rsv-done" type="button" id="rsvDoneBtn">閉じる · 닫기</button>
    `;
    $("#rsvDoneBtn").onclick = () => closeReservation();
    rsvBackdrop.hidden = false;
    requestAnimationFrame(() => { rsvBackdrop.classList.add("show"); rsvModal.classList.add("open"); });
    rsvModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (!rsvOpen) history.pushState({ rsv: 1 }, "");
    rsvOpen = true;
  }
  function openTimetable(key) {
    const tt = timetableMap[key];
    if (!tt) return;
    rsvModal.setAttribute("lang", "ko");
    $(".rsv-head span", rsvModal).textContent = tt.modalHead || "🚆 JR 시간표";
    $("#rsvBody").innerHTML = `
      <div class="tt-wrap">
        <div class="rsv-badge tt-badge">${esc(tt.badge)}</div>
        <h2 class="tt-title">${esc(tt.title)}</h2>
        <div class="tt-fare">
          <b>💴 요금 · 탑승 안내</b>
          <p>${esc(tt.fareSummary)}</p>
          ${tt.seatNote ? `<p class="tt-seat-note">${esc(tt.seatNote)}</p>` : ""}
        </div>
        ${tt.guideLines?.length ? `
          <div class="tt-guide">
            <b>${esc(tt.guideTitle || "🧭 탑승 안내")}</b>
            <ul>${tt.guideLines.map(line => `<li>${esc(line)}</li>`).join("")}</ul>
          </div>` : ""}
        <div class="tt-table-wrap">
          <table class="tt-table">
            <thead>
              <tr>
                <th>출발→도착</th>
                <th>소요</th>
                <th>열차명 · 행선</th>
              </tr>
            </thead>
            <tbody>
              ${tt.rows.map(r => {
                const kCls = r.kind === "특쾌" ? "special" : r.kind === "쾌속" ? "rapid" : "local";
                return `
                <tr class="${r.rec ? "rec" : ""} ${kCls}">
                  <td class="tt-time"><b>${esc(r.dep)}</b><span>→ ${esc(r.arr)}</span></td>
                  <td class="tt-dur">${esc(r.dur)}</td>
                  <td class="tt-train">
                    <span class="tt-kind ${kCls}">${esc(r.kind)}</span>
                    <strong>${esc(r.name)}</strong>
                    <small>${esc(r.dest)}${r.note ? ` · ${esc(r.note)}` : ""}</small>
                  </td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
        ${tt.footnote ? `<p class="tt-foot">${esc(tt.footnote)}</p>` : ""}
        <button class="btn dark rsv-done" type="button" id="rsvDoneBtn">닫기</button>
      </div>
    `;
    $("#rsvDoneBtn").onclick = () => closeReservation();
    rsvBackdrop.hidden = false;
    requestAnimationFrame(() => { rsvBackdrop.classList.add("show"); rsvModal.classList.add("open"); });
    rsvModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (!rsvOpen) history.pushState({ rsv: 1 }, "");
    rsvOpen = true;
  }
  function closeReservation(fromPop) {
    if (!rsvOpen) return;
    rsvOpen = false;
    rsvModal.classList.remove("open"); rsvBackdrop.classList.remove("show");
    rsvModal.setAttribute("aria-hidden", "true");
    if (!sheetOpen) document.body.style.overflow = "";
    setTimeout(() => { rsvBackdrop.hidden = true; }, 260);
    if (!fromPop && history.state?.rsv) history.back();
  }
  addEventListener("popstate", () => { if (rsvOpen) closeReservation(true); });
  rsvBackdrop.onclick = () => closeReservation();
  $("#rsvClose").onclick = () => closeReservation();

  /* ---------- 지도 ---------- */
  let map, markers = {}, mapFilter = "all", showShopOverlay = true, courseLayer = null;
  const VIEWS = {
    city: [[43.035, 141.285], [43.075, 141.372]],
    otaru: [[43.188, 140.99], [43.203, 141.012]],
    jozan: [[42.962, 141.155], [42.970, 141.172]],
    cts: [[42.782, 141.672], [42.791, 141.686]],
  };
  function syncShopToggleUI() {
    const btn = $("#mapShopToggle");
    if (!btn) return;
    btn.hidden = mapFilter === "shoptips";
    btn.setAttribute("aria-pressed", showShopOverlay ? "true" : "false");
    btn.innerHTML = `🎀 여중생 쇼핑 핀 함께 보기 <b>${showShopOverlay ? "ON" : "OFF"}</b>`;
  }
  function clearCourseRoute() {
    if (courseLayer && map) { map.removeLayer(courseLayer); courseLayer = null; }
    const bar = $("#mapCourseBar");
    if (bar) bar.hidden = true;
  }
  function initMap() {
    if (map || !window.L) return;
    map = L.map("map", { zoomControl: false, attributionControl: true }).fitBounds(VIEWS.city);
    L.control.zoom({ position: "topright" }).addTo(map);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    Object.entries(PLACES).forEach(([id, p]) => {
      if (!p.lat) return;
      const di = [...(placeDays[id] || [])];
      const color = id === "airbnb" ? "#ff5a5f" : di.length ? DAYS[Math.min(...di)].hue : "#9cc6ec";
      const icon = L.divIcon({
        className: "", iconSize: [34, 34], iconAnchor: [4, 34], popupAnchor: [13, -30],
        html: `<div class="pin${id === "airbnb" ? " home" : ""}" style="background:${color}"><span>${p.emoji}</span></div>`,
      });
      const m = L.marker([p.lat, p.lng], { icon, zIndexOffset: id === "airbnb" ? 1000 : 0 }).addTo(map);
      m.bindPopup(`<div class="pop"><b>${p.emoji} ${esc(p.name)}</b><span>${esc(p.area || "")} ${di.map(i => DAYS[i].label).join(" · ")}</span><br><button data-pop="${id}">자세히 보기</button></div>`);
      m.on("popupopen", e => { e.popup.getElement().querySelector("[data-pop]").onclick = () => openSheet(id); });
      markers[id] = { m, days: id === "airbnb" ? [0, 1, 2] : di, isShopTip: false };
    });
    (SHOP_TIPS.spots || []).forEach(s => {
      const color = s.tier === 1 ? "#e0508a" : s.tier === 2 ? "#7c5ce0" : "#0ea5a4";
      const icon = L.divIcon({
        className: "", iconSize: [36, 36], iconAnchor: [4, 36], popupAnchor: [14, -32],
        html: `<div class="pin shop-tip" style="background:${color}"><span>${s.emoji}</span></div>`,
      });
      const m = L.marker([s.lat, s.lng], { icon, zIndexOffset: 300 }).addTo(map);
      m.bindPopup(`<div class="pop pop-shop"><b>${s.emoji} ${esc(s.name)}</b><span>${esc(s.area)}</span><span>🕒 ${esc(s.hours)} · ⏱️ ${esc(s.stay)}</span><button data-pop="${s.id}">상세 · 꿀팁 보기</button></div>`);
      m.on("popupopen", e => { e.popup.getElement().querySelector("[data-pop]").onclick = () => openSheet(s.id); });
      markers[s.id] = { m, days: [], isShopTip: true, course: s.course };
    });
    $("#mapFilters").innerHTML = [
      ["all", "전체", "#fff"],
      ["shoptips", "🎀 여중생 쇼핑 스팟", "#e0508a"],
      ...DAYS.map((d, i) => [String(i), `${d.label} · ${d.title}`, d.hue]),
    ].map(([k, l, c]) => `<button class="chip" data-mf="${k}"><i style="background:${c}"></i>${esc(l)}</button>`).join("");
    $$("#mapFilters .chip").forEach(b => b.onclick = () => filterMap(b.dataset.mf));
    const toggleBtn = $("#mapShopToggle");
    if (toggleBtn) toggleBtn.onclick = () => {
      showShopOverlay = !showShopOverlay;
      syncShopToggleUI();
      filterMap(mapFilter, true);
    };
    const clearBtn = $("#mapCourseClear");
    if (clearBtn) clearBtn.onclick = () => clearCourseRoute();
    $$("#jumpRow button").forEach(b => b.onclick = () => {
      const k = b.dataset.fly;
      if (k === "all") map.flyToBounds(L.latLngBounds(Object.values(markers).map(x => x.m.getLatLng())).pad(.1), { duration: 1 });
      else map.flyToBounds(VIEWS[k], { duration: 1 });
    });
    filterMap("all");
  }
  function filterMap(k, keepView = false, keepCourse = false) {
    mapFilter = k;
    if (!keepCourse) clearCourseRoute();
    $$("#mapFilters .chip").forEach(b => b.classList.toggle("active", b.dataset.mf === k));
    syncShopToggleUI();
    const dayVis = [], shopVis = [];
    Object.entries(markers).forEach(([id, { m, days, isShopTip }]) => {
      let show = false;
      if (k === "shoptips") show = isShopTip || id === "airbnb";
      else if (k === "all") show = !isShopTip || showShopOverlay;
      else show = (!isShopTip && days.includes(+k)) || (isShopTip && showShopOverlay);
      if (show) {
        m.addTo(map);
        if (isShopTip) shopVis.push(m.getLatLng());
        else dayVis.push(m.getLatLng());
      } else m.remove();
    });
    if (keepView) return;
    const target = k === "shoptips" ? shopVis : dayVis.length ? dayVis : shopVis;
    if (k !== "all" && target.length) map.flyToBounds(L.latLngBounds(target).pad(.26), { duration: .9, maxZoom: k === "shoptips" ? 15 : 15 });
  }
  function focusPlace(id) {
    if (!map) initMap();
    if (!map) return;
    const mk = markers[id]; if (!mk) return;
    if (mk.isShopTip && mapFilter !== "shoptips" && !showShopOverlay) {
      showShopOverlay = true;
      filterMap(mapFilter, true, true);
    } else if (!mk.isShopTip && mapFilter === "shoptips") {
      filterMap("all", true);
    }
    map.flyTo(mk.m.getLatLng(), mk.isShopTip ? 17 : 16, { duration: .9 });
    setTimeout(() => mk.m.openPopup(), 950);
  }
  function focusShoppingCourse(courseId) {
    const course = (SHOP_TIPS.courses || []).find(c => c.id === courseId);
    if (!course) return;
    showView("map");
    setTimeout(() => {
      initMap();
      if (!map) return;
      clearCourseRoute();
      filterMap("shoptips", true, true);
      courseLayer = L.layerGroup().addTo(map);
      const pts = [];
      course.stopIds.forEach((sid, idx) => {
        const s = SHOP_SPOT_MAP[sid];
        if (!s) return;
        pts.push([s.lat, s.lng]);
        const badgeIcon = L.divIcon({
          className: "", iconSize: [22, 22], iconAnchor: [-10, 38],
          html: `<div class="course-num-badge" style="background:${course.color}">${idx + 1}</div>`,
        });
        L.marker([s.lat, s.lng], { icon: badgeIcon, interactive: false, zIndexOffset: 650 }).addTo(courseLayer);
      });
      if (pts.length >= 2) {
        L.polyline(pts, { color: course.color, weight: 4.5, opacity: 0.9, dashArray: "8 8" }).addTo(courseLayer);
      }
      const bar = $("#mapCourseBar"), label = $("#mapCourseLabel");
      if (bar && label) {
        label.textContent = `🎀 ${course.title} (${course.badge})`;
        bar.hidden = false;
      }
      if (pts.length) {
        map.flyToBounds(L.latLngBounds(pts).pad(.32), { duration: .9, maxZoom: 16 });
      }
    }, 180);
  }

  /* ---------- 여중생 쇼핑 & 돈키 미션 ---------- */
  function loadBgImg(el, p, onFinalFail, onSuccess) {
    if (!el || !p?.img) { if (onFinalFail) onFinalFail(); return; }
    const im = new Image();
    im.onload = () => { el.style.backgroundImage = `url("${p.img}")`; if (onSuccess) onSuccess(); };
    im.onerror = () => {
      if (p.fallbackImg && p.fallbackImg !== p.img) {
        const fb = new Image();
        fb.onload = () => { el.style.backgroundImage = `url("${p.fallbackImg}")`; if (onSuccess) onSuccess(); };
        fb.onerror = () => { if (onFinalFail) onFinalFail(); };
        fb.src = p.fallbackImg;
      } else if (onFinalFail) onFinalFail();
    };
    im.src = p.img;
  }

  let shopTierFilter = "all";
  function renderShopTips() {
    const root = $("#shopTipsRoot");
    if (!root || !SHOP_TIPS.spots?.length) return;
    const heroHead = $(".shop-hero-head");
    if (heroHead && SHOP_TIPS.heroImg) loadBgImg(heroHead, { img: SHOP_TIPS.heroImg });
    const wishDone = new Set(store.get("girlWish", []));
    const filteredSpots = SHOP_TIPS.spots.filter(s => shopTierFilter === "all" || String(s.tier) === shopTierFilter);

    root.innerHTML = `
      <section class="st-section">
        <div class="st-sec-head">
          <span class="st-kicker">CONCEPT · 쇼핑 원칙</span>
          <h3>왜 돈키호테보다 이 매장들일까?</h3>
        </div>
        <div class="st-concept-grid">
          ${SHOP_TIPS.concept.map(c => `
            <article class="st-concept-card">
              <div class="st-concept-ico">${c.icon}</div>
              <div><b>${esc(c.title)}</b><p>${esc(c.desc)}</p></div>
            </article>`).join("")}
        </div>
      </section>

      <section class="st-section">
        <div class="st-sec-head">
          <span class="st-kicker">MUST VISIT · 추천 매장 7선</span>
          <h3>지나갈 때 들르는 핵심 스팟</h3>
        </div>
        <div class="chips st-tier-chips" id="shopTierChips">
          ${[
            ["all", `전체 (${SHOP_TIPS.spots.length})`],
            ["1", "👑 1순위 뷰티·잡화 (3)"],
            ["2", "🛍️ 2순위 드럭스토어 (3)"],
            ["3", "❄️ 치카호 지하 연계 (1)"]
          ].map(([k, l]) => `<button class="chip${shopTierFilter === k ? " active" : ""}" data-stf="${k}">${l}</button>`).join("")}
        </div>
        <div class="st-spot-list">
          ${filteredSpots.map(s => `
            <article class="st-spot-card tier-${s.tier}">
              <button type="button" class="st-spot-img" data-shop-img="${s.id}" data-open="${s.id}" aria-label="${esc(s.name)} 대표 사진 · 자세히 보기">
                <span class="st-spot-img-top">
                  <span class="st-tier-badge t${s.tier}">${esc(s.tierLabel)}</span>
                  ${s.closingWarn ? `<span class="st-warn-pill">${esc(s.closingWarn)}</span>` : ""}
                </span>
                <span class="st-spot-img-bot">
                  ${s.imgNote ? `<span class="st-img-note">${esc(s.imgNote)}</span>` : "<span></span>"}
                  <span class="st-stay-pill">⏱️ ${esc(s.stay)}</span>
                </span>
              </button>
              <div class="st-spot-body">
                <div class="st-spot-head">
                  <span class="st-spot-emoji">${s.emoji}</span>
                  <div>
                    <h4>${esc(s.name)}</h4>
                    <div class="st-spot-jp">${esc(s.jp)}</div>
                  </div>
                </div>
                <div class="st-meta-row">
                  <span>📍 ${esc(s.area)}</span>
                  <span>🕒 ${esc(s.hours)}</span>
                </div>
                <p class="st-spot-desc">${esc(s.desc)}</p>
                <div class="st-tags">
                  ${s.highlights.map(h => `<span>#${esc(h)}</span>`).join("")}
                </div>
                <div class="st-coupon-line">🎟️ ${esc(s.coupon)} · 🚇 ${esc(s.access)}</div>
                <div class="st-card-actions">
                  <button class="btn light" type="button" data-open="${s.id}">상세·꿀팁</button>
                  <button class="btn st-map-btn" type="button" data-shop-map="${s.id}">📍 지도 보기</button>
                  <a class="btn dark" href="${gmap(s.q || s.jp)}" target="_blank" rel="noopener">🗺️ 길찾기</a>
                </div>
              </div>
            </article>`).join("")}
        </div>
      </section>

      <section class="st-section">
        <div class="st-sec-head">
          <span class="st-kicker">ROUTES · 추천 동선</span>
          <h3>추위·짐 무게·마감시간 맞춘 2코스</h3>
        </div>
        <div class="st-courses">
          ${SHOP_TIPS.courses.map(c => `
            <article class="st-course-card">
              <div class="st-course-badge" style="background:${c.color}">${esc(c.badge)}</div>
              <h4>${esc(c.title)}</h4>
              <div class="st-course-steps">
                ${c.steps.map((st, idx) => {
                  const sp = SHOP_SPOT_MAP[st.spotId];
                  return `
                    ${st.move ? `<div class="st-move-arrow">${esc(st.move)}</div>` : ""}
                    <button class="st-step-btn" type="button" data-open="${st.spotId}">
                      <span class="st-step-no" style="background:${c.color}">${idx + 1}</span>
                      <span class="st-step-thumb" data-shop-thumb="${st.spotId}">${sp ? sp.emoji : "🛍️"}</span>
                      <div class="st-step-main">
                        <b>${sp ? esc(sp.name) : esc(st.spotId)}</b>
                        <span>${esc(st.note)}</span>
                      </div>
                      <i aria-hidden="true">›</i>
                    </button>`;
                }).join("")}
              </div>
              <ul class="st-course-reasons">
                ${c.reasons.map(r => `<li>${esc(r)}</li>`).join("")}
              </ul>
              <button class="btn st-course-map-btn" type="button" data-course-map="${c.id}">🗺️ 이 코스 지도에서 경로 보기</button>
            </article>`).join("")}
        </div>
      </section>

      <section class="st-section">
        <div class="st-sec-head">
          <span class="st-kicker">NEARBY · 틈새 활용법</span>
          <h3>우리 일정 중 근처 지나갈 때 참고</h3>
          <p class="st-sec-sub">기존 일정은 그대로 두고, 동선이 겹치는 날 짬짬이 들르기 좋은 매장만 모았어요.</p>
        </div>
        <div class="st-nearby-list">
          ${SHOP_TIPS.nearbyMoments.map(nm => `
            <article class="st-nearby-card">
              <div class="st-nearby-head">
                <span class="st-day-pill">${esc(nm.dayLabel)}</span>
                <b>${esc(nm.when)}</b>
              </div>
              <p>${esc(nm.note)}</p>
              <div class="st-nearby-chips">
                ${nm.spotIds.map(sid => {
                  const sp = SHOP_SPOT_MAP[sid];
                  return sp ? `<button type="button" class="st-mini-spot" data-shop-map="${sid}">${sp.emoji} ${esc(sp.name)} 📍</button>` : "";
                }).join("")}
                <button type="button" class="st-go-day" data-go-day="${nm.dayIndex}">${esc(nm.dayLabel.split(" ")[0] + " " + nm.dayLabel.split(" ")[1])} 일정 ›</button>
              </div>
            </article>`).join("")}
        </div>
      </section>

      <section class="st-section">
        <div class="st-sec-head">
          <span class="st-kicker">TIPS · 실전 체크</span>
          <h3>마감시간 · 2026 사후환급 · 5~7% 쿠폰</h3>
        </div>

        <div class="card soft st-info-card">
          <h4>🕒 매장별 마감시간 한눈에 (빠른 순)</h4>
          <div class="st-hours-grid">
            ${SHOP_TIPS.closingSummary.map(h => `
              <div class="st-hour-row">
                <b>${esc(h.name)}</b>
                <span>${esc(h.hours)}</span>
                <small>${esc(h.note)}</small>
              </div>`).join("")}
          </div>
          <p class="small st-hour-tip">💡 쇼핑은 짐이 많아지므로 가급적 <b>저녁 식사 전후 ~ 숙소 복귀 직전</b> 후반부에 배치하는 것이 좋아요.</p>
        </div>

        <div class="card soft st-info-card">
          <h4>🧾 ${esc(SHOP_TIPS.taxRefund2026.badge)}</h4>
          <p class="st-refund-lead">${esc(SHOP_TIPS.taxRefund2026.summary)}</p>
          <div class="st-refund-steps">
            ${SHOP_TIPS.taxRefund2026.steps.map(st => `
              <div class="st-refund-step">
                <b>${esc(st.no)}</b>
                <div><strong>${esc(st.title)}</strong><span>${esc(st.desc)}</span></div>
              </div>`).join("")}
          </div>
        </div>

        <div class="card soft st-info-card">
          <h4>🎟️ 드럭스토어 5~7% 추가 할인 쿠폰 메모</h4>
          <div class="st-coupon-grid">
            ${SHOP_TIPS.coupons.map(cp => `
              <div class="st-coupon-item">
                <div class="st-cp-top"><b>${esc(cp.store)}</b><span>${esc(cp.tier)}</span></div>
                <p>${esc(cp.detail)}</p>
              </div>`).join("")}
          </div>
        </div>

        <div class="card soft st-info-card">
          <h4>🎀 여중생 쇼핑 위시리스트 <span class="acc-count" id="wishCount">${wishDone.size}/${SHOP_TIPS.wishlist.length}</span></h4>
          <div id="girlWishList">
            ${SHOP_TIPS.wishlist.map((item, idx) => `
              <label class="check wish-check"><input type="checkbox" data-w="${idx}" ${wishDone.has(idx) ? "checked" : ""}><span>${esc(item)}</span></label>`).join("")}
          </div>
        </div>
      </section>
    `;

    $$("[data-shop-img]", root).forEach(el => {
      const sp = SHOP_SPOT_MAP[el.dataset.shopImg];
      if (sp) loadBgImg(el, sp);
    });
    $$("[data-shop-thumb]", root).forEach(el => {
      const sp = SHOP_SPOT_MAP[el.dataset.shopThumb];
      if (sp) loadBgImg(el, sp, () => { el.textContent = sp.emoji; }, () => { el.textContent = ""; });
    });
    $$("#shopTierChips .chip").forEach(b => b.onclick = () => { shopTierFilter = b.dataset.stf; renderShopTips(); });
    $$("[data-open]", root).forEach(b => b.onclick = () => openSheet(b.dataset.open));
    $$("[data-shop-map]", root).forEach(b => b.onclick = () => { showView("map"); setTimeout(() => focusPlace(b.dataset.shopMap), 200); });
    $$("[data-course-map]", root).forEach(b => b.onclick = () => focusShoppingCourse(b.dataset.courseMap));
    $$("[data-go-day]", root).forEach(b => b.onclick = () => { showView("plan"); setTimeout(() => goDay(+b.dataset.goDay), 120); });
    $$("#girlWishList input", root).forEach(cb => cb.onchange = () => {
      const next = $$("#girlWishList input", root).filter(x => x.checked).map(x => +x.dataset.w);
      store.set("girlWish", next);
      const cnt = $("#wishCount");
      if (cnt) cnt.textContent = `${next.length}/${SHOP_TIPS.wishlist.length}`;
      if (cb.checked) toast("위시리스트에 담았어요 🎀");
    });
  }

  function shopView() {
    const openMapBtn = $("#openShopMapBtn");
    if (openMapBtn) openMapBtn.onclick = () => { showView("map"); setTimeout(() => filterMap("shoptips"), 140); };
    renderShopTips();

    const done = new Set(store.get("donki", []));
    const total = DONKI.reduce((a, g) => a + g.items.length, 0);
    $("#donkiList").innerHTML = DONKI.map((g, gi) => `
      <div class="list-card"><h4>${g.cat}</h4>
        ${g.items.map((it, ii) => `<label class="check"><input type="checkbox" data-k="${gi}-${ii}" ${done.has(`${gi}-${ii}`) ? "checked" : ""}><span>${esc(it)}</span></label>`).join("")}
      </div>`).join("");
    const prog = () => {
      const n = store.get("donki", []).length;
      $("#donkiProgress").innerHTML = `<p>돈키 미션 달성률</p><b>${n} / ${total}</b><div class="bar"><i style="width:${n / total * 100}%"></i></div>`;
      const dc = $("#donkiCount");
      if (dc) dc.textContent = `${n}/${total}`;
    };
    $$("#donkiList input").forEach(cb => cb.onchange = () => {
      store.set("donki", $$("#donkiList input").filter(x => x.checked).map(x => x.dataset.k)); prog();
      if (cb.checked) toast("장바구니에 쏙 🛒");
    });
    prog();
  }

  /* ---------- 준비 ---------- */
  function infoView() {
    const done = new Set(store.get("pack", []));
    const total = PACKING.reduce((a, g) => a + g.items.length, 0);
    $("#packList").innerHTML = PACKING.map((g, gi) => `
      <div class="pack-group"><h4>${g.cat}</h4>
        ${g.items.map((it, ii) => `<label class="check"><input type="checkbox" data-k="${gi}-${ii}" ${done.has(`${gi}-${ii}`) ? "checked" : ""}><span>${esc(it)}</span></label>`).join("")}
      </div>`).join("");
    const cnt = () => { $("#packCount").textContent = `${store.get("pack", []).length}/${total}`; };
    $$("#packList input").forEach(cb => cb.onchange = () => { store.set("pack", $$("#packList input").filter(x => x.checked).map(x => x.dataset.k)); cnt(); });
    cnt();

    // 일본어 발음
    $("#phrases").innerHTML = PHRASES.map((p, i) => `
      <button class="phrase" data-i="${i}"><b>${esc(p.ko)}</b><span class="jp">${esc(p.jp)}</span><small>${esc(p.read)}</small><span class="spk">🔊</span></button>`).join("");
    $$(".phrase").forEach(b => b.onclick = () => {
      const p = PHRASES[+b.dataset.i];
      if (!("speechSynthesis" in window)) return toast("이 기기는 음성 재생을 지원하지 않아요");
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(p.jp.replace(/○○/g, "キム"));
      u.lang = "ja-JP"; u.rate = .85;
      const ja = speechSynthesis.getVoices().find(v => v.lang?.startsWith("ja"));
      if (ja) u.voice = ja;
      $$(".phrase").forEach(x => x.classList.remove("playing")); b.classList.add("playing");
      u.onend = () => b.classList.remove("playing");
      speechSynthesis.speak(u);
    });

    // 환율
    const jpy = $("#fxJpy"), krw = $("#fxKrw"), rate = $("#fxRate");
    rate.value = store.get("rate", 930);
    const r = () => (+rate.value || 930) / 100;
    const fromJ = () => { krw.value = Math.round((+jpy.value || 0) * r()); };
    const fromK = () => { jpy.value = Math.round((+krw.value || 0) / r()); };
    jpy.oninput = fromJ; krw.oninput = fromK;
    rate.oninput = () => { store.set("rate", +rate.value); fromJ(); };
    $("#fxQuick").innerHTML = [500, 1000, 3000, 5000, 10000].map(v => `<button data-v="${v}">¥${v.toLocaleString()}</button>`).join("");
    $$("#fxQuick button").forEach(b => b.onclick = () => { jpy.value = b.dataset.v; fromJ(); });
    fromJ();

    // 사진 출처
    $("#credits").innerHTML = creditList().map(([f, line]) =>
      `<li><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.replace(/ /g, "_"))}" target="_blank" rel="noopener">${esc(f)}</a>${line ? `<br><span class="photo-credit-line">${esc(line)}</span>` : ""}</li>`).join("");
  }

  /* ---------- 탭 전환 ---------- */
  function showView(v) {
    $$(".view").forEach(s => s.classList.toggle("active", s.id === "view-" + v));
    $$(".tab").forEach(t => t.classList.toggle("active", t.dataset.view === v));
    scrollTo({ top: 0, behavior: "instant" in document.documentElement.style ? "instant" : "auto" });
    if (v === "map") { initMap(); setTimeout(() => map && map.invalidateSize(), 60); }
    store.set("view", v);
    updatePlanLinks();
  }
  $$(".tab").forEach(t => t.onclick = () => showView(t.dataset.view));

  /* ---------- 일정안 전환 ---------- */
  function updatePlanLinks() {
    const view = $(".view.active")?.id.replace("view-", "") || "plan";
    $$("[data-plan]").forEach(button => {
      button.href = window.JAPAN_PLANS.link(location.href, button.dataset.plan, curDay, view);
    });
  }

  /* ---------- 공유 / 토스트 ---------- */
  let tt;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 1600); }
  $("#shareBtn").onclick = async () => {
    const shareURL = window.JAPAN_PLANS.share(location.href);
    const data = { title: "❄️ 삿포로, 겨울 동화", text: "세 가족 삿포로 여행 일정 (2027.1.8–1.12)", url: shareURL };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(shareURL); toast("링크를 복사했어요 📋"); }
    } catch {}
  };

  /* ---------- 시작 ---------- */
  (() => {
    const box = $("#heroBg"), list = TRIP.heroes;
    const slides = list.map(h => {
      const d = document.createElement("div");
      d.className = "hero-slide"; d.style.backgroundImage = `url("${h.src}")`; d.style.backgroundPosition = h.pos || "center";
      box.appendChild(d); return d;
    });
    let i = Math.floor(Math.random() * slides.length);
    slides[i].classList.add("on");
    if (slides.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setInterval(() => {
      if (document.hidden) return;
      slides[i].classList.remove("on"); i = (i + 1) % slides.length; slides[i].classList.add("on");
    }, 6000);
  })();
  snow(); countdown(); overview(); daybar();
  const ti = todayIndex();
  const params = new URL(location.href).searchParams;
  const requestedDay = params.has("day") && /^\d+$/.test(params.get("day")) ? Number(params.get("day")) : -1;
  const savedDay = store.get("day", 0);
  const initialDay = requestedDay >= 0 && requestedDay < DAYS.length ? requestedDay : ti >= 0 ? ti : savedDay;
  selectDay(Number.isInteger(initialDay) && initialDay >= 0 && initialDay < DAYS.length ? initialDay : 0);
  foodView(); shopView(); infoView();
  const requestedView = params.get("view");
  if (["plan", "map", "food", "shop", "info"].includes(requestedView)) showView(requestedView);
  updatePlanLinks();
})();
