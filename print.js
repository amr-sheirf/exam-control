"use strict";
(function () {
  var A = App, $ = A.$, esc = A.esc, db = A.db, V = A.V, H = A.H, state = A.state;
  var DOCS = [
    ["control", "شيت الكنترول (كل الطلاب ودرجاتهم)", "L"],
    ["cert", "شهادات درجات الطلاب (بيان درجات)", "P", 0],
    ["praise", "شهادات تقدير للمتفوقين", "L"],
    ["seatcards", "بطاقات أرقام الجلوس", "P"],
    ["committees", "كشوف حضور اللجان", "P"],
    ["ans", "أغلفة أوراق الإجابة (لكل لجنة)", "P"],
    ["qcover", "غلاف أوراق الأسئلة", "P"],
    ["notice", "إخطارات أولياء الأمور بالنتيجة", "P"],
    ["names", "كشف أسماء الطلاب", "P"],
    ["absence", "كشف الغياب", "P"],
    ["second", "كشف طلاب الدور الثاني", "P"],
    ["stat", "إحصاء الفصل (مقيّدون / حاضرون / غائبون / ناجحون / النسبة)", "L"],
    ["general", "كشف النتيجة العامة", "P"]
  ];
  state.pdoc = state.pdoc || "";
  state.ptop = state.ptop || "10";
  state.psub = state.psub || "";
  state.pcom = state.pcom || "";
  state.pstu = state.pstu || "";

  function hdr(title, sub) {
    var s = db.settings;
    return '<div class="ph"><div class="pl"><div>' + esc(s.admin) + "</div><div><b>" + esc(s.school) + "</b></div><div>" + esc(s.eduType) + '</div></div><div class="pc">' +
      (s.logo ? '<img src="' + s.logo + '" alt="">' : "") + "<h2>" + esc(title) + "</h2><div>" + esc(sub || "") + '</div></div><div class="pr"><div>العام الدراسي</div><div><b>' + A.d(esc(s.year)) + "</b></div></div></div>";
  }
  function sigs() {
    var s = db.settings;
    return '<div class="sigs"><div>مسئول البيانات<br><b>' + esc(s.dataOfficer) + "</b></div><div>رئيس الكنترول<br><b>" + esc(s.controlHead) + "</b></div><div>رئيس اللجنة<br><b>" + esc(s.committeeHead) + "</b></div><div>مدير المدرسة<br><b>" + esc(s.principal) + "</b></div></div>" + (s.footer ? '<div class="pfoot">' + esc(s.footer) + "</div>" : "");
  }
  function decreeScope() {
    if (!A.decreeOn()) return " قواعد قرار 151/2026 غير مطبقة على هذه المرحلة.";
    if (!A.decreeCovered()) return " تنبيه: قرار 151/2026 يخص الحلقة الابتدائية، والقواعد مطبقة هنا على مرحلة أخرى.";
    return "";
  }
  function termTitle(g) { return g.name + " - " + A.TERMS[db.ui.term]; }
  function chunk(arr, n) { var o = []; for (var i = 0; i < arr.length; i += n) o.push(arr.slice(i, i + n)); return o; }
  function pageStyle(o, m) { $("#pageStyle").textContent = "@page{size:A4 " + (o === "L" ? "landscape" : "portrait") + ";margin:" + (m == null ? 10 : m) + "mm}"; }

  var B = {};
  B.control = function (g) {
    var term = db.ui.term, allSubs = A.subjectsOf(g.id), subs = allSubs.filter(function (s) { return s.inTotal; }), outs = allSubs.filter(function (s) { return !s.inTotal; });
    var list = A.studentsOf(g.id), ranks = term === "r2" ? {} : A.ranks(g.id, term), pages = chunk(list, 18), h = "";
    if (!list.length) return "<p>لا يوجد طلاب.</p>";
    pages.forEach(function (pg, pi) {
      h += '<section class="pg">' + hdr("شيت الكنترول", termTitle(g)) + '<table class="pt dense"><thead><tr><th rowspan="2" style="width:22px">م</th><th rowspan="2">الاسم</th><th rowspan="2" style="width:38px">الجلوس</th>';
      subs.forEach(function (s) { h += '<th colspan="' + (term === "r2" ? 1 : 3) + '">' + esc(s.name) + "</th>"; });
      if (term !== "r2") h += '<th rowspan="2">المجموع</th><th rowspan="2">%</th><th rowspan="2">التقدير</th><th rowspan="2">الترتيب</th>';
      h += '<th rowspan="2">النتيجة</th></tr><tr>';
      subs.forEach(function (s) { h += term === "r2" ? "<th>" + A.d(s.a + s.w) + "</th>" : "<th>تقييم " + A.d(s.a) + "</th><th>تحريري " + A.d(s.w) + "</th><th>جملة " + A.d(s.a + s.w) + "</th>"; });
      h += "</tr></thead><tbody>";
      pg.forEach(function (st, i) {
        var c = A.calc(st, term), byId = {}; c.rows.forEach(function (r) { byId[r.sub.id] = r; });
        h += "<tr><td>" + A.d(pi * 18 + i + 1) + "</td><td class='nm'>" + esc(st.name) + "</td><td>" + A.d(esc(st.seat)) + "</td>";
        subs.forEach(function (s) {
          var r = byId[s.id], cl = r && r.pass === false ? ' class="fail"' : "";
          if (term === "r2") h += "<td" + cl + ">" + (r && r.t != null ? A.d(r.t) : "") + "</td>";
          else h += "<td>" + (r && r.a != null ? A.d(r.a) : "") + "</td><td>" + (r && r.w != null ? A.d(r.w) : "") + "</td><td" + cl + ">" + (r && r.t != null ? A.d(r.t) : "") + "</td>";
        });
        if (term !== "r2") h += "<td>" + A.d(c.total) + "</td><td>" + A.d(c.pct) + "</td><td>" + esc(c.grade) + (A.gradeAct(c.pct) ? '<small class="gact">' + esc(A.gradeAct(c.pct)) + "</small>" : "") + "</td><td>" + A.d(ranks[st.id] || "") + "</td>";
        h += "<td>" + esc(c.na ? "" : c.result) + "</td></tr>";
      });
      h += "</tbody></table>";
      if (outs.length) {
        h += '<table class="pt dense outt"><thead><tr><th style="width:22px">م</th><th>الاسم</th><th style="width:38px">الجلوس</th>' +
          outs.map(function (s) { return "<th>" + esc(s.name) + " <small>(" + A.d(s.a + s.w) + ")</small></th>"; }).join("") + "</tr></thead><tbody>";
        pg.forEach(function (st, i) {
          var c = A.calc(st, term), byId = {}; c.rows.forEach(function (r) { byId[r.sub.id] = r; });
          h += "<tr><td>" + A.d(pi * 18 + i + 1) + "</td><td class='nm'>" + esc(st.name) + "</td><td>" + A.d(esc(st.seat)) + "</td>";
          outs.forEach(function (s) {
            var r = byId[s.id], lbl = !r || r.t == null ? "" : (r.status || A.gradeLabel(r.max ? r.t / r.max * 100 : 0));
            h += "<td>" + (r && r.t != null ? A.d(r.t) : "") + (lbl ? " <small>" + esc(lbl) + "</small>" : "") + "</td>";
          });
          h += "</tr>";
        });
        h += "</tbody></table>";
      }
      h += '<div class="pdecree">النجاح في المادة: 30% على الأقل من درجة امتحان نهاية الفصل الثاني مقابل نهايته العظمى (18 من 60 بالافتراضي)، ودرجة المادة النهائية = (مجموع الفصل الأول + مجموع الفصل الثاني) ÷ 2. المادة دون المستوى لها دور ثانٍ، ولو بقي الطالب دون المستوى يعيد السنة. من يقل حضوره عن الحد الأدنى لا يُنقل للصف الأعلى قبل أداء المهام والبرنامج العلاجي تحت إشراف المدرسة (قرار 151/2026). التربية الدينية لا تدخل في المجموع الكلي." + decreeScope() + "</div>' + sigs() + "</section>";
    });
    return h;
  };
  function certHead(term) {
    var s = db.settings;
    var h = '<div class="cx-head"><div class="cx-hr"><div>جمهورية مصر العربية</div><div>وزارة التربية والتعليم والتعليم الفني</div>';
    if (s.directorate) h += "<div>" + esc(s.directorate) + "</div>";
    if (s.admin) h += "<div>" + esc(s.admin) + "</div>";
    h += '<div class="cx-school">' + esc(s.school || "") + "</div></div>";
    h += '<div class="cx-hc"><div class="cx-logo">' + (s.logo ? '<img src="' + s.logo + '" alt="">' : "ك") + '</div><div class="cx-cap">كنترول المدرسة</div></div>';
    h += '<div class="cx-hl"><div class="cx-pill">شهادة درجات وبيان نجاح</div><div>العام الدراسي: ' + A.d(esc(s.year)) + "</div><div>" + esc(A.TERMS[term]) + "</div></div>";
    return h + '</div><div class="cx-rule"></div>';
  }
  function certOne(g, st, term) {
    var c = A.calc(st, term), s = db.settings;
    // شهادة الفصل الأول: أربعة أعمدة فقط - المادة، الدرجة، التقدير، الإجراء
    var four = term === "t1";
    var h = '<section class="pg certx"><div class="cx-inner">' +
      '<span class="cnr c1"></span><span class="cnr c2"></span><span class="cnr c3"></span><span class="cnr c4"></span>' +
      certHead(term) +
      '<h1 class="cx-title">شهادة درجات وبيان نجاح طالب</h1><div class="cx-underline"></div>' +
      '<div class="cx-grade">' + esc(g.name) + "</div>" +
      (term === "r2" ? '<div class="cx-sub">نتيجة امتحان الدور الثاني في المواد التي لم يجتزها الطالب</div>' : "") +
      '<table class="cx-info"><tr><th>اسم الطالب</th><td>' + esc(st.name) + '</td><th>رقم الجلوس</th><td>' + A.d(esc(st.seat)) + "</td></tr>" +
      "<tr><th>الفصل</th><td>" + A.d(esc(st.cls)) + "</td><th>الرقم السري</th><td>" + A.d(esc(st.secret)) + "</td></tr></table>" +
      (function () { var at = c.att || A.att(st); return !at.recorded ? '<div class="cx-att">نسبة الحضور: <b>—</b> (لم تُسجل أيام الغياب)</div>' : '<div class="cx-att">نسبة الحضور: <b>' + A.d(at.pct) + "%</b> (غياب " + A.d(at.abs) + " يوم من " + A.d(at.days) + ")" + (at.fail ? ' - <b class="neg">أقل من الحد الأدنى ' + A.d(at.min) + "%</b>" : "") + "</div>"; })() +
      '<table class="cx-tab' + (c.rows.length > 8 ? " many" : "") + '"><thead><tr>' + (four
        ? "<th>المادة</th><th>الدرجة</th><th>التقدير</th><th>الإجراء</th>"
        : "<th>المادة الدراسية</th><th>النهاية العظمى</th><th>النهاية الصغرى</th><th>درجة الطالب</th><th>التقدير / الحالة</th>") + "</tr></thead><tbody>";
    var minSum = 0, minAll = true;
    function certRow(r) {
      var lbl = "", cls = "";
      if (r.t != null) {
        if (r.status) { lbl = r.status; if (r.pass === false) cls = ' class="neg"'; }
        else lbl = A.gradeLabel(r.max ? r.t / r.max * 100 : 0);
      }
      var mv = "";
      if (A.minSet(r.sub)) { mv = A.d(A.r1(App.minOf(r.sub))); if (r.sub.inTotal) minSum += App.minOf(r.sub); }
      else if (r.sub.inTotal) minAll = false;
      if (four) {
        var pc = r.t == null ? null : (r.max ? r.t / r.max * 100 : 0);
        var gd = pc == null ? "" : (r.pass === false ? "دون المستوى" : A.gradeLabel(pc));
        var ac = pc == null ? "" : A.gradeAct(pc);
        var neg = r.pass === false ? ' class="neg"' : "";
        return "<tr><td>" + esc(r.sub.name) + "</td><td><b>" + (r.t == null ? "" : A.d(r.t)) + "</b></td><td" + neg + ">" + esc(gd) + "</td><td" + neg + ">" + esc(ac) + "</td></tr>";
      }
      return "<tr><td>" + esc(r.sub.name) + "</td><td>" + A.d(r.max) + "</td><td>" + mv + "</td><td><b>" + (r.t == null ? "" : A.d(r.t)) + "</b></td><td" + cls + ">" + esc(lbl) + "</td></tr>";
    }
    c.rows.filter(function (r) { return r.sub.inTotal; }).forEach(function (r) { h += certRow(r); });
    var outs = c.rows.filter(function (r) { return !r.sub.inTotal; });
    if (outs.length) {
      h += '<tr class="sep"><td colspan="' + (four ? 4 : 5) + '">مواد خارج المجموع (لا تُضاف إلى المجموع الكلي ولا إلى النسبة)</td></tr>';
      outs.forEach(function (r) { h += certRow(r); });
    }
    h += "</tbody>";
    if (term !== "r2") {
      h += four
        ? '<tfoot><tr><td>المجموع الكلي للدرجات</td><td>' + A.d(c.total) + " من " + A.d(c.max) + "</td><td>" + A.d(c.pct) + '%</td><td></td></tr></tfoot>'
        : '<tfoot><tr><td>المجموع الكلي للدرجات</td><td>' + A.d(c.max) + "</td><td>" + (minAll ? A.d(A.r1(minSum)) : "—") + "</td><td>" + A.d(c.total) + "</td><td>" + A.d(c.pct) + "%</td></tr></tfoot>";
    }
    h += "</table>";
    if (term !== "r2" && !four && c.fails.length) h += '<div class="cx-att">المواد دون المستوى: <b>' + esc(c.fails.map(function (x) { return x.name; }).join("، ")) + "</b> - له دور ثانٍ فيها، ولو بقي دون المستوى يعيد السنة (قرار 151/2026).</div>";
    var atc = c.att || A.att(st);
    if (atc.fail) h += '<div class="cx-att">لا يُنقل الطالب للصف الأعلى قبل أداء المهام والبرنامج العلاجي تحت إشراف المدرسة (قرار 151/2026).</div>';
    var pill = c.result === "ناجح" && term === "yr" ? "ناجح ومنقول للصف الأعلى" : c.result;
    var good = c.result === "ناجح";
    var msg = good ? "نهنئ الطالب / الطالبة على تفوقه واجتيازه جميع المواد الدراسية بنجاح."
      : !c.complete ? "لم تُرصد جميع الدرجات بعد، والنتيجة غير نهائية."
      : (c.att && c.att.fail && !c.fails.length) ? "الطالب لم يستوفِ شرط الحضور المطلوب (" + A.d(c.att.min) + "%)، ولا يُنقل للصف الأعلى قبل أداء المهام والبرنامج العلاجي تحت إشراف المدرسة."
      : c.fails.length ? "" : "برجاء مراجعة الكنترول بخصوص النتيجة.";
    if (four) {
      // شهادة الفصل الأول: التقدير والإجراء فقط، بلا نتيجة نهائية ولا دور ثانٍ
      h += '<div class="cx-result"><div><span>التقدير العام للطالب</span><b>' + (c.grade ? esc(c.grade) : "—") + "</b>" + (A.gradeAct(c.pct) ? '<i class="cx-act">' + esc(A.gradeAct(c.pct)) + "</i>" : "") + "</div></div>";
    } else {
      h += '<div class="cx-result"><div><span>التقدير العام للطالب</span><b>' + (c.grade ? esc(c.grade) : "—") + "</b>" + (A.gradeAct(c.pct) ? '<i class="cx-act">' + esc(A.gradeAct(c.pct)) + "</i>" : "") + "</div>" +
        '<div><span>النتيجة النهائية</span><b class="cx-pill2' + (good ? "" : " bad") + '">' + esc(pill) + "</b></div>" +
        (msg ? '<div class="cx-msg">' + esc(msg) + "</div>" : "") + "</div>";
    }
    h += '<div class="cx-sigs"><div><b>رئيس لجنة النظام والمراقبة</b><i>' + esc(s.controlHead || "") + '</i><span class="cx-dots"></span></div>' +
      '<div><b>مسئول شئون الطلاب</b><i>' + esc(s.dataOfficer || "") + '</i><span class="cx-dots"></span></div>' +
      '<div><b>يعتمد.. مدير المدرسة</b><i>' + esc(s.principal || "") + '</i><span class="cx-dots"></span></div></div>';
    if (s.footer) h += '<div class="cx-foot">' + esc(s.footer) + "</div>";
    return h + "</div></section>";
  }
  B.cert = function (g) {
    var term = db.ui.term, list = A.studentsOf(g.id).filter(function (s) { return !state.pstu || s.id === state.pstu; });
    var out = "";
    list.forEach(function (s) { var c = A.calc(s, term); if (c.na) return; out += certOne(g, s, term); });
    return out || "<p>لا توجد بيانات للطباعة.</p>";
  };
  B.praise = function (g) {
    var term = db.ui.term, n = Math.max(1, parseInt(A.ar2en(state.ptop), 10) || 10);
    var ranks = A.ranks(g.id, term), list = A.studentsOf(g.id).filter(function (s) { return ranks[s.id] && ranks[s.id] <= n && A.calc(s, term).result === "ناجح"; });
    list.sort(function (a, b) { return ranks[a.id] - ranks[b.id]; });
    if (!list.length) return "<p>لا يوجد طلاب مكتملو الدرجات للتقدير.</p>";
    return list.map(function (s) {
      var c = A.calc(s, term);
      return '<section class="pg praise"><div class="frame">' + (db.settings.logo ? '<img class="plogo" src="' + db.settings.logo + '" alt="">' : "") + "<div>" + esc(db.settings.admin) + " - <b>" + esc(db.settings.school) + "</b></div><h1>شهادة تقدير</h1><p>تتقدم إدارة المدرسة بخالص التهنئة للطالب / الطالبة</p><h2>" + esc(s.name) + "</h2><p>" + esc(g.name) + " - " + esc(A.TERMS[term]) + " - العام الدراسي " + A.d(esc(db.settings.year)) + "</p><p>لحصوله على تقدير <b>" + esc(c.grade) + "</b> بنسبة <b>" + A.d(c.pct) + "%</b> وترتيبه <b>" + A.d(ranks[s.id]) + "</b> على الصف." + (A.gradeAct(c.pct) ? " ويُقترح له: <b>" + esc(A.gradeAct(c.pct)) + "</b>." : "") + " متمنين له دوام التفوق.</p>" + sigs() + "</div></section>";
    }).join("");
  };
  B.seatcards = function (g) {
    var list = A.studentsOf(g.id).filter(function (s) { return s.seat; });
    if (!list.length) return "<p>لا توجد أرقام جلوس.</p>";
    return chunk(list, 8).map(function (pg) {
      return '<section class="pg"><div class="cards">' + pg.map(function (s) {
        return '<div class="card8"><div class="ct">' + esc(db.settings.school) + "</div><div>بطاقة رقم الجلوس - " + esc(g.name) + "</div><h3>" + esc(s.name) + '</h3><div class="big-no">' + A.d(esc(s.seat)) + "</div><div>الفصل: " + A.d(esc(s.cls)) + " &nbsp; اللجنة: " + A.d(esc(s.committee || "-")) + "</div><small>" + A.d(esc(db.settings.year)) + "</small></div>";
      }).join("") + "</div></section>";
    }).join("");
  };
  B.committees = function (g) {
    var list = A.studentsOf(g.id).filter(function (s) { return s.committee && (!state.pcom || String(s.committee) === state.pcom); });
    var by = {}; list.forEach(function (s) { (by[s.committee] = by[s.committee] || []).push(s); });
    var out = "";
    Object.keys(by).sort(function (a, b) { return a - b; }).forEach(function (no) {
      var c = db.committees.filter(function (x) { return String(x.no) === no; })[0];
      chunk(by[no], 25).forEach(function (pg, pi) {
        out += '<section class="pg">' + hdr("كشف حضور اللجنة رقم " + A.d(no), g.name + (c && c.place ? " - " + c.place : "")) + '<table class="pt big"><thead><tr><th>م</th><th>الاسم</th><th>رقم الجلوس</th><th>توقيع الطالب</th><th>ملاحظات</th></tr></thead><tbody>' +
          pg.map(function (s, i) { return "<tr><td>" + A.d(pi * 25 + i + 1) + "</td><td class='nm'>" + esc(s.name) + "</td><td>" + A.d(esc(s.seat)) + "</td><td></td><td></td></tr>"; }).join("") + "</tbody></table><p>إجمالي طلاب اللجنة: " + A.d(by[no].length) + " &nbsp; الحاضرون: ........ &nbsp; الغائبون: ........</p>" + sigs() + "</section>";
      });
    });
    return out || "<p>لا يوجد طلاب موزعون على لجان.</p>";
  };
  B.ans = function (g) {
    var subs = A.subjectsOf(g.id), sub = subs.filter(function (s) { return s.id === state.psub; })[0] || subs[0];
    var list = A.studentsOf(g.id), by = {}; list.forEach(function (s) { if (s.committee) (by[s.committee] = by[s.committee] || []).push(s); });
    var keys = Object.keys(by).filter(function (k) { return !state.pcom || k === state.pcom; }).sort(function (a, b) { return a - b; });
    if (!sub || !keys.length) return "<p>لا توجد لجان موزعة أو مواد.</p>";
    return keys.map(function (k) {
      var seats = by[k].map(function (s) { return parseInt(s.seat, 10); }).filter(function (x) { return !isNaN(x); });
      return '<section class="pg cover">' + hdr("غلاف أوراق الإجابة", A.TERMS[db.ui.term]) + '<table class="pt big form"><tr><th>المادة</th><td>' + esc(sub.name) + "</td></tr><tr><th>الصف</th><td>" + esc(g.name) + "</td></tr><tr><th>رقم اللجنة</th><td>" + A.d(k) + "</td></tr><tr><th>عدد الطلاب بالكشف</th><td>" + A.d(by[k].length) + "</td></tr><tr><th>أرقام الجلوس من - إلى</th><td>" + (seats.length ? A.d(Math.min.apply(null, seats)) + " - " + A.d(Math.max.apply(null, seats)) : "") + "</td></tr><tr><th>عدد الحاضرين</th><td></td></tr><tr><th>عدد الغائبين</th><td></td></tr><tr><th>عدد الأوراق المسلمة</th><td></td></tr><tr><th>اليوم والتاريخ</th><td></td></tr><tr><th>الملاحظون (أسماء وتوقيعات)</th><td style='height:60px'></td></tr><tr><th>رئيس اللجنة</th><td></td></tr></table></section>";
    }).join("");
  };
  B.qcover = function (g) {
    var subs = A.subjectsOf(g.id), sel = state.psub ? subs.filter(function (s) { return s.id === state.psub; }) : subs;
    if (!sel.length) return "<p>لا توجد مواد.</p>";
    return sel.map(function (s) {
      return '<section class="pg cover">' + hdr("غلاف أوراق الأسئلة", A.TERMS[db.ui.term]) + '<table class="pt big form"><tr><th>المادة</th><td>' + esc(s.name) + "</td></tr><tr><th>الصف</th><td>" + esc(g.name) + "</td></tr><tr><th>الدرجة الكلية</th><td>" + A.d(s.a + s.w) + " (التحريري " + A.d(s.w) + ")</td></tr><tr><th>عدد الطلاب</th><td>" + A.d(A.studentsOf(g.id).length) + "</td></tr><tr><th>عدد النسخ</th><td></td></tr><tr><th>اليوم والتاريخ</th><td></td></tr><tr><th>زمن الامتحان</th><td></td></tr><tr><th>واضع الامتحان</th><td></td></tr><tr><th>المراجع</th><td></td></tr><tr><th>توقيع رئيس الكنترول</th><td></td></tr></table></section>";
    }).join("");
  };
  B.notice = function (g) {
    var term = db.ui.term, list = A.studentsOf(g.id).filter(function (s) { return !state.pstu || s.id === state.pstu; }), out = [];
    list.forEach(function (s) {
      var c = A.calc(s, term); if (c.na) return;
      out.push('<div class="notice"><h3>إخطار ولي الأمر - ' + esc(db.settings.school) + "</h3><p>السيد ولي أمر الطالب / الطالبة: <b>" + esc(s.name) + "</b> (" + esc(g.name) + ") رقم الجلوس " + A.d(esc(s.seat)) + "</p><p>نحيطكم علمًا بأن نتيجة " + esc(A.TERMS[term]) + " للعام الدراسي " + A.d(esc(db.settings.year)) + ": <b>" + esc(c.result) + "</b>" + (term !== "r2" && c.complete ? " بمجموع " + A.d(c.total) + " من " + A.d(c.max) + " ونسبة " + A.d(c.pct) + "% وتقدير " + esc(c.grade) + (A.gradeAct(c.pct) ? "، ويُقترح له: " + esc(A.gradeAct(c.pct)) : "") : "") + "." + (c.fails.length ? " المواد دون المستوى (لها دور ثانٍ): " + esc(c.fails.map(function (x) { return x.name; }).join("، ")) + "." : "") + (A.att(s).fail ? " ولا يُنقل الطالب للصف الأعلى قبل أداء المهام والبرنامج العلاجي تحت إشراف المدرسة." : "") + "</p><p>برجاء التوقيع بالعلم: ........................</p>" + (db.settings.footer ? "<small>" + esc(db.settings.footer) + "</small>" : "") + "</div>");
    });
    return out.length ? chunk(out, 4).map(function (p) { return '<section class="pg">' + p.join("") + "</section>"; }).join("") : "<p>لا توجد بيانات.</p>";
  };
  function listDoc(title, g, rows, cols) {
    if (!rows.length) return "<p>لا توجد بيانات.</p>";
    return chunk(rows, 28).map(function (pg, pi) {
      return '<section class="pg">' + hdr(title, termTitle(g)) + '<table class="pt big"><thead><tr><th>م</th>' + cols.map(function (c) { return "<th>" + c[0] + "</th>"; }).join("") + "</tr></thead><tbody>" +
        pg.map(function (r, i) { return "<tr><td>" + A.d(pi * 28 + i + 1) + "</td>" + cols.map(function (c) { return "<td" + (c[2] ? ' class="nm"' : "") + ">" + c[1](r) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>" + (pi === Math.ceil(rows.length / 28) - 1 ? sigs() : "") + "</section>";
    }).join("");
  }
  B.names = function (g) {
    return listDoc("كشف أسماء طلاب " + g.name, g, A.studentsOf(g.id), [["الاسم", function (s) { return esc(s.name); }, 1], ["الفصل", function (s) { return A.d(esc(s.cls)); }], ["رقم الجلوس", function (s) { return A.d(esc(s.seat)); }], ["اللجنة", function (s) { return A.d(esc(s.committee)); }] ]);
  };
  B.absence = function (g) {
    var rows = A.studentsOf(g.id).map(function (s) { return { s: s, a: A.att(s) }; }).filter(function (x) { return x.a.abs > 0; });
    return listDoc("كشف الغياب", g, rows, [["الاسم", function (x) { return esc(x.s.name); }, 1], ["الفصل", function (x) { return A.d(esc(x.s.cls)); }], ["رقم الجلوس", function (x) { return A.d(esc(x.s.seat)); }], ["غياب الفصل الأول", function (x) { return A.d(x.s.abs1 == null ? 0 : x.s.abs1); }], ["غياب الفصل الثاني", function (x) { return A.d(x.s.abs2 == null ? 0 : x.s.abs2); }], ["إجمالي الغياب", function (x) { return A.d(x.a.abs); }], ["نسبة الحضور", function (x) { return x.a.pct == null ? "-" : A.d(x.a.pct) + "%"; }], ["أقل من الحد الأدنى", function (x) { return x.a.fail ? "نعم" : "لا"; }]]);
  };
  B.second = function (g) {
    var rows = A.studentsOf(g.id).map(function (s) { return { s: s, c: A.calc(s, "yr") }; }).filter(function (x) { return x.c.result === "دور ثان"; });
    return listDoc("كشف طلاب الدور الثاني", g, rows, [["الاسم", function (x) { return esc(x.s.name); }, 1], ["رقم الجلوس", function (x) { return A.d(esc(x.s.seat)); }], ["المواد المطلوب امتحانها", function (x) { return esc(x.c.fails.map(function (f) { return f.name; }).join("، ")); }]]);
  };
  B.stat = function (g) {
    return '<section class="pg">' + hdr("إحصاء " + g.name, A.TERMS[db.ui.term] + (A.state.rs ? " - الفصل " + A.state.rs : "")) + '<div class="stabwrap">' + A.statHtml(g, db.ui.term, A.state.rs || "") + '</div><div class="pdecree">ناجحون = من اجتاز المواد كلها. له برنامج علاجي = من نسبته أقل من 50%. النسبة = ناجحون ÷ حاضرون. دون المستوى في مادة يعني دور ثانٍ فيها، ولو بقي دون المستوى يعيد السنة. من يقل حضوره عن الحد الأدنى لا يُنقل للصف الأعلى قبل أداء المهام والبرنامج العلاجي تحت إشراف المدرسة (قرار 151/2026). التربية الدينية لا تدخل في المجموع الكلي." + decreeScope() + "</div>' + sigs() + "</section>";
  };
  B.general = function (g) {
    var term = db.ui.term, ranks = term === "r2" ? {} : A.ranks(g.id, term);
    var rows = A.studentsOf(g.id).map(function (s) { return { s: s, c: A.calc(s, term) }; }).filter(function (x) { return !x.c.na; });
    return listDoc("كشف النتيجة العامة", g, rows, [["الاسم", function (x) { return esc(x.s.name); }, 1], ["الجلوس", function (x) { return A.d(esc(x.s.seat)); }], ["المجموع", function (x) { return A.d(x.c.total); }], ["%", function (x) { return A.d(x.c.pct); }], ["التقدير", function (x) { return esc(x.c.grade); }], ["الإجراء المقترح", function (x) { return esc(A.gradeAct(x.c.pct)); }], ["الترتيب", function (x) { return A.d(ranks[x.s.id] || ""); }], ["الحضور", function (x) { var at = x.c.att || A.att(x.s); return at.pct == null ? "-" : A.d(at.pct) + "%"; }], ["النتيجة", function (x) { return esc(x.c.result); }]]);
  };

  V.print = function () {
    var g = A.curGrade();
    if (!g) return '<h2 class="ptitle">المطبوعات والتقارير</h2><div class="card warn">اختر المرحلة الدراسية أولًا من "بيانات المدرسة".</div>';
    var subs = A.subjectsOf(g.id);
    var h = '<h2 class="ptitle">المطبوعات والتقارير - ' + esc(g.name) + " - " + A.TERMS[db.ui.term] + '</h2><div class="docs">' + DOCS.map(function (d) {
      return '<button data-act="pdoc" data-d="' + d[0] + '" class="' + (state.pdoc === d[0] ? "on" : "") + '">' + d[1] + "</button>";
    }).join("") + "</div>";
    h += '<div class="bar"><label>مادة<select id="psub">' + A.opt(subs.map(function (s) { return { v: s.id, l: s.name }; }), state.psub, "الكل / الأولى") + '</select></label><label>لجنة<select id="pcom">' + A.opt(db.committees.map(function (c) { return { v: String(c.no), l: "لجنة " + c.no }; }), state.pcom, "كل اللجان") + '</select></label><label>طالب<select id="pstu">' + A.opt(A.studentsOf(g.id).map(function (s) { return { v: s.id, l: s.name }; }), state.pstu, "كل الطلاب") + '</select></label><label>عدد المتفوقين<input id="ptop" value="' + esc(state.ptop) + '" style="width:70px"></label><button class="primary" data-act="doPrint">طباعة</button></div>';
    h += '<div id="pv" class="preview">' + (state.pdoc ? "" : '<p class="empty">اختر المطبوع من الأزرار بالأعلى لمعاينته.</p>') + "</div>";
    return h;
  };
  V.print_after = function () { if (state.pdoc) gen(); };
  function gen() {
    var g = A.curGrade(), d = DOCS.filter(function (x) { return x[0] === state.pdoc; })[0];
    if (!d || !g) return;
    pageStyle(d[2], d[3]);
    $("#pv").innerHTML = B[d[0]](g);
  }
  H.pdoc = function (el) { state.pdoc = el.dataset.d; A.render(); };
  H.printMarks = function () { state.pdoc = "control"; location.hash = "#print"; if ((location.hash || "") === "#print") A.render(); };
  H.doPrint = function () {
    if (!state.pdoc) { A.toast("اختر المطبوع أولًا"); return; }
    gen(); $("#printArea").innerHTML = $("#pv").innerHTML;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { window.print(); }); else window.print();
  };
  document.addEventListener("change", function (e) {
    var t = e.target, map = { psub: "psub", pcom: "pcom", pstu: "pstu", ptop: "ptop" };
    if (map[t.id]) { state[map[t.id]] = t.value; if (state.pdoc) gen(); }
  });
})();
