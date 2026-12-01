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
      <p class="ov-note">🏠 1~3박: Snow Light Hotel Sapporo (에어비앤비 · 미나미4조 니시11초메)<br>♨️ 4박: 조잔케이 하나모미지<br>🐧 돈키호테 2번 · 🎮 아들 전용 데이 · 🌃 야경 · ♨️ 온천까지!</p>
      <button class="ov-meal-btn" id="openMealPlanBtn" type="button">
        <span>🍽️ 이번 일정 뭐 먹지? <b>1순위 식단표 한눈에 보기</b></span>
        <i aria-hidden="true">›</i>
      </button>`;
    $$(".ov-item").forEach(b => b.onclick = () => goDay(+b.dataset.go));
    const mealBtn = $("#openMealPlanBtn");
    if (mealBtn) mealBtn.onclick = () => {
      foodFilter = "plan1";
      renderFood();
      showView("food");
    };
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
      return ov.getBoundingClientRect().bottom + window.scrollY - $("#planSelector").getBoundingClientRect().height;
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
  function optBodyHTML(o, ttKey) {
    const p = o.place && PLACES[o.place];
    if (o.timetable && ttKey) timetableMap[ttKey] = o.timetable;
    return `
      <h4>${esc(o.title)}</h4>
      <p>${esc(o.text)}</p>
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
    const p = PLACES[id]; if (!p) return;
    const days = [...(placeDays[id] || [])].map(i => DAYS[i].label);
    $("#sheetBody").innerHTML = `
      <div class="sh-img" id="shImg">${p.imgNote ? `<span class="note">${esc(p.imgNote)}</span>` : ""}</div>
      ${p.photoCredit ? `<p class="photo-credit">${esc(p.photoCredit)}</p>` : ""}
      <div class="sh-content">
        <div class="sh-type">${TYPE_LABEL[p.type]}</div>
        <h2>${esc(p.name)}</h2>
        <div class="sh-jp">${esc(p.jp)}</div>
        <div class="sh-meta">
          ${p.area ? `<span>📍 ${esc(p.area)}</span>` : ""}
          ${days.length ? `<span>🗓️ ${days.join(", ")}</span>` : ""}
          ${p.price ? `<span>💴 ${esc(p.price)}</span>` : ""}
        </div>
        <p>${esc(p.desc)}</p>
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
    if (p.img) {
      const im = new Image();
      im.onload = () => { img.style.backgroundImage = `url("${p.img}")`; };
      im.onerror = () => { img.insertAdjacentText("beforeend", p.emoji); };
      im.src = p.img;
    } else img.insertAdjacentText("beforeend", p.emoji);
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
    const planNum = window.CURRENT_PLAN || "1";
    const planNames = {
      "1": "일정 1 · 토 게요리·도심 야경안",
      "2": "일정 2 · 모이와산 추천안",
      "3": "일정 3 · 도심 야경안(기존)",
    };
    const uniqueCount = mainCats.size;
    const dupList = [...mainCats.values()].filter(c => c.count > 1);
    const summaryHTML = `
      <section class="mp-summary" aria-label="음식 다양성 요약">
        <div class="mp-sum-head">
          <div>
            <p class="mp-kicker">PLAN ${esc(planNum)} · 1순위 식단 요약</p>
            <h3>${esc(planNames[planNum] || ("일정 " + planNum))}</h3>
          </div>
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
  let map, markers = {}, mapFilter = "all";
  const VIEWS = {
    city: [[43.035, 141.285], [43.075, 141.372]],
    otaru: [[43.188, 140.99], [43.203, 141.012]],
    jozan: [[42.962, 141.155], [42.970, 141.172]],
    cts: [[42.782, 141.672], [42.791, 141.686]],
  };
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
      markers[id] = { m, days: id === "airbnb" ? [0, 1, 2] : di };
    });
    $("#mapFilters").innerHTML = [["all", "전체", "#fff"], ...DAYS.map((d, i) => [String(i), `${d.label} · ${d.title}`, d.hue])]
      .map(([k, l, c]) => `<button class="chip" data-mf="${k}"><i style="background:${c}"></i>${esc(l)}</button>`).join("");
    $$("#mapFilters .chip").forEach(b => b.onclick = () => filterMap(b.dataset.mf));
    $$("#jumpRow button").forEach(b => b.onclick = () => {
      const k = b.dataset.fly;
      if (k === "all") map.flyToBounds(L.latLngBounds(Object.values(markers).map(x => x.m.getLatLng())).pad(.1), { duration: 1 });
      else map.flyToBounds(VIEWS[k], { duration: 1 });
    });
    filterMap("all");
  }
  function filterMap(k) {
    mapFilter = k;
    $$("#mapFilters .chip").forEach(b => b.classList.toggle("active", b.dataset.mf === k));
    const vis = [];
    Object.entries(markers).forEach(([id, { m, days }]) => {
      const show = k === "all" || days.includes(+k);
      if (show) { m.addTo(map); vis.push(m.getLatLng()); } else m.remove();
    });
    if (k !== "all" && vis.length) map.flyToBounds(L.latLngBounds(vis).pad(.25), { duration: .9, maxZoom: 15 });
  }
  function focusPlace(id) {
    if (!map) initMap();
    if (!map) return;
    if (mapFilter !== "all") filterMap("all");
    const mk = markers[id]; if (!mk) return;
    map.flyTo(mk.m.getLatLng(), 16, { duration: .9 });
    setTimeout(() => mk.m.openPopup(), 950);
  }

  /* ---------- 쇼핑 ---------- */
  function shopView() {
    const done = new Set(store.get("donki", []));
    const total = DONKI.reduce((a, g) => a + g.items.length, 0);
    $("#donkiList").innerHTML = DONKI.map((g, gi) => `
      <div class="list-card"><h4>${g.cat}</h4>
        ${g.items.map((it, ii) => `<label class="check"><input type="checkbox" data-k="${gi}-${ii}" ${done.has(`${gi}-${ii}`) ? "checked" : ""}><span>${esc(it)}</span></label>`).join("")}
      </div>`).join("");
    const prog = () => {
      const n = store.get("donki", []).length;
      $("#donkiProgress").innerHTML = `<p>돈키 미션 달성률</p><b>${n} / ${total}</b><div class="bar"><i style="width:${n / total * 100}%"></i></div>`;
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
