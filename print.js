"use strict";
(function () {
  var A = App, $ = A.$, esc = A.esc, db = A.db, V = A.V, H = A.H, state = A.state;
  var DOCS = [
    ["control", "شيت الكنترول (كل الطلاب ودرجاتهم)", "L"],
    ["cert", "شهادات درجات الطلاب (بيان درجات)", "P", 0],
    ["praise", "شهادات تقدير للمتفوقين", "P"],
    ["seatcards", "بطاقات أرقام الجلوس", "P"],
    ["committees", "كشوف حضور اللجان", "P"],
    ["ans", "أغلفة أوراق الإجابة (لكل لجنة)", "P"],
    ["qcover", "غلاف أوراق الأسئلة", "P"],
    ["notice", "إخطارات أولياء الأمور بالنتيجة", "P"],
    ["names", "كشف أسماء الطلاب", "P"],
    ["absence", "كشف الغياب", "P"],
    ["second", "كشف طلاب الدور الثاني", "P"],
    ["stat", "إحصاء الفصل (مقيّدون / حاضرون / غائبون / ناجحون / النسبة)", "L"],
    ["general", "كشف النتيجة العامة", "P"],
    ["cguide", "دليل اللجان", "P"],
    ["counts", "بيان بأعداد التلاميذ المتقدمين للامتحان", "P"],
    ["absslip", "استمارة غياب", "P"],
    ["dailyabs", "الغياب اليومى", "P"],
    ["envlbl", "أغلفة وملصقات الكنترول (غلاف لكل لجنة)", "P"],
    ["ten", "محضر مراجعة نسبة 10% من أوراق الإجابة", "P"],
    ["rForm", "1) محضر تشكيل لجنة النظام والمراقبة", "P", "reg"],
    ["rMonitors", "2) تعيين مراقبى اللجان", "P", "reg"],
    ["rWorkplan", "3) توزيع خطة العمل داخل الكنترول", "P", "reg"],
    ["rSecurity", "4) تعيين مسئول الأمن", "P", "reg"],
    ["rSecInstr", "5) تعليمات أمن اللجنة", "P", "reg"],
    ["rExamInstr", "6) تعليمات سير الامتحانات", "P", "reg"],
    ["rPrevent", "7) إقرار موانع الامتحانات", "P", "reg"],
    ["rSort", "8) محضر فرز أوراق الإجابة", "P", "reg"],
    ["rDelegates", "9) كشف بأسماء المنتدبين من خارج المدرسة", "P", "reg"],
    ["rDelegatesPrevent", "10) إقرار موانع المنتدبين", "P", "reg"],
    ["rDelegatesAttend", "11) كشف حضور وانصراف المنتدبين", "P", "reg"],
    ["rControlOpen", "15) محضر فتح وغلق حجرة الكنترول", "P", "reg"],
    ["rQuestionsOpen", "16) محضر فتح وغلق حجرة الأسئلة", "P", "reg"],
    ["rEnvelope", "17) محضر فتح مظروف الأسئلة", "P", "reg"],
    ["rModel", "18) محضر فتح نموذج الإجابة", "P", "reg"],
    ["rReceive", "19) محضر استلام أوراق الإجابة للتصحيح", "P", "reg"],
    ["rMonitorDist", "20) محضر توزيع الملاحظة", "P", "reg"],
    ["rCorrectDist", "21) محضر توزيع التصحيح", "P", "reg"],
    ["rBell", "22) مواعيد دق الجرس", "P", "reg"],
    ["rExtra", "23) محضر بأوراق الأسئلة الزائدة", "P", "reg"],
    ["rFinish", "26) إقرار الإنتهاء من تدريس المناهج", "P", "reg"]
  ];
  state.pdoc = state.pdoc || "";
  state.ptop = state.ptop || "10";
  state.psub = state.psub || "";
  state.pcom = state.pcom || "";
  state.pstu = state.pstu || "";
  if (state.pduo == null) state.pduo = "1";  // كشوف اللجان: نسختين في الصفحة (افتراضي)

  // =====================================================================
  //  القالب المشترك لكل المطبوعات: نفس الرأس، نفس الشريط، نفس التذييل
  // =====================================================================
  var EDU_HIDDEN = "مدارس رسمية"; // السطر اللي كان بيتطبع تحت اسم المدرسة واتشال

  function stageName() {
    var s = db.settings;
    return (s.stage && A.STAGES[s.stage]) ? A.STAGES[s.stage].name : "";
  }
  function today() {
    var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function pageStyle(o) { $("#pageStyle").textContent = "@page{size:A4 " + (o === "L" ? "landscape" : "portrait") + ";margin:0mm}"; }
  function chunk(arr, n) { var o = []; for (var i = 0; i < arr.length; i += n) o.push(arr.slice(i, i + n)); return o; }
  // الاسم على سطر واحد دايمًا: عمود واسع، ولو الاسم أطول من سعة العمود (cap حرف)
  // بنصغّر خط الاسم نفسه بالقدر اللي يدخّله كاملًا — من غير التفاف لسطرين ولا قص
  function nameHtml(name, cap) {
    var n = String(name == null ? "" : name), len = n.replace(/\s+/g, " ").trim().length;
    var scale = len > cap ? Math.max(0.55, cap / len) : 1;
    return '<span class="nmfit"' + (scale < 1 ? ' style="font-size:' + scale.toFixed(2) + 'em"' : "") + ">" + esc(n) + "</span>";
  }
  function termName() { return A.TERMS[db.ui.term]; }
  function termTitle(g) { return g.name + " - " + termName(); }

  // الرأس: وزارة/إدارة/مدرسة على اليمين، الشعار في النص، العام الدراسي على الشمال
  function phead(title, left, right, big) {
    var s = db.settings, edu = s.eduType || "";
    var showEdu = !!edu && edu !== EDU_HIDDEN;
    return '<header class="pf-h">' +
      '<div class="pf-hr">' +
      '<div>وزارة التربية والتعليم</div>' +
      (s.directorate ? "<div>" + esc(s.directorate) + "</div>" : "") +
      (s.admin ? "<div>" + esc(s.admin) + "</div>" : "") +
      '<div class="pf-school">' + esc(s.school || "") + "</div>" +
      (showEdu ? '<div class="pf-edu">' + esc(edu) + "</div>" : "") +
      "</div>" +
      '<div class="pf-hc"><div class="pf-logo">' + (s.logo ? '<img src="' + s.logo + '" alt="">' : "") + "</div></div>" +
      '<div class="pf-hl"><div>العام الدراسي</div><div class="pf-year">' + A.d(esc(s.year)) + "</div>" +
      (stageName() ? "<div>" + esc(stageName()) + "</div>" : "") +
      "</div></header>" +
      '<div class="pf-band' + (big ? " big" : "") + '">' +
      '<span class="b-r">' + esc(right || "") + "</span>" +
      '<span class="b-t">' + esc(title) + "</span>" +
      '<span class="b-l">' + esc(left || "") + "</span></div>";
  }

  // التذييل: مسئول البيانات، رئيس الكنترول، مدير المدرسة (رئيس اللجنة اتشال) + رقم الصفحة
  function sig(name, who) {
    return '<div class="pf-sig"><b>' + esc(name) + '</b><span class="pf-who">' + esc(who || "") + '</span><span class="pf-ln"></span></div>';
  }
  function pfoot(no, total, qrText) {
    var s = db.settings;
    return '<footer class="pf-f">' +
      (qrText ? '<div class="pf-qr">' + qrSvg(qrText) + "</div>" : "") +
      '<div class="pf-sigs">' +
      sig("مسئول البيانات والمعلومات", s.dataOfficer) +
      sig("رئيس الكنترول", s.controlHead) +
      sig("مدير المدرسة", s.principal) +
      "</div>" +
      '<div class="pf-meta"><span>صفحة ' + A.d(no) + " من " + A.d(total) + "</span><span>" + esc(termName()) + "</span><span>" + A.d(today()) + "</span>" +
      (s.footer ? "<span>" + esc(s.footer) + "</span>" : "") + "</div></footer>";
  }
  // صفحة واحدة من مستند: رأس + شريط + متن + تذييل
  // تذييل مختصر لنسخة نصف الصفحة: التوقيعات فقط (رقم الصفحة مالوش معنى مع نسختين)
  function pfootSlim(extra) {
    var s = db.settings;
    return '<footer class="pf-f">' + (extra ? '<div class="pf-gline">' + extra + "</div>" : "") + '<div class="pf-sigs">' +
      sig("مسئول البيانات والمعلومات", s.dataOfficer) +
      sig("رئيس الكنترول", s.controlHead) +
      sig("مدير المدرسة", s.principal) +
      "</div></footer>";
  }
  function doc(o) {
    var pages = o.pages, n = pages.length;
    var cls = (o.cls || "") + (state.__land ? " land" : "");
    return pages.map(function (b, i) {
      var head = o.bare ? "" : phead(o.title, o.left, o.right, o.big);
      var foot = o.bare ? "" : pfoot(i + 1, n, o.qr ? o.qr(i) : "");
      return '<section class="pg ' + cls + '">' + head + b + foot + "</section>";
    }).join("");
  }
  function qrSvg(text) {
    try {
      if (typeof qrcode !== "function" || !text) return "";
      var q = qrcode(0, "M"); q.addData(text); q.make();
      return q.createSvgTag({ cellSize: 3, margin: 0 });
    } catch (e) { return ""; }
  }
  function decreeScope() {
    if (!A.decreeOn()) return " قواعد قرار 151/2026 غير مطبقة على هذه المرحلة.";
    if (!A.decreeCovered()) return " تنبيه: قرار 151/2026 يخص الحلقة الابتدائية، والقواعد مطبقة هنا على مرحلة أخرى.";
    return "";
  }
  var DECREE = "وفقا للقرار الوزارى رقم ١٥١ لسنة ٢٠٢٦ م";

  var B = {};

  // =====================================================================
  //  تقسيم الصفحات بالقياس الفعلي
  //  قبل كده كان كل كشف بيفترض عدد سطور ثابت لكل صفحة، فلما الاسم ياخد ٣ أو ٤
  //  سطور كان السطور الأخيرة بتطلع بره الصفحة وتتقص (وبتختفي معاها أرقام الجلوس
  //  والتذييل). هنا بنحط كل السطور في صفحة مخفية بنفس الستايل ونقيس ارتفاع كل
  //  سطر فعليًا، وبعدين نوزّعهم على صفحات في حدود المساحة المتاحة فعلًا.
  // =====================================================================
  function probeHost() {
    var host = document.createElement("div");
    host.className = "preview";
    host.style.cssText = "position:fixed;left:-30000px;top:0;width:340mm;visibility:hidden;pointer-events:none;z-index:-1";
    document.body.appendChild(host);
    return host;
  }
  // rows: مصفوفة HTML لكل سطر (<tr>…</tr>) — ترجع مصفوفة صفحات، كل صفحة فهارس السطور
  function splitByHeight(rows, ctx) {
    if (!rows.length) return [];
    var host = probeHost();
    var pg = document.createElement("section");
    pg.className = "pg " + (ctx.land ? "land " : "") + (ctx.cls || "");
    pg.innerHTML = (ctx.head || "") + '<div class="pbody"></div>' + (ctx.foot || "");
    host.appendChild(pg);
    // ctx.half: القياس على ارتفاع نصف صفحة (نسختين في صفحة واحدة)
    if (ctx.half) pg.style.height = "141mm";
    var box = pg.querySelector(".pbody");
    var afterHtml = ctx.after || "", noteHtml = ctx.note || "";
    box.innerHTML = (ctx.before || "") +
      '<table class="' + (ctx.tblCls || "pf-tbl") + '"><thead>' + (ctx.thead || "") + "</thead><tbody>" + rows.join("") + "</tbody></table>" +
      '<div class="pafter">' + afterHtml + "</div><div class=\"pnote\">" + noteHtml + "</div>";
    var cs = getComputedStyle(pg), padT = parseFloat(cs.paddingTop) || 0, padB = parseFloat(cs.paddingBottom) || 0;
    var pgR = pg.getBoundingClientRect(), boxR = box.getBoundingClientRect();
    var tbl = box.querySelector("table"), th = tbl.querySelector("thead");
    var footEl = pg.lastElementChild;
    var headUsed = boxR.top - pgR.top - padT;
    var footH = footEl ? footEl.getBoundingClientRect().height : 0;
    var avail = pg.clientHeight - padT - padB - headUsed - footH;
    var tblTop = tbl.getBoundingClientRect().top - boxR.top;
    var theadH = th ? th.getBoundingClientRect().height : 0;
    function blockH(html, sel) {
      if (!html) return 0;
      var el = box.querySelector(sel); if (!el) return 0;
      var st = getComputedStyle(el);
      return el.getBoundingClientRect().height + (parseFloat(st.marginTop) || 0) + (parseFloat(st.marginBottom) || 0);
    }
    var afterH = blockH(afterHtml, ".pafter"), noteH = blockH(noteHtml, ".pnote");
    var trs = box.querySelectorAll("tbody tr"), hs = [], i;
    for (i = 0; i < trs.length; i++) hs.push(trs[i].getBoundingClientRect().height);
    document.body.removeChild(host);
    var LIM = avail - (tblTop + theadH + afterH) - 2; // 2px أمان
    if (LIM < 10) LIM = 10;
    var pages = [], cur = [], used = 0;
    for (i = 0; i < hs.length; i++) {
      if (cur.length && used + hs[i] > LIM) { pages.push(cur); cur = []; used = 0; }
      cur.push(i); used += hs[i];
    }
    if (cur.length) pages.push(cur);
    // الملاحظة الطويلة بتحتاج مساحة في آخر صفحة: ننقل سطور من آخر صفحة لصفحة جديدة لحد ما تدخل
    if (noteH > 0 && noteH + (tblTop + theadH) < avail) {
      var guard = 0;
      while (guard++ < 200 && pages.length) {
        var last = pages[pages.length - 1], u = 0;
        last.forEach(function (k) { u += hs[k]; });
        if (u + noteH <= LIM) break;
        var carry = [];
        while (pages.length) {
          var L2 = pages[pages.length - 1], u2 = 0;
          L2.forEach(function (k) { u2 += hs[k]; });
          if (u2 + noteH <= LIM) break;
          carry.push(L2.pop());
          if (!L2.length) pages.pop();
        }
        carry.reverse();
        var c2 = [], u3 = 0;
        carry.forEach(function (k) {
          if (c2.length && u3 + hs[k] > LIM) { pages.push(c2); c2 = []; u3 = 0; }
          c2.push(k); u3 += hs[k];
        });
        if (c2.length) pages.push(c2);
        if (!carry.length) break;
      }
    }
    // موازنة: نوزّع السطور على الصفحات بالتساوي بدل ما آخر صفحة يطلع فيها سطر واحد
    if (pages.length > 1) {
      var totalUsed = 0;
      hs.forEach(function (h) { totalUsed += h; });
      var avg = totalUsed / pages.length;
      for (var pi = pages.length - 1; pi > 0; pi--) {
        var lastP = pages[pi], prevP = pages[pi - 1];
        if (!lastP.length || !prevP.length) continue;
        var uL = 0;
        lastP.forEach(function (k) { uL += hs[k]; });
        var tgt = Math.min(avg * 0.95, LIM - (pi === pages.length - 1 ? noteH : 0));
        while (prevP.length > 1) {
          var rr = prevP[prevP.length - 1];
          if (uL + hs[rr] > tgt) break;
          prevP.pop(); lastP.unshift(rr); uL += hs[rr];
        }
      }
    }
    return pages;
  }

  // هل الكشف كله يدخل في نص صفحة (نسخة واحدة)؟ بيرجع مستوى تصغير الخط 0..3، أو -1 لو مش داخل
  function duoFit(rowsHtml, ctx) {
    var host = probeHost();
    var pg = document.createElement("section");
    pg.className = "pg duo";
    pg.style.cssText = "height:278mm;overflow:hidden";
    host.appendChild(pg);
    var lv = -1;
    for (var i = 0; i <= 4; i++) {
      pg.innerHTML = '<div class="duo-copy s' + i + '" style="height:262mm;flex:none;width:50%;box-sizing:border-box;padding:0 2.5mm;overflow:hidden">' + ctx.head + ctx.sub2 +
        '<table class="pf-tbl big duo"><thead>' + ctx.thead + "</thead><tbody>" + rowsHtml + "</tbody></table>" + ctx.after + ctx.foot + "</div>";
      var cp = pg.firstElementChild;
      if (cp.scrollHeight <= cp.clientHeight + 1) { lv = i; break; }
    }
    document.body.removeChild(host);
    return lv;
  }

  // ---------------------------------------------------------------- شيت الكنترول
  // جدول واحد شامل كل المواد، أعمدة ضيقة، ورقة A4 أفقية واحدة
  B.control = function (g) {
    var term = db.ui.term, r2 = term === "r2";
    var subs = A.subjectsOf(g.id), list = A.studentsOf(g.id);
    var ranks = r2 ? {} : A.ranks(g.id, term);
    if (!list.length) return "<p>لا يوجد طلاب.</p>";
    if (!subs.length) return "<p>لا توجد مواد لهذا الصف.</p>";
    var n = subs.length;
    var cls = n > 13 ? " xtight" : (n > 9 ? " tight" : "");
    var outs = subs.filter(function (s) { return !s.inTotal; });
    var thead = '<tr><th rowspan="2" class="c-m">م</th><th rowspan="2" class="c-nm">الاسم</th><th rowspan="2" class="c-st">الجلوس</th>';
    subs.forEach(function (s) {
      thead += '<th colspan="' + (r2 ? 1 : 3) + '" class="c-sub' + (s.inTotal ? "" : " out") + '"><span class="v">' + esc(s.name) + "</span></th>";
    });
    if (!r2) thead += '<th rowspan="2" class="c-tot">المجموع</th><th rowspan="2" class="c-pct">%</th><th rowspan="2" class="c-gr">التقدير</th><th rowspan="2" class="c-rk">الترتيب</th>';
    thead += '<th rowspan="2" class="c-res">النتيجة</th></tr><tr>';
    subs.forEach(function (s) {
      thead += r2 ? "<th class='c-s'>درجة</th>" : "<th class='c-s'>تقييم " + A.d(s.a) + "</th><th class='c-s'>تحريري " + A.d(s.w) + "</th><th class='c-s'>جملة " + A.d(s.a + s.w) + "</th>";
    });
    thead += "</tr>";
    var rh = list.map(function (st, i) {
      var c = A.calc(st, term), byId = {};
      c.rows.forEach(function (r) { byId[r.sub.id] = r; });
      var row = "<tr><td>" + A.d(i + 1) + "</td><td class='nm nm1'>" + nameHtml(st.name, 32) + "</td><td>" + A.d(esc(st.seat)) + "</td>";
      subs.forEach(function (s) {
        var r = byId[s.id], cl = r && r.pass === false ? " fail" : "";
        if (r2) row += "<td" + cl + ">" + (r && r.t != null ? A.d(r.t) : "") + "</td>";
        else row += "<td>" + (r && r.a != null ? A.d(r.a) : "") + "</td><td>" + (r && r.w != null ? A.d(r.w) : "") + "</td><td" + cl + ">" + (r && r.t != null ? A.d(r.t) : "") + "</td>";
      });
      if (!r2) row += "<td>" + A.d(c.total) + "</td><td>" + A.d(c.pct) + "</td><td>" + esc(c.grade) + "</td><td>" + A.d(ranks[st.id] || "") + "</td>";
      row += "<td>" + esc(c.na ? "" : c.result) + "</td></tr>";
      return row;
    });
    var note = '<div class="pf-note">' + (outs.length ? "الأعمدة الرمادية مواد خارج المجموع: تُرصد وتظهر ولا تُضاف إلى المجموع الكلي ولا إلى النسبة. " : "") +
      "النجاح في المادة: 30% على الأقل من درجة امتحان نهاية الفصل الثاني مقابل نهايته العظمى (18 من 60 بالافتراضي)، ودرجة المادة النهائية = (مجموع الفصل الأول + مجموع الفصل الثاني) ÷ 2. المادة دون المستوى لها دور ثانٍ، ولو بقي الطالب دون المستوى يعيد السنة. من يقل حضوره عن الحد الأدنى لا يُنقل للصف الأعلى قبل أداء المهام والبرنامج العلاجي تحت إشراف المدرسة (قرار 151/2026)." + decreeScope() + "</div>";
    var title = "شيت الكنترول";
    var chunks = splitByHeight(rh, { land: true, cls: "land", head: phead(title, "", termTitle(g)), foot: pfoot(1, 1, ""), thead: thead, tblCls: "pf-tbl ctl" + cls, note: note });
    var bodies = chunks.map(function (ix, pi) {
      var h = '<table class="pf-tbl ctl' + cls + '"><thead>' + thead + "</thead><tbody>" + ix.map(function (i) { return rh[i]; }).join("") + "</tbody></table>";
      if (pi === chunks.length - 1) h += note;
      return h;
    });
    return doc({ title: title, left: "", right: termTitle(g), cls: "land", pages: bodies });
  };
  // ---------------------------------------------------------------- الشهادة
  // نموذج المدرسة: رأس + شريط + بيانات الطالب + شريط التقييم المختصر
  // + المواد المضافة + المواد غير المضافة + سطر المجاميع + توقيعات + تذييل
  function subLabel(r, term) {
    if (r.t == null) return "";
    var pc = r.max ? r.t / r.max * 100 : 0;
    if ((term === "yr" || term === "r2") && r.status) return r.status;
    return A.gradeLabel(pc);
  }
  function cfRow(r, term) {
    var w = term === "yr" ? "—" : (r.w == null ? "—" : A.d(r.w));
    var t = r.t == null ? "—" : A.d(r.t);
    return "<tr><td class='cf-nm'>" + esc(r.sub.name) + "</td><td>" + w + "</td><td>" + t + "</td><td>" + esc(subLabel(r, term)) + "</td></tr>";
  }
  function certBody(g, st, term) {
    var c = A.calc(st, term), s = db.settings;
    var inT = [], outT = [];
    c.rows.forEach(function (r) { (r.sub.inTotal ? inT : outT).push(r); });
    var wMax = 0, gMax = 0, uniform = true, seen = null;
    inT.forEach(function (r) {
      wMax += r.sub.w; gMax += r.max;
      if (seen == null) seen = r.sub.w; else if (seen !== r.sub.w) uniform = false;
    });
    var at = c.att || A.att(st);
    var head = '<div class="cf-stu"><div class="cf-stu-r">الطالب: <b>' + esc(st.name) + '</b></div><div class="cf-stu-l">' +
      '<span>الصف: ' + esc(g.name) + '</span>' +
      (stageName() ? '<span>المرحلة: ' + esc(stageName()) + "</span>" : "") +
      '<span>رقم اللجنة: ' + A.d(esc(st.committee || "—")) + "</span>" +
      '<span>رقم الجلوس: ' + A.d(esc(st.seat || "—")) + "</span>" +
      '<span>الفصل: ' + A.d(esc(st.cls || "—")) + "</span></div></div>";
    var top = '<table class="cf-top"><tr><th class="cf-h">بنود التقييم</th><th>الإمتحان التحريري</th><th>المجموع</th><th>التقدير</th></tr>' +
      '<tr><td class="cf-h">العظمى</td><td>' + (inT.length ? (uniform ? A.d(seen) : "متغير") : "—") + "</td><td>" + (inT.length ? "100" : "—") + '</td><td>—</td></tr></table>';
    var h = head + top;
    h += '<table class="cf-tab"><thead><tr><th colspan="4" class="cf-sec">المواد المضافة للمجموع</th></tr>' +
      '<tr><th class="cf-nm">المادة</th><th>درجة</th><th>المجموع</th><th>التقدير</th></tr></thead><tbody>' +
      (inT.length ? inT.map(function (r) { return cfRow(r, term); }).join("") : '<tr><td colspan="4">لا توجد مواد مضافة للمجموع.</td></tr>') +
      "</tbody></table>";
    if (outT.length) {
      h += '<table class="cf-tab"><thead><tr><th colspan="4" class="cf-sec">المواد الغير مضافة للمجموع</th></tr>' +
        '<tr><th class="cf-nm">المادة</th><th>درجة</th><th>المجموع</th><th>التقدير / الحالة</th></tr></thead><tbody>' +
        outT.map(function (r) { return cfRow(r, term); }).join("") + "</tbody></table>";
    }
    if (c.fails.length) h += '<div class="cf-note">' + (term === "t1" ? "له برنامج علاجى - " : "دور ثاني في: ") + esc(c.fails.map(function (x) { return x.name; }).join(" ، ")) + "</div>";
    if (c.attFail) h += '<div class="cf-note">نسبة الحضور أقل من ' + A.d(c.att.min) + "% (" + A.d(c.att.pct) + "%) — " + esc(c.result) + "</div>";
    h += '<div class="cf-tot">' +
      '<div><span>النسبة المئوية لحضور الطالب</span><b>' + (at.recorded && at.pct != null ? A.d(at.pct) + "%" : "—") + "</b></div>" +
      '<div><span>المجموع الكلى</span><b>' + A.d(c.total) + " : " + A.d(c.max) + "</b></div>" +
      '<div><span>النسبة المئوية</span><b>' + A.d(c.pct) + "%</b></div>" +
      '<div><span>التقدير</span><b>' + esc(c.grade || "—") + "</b></div>" +
      ((term === "yr" || term === "r2") ? '<div><span>النتيجة</span><b>' + esc(c.result) + "</b></div>" : "") +
      "</div>";
    h += '<div class="cf-sigs"><div><b>شئون الطلاب</b><span class="pf-ln"></span></div><div><b>مدير المدرسة</b><span class="pf-ln"></span></div><div><b>توقيع ولى الأمر</b><span class="pf-ln"></span></div></div>';
    return h;
  }
  B.cert = function (g) {
    var term = db.ui.term;
    var list = A.studentsOf(g.id).filter(function (s) { return !state.pstu || s.id === state.pstu; });
    var bodies = [];
    list.forEach(function (s) { var c = A.calc(s, term); if (c.na) return; bodies.push(certBody(g, s, term)); });
    if (!bodies.length) return "<p>لا توجد بيانات للطباعة.</p>";
    var title = "شهادة درجات وتقديرات " + termName() + " " + A.d(esc(db.settings.year));
    return doc({
      title: title, left: DECREE, right: "", big: true, cls: "certx", pages: bodies,
      qr: function (i) {
        var st = list.filter(function (s) { return !A.calc(s, term).na; })[i];
        if (!st) return "";
        var c = A.calc(st, term);
        return "EC|" + (db.settings.year || "").replace(/\s/g, "") + "|seat:" + (st.seat || "") + "|total:" + c.total + "/" + c.max + "|pct:" + c.pct;
      }
    });
  };

  // ---------------------------------------------------------------- شهادة تقدير
  // إطار مزخرف زي النموذج اللي بعته المستخدم: شعار المدرسة فوق في الإكليل،
  // العنوان، سطر المدرسة، منح هذه الشهادة، اسم الطالب، سبب التكريم، مع أطيب التمنيات، توقيعان
  B.praise = function (g) {
    var term = db.ui.term, n = Math.max(1, parseInt(A.ar2en(state.ptop), 10) || 10);
    var ranks = A.ranks(g.id, term);
    var list = A.studentsOf(g.id).filter(function (s) { return ranks[s.id] && ranks[s.id] <= n && A.calc(s, term).result === "ناجح"; });
    list.sort(function (a, b) { return ranks[a.id] - ranks[b.id]; });
    if (!list.length) return "<p>لا يوجد طلاب مكتملو الدرجات للتقدير.</p>";
    var st0 = db.settings;
    var bodies = list.map(function (st) {
      var fem = st.gender === "أنثى";
      var nm = st.name || "", sc = st0.school || "";
      // مقاسات بتصغر لو الاسم أو اسم المدرسة طويل، عشان ما يخرجش بره الإطار
      var nSz = nm.length > 26 ? 32 : nm.length > 21 ? 40 : nm.length > 17 ? 44 : 48;
      var scSz = sc.length > 34 ? 16 : sc.length > 26 ? 19 : 22;
      // شعار الوزارة اللي في بيانات المدرسة مش بيتطبع على شهادة التقدير (طلب المستخدم)
      return '<div class="pz">' +
        '<div class="pz-t pz-title">شهادة تقدير</div>' +
        '<div class="pz-t pz-school" style="font-size:' + scSz + 'pt">يسر إدارة ' + esc(sc) + "</div>" +
        '<div class="pz-t pz-give">منح هذه الشهادة الى ' + (fem ? "الطالبة" : "الطالب") + "</div>" +
        '<div class="pz-t pz-name" style="font-size:' + nSz + 'pt">' + esc(nm) + "</div>" +
        '<div class="pz-t pz-reason">لتفوق' + (fem ? "ها" : "ه") + " في اختبارات " + esc(termName()) + " للعام الدراسي " + A.d(esc(st0.year)) + "</div>" +
        '<div class="pz-t pz-wish">مع أطيب التمنيات</div>' +
        '<div class="pz-sigs">' +
        "<div><b>رئيس الكنترول</b><span>" + esc(st0.controlHead || "") + "</span></div>" +
        "<div><b>مدير المدرسة</b><span>" + esc(st0.principal || "") + "</span></div>" +
        "</div></div>";
    });
    return doc({ title: "شهادات تقدير للمتفوقين", pages: bodies, cls: "praise", bare: true });
  };

  // ---------------------------------------------------------------- بطاقات الجلوس
  B.seatcards = function (g) {
    var list = A.studentsOf(g.id).filter(function (s) { return s.seat; });
    if (!list.length) return "<p>لا توجد أرقام جلوس.</p>";
    var bodies = chunk(list, 8).map(function (pg) {
      return '<div class="cards">' + pg.map(function (s) {
        return '<div class="card8"><div class="ct">' + esc(db.settings.school) + "</div><div>بطاقة رقم الجلوس - " + esc(g.name) + "</div><h3>" + esc(s.name) + '</h3><div class="big-no">' + A.d(esc(s.seat)) + "</div><div>الفصل: " + A.d(esc(s.cls)) + " &nbsp; اللجنة: " + A.d(esc(s.committee || "-")) + "</div><small>" + A.d(esc(db.settings.year)) + "</small></div>";
      }).join("") + "</div>";
    });
    return doc({ title: "بطاقات أرقام الجلوس", left: "", right: termTitle(g), cls: "cards-page", pages: bodies });
  };

  // ---------------------------------------------------------------- كشوف اللجان
  // state.pduo = "1": نسختان من الكشف في صفحة واحدة (فوق بعض بخط قص)، كل نسخة كاملة برأسها وتوقيعاتها
  B.committees = function (g) {
    // اللجنة = القاعة: الكشف بيطلع بكل طلابها من كل الصفوف، وكل 2 طلاب على ديسك
    var gorder = {}; db.grades.forEach(function (x, i) { gorder[x.id] = i; });
    var nums = {};
    db.committees.forEach(function (c) { if ((!c.gradeId || c.gradeId === g.id) && c.no !== "" && c.no != null) nums[String(c.no)] = 1; });
    A.studentsOf(g.id).forEach(function (s) { if (s.committee) nums[String(s.committee)] = 1; });
    if (state.pcom) Object.keys(nums).forEach(function (k) { if (k !== String(state.pcom)) delete nums[k]; });
    var keys = Object.keys(nums);
    if (!keys.length) return "<p>لا يوجد طلاب موزعون على لجان.</p>";
    var duo = state.pduo !== "0";
    var bodies = [];
    keys.sort(function (a, b) { return a - b; }).forEach(function (no) {
      // كشف الصف الحالي في اللجنة: الأعمدة م، الاسم، رقم الجلوس — والصف مكتوب في رأس الكشف
      var list = A.studentsOf(g.id).filter(function (s) { return String(s.committee) === no; });
      if (!list.length) return;
      // ترتيب الكشف حسب رقم الجلوس (مش بالاسم ولا بالنوع)
      list = list.slice().sort(function (a, b) {
        var x = parseInt(a.seat, 10), y = parseInt(b.seat, 10);
        if (isNaN(x)) return 1;
        if (isNaN(y)) return -1;
        return x - y;
      });
      var boys = list.filter(function (s) { return A.genderOf(s) === "ذكر"; }).length;
      var thead = '<tr><th class="c-m">م</th><th class="nm">الاسم</th><th class="c-st">رقم الجلوس</th><th class="c-en">حالة القيد</th></tr>';
      var rh = list.map(function (s, i) {
        return "<tr><td class='c-m'>" + A.d(i + 1) + "</td><td class='nm nm1'>" + nameHtml(s.name, 35) + "</td><td>" + A.d(esc(s.seat)) + "</td><td class='c-en'>" + esc(s.status || "") + "</td></tr>";
      });
      // فوق الجدول: الصف الدراسي + أعداد المقيدين والبنين والبنات
      var above = '<div class="pf-gline">الصف الدراسي: ' + esc(g.name) + "</div>" +
        '<div class="pf-stats">عدد المقيدين: ' + A.d(list.length) + " &nbsp;&nbsp;|&nbsp;&nbsp; عدد البنين: " + A.d(boys) + " &nbsp;&nbsp;|&nbsp;&nbsp; عدد البنات: " + A.d(list.length - boys) + "</div>";
      var rec = db.committees.filter(function (x) { return String(x.no) === no && x.gradeId === g.id; })[0] ||
        db.committees.filter(function (x) { return String(x.no) === no; })[0];
      var place = rec && rec.place ? " - " + esc(rec.place) : "";
      var head = phead("كشف حضور اللجان", "", termName());
      var after = '<div class="pf-line">إجمالي طلاب اللجنة: ' + A.d(list.length) + " &nbsp;&nbsp; الحاضرون: ........ &nbsp;&nbsp; الغائبون: ........</div>";
      if (duo) {
        var sub2 = '<div class="pf-sub2">اللجنة رقم ' + A.d(no) + place + "</div>" + above;
        var lv = duoFit(rh.join(""), { head: head, sub2: sub2, thead: thead, after: after, foot: pfootSlim() });
        if (lv >= 0) {
          var full = '<div class="duo-copy s' + lv + '">' + head + sub2 +
            '<table class="pf-tbl big duo"><thead>' + thead + "</thead><tbody>" + rh.join("") + "</tbody></table>" + after + pfootSlim() + "</div>";
          bodies.push(full + full);
        } else {
          var parts = splitByHeight(rh, { cls: "duo", half: 1, head: head + sub2, foot: pfootSlim(), thead: thead, tblCls: "pf-tbl big duo", after: after });
          parts.forEach(function (ix, pi) {
            var cont = pi > 0 ? ' <small class="pf-cont">(تابع)</small>' : "";
            var copy = '<div class="duo-copy s4">' + head +
              '<div class="pf-sub2">اللجنة رقم ' + A.d(no) + place + cont + "</div>" +
              '<table class="pf-tbl big duo"><thead>' + thead + "</thead><tbody>" + ix.map(function (j) { return rh[j]; }).join("") + "</tbody></table>" +
              after + pfootSlim() + "</div>";
            bodies.push(copy + copy);
          });
        }
      } else {
        var before = '<div class="pf-sub2">اللجنة رقم ' + A.d(no) + place + "</div>" + above;
        splitByHeight(rh, { head: head, foot: pfoot(1, 1, ""), thead: thead, tblCls: "pf-tbl big", before: before, after: after }).forEach(function (ix) {
          bodies.push(before + '<table class="pf-tbl big"><thead>' + thead + "</thead><tbody>" + ix.map(function (i) { return rh[i]; }).join("") + "</tbody></table>" + after);
        });
      }
    });
    if (!bodies.length) return "<p>لا يوجد طلاب موزعون على لجان.</p>";
    return doc({ title: "كشف حضور اللجان", left: "", right: termTitle(g), pages: bodies, cls: duo ? "duo" : "", bare: duo });
  };
  // ---------------------------------------------------------------- أغلفة
  function coverTable(rows) {
    return '<table class="pf-tbl big form"><tbody>' + rows.map(function (r) {
      return "<tr><th>" + esc(r[0]) + "</th><td" + (r[2] ? ' style="height:26mm"' : "") + ">" + (r[1] || "") + "</td></tr>";
    }).join("") + "</tbody></table>";
  }
  B.ans = function (g) {
    var subs = A.subjectsOf(g.id), sub = subs.filter(function (s) { return s.id === state.psub; })[0] || subs[0];
    var list = A.studentsOf(g.id), by = {};
    list.forEach(function (s) { if (s.committee) (by[s.committee] = by[s.committee] || []).push(s); });
    var keys = Object.keys(by).filter(function (k) { return !state.pcom || k === state.pcom; }).sort(function (a, b) { return a - b; });
    if (!sub || !keys.length) return "<p>لا توجد لجان موزعة أو مواد.</p>";
    var bodies = keys.map(function (k) {
      var seats = by[k].map(function (s) { return parseInt(s.seat, 10); }).filter(function (x) { return !isNaN(x); });
      return coverTable([
        ["المادة", esc(sub.name)],
        ["الصف", esc(g.name)],
        ["رقم اللجنة", A.d(k)],
        ["عدد الطلاب بالكشف", A.d(by[k].length)],
        ["أرقام الجلوس من - إلى", seats.length ? A.d(Math.min.apply(null, seats)) + " - " + A.d(Math.max.apply(null, seats)) : ""],
        ["عدد الحاضرين", ""], ["عدد الغائبين", ""], ["عدد الأوراق المسلمة", ""], ["اليوم والتاريخ", ""],
        ["الملاحظون (أسماء وتوقيعات)", "", 1], ["رئيس اللجنة", ""]
      ]);
    });
    return doc({ title: "غلاف أوراق الإجابة", left: "", right: termTitle(g), pages: bodies });
  };
  B.qcover = function (g) {
    var subs = A.subjectsOf(g.id), sel = state.psub ? subs.filter(function (s) { return s.id === state.psub; }) : subs;
    if (!sel.length) return "<p>لا توجد مواد.</p>";
    var bodies = sel.map(function (s) {
      return coverTable([
        ["المادة", esc(s.name)], ["الصف", esc(g.name)],
        ["الدرجة الكلية", A.d(s.a + s.w) + " (التحريري " + A.d(s.w) + ")"],
        ["عدد الطلاب", A.d(A.studentsOf(g.id).length)],
        ["عدد النسخ", ""], ["اليوم والتاريخ", ""], ["زمن الامتحان", ""], ["واضع الامتحان", ""], ["المراجع", ""], ["توقيع رئيس الكنترول", ""]
      ]);
    });
    return doc({ title: "غلاف أوراق الأسئلة", left: "", right: termTitle(g), pages: bodies });
  };

  // ---------------------------------------------------------------- إخطارات أولياء الأمور
  B.notice = function (g) {
    var term = db.ui.term;
    var list = A.studentsOf(g.id).filter(function (s) { return !state.pstu || s.id === state.pstu; }), out = [];
    list.forEach(function (s) {
      var c = A.calc(s, term); if (c.na) return;
      out.push('<div class="notice"><h3>إخطار ولي الأمر</h3><p>السيد ولي أمر الطالب / الطالبة: <b>' + esc(s.name) + "</b> (" + esc(g.name) + ") رقم الجلوس " + A.d(esc(s.seat)) + "</p><p>نحيطكم علمًا بأن نتيجة " + esc(termName()) + " للعام الدراسي " + A.d(esc(db.settings.year)) + ": <b>" + esc(c.result) + "</b>" +
        (term !== "r2" && c.complete ? " بمجموع " + A.d(c.total) + " من " + A.d(c.max) + " ونسبة " + A.d(c.pct) + "% وتقدير " + esc(c.grade) + (A.gradeAct(c.pct) ? "، ويُقترح له: " + esc(A.gradeAct(c.pct)) : "") : "") + "." +
        (c.fails.length ? " المواد دون المستوى (لها دور ثانٍ): " + esc(c.fails.map(function (x) { return x.name; }).join("، ")) + "." : "") +
        (A.att(s).fail ? " نسبة الحضور أقل من " + A.d(A.att(s).min) + "% (" + A.d(A.att(s).pct) + "%)، ولا يُنقل الطالب للصف الأعلى قبل أداء المهام والبرنامج العلاجي تحت إشراف المدرسة." : "") +
        '</p><p>برجاء التوقيع بالعلم: ........................</p></div>');
    });
    if (!out.length) return "<p>لا توجد بيانات.</p>";
    return doc({ title: "إخطارات أولياء الأمور بالنتيجة", left: "", right: termTitle(g), cls: "notice-page", pages: chunk(out, 3).map(function (p) { return p.join(""); }) });
  };

  // ---------------------------------------------------------------- الكشوف
  function listDoc(title, g, rows, cols, per, cls) {
    if (!rows.length) return "<p>لا توجد بيانات.</p>";
    var tblCls = "pf-tbl " + (cls === "small" ? "" : "big");
    var wst = function (c) { return c[3] ? ' style="width:' + c[3] + '%"' : ""; };
    var thead = '<tr><th class="c-m">م</th>' + cols.map(function (c) { return "<th" + (c[2] ? ' class="nm"' : "") + wst(c) + ">" + c[0] + "</th>"; }).join("") + "</tr>";
    var rh = rows.map(function (r, i) {
      return "<tr><td class='c-m'>" + A.d(i + 1) + "</td>" + cols.map(function (c) { return "<td" + (c[2] ? ' class="nm nm1"' : "") + wst(c) + ">" + c[1](r) + "</td>"; }).join("") + "</tr>";
    });
    var chunks = splitByHeight(rh, { head: phead(title, "", termTitle(g)), foot: pfoot(1, 1, ""), thead: thead, tblCls: tblCls });
    var bodies = chunks.map(function (ix) {
      return '<table class="' + tblCls + '"><thead>' + thead + "</thead><tbody>" + ix.map(function (i) { return rh[i]; }).join("") + "</tbody></table>";
    });
    return doc({ title: title, left: "", right: termTitle(g), pages: bodies });
  }
  B.names = function (g) {
    return listDoc("كشف أسماء الطلاب", g, A.studentsOf(g.id), [["الاسم", function (s) { return nameHtml(s.name, 55); }, 1, 48], ["الفصل", function (s) { return A.d(esc(s.cls)); }, 0, 13], ["رقم الجلوس", function (s) { return A.d(esc(s.seat)); }, 0, 16], ["اللجنة", function (s) { return A.d(esc(s.committee)); }, 0, 13]]);
  };
  B.absence = function (g) {
    var rows = A.studentsOf(g.id).map(function (s) { return { s: s, a: A.att(s) }; }).filter(function (x) { return x.a.abs > 0; });
    return listDoc("كشف الغياب", g, rows, [["الاسم", function (x) { return nameHtml(x.s.name, 34); }, 1, 34], ["الفصل", function (x) { return A.d(esc(x.s.cls)); }, 0, 8], ["رقم الجلوس", function (x) { return A.d(esc(x.s.seat)); }, 0, 11], ["غياب الفصل الأول", function (x) { return A.d(x.s.abs1 == null ? 0 : x.s.abs1); }, 0, 10], ["غياب الفصل الثاني", function (x) { return A.d(x.s.abs2 == null ? 0 : x.s.abs2); }, 0, 10], ["إجمالي الغياب", function (x) { return A.d(x.a.abs); }, 0, 9], ["نسبة الحضور", function (x) { return x.a.pct == null ? "-" : A.d(x.a.pct) + "%"; }, 0, 10], ["أقل من الحد الأدنى", function (x) { return x.a.fail ? "نعم" : "لا"; }, 0, 10]]);
  };
  B.second = function (g) {
    // الكشف بيضم أصحاب الدور الثاني في المواد + الممنوعين من النقل بسبب نسبة الحضور (بسببهم ظاهر)
    var rows = A.studentsOf(g.id).map(function (s) { return { s: s, c: A.calc(s, "yr") }; })
      .filter(function (x) { return x.c.result === "دور ثان" || x.c.result === "راسب بسبب نسبة الحضور"; });
    return listDoc("كشف طلاب الدور الثاني", g, rows, [
      ["الاسم", function (x) { return nameHtml(x.s.name, 36); }, 1, 36],
      ["رقم الجلوس", function (x) { return A.d(esc(x.s.seat)); }, 0, 12],
      ["المواد المطلوب امتحانها", function (x) { return x.c.fails.length ? esc(x.c.fails.map(function (f) { return f.name; }).join("، ")) : "—"; }, 0, 26],
      ["السبب", function (x) { return x.c.attFail ? "نسبة الحضور أقل من " + A.d(x.c.att.min) + "% (" + A.d(x.c.att.pct) + "%)" : "دون المستوى في مادة"; }, 0, 24]
    ]);
  };
  B.stat = function (g) {
    var body = '<div class="pf-sub2">' + esc(g.name) + (A.state.rs ? " - الفصل " + esc(A.state.rs) : "") + "</div>" +
      '<div class="stabwrap">' + A.statHtml(g, db.ui.term, A.state.rs || "") + "</div>" +
      '<div class="pf-note">ناجحون = من اجتاز المواد كلها. له برنامج علاجي = من نسبته أقل من 50%. النسبة = ناجحون ÷ حاضرون. دون المستوى في مادة يعني دور ثانٍ فيها، ولو بقي دون المستوى يعيد السنة. من يقل حضوره عن الحد الأدنى لا يُنقل للصف الأعلى قبل أداء المهام والبرنامج العلاجي تحت إشراف المدرسة (قرار 151/2026). التربية الدينية لا تدخل في المجموع الكلي.' + decreeScope() + "</div>";
    return doc({ title: "إحصاء الفصل", left: "", right: termTitle(g), cls: "land statx", pages: [body] });
  };
  B.general = function (g) {
    var term = db.ui.term, ranks = term === "r2" ? {} : A.ranks(g.id, term);
    var rows = A.studentsOf(g.id).map(function (s) { return { s: s, c: A.calc(s, term) }; }).filter(function (x) { return !x.c.na; });
    return listDoc("كشف النتيجة العامة", g, rows, [["الاسم", function (x) { return nameHtml(x.s.name, 34); }, 1, 32], ["الجلوس", function (x) { return A.d(esc(x.s.seat)); }, 0, 9], ["المجموع", function (x) { return A.d(x.c.total); }, 0, 9], ["%", function (x) { return A.d(x.c.pct); }, 0, 6], ["التقدير", function (x) { return esc(x.c.grade); }, 0, 10], ["الإجراء المقترح", function (x) { return esc(A.gradeAct(x.c.pct)); }, 0, 13], ["الترتيب", function (x) { return A.d(ranks[x.s.id] || ""); }, 0, 8], ["الحضور", function (x) { var at = x.c.att || A.att(x.s); return at.pct == null ? "-" : A.d(at.pct) + "%"; }, 0, 8], ["النتيجة", function (x) { return esc(x.c.result); }, 0, 11]], 15, "small");
  };

  // =====================================================================
  //  سجلات الكنترول — المرحلة الأولى: النماذج اللي بتتعبأ من بيانات البرنامج
  //  كل نموذج هنا مبني على شيتاته (ملف الصف) بنفس حقوله، مش على كلام من عندنا
  // =====================================================================
  function comsOf(g) {
    var by = {};
    A.studentsOf(g.id).forEach(function (s) { if (s.committee) (by[s.committee] = by[s.committee] || []).push(s); });
    return Object.keys(by).sort(function (a, b) { return (+a) - (+b); }).map(function (k) { return { no: k, list: by[k] }; });
  }
  function seatsOf(list) {
    return list.map(function (s) { return parseInt(s.seat, 10); }).filter(function (x) { return !isNaN(x); });
  }
  function tblWrap(thead, rows, cls) {
    return '<table class="pf-tbl ' + (cls || "big") + '"><thead>' + thead + "</thead><tbody>" + rows.join("") + "</tbody></table>";
  }
  function blanks(n, cells) {
    var o = [];
    for (var i = 0; i < n; i++) {
      o.push("<tr>" + cells.map(function (c, j) {
        return "<td" + (j === 0 ? " class='c-m'" : "") + ">" + (typeof c === "function" ? c(i) : c) + "</td>";
      }).join("") + "</tr>");
    }
    return o;
  }

  // 25) دليل اللجان: رقم اللجنة / من / إلى / العدد / ملاحظات
  B.cguide = function (g) {
    var coms = comsOf(g);
    if (!coms.length) return "<p>لا توجد لجان للصف ده. وزّع الطلاب على اللجان من شاشة «الجلوس واللجان» الأول.</p>";
    var thead = "<tr><th class='c-m'>م</th><th class='c-st'>رقم اللجنة</th><th class='c-st'>من</th><th class='c-st'>إلى</th><th class='c-sr'>العدد</th><th class='c-note'>ملاحظات</th></tr>";
    var rh = coms.map(function (c, i) {
      var st = seatsOf(c.list);
      return "<tr><td>" + A.d(i + 1) + "</td><td>" + A.d(c.no) + "</td><td>" + (st.length ? A.d(Math.min.apply(null, st)) : "") +
        "</td><td>" + (st.length ? A.d(Math.max.apply(null, st)) : "") + "</td><td>" + A.d(c.list.length) + "</td><td></td></tr>";
    });
    var chunks = splitByHeight(rh, { head: phead("دليل اللجان", "", termTitle(g)), foot: pfoot(1, 1, ""), thead: thead, tblCls: "pf-tbl big" });
    var bodies = chunks.map(function (ix) { return tblWrap(thead, ix.map(function (i) { return rh[i]; }), "big"); });
    return doc({ title: "دليل اللجان", left: "", right: termTitle(g), pages: bodies });
  };

  // 12) بيان إجمالى بأعداد التلاميذ المتقدمين للامتحان — لكل صف
  B.counts = function (g) {
    var grades = db.grades.filter(function (x) { return A.studentsOf(x.id).length; });
    if (!grades.length) return "<p>لا يوجد طلاب مسجلين.</p>";
    var thead = "<tr><th class='c-nm'>البيانات</th><th>مقيد</th><th>مستجد</th><th>منقول</th><th>معيد</th><th>مسلم</th><th>مسيحى</th></tr>";
    var blocks = grades.map(function (x) {
      var list = A.studentsOf(x.id);
      var boys = list.filter(function (s) { return s.gender !== "أنثى"; });
      var girls = list.filter(function (s) { return s.gender === "أنثى"; });
      var n = function (arr, f) { return A.d(arr.filter(f).length); };
      var stat = function (v) { return function (s) { return (s.status || "مستجد") === v; }; };
      var row = function (label, arr) {
        return "<tr><td class='c-nm'>" + label + "</td><td>" + A.d(arr.length) + "</td><td>" + n(arr, stat("مستجد")) + "</td><td>" + n(arr, stat("منقول")) +
          "</td><td>" + n(arr, stat("معيد")) + "</td><td>" + n(arr, function (s) { return s.religion !== "مسيحى" && s.religion !== "مسيحي"; }) +
          "</td><td>" + n(arr, function (s) { return s.religion === "مسيحى" || s.religion === "مسيحي"; }) + "</td></tr>";
      };
      return '<div class="pf-sub2">بيان بأعداد تلاميذ ' + esc(x.name) + "</div>" +
        tblWrap(thead, [row("بنون", boys), row("بنات", girls), row("جملة", list)], "big");
    });
    var pages = chunk(blocks, 3).map(function (p) { return p.join(""); });
    return doc({ title: "بيان بأعداد التلاميذ المتقدمين للامتحان", left: "", right: termTitle(g), pages: pages });
  };

  // 13) استمارة غياب — قصاصة تتكتب في اللجنة (6 في الصفحة)
  B.absslip = function (g) {
    var s = db.settings;
    var one = function () {
      return '<div class="slip">' +
        '<div class="sl-h">' + esc(s.school || "") + " — " + esc(s.admin || "") + "</div>" +
        "<h4>استمارة غياب</h4>" +
        '<div class="sl-r">الاسم: ..................................................</div>' +
        '<div class="sl-r">الصف: ' + esc(g.name) + " — الفصل: ..............</div>" +
        '<div class="sl-r">رقم الجلوس: .................. رقم اللجنة: ............</div>' +
        '<div class="sl-r">المادة: .............................. الفترة: ..............</div>' +
        '<div class="sl-r">التاريخ: ........ / ........ / 20......</div>' +
        '<div class="sl-r">الملاحظان: 1) .......................... 2) ..........................</div>' +
        '<div class="sl-f"><span>مراقب الدور: ..........................</span><span>التوقيع: ............</span></div>' +
        "</div>";
    };
    var slips = [];
    for (var i = 0; i < 6; i++) slips.push(one());
    return doc({ title: "استمارة غياب", left: "", right: termTitle(g), pages: ['<div class="slips">' + slips.join("") + "</div>"] });
  };

  // 14) الغياب اليومى — سطر لكل لجنة، والعدد بيتحسب من البرنامج
  B.dailyabs = function (g) {
    var coms = comsOf(g);
    var thead = "<tr><th class='c-sr'>اللجنة</th><th class='c-sr'>العدد</th><th class='c-sr'>غائب</th><th class='c-nm'>اسم التلميذ</th><th class='c-st'>رقم الجلوس</th><th>الملاحظان</th><th>مراقب الدور</th></tr>";
    var rows = coms.map(function (c) {
      return "<tr><td>" + A.d(c.no) + "</td><td>" + A.d(c.list.length) + "</td><td></td><td></td><td></td><td></td><td></td></tr>";
    });
    var min = 8 - rows.length;
    if (min > 0) rows = rows.concat(blanks(min, [function (i) { return A.d(coms.length + i + 1); }, "", "", "", "", "", ""]));
    var head = '<div class="pf-gline">الصف الدراسي: ' + esc(g.name) + "</div>" +
      '<div class="pf-stats2"><span>اليوم: ....................</span><span>التاريخ: ...... / ...... / 20......</span><span>المادة: ....................</span><span>الفترة: ..............</span></div>';
    var chunks = splitByHeight(rows, { head: phead("الغياب اليومى", "", termTitle(g)), foot: pfoot(1, 1, ""), thead: thead, tblCls: "pf-tbl big", before: head });
    var bodies = chunks.map(function (ix) { return head + tblWrap(thead, ix.map(function (i) { return rows[i]; }), "big"); });
    return doc({ title: "الغياب اليومى", left: "", right: termTitle(g), pages: bodies.length ? bodies : [head + tblWrap(thead, rows, "big")] });
  };

  // 27) أغلفة وملصقات الكنترول — غلاف لكل لجنة على تصميمه:
  //     العام الدراسي / لجنة رقم / ( رقم اللجنة ) / عدد التلاميذ / أرقام الجلوس من-إلى /
  //     مسلم ومسيحى ودمج / بنين وبنات / حالة القيد / الصف / رئيس الكنترول ورئيس اللجان
  B.envlbl = function (g) {
    var coms = comsOf(g);
    if (!coms.length) return "<p>لا توجد لجان للصف ده. وزّع الطلاب على اللجان من شاشة «الجلوس واللجان» الأول.</p>";
    var s = db.settings;
    var cnt = function (arr, f) { return A.d(arr.filter(f).length); };
    var bodies = coms.map(function (c) {
      var list = c.list, st = seatsOf(list);
      var rel = function (v) { return function (x) { return (x.religion || "") === v; }; };
      var fem = function (x) { return A.genderOf(x) !== "ذكر"; };
      var girls = list.filter(fem);
      var boys = list.filter(function (x) { return !fem(x); });
      var stat = function (v) { return function (x) { return (x.status || "مستجد") === v; }; };
      var merged = list.filter(function (x) { return x.merge === "نعم"; });
      var cell = function (k, v) { return '<div class="cov-cell"><span>' + k + "</span><b>" + v + "</b></div>"; };
      return '<div class="cov">' +
        '<div class="cov-year">العام الدراسى ' + A.d(esc(s.year)) + "م</div>" +
        '<div class="cov-title">لجنة رقم</div>' +
        '<div class="cov-no"><i>◄</i><b>( ' + A.d(c.no) + " )</b></div>" +
        '<div class="cov-line"><span>عدد التلاميذ باللجنة:</span><b class="cov-num">' + A.d(list.length) + "</b></div>" +
        '<div class="cov-line"><span class="cov-lbl">أرقام الجلوس</span><span>من</span><b class="cov-num">' + (st.length ? A.d(Math.min.apply(null, st)) : "") +
        '</b><span>إلى</span><b class="cov-num">' + (st.length ? A.d(Math.max.apply(null, st)) : "") + "</b></div>" +
        '<div class="cov-cells">' + cell("مسلم", cnt(list, rel("مسلم"))) + cell("مسيحى", cnt(list, rel("مسيحى"))) + cell("دمج", A.d(merged.length)) + "</div>" +
        '<div class="cov-cells">' + cell("بنين", A.d(boys.length)) + cell("بنات", A.d(girls.length)) + "</div>" +
        '<div class="cov-cells cov-cells3">' + cell("مستجد", cnt(list, stat("مستجد"))) + cell("منقول", cnt(list, stat("منقول"))) + cell("معيد", cnt(list, stat("معيد"))) + "</div>" +
        '<div class="cov-grade">' + esc(g.name) + "</div>" +
        '<div class="cov-sigs"><div><span>رئيس الكنترول</span><b>' + esc(s.controlHead || "") + "</b></div>" +
        "<div><span>رئيس اللجان</span><b>" + esc(s.principal || "") + "</b></div></div>" +
        "</div>";
    });
    return doc({ title: "أغلفة وملصقات الكنترول", bare: true, pages: bodies });
  };

  // 24) محضر مراجعة نسبة 10% من أوراق الإجابة
  B.ten = function (g) {
    var subs = A.subjectsOf(g.id), sub = subs.filter(function (x) { return x.id === state.psub; })[0] || subs[0];
    if (!sub) return "<p>لا توجد مواد للصف ده.</p>";
    var list = A.studentsOf(g.id);
    var absent = list.filter(function (s) { return A.att(s).abs > 0; }).length;
    var present = list.length - absent;
    var thead = "<tr><th class='c-m'>م</th><th class='c-st'>الرقم السري</th><th colspan='2'>قبل المراجعة</th><th colspan='2'>بعد المراجعة</th><th class='c-note'>ملاحظات</th></tr>" +
      "<tr><th></th><th></th><th>الدرجة بالأرقام</th><th>الدرجة بالحروف</th><th>الدرجة بالأرقام</th><th>الدرجة بالحروف</th><th></th></tr>";
    var sample = Math.max(1, Math.round(list.length * 0.1));
    var pick = list.slice(0, sample);
    var rows = pick.map(function (s, i) {
      return "<tr><td>" + A.d(i + 1) + "</td><td>" + A.d(esc(s.secret || "")) + "</td><td></td><td></td><td></td><td></td><td></td></tr>";
    });
    var head = '<div class="ten-f">إنــه فى يوم ................................ الموافق .......... / .......... / 20...... م</div>' +
      '<div class="ten-f">حضر السيد الأستاذ / ................................................ موجه مادة <b>' + esc(sub.name) + "</b></div>" +
      '<div class="ten-f">وقد قام بفحص ومراجعة عينات عشوائية بنسبة 10% من أوراق إجابة مادة <b>' + esc(sub.name) + "</b> للصف <b>" + esc(g.name) + "</b></div>" +
      '<div class="pf-stats2"><span>مقيد: ' + A.d(list.length) + "</span><span>حاضر: " + A.d(present) + "</span><span>غائب: " + A.d(list.length - present) + "</span><span>عدد العينة: " + A.d(sample) + "</span></div>";
    var chunks = splitByHeight(rows, { head: phead("محضر مراجعة نسبة 10% من أوراق الإجابة", "", termTitle(g)), foot: pfoot(1, 1, ""), thead: thead, tblCls: "pf-tbl big", before: head });
    var bodies = chunks.map(function (ix) { return head + tblWrap(thead, ix.map(function (i) { return rows[i]; }), "big"); });
    return doc({ title: "محضر مراجعة نسبة 10% من أوراق الإجابة", left: "", right: termTitle(g), pages: bodies.length ? bodies : [head + tblWrap(thead, rows, "big")] });
  };


  // =====================================================================
  //  سجلات الكنترول — المرحلة الثانية: المحاضر والتعليمات
  //  كل النصوص منقولة حرفيًا من شيتاته، والخطوط فاضية زي الشيت
  // =====================================================================
  function dots(n) { var o = ""; for (var i = 0; i < n; i++) o += "."; return o; }
  function ln(t) { return '<div class="reg-t">' + t + "</div>"; }
  function blanksRows(n, cols, firstNum) {
    var out = [];
    for (var i = 0; i < n; i++) {
      out.push("<tr>" + cols.map(function (c, j) {
        return "<td" + (j === 0 ? " class='c-m'" : "") + ">" + (j === 0 && firstNum !== false ? A.d(i + 1) : (typeof c === "function" ? c(i) : c)) + "</td>";
      }).join("") + "</tr>");
    }
    return out;
  }
  // خط المحاضر ثابت موحّد 12pt، وبنصغّر بس لو المحتوى فاض عن الصفحة
  var FIT_SIZES = [12, 11.5, 11, 10.5, 10, 9.5, 9];
  var lastFit = 0;
  function fitReg(html, title) {
    var host = probeHost();
    // بنقيس على صفحة كاملة بنفس الرأس والتذييل ومقاس الورقة بالظبط
    var pg = document.createElement("section");
    pg.className = "pg";
    pg.style.cssText = "width:209.5mm;height:270mm;padding:8mm 7mm;overflow:hidden;box-sizing:border-box";
    host.appendChild(pg);
    var head = phead(title, "", ""), foot = pfoot(1, 1, "");
    var chosen = FIT_SIZES[FIT_SIZES.length - 1];
    for (var i = 0; i < FIT_SIZES.length; i++) {
      pg.innerHTML = head + '<div class="regfit" style="font-size:' + FIT_SIZES[i] + 'pt">' + html + "</div>" + foot;
      if (pg.scrollHeight <= pg.clientHeight + 1) { chosen = FIT_SIZES[i]; break; }
    }
    document.body.removeChild(host);
    lastFit = chosen;
    return '<div class="regfit regfill" style="font-size:' + chosen + 'pt">' + html + "</div>";
  }
  function regDoc(title, pages) {
    var g = A.curGrade();
    var fits = pages.map(function (x) { return fitReg(x, title); });
    if (window.console && console.debug) console.debug("register", title, "font", lastFit, "pages", fits.length);
    return doc({ title: title, left: "", right: g ? termTitle(g) : "", pages: fits });
  }
  function sigLine(l, r) {
    return '<div class="reg-sig"><div><b>' + l + '</b><span class="pf-ln"></span></div><div><b>' + r + '</b><span class="pf-ln"></span></div></div>';
  }
  var NAME_THEAD = "<tr><th class='c-m'>م</th><th class='c-name'>الاسم</th><th class='c-job'>الوظيفة</th><th class='c-work'>العمل المكلف به</th><th class='c-sig'>التوقيع</th></tr>";
  var DAY_HDR = ["السبت", "الاحد", "الاثنين", "الثلاثاء", "الأربعاء"];

  // 1) تشكيل لجنة النظام والمراقبة
  B.rForm = function () {
    return regDoc("محضر تشكيل لجنة النظام والمراقبة", [
      ln("إنــه فى يوم " + dots(24) + " الموافق : / / 20 م قد تم تكليف لجنة الكنترول على النحو التالى :") +
      tblWrap(NAME_THEAD, blanksRows(12, ["", "", "", "", ""]), "big")
    ]);
  };

  // 2) تعيين مراقبى اللجان
  B.rMonitors = function () {
    var tasks = [
      "التأكد من سلامة بيانات التلاميذ و جلوس كل طالب في مكانه وهدوء اللجنة من أول يوم في الامتحانات .",
      "استلام أوراق الإجابة قبل الامتحان بمدة ربع ساعة .",
      "الالتزام في الدور الذى تشرف عليه .",
      "بعد انتهاء اللجنة في سلام ... عليك باستلام الأوراق و ترتيبها في كل لجنة و تسلمها بنفسك .",
      "يداً بيد لحجرة النظام والمراقبة وعدم المغادرة إلا بعد التأكد من سلامة جميع الأوراق .",
      "توقيع الملاحظين على بيانات التلاميذ واستمارة الغياب ."
    ];
    var after = ln("<b>مهام مراقبى اللجان :-</b>") +
      tblWrap("<tr><th class='c-m'>م</th><th>المهام</th></tr>", tasks.map(function (t, i) {
        return "<tr><td>" + A.d(i + 1) + "</td><td class='nm'>" + esc(t) + "</td></tr>";
      }), "big");
    return regDoc("تعيين مراقبى اللجان", [
      ln("إنــه فى يوم " + dots(24) + " الموافق : / / 20 م قد تم تكليف كل من السادة الآتية أسماؤهم كمراقبى أدوار اللجان :") +
      tblWrap(NAME_THEAD, blanksRows(10, ["", "", "", "", ""]), "big") + after
    ]);
  };

  // 3) توزيع خطة العمل داخل الكنترول
  B.rWorkplan = function () {
    var works = [
      "فرز أوراق الإجابة وختمها .",
      "عد أوراق الإجابة ووضعها فى مظاريف الإجابة .",
      "تسليم أوراق الإجابة للمراقبين .",
      "تسجيل الغياب فى اللجان وتوزيع استمارات الغياب فى اللجان .",
      "استلام أوراق الإجابة من المراقبين والتأكد من سلامة الأوراق واستمارات الغيـــاب وإمضاءات المـــلاحظيــن عليها .",
      "دق السرى على أوراق الإجابة",
      "تسليم أوراق الإجابة إلى لجنة التصحيح و استلامها بعد التصحيح .",
      "رصد الدرجات فى الشيت كنترول .",
      "كتابة الشيت الورقى .",
      "مراجعة رصد الدرجات ."
    ];
    var rows = works.map(function (t, i) {
      return "<tr><td class='c-m'>" + A.d(i + 1) + "</td><td class='nm'>" + esc(t) + "</td><td></td><td></td></tr>";
    });
    return regDoc("توزيع خطة العمل داخل الكنترول", [
      tblWrap("<tr><th class='c-m'>م</th><th>العمل</th><th>القائم بالعمل</th><th>التوقيع</th></tr>", rows, "big")
    ]);
  };

  // 4) تعيين مسئول الأمن
  B.rSecurity = function () {
    var rows = blanksRows(2, ["", "", ""]).map(function (r) { return r.replace("<td></td><td></td>", "<td></td><td></td>"); });
    var thead = "<tr><th class='c-m'>م</th><th class='c-name'>الاسم</th><th>التوقيع</th></tr>";
    var body = rows.map(function (r) { return r; }).join("");
    var after = ln("<b>مهام مسئول الأمن :-</b>") +
      tblWrap("<tr><th class='c-m'>م</th><th>المهام</th></tr>",
        ["الالتزام بتعليمات أمن الامتحانات وعدم السماح بخروج أحد العاملين باللجنة أثناء أعمال الامتحانات إلا بعد موافقة رئيس اللجان وهيئة الكنترول للتأكد من أن جميع الأعمال المكلفين بها قد تم انجازها ."].map(function (t, i) {
          return "<tr><td>" + A.d(i + 1) + "</td><td class='nm'>" + esc(t) + "</td></tr>";
        }), "big");
    return regDoc("تعيين مسئول الأمن", [
      ln("إنــه فى يوم " + dots(24) + " الموافق : / / 20 م قد تم تكليف كل من السادة الآتية أسماؤهم كمسئول أمن للجنة :") +
      tblWrap(thead, blanksRows(2, ["", ""]), "big") + after
    ]);
  };

  // 5) تعليمات أمن اللجنة
  B.rSecInstr = function () {
    var items = [
      "أثناء تأدية الامتحان لا يسمح لأي شخص دخول اللجنة سوى : * السيد المحافظ * السيد وكيل أول الوزارة . * السيد مدير عام الإدارة التعليمية . * السادة متابعي المديرية و الإدارة التعليمية .",
      "إثبات ساعة دخول وخروج الزوار وإثبات رقم البطاقة والوظيفة .",
      "أي حالة تخالف ذلك يجب الرجوع إلى السيد رئيس اللجنة للتصرف .",
      "عدم مغادرة جميع العاملين باللجنة أو الطلاب إلا بعد انتهاء وقت الامتحان و التصحيح للمواد وتسليم المظاريف .",
      "توفير الهدوء اللازم لحسن سير الامتحان أثناء الفسحة .",
      "عدم التدخين طبقاً للقرار الوزاري الخاص بذلك أو شرب المشروبات أو تناول الأطعمة داخل اللجنة .",
      "فحص الحقائب واللفائف قبل دخول اللجنة .",
      "الأمانات الشخصية توضع في مكتب الأمن خارج اللجنة .",
      "عدم انصراف أعضاء الأمن إلا بعد خروج أوراق الإجابة من اللجنة .",
      "عدم استخدام التليفون المحمول في اللجنة .",
      "مراجعة التوصيلات الكهربائية قبل مغادرة اللجنة على أن يراعى أنه تتوفر بها الشروط الفنية ."
    ];
    return regDoc("تعليمات أمن اللجنة", [
      tblWrap("<tr><th class='c-m'>م</th><th>التعليمات</th></tr>", items.map(function (t, i) {
        return "<tr><td>" + A.d(i + 1) + "</td><td class='nm'>" + esc(t) + "</td></tr>";
      }), "big")
    ]);
  };

  // 6) تعليمات سير الامتحانات + توقيعات بالعلم
  B.rExamInstr = function () {
    var items = [
      "الالتزام التام بالحضور قبل بدء الامتحان بزمن كاف لإعداد ترتيب اللجان والتلاميذ في الأماكن المخصصة لجلوسهم باللجان .",
      "التأكد من أن كل تلميذ يجلس في مكانه المخصص له وبهدوء .",
      "التأكد من أن أوراق الإجابة مطابقة لأسماء التلاميذ ومستوفاة حسب بيانات كل تلميذ .",
      "تسليم أوراق الإجابة في الوقت المخصص والتوقيع على صحة بيانات التلميذ بحيث يكون الاسم ثلاثياً وعدم توقيع ملاحظ لآخر تجنبا للمسؤولية .",
      "أن يكتب التلميذ بقلم أزرق حتى لا يتعرض الطالب للجنة خاصة في التصحيح .",
      "التوقيع على استمارة الغياب والتأكد منه و إبلاغ رئيس الدور و رئيس اللجنة لعمل اللازم .",
      "عدم الوقوف بجانب التلاميذ أثناء سير الامتحان .",
      "ممنوع استعمال أساليب الإرهاب والقسوة للتلاميذ أثناء سير الامتحانات والعمل على راحتهم .",
      "ممنوع تناول الأطعمة أو المشروبات أثناء تأدية الامتحانات وأي من أعمالها أو قراءة الصحف أو المجلات أو استخدام المحمول .",
      "عدم قراءة ورقة الأسئلة إلا بحضور المدرس الأول للمادة إذا كان هناك شيء يستدعى الأمر ذلك",
      "بث روح الاطمئنان بين الطلاب وأن يكون الامتحان في جو نظيف وهادئ .",
      "بعد انتهاء الوقت المناسب لكل مادة تجمع الأوراق وتسلسل و تسلم لمراقب الدور لتسليمها للجنة النظام و المراقبة ."
    ];
    var pg1 = tblWrap("<tr><th class='c-m'>م</th><th>التعليمات</th></tr>", items.map(function (t, i) {
      return "<tr><td>" + A.d(i + 1) + "</td><td class='nm'>" + esc(t) + "</td></tr>";
    }), "big");
    return regDoc("تعليمات سير الامتحانات", [pg1]);
  };

  // 7) إقرار موانع الامتحانات
  function preventBody(title, note) {
    var thead = "<tr><th class='c-m'>م</th><th class='c-name'>الاسم</th><th colspan='2'>المانع</th><th class='c-name'>اسم التلميذ</th><th>الصف</th><th>التوقيع</th></tr>" +
      "<tr><th></th><th></th><th>يوجد</th><th>لا يوجد</th><th></th><th></th><th></th></tr>";
    return regDoc(title, [ln(note) + tblWrap(thead, blanksRows(12, ["", "", "", "", "", ""]), "big")]);
  }
  B.rPrevent = function () {
    return preventBody("إقـــرار موانع الإمتحانات", "أقر أنا الموقع أدناه بأن هذا إقرار منى بوجود موانع للامتحانات من عدمــه :");
  };
  B.rDelegatesPrevent = function () {
    return preventBody("إقـــرار موانع الإمتحانات للسادة المنتدبين", "أقر أنا الموقع أدناه بأن هذا إقرار منى بوجود موانع للامتحانات من عدمــه :");
  };

  // 8) محضر فرز أوراق الإجابة
  B.rSort = function () {
    return regDoc("محضر فرز أوراق الإجابــة", [
      ln("إنــه فى يوم " + dots(24) + " الموافق : / / 20 م قد تم تشكيل لجنة من السادة الإداريين لفرز أوراق الإجابة للصفوف الرابع والخامس والسادس والتأكد من صحة الأوراق ومدى مناسبتها للإجابة") +
      tblWrap("<tr><th class='c-m'>م</th><th class='c-name'>الاسم</th><th>التوقيع</th></tr>", blanksRows(6, ["", ""]), "big")
    ]);
  };

  // 9) كشف بأسماء المنتدبين من خارج المدرسة
  B.rDelegates = function () {
    var rows = [];
    for (var i = 0; i < 15; i++) rows.push("<tr><td>" + A.d(i + 1) + "</td><td></td><td>" + A.d(i + 16) + "</td><td></td></tr>");
    return regDoc("كشف بأسماء المنتدبين من خارج المدرسـة", [
      tblWrap("<tr><th class='c-m'>م</th><th class='c-name'>الاسم</th><th class='c-m'>م</th><th class='c-name'>الاسم</th></tr>", rows, "big")
    ]);
  };

  // 11) كشف حضور وإنصراف المنتدبين
  B.rDelegatesAttend = function () {
    var thead = "<tr><th rowspan='3' class='c-m'>م</th><th rowspan='3'>الاسم</th>" +
      DAY_HDR.map(function (d) { return "<th colspan='2'>" + d + "</th>"; }).join("") + "</tr><tr>" +
      DAY_HDR.map(function () { return "<th colspan='2'>.... / .... / 20....</th>"; }).join("") + "</tr><tr>" +
      DAY_HDR.map(function () { return "<th>حضور</th><th>انصراف</th>"; }).join("") + "</tr>";
    var cols = [];
    DAY_HDR.forEach(function () { cols.push("", ""); });
    return regDoc("كشف حضور وإنصراف السادة المنتدبين", [
      tblWrap(thead, blanksRows(15, cols), "big")
    ]);
  };

  // 15) محضر فتح وغلق حجرة الكنترول
  B.rControlOpen = function () {
    var open = ln("انه فى يوم " + dots(20) + " الموافق / / 20 م وفى تمام الساعة ....... : .......") +
      ln("تم فتح حجرة الكنترول ، و وجدنــا الشمع عليها والأختام سليمة ، وتم ذلك بمعرفتنا نحن أعضاء لجنة الكنترول و المكونة من :") +
      tblWrap("<tr><th class='c-m'>م</th><th class='c-name'>الاسم</th><th>التوقيع</th></tr>", blanksRows(3, ["", ""]), "big") +
      sigLine("رئيس اللجان", "رئيس الكنترول");
    var close = ln("انه فى يوم " + dots(20) + " الموافق / / 20 م وفى تمام الساعة ....... : .......") +
      ln("تم غلق حجرة الكنترول ، و ختمها بالضاغط باسم السيد / " + dots(34)) +
      ln("وذلك بعد التأكد من سلامة غلق النوافذ وقطع التيار الكهربى وسلامة الأختام وسلمت الحجرة للنوبتجى بعد الغلق و التشميع بالشمع الأحمر و مضغوطة بالضاغط المذكور ،،،") +
      ln("<b>اللجنة :</b>") +
      tblWrap("<tr><th class='c-m'>م</th><th class='c-name'>الاسم</th><th>النوبتجى المستلم</th><th>مسئول الأمن</th></tr>",
        [1, 2, 3].map(function (i) {
          return "<tr><td>" + A.d(i) + "</td><td></td><td>" + (i === 1 ? dots(20) : "") + "</td><td>" + (i === 1 ? dots(18) : "") + "</td></tr>";
        }), "big") +
      sigLine("رئيس اللجان", "رئيس الكنترول");
    return regDoc("محضر فتح وغلق حجرة الكنترول", [
      ln("<b>محضر فتح حجرة الكنترول</b>") + open + '<div class="reg-sep"></div>' + ln("<b>محضر غلق حجرة الكنترول</b>") + close
    ]);
  };

  // 16) محضر فتح وغلق حجرة الأسئلة
  B.rQuestionsOpen = function () {
    var open = ln("انه فى يوم " + dots(20) + " الموافق / / 20 م وفى تمام الساعة ....... : .......") +
      ln("تم فتح حجرة الأسئلة بعد التأكد من الغلق و الأختام") +
      ln("<b>اللجنة :</b>") +
      tblWrap("<tr><th class='c-m'>م</th><th class='c-name'>الاسم</th><th>التوقيع</th></tr>", blanksRows(3, ["", ""]), "big") +
      sigLine("رئيس اللجان", "رئيس الكنترول");
    var close = ln("انه فى يوم " + dots(20) + " الموافق / / 20 م وفى تمام الساعة ....... : .......") +
      ln("تم غلق حجرة الأسئلة و تسليمها للعامل / " + dots(34)) +
      ln("<b>اللجنة :</b>") +
      tblWrap("<tr><th class='c-m'>م</th><th class='c-name'>الاسم</th><th>التوقيع</th></tr>", blanksRows(3, ["", ""]), "big") +
      sigLine("رئيس اللجان", "رئيس الكنترول");
    return regDoc("محضر فتح وغلق حجرة الأسئلة", [
      ln("<b>محضر فتح حجرة الأسئلة</b>") + open + '<div class="reg-sep"></div>' + ln("<b>محضر غلق حجرة الأسئلة</b>") + close
    ]);
  };

  // 17) محضر فتح مظروف الأسئلة
  B.rEnvelope = function () {
    var g = A.curGrade();
    return regDoc("محضر فتح مظروف", [
      ln("انه فى يوم " + dots(20) + " الموافق / / 20 م وفى تمام الساعة ....... : .......") +
      ln("تم فتح مظروف مادة : " + dots(20) + " الصف : " + esc(g ? g.name : dots(14)) + " الفترة : " + dots(14)) +
      ln("ووجد عدد الأوراق كافٍ لعدد التلاميذ وهو " + dots(10) + " تلميذ و تلميذة و كان عدد الأوراق بالمظروف " + dots(10) + " ورقة") +
      ln("<b>اللجنة :</b>") +
      tblWrap("<tr><th class='c-m'>م</th><th class='c-name'>الاسم</th><th>التوقيع</th></tr>", blanksRows(3, ["", ""]), "big") +
      sigLine("مراقب أول", "رئيس اللجان")
    ]);
  };

  // 18) محضر فتح نموذج الإجابة
  B.rModel = function () {
    var g = A.curGrade();
    return regDoc("محضر فتح نموذج الإجابة", [
      ln("انه فى يوم " + dots(20) + " الموافق / / 20 م وفى تمام الساعة ....... : .......") +
      ln("تم فتح مظروف إجابة مادة : " + dots(20) + " الصف : " + esc(g ? g.name : dots(14))) +
      ln("و وجدت الاختام سليمة و تأكدنا أن النموذج للمادة المذكورة - وأن الاجابات مطابقة لأسئلة الامتحان والدرجات موزعة على كل جزئية من جزئيات السؤال لكل الاسئلة - وأن مجموعها على كل سؤال مطابق للتوزيع والمجموع الكلى مطابق للدرجة الكلية للمادة - ولا توجد أى أخطاء فى توزيع الدرجات أو أخطاء فى إجابات الاسئلة") +
      sigLine("المدرس الأول المسئول عن المادة", "رئيس اللجان")
    ]);
  };

  // 19) محضر استلام أوراق الإجابة للتصحيح
  B.rReceive = function () {
    var g = A.curGrade();
    return regDoc("محضر استلام أوراق الإجابة للتصحيح", [
      ln("انه فى يوم " + dots(20) + " الموافق / / 20 م") +
      ln("استلمت أنــا / " + dots(22) + " عدد " + dots(8) + " ورقة إجابة لمادة " + dots(16) + " للصف " + esc(g ? g.name : dots(12))) +
      ln("وتأكدت من سلامة الاوراق ولا توجد بها أى مشاكل من أى نوع وذلك حتى يتم تقدير درجات الاوراق ، وكذلك عمليات المراجعة") +
      ln("وأكون مسئول مسئولية كاملة عن ارجاعها وتسليمها الى الكنترول مرة ثانية مصححة ومراجعة دون أى ضرر لأى ورقة ،، وأى ضرر أكون مسئول عنه بالاشتراك مع زملائى فى المادة والمشتركين فى عملية تقدير الدرجات .") +
      sigLine("المدرس الأول المسئول عن المادة", "عضو الكنترول المسلم")
    ]);
  };

  // 20) محضر توزيع الملاحظة — أرقام اللجان وأعدادها وأرقام الجلوس من البرنامج
  B.rMonitorDist = function () {
    var g = A.curGrade();
    if (!g) return "<p>اختر الصف أولًا.</p>";
    var coms = comsOf(g);
    var thead = "<tr><th>اللجنة</th><th>الصف</th><th>العدد</th><th colspan='2'>أرقام الجلوس</th><th class='c-name'>اسم الملاحظ</th><th>التوقيع</th><th>المراقب</th></tr>" +
      "<tr><th></th><th></th><th></th><th>من</th><th>إلى</th><th></th><th></th><th></th></tr>";
    var rows = coms.length ? coms.map(function (c) {
      var st = seatsOf(c.list);
      return "<tr><td>" + A.d(c.no) + "</td><td>" + esc(g.name) + "</td><td>" + A.d(c.list.length) + "</td><td>" +
        (st.length ? A.d(Math.min.apply(null, st)) : "") + "</td><td>" + (st.length ? A.d(Math.max.apply(null, st)) : "") +
        "</td><td></td><td></td><td></td></tr>";
    }) : blanksRows(8, ["", "", "", "", "", "", ""]);
    return regDoc("توزيع الملاحظة", [
      ln("اليوم : " + dots(16) + " التاريخ : ....... / ....... / 20...... &nbsp;&nbsp; المادة : " + dots(16) + " &nbsp;&nbsp; الفترة : " + dots(10)) +
      tblWrap(thead, rows, "big")
    ]);
  };

  // 21) محضر توزيع التصحيح
  B.rCorrectDist = function () {
    var g = A.curGrade();
    var thead = "<tr><th class='c-m'>م</th><th class='c-name'>اسم المصحح</th><th>سؤال التصحيح</th><th>التوقيع</th><th>ملاحظات</th></tr>";
    return regDoc("محضر توزيع التصحيح", [
      ln("اليوم : " + dots(16) + " التاريخ : ....... / ....... / 20...... &nbsp;&nbsp; الصف : " + esc(g ? g.name : dots(14)) + " &nbsp;&nbsp; المادة : " + dots(16)) +
      tblWrap(thead, blanksRows(12, ["", "", "", ""]), "big")
    ]);
  };

  // 22) مواعيد دق الجرس
  B.rBell = function () {
    var g = A.curGrade();
    var ev = [["دخول التلاميذ اللجان", "متواصل"], ["توزيع اوراق الإجابة", "3 دقات"], ["توزيع اوراق الأسئلة", "دقتان"], ["بدء زمن الإجابة", "دقة واحدة"], ["نهاية زمن الإجابة و خروج التلاميذ من اللجان", "متواصل"]];
    var thead = "<tr><th colspan='2'>الوقت</th><th>البيان</th><th>عدد الدقات</th></tr>" +
      "<tr><th>الدقيقة</th><th>الساعة</th><th></th><th></th></tr>";
    var rows = ev.map(function (e, i) {
      return "<tr><td></td><td></td><td class='nm'>" + esc(e[0]) + "</td><td>" + esc(e[1]) + "</td></tr>";
    });
    return regDoc("مواعيد دق الجرس", [
      ln("اليوم : " + dots(16) + " التاريخ : ....... / ....... / 20...... &nbsp;&nbsp; الصف : " + esc(g ? g.name : dots(12)) + " &nbsp;&nbsp; المادة : " + dots(14) + " &nbsp;&nbsp; الفترة : " + dots(8)) +
      tblWrap(thead, rows, "big")
    ]);
  };

  // 23) محضر بأوراق الأسئلة الزائدة
  B.rExtra = function () {
    var g = A.curGrade();
    return regDoc("محضر بأوراق الأسئلة الزائدة بالمظاريف", [
      ln("اليوم : " + dots(16) + " التاريخ : ....... / ....... / 20...... &nbsp;&nbsp; الصف : " + esc(g ? g.name : dots(12)) + " &nbsp;&nbsp; المادة : " + dots(14) + " &nbsp;&nbsp; الفترة : " + dots(8)) +
      ln("تم فتح مظروف الأسئلة الخاص بالمادة المذكورة و وجد بعد عد الأوراق عدد " + dots(10) + " ورقة زائدة") +
      sigLine("رئيس الكنترول", "رئيس اللجان")
    ]);
  };

  // 26) إقرار الإنتهاء من تدريس المناهج
  B.rFinish = function () {
    var thead = "<tr><th class='c-m'>م</th><th class='c-name'>الاسم</th><th>مادة التدريس</th><th>التوقيع</th></tr>";
    return regDoc("إقرار الإنتهاء من تدريس المناهج الدراسية", [
      ln("نقر نحن أعضاء هيئة التدريس بالمدرسة بأننا قد انتهينا من تدريس المناهج الدراسية قبل موعد الامتحانات") +
      tblWrap(thead, blanksRows(12, ["", "", ""]), "big")
    ]);
  };

  // ---------------------------------------------------------------- الواجهة
  V.print = function () {
    var g = A.curGrade();
    if (!g) return '<h2 class="ptitle">المطبوعات والتقارير</h2><div class="card warn">اختر المرحلة الدراسية أولًا من "بيانات المدرسة".</div>';
    var subs = A.subjectsOf(g.id);
    var pbtn = function (d) {
      return '<button data-act="pdoc" data-d="' + d[0] + '" class="' + (state.pdoc === d[0] ? "on" : "") + '">' + d[1] + "</button>";
    };
    var h = '<h2 class="ptitle">المطبوعات والتقارير - ' + esc(g.name) + " - " + A.TERMS[db.ui.term] + '</h2>' +
      '<div class="docs">' + DOCS.filter(function (d) { return d[3] !== "reg"; }).map(pbtn).join("") + "</div>" +
      '<h3 class="dsec">سجلات الكنترول (27 سجل)</h3>' +
      '<div class="docs">' + DOCS.filter(function (d) { return d[3] === "reg"; }).map(pbtn).join("") + "</div>";
    h += '<div class="bar"><label>مادة<select id="psub">' + A.opt(subs.map(function (s) { return { v: s.id, l: s.name }; }), state.psub, "الكل / الأولى") + '</select></label><label>لجنة<select id="pcom">' + A.opt(db.committees.map(function (c) { return String(c.no); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; }).map(function (v) { return { v: v, l: "لجنة " + v }; }), state.pcom, "كل اللجان") + '</select></label><label>طالب<select id="pstu">' + A.opt(A.studentsOf(g.id).map(function (s) { return { v: s.id, l: s.name }; }), state.pstu, "كل الطلاب") + '</select></label>' + (state.pdoc === "praise" ? '<label>عدد المتفوقين<input id="ptop" value="' + esc(state.ptop) + '" style="width:70px"></label>' : "") + (state.pdoc === "committees" ? '<label class="chk"><input type="checkbox" id="pduo"' + (state.pduo !== "0" ? " checked" : "") + '> نسختان في الصفحة</label>' : "") + '<button class="primary" data-act="doPrint">طباعة</button></div>';
    h += '<div id="pv" class="preview">' + (state.pdoc ? "" : '<p class="empty">اختر المطبوع من الأزرار بالأعلى لمعاينته.</p>') + "</div>";
    return h;
  };
  V.print_after = function () { if (state.pdoc) gen(); };
  function gen() {
    var g = A.curGrade(), d = DOCS.filter(function (x) { return x[0] === state.pdoc; })[0];
    if (!d || !g) return;
    pageStyle(d[2]); state.__land = d[2] === "L";
    $("#pv").innerHTML = B[d[0]](g);
  }
  // القياس محتاج الخطوط تكون محمّلة، وإلا الارتفاعات بتتحسب بخط بديل — نعيد التوليد لما تجهز
  var fontsOk = !(document.fonts && document.fonts.ready);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () {
    if (!fontsOk) { fontsOk = true; if (state.pdoc && $("#pv")) gen(); }
  });
  H.pdoc = function (el) { state.pdoc = el.dataset.d; A.render(); };
  H.printMarks = function () { state.pdoc = "control"; location.hash = "#print"; if ((location.hash || "") === "#print") A.render(); };
  H.doPrint = function () {
    if (!state.pdoc) { A.toast("اختر المطبوع أولًا"); return; }
    gen(); $("#printArea").innerHTML = $("#pv").innerHTML;
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { window.print(); }); else window.print();
  };
  document.addEventListener("change", function (e) {
    var t = e.target, map = { psub: "psub", pcom: "pcom", pstu: "pstu", ptop: "ptop" };
    if (t.id === "pduo") { state.pduo = t.checked ? "1" : "0"; if (state.pdoc) gen(); return; }
    if (map[t.id]) { state[map[t.id]] = t.value; if (state.pdoc) gen(); }
  });
})();
