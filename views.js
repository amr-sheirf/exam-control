"use strict";
(function () {
  var A = App, $ = A.$, esc = A.esc;
  var db = A.db;
  var ROUTES = [
    ["menu", "القائمة الرئيسية", "▤"], ["home", "الرئيسية", "◧"], ["school", "بيانات المدرسة", "▣"], ["subjects", "الصفوف والمواد", "☰"],
    ["students", "بيانات الطلاب", "☺"], ["seats", "الجلوس واللجان", "▦"], ["marks", "رصد الدرجات", "✎"],
    ["results", "النتيجة والإحصاء", "∑"], ["print", "المطبوعات والتقارير", "⎙"], ["checks", "فحص الأخطاء", "✓"],
    ["backup", "النسخ الاحتياطي", "⇩"], ["settings", "الإعدادات", "⚙"], ["help", "التعليمات", "?"]
  ];
  var V = {}, H = {}, state = { sq: "", sc: "", ss: "", sa: "", mq: "", mc: "", cq: "", ctab: "", rs: "" };
  A.V = V; A.H = H; A.state = state;

  function opt(list, sel, all) {
    return (all ? '<option value="">' + all + "</option>" : "") + list.map(function (o) {
      var v = typeof o === "object" ? o.v : o, l = typeof o === "object" ? o.l : o;
      return '<option value="' + esc(v) + '"' + (String(v) === String(sel) ? " selected" : "") + ">" + esc(l) + "</option>";
    }).join("");
  }
  A.opt = opt;
  function curRoute() { return (location.hash || "#menu").slice(1) || "menu"; }
  function needGrade(msg) {
    return '<div class="card warn"><p>' + msg + '</p><a class="btn primary" href="#school">إعداد بيانات المدرسة</a></div>';
  }
  function classesOf(gid) {
    var set = {}; A.studentsOf(gid).forEach(function (s) { if (s.cls) set[s.cls] = 1; });
    return Object.keys(set).sort();
  }
  A.classesOf = classesOf;


  // ---------- launcher (opening menu). Colors come from theme.css (--c1 .. --c9)
  var ICONS = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
    school: '<path d="M3 9l9-5 9 5-9 5-9-5z"/><path d="M7 11.5V16c0 1.5 2.3 3 5 3s5-1.5 5-3v-4.5"/><path d="M21 9v6"/>',
    subjects: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3V4z"/><path d="M5 17a3 3 0 013-3h11"/><path d="M9 8h6"/>',
    students: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17.5" cy="9" r="2.4"/><path d="M16 14.2c3 .1 5 2.2 5 5.3"/>',
    seats: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    marks: '<path d="M4 20l1-4L17 4l3 3L8 19l-4 1z"/><path d="M14 7l3 3"/>',
    results: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-8"/><path d="M22 20H2"/>',
    print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    checks: '<path d="M12 3l8 3v6c0 4.5-3.3 8-8 9-4.7-1-8-4.5-8-9V6l8-3z"/><path d="M8.5 12l2.5 2.5L16 9.5"/>',
    backup: '<path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-1 .8-1.5 1.2-1.5 2.5"/><path d="M12 17.5h.01"/>',
    logout: '<path d="M9 4H5a1 1 0 00-1 1v14a1 1 0 001 1h4"/><path d="M16 8l4 4-4 4"/><path d="M20 12H9"/>'
  };
  var TILE_HINT = {
    home: "ملخص الحالة وخطوات العمل", school: "الإدارة والمدرسة والمرحلة", subjects: "المواد والنهايات الصغرى", students: "قائمة الطلاب والاستيراد",
    seats: "الجلوس والأرقام السرية واللجان", marks: "تقييمات وتحريري", results: "النتيجة والترتيب والإحصاء", print: "الشيتات والشهادات والكشوف",
    checks: "مراجعة النواقص والتكرار", backup: "حفظ واسترجاع ملف JSON", settings: "القواعد والتقديرات والحماية", help: "خطوات استخدام النظام"
  };
  V.menu = function () {
    var s = db.settings, i = 0;
    var h = '<div class="launcher"><div class="lhead"><span class="logo">' + (s.logo ? '<img src="' + esc(s.logo) + '" alt="">' : "ك") + '</span><div><h1>' + esc(s.school || "كنترول المدرسة") + '</h1><p>' + esc([s.admin, s.year].filter(Boolean).join(" - ") || "إدارة أعمال الامتحانات") + '</p></div></div><div class="lgrid">';
    ROUTES.forEach(function (x) {
      if (x[0] === "menu") return;
      h += '<a class="tile" href="#' + x[0] + '" data-r="' + x[0] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[x[0]] || "") + '</svg><b>' + esc(x[1]) + '</b><small>' + esc(TILE_HINT[x[0]] || "") + "</small></a>";
      i++;
    });
    if (document.body.classList.contains("prot")) h += '<button class="tile" data-act="logout" data-r="logout"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS.logout + '</svg><b>تسجيل الخروج</b><small>قفل النظام الآن</small></button>';
    return h + "</div></div>";
  };

  // ---------- shell
  function renderShell() {
    var r = curRoute();
    var checks = A.checks().length;
    $("#nav").innerHTML = ROUTES.map(function (x) {
      return '<a href="#' + x[0] + '" class="' + (x[0] === r ? "on" : "") + '"><span class="ic">' + x[2] + "</span>" + x[1] +
        (x[0] === "checks" && checks ? '<b class="badge">' + checks + "</b>" : "") + "</a>";
    }).join("");
    var g = A.curGrade();
    $("#ctxGrade").innerHTML = opt(db.grades.map(function (x) { return { v: x.id, l: x.name }; }), g ? g.id : "");
    $("#ctxTerm").innerHTML = opt(Object.keys(A.TERMS).map(function (k) { return { v: k, l: A.TERMS[k] }; }), db.ui.term);
    $("#ctxGrade").disabled = !db.grades.length;
    $("#ctxSchool").textContent = db.settings.school || "كنترول المدرسة";
    var bl = $("#brandLogo");
    if (bl) {
      var lg = db.settings.logo || "", lim = bl.querySelector("img");
      if (lg) {
        if (!lim) bl.innerHTML = '<img src="' + esc(lg) + '" alt="شعار المدرسة">';
        else if (lim.getAttribute("src") !== lg) lim.setAttribute("src", lg);
      } else if (lim) bl.textContent = "ك";
    }
    var nm = db.subjects.filter(function (s) { return !s.hidden && s.inTotal && !A.minSet(s); }).length, mb = $("#minBanner");
    if (mb) { mb.hidden = !(nm && r !== "menu"); mb.innerHTML = nm ? '<b>تنبيه:</b> ' + nm + ' مادة بدون نهاية صغرى. يُستخدم مؤقتًا حد نجاح افتراضي ' + (db.settings.passPct || 50) + '% وهو ليس قاعدة رسمية، فالنتائج غير معتمدة حتى تضبط النهاية الصغرى لكل مادة. <a href="#settings" class="mini">ضبطها من الإعدادات</a>' : ""; }
    var dirty = db.ui.dirty > 0 && (Date.now() - db.ui.lastBackup > 36e5 * 12 || !db.ui.lastBackup);
    $("#bkBanner").hidden = !(dirty && db.students.length);
    document.body.classList.toggle("nav-open", false);
  }
  function render() {
    A.migratedFix();
    var r = curRoute(); if (!V[r]) r = "menu";
    document.body.classList.toggle("on-menu", r === "menu");
    renderShell();
    var box = $("#content");
    var keep = box.scrollTop;
    box.innerHTML = V[r]();
    if (V[r + "_after"]) V[r + "_after"]();
    window.scrollTo(0, 0);
  }
  A.render = render;
  function refreshKeep() {
    var y = window.scrollY, a = document.activeElement, id = a && a.id;
    render(); window.scrollTo(0, y);
    if (id && $("#" + id)) { var e = $("#" + id); e.focus(); try { e.setSelectionRange(e.value.length, e.value.length); } catch (x) { } }
  }
  A.refreshKeep = refreshKeep;
  window.addEventListener("hashchange", render);

  // ---------- home
  V.home = function () {
    var g = A.curGrade(), s = db.settings;
    var n = db.students.length, seat = db.students.filter(function (x) { return x.seat; }).length;
    var comm = db.students.filter(function (x) { return x.committee; }).length;
    function pctMarks(term) {
      var tot = 0, got = 0;
      db.students.forEach(function (st) {
        A.subjectsOf(st.gradeId).forEach(function (sub) {
          if (sub.a > 0) { tot++; if (A.getMark(term, st.id, sub.id).a != null) got++; }
          if (sub.w > 0) { tot++; if (A.getMark(term, st.id, sub.id).w != null) got++; }
        });
      });
      return tot ? Math.round(got / tot * 100) : 0;
    }
    var steps = [
      ["بيانات المدرسة والمرحلة", !!(s.school && s.stage), "school"],
      ["الصفوف والمواد ودرجاتها", db.subjects.filter(function (x) { return !x.hidden; }).length > 0, "subjects"],
      ["إدخال بيانات الطلاب (" + A.d(n) + ")", n > 0, "students"],
      ["أرقام الجلوس والأرقام السرية (" + A.d(n ? Math.round(seat / n * 100) : 0) + "%)", n > 0 && seat === n, "seats"],
      ["توزيع الطلاب على اللجان (" + A.d(n ? Math.round(comm / n * 100) : 0) + "%)", n > 0 && comm === n, "seats"],
      ["رصد درجات الفصل الأول (" + A.d(pctMarks("t1")) + "%)", pctMarks("t1") === 100, "marks"],
      ["رصد درجات الفصل الثاني (" + A.d(pctMarks("t2")) + "%)", pctMarks("t2") === 100, "marks"],
      ["فحص الأخطاء قبل الطباعة", n > 0 && A.checks().length === 0, "checks"],
      ["نسخة احتياطية حديثة", db.ui.lastBackup && db.ui.dirty === 0, "backup"]
    ];
    var h = '<h2 class="ptitle">لوحة التحكم</h2>';
    if (!s.school) h += '<div class="card warn"><b>ابدأ من هنا:</b> سجّل بيانات المدرسة واختر المرحلة الدراسية وسيجهز النظام الصفوف والمواد تلقائيًا. <a class="btn primary" href="#school">بيانات المدرسة</a></div>';
    h += '<div class="stats"><div class="stat"><b>' + A.d(n) + '</b><span>طالب</span></div><div class="stat"><b>' + A.d(db.grades.length) + '</b><span>صف</span></div><div class="stat"><b>' + A.d(db.subjects.filter(function (x) { return !x.hidden; }).length) + '</b><span>مادة (كل الصفوف)</span></div><div class="stat"><b>' + A.d(db.committees.length) + '</b><span>لجنة</span></div></div>';
    h += '<div class="card"><h3>خطوات تشغيل الكنترول</h3><ol class="steps">' + steps.map(function (x) {
      return '<li class="' + (x[1] ? "done" : "") + '"><a href="#' + x[2] + '">' + (x[1] ? "✔ " : "○ ") + x[0] + "</a></li>";
    }).join("") + "</ol></div>";
    if (g) {
      var list = A.studentsOf(g.id), ok = 0, fail = 0, sec = 0, inc = 0;
      list.forEach(function (st) { var c = A.calc(st, db.ui.term); if (c.result === "ناجح") ok++; else if (c.result === "راسب") fail++; else if (c.result === "دور ثان") sec++; else inc++; });
      h += '<div class="card"><h3>' + esc(g.name) + " - " + A.TERMS[db.ui.term] + '</h3><div class="stats"><div class="stat ok"><b>' + A.d(ok) + '</b><span>ناجح</span></div><div class="stat"><b>' + A.d(sec) + '</b><span>دور ثان</span></div><div class="stat bad"><b>' + A.d(fail) + '</b><span>راسب</span></div><div class="stat"><b>' + A.d(inc) + '</b><span>غير مكتمل / غير محدد</span></div></div></div>';
    }
    h += '<p class="note">كل البيانات محفوظة على هذا الجهاز فقط ولا تُرسل لأي مكان. خذ نسخة احتياطية بعد كل جلسة عمل.</p>';
    return h;
  };

  // ---------- school
  V.school = function () {
    var s = db.settings;
    function inp(k, label, ph) { return '<label>' + label + '<input data-set="' + k + '" value="' + esc(s[k]) + '" placeholder="' + (ph || "") + '"></label>'; }
    return '<h2 class="ptitle">بيانات المدرسة</h2><div class="card"><div class="grid3">' +
      inp("directorate", "مديرية التربية والتعليم") + inp("admin", "الإدارة التعليمية") + inp("school", "اسم المدرسة") +
      '<label>نوع التعليم<select data-set="eduType">' + opt(A.EDU_TYPES, s.eduType) + "</select></label>" +
      '<label>المرحلة الدراسية<select id="stageSel">' + opt(Object.keys(A.STAGES).map(function (k) { return { v: k, l: A.STAGES[k].name }; }), s.stage, "اختر المرحلة...") + "</select></label>" +
      inp("year", "العام الدراسي") + inp("principal", "مدير المدرسة") +
      inp("dataOfficer", "مسئول البيانات والمعلومات") + inp("controlHead", "رئيس الكنترول") +
      '<label class="full">تذييل التقارير والشهادات<input data-set="footer" value="' + esc(s.footer) + '" placeholder="اختياري: يظهر أسفل المطبوعات"></label></div>' +
      '<div class="logoRow"><div>' + (s.logo ? '<img class="logo-prev" src="' + s.logo + '" alt="">' : '<span class="muted">لا يوجد شعار</span>') + '</div><div><button id="btnLogo">اختيار شعار المدرسة</button> ' +
      (s.logo ? '<button data-act="rmLogo">حذف الشعار</button>' : "") + '<input type="file" id="fileLogo" accept="image/*" hidden></div></div></div>' +
      '<p class="note">عند اختيار المرحلة ينشئ النظام الصفوف والمواد بدرجات مبدئية. عدّلها من صفحة "الصفوف والمواد" حسب قرارات الوزارة والإدارة.</p>' +
      '<div class="card"><h3>استيراد بيانات المدرسة والطلاب من إكسل</h3><p class="muted">بيقرأ ملف الكنترول اللي بتشتغل عليه (xlsb أو xlsm أو xlsx): بيانات المدرسة والإدارة وأسماء المدير ورئيس الكنترول، وجدول التلاميذ بأرقام جلوسهم. وبيقرأ كمان نموذج التطبيق (ورقة لكل صف). تقدر تختار ملفات كل الصفوف مرة واحدة، وكل ملف يتسجل في صفه من غير خلط. مش هيتكتب أي حاجة قبل ما تشوف المراجعة وتوافق.</p><div class="toolbar"><button data-act="tplAll">تحميل نموذج كل الصفوف (xlsx)</button><button class="primary" data-act="impAll">استيراد ملف كل الصفوف</button></div></div>';
  };
  V.school_after = function () {
    $("#btnLogo").onclick = function () { $("#fileLogo").click(); };
    $("#fileLogo").onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        var img = new Image();
        img.onload = function () {
          var m = 300, k = Math.min(1, m / Math.max(img.width, img.height)), c = document.createElement("canvas");
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          db.settings.logo = c.toDataURL("image/png"); A.save(); render();
        };
        img.onerror = function () { A.toast("الملف ليس صورة صالحة"); };
        img.src = r.result;
      };
      r.readAsDataURL(f);
    };
    $("#stageSel").onchange = function (e) {
      var v = e.target.value; if (!v) return;
      if (db.settings.stage && db.settings.stage !== v) {
        if (!A.confirm("تغيير المرحلة يعيد إنشاء الصفوف والمواد ويمسح الدرجات واللجان. الطلاب سيبقون. متابعة؟")) { e.target.value = db.settings.stage; return; }
        A.seedStage(v, true); db.marks = { t1: {}, t2: {}, r2: {} }; db.committees = [];
      } else if (!db.settings.stage) A.seedStage(v, true);
      else return;
      A.save(); A.toast("تم تجهيز الصفوف والمواد"); render();
    };
  };

  // ---------- subjects / grades
  V.subjects = function () {
    var g = A.curGrade();
    if (!g) return '<h2 class="ptitle">الصفوف والمواد</h2>' + needGrade("اختر المرحلة الدراسية أولًا لإنشاء الصفوف.");
    var allSubs = A.subjectsOf(g.id), tA = 0, tW = 0;
    var subs = A.lstApply("subjects", allSubs, { name: function (x) { return x.name; }, get: function (x, k) { return k === "inTotal" ? (x.inTotal ? "1" : "0") : x[k]; } });
    // الترتيب هنا هو ترتيب المواد نفسه (أسهم ▲▼)، مش أبجدي
    var ordIdx = {}; allSubs.forEach(function (x, i) { ordIdx[x.id] = i; });
    subs.sort(function (a, b) { return ordIdx[a.id] - ordIdx[b.id]; });
    var h = '<h2 class="ptitle">الصفوف والمواد - ' + esc(g.name) + '</h2><div class="toolbar"><button class="primary" data-act="addSub">+ إضافة مادة</button><button data-act="defSubs">استعادة المواد الافتراضية</button><button data-act="copySubs">نسخ المواد لصف آخر</button><button data-act="renGrade">تعديل اسم الصف</button></div>';
    h += A.lstBar("subjects", { noSort: true, filters: [{ k: "inTotal", label: "داخل المجموع", opts: [{ v: "1", l: "نعم" }, { v: "0", l: "لا" }], cls: "teal" }] });
    h += '<div class="lcount">' + A.d(subs.length) + " من " + A.d(allSubs.length) + " مادة</div>";
    h += '<div class="wrap"><table><thead><tr><th>م</th><th>المادة</th><th>درجة التقييمات</th><th>درجة التحريري</th><th>النهاية العظمى</th><th>النهاية الصغرى</th><th>تدخل في المجموع</th><th>إجراءات</th></tr></thead><tbody>';
    subs.forEach(function (s, i) {
      if (s.inTotal) { tA += s.a; tW += s.w; }
      h += "<tr><td>" + (i + 1) + "</td><td>" + esc(s.name) + "</td><td>" + s.a + "</td><td>" + s.w + "</td><td>" + (s.a + s.w) + "</td><td>" + (A.minSet(s) ? s.min : '<span class="bad">غير مضبوطة</span>') + "</td><td>" + (s.inTotal ? "نعم" : "لا") +
        '</td><td><button class="mini" data-act="editSub" data-id="' + s.id + '">تعديل</button><button class="mini" data-act="upSub" data-id="' + s.id + '">▲</button><button class="mini" data-act="dnSub" data-id="' + s.id + '">▼</button><button class="mini del" data-act="delSub" data-id="' + s.id + '">حذف</button></td></tr>';
    });
    h += '</tbody><tfoot><tr><td colspan="2">المجموع الكلي (المواد التي تدخل في المجموع)</td><td>' + tA + "</td><td>" + tW + "</td><td>" + (tA + tW) + '</td><td colspan="4"></td></tr></tfoot></table></div>';
    if (!subs.length) h += '<p class="empty">لا توجد مواد لهذا الصف.</p>';
    var hid = db.subjects.filter(function (x) { return x.gradeId === g.id && x.hidden; });
    if (hid.length) {
      h += '<div class="card"><h3>مواد مش في خطة ' + esc(g.name) + '</h3><p class="note">المواد دي اتخفت لأنها مش في خطة الصف، ودرجاتها المرصودة محفوظة زي ما هي ومش داخلة في أي حساب. ترجعها لو محتاجها.</p>';
      hid.forEach(function (x) {
        h += '<div class="row"><span>' + esc(x.name) + ' <small class="muted">(' + A.d(x.a + x.w) + ' درجة)</small></span><button class="mini" data-act="unhideSub" data-id="' + x.id + '">إرجاع</button></div>';
      });
      h += "</div>";
    }
    if (db.settings.stage === "primary") h += '<p class="note">مواد كل صف: أول وتاني وتالت ابتدائي ست مواد (لغة عربية، رياضيات، لغة إنجليزية، تربية دينية، تربية بدنية، توكاتسو)، ورابع وخامس وسادس إحدى عشر مادة (لغة عربية، رياضيات، لغة إنجليزية، علوم، دراسات اجتماعية، تكنولوجيا المعلومات، مجالات، تربية فنية، موسيقى، تربية دينية، تربية بدنية).</p>';
    h += '<p class="note">الصفوف: ' + db.grades.map(function (x) { return esc(x.name); }).join(" - ") + ". النهاية الصغرى ثابتة: 50 لكل مادة والدين 70، والتقديرات تُضبط من الإعدادات.</p>";
    h += '<p class="note">ترتيب المواد هنا هو نفس ترتيب أعمدتها في رصد الدرجات (التقييمات والتحريري) وفي النتيجة والشهادة وشيت الكنترول وكشوف الإكسل. استخدم ▲▼ لتغيير الترتيب.</p>';
    h += '<p class="note">أي مادة يقل فيها الطالب عن نهايتها الصغرى (داخل المجموع أو خارجه) يكون له دور ثانٍ فيها، ولو بقي دون المستوى يعيد السنة. المادة بدون نهاية صغرى تُرصد ولا تُحاسب.</p>';
    var outs = allSubs.filter(function (x) { return !x.inTotal; });
    if (outs.length) h += '<p class="note">المواد التي لا تدخل في المجموع في ' + esc(g.name) + ': ' + outs.map(function (x) { return esc(x.name); }).join("، ") + '. تُرصد وتظهر بدرجاتها وتقديرها في قسم منفصل بالنتيجة والشهادات وشيت الكنترول، ولا تُضاف إلى المجموع ولا إلى النسبة. النهاية الصغرى 50 لكل مادة إلا الدين 70، وأي مادة يقل فيها الطالب عن نهايتها الصغرى يكون له دور ثانٍ فيها. النهاية العظمى لكل مادة 100.</p>';
    return h;
  };
  function subFields() {
    return [{ k: "name", label: "اسم المادة", req: 1, full: 1 }, { k: "a", label: "درجة التقييمات (المجموع مع التحريري = 100)", type: "number", ph: "40" }, { k: "w", label: "درجة التحريري (الباقي من 100)", type: "number", ph: "60" },
      { k: "inTotal", label: "تدخل في المجموع", type: "check" }];
  }
  function subValidate(o) {
    if (!o.name) return "اسم المادة مطلوب";
    var a = A.num(o.a || "0"), w = A.num(o.w || "0");
    if (typeof a !== "number" || typeof w !== "number") return "الدرجات لازم تكون أرقام";
    if (a + w <= 0) return "النهاية العظمى لازم تكون أكبر من صفر";
    if (a + w !== A.MAXSUB) return "النهاية العظمى لكل مادة لازم تكون 100. المجموع الحالي " + (a + w) + " — عدّل التقييمات أو التحريري.";
    return "";
  }
  H.addSub = function () {
    var g = A.curGrade();
    A.openForm("إضافة مادة", subFields(), { a: 40, w: 60, min: "", inTotal: true, mustPass: true }, function (o) {
      db.subjects.push({ id: A.uid(), gradeId: g.id, name: o.name, a: A.num(o.a || "0"), w: A.num(o.w || "0"), min: A.minFor(o.name), inTotal: o.inTotal, mustPass: true });
      A.save(); render();
    }, subValidate);
  };
  H.editSub = function (el) {
    var s = db.subjects.filter(function (x) { return x.id === el.dataset.id; })[0];
    A.openForm("تعديل مادة", subFields(), Object.assign({}, s, { min: A.minSet(s) ? s.min : "" }), function (o) {
      s.name = o.name; s.a = A.num(o.a || "0"); s.w = A.num(o.w || "0"); s.min = A.minFor(o.name); s.inTotal = o.inTotal; A.save(); render();
    }, subValidate);
  };
  H.delSub = function (el) {
    var s = db.subjects.filter(function (x) { return x.id === el.dataset.id; })[0];
    if (!A.confirm("حذف المادة " + s.name + " ودرجاتها المرصودة؟")) return;
    db.subjects = db.subjects.filter(function (x) { return x !== s; });
    ["t1", "t2", "r2"].forEach(function (t) { Object.keys(db.marks[t]).forEach(function (k) { delete db.marks[t][k][s.id]; }); });
    A.save(); render();
  };
  function moveSub(id, d) {
    var g = A.curGrade(), subs = A.subjectsOf(g.id), i = subs.map(function (s) { return s.id; }).indexOf(id), j = i + d;
    if (j < 0 || j >= subs.length) return;
    var a = db.subjects.indexOf(subs[i]), b = db.subjects.indexOf(subs[j]);
    var t = db.subjects[a]; db.subjects[a] = db.subjects[b]; db.subjects[b] = t; A.save(); render();
  }
  H.unhideSub = function (el) {
    var s = db.subjects.filter(function (x) { return x.id === el.dataset.id; })[0];
    if (!s) return;
    delete s.hidden; s.min = A.minFor(s.name); A.save(); A.toast("رجعت المادة " + s.name); render();
  };
  H.upSub = function (el) { moveSub(el.dataset.id, -1); };
  H.dnSub = function (el) { moveSub(el.dataset.id, 1); };
  H.defSubs = function () {
    var g = A.curGrade();
    if (!A.confirm("استبدال مواد " + g.name + " بالمواد الافتراضية؟ الدرجات المرصودة لمواد الصف ستُحذف.")) return;
    A.subjectsOf(g.id).forEach(function (s) { ["t1", "t2", "r2"].forEach(function (t) { Object.keys(db.marks[t]).forEach(function (k) { delete db.marks[t][k][s.id]; }); }); });
    db.subjects = db.subjects.filter(function (s) { return s.gradeId !== g.id; });
    A.addDefaultSubjects(g.id); A.save(); render();
  };
  H.copySubs = function () {
    var g = A.curGrade(), src = A.subjectsOf(g.id), others = db.grades.filter(function (o) { return o.id !== g.id; });
    if (!others.length) { A.toast("لا توجد صفوف أخرى تنسخ إليها"); return; }
    if (!src.length) { A.toast("لا توجد مواد في " + g.name + " لتنسخها"); return; }
    var dlg = $("#dlg");
    var h = '<form id="gform"><h2>نسخ مواد ' + esc(g.name) + '</h2>' +
      '<p class="muted">هتُنسخ <b>' + (src.length === 1 ? "مادة واحدة" : src.length === 2 ? "مادتان" : A.d(src.length) + " مواد") + '</b> للصفوف التي تختارها. مواد الصف المستهدف ودرجاته المرصودة تُستبدل.</p>' +
      '<div class="card" style="margin:0 0 12px"><b>المواد التي ستُنسخ:</b> ' +
      src.map(function (s) { return esc(s.name) + " (" + A.d(s.a + s.w) + ")"; }).join(" · ") + "</div>" +
      '<b>اختر الصف أو الصفوف:</b><div class="picklist">';
    others.forEach(function (o) {
      var n = A.subjectsOf(o.id).length, st = A.studentsOf(o.id).length;
      h += '<label><input type="checkbox" name="g_' + esc(o.id) + '" value="' + esc(o.id) + '"> <span class="pn">' + esc(o.name) + '</span> <small class="pm">' +
        (n ? (n === 1 ? "مادة واحدة حالية" : n === 2 ? "مادتان حاليتان" : A.d(n) + " مواد حالية") + " - تُستبدل" : "بدون مواد") + (st ? " · " + A.d(st) + " طالب" : "") + "</small></label>";
    });
    h += '</div><div class="actions"><button class="primary" type="submit">نسخ للصفوف المختارة</button><button type="button" id="gcancel">إلغاء</button></div></form>';
    dlg.innerHTML = h; dlg.showModal();
    $("#gcancel", dlg).onclick = function () { dlg.close(); };
    $("#gform", dlg).onsubmit = function (e) {
      e.preventDefault();
      var ids = A.$$("input[type=checkbox]:checked", dlg).map(function (x) { return x.value; });
      if (!ids.length) { A.toast("اختر صفًا واحدًا على الأقل"); return; }
      var names = ids.map(function (id) { return A.grade(id).name; });
      if (!A.confirm("نسخ مواد " + g.name + " إلى: " + names.join("، ") + "؟ ستُستبدل مواد هذه الصفوف ودرجاتها المرصودة.")) return;
      ids.forEach(function (id) {
        A.subjectsOf(id).forEach(function (s) { ["t1", "t2", "r2"].forEach(function (t) { Object.keys(db.marks[t]).forEach(function (k) { delete db.marks[t][k][s.id]; }); }); });
        db.subjects = db.subjects.filter(function (s) { return s.gradeId !== id; });
        src.forEach(function (s) { db.subjects.push({ id: A.uid(), gradeId: id, name: s.name, a: s.a, w: s.w, min: A.minFor(s.name), inTotal: s.inTotal, mustPass: s.mustPass }); });
      });
      A.save(); dlg.close(); A.toast("تم نسخ المواد إلى " + names.join("، ")); render();
    };
  };
  H.renGrade = function () {
    var g = A.curGrade();
    A.openForm("اسم الصف", [{ k: "name", label: "الاسم", req: 1, full: 1 }], g, function (o) { g.name = o.name; A.save(); render(); });
  };

  // قيم متميزة لخانة تصفية (أرقام الجلوس، الأرقام السرية...)
  function uniqVals(list, key) {
    var seen = {}, out = [];
    list.forEach(function (x) { var v = x[key]; if (v == null || v === "" || seen[String(v)]) return; seen[String(v)] = 1; out.push({ v: String(v), l: String(v) }); });
    out.sort(function (a, b) { return String(a.v).localeCompare(String(b.v), "en", { numeric: true }); });
    return out;
  }
  function stuFilters(g, list) {
    return [
      { k: "cls", label: "الفصل", opts: classesOf(g.id), cls: "orange" },
      { k: "gender", label: "النوع", opts: [{ v: "ذكر", l: "ذكر" }, { v: "أنثى", l: "أنثى" }], cls: "pink" },
      { k: "religion", label: "الديانة", opts: [{ v: "مسلم", l: "مسلم" }, { v: "مسيحي", l: "مسيحي" }], cls: "purple" },
      { k: "status", label: "حالة القيد", opts: A.STATUSES.map(function (v) { return { v: v, l: v }; }), cls: "orange" },
      { k: "seat", label: "رقم الجلوس", opts: uniqVals(list, "seat"), cls: "blue" },
      { k: "secret", label: "الرقم السري", opts: uniqVals(list, "secret"), cls: "blue" }
    ];
  }
  // ---------- students
  // نفس ترتيب أعمدة الكشف الورقي، وبعده بيانات التطبيق فقط (م. الحضور، رقم الصفحة، الغياب)
  function stuFields(s) {
    var mg = [{ v: "", l: "—" }, { v: "نعم", l: "نعم" }];
    if (s && s.merge && s.merge !== "نعم") mg.push({ v: s.merge, l: s.merge });
    return [
      { k: "name", label: "اسم التلميذ", req: 1, full: 1 },
      { k: "seat", label: "رقم الجلوس", digits: 1, inputmode: "numeric" },
      { k: "cls", label: "الفصل", ph: "مثال: 1/3" },
      { k: "gender", label: "النوع", type: "select", opts: ["ذكر", "أنثى"] },
      { k: "religion", label: "الديانة", type: "select", opts: ["مسلم", "مسيحي"] },
      { k: "status", label: "حالة القيد", type: "select", opts: A.STATUSES },
      { k: "committee", label: "رقم اللجنة", digits: 1, inputmode: "numeric" },
      { k: "secret", label: "الرقم السري نصف العام", digits: 1, inputmode: "numeric" },
      { k: "commPlace", label: "مقر اللجنة" },
      { k: "nid", label: "الرقم القومي (14 رقم)", type: "text", digits: 1, max: 14, inputmode: "numeric" },
      { k: "secret2", label: "الرقم السري آخر العام", digits: 1, inputmode: "numeric" },
      { k: "code", label: "الكود" },
      { k: "merge", label: "الدمج", type: "select", opts: mg },
      { k: "gradeId", label: "الصف", type: "select", opts: db.grades.map(function (x) { return { v: x.id, l: x.name }; }) },
      { k: "pres", label: "م. الحضور", digits: 1, inputmode: "numeric" },
      { k: "page", label: "رقم الصفحة", digits: 1, inputmode: "numeric" },
      { k: "abs1", label: "غياب الفصل الأول (أيام)", digits: 1, inputmode: "numeric" },
      { k: "abs2", label: "غياب الفصل الثاني (أيام)", digits: 1, inputmode: "numeric" }
    ];
  }
  var editingStu = null;
  function stuValidate(o) {
    if (!o.name) return "الاسم مطلوب";
    if (o.nid && !A.nidInfo(o.nid)) return A.NID_MSG;
    if (o.code) { var dc = db.students.filter(function (x) { return x !== editingStu && x.code === o.code; })[0]; if (dc) return "كود الطالب مسجل للطالب: " + dc.name; }
    var dup = db.students.filter(function (x) { return x !== editingStu && ((o.seat && x.seat === o.seat) || (o.nid && x.nid === o.nid) || (o.secret && x.secret === o.secret)); })[0];
    if (dup) return dup.seat === o.seat && o.seat ? "رقم الجلوس مستخدم مع: " + dup.name : (dup.nid === o.nid && o.nid ? "الرقم القومي مسجل للطالب: " : "الرقم السري مستخدم مع: ") + (dup.nid === o.nid && o.nid ? dup.name : dup.name);
    return "";
  }
  function stuForm(s) {
    editingStu = s || null;
    var g = A.curGrade(), base = s || { gradeId: g.id, gender: "ذكر", status: "مستجد", religion: "مسلم", cls: state.sc || "" };
    A.openForm(s ? "تعديل بيانات طالب" : "إضافة طالب", stuFields(s), base, function (o) {
      var inf = A.nidInfo(o.nid); if (inf) o.birth = inf.birth;
      if (s) Object.assign(s, o); else { o.id = A.uid(); db.students.push(o); }
      A.save(); render();
    }, stuValidate);
  }
  V.students = function () {
    var g = A.curGrade();
    if (!g) return '<h2 class="ptitle">بيانات الطلاب</h2>' + needGrade("اختر المرحلة الدراسية أولًا.");
    var all = A.studentsOf(g.id);
    var list = A.lstApply("students", all, {
      name: function (x) { return x.name; }, type: A.stuType,
      get: function (x, k) { if (k === "att") { var at = A.att(x); return at.fail ? "low" : (at.recorded ? "ok" : "none"); } return x[k]; }
    });
    var h = '<h2 class="ptitle">بيانات الطلاب - ' + esc(g.name) + '</h2><div class="toolbar"><button class="primary" data-act="addStu">+ إضافة طالب</button><button data-act="impStu">استيراد من ملف Excel (xlsx)</button><button data-act="impAll">استيراد كل الصفوف</button><button data-act="tplAll">نموذج كل الصفوف</button><button data-act="expStu">تصدير Excel</button><button data-act="pdfStu">تصدير PDF</button><button data-act="tplStu">تحميل نموذج الاستيراد (xlsx)</button></div>';
    var f = stuFilters(g, all);
    f.push({ k: "att", label: "الحضور", opts: [{ v: "low", l: "أقل من الحد الأدنى" }, { v: "ok", l: "مستوفٍ" }, { v: "none", l: "غير مسجل" }], cls: "teal" });
    h += A.lstBar("students", { filters: f });
    h += '<div class="lcount">عدد الطلاب: ' + A.d(list.length) + " من " + A.d(all.length) + "</div>";
    var cols = A.SCHEMA.students;
    h += '<div class="wrap"><table class="wide stu"><thead><tr>' +
      cols.map(function (c) { return "<th>" + (c.h2 ? esc(c.h) + "<br>" + esc(c.h2) : esc(c.h)) + "</th>"; }).join("") +
      "<th>إجراءات</th></tr></thead><tbody>";
    list.forEach(function (x, i) {
      h += "<tr>" + cols.map(function (c) {
        if (c.k === "_i") return "<td>" + A.d(i + 1) + "</td>";
        return "<td>" + esc(x[c.k] == null ? "" : x[c.k]) + "</td>";
      }).join("") +
        '<td class="acts"><button class="mini" data-act="editStu" data-id="' + x.id + '">تعديل</button><button class="mini del" data-act="delStu" data-id="' + x.id + '">حذف</button></td></tr>';
    });
    h += "</tbody></table></div>";
    if (list.length) {
      h += '<div class="card"><h3>تسجيل الغياب</h3><p class="note">عدد أيام الغياب في كل فصل دراسي. تُحسب نسبة الحضور من أيام الدراسة في الفصلين (تُضبط في الإعدادات) والحد الأدنى ' + A.d(db.settings.attMin == null ? 70 : +db.settings.attMin) + '%.</p>';
      h += '<div class="wrap"><table class="wide abs"><thead><tr><th>م</th><th>اسم التلميذ</th><th>الفصل</th><th>غياب ف1</th><th>غياب ف2</th><th>نسبة الحضور</th></tr></thead><tbody>';
      list.forEach(function (x, i) {
        var at = A.att(x);
        h += "<tr><td>" + (i + 1) + "</td><td>" + esc(x.name) + "</td><td>" + esc(x.cls) + "</td>" +
          '<td><input class="abi" data-sab="1" data-id="' + x.id + '" inputmode="numeric" value="' + (x.abs1 == null ? "" : esc(x.abs1)) + '"></td>' +
          '<td><input class="abi" data-sab="2" data-id="' + x.id + '" inputmode="numeric" value="' + (x.abs2 == null ? "" : esc(x.abs2)) + '"></td>' +
          '<td class="attc' + (at.fail ? " bad" : (at.recorded ? "" : " na")) + '">' + (!at.recorded ? "—" : A.d(at.pct) + "%") + "</td></tr>";
      });
      h += "</tbody></table></div></div>";
    }
    if (!list.length) h += '<p class="empty">لا يوجد طلاب. أضف طالبًا أو استورد قائمة.</p>';
    return h;
  };
  H.addStu = function () { stuForm(null); };
  H.editStu = function (el) { stuForm(A.student(el.dataset.id)); };
  H.delStu = function (el) {
    var s = A.student(el.dataset.id);
    if (!A.confirm("حذف الطالب " + s.name + " ودرجاته؟")) return;
    db.students = db.students.filter(function (x) { return x !== s; });
    ["t1", "t2", "r2"].forEach(function (t) { delete db.marks[t][s.id]; });
    A.save(); render();
  };
  // ---- students: one column scheme shared by the export, the template and the import
  var COLS = A.stuCols().map(function (t) { return t.replace(/\n/g, " "); }), KEYS = A.stuEditKeys().concat(["abs1", "abs2"]);
  A.download = function (name, text, type) {
    var blob = new Blob([type ? text : "\ufeff" + text], { type: type || "text/csv;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  };
  function csvCell(v) { v = String(v == null ? "" : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n\t]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  A.csvCell = csvCell;
  function stuTitle(g) { return "بيانات الطلاب - " + g.name + " - العام " + (db.settings.year || ""); }
  // ---- PDF export: prints exactly what is on screen, saved through the browser's "Save as PDF"
  A.exportPdf = function (title, sub, html, landscape) {
    var pa = document.getElementById("printArea"), st = document.getElementById("pdfPage");
    if (!st) { st = document.createElement("style"); st.id = "pdfPage"; document.head.appendChild(st); }
    st.textContent = "@page{size:A4 " + (landscape ? "landscape" : "portrait") + ";margin:9mm}";
    pa.innerHTML = '<section class="pg pdfpage"><div class="pdfhead"><h2>' + esc(title) + '</h2><div class="pdfsub">' + esc(sub) + "</div></div>" + html + "</section>";
    document.body.classList.add("pdfmode");
    var done = function () { document.body.classList.remove("pdfmode"); pa.innerHTML = ""; window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    var go = function () { setTimeout(function () { window.print(); }, 90); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
  };
  function cleanTable(sel) {
    var t = document.querySelector(sel);
    if (!t) return "";
    var c = t.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll("input"), function (i) {
      var td = i.closest("td"); if (td) td.textContent = i.value === "" ? "—" : i.value;
    });
    Array.prototype.forEach.call(c.querySelectorAll("button"), function (b) { b.remove(); });
    Array.prototype.forEach.call(c.querySelectorAll("th"), function (th) {
      if (th.textContent.trim() !== "إجراءات") return;
      var idx = Array.prototype.indexOf.call(th.parentNode.children, th);
      Array.prototype.forEach.call(c.querySelectorAll("tr"), function (tr) { if (tr.children[idx]) tr.removeChild(tr.children[idx]); });
    });
    return c.outerHTML;
  }
  A.cleanTable = cleanTable;
  H.pdfStu = function () {
    var g = A.curGrade();
    A.exportPdf("بيانات الطلاب - " + g.name, "العام الدراسي " + (db.settings.year || "") + " - " + db.settings.school, cleanTable(".wrap table"), true);
  };
  H.pdfMarks = function () {
    var g = A.curGrade();
    A.exportPdf("رصد الدرجات - " + g.name, A.TERMS[db.ui.term] + " - " + db.settings.school, cleanTable("#mtbl"), true);
  };
  H.pdfRes = function () {
    var g = A.curGrade(), h = "";
    var st = document.querySelector(".stab"); if (st) h += st.outerHTML;
    var tabs = document.querySelectorAll(".wrap table.wide");
    if (tabs.length) h += tabs[tabs.length - 1].outerHTML;
    A.exportPdf("النتيجة والإحصاء - " + g.name, A.TERMS[db.ui.term] + " - العام الدراسي " + (db.settings.year || ""), h, true);
  };
  H.expStu = function () {
    var g = A.curGrade(), list = A.studentsOf(g.id), t = stuTitle(g);
    A.xlsxDownload("students-" + g.name + ".xlsx", { sheets: [A.stuSheet(list, t), A.stuExtraSheet(list, "بيانات إضافية - الحضور والجلوس - " + g.name)] });
  };
  H.tplStu = function () {
    var g = A.curGrade(), sh = A.stuSheet([], stuTitle(g));
    var L = ["تعليمات نموذج الطلاب",
      "ورقة «الطلاب» هي التي تُستورد. لا تغيّر أسماء الأعمدة ولا ترتيبها.",
      "الأعمدة بنفس أسماء وترتيب صفحة بيانات الطلاب في التطبيق، ونفس الأعمدة في ملف التصدير، فتقدر تصدّر شيت الطلاب، تعدّله في Excel، وتستورده مرة أخرى من غير إعادة تسمية أي عمود.",
      "سطر 1 عنوان الورقة، سطر 2 عناوين الأعمدة، والبيانات تبدأ من سطر 3.",
      "أعمدة «رقم/اللجنة» و«الرقم السري/نصف العام» و«الرقم السري/آخر العام» عناوينهم على سطرين داخل الخلية، وده طبيعي.",
      "عمود «م» ترقيم فقط ويُهمل عند الاستيراد. أي عمود زائد يُهمل كذلك.",
      "اسم التلميذ إجباري، وباقي الأعمدة اختيارية.",
      "الرقم القومي لازم 14 رقم بالظبط وتاريخ ميلاد صحيح (أول رقم 2 أو 3، والشهر واليوم موجودين فعلًا في التقويم)، والسطر اللي فيه رقم ناقص أو زيادة أو تاريخ مش حقيقي يُرفض ويظهر رقمه في تقرير الاستيراد.",
      "الكود والرقم القومي لا يتكرران. السطر المكرر يُرفض ويظهر في التقرير برقم سطره في الملف.",
      "النوع: ذكر أو أنثى (يُؤخذ من الرقم القومي لو تُرك فارغًا).",
      "الديانة: مسلم أو مسيحي.",
      "حالة القيد: مستجد - منقول - معيد - منقطع. أي قيمة تانية تتسجل «مستجد» ويظهر تنبيه.",
      "الأكواد والأرقام (الكود، الرقم القومي، الأرقام السرية، رقم الصفحة) اكتبها كنص حتى لا تُحذف الأصفار من أولها.",
      "الدمج: نعم أو فراغ. أي قيمة تانية تتسجل نعم ويظهر تنبيه.",
      "ورقة «الحضور والجلوس» في ملف التصدير فيها م. الحضور ورقم الصفحة وأيام الغياب؛ لو استوردت ملف تصدير من التطبيق بتتكمل تلقائيًا بنفس الاسم ورقم الجلوس، وأي ورقة تانية تتجاهلها.",
      "الملف بصيغة xlsx فقط."];
    var hs = { 0: 24 };
    L.forEach(function (t, i) { if (i) hs[i] = t.length > 90 ? 30 : 18; });
    A.xlsxDownload("students-template.xlsx", {
      sheets: [sh, { name: "تعليمات", cols: [115], rows: L.map(function (t, i) { return [{ v: t, s: i ? "note" : "lab" }]; }), h: hs, landscape: false, header: "تعليمات الاستيراد والتصدير" }]
    });
  };
  H.impStu = function () {
    var colsTxt = COLS.join(" - ");
    var dlg = A.modal('<h3>استيراد الطلاب إلى ' + esc(A.curGrade().name) + '</h3><p>اختر ملف Excel بصيغة <b>xlsx</b>. يُقرأ سطر العناوين تلقائيًا، ويُتعرَّف على الأعمدة بأسمائها: ' + esc(colsTxt) + '. نفس الأعمدة وبنفس الترتيب في الصفحة والتصدير والنموذج والاستيراد، فتقدر تصدّر ثم تعدّل ثم تستورد بدون إعادة تسمية. عمود «م» يُهمل عند الاستيراد، وأي عمود زائد كذلك.</p><input type="file" id="impFile" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"><div id="impRes" class="muted"></div>');
    $("#impFile", dlg).onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      var out = $("#impRes", dlg);
      if (!window.XLSX) { out.textContent = "مكتبة Excel لم تُحمَّل."; return; }
      if (!/\.xlsx$/i.test(f.name)) { out.textContent = "الملف لازم يكون بصيغة xlsx."; return; }
      var r = new FileReader();
      r.onload = function () {
        var rows;
        try {
          var wb = XLSX.read(new Uint8Array(r.result), { type: "array" });
          var shName = wb.SheetNames.filter(function (n) { return /^الطلاب/.test(n); })[0] || wb.SheetNames[0];
          rows = XLSX.utils.sheet_to_json(wb.Sheets[shName], { header: 1, raw: true, defval: "" });
        } catch (err) { out.textContent = "تعذر قراءة الملف. تأكد أنه ملف xlsx سليم."; return; }
        var NAMEH = A.normHdr("اسم التلميذ");
        var hdr = -1, head = [];
        for (var ri = 0; ri < Math.min(rows.length, 12); ri++) {
          var rr = (rows[ri] || []).map(A.normHdr);
          if (rr.indexOf(NAMEH) >= 0 || rr.indexOf(A.normHdr("الاسم")) >= 0 || rr.indexOf(A.normHdr("اسم الطالب")) >= 0) { hdr = ri; head = rr; break; }
        }
        if (hdr < 0) { out.textContent = "لم يُعثر على سطر العناوين (عمود «اسم التلميذ»). نزّل نموذج الاستيراد واستخدم نفس العناوين."; return; }
        var idx = {};
        A.SCHEMA.students.forEach(function (c) {
          if (c.sys) return;
          var j = head.indexOf(A.normHdr(A.colHead(c)));
          if (j < 0 && c.k === "secret") j = head.indexOf(A.normHdr("الرقم السري"));
          if (j < 0 && c.k === "name") { j = head.indexOf(A.normHdr("الاسم")); if (j < 0) j = head.indexOf(A.normHdr("اسم الطالب")); }
          if (j < 0 && c.k === "code") j = head.indexOf(A.normHdr("كود الطالب"));
          if (j < 0 && c.k === "commPlace") j = head.indexOf(A.normHdr("اللجنة"));
          if (j >= 0) idx[c.k] = j;
        });
        if (idx.name == null) { out.textContent = "لم يوجد عمود «اسم التلميذ» في سطر العناوين."; return; }
        var g = A.curGrade(), add = 0, errs = [], warns = [], nids = {}, codes = {}, added = [];
        db.students.forEach(function (s) { if (s.nid) nids[s.nid] = 1; if (s.code) codes[s.code] = 1; });
        rows.slice(hdr + 1).forEach(function (c, k) {
          var ln = hdr + 2 + k;
          var o = {}; KEYS.forEach(function (kk) { o[kk] = idx[kk] == null ? "" : String(c[idx[kk]] == null ? "" : c[idx[kk]]).trim(); });
          if (!o.name && !o.nid && !o.code) return;
          KEYS.forEach(function (kk) { if (o[kk] != null && o[kk] !== "") o[kk] = A.ar2en(o[kk]); });
          if (!o.name) { errs.push("سطر " + ln + ": اسم التلميذ فارغ"); return; }
          if (o.nid && !A.nidInfo(o.nid)) { errs.push("سطر " + ln + ": " + A.NID_MSG + " (المكتوب: " + o.nid + ")"); return; }
          if (o.code && codes[o.code]) { errs.push("سطر " + ln + ": الكود " + o.code + " مستخدم قبل كده"); return; }
          if (o.nid && nids[o.nid]) { errs.push("سطر " + ln + ": الرقم القومي " + o.nid + " مسجل لطالب تاني"); return; }
          var inf = A.nidInfo(o.nid);
          if (o.gender !== "أنثى" && o.gender !== "ذكر") o.gender = inf ? inf.gender : "ذكر";
          o.religion = /مسيح/.test(o.religion) ? "مسيحي" : "مسلم";
          if (A.STATUSES.indexOf(o.status) < 0) { if (o.status) warns.push("سطر " + ln + ": حالة القيد «" + o.status + "» غير معروفة، اتسجلت مستجد"); o.status = "مستجد"; }
          if (o.merge) {
            var mv = A.normHdr(o.merge);
            if (mv === A.normHdr("نعم") || /^(yes|y|true|1|✓|✔)$/i.test(o.merge)) o.merge = "نعم";
            else if (mv === A.normHdr("لا") || /^(no|n|false|0|x|✗)$/i.test(o.merge)) o.merge = "";
            else { warns.push("سطر " + ln + ": قيمة الدمج «" + o.merge + "» غير معروفة، اتسجلت نعم"); o.merge = "نعم"; }
          }
          o.id = A.uid(); o.gradeId = g.id;
          if (inf) o.birth = inf.birth;
          if (o.code) codes[o.code] = 1; if (o.nid) nids[o.nid] = 1;
          db.students.push(o); added.push(o); add++;
        });
        // ورقة «الحضور والجلوس» في ملف التصدير: تُقرأ لو موجودة، فالتصدير ثم الاستيراد ما يفقدوش بيانات التطبيق
        try { mergeExtra(wb, added); } catch (e) { }
        A.save();
        var msg = "تمت إضافة " + add + " طالب.";
        if (errs.length) msg += " تخطي " + errs.length + " سطر.";
        if (warns.length) msg += " تنبيه " + warns.length + ".";
        out.innerHTML = '<p><b>' + esc(msg) + "</b></p>" +
          (errs.length ? '<ul class="errs">' + errs.slice(0, 25).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" : "") +
          (warns.length ? '<ul class="warns">' + warns.slice(0, 10).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" : "");
        render();
      };
      // يكمل م. الحضور ورقم الصفحة وأيام الغياب من ورقة «الحضور والجلوس» بنفس الاسم ورقم الجلوس
      function mergeExtra(wb, added) {
        if (!added.length) return;
        var exName = wb.SheetNames.filter(function (n) { return /^الحضور|^بيانات إضافية/.test(n); })[0];
        if (!exName) return;
        var rows2 = XLSX.utils.sheet_to_json(wb.Sheets[exName], { header: 1, raw: true, defval: "" });
        var NH = A.normHdr("اسم التلميذ"), hdr = -1, head = [];
        for (var ri = 0; ri < Math.min(rows2.length, 12); ri++) {
          var rr = (rows2[ri] || []).map(A.normHdr);
          if (rr.indexOf(NH) >= 0) { hdr = ri; head = rr; break; }
        }
        if (hdr < 0) return;
        var ix = {};
        A.SCHEMA.extra.forEach(function (c) { if (c.sys) return; var j = head.indexOf(A.normHdr(A.colHead(c))); if (j >= 0) ix[c.k] = j; });
        var byKey = {};
        added.forEach(function (s) { byKey[A.normHdr(s.name) + "|" + String(s.seat || "")] = s; });
        rows2.slice(hdr + 1).forEach(function (c) {
          var nm = A.normHdr(c[ix.name] == null ? "" : c[ix.name]);
          var st = A.normHdr(c[ix.seat] == null ? "" : c[ix.seat]);
          var s = byKey[nm + "|" + st] || byKey[nm + "|"];
          if (!s) return;
          ["pres", "page", "abs1", "abs2"].forEach(function (k) {
            if (ix[k] == null) return;
            var v = String(c[ix[k]] == null ? "" : c[ix[k]]).trim();
            if (v !== "" && v !== "—") s[k] = A.ar2en(v);
          });
        });
      }
      r.readAsArrayBuffer(f);
    };
  };

  // ============================================================
  //  استيراد بيانات المدرسة والطلاب من ملف واحد
  //  بيقرأ حاجتين: نموذج التطبيق (ورقة لكل صف) أو ملف الكنترول بتاعه (xlsb/xlsm/xlsx)
  //  كل صف بيتسجل لوحده (gradeId)، وأرقام الجلوس بتفضل جوه صفها
  // ============================================================
  var bulkSnap = null;
  var SCHOOL_FIELDS = [
    ["directorate", "مديرية التربية والتعليم", ["مديرية التربية والتعليم", "المديرية", "المحافظة", "محافظة"]],
    ["admin", "الإدارة التعليمية", ["الإدارة التعليمية", "الإدارة", "إدارة", "مديرية"]],
    ["school", "اسم المدرسة", ["اسم المدرسة", "المدرسة"]],
    ["eduType", "نوع التعليم", ["نوع التعليم"]],
    ["stage", "المرحلة الدراسية", ["المرحلة الدراسية", "المرحلة"]],
    ["year", "العام الدراسي", ["العام الدراسي", "العام الدراسى"]],
    ["principal", "مدير المدرسة", ["مدير المدرسة"]],
    ["controlHead", "رئيس الكنترول", ["رئيس الكنترول"]],
    ["dataOfficer", "مسئول البيانات والمعلومات", ["مسئول البيانات والمعلومات", "مسئول البيانات", "مسئول الحاسب", "مسئول الحاسب الآلي"]],
    ["footer", "تذييل التقارير والشهادات", ["تذييل التقارير والشهادات", "التذييل"]],
    ["days1", "أيام الدراسة - الفصل الأول", ["أيام الدراسة - الفصل الأول", "أيام الدراسة الفصل الأول"]],
    ["days2", "أيام الدراسة - الفصل الثاني", ["أيام الدراسة - الفصل الثاني", "أيام الدراسة الفصل الثاني"]]
  ];
  function bkNorm(s) {
    return A.ar2en(A.normHdr(s).replace(/[-–—:：.()،\/\\]/g, ""));
  }
  // أرقام إكسل بترجع أحيانًا كنص «32009271502116.0» أو بصيغة أسية
  function bkClean(v) {
    var s = String(v == null ? "" : v).trim();
    if (/^\d+\.0+$/.test(s)) s = s.replace(/\.0+$/, "");
    else if (/^\d+(\.\d+)?[eE]\+?\d+$/.test(s)) { var n = Number(s); if (isFinite(n)) s = n.toFixed(0); }
    return s;
  }
  function bkStage(v) {
    var n = bkNorm(v); if (!n) return "";
    if (A.STAGES[v]) return v;
    return Object.keys(A.STAGES).filter(function (k) { return bkNorm(A.STAGES[k].name) === n; })[0] || "";
  }
  function bkOrd(t) {
    var m = t.match(/[0-9]+/); if (m) return m[0];
    var w = ["الاول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس"];
    var s = t.replace(/الصف|المستوي|المرحله|kg/g, "");
    for (var i = 0; i < w.length; i++) if (s.indexOf(w[i]) >= 0) return String(i + 1);
    return "";
  }
  // اسم ورقة أو عنوان -> اسم الصف في التطبيق (بندور على أطول تطابق)
  function bkGradeName(txt, names) {
    var n = bkNorm(txt); if (!n) return null;
    var cand = (names || []).map(function (x) { return { name: x, n: bkNorm(x) }; });
    var hit = cand.filter(function (c) { return c.n === n; })[0];
    if (hit) return hit.name;
    var inc = cand.filter(function (c) { return c.n && (n.indexOf(c.n) >= 0 || c.n.indexOf(n) === 0); });
    if (inc.length) { inc.sort(function (a, b) { return b.n.length - a.n.length; }); return inc[0].name; }
    // الرقم لوحده مش دليل على الصف: «تجميع1» مش معناها الصف الأول
    if (!/صف|ابتدائ|اعداد|إعداد|ثانو|رياض|kg/.test(String(txt))) return null;
    var o = bkOrd(n);
    if (o) {
      var same = cand.filter(function (c) { return bkOrd(c.n) === o; });
      if (same.length === 1) return same[0].name;
    }
    return null;
  }
  function bkHdr(rows) {
    var NH = A.normHdr("اسم التلميذ"), NA = A.normHdr("الاسم"), NB = A.normHdr("اسم الطالب");
    for (var ri = 0; ri < Math.min(rows.length, 20); ri++) {
      var rr = (rows[ri] || []).map(A.normHdr);
      if (rr.indexOf(NH) >= 0 || rr.indexOf(NA) >= 0 || rr.indexOf(NB) >= 0) return ri;
    }
    return -1;
  }
  function bkCols(head) {
    var idx = {};
    A.SCHEMA.students.forEach(function (c) {
      if (c.sys) return;
      var j = head.indexOf(A.normHdr(A.colHead(c)));
      if (j < 0 && c.k === "secret") j = head.indexOf(A.normHdr("الرقم السري"));
      if (j < 0 && c.k === "name") { j = head.indexOf(A.normHdr("الاسم")); if (j < 0) j = head.indexOf(A.normHdr("اسم الطالب")); }
      if (j < 0 && c.k === "code") j = head.indexOf(A.normHdr("كود الطالب"));
      if (j < 0 && c.k === "commPlace") j = head.indexOf(A.normHdr("اللجنة"));
      if (j >= 0) idx[c.k] = j;
    });
    return idx;
  }
  // بيانات المدرسة: العنوان في أي عمود والقيمة في أول خانة غير فاضية على يمينه
  function bkReadSchoolRows(rows, upto, plan) {
    var lim = Math.min(upto == null ? rows.length : upto, rows.length);
    for (var ri = 0; ri < lim; ri++) {
      var r = rows[ri] || [];
      for (var ci = 0; ci < r.length; ci++) {
        var lab = bkNorm(r[ci]); if (!lab) continue;
        var F = null;
        for (var fi = 0; fi < SCHOOL_FIELDS.length && !F; fi++) {
          if (SCHOOL_FIELDS[fi][2].some(function (a) { return bkNorm(a) === lab; })) F = SCHOOL_FIELDS[fi];
        }
        if (!F || plan.school[F[0]] != null) continue;
        for (var cj = ci + 1; cj < r.length; cj++) {
          if (r[cj] === "" || r[cj] == null) continue;
          plan.school[F[0]] = bkClean(r[cj]); break;
        }
      }
    }
    var st = plan.school.stage;
    if (st) {
      var k = bkStage(st);
      if (k) { plan.stage = k; delete plan.school.stage; }
      else { plan.warns.push("المرحلة «" + st + "» غير معروفة، مش هتتغير من الملف"); delete plan.school.stage; }
    }
    var et = plan.school.eduType;
    if (et && A.EDU_TYPES.indexOf(et) < 0) { plan.warns.push("نوع التعليم «" + et + "» غير معروف، مش هيتغير"); delete plan.school.eduType; }
    ["days1", "days2"].forEach(function (k) {
      if (plan.school[k] == null || plan.school[k] === "") { delete plan.school[k]; return; }
      var n = A.num(plan.school[k]);
      if (typeof n !== "number" || n < 0) { plan.warns.push("أيام الدراسة «" + plan.school[k] + "» مش رقم صحيح، اتخطّت"); delete plan.school[k]; return; }
      plan.school[k] = n;
    });
  }
  // الأوراق اللي تستاهل القراءة: بيانات المدرسة، أوراق الصفوف، وورقة البيانات الأساسية في ملف الكنترول
  function bkPickSheets(names) {
    var gnames = db.grades.map(function (g) { return g.name; });
    var out = [], marks = [];
    names.forEach(function (nm) {
      var b = bkNorm(nm);
      if (/تعليمات|شرحالنسخ/.test(b)) return;
      if (/بياناتالمدرسه|^المدرسه$|^الاداره$|^بياناتالاداره$/.test(b)) { out.push(nm); return; }
      if (bkGradeName(nm, gnames)) { out.push(nm); return; }
      if (/^البياناتالاساسيه$|بياناتالطلاب|بياناتالتلاميذ|^الطلاب$|^التلاميذ$|^كشوفالندا$|^ارقامالجلوس$/.test(b)) { out.push(nm); return; }
      if (!gnames.length && /^الصف|^المستوي/.test(b)) { out.push(nm); return; }
      // النسخ الإدارية «نتيجة ادارة ...» فيها نفس الدرجات بنص القيمة — مش بنقرا منها
      if (/اداره/.test(b)) return;
      // أوراق الدرجات والغياب والأنشطة (بأسماء ملفاته: تجميع 1/2، امتحان نصف/اخر، غياب 1/2، رصد انشطة)
      if (/تجميع|نتيجه|درجات|كشفدرجات|رصد|امتحان|^شيت|^ملفنصف|^ملفاخر|غياب/.test(b)) marks.push(nm);
    });
    if (!out.length) out = names.slice(0, 3);
    // أوراق الدرجات: الأهم الأول (تجميع، بعدها النتيجة، بعدها الامتحان) وبحد أقصى 8 أوراق
    marks.sort(function (x, y) { return mrank(x) - mrank(y); });
    function mrank(n) {
      var b = bkNorm(n);
      if (/^تجميع/.test(b)) return 1;
      if (/^امتحان/.test(b)) return 2;
      if (/^رصدانشط/.test(b)) return 3;
      if (/^غياب/.test(b)) return 4;
      if (/نتيجه|كشفدرجات|رصد/.test(b)) return 5;
      return 6;
    }
    marks.slice(0, 12).forEach(function (nm) { if (out.indexOf(nm) < 0) out.push(nm); });
    return out.slice(0, 26);
  }
  // خطة الاستيراد: بيانات المدرسة + طلاب كل صف، من غير أي كتابة
  function bkPlan(wb) {
    var plan = { school: {}, stage: "", sheets: [], skipped: [], errs: [], warns: [] };
    var names = db.grades.map(function (g) { return g.name; });
    var stageOf = {};
    if (!names.length) {
      // التطبيق لسه مفيهوش صفوف: بندور على اسم الصف في كل المراحل عشان نعرف المرحلة من الملف نفسه
      Object.keys(A.STAGES).forEach(function (k) {
        A.STAGES[k].grades.forEach(function (g) { names.push(g); stageOf[g] = k; });
      });
    }
    var nids = {}, codes = {};
    db.students.forEach(function (s) { if (s.nid) nids[s.nid] = 1; if (s.code) codes[s.code] = 1; });
    // فهارس الطلاب الموجودين: الاستيراد بيحدّثهم مش بيرفضهم
    function idxFor(gid) {
      var byNid = {}, byCode = {}, bySeat = {}, byName = {};
      db.students.forEach(function (s) {
        if (gid && s.gradeId !== gid) return;
        if (s.nid) byNid[s.nid] = s;
        if (s.code) byCode[s.code] = s;
        if (s.seat) bySeat[s.seat + "|" + (s.name || "")] = s;
        var nm = A.normHdr(s.name || "");
        if (nm) (byName[nm] = byName[nm] || []).push(s);
      });
      return { byNid: byNid, byCode: byCode, bySeat: bySeat, byName: byName };
    }
    var parsed = Object.keys(wb.Sheets || {});
    parsed.forEach(function (nm) {
      var rows = XLSX.utils.sheet_to_json(wb.Sheets[nm], { header: 1, raw: true, defval: "" });
      var hdr = bkHdr(rows);
      var b = bkNorm(nm);
      var isSchool = /بياناتالمدرسه|^المدرسه$|^الاداره$|^بياناتالاداره$/.test(b);
      if (hdr < 0) {
        if (isSchool) { bkReadSchoolRows(rows, rows.length, plan); return; }
        plan.skipped.push("ورقة «" + nm + "» مفيش فيها سطر عناوين فيه عمود «اسم التلميذ» — اتخطّت");
        return;
      }
      bkReadSchoolRows(rows, hdr, plan);
      // الصف: من اسم الورقة، أو من العنوان اللي فوق سطر العناوين
      var gname = bkGradeName(nm, names);
      if (!gname) {
        for (var ri = 0; ri < hdr && !gname; ri++) {
          (rows[ri] || []).forEach(function (c) { if (gname || c === "" || c == null) return; gname = bkGradeName(String(c), names); });
        }
      }
      var idx = bkCols((rows[hdr] || []).map(A.normHdr));
      if (idx.name == null) { plan.skipped.push("ورقة «" + nm + "» مفيش فيها عمود اسم التلميذ — اتخطّت"); return; }
      if (gname && !plan.stage && stageOf[gname]) plan.stage = stageOf[gname];
      var sh = { sheet: nm, grade: gname || "", students: [] };
      var ex = null;   // فهارس الطلاب الموجودين في نفس الصف
      if (gname) { var gg = db.grades.filter(function (x) { return x.name === gname; })[0]; if (gg) ex = idxFor(gg.id); }
      rows.slice(hdr + 1).forEach(function (c, k) {
        var ln = hdr + 2 + k, where = nm + " سطر " + ln + ": ";
        var o = {};
        KEYS.forEach(function (kk) { o[kk] = idx[kk] == null ? "" : bkClean(c[idx[kk]]); });
        if (!o.name && !o.nid && !o.code) return;
        KEYS.forEach(function (kk) { if (o[kk] !== "") o[kk] = A.ar2en(o[kk]); });
        if (!o.name) { plan.errs.push(where + "اسم التلميذ فارغ"); return; }
        if (o.nid && !A.nidInfo(o.nid)) { plan.errs.push(where + A.NID_MSG + " (المكتوب: " + o.nid + ")"); return; }
        // هل الطالب ده موجود بالفعل؟ بنطابقه بالرقم القومي، ثم الكود، ثم الاسم + رقم الجلوس، ثم الاسم لوحده
        var hit = null;
        if (ex) {
          if (o.nid && ex.byNid[o.nid]) hit = ex.byNid[o.nid];
          else if (o.code && ex.byCode[o.code]) hit = ex.byCode[o.code];
          else if (o.seat && ex.bySeat[o.seat + "|" + o.name]) hit = ex.bySeat[o.seat + "|" + o.name];
          else { var cand = ex.byName[A.normHdr(o.name)] || []; if (cand.length === 1) hit = cand[0]; }
        }
        var inf = A.nidInfo(o.nid);
        if (A.normHdr(o.gender) !== A.normHdr("أنثى") && A.normHdr(o.gender) !== A.normHdr("ذكر")) o.gender = inf ? inf.gender : "ذكر";
        else o.gender = A.normHdr(o.gender) === A.normHdr("أنثى") ? "أنثى" : "ذكر";
        o.religion = /مسيح/.test(o.religion) ? "مسيحي" : "مسلم";
        if (A.STATUSES.indexOf(o.status) < 0) { if (o.status) plan.warns.push(where + "حالة القيد «" + o.status + "» غير معروفة، اتسجلت مستجد"); o.status = "مستجد"; }
        if (o.merge) {
          var mv = A.normHdr(o.merge);
          if (mv === A.normHdr("نعم") || /^(yes|y|true|1|✓|✔)$/i.test(o.merge)) o.merge = "نعم";
          else if (mv === A.normHdr("لا") || /^(no|n|false|0|x|✗)$/i.test(o.merge)) o.merge = "";
          else { plan.warns.push(where + "قيمة الدمج «" + o.merge + "» غير معروفة، اتسجلت نعم"); o.merge = "نعم"; }
        }
        o.id = A.uid();
        if (inf) o.birth = inf.birth;
        if (hit) {
          o._upd = hit.id;
          o._old = hit;
          var ch = [];
          KEYS.forEach(function (kk) {
            if (kk === "name" || o[kk] === "" || o[kk] == null) return;
            var cur = hit[kk] == null ? "" : String(hit[kk]);
            if (cur !== String(o[kk])) ch.push(kk);
          });
          o._chg = ch;
        } else {
          if (o.code && codes[o.code]) { plan.errs.push(where + "الكود " + o.code + " مستخدم قبل كده"); return; }
          if (o.nid && nids[o.nid]) { plan.errs.push(where + "الرقم القومي " + o.nid + " مسجل لطالب تاني"); return; }
          if (o.code) codes[o.code] = 1;
          if (o.nid) nids[o.nid] = 1;
        }
        sh.students.push(o);
      });
      plan.sheets.push(sh);
      // درجات: أي ورقة فيها أعمدة مواد (زي «تجميع1» و«امتحان نصف» و«نتيجة درجات») بنحتفظ بيها
      var mkres = null;
      try { mkres = bkReadMarks(rows, hdr, idx, gname, nm, plan, bkPreviewSubs(gname)); } catch (e) { if (window.__bkDebug) console.debug("bkMarks ERR", String(e)); }
      if (mkres && mkres.cols) {
        if (!plan.markSrcs) plan.markSrcs = [];
        plan.markSrcs.push({ rows: rows, hdr: hdr, idx: idx, gname: gname, sheet: nm, term: mkres.term });
      }
      // الغياب: أوراق «غياب 1» و«غياب 2»
      if (/^غياب/.test(b)) {
        try {
          var ab = bkReadAbs(rows, hdr, idx, nm);
          if (ab) {
            if (ab.days) {
              var dk = ab.term === 2 ? "days2" : "days1";
              if (!plan.school[dk]) plan.school[dk] = ab.days;
            }
            if (ab.rows.length) {
              if (!plan.absSrcs) plan.absSrcs = [];
              plan.absSrcs.push({ rows: rows, hdr: hdr, idx: idx, gname: gname, sheet: nm });
              plan.absN = (plan.absN || 0) + ab.rows.length;
            }
          }
        } catch (e) { if (window.__bkDebug) console.debug("bkAbs ERR", String(e)); }
      }
    });
    return plan;
  }
  // أسماء المواد زي ما بتتكتب في ملفات الكنترول -> اسم المادة في التطبيق
  var SUBALIAS = [
    ["لغهعربيه", ["لغهعربيه", "عربي", "عربيه"]],
    ["رياضيات", ["رياضيات", "حساب"]],
    ["لغهانجليزيه", ["لغهانجليزيه", "انجليزي", "انجليزيه", "انجلش", "english", "e"]],
    ["علوم", ["علوم"]],
    ["دراساتاجتماعيه", ["دراساتاجتماعيه", "دراسات", "اجتماعيات"]],
    ["تكنولوجيامعلوماتict", ["تكنولوجيامعلوماتict", "تكنولوجيامعلومات", "ict", "كمبيوتر", "حاسب", "computer"]],
    ["مجالات", ["مجالات", "توكاتسو", "مهاراتمهنيه", "مهارات", "انشطه"]],
    ["تربيهفنيه", ["تربيهفنيه", "فنيه", "رسم"]],
    ["موسيقي", ["موسيقي", "موسيقيه", "تربيهموسيقيه"]],
    ["تربيهدينيه", ["تربيهدينيه", "دينيه", "دين"]],
    ["تربيهبدنيه", ["تربيهبدنيه", "بدنيه", "تربيهرياضيه"]]
  ];
  // مفتاح مقارنة لأسماء المواد: حروف صغيرة، من غير مسافات ورموز، و«ال» التعريف في أول كل كلمة بس
  function bkKey(t) {
    return String(t == null ? "" : t).toLowerCase().split(/\s+/).map(function (w) {
      return A.normHdr(w).replace(/^ال/, "");
    }).join("").replace(/[^\u0621-\u064aa-z0-9]/g, "");
  }
  // بيرجّع { sub, rank } للمادة اللي العمود بتاعها، أو null. rank أصغر = مطابقة أدق
  // (0 اسم المادة نفسه، 1 اسم متعارف عليه زي «ICT» أو «توكاتسو»، 2 مطابقة تقريبية)
  function bkSubHit(subs, h) {
    var k = bkKey(h);
    if (!k) return null;
    var keysOf = function (sub) {
      var sk = bkKey(sub.name), ks = [sk];
      SUBALIAS.forEach(function (g) { if (g[0] === sk || g[1].indexOf(sk) >= 0 || sk.indexOf(g[0]) >= 0) ks = ks.concat([g[0]]).concat(g[1]); });
      return ks;
    };
    var i, sub, ks, j;
    for (i = 0; i < subs.length; i++) if (bkKey(subs[i].name) === k) return { sub: subs[i], rank: 0 };
    for (i = 0; i < subs.length; i++) {
      sub = subs[i]; ks = keysOf(sub);
      for (j = 1; j < ks.length; j++) if (ks[j] === k) return { sub: sub, rank: 1 };
    }
    for (i = 0; i < subs.length; i++) {
      sub = subs[i]; ks = keysOf(sub);
      for (j = 0; j < ks.length; j++) if (ks[j].length >= 4 && k.indexOf(ks[j]) >= 0) return { sub: sub, rank: 2 };
    }
    return null;
  }
  function bkSubFor(subs, h) { var r = bkSubHit(subs, h); return r ? r.sub : null; }
  // قراءة أيام الغياب من أوراق «غياب 1» و«غياب 2»
  function bkReadAbs(rows, hdr, idx, nm) {
    var bn = bkNorm(nm), mm = bn.match(/^غياب\s*([12])/);
    var term = mm && mm[1] === "2" ? 2 : 1;
    var ci = -1;
    (rows[hdr] || []).forEach(function (c0, i) {
      if (ci >= 0) return;
      var h = A.normHdr(c0);
      if (!h) return;
      if (h === A.normHdr("عدد أيام الغياب")) { ci = i; return; }
      if (/غياب/.test(h) && !/اول|نسبه|حضور|متوسط/.test(h)) ci = i;
    });
    if (ci < 0) return null;
    var days = null, mx = A.num(A.ar2en(bkClean((rows[hdr + 1] || [])[ci])));
    if (typeof mx === "number" && mx > 0) days = mx;
    var out = [];
    rows.slice(hdr + 1).forEach(function (c) {
      var seat = idx.seat != null ? A.ar2en(bkClean(c[idx.seat])) : "";
      var name = idx.name != null ? A.normHdr(bkClean(c[idx.name])) : "";
      if (!seat && !name) return;
      var raw = bkClean(c[ci]);
      if (raw === "") return;
      var v = A.num(A.ar2en(raw));
      if (typeof v !== "number") return;
      out.push({ seat: seat, name: name, days: v, term: term });
    });
    if (window.__bkDebug) console.debug("bkAbs", nm, "col", ci, "rows", out.length, "days", days, "term", term);
    return { rows: out, days: days, term: term };
  }
  // قراءة أعمدة الدرجات من أي ورقة فيها أعمدة مواد
  // مواد الصف وقت المعاينة: لو الصف لسه مش متسجل بناخد مواد خطته من المرحلة
  function bkPreviewSubs(gname) {
    if (!gname) return [];
    var g = db.grades.filter(function (x) { return x.name === gname; })[0];
    if (g) return A.subjectsOf(g.id);
    var st = "";
    Object.keys(A.STAGES).forEach(function (k) { if (A.STAGES[k].grades.indexOf(gname) >= 0) st = k; });
    if (st !== "primary") return [];
    var i = A.STAGES.primary.grades.indexOf(gname);
    var names = i < 3 ? A.PRIMARY_PLAN.low : A.PRIMARY_PLAN.high;
    return names.map(function (n) { return { id: "pv:" + bkKey(n), name: n, a: 40, w: 60 }; });
  }
  function bkReadMarks(rows, hdr, idx, gname, nm, plan, subsOverride) {
    var g = db.grades.filter(function (x) { return x.name === gname; })[0];
    var subs = (subsOverride && subsOverride.length) ? subsOverride : (g ? A.subjectsOf(g.id) : []);
    if (!subs.length) return null;
    var cols = [], best = {};
    (rows[hdr] || []).forEach(function (c0, ci) {
      var hit = bkSubHit(subs, c0);
      if (!hit) return;
      var h = A.normHdr(c0);
      var kind = /تحريري/.test(h) ? "w" : (/تقييم/.test(h) ? "a" : "t");
      var ck = hit.sub.id + "|" + kind;
      // لو أكتر من عمود بيشاور على نفس المادة، بناخد الأدق (اسم المادة نفسه قبل الأسماء المتعارفة)
      if (best[ck] != null && best[ck] <= hit.rank) return;
      best[ck] = hit.rank;
      cols = cols.filter(function (c) { return !(c.sub.id === hit.sub.id && c.kind === kind); });
      cols.push({ ci: ci, sub: hit.sub, kind: kind });
    });
    if (window.__bkDebug) console.debug("bkMarks", nm, "cols", cols.length, "hdr", hdr);
    if (!cols.length) return null;
    // الفصل الدراسي من عنوان الورقة، وبعدها من اسم الورقة، وبعدها من الشاشة
    var all = A.normHdr(rows.slice(0, hdr + 1).map(function (r) { return (r || []).join(" "); }).join(" "));
    var term = "";
    if (/الفصلالدراسيالثاني|اخرالعام|نهايهالعام/.test(all)) term = "t2";
    else if (/الفصلالدراسيالاول|نصفالعام/.test(all)) term = "t1";
    if (!term) {
      var bn = bkNorm(nm);
      if (/^تجميع|^امتحان|^رصدانشط|^غياب|^ملف/.test(bn)) {
        if (/2$|اخر|ثاني/.test(bn)) term = "t2";
        else if (/1$|نصف/.test(bn)) term = "t1";
      }
    }
    if (!term) term = db.ui.term;
    if (!plan.marks) plan.marks = { term: term, rows: [], sheet: nm };
    if (!plan.marks.seen) plan.marks.seen = {};
    var seen = plan.marks.seen;
    rows.slice(hdr + 1).forEach(function (c) {
      var seat = idx.seat != null ? A.ar2en(bkClean(c[idx.seat])) : "";
      var name = idx.name != null ? A.normHdr(bkClean(c[idx.name])) : "";
      if (!seat && !name) return;
      cols.forEach(function (col) {
        var raw = bkClean(c[col.ci]);
        if (raw === "") return;
        var val = /^غ/.test(raw) ? "غ" : A.num(A.ar2en(raw));
        if (val !== "غ" && typeof val !== "number") return;
        var k = term + "|" + seat + "|" + name + "|" + col.sub.id + "|" + col.kind;
        if (seen[k]) return;
        seen[k] = 1;
        plan.marks.rows.push({ seat: seat, name: name, subId: col.sub.id, sub: col.sub.name, kind: col.kind, val: val, term: term, sheet: nm });
      });
    });
    return { cols: cols.length, term: term };
  }
  // ورقة واحدة لكل صف: ملف الكنترول فيه كشوف طباعة كتير لنفس الطلاب، فبناخد ورقة البيانات الأساسية بس
  function bkConsolidate(plan) {
    // ورقة فيها نفس طلاب ورقة أحسن منها (بنفس الاسم ورقم الجلوس أو الرقم القومي) تتخطى،
    // حتى لو العنوان اللي جواها بيقول صف تاني — كشوف الدرجات والملفات الداخلية كلها لنفس الطلاب.
    var seen = {}, sorted = plan.sheets.slice().sort(function (a, b) { return bscore2(b) - bscore2(a); });
    function bscore2(sh) {
      var b = bkNorm(sh.sheet), n = sh.students.length;
      if (/^البياناتالاساسيه$|بياناتالطلاب|بياناتالتلاميذ|^بيانات/.test(b)) n += 100000;
      if (/تجميع|شيت|احصاء|نتيجه|شهاده|كشفدرجات|ملف|رصد|غياب|شهادات/.test(b)) n -= 50000;
      return n;
    }
    var kept = [];
    sorted.forEach(function (sh) {
      var dup = 0;
      sh.students.forEach(function (o) {
        var k1 = o.nid ? "n:" + o.nid : "", k2 = "s:" + (o.seat || "") + "|" + A.normHdr(o.name || "");
        if ((k1 && seen[k1]) || seen[k2]) dup++;
      });
      if (sh.students.length && dup / sh.students.length > 0.5) {
        plan.skipped.push("ورقة «" + sh.sheet + "» فيها نفس طلاب ورقة تانية اتقرأت — اتخطّت");
        return;
      }
      sh.students.forEach(function (o) {
        if (o.nid) seen["n:" + o.nid] = 1;
        seen["s:" + (o.seat || "") + "|" + A.normHdr(o.name || "")] = 1;
      });
      kept.push(sh);
    });
    plan.sheets = kept;
    var keep = {}, order = [];
    function bscore(sh) {
      var b = bkNorm(sh.sheet), s = sh.students.length;
      if (/^البياناتالاساسيه$|بياناتالطلاب|بياناتالتلاميذ|^بيانات/.test(b)) s += 100000;
      if (sh.grade && bkNorm(sh.grade) === b) s += 50000;
      return s;
    }
    plan.sheets.forEach(function (sh) {
      var key = sh.grade || "_";
      var cur = keep[key];
      if (!cur) { keep[key] = sh; order.push(key); return; }
      var win = bscore(sh) > bscore(cur);
      plan.skipped.push("ورقة «" + (win ? cur.sheet : sh.sheet) + "» فيها نفس طلاب صف «" + (sh.grade || "غير محدد") + "» — اتخطّت، بنقرا ورقة واحدة لكل صف");
      if (win) keep[key] = sh;
    });
    plan.sheets = order.map(function (k) { return keep[k]; });
    return plan;
  }
  // قراءة ملف واحد -> خطة
  function bkReadFile(u8, fileName) {
    var all = XLSX.read(u8, { type: "array", bookSheets: true });
    var pick = bkPickSheets(all.SheetNames);
    var wb = XLSX.read(u8, { type: "array", sheets: pick });
    var plan = bkPlan(wb);
    plan.sheets.forEach(function (sh) { sh.file = fileName || ""; });
    if (fileName) plan.errs = plan.errs.map(function (t) { return fileName + ": " + t; });
    return plan;
  }
  function bkMerge(into, one) {
    Object.keys(one.school).forEach(function (k) { if (into.school[k] == null || into.school[k] === "") into.school[k] = one.school[k]; });
    if (!into.stage && one.stage) into.stage = one.stage;
    one.sheets.forEach(function (sh) { into.sheets.push(sh); });
    // ورقة الدرجات لازم تفضل مع الخطة بعد الدمج
    if (one.absSrcs && one.absSrcs.length) {
      if (!into.absSrcs) into.absSrcs = [];
      into.absSrcs = into.absSrcs.concat(one.absSrcs);
      into.absN = (into.absN || 0) + (one.absN || 0);
    }
    if (one.markSrcs && one.markSrcs.length) {
      if (!into.markSrcs) into.markSrcs = [];
      into.markSrcs = into.markSrcs.concat(one.markSrcs);
    }
    if (one.marks && one.marks.rows && one.marks.rows.length) {
      if (!into.marks) into.marks = { term: one.marks.term, rows: [], sheet: one.marks.sheet };
      into.marks.rows = into.marks.rows.concat(one.marks.rows);
      if (one.marks.seen) { into.marks.seen = into.marks.seen || {}; Object.keys(one.marks.seen).forEach(function (k) { into.marks.seen[k] = 1; }); }
    }
    into.skipped = into.skipped.concat(one.skipped);
    into.errs = into.errs.concat(one.errs);
    into.warns = into.warns.concat(one.warns);
  }
  function bkSchoolTable(plan) {
    var keys = Object.keys(plan.school);
    if (!keys.length) return "";
    var h = '<div class="card"><h3>بيانات المدرسة والإدارة</h3><div class="wrap"><table><thead><tr><th>البيان</th><th>القيمة في الملف</th><th>القيمة الحالية</th></tr></thead><tbody>';
    SCHOOL_FIELDS.forEach(function (F) {
      if (plan.school[F[0]] == null) return;
      var cur = db.settings[F[0]] == null ? "" : String(db.settings[F[0]]);
      var nv = String(plan.school[F[0]]);
      h += "<tr><td>" + esc(F[1]) + "</td><td>" + esc(nv || "—") + "</td><td>" + (cur === nv ? '<span class="muted">زي ما هو</span>' : esc(cur || "—")) + "</td></tr>";
    });
    return h + "</tbody></table></div></div>";
  }
  function bkReport(plan) {
    var h = "";
    if (plan.stage && plan.stage !== db.settings.stage) h += '<p class="muted"><b>المرحلة:</b> ' + esc(A.STAGES[plan.stage].name) + " — هتتجهز صفوفها وموادها الأول، وبعدها الطلاب يتوزعوا على صفوفهم.</p>";
    h += bkSchoolTable(plan);
    var tot = plan.sheets.reduce(function (a, x) { return a + x.students.length; }, 0);
    if (plan.sheets.length) {
      var cntNew = 0, cntUpd = 0, cntChg = 0;
      plan.sheets.forEach(function (x) { x.students.forEach(function (o) { if (o._upd) { cntUpd++; cntChg += (o._chg || []).length; } else cntNew++; }); });
      h += '<div class="card"><h3>طلاب كل صف</h3><div class="wrap"><table><thead><tr><th>ورقة الملف</th><th>الصف في التطبيق</th><th>طلاب جداد</th><th>طلاب هيتحدّثوا</th></tr></thead><tbody>' +
        plan.sheets.map(function (x) {
          var a = 0, u = 0; x.students.forEach(function (o) { if (o._upd) u++; else a++; });
          return "<tr><td>" + esc(x.file && x.file !== x.sheet ? x.file + " — " + x.sheet : x.sheet) + "</td><td>" + (x.grade ? esc(x.grade) : '<span class="bad">اختار الصف</span>') + "</td><td>" + A.d(a) + "</td><td>" + A.d(u) + "</td></tr>";
        }).join("") +
        '</tbody><tfoot><tr><td colspan="2">الإجمالي</td><td>' + A.d(cntNew) + "</td><td>" + A.d(cntUpd) + "</td></tr></tfoot></table></div>" +
        '<p class="muted">الطالب الموجود بيتحدّث بنفس رقمه القومي أو الكود أو اسمه — مش بيتضاف تاني ومش بيترفض.' + (cntUpd ? " هيتغيّر " + A.d(cntChg) + " خانة في الطلاب الموجودين." : "") +
        (plan.marks && plan.marks.rows.length ? " وهيتستورد " + A.d(plan.marks.rows.length) + " درجة من أوراق الدرجات اللي في الملف (المواد وأسماء الأعمدة زي ما هي في ملفك)." : "") +
        (plan.absN ? " وهيتستورد " + A.d(plan.absN) + " يوم غياب من أوراق «غياب 1» و«غياب 2»." : "") +
        " كل صف بيتسجل لوحده بأرقام جلوسه، ومفيش خلط بين الصفوف.</p></div>";
    }
    if (plan.skipped.length) h += '<div class="warnbox"><b>أوراق اتخطّت:</b><ul>' + plan.skipped.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></div>";
    if (plan.errs.length) h += '<div class="warnbox"><b>سطور مرفوضة (' + A.d(plan.errs.length) + '):</b><ul class="errs">' + plan.errs.slice(0, 25).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></div>";
    if (plan.warns.length) h += '<div class="warnbox"><b>تنبيهات (' + A.d(plan.warns.length) + '):</b><ul class="warns">' + plan.warns.slice(0, 10).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></div>";
    return h;
  }
  function bkApply(plan) {
    bulkSnap = JSON.stringify(A.db);
    var s = A.db.settings, fields = 0, added = 0, per = [];
    if (plan.stage && !s.stage) { A.seedStage(plan.stage, true); fields++; }
    Object.keys(plan.school).forEach(function (k) {
      if (plan.school[k] == null || plan.school[k] === "" || k === "stage") return;
      s[k] = plan.school[k]; fields++;
    });
    var upd = 0, marks = 0, absN = 0, per = [];
    plan.sheets.forEach(function (sh) {
      var g = A.db.grades.filter(function (x) { return x.name === sh.grade; })[0];
      if (!g) return;
      var a = 0, u = 0;
      sh.students.forEach(function (o) {
        if (o._upd) {
          var t = A.db.students.filter(function (x) { return x.id === o._upd; })[0];
          if (t) {
            KEYS.forEach(function (k) { if (o[k] !== "" && o[k] != null) t[k] = o[k]; });
            if (o.name) t.name = o.name;
            u++; upd++;
          }
          return;
        }
        delete o._upd; delete o._old; delete o._chg;
        o.gradeId = g.id; A.db.students.push(o); a++; added++;
      });
      per.push({ grade: sh.grade, n: a, u: u });
    });
    // الدرجات: بنقرا كل أوراق الدرجات بعد ما الطلاب والمواد اتسجلوا.
    // لو المادة عندها تقييم وتحريري بناخدهم، ولو الورقة فيها الدرجة الكلية بس بنسجّلها درجة كلية.
    if (plan.markSrcs && plan.markSrcs.length) {
      var bySeat = {}, byName = {};
      A.db.students.forEach(function (st) {
        if (st.seat) bySeat[st.gradeId + "|" + st.seat] = st;
        var kk = st.gradeId + "|" + A.normHdr(st.name || "");
        (byName[kk] = byName[kk] || []).push(st);
      });
      var gids = {};
      plan.sheets.forEach(function (sh) { var g = A.db.grades.filter(function (x) { return x.name === sh.grade; })[0]; if (g) gids[g.id] = 1; });
      plan.markSrcs.forEach(function (src) { var g = A.db.grades.filter(function (x) { return x.name === src.gname; })[0]; if (g) gids[g.id] = 1; });
      var findSt = function (m) {
        var st = null;
        Object.keys(gids).forEach(function (gid) {
          if (st) return;
          if (m.seat && bySeat[gid + "|" + m.seat]) st = bySeat[gid + "|" + m.seat];
          else { var c = byName[gid + "|" + m.name] || []; if (c.length === 1) st = c[0]; }
        });
        return st;
      };
      var vals = {}, order = [];
      plan.markSrcs.forEach(function (src) {
        var mg = A.db.grades.filter(function (x) { return x.name === src.gname; })[0];
        if (!mg || !A.subjectsOf(mg.id).length) return;
        var p2 = {};
        try { bkReadMarks(src.rows, src.hdr, src.idx, src.gname, src.sheet, p2); } catch (e) { return; }
        if (!p2.marks || !p2.marks.rows.length) return;
        if (window.__bkDebug) console.debug("bkApply marks", src.sheet, "term", p2.marks.term, "rows", p2.marks.rows.length);
        p2.marks.rows.forEach(function (m) {
          var st = findSt(m);
          if (!st) return;
          var tm = m.term || p2.marks.term;
          var key = st.id + "|" + m.subId + "|" + tm;
          var r = vals[key];
          if (!r) { r = vals[key] = { st: st, subId: m.subId, sub: m.sub, term: tm, a: null, w: null, t: null, src: {} }; order.push(key); }
          if (r[m.kind] == null) { r[m.kind] = m.val; r.src[m.kind] = src.sheet; }
          else if (String(r[m.kind]) !== String(m.val)) plan.warns.push("درجة «" + m.sub + "» للتلميذ «" + st.name + "» مختلفة بين ورقة «" + r.src[m.kind] + "» وورقة «" + src.sheet + "» — اتاخدت اللي في «" + r.src[m.kind] + "»");
        });
      });
      order.forEach(function (key) {
        var r = vals[key], list = [];
        if (r.a != null && r.w != null) list = [["a", r.a], ["w", r.w]];
        else if (r.t != null) list = [["t", r.t]];
        else if (r.a != null) list = [["a", r.a]];
        else if (r.w != null) list = [["w", r.w]];
        list.forEach(function (p) { A.setMark(r.term, r.st.id, r.subId, p[0], p[1]); marks++; });
      });
    }
    // الغياب: أوراق «غياب 1» و«غياب 2» -> أيام غياب الفصل الأول والتاني لكل طالب
    if (plan.absSrcs && plan.absSrcs.length) {
      var aSeat = {}, aName = {}, agids = {};
      A.db.students.forEach(function (st) {
        if (st.seat) aSeat[st.gradeId + "|" + st.seat] = st;
        var kk = st.gradeId + "|" + A.normHdr(st.name || "");
        (aName[kk] = aName[kk] || []).push(st);
      });
      plan.sheets.forEach(function (sh) { var g = A.db.grades.filter(function (x) { return x.name === sh.grade; })[0]; if (g) agids[g.id] = 1; });
      plan.absSrcs.forEach(function (src) { var g = A.db.grades.filter(function (x) { return x.name === src.gname; })[0]; if (g) agids[g.id] = 1; });
      plan.absSrcs.forEach(function (src) {
        var ab = null;
        try { ab = bkReadAbs(src.rows, src.hdr, src.idx, src.sheet); } catch (e) { return; }
        if (!ab || !ab.rows.length) return;
        if (window.__bkDebug) console.debug("bkApply abs", src.sheet, ab.rows.length);
        ab.rows.forEach(function (a) {
          var st = null;
          Object.keys(agids).forEach(function (gid) {
            if (st) return;
            if (a.seat && aSeat[gid + "|" + a.seat]) st = aSeat[gid + "|" + a.seat];
            else { var c = aName[gid + "|" + a.name] || []; if (c.length === 1) st = c[0]; }
          });
          if (!st) return;
          if (ab.term === 2) st.abs2 = a.days; else st.abs1 = a.days;
          absN++;
        });
      });
    }
    A.save();
    return { added: added, updated: upd, marks: marks, abs: absN, per: per, fields: fields };
  }
  H.bulkUndo = function () {
    if (!bulkSnap) { A.toast("مفيش استيراد نرجع عنه"); return; }
    var d = JSON.parse(bulkSnap);
    Object.keys(A.db).forEach(function (k) { delete A.db[k]; });
    Object.keys(d).forEach(function (k) { A.db[k] = d[k]; });
    bulkSnap = null;
    A.save(); A.toast("تم التراجع عن الاستيراد"); render();
  };
  H.tplAll = function () {
    var s = db.settings;
    var rows = [[{ v: "بيانات المدرسة والإدارة", s: "title" }], [{ v: "البيان", s: "h" }, { v: "القيمة", s: "h" }]];
    SCHOOL_FIELDS.forEach(function (F) {
      var v = F[0] === "stage" ? (A.STAGES[s.stage] ? A.STAGES[s.stage].name : "") : (s[F[0]] == null ? "" : String(s[F[0]]));
      rows.push([{ v: F[1], s: "tx" }, { v: v, s: "t" }]);
    });
    var sheets = [{ name: "بيانات المدرسة", cols: [58, 45], rows: rows, h: { 0: 26, 1: 22 }, merges: ["A1:B1"], freeze: 2, header: "بيانات المدرسة" }];
    db.grades.forEach(function (g) {
      var sh = A.stuSheet([], "بيانات الطلاب - " + g.name + " - العام " + (s.year || ""));
      sh.name = g.name;
      sheets.push(sh);
    });
    var L = ["تعليمات نموذج كل الصفوف",
      "الملف ده بيستورد كل حاجة مرة واحدة: بيانات المدرسة والإدارة، أسماء المدير ورئيس الكنترول، وطلاب كل صف بأرقام جلوسهم.",
      "ورقة «بيانات المدرسة»: العمود الأول اسم البيان والثاني القيمة. املا اللي انت عايزه، وأي خانة تسيبها فاضية مش هتغيّر حاجة في التطبيق.",
      "«المرحلة الدراسية» لو كتبتها والتطبيق لسه مفيهوش مرحلة، النظام بيجهز صفوفها وموادها الأول وبعدين يستورد الطلاب.",
      "كل صف دراسي في ورقة لوحده، واسم الورقة لازم يكون اسم الصف زي ما هو في التطبيق: " + (db.grades.length ? db.grades.map(function (g) { return g.name; }).join(" - ") : "لسه مفيش صفوف متجهزة — اكتب المرحلة في ورقة بيانات المدرسة"),
      "كل ورقة صف بتستورد لوحدها: طلابها وأرقام جلوسهم بيقعدوا في صفهم، ومفيش خلط بين الصفوف.",
      "لو عندك ملف الكنترول بتاعك (xlsb أو xlsm أو xlsx) مش محتاج النموذج ده: استورده زي ما هو، والتطبيق بيقرا منه ورقة «البيانات الأساسية» — بيانات المدرسة والإدارة وأسماء المدير ورئيس الكنترول، وجدول التلاميذ بأرقام الجلوس — ويسألك عن الصف.",
      "في ورقة كل صف: سطر 1 عنوان، سطر 2 عناوين الأعمدة، والبيانات من سطر 3. نفس أعمدة صفحة بيانات الطلاب في التطبيق.",
      "أعمدة «رقم/اللجنة» و«الرقم السري/نصف العام» و«الرقم السري/آخر العام» عناوينهم على سطرين داخل الخلية، وده طبيعي.",
      "عمود «م» ترقيم فقط ويُهمل عند الاستيراد، وأي عمود زائد يُهمل.",
      "اسم التلميذ إجباري. الرقم القومي 14 رقم بتاريخ ميلاد صحيح، والكود والرقم القومي ما يتكرروش — السطر الغلط يترفض ويظهر في تقرير الاستيراد برقمه.",
      "ورقة «تعليمات» دي مش بتتستورد."];
    var hs = { 0: 24 };
    L.forEach(function (t, i) { if (i) hs[i] = t.length > 90 ? 30 : 18; });
    sheets.push({ name: "تعليمات", cols: [115], rows: L.map(function (t, i) { return [{ v: t, s: i ? "note" : "lab" }]; }), h: hs, header: "تعليمات الاستيراد" });
    A.xlsxDownload("all-grades-template.xlsx", { sheets: sheets });
  };
  H.impAll = function () {
    var dlg = A.modal('<h3>استيراد بيانات من ملف Excel</h3>' +
      '<p>بيقرأ <b>ملف الكنترول</b> اللي بتشتغل عليه (xlsb أو xlsm أو xlsx): بيانات المدرسة والإدارة وأسماء المدير ورئيس الكنترول، وجدول التلاميذ بأرقام جلوسهم — أو <b>نموذج كل الصفوف</b> (ورقة لكل صف). تقدر تختار أكتر من ملف مرة واحدة، وكل ملف بيتسجل في صفه.</p>' +
      '<p class="muted">مفيش أي كتابة قبل ما تشوف المراجعة وتوافق، وفيه تراجع بعد الاستيراد.</p>' +
      '<div class="toolbar"><button type="button" data-act="tplAll">تحميل نموذج كل الصفوف (xlsx)</button></div>' +
      '<input type="file" id="impAllFile" accept=".xlsx,.xlsm,.xlsb" multiple>' +
      '<div id="impAllRes" class="muted"></div>');
    $("#impAllFile", dlg).onchange = function (e) {
      var files = Array.prototype.slice.call(e.target.files || []);
      var out = $("#impAllRes", dlg);
      if (!files.length) return;
      if (!window.XLSX) { out.textContent = "مكتبة Excel لم تُحمَّل."; return; }
      var bad = files.filter(function (f) { return !/\.(xlsx|xlsm|xlsb)$/i.test(f.name); });
      if (bad.length) { out.textContent = "الملفات لازم تكون بصيغة xlsx أو xlsm أو xlsb: " + bad.map(function (f) { return f.name; }).join(" - "); return; }
      out.className = "muted";
      var plan = { school: {}, stage: "", sheets: [], skipped: [], errs: [], warns: [] };
      var i = 0;
      function step() {
        if (i >= files.length) { bkConsolidate(plan); show(plan); return; }
        var f = files[i];
        out.textContent = "جاري قراءة " + f.name + (files.length > 1 ? " (" + (i + 1) + " من " + files.length + ")" : "") + "...";
        var fr = new FileReader();
        fr.onload = function () {
          setTimeout(function () {
            try { bkMerge(plan, bkReadFile(new Uint8Array(fr.result), f.name)); }
            catch (err) { plan.errs.push(f.name + ": تعذر قراءة الملف (" + (err && err.message ? err.message : "ملف غير سليم") + ")"); }
            i++; step();
          }, 20);
        };
        fr.readAsArrayBuffer(f);
      }
      function show(plan) {
        var tot = plan.sheets.reduce(function (a, x) { return a + x.students.length; }, 0);
        out.className = "";
        if (!plan.sheets.length) {
          out.innerHTML = bkReport(plan) + '<p class="warnbox">مفيش جدول تلاميذ اتقرأ من الملف. لو البيانات في ورقة تانية، ابعت الملف ونشوفها.</p>';
          return;
        }
        var h = bkReport(plan);
        var noGrade = plan.sheets.filter(function (x) { return !x.grade; });
        if (!db.settings.stage || plan.sheets.length === 1) {
          var stageSel = db.settings.stage ? "" : '<label>المرحلة الدراسية<select id="bkStageSel">' + Object.keys(A.STAGES).map(function (k) { return '<option value="' + k + '"' + ((plan.stage || "") === k ? " selected" : "") + ">" + esc(A.STAGES[k].name) + "</option>"; }).join("") + "</select></label>";
          var gnames = db.settings.stage ? db.grades.map(function (g) { return g.name; }) : (A.STAGES[plan.stage || "primary"] || { grades: [] }).grades;
          var cur = plan.sheets[0].grade || (A.curGrade() ? A.curGrade().name : "");
          var gradeSel = plan.sheets.length === 1 ? '<label>الصف اللي هيتسجل فيه الطلاب<select id="bkGradeSel">' + gnames.map(function (n) { return '<option value="' + esc(n) + '"' + (n === cur ? " selected" : "") + ">" + esc(n) + "</option>"; }).join("") + "</select></label>" : "";
          h += '<div class="card"><h3>الصف</h3>' + (plan.sheets.length === 1 ? '<p class="muted">' + (plan.sheets[0].grade ? "الصف اللي اتقرأ من الملف: " + esc(plan.sheets[0].grade) + ". راجعه وعدّله لو مش صح." : "الملف مش مكتوب فيه اسم الصف — اختر الصف اللي الطلاب يتسجلوا فيه.") + "</p>" : "") + stageSel + gradeSel + "</div>";
        }
        if (noGrade.length && plan.sheets.length > 1) h += '<div class="warnbox">أوراق من غير صف واضح: ' + noGrade.map(function (x) { return esc(x.sheet); }).join(" - ") + " — استوردها لوحدها واختار صفها.</div>";
        out.innerHTML = h + '<div class="actions"><button type="button" class="primary" id="bkDo">تنفيذ الاستيراد (' + A.d(tot) + ' سطر)</button></div>';
        var stSel = $("#bkStageSel", dlg);
        if (stSel) stSel.onchange = function () {
          var gs = $("#bkGradeSel", dlg); if (!gs) return;
          var gl = (A.STAGES[stSel.value] || { grades: [] }).grades;
          gs.innerHTML = gl.map(function (n) { return '<option value="' + esc(n) + '">' + esc(n) + "</option>"; }).join("");
        };
        var btn = $("#bkDo", dlg);
        if (btn) btn.onclick = function () {
          var gSel = $("#bkGradeSel", dlg);
          if (gSel && plan.sheets.length === 1) plan.sheets[0].grade = gSel.value;
          var sSel = $("#bkStageSel", dlg);
          if (sSel && !db.settings.stage) plan.stage = sSel.value;
          plan.sheets = plan.sheets.filter(function (x) { return !!x.grade; });
          if (!plan.sheets.length) { A.toast("اختار الصف الأول"); return; }
          var res = bkApply(plan);
          out.innerHTML = '<p><b>تم: ' + A.d(res.added) + " طالب جديد، و" + A.d(res.updated || 0) + " طالب اتحدّث" + (res.marks ? "، و" + A.d(res.marks) + " درجة اتستوردت" : "") + (res.abs ? "، و" + A.d(res.abs) + " يوم غياب اتسجل" : "") + (res.fields ? "، وتحديث " + A.d(res.fields) + " حقل من بيانات المدرسة" : "") + ".</b></p>" +
            '<div class="wrap"><table><thead><tr><th>الصف</th><th>اتضافوا</th><th>اتحدّثوا</th></tr></thead><tbody>' +
            res.per.map(function (x) { return "<tr><td>" + esc(x.grade) + "</td><td>" + A.d(x.n) + "</td><td>" + A.d(x.u || 0) + "</td></tr>"; }).join("") + "</tbody></table></div>" +
            (plan.errs.length ? '<p class="muted">' + A.d(plan.errs.length) + " سطر مرفوض زي ما ظهر في المراجعة.</p>" : "") +
            '<div class="actions"><button type="button" id="bkUndo">تراجع عن الاستيراد</button><button type="button" class="primary" id="bkClose2">تمام</button></div>' +
            '<p class="muted">التراجع متاح طول ما الشاشة مفتوحة. بعد كده تقدر ترجع من النسخة الاحتياطية.</p>';
          $("#bkUndo", dlg).onclick = function () { H.bulkUndo(); dlg.close(); };
          $("#bkClose2", dlg).onclick = function () { dlg.close(); };
          render();
        };
      }
      step();
    };
  };

  // ---------- seats & committees
  V.seats = function () {
    var g = A.curGrade();
    if (!g) return '<h2 class="ptitle">الجلوس واللجان</h2>' + needGrade("اختر المرحلة الدراسية أولًا.");
    var list = A.studentsOf(g.id);
    var h = '<h2 class="ptitle">أرقام الجلوس والأرقام السرية واللجان - ' + esc(g.name) + '</h2>';
    h += '<p class="note">الترتيب المعتمد للطلاب: البنون أولًا ثم البنات (حسب الرقم القومي أو النوع)، وداخل كل مجموعة بالترتيب الأبجدي. الأرقام تُسلسل بهذا الترتيب من أول رقم تكتبه حتى آخر طالب في الصف (' + list.length + ' طالب).</p>';
    h += '<div class="card"><h3>1) أرقام الجلوس</h3><div class="row"><label>رقم جلوس أول طالب<input id="seatStart" inputmode="numeric" value="' + esc(g.seatStart || "") + '" placeholder="مثال: 1"></label><button class="primary" data-act="genSeats">ترقيم الجلوس بالتسلسل</button><button data-act="clrSeats">مسح أرقام الجلوس</button></div></div>';
    h += '<div class="card"><h3>2) الأرقام السرية</h3><div class="row"><label>الرقم السري لأول طالب<input id="secStart" inputmode="numeric" value="' + esc(g.secretStart || "") + '" placeholder="مثال: 50"></label><button class="primary" data-act="genSecrets">ترقيم سري بالتسلسل</button><button data-act="clrSecrets">مسح الأرقام السرية</button></div></div>';
    h += '<div class="card"><h3>3) اللجان</h3><div class="toolbar"><button data-act="addCom">+ إضافة لجنة يدويًا</button><button data-act="clrCom">إلغاء توزيع هذا الصف</button></div><p class="muted">اكتب رقم اللجنة وعدد الطلاب، والنظام بيوزّع عليك الطلاب اللي لسه من غير لجنة في هذا الصف بنفس ترتيب الكشوف (البنون أولًا ثم البنات، وأبجديًا داخل كل مجموعة): لجنة 1 بعدد 20 تاخد أول 20 طالب، ولجنة 2 تاخد اللي بعدهم، وهكذا. الطالب اللي انت حددت لجنته بنفسك مش بيتغيّر، والعدد اللي كتبته بيفضل زي ما هو. المقر اختياري.</p><p class="muted">رقم اللجنة بيخص الصف: تقدر تستخدم نفس الرقم (لجنة 1) في صف تاني — اللجنة هي القاعة، وطلاب الصفين بيقعدوا فيها مع بعض (2 طلاب على كل ديسك)، وكشف اللجنة في المطبوعات بيطلع بكل طلابها من كل الصفوف.</p>';
    var myComs = db.committees.filter(function (c) { return !c.gradeId || c.gradeId === g.id; });
    h += A.lstBar("committees", { filters: [] });
    h += '<div class="lcount">' + A.d(myComs.length) + " لجنة</div>";
    h += '<div class="wrap"><table><thead><tr><th>رقم اللجنة</th><th>المقر</th><th>عدد الطلاب (المكتوب)</th><th>عدد طلاب هذا الصف</th><th>إجمالي الطلاب</th><th>إجراءات</th></tr></thead><tbody>';
    A.lstApply("committees", myComs, { name: function (c) { return (c.place || "") + " " + (c.no || ""); }, type: function (c) { return 0; } }).forEach(function (c) {
      var mine = list.filter(function (s) { return String(s.committee) === String(c.no); }).length;
      var tot = db.students.filter(function (s) { return String(s.committee) === String(c.no); }).length;
      h += "<tr><td>" + esc(c.no) + "</td><td>" + (c.place ? esc(c.place) : '<span class="muted">—</span>') + "</td><td>" + (c.cnt == null || c.cnt === "" ? '<span class="muted">—</span>' : A.d(c.cnt)) + "</td><td>" + A.d(mine) + "</td><td>" + A.d(tot) + '</td><td><button class="mini" data-act="editCom" data-id="' + c.id + '">تعديل</button><button class="mini del" data-act="delCom" data-id="' + c.id + '">حذف</button></td></tr>';
    });
    h += "</tbody></table></div>" + (myComs.length ? "" : '<p class="empty">لا توجد لجان لهذا الصف بعد.</p>') + "</div>";
    return h;
  };
  function seqNumbers(field, inputId, label, gKey) {
    var g = A.curGrade(), raw = A.ar2en($(inputId).value), start = parseInt(raw, 10);
    if (!/^\d+$/.test(raw)) { A.toast("اكتب " + label + " (رقم صحيح)"); return; }
    var list = A.studentsOf(g.id);
    if (!list.length) { A.toast("لا يوجد طلاب في هذا الصف"); return; }
    var used = {}; db.students.forEach(function (s) { if (s.gradeId !== g.id && s[field]) used[s[field]] = s; });
    var last = start + list.length - 1, w = raw.length;
    for (var n = start; n <= last; n++) if (used[String(n)]) { A.toast("الرقم " + n + " مستخدم في صف آخر (" + used[String(n)].name + "). اختر رقم بداية آخر."); return; }
    if (list.some(function (s) { return s[field]; }) && !A.confirm("سيتم استبدال الأرقام الحالية لهذا الصف. متابعة؟")) return;
    list.forEach(function (s, i) { var v = String(start + i); while (raw[0] === "0" && v.length < w) v = "0" + v; s[field] = v; });
    g[gKey] = raw; A.save(); A.toast("تم الترقيم من " + start + " إلى " + last); render();
  }
  H.genSeats = function () { seqNumbers("seat", "#seatStart", "رقم جلوس أول طالب", "seatStart"); };
  H.clrSeats = function () { if (!A.confirm("مسح أرقام الجلوس لهذا الصف؟")) return; A.studentsOf(A.curGrade().id).forEach(function (s) { s.seat = ""; }); A.save(); render(); };
  H.genSecrets = function () { seqNumbers("secret", "#secStart", "الرقم السري لأول طالب", "secretStart"); };
  H.clrSecrets = function () { if (!A.confirm("مسح الأرقام السرية لهذا الصف؟")) return; A.studentsOf(A.curGrade().id).forEach(function (s) { s.secret = ""; }); A.save(); render(); };
  // رقم اللجنة وعدد الطلاب بأرقام يكتبها هو، والمقر اختياري
  function comFields() { return [{ k: "no", label: "رقم اللجنة", req: 1, digits: 1, inputmode: "numeric" }, { k: "cnt", label: "عدد الطلاب في اللجنة", digits: 1, inputmode: "numeric", ph: "مثال: 25" }, { k: "place", label: "المقر (اختياري، مثال: فصل 1/1)" }]; }
  function comValidate(cur) {
    return function (o) {
      if (!/^\d+$/.test(o.no)) return "رقم اللجنة رقم صحيح";
      if (o.cnt != null && o.cnt !== "" && !/^\d+$/.test(o.cnt)) return "عدد الطلاب لازم يكون رقم صحيح";
      var gid = (cur && cur.gradeId) || (A.curGrade() ? A.curGrade().id : "");
      if (db.committees.some(function (c) { return c !== cur && (!c.gradeId || c.gradeId === gid) && String(c.no) === o.no; })) return "رقم اللجنة مستخدم في هذا الصف";
      return "";
    };
  }
  // توزيع الطلاب على اللجنة بعددها المكتوب: بياخد من الطلاب اللي لسه من غير لجنة بالترتيب الافتراضي
  function assignCom(g, c) {
    var want = c.cnt == null || c.cnt === "" ? 0 : +c.cnt;
    if (!want) return { added: 0, short: 0, want: 0, free: 0 };
    var list = A.studentsOf(g.id);
    var mine = list.filter(function (s) { return String(s.committee) === String(c.no); }).length;
    var need = want - mine;
    var free = list.filter(function (s) { return !s.committee; });
    if (need <= 0) return { added: 0, short: 0, want: want, free: free.length, full: true };
    var take = free.slice(0, need);
    take.forEach(function (s) { s.committee = String(c.no); });
    return { added: take.length, short: need - take.length, want: want, free: free.length };
  }
  function comToast(c, r) {
    if (!r.want) return;
    if (r.full) { A.toast("لجنة " + c.no + ": العدد المكتوب (" + A.d(r.want) + ") متوزع بالفعل"); return; }
    if (r.added && !r.short) { A.toast("لجنة " + c.no + ": اتضاف " + A.d(r.added) + " طالب"); return; }
    if (r.added && r.short) { A.toast("لجنة " + c.no + ": اتضاف " + A.d(r.added) + " طالب بس — مفيش طلاب من غير لجنة كفاية في الصف"); return; }
    A.toast("لجنة " + c.no + ": مفيش طلاب من غير لجنة في الصف");
  }
  H.addCom = function () {
    var g = A.curGrade();
    var next = db.committees.filter(function (c) { return !c.gradeId || c.gradeId === g.id; }).reduce(function (m, c) { return Math.max(m, +c.no || 0); }, 0) + 1;
    A.openForm("إضافة لجنة", comFields(), { no: next }, function (o) {
      var c = { id: A.uid(), gradeId: g.id, no: o.no, cnt: o.cnt === "" || o.cnt == null ? null : +o.cnt, place: o.place };
      db.committees.push(c); db.committees.sort(function (a, b) { return (+a.no || 0) - (+b.no || 0); });
      var r = assignCom(g, c);
      A.save(); render(); comToast(c, r);
    }, comValidate(null));
  };
  H.editCom = function (el) {
    var c = db.committees.filter(function (x) { return x.id === el.dataset.id; })[0];
    var g = A.grade(c.gradeId) || A.curGrade(), oldNo = String(c.no);
    A.openForm("تعديل لجنة", comFields(), c, function (o) {
      var newNo = String(o.no);
      c.no = o.no; c.cnt = o.cnt === "" || o.cnt == null ? null : +o.cnt; c.place = o.place;
      // إعادة الترقيم بتنقل طلاب اللجنة معاها للرقم الجديد، ومبتجيبش طلاب جداد من غير لجنة
      var moved = 0;
      if (newNo !== oldNo) A.studentsOf(g.id).forEach(function (s) { if (String(s.committee) === oldNo) { s.committee = newNo; moved++; } });
      db.committees.sort(function (a, b) { return (+a.no || 0) - (+b.no || 0); });
      var r = assignCom(g, c);
      A.save(); render();
      if (moved) {
        A.toast("لجنة " + newNo + ": اتنقل معاها " + A.d(moved) + " طالب من رقم " + oldNo +
          (r.added ? " واتضاف " + A.d(r.added) + " طالب" : (r.short ? " ومحتاج " + A.d(r.short) + " كمان (مفيش طلاب من غير لجنة)" : "")));
      } else comToast(c, r);
    }, comValidate(c));
  };
  H.delCom = function (el) {
    var c = db.committees.filter(function (x) { return x.id === el.dataset.id; })[0];
    var cg = A.grade(c.gradeId) || A.curGrade();
    if (!A.confirm("حذف اللجنة " + c.no + " من " + cg.name + "؟ طلاب هذا الصف الموزعون عليها سيصبحون بدون لجنة (طلاب الصفوف التانية مش هيتأثروا).")) return;
    A.studentsOf(cg.id).forEach(function (s) { if (String(s.committee) === String(c.no)) s.committee = ""; });
    db.committees = db.committees.filter(function (x) { return x !== c; }); A.save(); render();
  };
  H.clrCom = function () { if (!A.confirm("إلغاء توزيع هذا الصف على اللجان؟")) return; A.studentsOf(A.curGrade().id).forEach(function (s) { s.committee = ""; }); A.save(); render(); };

  // ---------- marks entry
  V.marks = function () {
    var g = A.curGrade(), term = db.ui.term;
    if (!g) return '<h2 class="ptitle">رصد الدرجات</h2>' + needGrade("اختر المرحلة الدراسية أولًا.");
    if (term === "yr") return '<h2 class="ptitle">رصد الدرجات</h2><div class="card warn">المجموع السنوي يُحسب تلقائيًا من الفصلين. اختر الفصل الدراسي الأول أو الثاني أو الدور الثاني من القائمة العلوية للرصد، أو افتح "النتيجة والإحصاء" لرؤية المجموع السنوي.</div>';
    var subs = A.subjectsOf(g.id);
    if (!subs.length) return '<h2 class="ptitle">رصد الدرجات</h2>' + needGrade("لا توجد مواد لهذا الصف.");
    var mode = db.ui.mode, isR2 = term === "r2";
    var mbase = A.studentsOf(g.id).filter(function (s) { return !isR2 || A.calc(s, "yr").result === "دور ثان"; });
    var list = A.lstApply("marks", mbase, { name: function (x) { return x.name; }, type: A.stuType, get: function (x, k) { return x[k]; } });
    var h = '<h2 class="ptitle">رصد الدرجات - ' + esc(g.name) + " - " + A.TERMS[term] + "</h2>";
    h += '<div class="toolbar"><div class="seg"><button data-act="mode" data-m="a" class="' + (mode === "a" ? "on" : "") + '">التقييمات</button><button data-act="mode" data-m="w" class="' + (mode === "w" ? "on" : "") + '">الامتحانات التحريرية</button></div><button data-act="mundo"' + (A.canUndo() ? "" : " disabled") + '>↶ تراجع</button><button data-act="mredo"' + (A.canRedo() ? "" : " disabled") + '>↷ إعادة</button><button data-act="clrMarks">مسح درجات هذا الوضع</button><button data-act="expMarksX">تصدير الدرجات Excel</button><button data-act="impMarksX">استيراد الدرجات Excel</button><button data-act="tplMarksX">نموذج فارغ للدرجات (xlsx)</button><button data-act="pdfMarks">تصدير PDF</button><button data-act="printMarks">طباعة كشف الرصد</button></div>';
    h += A.lstBar("marks", { filters: stuFilters(g, mbase) });
    h += '<div class="lcount">' + A.d(list.length) + ' طالب. اكتب "غ" للغائب في المادة. الفاصلة العشرية مقبولة.</div>';
    h += '<p class="note">الدرجات المستوردة من ملف الكنترول بتتسجل درجة كلية للمادة (خانة مظللة). لو كتبت تقييم أو تحريري بنفسك، الحساب يمشي بالتفصيل.</p>';
    if (isR2) h += '<p class="note">الدور الثاني: يظهر فقط طلاب الدور الثاني، وتُرصد درجتهم في المواد التي رسبوا فيها فقط (الدرجة الكلية للمادة).</p>';
    h += '<div class="wrap tall"><table class="marks" id="mtbl" data-term="' + term + '" data-mode="' + mode + '"><thead><tr><th rowspan="2">م</th><th rowspan="2">الاسم</th><th rowspan="2">الجلوس</th><th rowspan="2">الفصل</th><th rowspan="2">غياب ف1</th><th rowspan="2">غياب ف2</th><th rowspan="2">الحضور</th>';
    if (!isR2) h += '<th rowspan="2">المجموع</th><th rowspan="2">%</th><th rowspan="2">التقدير</th>';
    h += '<th rowspan="2">النتيجة</th>';
    subs.forEach(function (s) { h += '<th>' + esc(s.name) + "</th>"; });
    h += "</tr><tr>";
    subs.forEach(function (s) { h += '<th class="mx">' + (isR2 ? s.a + s.w : (mode === "a" ? s.a : s.w)) + "</th>"; });
    h += "</tr></thead><tbody>";
    list.forEach(function (st, i) { h += markRow(st, subs, i, term, mode); });
    h += "</tbody></table></div>";
    if (!list.length) h += '<p class="empty">لا يوجد طلاب' + (isR2 ? " في الدور الثاني" : "") + ".</p>";
    return h;
  };
  function markRow(st, subs, i, term, mode) {
    var isR2 = term === "r2", c = A.calc(st, term), failIds = {};
    c.fails.forEach(function (s) { failIds[s.id] = 1; });
    var at = A.att(st);
    var h = '<tr data-sid="' + st.id + '"><td>' + A.d(i + 1) + "</td><td>" + esc(st.name) + "</td><td>" + A.d(st.seat) + "</td><td>" + esc(st.cls) + "</td>" +
      '<td class="ab"><input class="abi" data-ab="1" inputmode="numeric" value="' + (st.abs1 == null ? "" : esc(st.abs1)) + '"></td><td class="ab"><input class="abi" data-ab="2" inputmode="numeric" value="' + (st.abs2 == null ? "" : esc(st.abs2)) + '"></td>' +
      '<td class="attc' + (at.fail ? " bad" : (at.recorded ? "" : " na")) + '">' + (!at.recorded ? "—" : A.d(at.pct) + "%") + "</td>";
    if (!isR2) h += '<td class="tot">' + A.d(c.total) + '</td><td class="pct">' + A.d(c.pct) + '</td><td class="gr">' + esc(c.grade) + "</td>";
    h += '<td class="res ' + resClass(c.result) + '">' + esc(c.result) + "</td>";
    var yr = isR2 ? A.calc(st, "yr") : null, yrFail = {};
    if (yr) yr.fails.forEach(function (s) { yrFail[s.id] = 1; });
    subs.forEach(function (s) {
      var field = isR2 ? "w" : mode, max = isR2 ? s.a + s.w : (mode === "a" ? s.a : s.w);
      var m = A.getMark(term, st.id, s.id), v = m[field];
      // درجة كلية مستوردة من ملف الكنترول (من غير تفصيل تقييم/تحريري) بتظهر في الخانة
      var totv = ((v == null || v === "") && m.t != null) ? m.t : null;
      var shown = totv != null ? totv : v;
      var dis = max <= 0 || (isR2 && !yrFail[s.id]);
      h += '<td class="' + (dis ? "dis" : "") + '"><input class="mi' + (totv != null ? " totm" : "") + '" data-sub="' + s.id + '" data-max="' + max + '" value="' + (shown == null ? "" : esc(shown)) + '"' + (totv != null ? ' title="درجة كلية مستوردة من ملف الكنترول"' : "") + (dis ? " disabled" : "") + ' inputmode="decimal"></td>';
    });
    h += "</tr>";
    return h;
  }
  function resClass(r) { return r === "ناجح" ? "ok" : (r === "راسب" || r === "برنامج علاجي" || r === "راسب بسبب نسبة الحضور" || r === "غايب") ? "bad" : r === "دور ثان" ? "mid" : ""; }
  V.marks_after = function () {
    var tbl = $("#mtbl"); if (!tbl) return;
    tbl.addEventListener("change", function (e) {
      var inp = e.target;
      if (inp.classList.contains("abi")) {
        var tr0 = inp.closest("tr"), st0 = A.student(tr0.dataset.sid), f0 = inp.dataset.ab === "1" ? "abs1" : "abs2";
        var v0 = A.num(inp.value), days = A.att(st0).days;
        if (v0 === undefined || (typeof v0 === "number" && (v0 < 0 || (days && v0 > days)))) {
          inp.classList.add("badv"); A.toast("عدد أيام غياب صحيح" + (days ? " (من صفر إلى " + days + ")" : ""));
          inp.value = st0[f0] == null ? "" : st0[f0]; setTimeout(function () { inp.classList.remove("badv"); }, 1200); return;
        }
        st0[f0] = v0; A.save(true); db.ui.dirty++;
        var at0 = A.att(st0), c0 = A.calc(st0, tbl.dataset.term);
        var ac0 = tr0.querySelector(".attc"); ac0.textContent = at0.pct == null ? "-" : A.d(at0.pct) + "%"; ac0.className = "attc" + (at0.fail ? " bad" : (at0.recorded ? "" : " na"));
        var rc0 = tr0.querySelector(".res"); rc0.textContent = c0.result; rc0.className = "res " + resClass(c0.result);
        return;
      }
      if (!inp.classList.contains("mi")) return;
      if (tbl.dataset.term !== db.ui.term || tbl.dataset.mode !== db.ui.mode) return;
      var tr = inp.closest("tr"), st = A.student(tr.dataset.sid), term = db.ui.term, field = term === "r2" ? "w" : db.ui.mode;
      var v = A.num(inp.value), max = +inp.dataset.max;
      if (v === undefined || (typeof v === "number" && v > max)) {
        inp.classList.add("badv"); A.toast(v === undefined ? "قيمة غير صحيحة" : "الدرجة أكبر من النهاية العظمى (" + max + ")");
        var cur = A.getMark(term, st.id, inp.dataset.sub)[field]; inp.value = cur == null ? "" : cur; setTimeout(function () { inp.classList.remove("badv"); }, 1200); return;
      }
      A.snap(); A.setMark(term, st.id, inp.dataset.sub, field, v);
      // لو كانت الدرجة الكلية مستوردة، أول ما تكتب تقييم أو تحريري بنفسك بنمشي بالتفصيل
      A.setMark(term, st.id, inp.dataset.sub, "t", null);
      inp.classList.remove("totm"); inp.removeAttribute("title");
      A.save(true); db.ui.dirty++;
      inp.value = v == null ? "" : v;
      var c = A.calc(st, term);
      if (term !== "r2") { tr.querySelector(".tot").textContent = c.total; tr.querySelector(".pct").textContent = c.pct; tr.querySelector(".gr").textContent = c.grade; }
      var rc = tr.querySelector(".res"); rc.textContent = c.result; rc.className = "res " + resClass(c.result);
      var u = document.querySelector('[data-act="mundo"]'); if (u) u.disabled = false;
    });
    tbl.addEventListener("keydown", function (e) {
      var inp = e.target; if (!inp.classList.contains("mi")) return;
      var k = e.key; if (k !== "Enter" && k !== "ArrowDown" && k !== "ArrowUp") return;
      e.preventDefault();
      var rows = A.$$("tbody tr", tbl), tr = inp.closest("tr"), idx = rows.indexOf(tr), col = Array.prototype.indexOf.call(tr.children, inp.parentNode);
      var j = idx + (k === "ArrowUp" ? -1 : 1), t;
      while (rows[j]) { t = rows[j].children[col].querySelector("input:not(:disabled)"); if (t) { t.focus(); t.select(); return; } j += (k === "ArrowUp" ? -1 : 1); }
    });
    tbl.addEventListener("focusin", function (e) { if (e.target.classList.contains("mi")) e.target.select(); });
  };
  // ---- درجات: تصدير واستيراد إكسل (كل مادة بعمودين: تقييم وتحريري)
  function markCols(g, term) {
    var subs = A.subjectsOf(g.id), cols = [
      { h: "م", k: "_i", w: 5, sys: 1 },
      { h: "كود الطالب", k: "code", w: 13 },
      { h: "اسم التلميذ", k: "name", w: 30 },
      { h: "رقم الجلوس", k: "seat", w: 11 }
    ];
    subs.forEach(function (s) {
      if (term === "r2") cols.push({ h: s.name, k: "w:" + s.id, sub: s, field: "w", lbl: "الدرجة", max: s.a + s.w, w: 15 });
      else {
        cols.push({ h: s.name + " - تقييم", k: "a:" + s.id, sub: s, field: "a", lbl: "تقييم", max: s.a, w: 15 });
        cols.push({ h: s.name + " - تحريري", k: "w:" + s.id, sub: s, field: "w", lbl: "تحريري", max: s.w, w: 15 });
      }
    });
    return cols;
  }
  function markBook(g, term, withData) {
    var cols = markCols(g, term), last = A.colName(cols.length - 1);
    var title = "رصد الدرجات - " + g.name + " - " + A.TERMS[term] + (term === "r2" ? "" : " - التقييمات والتحريري");
    var rows = [[{ v: title, s: "title" }], cols.map(function (c) { return { v: c.h, s: "h" }; })];
    var list = A.studentsOf(g.id).filter(function (s) { return term !== "r2" || A.calc(s, "yr").result === "دور ثان"; });
    list.forEach(function (st, i) {
      var r = [{ v: i + 1, s: "n" }, { v: st.code || "", s: "t" }, { v: st.name, s: "tx" }, { v: st.seat || "", s: "t" }];
      cols.slice(4).forEach(function (c) {
        if (!withData) { r.push({ v: "", s: "n" }); return; }
        var m = A.getMark(term, st.id, c.sub.id), v = m[c.field];
        if (v == null || v === "") r.push({ v: "", s: "n" });
        else if (v === "غ") r.push({ v: "غ", s: "t" });
        else r.push({ v: +v, s: "n" });
      });
      rows.push(r);
    });
    return { name: "الدرجات", cols: cols.map(function (c) { return c.w; }), rows: rows, h: { 0: 26, 1: 42 }, merges: ["A1:" + last + "1"], freeze: 2, filterRow: 2, printTitles: 2, landscape: true, header: "", footer: "صفحة &P من &N" };
  }
  function markTermOk() {
    if (db.ui.term === "yr") { A.toast("اختر الفصل الدراسي الأول أو الثاني أو الدور الثاني أولًا"); return false; }
    if (!A.subjectsOf(A.curGrade().id).length) { A.toast("لا توجد مواد لهذا الصف"); return false; }
    return true;
  }
  H.expMarksX = function () {
    if (!markTermOk()) return;
    var g = A.curGrade(), term = db.ui.term;
    A.xlsxDownload("marks-" + g.name + "-" + term + ".xlsx", { sheets: [markBook(g, term, true)] });
  };
  H.tplMarksX = function () {
    if (!markTermOk()) return;
    var g = A.curGrade(), term = db.ui.term;
    A.xlsxDownload("marks-template-" + g.name + "-" + term + ".xlsx", { sheets: [markBook(g, term, false)] });
  };
  // ---- استيراد الدرجات: حماية كاملة — قراءة الصف والفصل من الملف، فحص كل سطر، ومراجعة قبل أي كتابة
  // الفصل كما هو مكتوب في الملف (عنوان الورقة أو اسمها أو اسم الملف)
  function impTermOf(text) {
    var n = A.nameKey(text), hit = null, best = 0;
    Object.keys(A.TERMS).forEach(function (k) {
      var lab = A.nameKey(A.TERMS[k]);
      if (lab && n.indexOf(lab) >= 0 && lab.length > best) { best = lab.length; hit = k; }
    });
    return hit;
  }
  function impGradeOf(text) {
    var n = A.nameKey(text), hit = null, best = 0;
    db.grades.forEach(function (gr) {
      var gn = A.nameKey(gr.name);
      if (gn && n.indexOf(gn) >= 0 && gn.length > best) { best = gn.length; hit = gr; }
    });
    return hit;
  }
  function impPush(m, k, s) { if (k) (m[k] = m[k] || []).push(s); }

  // يقرأ الملف ويبني خطة كتابة كاملة من غير ما يكتب أي حاجة
  function impMarksPlan(rows, hdr, head, g, term, cols) {
    var nz = function (x) { return A.normHdr(x).replace(/[-–—_()]/g, ""); };
    var byHdr = {}, subjCols = [], foreign = [], iCode = -1, iName = -1, iSeat = -1;
    var subsAll = A.subjectsOf(g.id);
    cols.forEach(function (c) { if (c.sub) byHdr[nz(c.h)] = c; });
    head.forEach(function (t, i) {
      var n = nz(t); if (!n) return;
      if (byHdr[n]) { subjCols.push({ i: i, c: byHdr[n] }); return; }
      if (n === nz("كود الطالب") || n === nz("الكود")) iCode = i;
      else if (n === nz("اسم التلميذ") || n === nz("الاسم")) iName = i;
      else if (n === nz("رقم الجلوس")) iSeat = i;
      else if (/تقييم|تحريري/.test(n) || subsAll.some(function (s) { return n.indexOf(nz(s.name)) === 0; })) foreign.push(String(t).replace(/\s+/g, " "));
    });
    var list = A.studentsOf(g.id), byCode = {}, bySeat = {}, byName = {};
    list.forEach(function (s) { impPush(byCode, String(s.code || "").trim(), s); impPush(bySeat, String(s.seat || "").trim(), s); impPush(byName, A.nameKey(s.name), s); });
    var errs = [], plan = [], cells = 0, seen = {}, empty = 0;
    rows.slice(hdr + 1).forEach(function (c, k) {
      var ln = hdr + 2 + k;
      var code = iCode >= 0 ? String(c[iCode] == null ? "" : c[iCode]).trim() : "";
      var seat = iSeat >= 0 ? String(c[iSeat] == null ? "" : c[iSeat]).trim() : "";
      var nmRaw = iName >= 0 ? String(c[iName] == null ? "" : c[iName]).trim() : "";
      var nm = A.nameKey(nmRaw);
      var any = !!(code || seat || nm), bad = [];
      subjCols.forEach(function (x) { if (String(c[x.i] == null ? "" : c[x.i]).trim() !== "") any = true; });
      if (!any) { empty++; return; }
      // ١) الطالب: الكود ورقم الجلوس والاسم لازم يشيروا لنفس الطالب
      var cands = [], amb = [];
      function pick(map, v, lbl) {
        var h = map[v] || [];
        if (!h.length) bad.push(lbl + " " + v + " مش موجود في " + g.name);
        else if (h.length > 1) bad.push(lbl + " " + v + " متكرر لأكتر من طالب في " + g.name);
        else cands.push(h[0]);
      }
      if (code) pick(byCode, code, "الكود");
      if (seat) pick(bySeat, seat, "رقم الجلوس");
      if (nm) {
        var hn = byName[nm] || [];
        if (!hn.length) bad.push("الاسم «" + nmRaw + "» مش موجود في " + g.name);
        else if (hn.length === 1) cands.push(hn[0]);
        else amb = hn;
      }
      var st = null, uniq = [];
      cands.forEach(function (s) { if (uniq.indexOf(s) < 0) uniq.push(s); });
      // الاسم المتكرر مسموح بس لو الكود/رقم الجلوس حدّد نفس الطالب، وإلا السطر مرفوض
      if (amb.length && !(uniq.length === 1 && amb.indexOf(uniq[0]) >= 0)) {
        bad.push(uniq.length
          ? "الاسم «" + nmRaw + "» متكرر ومش متوافق مع الكود/رقم الجلوس اللي في السطر"
          : "الاسم «" + nmRaw + "» مطابق لأكتر من طالب (" + A.d(amb.length) + ") — اكتب الكود أو رقم الجلوس عشان يتحدد");
      }
      if (!uniq.length && !bad.length) bad.push("مفيش اسم ولا كود ولا رقم جلوس يحدد الطالب");
      if (uniq.length > 1) bad.push("بيانات السطر بتشير لأكتر من طالب: " + uniq.map(function (s) { return s.name; }).join(" و ") + " — اتصلّح السطر قبل الاستيراد");
      if (!bad.length) st = uniq[0];
      // ٢) نفس الطالب في أكتر من سطر
      if (st && seen[st.id]) { bad.push("الطالب " + st.name + " مكرر في الملف (شوف سطر " + A.d(seen[st.id]) + ")"); st = null; }
      // ٣) الدرجات: خانة واحدة غلط ترفض السطر كله
      var sets = [];
      if (!bad.length) subjCols.forEach(function (x) {
        var raw = c[x.i] == null ? "" : String(c[x.i]).trim();
        if (raw === "") return;
        if (raw === "غ" || raw === "غائب") { sets.push({ sub: x.c.sub, field: x.c.field, val: "غ" }); return; }
        var v = A.num(A.ar2en(raw));
        if (typeof v !== "number" || isNaN(v) || v < 0 || v > x.c.max) {
          bad.push(x.c.sub.name + " " + x.c.lbl + " لازم من " + A.d(0) + " إلى " + A.d(x.c.max) + " (المكتوب: " + raw + ")");
          return;
        }
        sets.push({ sub: x.c.sub, field: x.c.field, val: v });
      });
      if (bad.length) { errs.push({ ln: ln, name: nmRaw, why: bad }); return; }
      if (!sets.length) return;
      seen[st.id] = ln;
      plan.push({ st: st, ln: ln, sets: sets });
      cells += sets.length;
    });
    var subCount = [];
    subjCols.forEach(function (x) { if (subCount.indexOf(x.c.sub.id) < 0) subCount.push(x.c.sub.id); });
    return { subjCols: subjCols, subCount: subCount.length, foreign: foreign, errs: errs, plan: plan, cells: cells, empty: empty };
  }

  H.impMarksX = function () {
    if (!markTermOk()) return;
    var g = A.curGrade(), term = db.ui.term, cols = markCols(g, term);
    var dlg = A.modal('<h3>استيراد درجات من إكسل</h3><p>يُقرأ سطر العناوين تلقائيًا. نفس الملف اللي بيطلع من «تصدير الدرجات Excel» بيتستورد زي ما هو. كل مادة بعمودين: «اسم المادة - تقييم» و«اسم المادة - تحريري» (أو عمود واحد في الدور الثاني).</p>' +
      '<p class="muted">الأمان: التطبيق يقرأ الصف والفصل من الملف نفسه ويرفض الملف لو مختلفين عن اللي على الشاشة. الخانة الفاضية معناها «سيب الدرجة زي ما هي»، و«غ» معناها غائب. أي سطر فيه درجة أكبر من نهاية العمود، أو بيانات طالب متضاربة، أو اسم مطابق لأكتر من طالب، يُرفض كله ويظهر رقمه. مفيش أي حاجة بتتكتب قبل ما تراجع الأرقام وتأكد.</p>' +
      '<input type="file" id="impMarksFile" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"><div id="impMarksRes" class="muted"></div>');
    $("#impMarksFile", dlg).onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      var out = $("#impMarksRes", dlg);
      if (!window.XLSX) { out.textContent = "مكتبة Excel لم تُحمَّل."; return; }
      if (!/\.xlsx$/i.test(f.name)) { out.textContent = "الملف لازم يكون بصيغة xlsx."; return; }
      var r = new FileReader();
      r.onload = function () {
        var rows, shName = "";
        try {
          var wb = XLSX.read(new Uint8Array(r.result), { type: "array" });
          shName = wb.SheetNames.filter(function (n) { return /^الدرجات/.test(n); })[0] || wb.SheetNames[0];
          rows = XLSX.utils.sheet_to_json(wb.Sheets[shName], { header: 1, raw: true, defval: "" });
        } catch (err) { out.textContent = "تعذر قراءة الملف. تأكد أنه ملف xlsx سليم."; return; }
        var NH = A.normHdr("اسم التلميذ"), hdr = -1, head = [];
        for (var ri = 0; ri < Math.min(rows.length, 12); ri++) {
          var rr = (rows[ri] || []).map(A.normHdr);
          if (rr.indexOf(NH) >= 0) { hdr = ri; head = (rows[ri] || []); break; }
        }
        if (hdr < 0) { out.textContent = "لم يُعثر على سطر العناوين (عمود «اسم التلميذ»). نزّل النموذج واستخدم نفس العناوين."; return; }
        // عنوان الملف: أول خانة فيها كلام فوق سطر العناوين + اسم الورقة
        var title = "";
        for (var ti = 0; ti < hdr && !title; ti++) {
          var tr = rows[ti] || [];
          for (var tj = 0; tj < tr.length; tj++) { var tv = String(tr[tj] == null ? "" : tr[tj]).trim(); if (tv) { title = tv; break; } }
        }
        var metaTxt = title + " " + shName;
        var fGrade = impGradeOf(metaTxt), fTerm = impTermOf(metaTxt);
        var metaFrom = title ? "عنوان الملف: «" + title + "»" : "مفيش عنوان في الملف";
        var need = [], block = [];
        if (fTerm && fTerm !== term) block.push("الملف بيقول <b>" + esc(A.TERMS[fTerm]) + "</b> والشاشة عليها <b>" + esc(A.TERMS[term]) + "</b>");
        if (fGrade && fGrade.id !== g.id) block.push("الملف بيقول <b>" + esc(fGrade.name) + "</b> والشاشة عليها <b>" + esc(g.name) + "</b>");
        if (block.length) {
          out.className = "";
          out.innerHTML = '<div class="card warn"><p><b>الملف مرفوض — مفيش أي درجة اتكتبت.</b></p><p>' + block.join("، و") + '.</p>' +
            '<p class="muted">' + esc(metaFrom) + ' (ورقة «' + esc(shName) + '»). غيّر الصف أو الفصل من الشريط العلوي ليطابق الملف، وبعدها استورد تاني. أو نزّل نموذج الاستيراد للفصل الحالي واملأه.</p></div>';
          return;
        }
        if (!fTerm || !fGrade) need.push(!fTerm && !fGrade ? "الصف والفصل" : (!fTerm ? "الفصل الدراسي" : "الصف"));
        var P = impMarksPlan(rows, hdr, head, g, term, cols);
        if (!P.subjCols.length) { out.textContent = "لم يوجد أي عمود درجات يخص مواد هذا الصف."; return; }
        var h = '<div class="card"><p><b>المراجعة قبل الكتابة</b> — مفيش حاجة اتكتبت لسه.</p>' +
          '<p>هيتكتب في: <b>' + esc(g.name) + "</b> — <b>" + esc(A.TERMS[term]) + "</b>، عدد المواد: <b>" + A.d(P.subCount) + "</b>، عدد الطلاب: <b>" + A.d(P.plan.length) + "</b>، عدد الخانات: <b>" + A.d(P.cells) + "</b>.</p>" +
          '<p class="muted">' + esc(metaFrom) + ' — ورقة «' + esc(shName) + '».' +
          (P.foreign.length ? " أعمدة اتجاهلت (مش من مواد " + esc(g.name) + "): " + esc(P.foreign.slice(0, 8).join("، ")) + "." : "") +
          (P.empty ? " سطور فاضية اتجاهلت: " + A.d(P.empty) + "." : "") + "</p></div>";
        if (P.errs.length) {
          h += '<div class="card warn"><p><b>' + A.d(P.errs.length) + " سطر مرفوض</b> (مفيش أي خانة منهم هتتكتب):</p><ul class=\"errs\">" +
            P.errs.slice(0, 40).map(function (x) { return "<li>سطر " + A.d(x.ln) + (x.name ? " (" + esc(x.name) + ")" : "") + ": " + esc(x.why.join(" / ")) + "</li>"; }).join("") +
            "</ul>" + (P.errs.length > 40 ? '<p class="muted">و' + A.d(P.errs.length - 40) + " سطر كمان.</p>" : "") + "</div>";
        }
        if (!P.plan.length) { h += '<p class="muted">مفيش أي سطر صالح للكتابة.</p>'; out.className = ""; out.innerHTML = h; return; }
        var btn = "اكتب " + A.d(P.cells) + " خانة في " + esc(g.name) + " — " + esc(A.TERMS[term]);
        h += '<div class="card"><p>' + (need.length
          ? '<b class="warn">الملف مش فيه بيانات موثوقة للـ' + esc(need.join(" و")) + '.</b> راجع إن الأرقام دي بتاعة <b>' + esc(g.name) + " — " + esc(A.TERMS[term]) + "</b> قبل ما تأكد:"
          : 'الملف مطابق للصف والفصل اللي على الشاشة.') + "</p>" +
          (need.length ? '<p><label><input type="checkbox" id="impOk"> أؤكد إن الدرجات دي تخص <b>' + esc(g.name) + " — " + esc(A.TERMS[term]) + "</b></label></p>" : "") +
          '<div class="toolbar"><button type="button" class="primary" id="impGo"' + (need.length ? " disabled" : "") + ">" + btn + "</button></div></div>";
        out.className = "";
        out.innerHTML = h;
        var ok = $("#impOk", dlg), go = $("#impGo", dlg);
        if (ok) ok.onchange = function () { go.disabled = !ok.checked; };
        go.onclick = function () {
          A.snap();
          P.plan.forEach(function (p) { p.sets.forEach(function (s) { A.setMark(term, p.st.id, s.sub.id, s.field, s.val); }); });
          A.save();
          out.innerHTML = '<div class="card"><p><b>تم:</b> اتكتبت ' + A.d(P.cells) + " خانة لـ " + A.d(P.plan.length) + " طالب في " + esc(g.name) + " — " + esc(A.TERMS[term]) + "." +
            (P.errs.length ? " و" + A.d(P.errs.length) + " سطر مرفوض زي ما هو فوق." : "") + ' يمكنك التراجع بزر «↶ تراجع» في شاشة الرصد.</p></div>';
          render();
        };
      };
      r.readAsArrayBuffer(f);
    };
  };
  H.mode = function (el) { db.ui.mode = el.dataset.m; A.save(true); render(); };
  H.mundo = function () { if (A.undo()) render(); };
  H.mredo = function () { if (A.redo()) render(); };
  H.clrMarks = function () {
    var g = A.curGrade(), term = db.ui.term, field = term === "r2" ? "w" : db.ui.mode;
    if (!A.confirm("مسح درجات " + (term === "r2" ? "الدور الثاني" : field === "a" ? "التقييمات" : "الامتحانات التحريرية") + " لـ " + g.name + " في " + A.TERMS[term] + "؟ يمكنك التراجع بزر تراجع.")) return;
    A.snap();
    A.studentsOf(g.id).forEach(function (s) { A.subjectsOf(g.id).forEach(function (sub) { A.setMark(term, s.id, sub.id, field, null); }); });
    A.save(); render();
  };

  // ---------- results
  V.results = function () {
    var g = A.curGrade(), term = db.ui.term;
    if (!g) return '<h2 class="ptitle">النتيجة والإحصاء</h2>' + needGrade("اختر المرحلة الدراسية أولًا.");
    var list = A.studentsOf(g.id), subs = A.subjectsOf(g.id), ranks = term === "r2" ? {} : A.ranks(g.id, term);
    var rows = list.map(function (s) { return { s: s, c: A.calc(s, term) }; });
    if (term === "r2") rows = rows.filter(function (x) { return !x.c.na; });
    var scls = state.rs || "";
    var cRows = scls ? rows.filter(function (x) { return x.s.cls === scls; }) : rows;
    var cnt = { "ناجح": 0, "دور ثان": 0, "راسب": 0, "برنامج علاجي": 0, "راسب بسبب نسبة الحضور": 0, "غايب": 0, "غير مكتمل": 0 };
    cRows.forEach(function (x) { cnt[x.c.result] = (cnt[x.c.result] || 0) + 1; });
    cnt["برنامج علاجي"] = cRows.filter(function (x) { return A.remedial(x.s, term, subs); }).length;
    var done = cRows.filter(function (x) { return x.c.complete; });
    var tots = done.map(function (x) { return x.c.pct; });
    var avg = tots.length ? A.r1(tots.reduce(function (a, b) { return a + b; }, 0) / tots.length) : 0;
    var h = '<h2 class="ptitle">النتيجة والإحصاء - ' + esc(g.name) + " - " + A.TERMS[term] + "</h2>";
    h += '<div class="toolbar"><button data-act="expRes">تصدير النتيجة Excel</button><button data-act="pdfRes">تصدير PDF</button><a class="btn" href="#print">المطبوعات</a></div>';
    h += '<div class="card"><div class="toolbar"><h3 style="margin:0">إحصاء ' + (term === "t1" ? "الفصل الدراسي الأول" : A.TERMS[term]) + '</h3><label>الفصل <select id="rs">' + opt(classesOf(g.id), scls, "كل الفصول") + '</select></label><a class="btn" href="#print">طباعة الإحصاء</a></div>';
    h += '<div class="wrap">' + A.statHtml(g, term, scls) + '</div>';
    h += '<p class="note">حاضرون = المقيّدون ناقص من غاب في كل المواد: المادة تُحسب غياب بس لو كل مكوناتها «غ»، وأي درجة رقمية في مادة تعني إنه حاضر فيها. الطالب اللي فيه أي خانة فاضية في رصده يُحسب «غير مكتمل» ومش غايب، ومش بيدخل في الغائبين ولا في البرنامج العلاجي. له برنامج علاجي = الطالب اللي شايل مادة أو أكتر، أو نسبة حضوره أقل من الحد الأدنى، أو غايب في مادة أو أكتر (نفس القاعدة في العمود وفي سطر العدّ تحت الجدول). النسبة = ناجحون ÷ حاضرون. نسبة الحضور تُحسب على الفصلين مع بعض (أيام الحضور ÷ أيام الدراسة في الفصلين).</p>';
    h += '<p class="muted">ناجح: ' + A.d(cnt["ناجح"] || 0) + ' — دور ثانٍ: ' + A.d(cnt["دور ثان"] || 0) + ' — له برنامج علاجي: ' + A.d(cnt["برنامج علاجي"] || 0) + ' — راسب: ' + A.d(cnt["راسب"] || 0) + ' — راسب بسبب نسبة الحضور: ' + A.d(cnt["راسب بسبب نسبة الحضور"] || 0) + ' — غايب: ' + A.d(cnt["غايب"] || 0) + ' — غير مكتمل: ' + A.d(cnt["غير مكتمل"] || 0) + ' — متوسط النسبة المئوية: ' + A.d(avg) + '%</p>';
    if (A.decreeOn() && !A.decreeCovered()) h += '<div class="card warn">قواعد قرار 151/2026 مطبقة على هذه المرحلة، والقرار يخص الحلقة الابتدائية. راجع الإدارة التعليمية، أو أوقف تطبيق القواعد من الإعدادات.</div>';
    if (!A.decreeOn()) h += '<div class="card warn">قواعد قرار 151/2026 غير مطبقة على هذه المرحلة: النتيجة تُحسب بحد النجاح لكل مادة فقط، بدون شرط 30% من امتحان الفصل الثاني وبدون دور ثانٍ.</div>';
    h += '<p class="note"><b>قواعد قرار 151/2026:</b> النجاح في المادة يحتاج 30% على الأقل من درجة امتحان نهاية الفصل الثاني مقابل نهايته العظمى (18 من 60 بالافتراضي)، ودرجة المادة النهائية = (مجموع الفصل الأول + مجموع الفصل الثاني) ÷ 2. المادة دون المستوى لها دور ثانٍ، ولو بقي الطالب دون المستوى يعيد السنة. من قلّ حضوره عن الحد الأدنى لا يُنقل للصف الأعلى قبل أداء المهام والبرنامج العلاجي تحت إشراف المدرسة.</p></div>';
    if (term !== "r2" && subs.length) {
      h += '<div class="card"><h3>إحصاء المواد</h3><div class="wrap"><table><thead><tr><th>المادة</th><th>المتوسط</th><th>الأعلى</th><th>الأدنى</th><th>نسبة النجاح</th><th>عدد الراسبين</th></tr></thead><tbody>';
      subs.filter(function (s) { return s.inTotal; }).forEach(function (s) {
        var vals = [], p = 0;
        rows.forEach(function (x) { var r = x.c.rows.filter(function (y) { return y.sub.id === s.id; })[0]; if (r && r.t != null) { vals.push(r.t); if (r.pass) p++; } });
        h += "<tr><td>" + esc(s.name) + "</td><td>" + A.d(vals.length ? A.r1(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length) : "-") + "</td><td>" + A.d(vals.length ? Math.max.apply(null, vals) : "-") + "</td><td>" + A.d(vals.length ? Math.min.apply(null, vals) : "-") + "</td><td>" + A.d(vals.length ? A.r1(p / vals.length * 100) + "%" : "-") + "</td><td>" + A.d(vals.length - p) + "</td></tr>";
      });
      h += "</tbody></table></div></div>";
    }
    h += '<div class="wrap"><table class="wide"><thead><tr><th>الترتيب</th><th>الاسم</th><th>الجلوس</th>' + (term === "r2" ? "" : "<th>المجموع</th><th>النسبة</th><th>التقدير</th>") + "<th>الحضور</th><th>النتيجة</th><th>ملاحظات</th></tr></thead><tbody>";
    var order = A.lstApply("results", rows, {
      name: function (x) { return x.s.name; }, type: function (x) { return A.stuType(x.s); },
      get: function (x, k) { return k === "cls" ? x.s.cls : x.s[k]; }, natural: true
    });
    if (A.lst("results", true).nat) order.sort(function (a, b) { return (ranks[a.s.id] || 9999) - (ranks[b.s.id] || 9999) || A.cmpStudent(a.s, b.s); });
    h += A.lstBar("results", { filters: stuFilters(g, list) });
    h += '<div class="lcount">' + A.d(order.length) + " من " + A.d(list.length) + " طالب. الترتيب الافتراضي هنا بالترتيب الدراسي (المرتبة)؛ زرار ١ و٢ يعيدوا الترتيب بالنوع أو أبجديًا.</div>";
    order.forEach(function (x) {
      var note = x.c.result === "غايب" ? "غايب في كل المواد" : x.c.fails.length ? ((term === "t1" ? "دون المستوى في: " : "دور ثاني في: ") + x.c.fails.map(function (s) { return s.name; }).join("، ")) : (x.c.missing ? "درجات ناقصة" : (x.c.result === "ناجح" && x.c.pct >= 95 ? "متفوق" : ""));
      var atx = x.c.att || A.att(x.s);
      if (atx.fail) note = (note ? note + " - " : "") + "نسبة الحضور أقل من " + A.d(atx.min) + "% (" + A.d(atx.pct) + "%)";
      h += "<tr><td>" + A.d(ranks[x.s.id] || "-") + "</td><td>" + esc(x.s.name) + "</td><td>" + A.d(x.s.seat) + "</td>" + (term === "r2" ? "" : "<td>" + A.d(x.c.total) + " / " + A.d(x.c.max) + "</td><td>" + A.d(x.c.pct) + "%</td><td>" + esc(x.c.grade) + (A.gradeAct(x.c.pct) ? '<small class="gact">' + esc(A.gradeAct(x.c.pct)) + "</small>" : "") + "</td>") + '<td class="attc' + (atx.fail ? " bad" : (atx.recorded ? "" : " na")) + '">' + (!atx.recorded ? "—" : A.d(atx.pct) + "%") + '</td><td class="' + resClass(x.c.result) + '">' + esc(x.c.result) + "</td><td>" + esc(note) + "</td></tr>";
    });
    h += "</tbody></table></div>";
    var outside = subs.filter(function (s) { return !s.inTotal; });
    if (outside.length && rows.length) {
      h += '<div class="card"><h3>مواد خارج المجموع</h3>';
      h += '<p class="note">هذه المواد تُرصد وتظهر بدرجاتها وتقديرها، ولا تُضاف إلى المجموع ولا إلى النسبة. ' + "لكل مادة نهايتها الصغرى (الدين 70، والباقي 50)، ومن يقل عن نهايتها الصغرى يكون له دور ثانٍ فيها.</p>";
      h += '<div class="wrap"><table class="outt"><thead><tr><th>الاسم</th><th>الجلوس</th>' + outside.map(function (s) { return "<th>" + esc(s.name) + "</th>"; }).join("") + "</tr></thead><tbody>";
      order.forEach(function (x) {
        h += "<tr><td>" + esc(x.s.name) + "</td><td>" + A.d(x.s.seat) + "</td>";
        outside.forEach(function (s) {
          var r = x.c.rows.filter(function (y) { return y.sub.id === s.id; })[0];
          var txt = !r || r.t == null ? "—" : A.d(r.t);
          var lbl = !r || r.t == null ? "" : (r.status ? r.status : A.gradeLabel(r.max ? r.t / r.max * 100 : 0));
          h += "<td>" + txt + (lbl ? '<small class="gact' + (r.pass === false ? " neg" : "") + '">' + esc(lbl) + "</small>" : "") + "</td>";
        });
        h += "</tr>";
      });
      h += "</tbody></table></div></div>";
    }
    if (!rows.length) h += '<p class="empty">لا توجد بيانات.</p>';
    return h;
  };
  H.expRes = function () {
    var g = A.curGrade(), term = db.ui.term, subs = A.subjectsOf(g.id), s = db.settings;
    var acad = subs.filter(function (x) { return x.inTotal; }), out = subs.filter(function (x) { return !x.inTotal; });
    var title = "نتيجة " + g.name + " - " + A.TERMS[term] + " - العام " + (s.year || "");
    var head = ["م", "كود الطالب", "الاسم", "رقم الجلوس", "الفصل"].concat(acad.map(function (x) { return x.name; }))
      .concat(["المجموع", "النهاية العظمى", "النسبة %", "التقدير", "غياب ف1", "غياب ف2", "نسبة الحضور %", "النتيجة", "ملاحظات"])
      .concat(out.map(function (x) { return "خارج المجموع: " + x.name; }));
    var widths = [5, 13, 30, 11, 8].concat(acad.map(function () { return 11; })).concat([10, 12, 10, 11, 9, 9, 15, 30, 34]).concat(out.map(function () { return 14; }));
    var rows = [[{ v: title, s: "title" }], head.map(function (x) { return { v: x, s: "h" }; })];
    var ranks = term === "r2" ? {} : A.ranks(g.id, term), i = 0;
    var order = A.studentsOf(g.id).slice().sort(function (a, b) { return (ranks[a.id] || 9999) - (ranks[b.id] || 9999) || A.cmpStudent(a, b); });
    order.forEach(function (st) {
      var c = A.calc(st, term); if (c.na) return;
      var at = c.att || A.att(st), byId = {};
      c.rows.forEach(function (rr) { byId[rr.sub.id] = rr; });
      var note = c.fails.length ? "دون المستوى: " + c.fails.map(function (x) { return x.name; }).join("، ") : (c.missing ? "درجات ناقصة" : (c.result === "ناجح" && c.pct >= 95 ? "متفوق" : ""));
      if (at.fail) note = (note ? note + " - " : "") + "حضور أقل من " + A.d(at.min) + "%";
      if (!at.recorded) note = (note ? note + " - " : "") + "غياب غير مسجل";
      i++;
      var r = [{ v: i, s: "n" }, { v: st.code || "", s: "t" }, { v: st.name, s: "tx" }, { v: st.seat || "", s: "t" }, { v: st.cls || "", s: "t" }];
      acad.forEach(function (x) { var rr = byId[x.id]; r.push(rr && rr.t != null ? { v: rr.t, s: "n" } : { v: "", s: "n" }); });
      r.push({ v: c.total, s: "n" }, { v: c.max, s: "n" }, { v: c.pct, s: "pc" }, { v: c.grade || "", s: "t" });
      r.push(st.abs1 == null || st.abs1 === "" ? { v: "", s: "n" } : { v: +st.abs1, s: "n" });
      r.push(st.abs2 == null || st.abs2 === "" ? { v: "", s: "n" } : { v: +st.abs2, s: "n" });
      r.push(at.recorded && at.pct != null ? { v: at.pct, s: "pc" } : { v: "—", s: "n" });
      r.push({ v: c.result, s: "b" }, { v: note, s: "tx" });
      out.forEach(function (x) { var rr = byId[x.id]; r.push(rr && rr.t != null ? { v: rr.t, s: "n" } : { v: "", s: "n" }); });
      rows.push(r);
    });
    A.xlsxDownload("results-" + g.name + "-" + term + ".xlsx", {
      sheets: [{ name: "النتيجة", cols: widths, rows: rows, h: { 0: 26, 1: 34 }, merges: ["A1:" + A.colName(head.length - 1) + "1"], freeze: 2, filterRow: 2, printTitles: 2, landscape: true, header: "" }]
    });
  };

  // ---------- checks
  V.checks = function () {
    var list = A.checks(), cats = {}; list.forEach(function (x) { cats[x.cat] = (cats[x.cat] || 0) + 1; });
    var shown = list.filter(function (x) { return !state.ctab || x.cat === state.ctab; });
    var h = '<h2 class="ptitle">فحص الأخطاء قبل الطباعة</h2>';
    if (!list.length) return h + '<div class="card okc">لا توجد أخطاء أو نواقص. البيانات جاهزة للطباعة.</div>';
    h += '<div class="toolbar"><button data-act="ctab" data-c="" class="' + (!state.ctab ? "on" : "") + '">الكل (' + list.length + ")</button>" + Object.keys(cats).map(function (k) { return '<button data-act="ctab" data-c="' + k + '" class="' + (state.ctab === k ? "on" : "") + '">' + k + " (" + cats[k] + ")</button>"; }).join("") + "</div>";
    h += '<div class="wrap"><table><thead><tr><th>النوع</th><th>الطالب / البند</th><th>الملاحظة</th><th></th></tr></thead><tbody>';
    shown.slice(0, 500).forEach(function (x) {
      h += "<tr><td>" + esc(x.cat) + "</td><td>" + esc(x.name) + "</td><td>" + esc(x.msg) + "</td><td>" + (x.id ? '<button class="mini" data-act="fixStu" data-id="' + x.id + '">تعديل</button>' : "") + "</td></tr>";
    });
    h += "</tbody></table></div>" + (shown.length > 500 ? '<p class="note">يظهر أول 500 بند فقط.</p>' : "");
    return h;
  };
  H.ctab = function (el) { state.ctab = el.dataset.c; render(); };
  H.fixStu = function (el) {
    var s = A.student(el.dataset.id); if (!s) return;
    db.ui.grade = s.gradeId; stuForm(s);
  };

  // ---------- backup
  V.backup = function () {
    var lb = db.ui.lastBackup ? new Date(db.ui.lastBackup).toLocaleString("ar-EG") : "لم تؤخذ نسخة بعد";
    var prot = A.protOn();
    var h = '<h2 class="ptitle">النسخ الاحتياطي والاسترجاع</h2>';
    h += '<div class="card"><h3>النسخة الاحتياطية</h3><p>البيانات محفوظة داخل المتصفح على هذا الجهاز فقط. إذا مُسحت بيانات المتصفح أو تغير الجهاز تضيع. احفظ النسخة في مكان آمن.</p>';
    if (prot) {
      h += '<div class="warnbox ok"><b>كلمة المرور مفعّلة:</b> النسخة الاحتياطية تُشفَّر بنفس الكلمة، ولا تُسترجع كلمة المرور إذا نُسيت.</div>';
    } else {
      h += '<div class="warnbox"><b>كلمة المرور غير مفعّلة، فالنسخة الاحتياطية ملف JSON عادي غير مشفّر.</b> الملف ده فيه أسماء الطلاب وأرقامهم القومية ودرجاتهم، وأي حد يفتحه يقرأه كله. انقله على فلاشة أو قرص، ومتبعتوش على واتساب أو إيميل. لو عايز الملف يتشفّر، فعّل كلمة المرور من الإعدادات.</div>';
    }
    h += '<p>آخر نسخة احتياطية: <b>' + esc(lb) + '</b></p>';
    h += '<div class="toolbar"><button class="primary" data-act="backup">حفظ نسخة احتياطية (ملف)</button><button data-act="restore">استرجاع نسخة احتياطية</button><input type="file" id="fileRestore" accept=".json,application/json" hidden></div></div>';
    h += '<div class="card"><h3>الاسترجاع</h3><div class="warnbox"><b>الاسترجاع بيستبدل كل البيانات على الجهاز ده، مش بيضيف عليها.</b> أي طالب أو درجة أو لجنة اتسجلت بعد تاريخ النسخة هتضيع. لو عندك شغل جديد على الجهاز، نزّل نسخة منه الأول قبل ما تسترجع.</div><p class="muted">ملف النسخة يحتوي أسماء وأرقام قومية للطلاب. لا ترسله لأحد ولا ترفعه على الإنترنت.</p></div>';
    return h;
  };
  V.backup_after = function () {
    $("#fileRestore").onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        var d0; try { d0 = JSON.parse(r.result); } catch (err) { alert("الملف غير صالح"); return; }
        if (d0 && d0.enc) { A.decryptBackup(d0).then(doApply, function () { alert("كلمة المرور غير صحيحة أو الملف تالف"); }); } else doApply(d0);
        function doApply(d) {
        try {
          if (!d || (d.v !== 2 && !Array.isArray(d.students))) throw 0;
          if (!A.confirm("استرجاع النسخة هيستبدل كل البيانات الحالية على هذا الجهاز (" + A.d(db.students.length) + " طالب) بالنسخة (" + A.d((d.students || []).length) + " طالب) — مش دمج. متابعة؟")) return;
          if (d.v !== 2) { var b = A.blank(); b.students = d.students.map(function (x) { x.id = x.id || A.uid(); return x; }); d = b; d.migrated = true; }
          Object.keys(db).forEach(function (k) { delete db[k]; }); Object.assign(db, d);
          var bl = A.blank(); Object.keys(bl).forEach(function (k) { if (db[k] == null) db[k] = bl[k]; });
          Object.keys(bl.settings).forEach(function (k) { if (db.settings[k] == null) db.settings[k] = bl.settings[k]; });
          Object.keys(bl.ui).forEach(function (k) { if (db.ui[k] == null) db.ui[k] = bl.ui[k]; });
          ["t1", "t2", "r2"].forEach(function (t) { if (!db.marks[t]) db.marks[t] = {}; });
          A.normScale(db);
          (db.students || []).forEach(function (x) { if (!x.status) x.status = "مستجد"; });
          var nn = A.normalizeMax(db);
          A.resolveDecree(db); A.normSubjects(db);
          db.ui.dirty = 0; A.save(true); A.toast(nn ? "تم استرجاع النسخة وضبط النهاية العظمى للمواد على 100" : "تم استرجاع النسخة"); render();
        } catch (err) { alert("الملف غير صالح"); }
        }
      };
      r.readAsText(f); e.target.value = "";
    };
  };
  H.backup = function () {
    A.exportBackup().then(function (enc) {
      db.ui.lastBackup = Date.now(); db.ui.dirty = 0; A.save(true);
      A.toast(enc ? "تم تنزيل النسخة الاحتياطية المشفّرة بكلمة المرور"
        : "تم تنزيل نسخة غير مشفّرة (ملف JSON عادي) فيها أسماء الطلاب وأرقامهم القومية ودرجاتهم. انقلها على فلاشة، ومتبعهاش على واتساب أو إيميل");
      render();
    });
  };
  // الاسترجاع يستبدل كل البيانات: تحذير قبل اختيار الملف + عرض نسخة من البيانات الحالية
  H.restore = function () {
    var dlg = $("#dlg");
    var n = db.students.length;
    dlg.innerHTML = '<div class="mbody"><h3>استرجاع نسخة احتياطية</h3>' +
      '<div class="warnbox"><b>الاسترجاع بيستبدل كل البيانات على الجهاز ده بالنسخة، ومش بيدمج.</b> البيانات الحالية (' + A.d(n) + ' طالب ودرجاتهم ولجانهم) هتتمسح وتتحل محلها النسخة.</div>' +
      '<p class="muted">لو عندك شغل جديد على الجهاز، نزّل نسخة منه الأول.</p>' +
      '<div class="actions"><button type="button" class="primary" id="bkFirst">تنزيل نسخة من البيانات الحالية الأول</button>' +
      '<button type="button" id="bkPick">اختيار ملف النسخة</button><button type="button" id="bkCancel">إلغاء</button></div></div>';
    dlg.showModal();
    $("#bkCancel", dlg).onclick = function () { dlg.close(); };
    $("#bkFirst", dlg).onclick = function () { H.backup(); };
    $("#bkPick", dlg).onclick = function () { dlg.close(); $("#fileRestore").click(); };
  };

  // ---------- settings
  function minCard() {
    var h = '<div class="card"><h3>النهاية العظمى والصغرى لكل مادة</h3><p class="muted">قاعدة ثابتة في النظام: كل مادة من 100 (النهاية العظمى 100)، والنهاية الصغرى 50 لكل مادة إلا التربية الدينية 70. الطالب الذي يقل عن نهاية المادة الصغرى يكون له دور ثانٍ فيها، ولو بقي دون المستوى يعيد السنة. المادة خارج المجموع تُرصد وتظهر بدرجاتها ولا تُضاف إلى المجموع ولا إلى النسبة.</p>';
    if (!db.grades.length) return h + '<p class="empty">اختر المرحلة من «بيانات المدرسة» أولًا.</p></div>';
    h += '<div class="wrap"><table><thead><tr><th>الصف</th><th>المادة</th><th>النهاية العظمى</th><th>النهاية الصغرى</th></tr></thead><tbody>';
    db.grades.forEach(function (g) {
      A.subjectsOf(g.id).forEach(function (s, i) {
        h += "<tr><td>" + (i ? "" : esc(g.name)) + "</td><td>" + esc(s.name) + "</td><td>" + (s.a + s.w) + "</td><td>" + A.d(A.minFor(s.name)) + "</td></tr>";
      });
    });
    return h + "</tbody></table></div></div>";
  }
  V.settings = function () {
    var s = db.settings;
    var h = '<h2 class="ptitle">ضبط وتهيئة النظام</h2><div class="card"><h3>قواعد النجاح والحضور</h3><div class="grid3"><label>أيام الدراسة في الفصل الأول<input data-set="days1" data-n="1" value="' + (s.days1 || 0) + '"></label><label>أيام الدراسة في الفصل الثاني<input data-set="days2" data-n="1" value="' + (s.days2 || 0) + '"></label><label>الحد الأدنى للحضور %<input data-set="attMin" data-n="1" value="' + (s.attMin == null ? 70 : s.attMin) + '"></label><label class="chk"><input type="checkbox" data-set="indic"' + (s.indic ? " checked" : "") + '> عرض الأرقام بالهندية (٠١٢) في النتيجة والمطبوعات</label><label class="chk"><input type="checkbox" data-set="decree"' + (A.decreeOn() ? " checked" : "") + '> تطبيق قواعد قرار 151/2026 على هذه المرحلة</label></div><p class="muted">قرار 151/2026 (الحلقة الابتدائية): النجاح في المادة يحتاج 30% على الأقل من درجة امتحان نهاية الفصل الثاني مقابل نهايته العظمى (18 من 60 بالافتراضي)، ودرجة المادة النهائية = (مجموع الفصل الأول + مجموع الفصل الثاني) ÷ 2. أي مادة دون المستوى (أقل من نهايتها الصغرى) لها دور ثانٍ، ولو بقيت دون المستوى يعيد الطالب السنة. الحضور = (أيام الدراسة في الفصلين − أيام الغياب) ÷ أيام الدراسة. الطالب الذي يقل حضوره عن الحد الأدنى لا يُنقل للصف الأعلى قبل أداء المهام والبرنامج العلاجي تحت إشراف المدرسة، ويظهر ذلك منفصلًا عن الرسوب في الدرجات. كل مادة من 100: النهاية العظمى 100 والنهاية الصغرى 50 إلا الدين 70، وده مطبق على كل مادة في كل صف. المواد خارج المجموع (الدين، تكنولوجيا المعلومات، التربية البدنية، الفنية، التوكاتسو، المجالات، الموسيقى) تُرصد وتظهر ولا تُضاف إلى المجموع أو النسبة. راجع قرارات الوزارة والإدارة التعليمية لصفك.</p></div>';
    h += minCard();
    h += '<div class="card"><h3>التقديرات والإجراء المقترح لكل تقدير</h3><div class="wrap"><table><thead><tr><th>التقدير</th><th>من نسبة %</th><th>الإجراء المقترح</th><th></th></tr></thead><tbody>';
    s.scale.forEach(function (x, i) { h += '<tr><td><input data-sc="l" data-i="' + i + '" value="' + esc(x.label) + '"></td><td><input data-sc="m" data-i="' + i + '" value="' + x.min + '" style="width:90px"></td><td><input data-sc="a" data-i="' + i + '" value="' + esc(x.act || "") + '" placeholder="مثال: أنشطة إثرائية" style="width:100%"></td><td><button class="mini del" data-act="delScale" data-i="' + i + '">حذف</button></td></tr>'; });
    h += '</tbody></table></div><div class="toolbar"><button data-act="addScale">+ إضافة تقدير</button><button data-act="defScale">استعادة الافتراضي</button></div><p class="muted">الإجراء المقترح يظهر مع تقدير الطالب في جدول النتيجة وفي المطبوعات (شيت الكنترول، الشهادة، شهادة التقدير، إخطار ولي الأمر، كشف النتيجة). عدّل صياغته كما تحب.</p></div>';
    h += A.accountCard();
    h += '<div class="card"><h3>مسح البيانات</h3><div class="toolbar"><button class="del" data-act="wipe">مسح كل البيانات</button></div><p class="muted">يحذف كل الطلاب والدرجات واللجان من هذا الجهاز. خذ نسخة احتياطية أولًا.</p></div>';
    return h;
  };
  H.addScale = function () { db.settings.scale.push({ min: 0, label: "تقدير جديد", act: "" }); A.save(); render(); };
  H.defScale = function () { db.settings.scale = JSON.parse(JSON.stringify(A.SCALE)); A.save(); render(); };
  H.delScale = function (el) { if (db.settings.scale.length <= 1) return; db.settings.scale.splice(+el.dataset.i, 1); A.save(); render(); };
  H.wipe = function () {
    var t = window.prompt("لمسح كل بيانات النظام اكتب كلمة: مسح");
    if (t !== "مسح") return;
    var b = A.blank(); Object.keys(db).forEach(function (k) { delete db[k]; }); Object.assign(db, b); A.save(true); location.hash = "#home"; render();
  };
  // ---------- help
  V.help = function () {
    return '<h2 class="ptitle">التعليمات</h2><div class="card"><ol class="steps plain"><li><b>بيانات المدرسة:</b> اكتب اسم المدرسة والإدارة، اختر المرحلة، وارفع الشعار.</li><li><b>الصفوف والمواد:</b> راجع المواد ودرجاتها (تقييمات وتحريري) لكل صف وعدّلها.</li><li><b>الاستيراد من إكسل:</b> من صفحة بيانات المدرسة أو بيانات الطلاب، اختر ملفات الكنترول بتاعتك (xlsb أو xlsm أو xlsx) — أو حمّل «نموذج كل الصفوف» واملاه. البرنامج بياخد بيانات المدرسة والإدارة وأسماء المدير ورئيس الكنترول وطلاب كل صف بأرقام جلوسهم، كل صف لوحده. تقدر تختار كل ملفات الصفوف مرة واحدة، والاستيراد يعرض مراجعة قبل أي كتابة وفيه زر تراجع.</li><li><b>بيانات الطلاب:</b> أضف الطلاب أو استوردهم من ملف Excel بصيغة xlsx (حمّل النموذج الجاهز). الطلاب يُرتَّبون بنين ثم بنات وأبجديًا، والرقم القومي يملأ النوع وتاريخ الميلاد.</li><li><b>الجلوس واللجان:</b> اكتب رقم أول طالب للجلوس وللرقم السري، وتُرقَّم الأرقام بالتسلسل حتى آخر طالب. اللجان يدوية: اكتب رقم اللجنة لكل طالب وأضف اللجان بأرقامها ومقراتها.</li><li><b>رصد الدرجات:</b> اختر الصف والفصل الدراسي من الشريط العلوي، ثم التقييمات أو التحريري، واكتب الدرجات. Enter ينتقل للطالب التالي. في نفس الشاشة تكتب أيام غياب كل طالب في الفصلين.</li><li><b>الحضور:</b> اضبط أيام الدراسة للفصلين والحد الأدنى للحضور من الإعدادات. الطالب الذي يقل حضوره عن الحد الأدنى لا يُعدّ ناجحًا ويظهر ذلك منفصلًا عن الرسوب في الدرجات.</li><li><b>فحص الأخطاء:</b> راجع التكرار والنواقص قبل الطباعة.</li><li><b>النتيجة والإحصاء:</b> الترتيب والنجاح والرسوب والدور الثاني والمجموع السنوي.</li><li><b>المطبوعات:</b> شيت الكنترول، شهادات الدرجات، شهادات التقدير، بطاقات الجلوس، كشوف اللجان، أغلفة الأوراق، إخطارات أولياء الأمور.</li><li><b>النسخ الاحتياطي:</b> احفظ ملف نسخة بعد كل جلسة.</li></ol></div><div class="card warn"><b>تنبيه:</b> البيانات تُخزّن في هذا المتصفح فقط (كلمة المرور اختيارية من الإعدادات). أي شخص يفتح هذا الجهاز يرى الطلاب وأرقامهم القومية. لا تستخدم النظام على جهاز مشترك، وراجع مع إدارة المدرسة قواعد حفظ بيانات الطلاب.</div>';
  };

  // ---------- events
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]");
    if (el && H[el.dataset.act]) { e.preventDefault(); H[el.dataset.act](el, e); }
    if (e.target.closest("#burger")) document.body.classList.toggle("nav-open");
    if (e.target.closest("#nav a")) document.body.classList.remove("nav-open");
  });
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (t.id === "sq") { state.sq = t.value; refreshKeep(); }
    else if (t.id === "mq") { state.mq = t.value; refreshKeep(); }
  });
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "sc") { state.sc = t.value; render(); }
    else if (t.id === "sa") { state.sa = t.value; render(); }
    else if (t.id === "rs") { state.rs = t.value; render(); }
    else if (t.id === "mc") { state.mc = t.value; render(); }
    else if (t.id === "ctxGrade") { db.ui.grade = t.value; state.sc = state.mc = ""; A.save(true); render(); }
    else if (t.id === "ctxTerm") { db.ui.term = t.value; A.save(true); render(); }
    else if (t.hasAttribute("data-sab")) {
      var st = A.student(t.dataset.id), f = t.dataset.sab === "1" ? "abs1" : "abs2", v = A.num(t.value), dys = A.att(st).days;
      if (v === undefined || (typeof v === "number" && (v < 0 || (dys && v > dys)))) {
        A.toast("عدد أيام غياب صحيح" + (dys ? " (من صفر إلى " + dys + ")" : "")); t.value = st[f] == null ? "" : st[f]; return;
      }
      st[f] = v; A.save(); render();
    }
    else if (t.hasAttribute("data-set")) {

      var k = t.dataset.set;
      if (t.type === "checkbox") {
        db.settings[k] = t.checked;
        if (k === "decree") { A.save(); render(); return; }
      }
      else if (t.dataset.n) { var n = parseFloat(A.ar2en(t.value)); if (isNaN(n) || n < 0 || ((k === "passPct" || k === "attMin") && n > 100)) { A.toast("قيمة غير صحيحة"); render(); return; } db.settings[k] = n; }
      else db.settings[k] = t.value.trim();
      A.save(); renderShell(); if (k === "school") $("#ctxSchool").textContent = db.settings.school || "كنترول المدرسة";
    } else if (t.hasAttribute("data-sc")) {
      var i = +t.dataset.i, x = db.settings.scale[i];
      if (t.dataset.sc === "a") x.act = t.value.trim();
      else if (t.dataset.sc === "l") x.label = t.value.trim(); else { var m = parseFloat(A.ar2en(t.value)); if (isNaN(m) || m < 0 || m > 100) { A.toast("النسبة من 0 إلى 100"); render(); return; } x.min = m; }
      A.save();
    }
  });
  document.addEventListener("click", function (e) {
    if (e.target.id === "bkGo") location.hash = "#backup";
  });
  A.boot = render;
  // ---- shared list toolbar events (بحث / تصفية / ترتيب / الأرقام الإنجليزية)
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t || !t.getAttribute || !t.getAttribute("data-lq")) return;
    A.lst(t.getAttribute("data-lq")).q = t.value;
    A.save(true); refreshKeep();
  });
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (!t || !t.getAttribute || !t.getAttribute("data-lf")) return;
    var parts = t.getAttribute("data-lf").split(":"), key = parts[0], k = parts[1];
    var st = A.lst(key, key === "results");
    if (!st.f) st.f = {};
    if (t.value) st.f[k] = t.value; else delete st.f[k];
    A.save(); render();
  });
  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("[data-lpanel],[data-lsrt],[data-lreset],[data-lnum]") : null;
    if (!el) return;
    if (el.hasAttribute("data-lpanel")) {
      var pn = document.getElementById("lp-" + el.getAttribute("data-lpanel"));
      if (pn) pn.hidden = !pn.hidden;
      return;
    }
    if (el.hasAttribute("data-lnum")) {
      A.db.settings.indic = !A.db.settings.indic;
      A.save(); render(); return;
    }
    if (el.hasAttribute("data-lreset")) {
      var k0 = el.getAttribute("data-lreset");
      A.lstReset(k0, k0 === "results");
      A.save(); render(); return;
    }
    var key = el.getAttribute("data-lsrt"), lk = el.getAttribute("data-lk");
    var st = A.lst(key, key === "results");
    st[lk] = st[lk] > 0 ? -1 : 1;
    st.nat = 0;
    A.save(); render();
  });

})();