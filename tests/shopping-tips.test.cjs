const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const root = path.resolve(__dirname, "..");

function loadTips() {
  const src = fs.readFileSync(path.join(root, "shopping-tips-data.js"), "utf8");
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(src, ctx);
  return ctx.window.SHOPPING_TIPS;
}

test("shopping-tips-data parses cleanly and contains all 7 Sapporo spots with valid coordinates", () => {
  const tips = loadTips();
  assert.ok(tips && Array.isArray(tips.spots), "spots array missing");
  const requiredIds = [
    "st_loftMoyuk",
    "st_ainzCocono",
    "st_cosmeStellar",
    "st_satudora5",
    "st_matsukiyo",
    "st_daikoku5",
    "st_ainzOdoriBisse"
  ];
  const ids = new Set(tips.spots.map(s => s.id));
  for (const id of requiredIds) {
    assert.ok(ids.has(id), "missing spot: " + id);
  }
  assert.match(tips.heroImg || "", /^https:\/\//, "heroImg must be an https URL");
  for (const s of tips.spots) {
    assert.ok(s.lat > 43.04 && s.lat < 43.08, `invalid lat for ${s.id}: ${s.lat}`);
    assert.ok(s.lng > 141.34 && s.lng < 141.37, `invalid lng for ${s.id}: ${s.lng}`);
    assert.match(s.img || "", /^https:\/\//, `missing https img for ${s.id}`);
    assert.ok(s.imgNote, `missing imgNote for ${s.id}`);
    assert.match(s.detailImg || "", /^https:\/\//, `missing https detailImg for ${s.id}`);
    assert.ok(s.detailImgNote, `missing detailImgNote for ${s.id}`);
    assert.notEqual(s.detailImg, s.img, `detailImg must differ from exterior img for ${s.id}`);
    assert.ok(s.hours && s.stay && s.desc && Array.isArray(s.tips) && s.tips.length > 0, `incomplete fields for ${s.id}`);
  }
});

test("courses reference valid spot IDs and preserve key hours, tax-refund, and coupon facts", () => {
  const tips = loadTips();
  const spotMap = new Map(tips.spots.map(s => [s.id, s]));
  assert.equal(tips.courses.length, 2);
  for (const course of tips.courses) {
    assert.ok(course.stopIds.length >= 2);
    for (const sid of course.stopIds) {
      assert.ok(spotMap.has(sid), `course ${course.id} references unknown spot ${sid}`);
    }
    for (const st of course.steps) {
      assert.ok(spotMap.has(st.spotId), `step references unknown spot ${st.spotId}`);
    }
  }

  assert.equal(spotMap.get("st_cosmeStellar").hours, "10:00~20:00");
  assert.match(spotMap.get("st_loftMoyuk").closingWarn, /20:30/);
  assert.equal(spotMap.get("st_satudora5").hours, "12:00~23:00");
  assert.equal(spotMap.get("st_daikoku5").hours, "10:05~22:50");

  const taxText = JSON.stringify(tips.taxRefund2026);
  assert.match(taxText, /2026년 11월/);
  assert.match(taxText, /수하물 위탁 전/);
  const couponText = JSON.stringify(tips.coupons);
  assert.match(couponText, /사츠도라/);
  assert.match(couponText, /5% ~ 7%/);
  assert.match(couponText, /마츠모토 키요시/);
});

test("loader, HTML 5-tab bar, and app.js map integration are wired properly", () => {
  const loader = fs.readFileSync(path.join(root, "plan-loader.js"), "utf8");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const app = fs.readFileSync(path.join(root, "app.js"), "utf8");

  assert.match(loader, /shopping-tips-data\.js/);

  // 5-tab layout preserved, 4th tab highlights girls shopping, Donki moved into collapsible bonus
  const tabMatches = html.match(/class="tab(?:\s+[^"]*)?"\s+data-view="/g) || [];
  assert.equal(tabMatches.length, 5, "tabbar must keep 5 tabs");
  assert.match(html, /data-view="shop"[^>]*>.*소녀쇼핑/s);
  assert.match(html, /id="shopTipsRoot"/);
  assert.match(html, /id="mapShopToggle"/);
  assert.match(html, /id="mapCourseBar"/);
  assert.match(html, /<details class="acc">\s*<summary>🐧 돈키호테 쇼핑 미션/);

  assert.match(app, /focusShoppingCourse/);
  assert.match(app, /"shoptips"/);
  assert.match(app, /renderShopTips/);
});
