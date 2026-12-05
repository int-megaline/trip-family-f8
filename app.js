/* 아버지 팔순 가족여행 — render & interaction (vanilla JS, 외부 라이브러리 없음) */
(function () {
  "use strict";
  var T = window.TRIP;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  var P = "fam80-";
  var fn = function (n) { return n ? '<sup class="fn"><a href="#fn' + n + '" data-jump="fn' + n + '">[' + n + "]</a></sup>" : ""; };
  var naver = function (q) { return "https://map.naver.com/p/search/" + encodeURIComponent(q); };
  var kakao = function (q) { return "https://map.kakao.com/?q=" + encodeURIComponent(q); };
  var kroute = function (a, b) { return "https://map.kakao.com/?sName=" + encodeURIComponent(a) + "&eName=" + encodeURIComponent(b); };
  var won = function (n) { return n.toLocaleString("ko-KR") + "원"; };
  var hm = function (m) { var h = Math.floor(m / 60), r = m % 60; return (h ? h + "시간 " : "") + (r ? r + "분" : (h ? "" : "0분")); };
  var reduceMotion = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var ICON = {
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 17h14M6 17l1.5-6h9L18 17M7 17v2M17 17v2"/><circle cx="8" cy="14" r=".6"/><circle cx="16" cy="14" r=".6"/></svg>',
    ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>'
  };
  var imgsrc = function (f, w) { return "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(f) + "?width=" + (w || 800); };
  var nimg = function (q) { return "https://search.naver.com/search.naver?where=image&query=" + encodeURIComponent(q); };
  function photo(key, q, cls) {
    var p = key && T.photos[key];
    if (p && p.src) return '<figure class="ph ' + (cls || "") + '"><img loading="lazy" decoding="async" alt="' + esc(p.cap) + '" src="' + esc(p.src) + '">' +
      '<figcaption><span>' + esc(p.cap) + '</span><em>' + esc(p.by) + " · " + esc(p.lic) + "</em></figcaption></figure>";
    if (p) return '<figure class="ph ' + (cls || "") + '"><img loading="lazy" decoding="async" alt="' + esc(p.cap) + '" src="' + imgsrc(p.f) + '" onerror="this.closest(\'figure\').classList.add(\'ph-err\')">' +
      '<figcaption><span>' + esc(p.cap) + '</span><a href="https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(p.f) + '" target="_blank" rel="noopener">© ' + esc(p.by) + " · " + esc(p.lic) + "</a></figcaption></figure>";
    if (q) return '<a class="ph ph-none ' + (cls || "") + '" target="_blank" rel="noopener" href="' + nimg(q) + '">' + ICON.ext + "<span>대표 사진 보기 (네이버 이미지)</span></a>";
    return "";
  }
  var DAYCLS = { d1: "dc1", d2: "dc2", d3: "dc3" };

  /* ---------- Theme ---------- */
  function sysDark() { return !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches); }
  function curDark() {
    var a = document.documentElement.getAttribute("data-theme");
    if (a === "dark") return true; if (a === "light") return false; return sysDark();
  }
  function applyTheme(t) {
    if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
    var b = $("#themeBtn"); if (!b) return;
    var dark = curDark();
    b.innerHTML = (dark
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>')
      + "<span>" + (dark ? "다크" : "라이트") + "</span>";
    b.setAttribute("aria-label", (dark ? "라이트" : "다크") + " 모드로 전환");
  }
  var theme = store.get(P + "theme") || "system";
  applyTheme(theme);

  /* ---------- 집계 ---------- */
  var dayTot = T.days.map(function (d) {
    var ls = T.legs.filter(function (l) { return l.d === d.id; });
    return { id: d.id, label: d.label, date: d.date, km: ls.reduce(function (a, l) { return a + l.km; }, 0), min: ls.reduce(function (a, l) { return a + l.min; }, 0) };
  });
  var totKm = dayTot.reduce(function (a, d) { return a + d.km; }, 0);
  var totMin = dayTot.reduce(function (a, d) { return a + d.min; }, 0);
  var tourCnt = T.days.reduce(function (a, d) { return a + d.items.filter(function (i) { return i.cat === "tour"; }).length; }, 0);

  /* ---------- Hero ---------- */
  function renderHero() {
    $("#heroTitle").textContent = T.title;
    $("#heroSub").textContent = T.period.label + " · " + T.period.nights + " · " + T.purpose;
    $("#travelers").innerHTML = T.travelers.map(function (p) {
      return '<span class="traveler' + (p.star ? " star" : "") + '">' + esc(p.name) + (p.role ? "<small>" + esc(p.role) + "</small>" : "") + "</span>";
    }).join("");
    var kp = [
      { k: "여행 기간", v: T.period.nights, s: "12/04(금) 11:00 ~ 12/06(일) 14:00" },
      { k: "총 주행거리 (추정)", v: "약 " + totKm.toLocaleString() + "km", s: "운전 약 " + hm(totMin) + " · 팰리세이드" },
      { k: "관광 일정", v: tourCnt + "곳", s: "군산 · 구례 · 순천 · 여수 · 전주" },
      { k: "숙소", v: "블루망고", s: "루프탑 · 2박 · 총 43만원" }
    ];
    $("#kpis").innerHTML = kp.map(function (k) {
      return '<div class="card kpi"><div class="k">' + esc(k.k) + '</div><div class="v">' + esc(k.v) + '</div><div class="s">' + esc(k.s) + "</div></div>";
    }).join("");
    $("#dayCards").innerHTML = T.days.map(function (d, i) {
      var t = dayTot[i];
      return '<button type="button" class="card day-card ' + DAYCLS[d.id] + '" data-goday="' + d.id + '">' +
        '<span class="dc-hd"><b>' + d.label + "</b><em>" + esc(d.date) + "</em></span>" +
        '<span class="dc-t">' + esc(d.theme) + "</span>" +
        '<span class="dc-s">' + esc(d.summary) + "</span>" +
        '<span class="dc-m"><span>' + t.km + "km</span><span>운전 " + hm(t.min) + "</span><span>일정 보기 →</span></span></button>";
    }).join("");
    $("#weatherCard").innerHTML =
      '<div><b>12월 초 남부 날씨 대비</b><p class="small muted">출발 전 기상청 중기 · 단기 예보 확인 필요' + fn(22) + ". 아침 영하권 · 해안 강풍 가능 → 부모님 방한 철저. 눈 예보 시 화엄사 · 고속도로 구간 시간 여유 추가.</p></div>" +
      '<div class="links"><a class="chip-link" target="_blank" rel="noopener" href="https://www.weather.go.kr">' + ICON.ext + "기상청 날씨누리</a></div>";
  }
  function tickHero() {
    var now = Date.now(), dep = Date.parse(T.departAt), ret = Date.parse(T.returnAt);
    var big = $("#ddayBig"), lbl = $("#ddayLbl"), pill = $("#statusPill");
    if (now < dep) {
      var ms = dep - now, d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5);
      big.textContent = d > 0 ? "D-" + d : "D-DAY";
      lbl.textContent = "출발까지 " + d + "일 " + h + "시간 (12/04 11:00 원주)";
      pill.textContent = "출발 전";
    } else if (now <= ret) {
      var day = Math.floor((now - Date.parse(T.tripStart)) / 864e5) + 1;
      big.textContent = "DAY " + Math.min(Math.max(day, 1), 3);
      lbl.textContent = "여행 진행 중 · 안전 운전";
      pill.textContent = "진행 중";
    } else {
      big.textContent = "완료";
      lbl.textContent = "여행 종료 · 사진 공유 앨범 정리";
      pill.textContent = "종료";
    }
  }

  /* ---------- Route: 개략도 ---------- */
  function renderMap() {
    var by = {}; T.places.forEach(function (p) { by[p.k] = p; });
    /* 패널별 범위 · 라벨 위치(dx,dy: 라벨 오프셋, a: 정렬) */
    var PANELS = [
      { el: "#routeMap", lat: [34.3, 37.6], lon: [126.0, 128.7], ar: 1.05, skip: { drama: 1, bay: 1, nagan: 1, yeosu: 1, mega: 1 },
        lab: { wonju: [-10, 4, "end"], gunsan: [-10, 4, "end"], jeonju: [10, 4, "start"], resort: [10, 4, "start"] },
        box: [34.66, 35.0, 127.28, 127.82] },
      { el: "#routeZoom", lat: [34.64, 35.0], lon: [127.24, 127.86], ar: 0.7, skip: { wonju: 1, gunsan: 1, jeonju: 1 },
        lab: { mega: [10, -8, "start"], nagan: [-10, 4, "end"], drama: [10, -6, "start"], bay: [-10, 14, "end"], yeosu: [-10, -4, "end"], resort: [10, 14, "start"] } }
    ];
    var draws = PANELS.map(function (P0) {
      var box = $(P0.el);
      var draw = function () {
        var W = box.clientWidth || 340, H = Math.round(Math.max(260, Math.min(440, W * P0.ar)));
        box.style.height = H + "px";
        var pad = 30, lat1 = P0.lat[1], lon0 = P0.lon[0];
        var k = Math.min((W - pad * 2) / (P0.lon[1] - lon0), (H - pad * 2) / (lat1 - P0.lat[0]));
        var ox = (W - (P0.lon[1] - lon0) * k) / 2, oy = (H - (lat1 - P0.lat[0]) * k) / 2;
        var px = function (lat, lon) { return [ox + (lon - lon0) * k, oy + (lat1 - lat) * k]; };
        var s = '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="일자별 동선 개략도">';
        s += '<rect class="sea" width="' + W + '" height="' + H + '"/>';
        if (window.KGEO) {
          var line = function (r, close) { return r.map(function (q, i) { var c = px(q[1], q[0]); return (i ? "L" : "M") + c[0].toFixed(1) + " " + c[1].toFixed(1); }).join("") + (close ? "Z" : ""); };
          s += '<path class="land" d="' + KGEO.land.map(function (r) { return line(r, true); }).join("") + '"/>';
          s += '<path class="border" d="' + KGEO.border.map(function (r) { return line(r, false); }).join("") + '"/>';
          s += '<text class="sea-t" x="' + px(35.2, 126.25)[0] + '" y="' + px(35.2, 126.25)[1] + '">서해</text>';
          s += '<text class="sea-t" x="' + px(34.45, 127.9)[0] + '" y="' + px(34.45, 127.9)[1] + '">남해</text>';
        }
        for (var la = Math.ceil(P0.lat[0] * 2) / 2; la <= lat1; la += 0.5) {
          if (P0.lat[1] - P0.lat[0] > 2 && la % 1) continue;
          var y = px(la, lon0)[1]; s += '<line class="gl" x1="0" x2="' + W + '" y1="' + y + '" y2="' + y + '"/><text class="gt" x="4" y="' + (y - 4) + '">' + la.toFixed(la % 1 ? 1 : 0) + "°N</text>";
        }
        if (P0.box) {
          var a = px(P0.box[1], P0.box[2]), b = px(P0.box[0], P0.box[3]);
          s += '<rect class="zbox" x="' + a[0] + '" y="' + a[1] + '" width="' + (b[0] - a[0]) + '" height="' + (b[1] - a[1]) + '" rx="6"/><text class="gt" x="' + (a[0] - 4) + '" y="' + (b[1] + 12) + '" text-anchor="end">확대 ↓</text>';
        }
        ["d1", "d2", "d3"].forEach(function (d) {
          var pts = T.routes[d].map(function (kk) { var p = by[kk]; return px(p.lat, p.lon).map(function (v) { return v.toFixed(1); }).join(","); });
          s += '<polyline class="rt ' + DAYCLS[d] + (curMap === d || curMap === "all" ? "" : " dim") + '" points="' + pts.join(" ") + '"/>';
        });
        T.places.forEach(function (p) {
          if (P0.skip[p.k]) return;
          var c = px(p.lat, p.lon), on = curMap === "all" || p.d.indexOf(curMap) > -1, L = P0.lab[p.k] || [10, 4, "start"];
          s += '<g class="pt' + (on ? "" : " dim") + (p.k === "resort" ? " home" : "") + '"><circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + (p.k === "resort" || p.k === "wonju" ? 6 : 4.5) + '"/>' +
            '<text x="' + (c[0] + L[0]) + '" y="' + (c[1] + L[1]) + '" text-anchor="' + L[2] + '">' + esc(p.n) + "</text></g>";
        });
        box.innerHTML = s + "</svg>";
      };
      draw();
      if (window.ResizeObserver) { var ro = new ResizeObserver(draw); ro.observe(box); } else window.addEventListener("resize", draw);
      return draw;
    });
    var drawAll = function () { draws.forEach(function (f) { f(); }); };
    renderMap.draw = drawAll;
    var lg = $("#mapLegend");
    lg.innerHTML = [["all", "전체"], ["d1", "Day 1"], ["d2", "Day 2"], ["d3", "Day 3"]].map(function (x) {
      return '<button type="button" class="lg-btn ' + (DAYCLS[x[0]] || "") + (curMap === x[0] ? " on" : "") + '" data-map="' + x[0] + '"><i></i>' + x[1] + "</button>";
    }).join("");
    lg.addEventListener("click", function (e) {
      var b = e.target.closest("[data-map]"); if (!b) return;
      curMap = b.getAttribute("data-map");
      $$(".lg-btn", lg).forEach(function (x) { x.classList.toggle("on", x === b); });
      drawAll();
    });
  }
  var curMap = "all";

  /* ---------- Route: 차트 ---------- */
  function renderCharts() {
    var mx = 500;
    $("#kmChart").innerHTML = '<div class="hbars">' + dayTot.map(function (d) {
      return '<div class="hbar ' + DAYCLS[d.id] + '"><span class="lb">' + d.label + " <small>" + esc(d.date) + '</small></span><div class="tr"><div class="fl" style="width:' + (d.km / mx * 100) + '%"></div></div><span class="vv">' + d.km + "</span></div>";
    }).join("") + '</div><div class="haxis"><span></span><div class="ticks"><span>0</span><span>100</span><span>200</span><span>300</span><span>400</span><span>500</span></div><span></span></div>';

    var box = $("#hrChart");
    var draw = function () {
      var W = box.clientWidth || 320, H = 200, L = 34, R = 42, Tp = 14, B = 28;
      var iw = W - L - R, ih = H - Tp - B, n = dayTot.length, bw = Math.min(54, iw / n * 0.5);
      var hMax = 7, kMax = 1200, cum = 0;
      var s = '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="일별 운전시간 막대와 누적 주행거리 선">';
      for (var g = 0; g <= hMax; g += 1) {
        var y = Tp + ih - g / hMax * ih;
        s += '<line class="gl" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/>';
        if (g % 2 === 1 || g === 0) s += '<text class="gt" x="' + (L - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + g + "h</text>";
      }
      for (var c = 0; c <= kMax; c += 400) { var yy = Tp + ih - c / kMax * ih; s += '<text class="gt" x="' + (W - R + 6) + '" y="' + (yy + 4) + '">' + c + "</text>"; }
      var pts = [];
      dayTot.forEach(function (d, i) {
        var cx = L + iw / n * (i + 0.5), hh = d.min / 60, bh = hh / hMax * ih;
        cum += d.km;
        s += '<rect class="bar ' + DAYCLS[d.id] + '" x="' + (cx - bw / 2) + '" y="' + (Tp + ih - bh) + '" width="' + bw + '" height="' + bh + '" rx="3"><title>' + d.label + " 운전 약 " + hm(d.min) + "</title></rect>";
        s += '<text class="val" x="' + cx + '" y="' + (Tp + ih - 8) + '" text-anchor="middle">' + hh.toFixed(1) + "h</text>";
        s += '<text class="gt" x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle">' + d.label + "</text>";
        pts.push([cx, Tp + ih - cum / kMax * ih, cum]);
      });
      s += '<polyline class="cum" points="' + pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ") + '"/>';
      pts.forEach(function (p) { s += '<circle class="cum-pt" cx="' + p[0] + '" cy="' + p[1] + '" r="3.5"><title>누적 ' + p[2] + 'km</title></circle><text class="cum-t" x="' + (p[0] - 7) + '" y="' + (p[1] - 8) + '" text-anchor="end">' + p[2] + "km</text>"; });
      box.innerHTML = s + "</svg>";
    };
    draw();
    if (window.ResizeObserver) { var ro2 = new ResizeObserver(draw); ro2.observe(box); }
  }

  /* ---------- Route: 구간표 ---------- */
  function renderLegs() {
    var td = function (l, v, cls) { return '<td data-l="' + l + '" class="' + (cls || "") + '">' + v + "</td>"; };
    $("#legTable").innerHTML = "<thead><tr><th>일자</th><th>출발</th><th>도착</th><th>거리</th><th>예상 소요</th><th>길찾기</th></tr></thead><tbody>" +
      T.legs.map(function (l) {
        var d = T.days.filter(function (x) { return x.id === l.d; })[0];
        var long = l.min >= 120;
        return '<tr class="' + DAYCLS[l.d] + '">' +
          '<td class="org-cell"><i></i>' + d.label + "<small>" + esc(d.date) + "</small></td>" +
          td("출발", esc(l.from)) + td("도착", esc(l.to)) +
          td("거리", "약 " + l.km + "km" + fn(l.fn), "num") +
          td("예상 소요", hm(l.min) + (long ? ' <em class="tbd">휴식 권장</em>' : ""), "num") +
          td("길찾기", '<a class="chip-link" target="_blank" rel="noopener" href="' + kroute(l.from.replace(/\(.*\)/, ""), l.to.replace(/\(.*\)/, "")) + '">' + ICON.ext + "카카오맵</a>") + "</tr>";
      }).join("") + "</tbody>";
    $("#driveNotes").innerHTML = [
      "2시간 이상 구간(Day 1 2구간 · Day 3 2구간)은 휴게소에서 운전자 휴식 필수 — 운전 담당 1인(나) 기준",
      "최장 연속 이동: 원주 → 군산 / 군산 → 여수 / 전주 → 원주 각 약 2시간 50분 → 부모님 휴식 겸 휴게소 1회 필수",
      "Day 2는 숙소 기준 최대 약 1시간 5분(돌산 → 낙안읍성) 이내로 구성 — 요청 조건(2시간 이내) 충족",
      "Day 3 일요일 상행 정체 시 원주 도착 14:30 전후 가능 → 14:00 엄수 필요 시 경기전 생략 후 비빔밥 점심만(Plan B)",
      "거리 · 시간은 Rome2Rio 구간값 기반 합산 추정치 — 당일 내비게이션 기준으로 재확인"
    ].map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("");
  }

  /* ---------- Schedule ---------- */
  var CAT = { move: "이동", tour: "관광", meal: "식사", rest: "숙소 · 휴식" };
  var curDay = store.get(P + "day") || "d1";
  function placeLinks(it) {
    if (!it.q) return "";
    return '<div class="links"><a class="chip-link" target="_blank" rel="noopener" href="' + esc(it.url || naver(it.q)) + '">' + ICON.ext + "네이버 지도</a>" +
      '<a class="chip-link" target="_blank" rel="noopener" href="' + kakao(it.q) + '">' + ICON.ext + "카카오맵</a></div>";
  }
  function renderDayTabs() {
    $("#dayTabs").innerHTML = T.days.map(function (d) {
      return '<button class="day-tab" role="tab" aria-selected="' + (d.id === curDay) + '" data-day="' + d.id + '"><b>' + d.label + " · " + d.date + "</b><span>" + esc(d.theme) + "</span></button>";
    }).join("");
  }
  function renderGantt(day) {
    var x0 = 6, x1 = 22, W = 720, L = 8, R = 8, top = 18, barH = 30;
    var sx = function (h) { return L + (h - x0) / (x1 - x0) * (W - L - R); };
    var svg = '<svg viewBox="0 0 ' + W + ' 76" role="img" aria-label="' + esc(day.label) + ' 시간대별 일정 막대">';
    for (var h = x0; h <= x1; h += 2) {
      var x = sx(h);
      svg += '<line class="grid" x1="' + x + '" x2="' + x + '" y1="' + (top - 4) + '" y2="' + (top + barH + 4) + '"/>';
      svg += '<text x="' + x + '" y="' + (top + barH + 18) + '" text-anchor="' + (h === x0 ? "start" : h === x1 ? "end" : "middle") + '">' + (h < 10 ? "0" : "") + h + ":00</text>";
    }
    day.items.forEach(function (it, i) {
      var a = sx(it.h[0]), b = sx(it.h[1]);
      svg += '<rect class="seg c-' + it.cat + '" style="fill:var(--c)" x="' + a + '" y="' + top + '" width="' + Math.max(b - a - 1, 2) + '" height="' + barH + '" rx="3" data-i="' + i + '" tabindex="0"><title>' + esc(it.t + " · " + it.tag) + "</title></rect>";
    });
    svg += "</svg>";
    var cats = {}; day.items.forEach(function (it) { cats[it.cat] = 1; });
    $("#gantt").innerHTML =
      '<div class="gantt-head"><b>' + day.label + " 시간 배분 (06:00 ~ 22:00)</b>" +
      '<div class="legend">' + Object.keys(cats).map(function (c) { return '<span class="c-' + c + '"><i style="background:var(--c)"></i>' + CAT[c] + "</span>"; }).join("") + "</div></div>" +
      '<div class="gantt-wrap">' + svg + "</div>";
    $$(".seg", $("#gantt")).forEach(function (el) {
      var i = el.getAttribute("data-i");
      el.addEventListener("mouseenter", function () { if (!gtipPinned) showGtip(el, day, i, false); });
      el.addEventListener("mouseleave", function () { if (!gtipPinned) hideGtip(); });
      el.addEventListener("click", function (e) { e.stopPropagation(); showGtip(el, day, i, true); });
      el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showGtip(el, day, i, true); } });
    });
  }
  var gtipPinned = false;
  function gtipEl() {
    var t = $("#gtip");
    if (!t) {
      t = document.createElement("div"); t.id = "gtip"; t.hidden = true; t.setAttribute("role", "dialog"); t.setAttribute("aria-label", "일정 요약");
      document.body.appendChild(t);
      t.addEventListener("click", function (e) {
        e.stopPropagation();
        if (e.target.closest(".gtip-x")) { hideGtip(); return; }
        var go = e.target.closest("[data-goev]");
        if (go) { hideGtip(); goEvent(go.getAttribute("data-goev")); }
      });
    }
    return t;
  }
  function showGtip(el, day, i, pin) {
    var it = day.items[+i], t = gtipEl();
    gtipPinned = pin; t.classList.toggle("pinned", pin);
    t.innerHTML =
      '<div class="gtip-hd"><b>' + esc(it.t) + '</b><span class="ev-tag c-' + it.cat + '">' + esc(it.tag) + "</span>" +
        (pin ? '<button type="button" class="gtip-x" aria-label="닫기">×</button>' : "") + "</div>" +
      '<div class="gtip-tt">' + esc(it.title) + "</div>" +
      '<div class="gtip-pl">' + esc(it.place) + "</div>" +
      (pin ? '<button type="button" class="gtip-go" data-goev="ev-' + day.id + "-" + i + '">상세 일정 보기 ↓</button>'
           : '<div class="gtip-hint">클릭하면 상세 일정 보기 링크 표시</div>');
    t.hidden = false;
    var r = el.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight;
    var x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
    var y = r.top - h - 8; if (y < 64) y = r.bottom + 8;
    t.style.left = x + "px"; t.style.top = y + "px";
    if (pin) { var g = t.querySelector(".gtip-go"); g && g.focus({ preventScroll: true }); }
  }
  function hideGtip() { var t = $("#gtip"); if (t) t.hidden = true; gtipPinned = false; }
  function goEvent(id) {
    var target = document.getElementById(id); if (!target) return;
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    target.classList.remove("flash"); void target.offsetWidth; target.classList.add("flash");
  }
  function splitTime(t) { var p = t.split("~"); return "<span>" + p[0].trim() + "</span><span>~ " + (p[1] || "").trim() + "</span>"; }
  function renderDay() {
    var day = T.days.filter(function (d) { return d.id === curDay; })[0] || T.days[0];
    $$(".day-tab").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-day") === day.id); });
    renderGantt(day); renderBrief(day);
    $("#timeline").innerHTML = day.items.map(function (it, i) {
      return '<li class="card ev c-' + it.cat + '" id="ev-' + day.id + "-" + i + '" data-s="' + it.s + '" data-e="' + it.e + '">' +
        '<div class="ev-time"><div class="t">' + splitTime(it.t) + '</div><span class="ev-tag">' + esc(it.tag) + '</span><span class="now-badge" hidden>● NOW</span></div>' +
        '<div class="ev-body">' + photo(it.ph, it.phq, "ev-ph") + '<h3>' + esc(it.title) + fn(it.info ? 0 : it.fnInfo) + "</h3>" +
          '<div class="ev-meta"><span>' + ICON.pin + esc(it.place) + "</span>" +
          (it.by && it.by !== "-" ? "<span>" + ICON.car + esc(it.by) + "</span>" : "") + "</div>" +
          (it.info ? '<div class="ev-info"><div class="ev-info-hd">장소 정보' + fn(it.fnInfo) + "</div><dl>" + it.info.map(function (r) { return "<div><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl></div>" : "") +
          placeLinks(it) +
          (it.memo ? '<details class="memo"><summary>메모 · 팁</summary><p>' + esc(it.memo) + "</p></details>" : "") +
        "</div></li>";
    }).join("");
    markNow();
  }
  function markNow() {
    var now = Date.now();
    $$("#timeline .ev").forEach(function (li) {
      var s = Date.parse(li.getAttribute("data-s")), e = Date.parse(li.getAttribute("data-e"));
      var on = now >= s && now < e;
      li.classList.toggle("now", on); li.classList.toggle("past", now >= e);
      li.querySelector(".now-badge").hidden = !on;
    });
  }
  function autoDay() {
    var now = Date.now();
    for (var i = 0; i < T.days.length; i++) {
      var its = T.days[i].items, last = its[its.length - 1];
      if (now < Date.parse(last.e) && now >= Date.parse(its[0].s) - 6 * 36e5) return T.days[i].id;
    }
    return null;
  }
  /* ---------- 지금 · 다음 일정 ---------- */
  function allItems() {
    var out = [];
    T.days.forEach(function (d) { d.items.forEach(function (it, i) { out.push({ d: d, it: it, i: i }); }); });
    return out;
  }
  function rel(ms) {
    var m = Math.round(ms / 60000);
    if (m < 60) return m + "분 후";
    var h = Math.floor(m / 60), r = m % 60;
    if (h < 24) return h + "시간" + (r ? " " + r + "분" : "") + " 후";
    return Math.floor(h / 24) + "일 " + (h % 24) + "시간 후";
  }
  function nowNext() {
    var t = Date.now(), cur = null, nxt = null;
    allItems().forEach(function (x) {
      var s = Date.parse(x.it.s), e = Date.parse(x.it.e);
      if (t >= s && t < e) cur = x;
      if (s > t && (!nxt || s < Date.parse(nxt.it.s))) nxt = x;
    });
    return { cur: cur, nxt: nxt, t: t };
  }
  function nnRow(x, label, sub2) {
    if (!x) return "";
    return '<button type="button" class="nn-row c-' + x.it.cat + '" data-goev="ev-' + x.d.id + "-" + x.i + '" data-day="' + x.d.id + '">' +
      '<span class="nn-lb">' + label + '</span><span class="nn-t">' + esc(x.d.label + " · " + x.it.t) + '</span>' +
      '<b>' + esc(x.it.title) + '</b><span class="nn-pl">' + esc(x.it.place) + (sub2 ? " · " + sub2 : "") + "</span></button>";
  }
  function renderNow() {
    var n = nowNext(), html;
    if (!n.cur && !n.nxt) html = '<div class="nn-empty">여행 일정 모두 완료 · 수고 많으셨습니다</div>';
    else html = nnRow(n.cur, "지금", "") + nnRow(n.nxt, n.cur ? "다음" : "다음 일정", n.nxt ? rel(Date.parse(n.nxt.it.s) - n.t) : "");
    var c = $("#nowCard"); if (c) c.innerHTML = '<div class="nn-hd"><b>지금 · 다음 일정</b><span>' + new Date().toTimeString().slice(0, 5) + " 기준</span></div>" + html +
      (n.cur && n.cur.it.q ? '<div class="links nn-links"><a class="chip-link" target="_blank" rel="noopener" href="' + naver(n.cur.it.q) + '">' + ICON.ext + '네이버 지도</a><a class="chip-link" target="_blank" rel="noopener" href="' + kakao(n.cur.it.q) + '">' + ICON.ext + "카카오맵</a></div>" : "");
    var s = $("#sideNow"); if (s) s.innerHTML = '<div class="nn-hd"><b>지금 · 다음</b></div>' + (html);
  }
  function renderBrief(day) {
    var ls = T.legs.filter(function (l) { return l.d === day.id; });
    var km = ls.reduce(function (s, l) { return s + l.km; }, 0), mn = ls.reduce(function (s, l) { return s + l.min; }, 0);
    var tours = day.items.filter(function (i) { return i.cat === "tour"; }).length, meals = day.items.filter(function (i) { return i.cat === "meal"; }).length;
    $("#dayBrief").innerHTML = '<div class="db-hd ' + DAYCLS[day.id] + '"><b>' + day.label + " · " + esc(day.date) + "</b><span>" + esc(day.theme) + "</span></div>" +
      '<div class="db-kpi"><div><span>주행</span><b>' + km + 'km</b></div><div><span>운전</span><b>' + hm(mn) + '</b></div><div><span>관광 · 식사</span><b>' + tours + " · " + meals + "</b></div></div>" +
      '<ol class="db-legs">' + ls.map(function (l) { return "<li><span>" + esc(l.from) + " → " + esc(l.to) + "</span><em>" + l.km + "km · " + hm(l.min) + "</em></li>"; }).join("") + "</ol>";
  }

  function goDay(id) { curDay = id; store.set(P + "day", curDay); renderDay(); jump("schedule"); }

  /* ---------- Hotel ---------- */
  function renderHotel() {
    var h = T.hotel;
    $("#hotelPick").innerHTML =
      '<div class="main">' + photo(h.ph, null, "hotel-ph") + '<div class="label">Booked · ' + esc(h.status) + '</div><h3>' + esc(h.name) + fn(1) + '</h3><div class="en">' + esc(h.room) + " · " + esc(h.nights) + "</div>" +
      '<div class="deal"><div><span>요금</span><b>' + esc(h.price) + "</b></div><div><span>입 · 퇴실</span><b>" + esc(h.inout) + "</b></div></div>" +
      '<dl class="kv hk"><div><dt>주소</dt><dd>' + esc(h.addr) + '</dd></div><div><dt>대표 전화</dt><dd class="mono">' + esc(h.tel) + fn(1) + "</dd></div></dl>" +
      '<div class="links"><a class="chip-link" target="_blank" rel="noopener" href="' + naver(h.q) + '">' + ICON.ext + "네이버 지도</a>" +
      '<a class="chip-link" target="_blank" rel="noopener" href="' + kakao(h.q) + '">' + ICON.ext + "카카오맵</a>" +
      '<button class="chip-link" type="button" data-copy="' + esc(h.addr) + '">주소 복사</button></div></div>' +
      '<ul class="reasons">' + h.rules.map(function (r) { return '<li class="' + (r.warn ? "warn" : "") + '"><b>' + esc(r.k) + "</b><span>" + esc(r.v) + "</span></li>"; }).join("") + "</ul>";
    $("#hotelFac").innerHTML = h.facilities.map(function (f) { return '<span class="fact">' + esc(f) + "</span>"; }).join("") + fn(25);
  }

  /* ---------- Food ---------- */
  function renderFood() {
    $("#foodGrid").innerHTML = T.foods.map(function (f) {
      return '<article class="card food' + (f.star ? " star" : "") + '">' + photo(f.ph, f.phq, "fd-ph") + '<div class="fd-d">' + esc(f.d) + "</div>" +
        "<h4>" + esc(f.name) + fn(f.fn) + "<small>" + esc(f.area) + "</small></h4>" +
        '<dl class="kv"><div><dt>메뉴</dt><dd>' + esc(f.menu) + "</dd></div><div><dt>영업</dt><dd>" + esc(f.hours) + "</dd></div><div><dt>메모</dt><dd>" + esc(f.note) + "</dd></div>" +
        (f.tel ? '<div><dt>전화</dt><dd class="mono">' + esc(f.tel) + "</dd></div>" : "") + "</dl>" +
        '<div class="links"><a class="chip-link" target="_blank" rel="noopener" href="' + esc(f.url || naver(f.q)) + '">' + ICON.ext + "네이버 지도</a>" +
        '<a class="chip-link" target="_blank" rel="noopener" href="' + kakao(f.q) + '">' + ICON.ext + "카카오맵</a></div></article>";
    }).join("");
    var paid = 3, sum = 0;
    var rows = T.fees.map(function (f) {
      var v = f.adult == null ? "현장 확인" : f.adult === 0 ? "무료" : won(f.adult);
      var t = f.adult == null ? "–" : f.adult === 0 ? "0원" : won(f.adult * paid);
      if (f.adult && !f.opt) sum += f.adult * paid;
      return '<div class="fee-row' + (f.opt ? " opt" : "") + '"><span>' + esc(f.n) + fn(f.fn) + '</span><span class="num">' + v + '</span><b class="num">' + t + "</b></div>";
    }).join("");
    $("#feeCard").innerHTML =
      '<div class="fee-row hd"><span>장소</span><span>성인 1인</span><span>자녀 3인</span></div>' + rows +
      '<div class="fee-row tot"><span>합계 (선택 · 현장 확인 항목 제외)</span><span></span><b class="num">' + won(sum) + "</b></div>" +
      '<p class="small muted">부모님은 만 65세 이상 무료 기준 (신분증 지참) · 주차비 별도. 순천만습지는 국가정원 통합권 요금 현장 확인' + fn(23) + ".</p>";
  }

  /* ---------- Checklist ---------- */
  var CK = P + "checks";
  var checks = (function () { try { return JSON.parse(store.get(CK) || "{}") || {}; } catch (e) { return {}; } })();
  function renderChecks() {
    $("#checks").innerHTML = T.checklist.map(function (c) {
      return '<li class="card chk-card"><label class="chk' + (checks[c.id] ? " done" : "") + '" for="' + c.id + '"><input type="checkbox" id="' + c.id + '"' + (checks[c.id] ? " checked" : "") + ">" +
        '<div><div class="top-row"><span class="cat">[' + esc(c.cat) + "]</span><b>" + esc(c.name) + "</b></div><p>" + esc(c.detail) + "</p></div></label>" +
        '<div class="ck-memo" data-memo="' + c.id + '"><label class="sr" for="m-' + c.id + '">' + esc(c.name) + ' 메모</label>' +
        '<textarea id="m-' + c.id + '" rows="2" placeholder="메모 입력 (가족 모두에게 공유)"></textarea>' +
        '<div class="ck-memo-ft"><span class="ck-st" aria-live="polite"></span></div></div></li>';
    }).join("");
    updateProgress();
  }
  /* 체크 상태 서버 동기화 — 메모와 같은 컬렉션에 문서 ID c101~c1xx 로 저장 (text "1" = 완료)
     기존 Firestore 규칙(ID c+숫자 · text/at 필드)을 그대로 사용 */
  var ckKey = function (id) { return "c" + (100 + parseInt(id.slice(1), 10)); };
  var ckFromKey = function (k) { var n = parseInt(k.slice(1), 10); return n > 100 ? "c" + (n - 100) : null; };
  function paintCheck(id) {
    var inp = document.getElementById(id); if (!inp) return;
    inp.checked = !!checks[id]; inp.closest(".chk").classList.toggle("done", !!checks[id]);
  }
  function setupCheckSync() {
    T.checklist.forEach(function (c) { var v = Memo.get(ckKey(c.id)); if (v) checks[c.id] = v.text === "1"; paintCheck(c.id); });
    updateProgress();
    Memo.on(function (k, v) {
      var id = ckFromKey(k); if (!id || !document.getElementById(id)) return;
      checks[id] = !!(v && v.text === "1"); store.set(CK, JSON.stringify(checks)); paintCheck(id); updateProgress();
    });
    /* 최초 연결 시: 이 기기에만 체크돼 있고 서버에 기록이 없는 항목은 서버로 올림 (1회) */
    Memo.onReady(function () {
      if (store.get(P + "ckmig")) return;
      T.checklist.forEach(function (c) { if (checks[c.id] && !Memo.has(ckKey(c.id))) Memo.set(ckKey(c.id), "1"); });
      store.set(P + "ckmig", "1");
    });
  }
  function updateProgress() {
    var n = T.checklist.length, d = T.checklist.filter(function (c) { return checks[c.id]; }).length;
    $("#ckCnt").textContent = d + " / " + n; $("#ckBar").style.width = (d / n * 100) + "%";
  }

  /* ---------- 공유 메모 (서버 저장 · 실시간 동기화) ----------
     sync-config.js 의 window.FAM_SYNC 에 Firebase 설정이 있으면 Firestore 에 저장,
     없으면 이 기기에만 임시 저장 (서버 연결 후 자동 업로드) */
  var Memo = (function () {
    var LK = P + "memos", cache = {}, db = null, col = null, mode = "local", listeners = [], readyFns = [], firstSnap = false;
    try { cache = JSON.parse(store.get(LK) || "{}") || {}; } catch (e) { cache = {}; }
    var saveLocal = function () { store.set(LK, JSON.stringify(cache)); };
    var emit = function (id) { listeners.forEach(function (f) { f(id, cache[id]); }); };
    var load = function (src) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); };
    function connect() {
      var S = window.FAM_SYNC;
      if (!S || !S.firebase || !S.firebase.apiKey) { setMode("local"); return; }
      var V = "https://www.gstatic.com/firebasejs/10.12.5/";
      setMode("connecting");
      load(V + "firebase-app-compat.js").then(function () { return load(V + "firebase-firestore-compat.js"); }).then(function () {
        return S.anonymousAuth ? load(V + "firebase-auth-compat.js") : null;
      }).then(function () {
        var app = firebase.initializeApp(S.firebase, "fam80");
        db = app.firestore();
        try { db.enablePersistence({ synchronizeTabs: true }).catch(function () {}); } catch (e) {}
        var ready = S.anonymousAuth ? app.auth().signInAnonymously() : Promise.resolve();
        return ready.then(function () {
          col = db.collection(S.collection || "fam80_trip_memos");
          col.onSnapshot(function (snap) {
            snap.docChanges().forEach(function (ch) {
              var v = ch.doc.data() || {};
              var loc = cache[ch.doc.id];
              if (loc && loc.pending && (loc.at || 0) > (v.at || 0)) return;
              cache[ch.doc.id] = { text: v.text || "", at: v.at || 0 }; emit(ch.doc.id);
            });
            saveLocal(); setMode("server");
            if (!firstSnap) { firstSnap = true; readyFns.forEach(function (f) { f(); }); }
          }, function () { setMode("error"); });
          Object.keys(cache).forEach(function (id) { if (cache[id].pending) push(id); });
        });
      }).catch(function () { setMode("error"); });
    }
    function push(id) {
      var v = cache[id]; if (!col || !v) return;
      col.doc(id).set({ text: v.text, at: v.at }).then(function () { if (cache[id] === v) { delete v.pending; saveLocal(); emit(id); } }, function () { setMode("error"); });
    }
    function setMode(m) { mode = m; var b = $("#syncState"); if (!b) return;
      var T0 = { local: ["로컬", "서버 미연결 · 이 기기에만 저장 중"], connecting: ["연결 중", "서버 연결 중…"], server: ["동기화", "서버 저장 · 모든 기기에서 확인 가능"], error: ["오류", "서버 연결 실패 · 이 기기에 임시 저장 (재접속 시 업로드)"] }[m];
      b.className = "sync-state s-" + m; b.innerHTML = "<b>" + T0[0] + "</b><span>" + T0[1] + "</span>"; }
    return {
      init: connect,
      get: function (id) { return cache[id]; },
      set: function (id, text) { cache[id] = { text: text, at: Date.now(), pending: true }; saveLocal(); if (col) push(id); emit(id); },
      on: function (f) { listeners.push(f); },
      onReady: function (f) { readyFns.push(f); },
      has: function (id) { return Object.prototype.hasOwnProperty.call(cache, id); },
      mode: function () { return mode; }
    };
  })();
  function fmtAt(t) { if (!t) return ""; var d = new Date(t); return (d.getMonth() + 1) + "/" + d.getDate() + " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
  function paintMemo(id) {
    var box = document.querySelector('[data-memo="' + id + '"]'); if (!box) return;
    var ta = box.querySelector("textarea"), st = box.querySelector(".ck-st"), v = Memo.get(id);
    if (document.activeElement !== ta) ta.value = v ? v.text : "";
    box.classList.toggle("has", !!(v && v.text));
    st.textContent = !v ? "" : v.pending ? (Memo.mode() === "server" ? "저장 중…" : "이 기기에 저장됨 · " + fmtAt(v.at)) : "서버 저장됨 · " + fmtAt(v.at);
  }
  function setupMemos() {
    T.checklist.forEach(function (c) { paintMemo(c.id); });
    Memo.on(function (id) { paintMemo(id); });
    var timers = {};
    $("#checks").addEventListener("input", function (e) {
      var box = e.target.closest("[data-memo]"); if (!box || e.target.tagName !== "TEXTAREA") return;
      var id = box.getAttribute("data-memo"), val = e.target.value;
      box.querySelector(".ck-st").textContent = "입력 중…";
      clearTimeout(timers[id]); timers[id] = setTimeout(function () { Memo.set(id, val); }, 700);
    });
    $("#checks").addEventListener("focusout", function (e) {
      var box = e.target.closest && e.target.closest("[data-memo]"); if (!box) return;
      var id = box.getAttribute("data-memo"); clearTimeout(timers[id]);
      var v = Memo.get(id); if (!v || v.text !== e.target.value) Memo.set(id, e.target.value);
    });
    setupCheckSync();
    Memo.init();
  }

  /* ---------- Contacts & footnotes ---------- */
  function renderContacts() {
    var cards = T.contacts.map(function (c) {
      return '<div class="card"><span class="k">' + esc(c.k) + fn(c.fn) + '</span><span class="tel">' + esc(c.tel) + "</span>" +
        '<div class="actions"><a class="btn primary" href="tel:' + c.tel.replace(/-/g, "") + '">전화 걸기</a><button class="btn" type="button" data-copy="' + esc(c.tel) + '">번호 복사</button></div></div>';
    }).join("");
    cards += '<div class="card warn-card"><span class="k">긴급</span><span class="tel">119 · 112</span><span class="small">사고 · 응급 시 즉시 신고 · 고속도로 고장 시 비상등 → 가드레일 밖 대피 후 신고</span></div>';
    $("#emg").innerHTML = cards;
    $("#footnotes").innerHTML = "<ol>" + T.sources.map(function (s) {
      return '<li id="fn' + s.n + '">' + esc(s.t) + ' — <a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.u) + "</a></li>";
    }).join("") + "</ol>";
    $("#rev").textContent = "Rev. " + T.revision + " · 기준일 " + T.updated;
    $("#srcCount").textContent = T.sources.length + "건 · 눌러서 펼치기";
  }

  /* ---------- Utilities ---------- */
  function toast(msg) {
    var t = $("#toast") || document.body.appendChild(Object.assign(document.createElement("div"), { id: "toast" }));
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, 1600);
  }
  function copy(text) {
    var done = function () { toast("복사됨"); };
    var fallback = function () {
      var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast("길게 눌러 직접 복사 필요"); }
      ta.remove();
    };
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback(); } catch (e) { fallback(); }
  }

  /* ---------- Tab pages ---------- */
  var PAGES = ["overview", "route", "schedule", "hotel", "food", "check"];
  var PLABEL = { overview: "개요", route: "동선", schedule: "일정", hotel: "숙소", food: "맛집", check: "기타" };
  var curPage = null, pageScroll = {};
  function showPage(id, dir, keepScroll) {
    if (PAGES.indexOf(id) < 0) id = PAGES[0];
    var changed = id !== curPage;
    if (changed && curPage) pageScroll[curPage] = window.scrollY;
    if (changed) hideGtip();
    curPage = id;
    document.documentElement.setAttribute("data-page", id);
    $$("main > .page").forEach(function (s) {
      var on = s.getAttribute("data-page") === id;
      s.hidden = !on; s.classList.remove("in-l", "in-r");
      if (on && changed && dir && !reduceMotion) { void s.offsetWidth; s.classList.add(dir > 0 ? "in-r" : "in-l"); }
    });
    $$("[data-nav]").forEach(function (a) {
      var on = a.getAttribute("data-nav") === id;
      a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    var act = $("#tabstrip .on");
    if (act) { var strip = $("#tabstrip"); strip.scrollTo({ left: act.offsetLeft - strip.clientWidth / 2 + act.clientWidth / 2, behavior: reduceMotion ? "auto" : "smooth" }); }
    renderPager();
    try { history.replaceState(null, "", "#" + id); } catch (e) {}
    store.set(P + "page", id);
    if (id === "route" && renderMap.draw) renderMap.draw();
    if (changed && !keepScroll) {
      var y = pageScroll[id] || 0, maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo({ top: Math.min(y, maxY), left: 0, behavior: "instant" });
    }
  }
  function stepPage(d) { var i = PAGES.indexOf(curPage) + d; if (i < 0 || i >= PAGES.length) return; showPage(PAGES[i], d); }
  function renderPager() {
    var i = PAGES.indexOf(curPage), p = PAGES[i - 1], n = PAGES[i + 1];
    $("#pager").innerHTML =
      (p ? '<button type="button" class="pg prev" data-step="-1"><small>← 이전</small><b>' + PLABEL[p] + "</b></button>" : "<span></span>") +
      '<span class="pg-dots">' + PAGES.map(function (x) { return '<i class="' + (x === curPage ? "on" : "") + '"></i>'; }).join("") + "</span>" +
      (n ? '<button type="button" class="pg next" data-step="1"><small>다음 →</small><b>' + PLABEL[n] + "</b></button>" : "<span></span>");
  }
  function jump(id) {
    if (PAGES.indexOf(id) > -1) { showPage(id, PAGES.indexOf(id) - PAGES.indexOf(curPage)); return; }
    var el = document.getElementById(id); if (!el) return;
    var pg = el.closest(".page"); if (pg) showPage(pg.getAttribute("data-page"), 0, true);
    var d = el.closest("details"); if (d) d.open = true;
    setTimeout(function () { el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); }, 30);
  }
  function setupSwipe() {
    var sx = 0, sy = 0, st = 0, ok = false, main = $("main");
    main.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) { ok = false; return; }
      var t = e.target;
      ok = !t.closest("input, textarea, select, .gantt-wrap, .map-wrap, .tabstrip, .ctable-wrap, [data-noswipe]") && !$("#drawer").classList.contains("open");
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now();
    }, { passive: true });
    main.addEventListener("touchend", function (e) {
      if (!ok) return; ok = false;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6 && Date.now() - st < 800) stepPage(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener("keydown", function (e) {
      if (e.target.closest && e.target.closest("input, textarea, select")) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight") stepPage(1); else if (e.key === "ArrowLeft") stepPage(-1);
    });
    $("#pager").addEventListener("click", function (e) { var b = e.target.closest("[data-step]"); if (b) stepPage(+b.getAttribute("data-step")); });
    window.addEventListener("hashchange", function () { var h = location.hash.replace("#", ""); if (h && h !== curPage) jump(h); });
  }

  /* ---------- Drawer ---------- */
  function setupMenu() {
    var drawer = $("#drawer"), scrim = $("#scrim"), btn = $("#menuBtn");
    var open = function () { scrim.hidden = false; drawer.classList.add("open"); drawer.setAttribute("aria-hidden", "false"); btn.setAttribute("aria-expanded", "true"); document.body.classList.add("lock"); setTimeout(function () { var f = $("#menuClose"); f && f.focus(); }, 50); };
    var close = function (refocus) { scrim.hidden = true; drawer.classList.remove("open"); drawer.setAttribute("aria-hidden", "true"); btn.setAttribute("aria-expanded", "false"); document.body.classList.remove("lock"); if (refocus) btn.focus(); };
    btn.addEventListener("click", open);
    $("#menuClose").addEventListener("click", function () { close(true); });
    scrim.addEventListener("click", function () { close(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drawer.classList.contains("open")) close(true); });
    drawer.addEventListener("click", function (e) { if (e.target.closest("[data-goday], [data-jump]")) close(false); });
    $("#toTop").addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  }

  /* ---------- PWA ---------- */
  function setupPWA() {
    var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
    /* 설치 앱(안드로이드)은 처음 설치 당시 manifest 의 세로 고정을 계속 사용 → 실행 시 회전 잠금 해제 */
    var freeRotate = function () {
      try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("any").catch(function () {}); } catch (e) {}
    };
    if (standalone) { freeRotate(); document.addEventListener("visibilitychange", function () { if (!document.hidden) freeRotate(); }); }
    /* 화면 진단 정보 (하단 표시) */
    var diag = function () {
      var el = $("#diag"); if (!el) return;
      var ua = navigator.userAgent || "";
      var how = /KAKAOTALK/i.test(ua) ? "카카오톡 내부 브라우저" : /NAVER\(inapp/i.test(ua) ? "네이버앱 내부 브라우저" : standalone ? "설치 앱" : "브라우저";
      var ori = (screen.orientation && screen.orientation.type) || (Math.abs(window.orientation || 0) === 90 ? "landscape" : "portrait");
      var land = innerWidth > innerHeight;
      el.textContent = "화면 " + innerWidth + "×" + innerHeight + " · " + (land ? "가로" : "세로") + " (" + ori.replace("-primary", "").replace("-secondary", "") + ") · " + how + " · 가로 레이아웃 " + (document.documentElement.classList.contains("wide") ? "켜짐" : "꺼짐");
    };
    setTimeout(diag, 600); window.addEventListener("resize", function () { setTimeout(diag, 400); }); window.addEventListener("orientationchange", function () { setTimeout(diag, 400); });
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
      try {
        var hadCtrl = !!navigator.serviceWorker.controller, reloaded = false;
        navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (r) { r.update && r.update(); }).catch(function () {});
        navigator.serviceWorker.addEventListener("controllerchange", function () { if (hadCtrl && !reloaded) { reloaded = true; location.reload(); } });
      } catch (e) {}
    }
    var btn = $("#installBtn"), deferred = null;
    window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; if (!standalone) btn.hidden = false; });
    btn.addEventListener("click", function () {
      if (!deferred) return;
      deferred.prompt();
      deferred.userChoice.then(function (r) { if (r.outcome === "accepted") toast("앱 설치 진행됨"); deferred = null; btn.hidden = true; });
    });
    window.addEventListener("appinstalled", function () { btn.hidden = true; toast("홈 화면에 설치 완료"); });
    var ua = navigator.userAgent || "";
    var isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    if (isIOS && isSafari && !standalone && !store.get(P + "ioshint") && location.protocol === "https:") $("#iosHint").hidden = false;
    $("#iosHintClose").addEventListener("click", function () { $("#iosHint").hidden = true; store.set(P + "ioshint", "1"); });
    var net = function () {
      var r = $("#rev"); if (!r) return;
      var tag = $("#netState");
      if (!navigator.onLine) { if (!tag) { tag = document.createElement("span"); tag.id = "netState"; tag.className = "net-state"; r.after(tag); } tag.textContent = "오프라인 · 저장된 정보 표시 중"; }
      else if (tag) tag.remove();
    };
    window.addEventListener("online", function () { net(); toast("온라인 연결됨"); });
    window.addEventListener("offline", function () { net(); toast("오프라인 · 저장된 정보로 표시"); });
    net();
  }

  /* ---------- Boot ---------- */
  function boot() {
    renderHero(); tickHero();
    renderMap(); renderCharts(); renderLegs();
    var auto = autoDay(); if (auto) curDay = auto;
    renderDayTabs(); renderDay();
    renderHotel(); renderFood(); renderChecks(); renderContacts(); setupMemos();
    applyTheme(theme); setupMenu(); setupPWA();

    $("#themeBtn").addEventListener("click", function () { theme = curDark() ? "light" : "dark"; store.set(P + "theme", theme); applyTheme(theme); });
    $("#dayTabs").addEventListener("click", function (e) { var b = e.target.closest(".day-tab"); if (!b) return; curDay = b.getAttribute("data-day"); store.set(P + "day", curDay); renderDay(); });
    $("#checks").addEventListener("change", function (e) {
      if (e.target.type !== "checkbox") return;
      checks[e.target.id] = e.target.checked; store.set(CK, JSON.stringify(checks));
      e.target.closest(".chk").classList.toggle("done", e.target.checked); updateProgress();
      Memo.set(ckKey(e.target.id), e.target.checked ? "1" : "");
    });
    $("#ckReset").addEventListener("click", function () { T.checklist.forEach(function (c) { if (checks[c.id]) Memo.set(ckKey(c.id), ""); }); checks = {}; store.del(CK); renderChecks(); T.checklist.forEach(function (c) { paintMemo(c.id); }); toast("체크 전체 해제됨 (가족 공유)"); });
    document.addEventListener("click", function (e) {
      var c = e.target.closest("[data-copy]"); if (c) { e.preventDefault(); copy(c.getAttribute("data-copy")); return; }
      var g = e.target.closest("[data-goday]"); if (g) { e.preventDefault(); goDay(g.getAttribute("data-goday")); return; }
      var j = e.target.closest("[data-jump]"); if (j) { e.preventDefault(); jump(j.getAttribute("data-jump")); }
    });
    window.addEventListener("scroll", function () { var tt = $("#toTop"); if (tt) tt.hidden = window.scrollY < 600; }, { passive: true });
    setupSwipe();
    document.addEventListener("click", function () { if (gtipPinned) hideGtip(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && gtipPinned) hideGtip(); });
    window.addEventListener("scroll", function () { var t = $("#gtip"); if (t && !t.hidden) hideGtip(); }, { passive: true });
    window.addEventListener("resize", hideGtip);
    var h0 = location.hash.replace("#", "");
    if (PAGES.indexOf(h0) > -1) showPage(h0, 0, true);
    else if (h0 && document.getElementById(h0)) { showPage(PAGES[0]); jump(h0); }
    else showPage(store.get(P + "page") || "overview", 0, true);
    if (window.matchMedia) {
      var mq = matchMedia("(prefers-color-scheme: dark)");
      (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(function () { applyTheme(null); });
    }
    if (window.MutationObserver) new MutationObserver(function () { applyTheme(null); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    renderNow();
    document.addEventListener("click", function (e) {
      var r = e.target.closest(".nn-row"); if (!r) return;
      var d = r.getAttribute("data-day"); if (d !== curDay) { curDay = d; store.set(P + "day", d); renderDay(); }
      if (curPage !== "schedule") showPage("schedule", 1, true);
      setTimeout(function () { goEvent(r.getAttribute("data-goev")); }, 60);
    });
    /* 가로 화면: 테마 · 앱설치 버튼을 사이드바로 이동 */
    var wideMQ = matchMedia("(orientation: landscape) and (min-width: 640px), (min-width: 1280px)");
    var moveTools = function () {
      var to = wideMQ.matches ? $("#sideTools") : $(".top-in"), before = wideMQ.matches ? null : $("#menuBtn");
      ["#installBtn", "#themeBtn"].forEach(function (s) { var el = $(s); if (el) to.insertBefore(el, before); });
      document.documentElement.classList.toggle("wide", wideMQ.matches);
    };
    moveTools();
    (wideMQ.addEventListener ? wideMQ.addEventListener.bind(wideMQ, "change") : wideMQ.addListener.bind(wideMQ))(moveTools);
    /* 일부 기기(iOS 홈 화면 앱 등)는 회전 시 media change 이벤트가 늦거나 누락 → 회전 · 크기 변경 때 재확인 */
    var rot = function () { setTimeout(function () { moveTools(); if (renderMap.draw) renderMap.draw(); }, 250); };
    window.addEventListener("orientationchange", rot);
    window.addEventListener("resize", rot);
    if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener("change", rot);
    setInterval(function () { tickHero(); markNow(); renderNow(); }, 30000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
