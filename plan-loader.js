/* 각 안의 전체 데이터를 먼저 읽고 공통 화면을 시작합니다. */
(async () => {
  const selected = window.JAPAN_PLANS.resolve(location.href);
  window.CURRENT_PLAN = selected.id;
  document.querySelectorAll("[data-plan]").forEach(button => {
    const active = button.dataset.plan === selected.id;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page");
  });
  const selector = document.querySelector("#planSelector");
  const sizeHeader = () => {
    if (!selector) return;
    const height = selector.getBoundingClientRect().height;
    document.documentElement.style.setProperty("--plan-selector-height", `${height}px`);
  };
  sizeHeader();
  if (selector && window.ResizeObserver) new ResizeObserver(sizeHeader).observe(selector);
  else addEventListener("resize", sizeHeader);
  const load = file => new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = file + "?v=plans-34";
    script.onload = resolve;
    script.onerror = () => reject(new Error(file));
    document.head.appendChild(script);
  });
  try {
    await load(selected.file);
    await load("shopping-tips-data.js");
    await load("app.js");
  } catch {
    if (selector) {
      const p = document.createElement("p");
      p.className = "plan-error";
      p.textContent = `일정 ${selected.id}을 불러오지 못했어요. 새로고침해 주세요.`;
      selector.appendChild(p);
    }
  }
})();
