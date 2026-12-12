const {test}=require("node:test");const assert=require("node:assert/strict");const fs=require("node:fs");const vm=require("node:vm");const path=require("node:path");
function snapshot(file="data.js"){return vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..",file),"utf8")+";({TRIP,PLACES,DAYS,DONKI,PACKING,PHRASES})");}

test("airport_floor_and_checkin_buffer",()=>{const d=snapshot();assert.match(d.PLACES.cts.tips.join(" "), /2층 연결통로/); assert.match(d.DAYS[4].items.find(x=>x.time==="13:15").text,/14:00까지/); assert.match(d.DAYS[4].items.find(x=>x.time==="14:30").text,/짐을 부치기 전에/);});

test("kappa_confirmed_booking_preserves_stop_timetable",()=>{
  let firstReservation;
  for(const [file,time] of [["data.js","09:54"],["data-plan-2.js","09:51"],["data-plan-3.js","09:54"]]){
    const item=snapshot(file).DAYS[4].items.find(x=>x.icon==="🚌");
    const option=item.options[0], r=option.busReservation;
    assert.equal(item.time,time);
    assert.match(option.text,/11:03/);
    assert.match(option.title,/✅ 예약 확정/);
    assert.match(option.text,/예약·결제 완료/);
    assert.doesNotMatch(option.text,/10석.*확보|판매 개시|오픈 즉시/);
    assert.equal(r.reservationNo,"70112000002");
    assert.equal(r.name,"Hyeon Hwang");
    assert.equal(r.dateJp,"2027年1月12日（火）09:45");
    assert.equal(r.routeJp,"定山渓湯の町 → 札幌駅");
    assert.equal(r.guestsJp,"大人9名・小人1名（合計10名）");
    assert.equal(r.paidJp,"¥13,870（税込）");
    assert.equal(r.officialUrl,"https://jotetsu.quicktrip.jp/bought");
    if(firstReservation) assert.equal(JSON.stringify(r),firstReservation);
    else firstReservation=JSON.stringify(r);
    assert.ok(!item.options[1].busReservation);
  }
});

test("cafe_actual_capacity_and_no_seat_guarantee",()=>{const d=snapshot();assert.match(d.PLACES.tokumitsuBisse.desc,/27석/); assert.ok(!JSON.stringify(d.PLACES.tokumitsuBisse).includes("40석")); const text=JSON.stringify(d.DAYS[1])+JSON.stringify(d.PLACES.tanukiGacha); assert.ok(!text.includes("자리 선점")); assert.ok(!text.includes("선점한 자리")); assert.match(text,/사전 문의/);});

test("kitaichi_lamps_not_seats_and_future_opening",()=>{const d=snapshot();assert.match(d.PLACES.kitaichiHall.desc,/167개의 석유램프/); assert.ok(!JSON.stringify(d.PLACES.kitaichiHall).includes("167석")); assert.ok(!JSON.stringify(d.DAYS[2]).includes("167석")); assert.match(d.PLACES.kitaichiHall.tips.join(" "),/15:30/);});

test("hanamomiji_dinner_kaiseki_not_buffet",()=>{const d=snapshot();const s=JSON.stringify(d.PLACES.hotelDinner); assert.match(s,/석식 가이세키·조식 뷔페/); assert.ok(!s.includes("라이브키친")); assert.ok(!s.includes("소프트아이스크림 무한")); assert.ok(!s.includes("뷔페\/코스")); assert.match(s,/실제 숙박 플랜 확인/);});

test("return_connection_no_false_buffer",()=>{const d=snapshot();const item=d.DAYS[2].items.find(x=>x.options?.[0]?.place==="kushidoriChuo"); assert.equal(item.time,"18:30"); assert.match(item.options[0].text,/19:00/); assert.ok(!item.options[0].text.includes("버퍼를 감안해 18:30 예약 권장")); assert.match(JSON.stringify(d.DAYS[2]),/25~30분/);});

test("weather_indoor_claims_are_conditional",()=>{const d=snapshot();assert.ok(!JSON.stringify(d.PLACES.odori).includes("100% 감상")); assert.ok(!JSON.stringify(d.DAYS[1]).includes("걱정 0%")); assert.ok(!JSON.stringify(d.DAYS[1]).includes("시로이 코이비토 파크 (전 구간 실내)")); assert.match(JSON.stringify(d.DAYS[1]),/야외 도보 약 7분/);});

test("samurai_ticket_time_not_confirmed",()=>{const d=snapshot();assert.match(d.PLACES.samuraiApia.tips[0],/10:45 발권 시작은 확인되지/); assert.ok(!JSON.stringify(d.DAYS[3]).includes("10:45 선행 발권 후")); assert.ok(!JSON.stringify(d.DAYS[3]).includes("정리권을 미리 발권해 두면 완벽"));});

test("pal_minor_entry_exit_and_private_room_scope",()=>{const d=snapshot();assert.match(d.PLACES.parfait.tips.join(" "),/22:00까지 입장·23:00까지 퇴점/); assert.ok(!d.PLACES.parfait.tips.join(" ").includes("23시까지 입장")); assert.match(d.PLACES.parfait.tips.join(" "),/카운터 6석 포함/);});
