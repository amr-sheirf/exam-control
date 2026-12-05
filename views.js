"use strict";
(function () {
  var A = App, $ = A.$, esc = A.esc;
  var db = A.db;
  var ROUTES = [
    ["home", "الرئيسية", "◧"], ["school", "بيانات المدرسة", "▣"], ["subjects", "الصفوف والمواد", "☰"],
    ["students", "بيانات الطلاب", "☺"], ["seats", "الجلوس واللجان", "▦"], ["marks", "رصد الدرجات", "✎"],
    ["results", "النتيجة والإحصاء", "∑"], ["print", "المطبوعات والتقارير", "⎙"], ["checks", "فحص الأخطاء", "✓"],
    ["backup", "النسخ الاحتياطي", "⇩"], ["settings", "الإعدادات", "⚙"], ["help", "التعليمات", "?"]
  ];
  var V = {}, H = {}, state = { sq: "", sc: "", ss: "", sa: "", mq: "", mc: "", cq: "", ctab: "" };
  A.V = V; A.H = H; A.state = state;

  function opt(list, sel, all) {
    return (all ? '<option value="">' + all + "</option>" : "") + list.map(function (o) {
      var v = typeof o === "object" ? o.v : o, l = typeof o === "object" ? o.l : o;
      return '<option value="' + esc(v) + '"' + (String(v) === String(sel) ? " selected" : "") + ">" + esc(l) + "</option>";
    }).join("");
  }
  A.opt = opt;
  function curRoute() { return (location.hash || "#home").slice(1) || "home"; }
  function needGrade(msg) {
    return '<div class="card warn"><p>' + msg + '</p><a class="btn primary" href="#school">إعداد بيانات المدرسة</a></div>';
  }
  function classesOf(gid) {
    var set = {}; A.studentsOf(gid).forEach(function (s) { if (s.cls) set[s.cls] = 1; });
    return Object.keys(set).sort();
  }
  A.classesOf = classesOf;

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
    var dirty = db.ui.dirty > 0 && (Date.now() - db.ui.lastBackup > 36e5 * 12 || !db.ui.lastBackup);
    $("#bkBanner").hidden = !(dirty && db.students.length);
    document.body.classList.toggle("nav-open", false);
  }
  function render() {
    A.migratedFix();
    var r = curRoute(); if (!V[r]) r = "home";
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
      ["الصفوف والمواد ودرجاتها", db.subjects.length > 0, "subjects"],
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
    h += '<div class="stats"><div class="stat"><b>' + A.d(n) + '</b><span>طالب</span></div><div class="stat"><b>' + A.d(db.grades.length) + '</b><span>صف</span></div><div class="stat"><b>' + A.d(db.subjects.length) + '</b><span>مادة (كل الصفوف)</span></div><div class="stat"><b>' + A.d(db.committees.length) + '</b><span>لجنة</span></div></div>';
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
      inp("admin", "الإدارة التعليمية") + inp("school", "اسم المدرسة") +
      '<label>نوع التعليم<select data-set="eduType">' + opt(A.EDU_TYPES, s.eduType) + "</select></label>" +
      '<label>المرحلة الدراسية<select id="stageSel">' + opt(Object.keys(A.STAGES).map(function (k) { return { v: k, l: A.STAGES[k].name }; }), s.stage, "اختر المرحلة...") + "</select></label>" +
      inp("year", "العام الدراسي") + inp("principal", "مدير المدرسة") +
      inp("dataOfficer", "مسئول البيانات والمعلومات") + inp("controlHead", "رئيس الكنترول") + inp("committeeHead", "رئيس اللجنة") +
      '<label class="full">تذييل التقارير والشهادات<input data-set="footer" value="' + esc(s.footer) + '" placeholder="اختياري: يظهر أسفل المطبوعات"></label></div>' +
      '<div class="logoRow"><div>' + (s.logo ? '<img class="logo-prev" src="' + s.logo + '" alt="">' : '<span class="muted">لا يوجد شعار</span>') + '</div><div><button id="btnLogo">اختيار شعار المدرسة</button> ' +
      (s.logo ? '<button data-act="rmLogo">حذف الشعار</button>' : "") + '<input type="file" id="fileLogo" accept="image/*" hidden></div></div></div>' +
      '<p class="note">عند اختيار المرحلة ينشئ النظام الصفوف والمواد بدرجات مبدئية. عدّلها من صفحة "الصفوف والمواد" حسب قرارات الوزارة والإدارة.</p>';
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
    var subs = A.subjectsOf(g.id), tA = 0, tW = 0;
    var h = '<h2 class="ptitle">الصفوف والمواد - ' + esc(g.name) + '</h2><div class="toolbar"><button class="primary" data-act="addSub">+ إضافة مادة</button><button data-act="defSubs">استعادة المواد الافتراضية</button><button data-act="copySubs">نسخ المواد لباقي الصفوف</button><button data-act="renGrade">تعديل اسم الصف</button></div>';
    h += '<div class="wrap"><table><thead><tr><th>م</th><th>المادة</th><th>درجة التقييمات</th><th>درجة التحريري</th><th>النهاية العظمى</th><th>تدخل في المجموع</th><th>شرط للنجاح</th><th>إجراءات</th></tr></thead><tbody>';
    subs.forEach(function (s, i) {
      if (s.inTotal) { tA += s.a; tW += s.w; }
      h += "<tr><td>" + (i + 1) + "</td><td>" + esc(s.name) + "</td><td>" + s.a + "</td><td>" + s.w + "</td><td>" + (s.a + s.w) + "</td><td>" + (s.inTotal ? "نعم" : "لا") + "</td><td>" + (s.mustPass ? "نعم" : "لا") +
        '</td><td><button class="mini" data-act="editSub" data-id="' + s.id + '">تعديل</button><button class="mini" data-act="upSub" data-id="' + s.id + '">▲</button><button class="mini" data-act="dnSub" data-id="' + s.id + '">▼</button><button class="mini del" data-act="delSub" data-id="' + s.id + '">حذف</button></td></tr>';
    });
    h += '</tbody><tfoot><tr><td colspan="2">المجموع الكلي (المواد التي تدخل في المجموع)</td><td>' + tA + "</td><td>" + tW + "</td><td>" + (tA + tW) + '</td><td colspan="3"></td></tr></tfoot></table></div>';
    if (!subs.length) h += '<p class="empty">لا توجد مواد لهذا الصف.</p>';
    h += '<p class="note">الصفوف: ' + db.grades.map(function (x) { return esc(x.name); }).join(" - ") + ". نسب النجاح والتقديرات من صفحة الإعدادات.</p>";
    return h;
  };
  function subFields() {
    return [{ k: "name", label: "اسم المادة", req: 1, full: 1 }, { k: "a", label: "درجة التقييمات", type: "number", ph: "0" }, { k: "w", label: "درجة التحريري", type: "number", ph: "0" },
      { k: "inTotal", label: "تدخل في المجموع", type: "check" }, { k: "mustPass", label: "شرط للنجاح (الرسوب فيها يرسّب الطالب)", type: "check" }];
  }
  function subValidate(o) {
    if (!o.name) return "اسم المادة مطلوب";
    var a = A.num(o.a || "0"), w = A.num(o.w || "0");
    if (typeof a !== "number" || typeof w !== "number") return "الدرجات لازم تكون أرقام";
    if (a + w <= 0) return "النهاية العظمى لازم تكون أكبر من صفر";
    return "";
  }
  H.addSub = function () {
    var g = A.curGrade();
    A.openForm("إضافة مادة", subFields(), { a: 40, w: 60, inTotal: true, mustPass: true }, function (o) {
      db.subjects.push({ id: A.uid(), gradeId: g.id, name: o.name, a: A.num(o.a || "0"), w: A.num(o.w || "0"), inTotal: o.inTotal, mustPass: o.mustPass });
      A.save(); render();
    }, subValidate);
  };
  H.editSub = function (el) {
    var s = db.subjects.filter(function (x) { return x.id === el.dataset.id; })[0];
    A.openForm("تعديل مادة", subFields(), s, function (o) {
      s.name = o.name; s.a = A.num(o.a || "0"); s.w = A.num(o.w || "0"); s.inTotal = o.inTotal; s.mustPass = o.mustPass; A.save(); render();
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
    var g = A.curGrade();
    if (!A.confirm("نسخ مواد " + g.name + " لكل الصفوف الأخرى؟ سيتم استبدال موادها ودرجاتها المرصودة.")) return;
    var src = A.subjectsOf(g.id);
    db.grades.forEach(function (o) {
      if (o.id === g.id) return;
      A.subjectsOf(o.id).forEach(function (s) { ["t1", "t2", "r2"].forEach(function (t) { Object.keys(db.marks[t]).forEach(function (k) { delete db.marks[t][k][s.id]; }); }); });
      db.subjects = db.subjects.filter(function (s) { return s.gradeId !== o.id; });
      src.forEach(function (s) { db.subjects.push({ id: A.uid(), gradeId: o.id, name: s.name, a: s.a, w: s.w, inTotal: s.inTotal, mustPass: s.mustPass }); });
    });
    A.save(); A.toast("تم النسخ"); render();
  };
  H.renGrade = function () {
    var g = A.curGrade();
    A.openForm("اسم الصف", [{ k: "name", label: "الاسم", req: 1, full: 1 }], g, function (o) { g.name = o.name; A.save(); render(); });
  };

  // ---------- students
  function stuFields() {
    var g = A.curGrade();
    return [{ k: "name", label: "الاسم", req: 1, full: 1 },
      { k: "nid", label: "الرقم القومي (14 رقم)", type: "text", digits: 1, max: 14, inputmode: "numeric" },
      { k: "gender", label: "النوع", type: "select", opts: ["ذكر", "أنثى"] },
      { k: "gradeId", label: "الصف", type: "select", opts: db.grades.map(function (x) { return { v: x.id, l: x.name }; }) },
      { k: "cls", label: "الفصل", ph: "مثال: 1/3" },
      { k: "status", label: "حالة القيد", type: "select", opts: ["مستجد", "باقي", "دمج"] },
      { k: "enrollType", label: "نوع القيد", type: "select", opts: ["منتظم", "منتسب", "خدمات"] },
      { k: "religion", label: "الديانة", type: "select", opts: ["مسلم", "مسيحي"] },
      { k: "seat", label: "رقم الجلوس", digits: 1, inputmode: "numeric" },
      { k: "secret", label: "الرقم السري", digits: 1, inputmode: "numeric" },
      { k: "committee", label: "رقم اللجنة", digits: 1, inputmode: "numeric" },
      { k: "absent", label: "غائب عن الامتحانات", type: "check" }];
  }
  var editingStu = null;
  function stuValidate(o) {
    if (!o.name) return "الاسم مطلوب";
    if (o.nid && !/^\d{14}$/.test(o.nid)) return "الرقم القومي لازم يكون 14 رقم";
    var dup = db.students.filter(function (x) { return x !== editingStu && ((o.seat && x.seat === o.seat) || (o.nid && x.nid === o.nid) || (o.secret && x.secret === o.secret)); })[0];
    if (dup) return dup.seat === o.seat && o.seat ? "رقم الجلوس مستخدم مع: " + dup.name : (dup.nid === o.nid && o.nid ? "الرقم القومي مسجل للطالب: " : "الرقم السري مستخدم مع: ") + (dup.nid === o.nid && o.nid ? dup.name : dup.name);
    return "";
  }
  function stuForm(s) {
    editingStu = s || null;
    var g = A.curGrade(), base = s || { gradeId: g.id, gender: "ذكر", status: "مستجد", enrollType: "منتظم", religion: "مسلم", cls: state.sc || "" };
    A.openForm(s ? "تعديل بيانات طالب" : "إضافة طالب", stuFields(), base, function (o) {
      var inf = A.nidInfo(o.nid); if (inf) o.birth = inf.birth;
      if (s) Object.assign(s, o); else { o.id = A.uid(); db.students.push(o); }
      A.save(); render();
    }, stuValidate);
  }
  V.students = function () {
    var g = A.curGrade();
    if (!g) return '<h2 class="ptitle">بيانات الطلاب</h2>' + needGrade("اختر المرحلة الدراسية أولًا.");
    var all = A.studentsOf(g.id), q = A.ar2en(state.sq).toLowerCase();
    var list = all.filter(function (x) {
      if (state.sc && x.cls !== state.sc) return false;
      if (state.ss && x.status !== state.ss) return false;
      if (state.sa === "1" && !x.absent) return false;
      if (state.sa === "0" && x.absent) return false;
      if (q && (x.name + " " + x.nid + " " + x.seat + " " + x.secret + " " + x.committee).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var h = '<h2 class="ptitle">بيانات الطلاب - ' + esc(g.name) + '</h2><div class="toolbar"><button class="primary" data-act="addStu">+ إضافة طالب</button><button data-act="impStu">استيراد من ملف Excel/CSV</button><button data-act="expStu">تصدير CSV</button><button data-act="tplStu">نموذج الاستيراد</button></div>';
    h += '<div class="bar"><input id="sq" type="search" placeholder="بحث بالاسم أو الرقم القومي أو رقم الجلوس..." value="' + esc(state.sq) + '"><select id="sc">' + opt(classesOf(g.id), state.sc, "كل الفصول") + '</select><select id="ss">' + opt(["مستجد", "باقي", "دمج"], state.ss, "كل حالات القيد") + '</select><select id="sa">' + opt([{ v: "1", l: "غائب فقط" }, { v: "0", l: "حاضر فقط" }], state.sa, "الحضور والغياب") + '</select><span class="count">عدد الطلاب: ' + list.length + " من " + all.length + "</span></div>";
    h += '<div class="wrap"><table class="wide"><thead><tr><th>م</th><th>الاسم</th><th>الرقم القومي</th><th>النوع</th><th>حالة القيد</th><th>نوع القيد</th><th>الفصل</th><th>رقم الجلوس</th><th>الرقم السري</th><th>اللجنة</th><th>غياب</th><th>إجراءات</th></tr></thead><tbody>';
    list.forEach(function (x, i) {
      h += '<tr class="' + (x.absent ? "absent" : "") + '"><td>' + (i + 1) + "</td><td>" + esc(x.name) + "</td><td>" + esc(x.nid) + "</td><td>" + esc(x.gender) + "</td><td>" + esc(x.status) + "</td><td>" + esc(x.enrollType) + "</td><td>" + esc(x.cls) + "</td><td>" + esc(x.seat) + "</td><td>" + esc(x.secret) + "</td><td>" + esc(x.committee) +
        '</td><td><input type="checkbox" data-abs="' + x.id + '"' + (x.absent ? " checked" : "") + '></td><td><button class="mini" data-act="editStu" data-id="' + x.id + '">تعديل</button><button class="mini del" data-act="delStu" data-id="' + x.id + '">حذف</button></td></tr>';
    });
    h += "</tbody></table></div>";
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
  var CSV_COLS = ["الاسم", "الرقم القومي", "النوع", "حالة القيد", "نوع القيد", "الفصل", "رقم الجلوس", "الرقم السري", "رقم اللجنة"];
  var CSV_KEYS = ["name", "nid", "gender", "status", "enrollType", "cls", "seat", "secret", "committee"];
  A.download = function (name, text, type) {
    var blob = new Blob([type ? text : "\ufeff" + text], { type: type || "text/csv;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  };
  function csvCell(v) { v = String(v == null ? "" : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n\t]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  A.csvCell = csvCell;
  function parseCSV(t) {
    var rows = [], row = [], cur = "", q = false, sep = t.indexOf("\t") >= 0 && t.indexOf(",") < 0 ? "\t" : ",";
    t = t.replace(/^\ufeff/, "");
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === sep) { row.push(cur); cur = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; }
      else cur += c;
    }
    if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.join("").trim() !== ""; });
  }
  H.expStu = function () {
    var g = A.curGrade(), rows = [CSV_COLS.join(",")];
    A.studentsOf(g.id).forEach(function (s) { rows.push(CSV_KEYS.map(function (k) { return csvCell(s[k]); }).join(",")); });
    A.download("students-" + g.name + ".csv", rows.join("\r\n")); 
  };
  H.tplStu = function () {
    A.download("students-template.csv", CSV_COLS.join(",") + "\r\n" + ["طالب تجريبي مثال", "", "ذكر", "مستجد", "منتظم", "1/1", "", "", ""].join(","));
  };
  H.impStu = function () {
    var dlg = A.modal('<h3>استيراد الطلاب إلى ' + esc(A.curGrade().name) + '</h3><p>اختر ملف CSV (احفظ ملف Excel كـ CSV) بالأعمدة بالترتيب: ' + CSV_COLS.join(" - ") + '. السطر الأول عناوين.</p><input type="file" id="impFile" accept=".csv,.txt,text/csv"><p id="impRes" class="muted"></p>');
    $("#impFile", dlg).onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        var rows = parseCSV(String(r.result)).slice(1), g = A.curGrade(), add = 0, skip = 0;
        var seats = {}, nids = {};
        db.students.forEach(function (s) { if (s.seat) seats[s.seat] = 1; if (s.nid) nids[s.nid] = 1; });
        rows.forEach(function (c) {
          var o = {}; CSV_KEYS.forEach(function (k, i) { o[k] = (c[i] || "").trim(); });
          ["nid", "seat", "secret", "committee"].forEach(function (k) { o[k] = A.ar2en(o[k]); });
          if (!o.name || (o.seat && seats[o.seat]) || (o.nid && nids[o.nid])) { skip++; return; }
          o.gender = o.gender === "أنثى" ? "أنثى" : (A.nidInfo(o.nid) ? A.nidInfo(o.nid).gender : "ذكر");
          o.status = ["مستجد", "باقي", "دمج"].indexOf(o.status) >= 0 ? o.status : "مستجد";
          o.enrollType = ["منتظم", "منتسب", "خدمات"].indexOf(o.enrollType) >= 0 ? o.enrollType : "منتظم";
          o.id = A.uid(); o.gradeId = g.id; o.absent = false; o.religion = "مسلم";
          var inf = A.nidInfo(o.nid); if (inf) o.birth = inf.birth;
          if (o.seat) seats[o.seat] = 1; if (o.nid) nids[o.nid] = 1;
          db.students.push(o); add++;
        });
        A.save(); $("#impRes", dlg).textContent = "تمت إضافة " + add + " طالب، وتخطي " + skip + " (اسم فارغ أو رقم جلوس/قومي مكرر).";
        render();
      };
      r.readAsText(f, "utf-8");
    };
  };

  // ---------- seats & committees
  V.seats = function () {
    var g = A.curGrade();
    if (!g) return '<h2 class="ptitle">الجلوس واللجان</h2>' + needGrade("اختر المرحلة الدراسية أولًا.");
    var list = A.studentsOf(g.id);
    var h = '<h2 class="ptitle">أرقام الجلوس والأرقام السرية واللجان - ' + esc(g.name) + '</h2>';
    h += '<div class="card"><h3>1) أرقام الجلوس</h3><div class="row"><label>أول رقم جلوس<input id="seatStart" inputmode="numeric" value="' + (g.seatStart || (db.grades.indexOf(g) + 1) * 1000 + 1) + '"></label><label>الترتيب حسب<select id="seatOrder"><option value="name">الاسم أبجديًا</option><option value="cls">الفصل ثم الاسم</option></select></label><button class="primary" data-act="genSeats">توليد أرقام الجلوس</button><button data-act="clrSeats">مسح أرقام الجلوس</button></div></div>';
    h += '<div class="card"><h3>2) الأرقام السرية</h3><div class="row"><label>عدد الخانات<input id="secLen" inputmode="numeric" value="' + db.settings.seatDigits + '"></label><button class="primary" data-act="genSecrets">توليد أرقام سرية عشوائية غير مكررة</button><button data-act="clrSecrets">مسح الأرقام السرية</button></div><p class="muted">الأرقام السرية تُولد عشوائيًا بحيث لا تتكرر في كل المدرسة.</p></div>';
    h += '<div class="card"><h3>3) اللجان</h3><div class="toolbar"><button data-act="addCom">+ إضافة لجنة</button><button data-act="autoCom">إنشاء لجان تلقائيًا بسعة موحدة</button><button class="primary" data-act="distCom">توزيع طلاب هذا الصف على اللجان</button><button data-act="clrCom">إلغاء التوزيع</button></div>';
    h += '<div class="wrap"><table><thead><tr><th>رقم اللجنة</th><th>المقر</th><th>السعة</th><th>عدد طلاب هذا الصف</th><th>إجمالي الطلاب</th><th>إجراءات</th></tr></thead><tbody>';
    db.committees.forEach(function (c) {
      var mine = list.filter(function (s) { return String(s.committee) === String(c.no); }).length;
      var tot = db.students.filter(function (s) { return String(s.committee) === String(c.no); }).length;
      h += "<tr><td>" + esc(c.no) + "</td><td>" + esc(c.place) + "</td><td>" + c.cap + "</td><td>" + mine + '</td><td class="' + (tot > c.cap ? "bad" : "") + '">' + tot + '</td><td><button class="mini" data-act="editCom" data-id="' + c.id + '">تعديل</button><button class="mini del" data-act="delCom" data-id="' + c.id + '">حذف</button></td></tr>';
    });
    h += "</tbody></table></div>" + (db.committees.length ? "" : '<p class="empty">لا توجد لجان بعد.</p>') + "</div>";
    return h;
  };
  H.genSeats = function () {
    var g = A.curGrade(), start = parseInt(A.ar2en($("#seatStart").value), 10), ord = $("#seatOrder").value;
    if (isNaN(start) || start < 1) { A.toast("أول رقم جلوس غير صحيح"); return; }
    var list = A.studentsOf(g.id).slice();
    if (list.some(function (s) { return s.seat; }) && !A.confirm("سيتم استبدال أرقام الجلوس الحالية لهذا الصف. متابعة؟")) return;
    list.sort(function (a, b) { return (ord === "cls" ? (a.cls || "").localeCompare(b.cls || "", "ar", { numeric: true }) : 0) || (a.name || "").localeCompare(b.name || "", "ar"); });
    var used = {}; db.students.forEach(function (s) { if (s.gradeId !== g.id && s.seat) used[s.seat] = 1; });
    var n = start; list.forEach(function (s) { while (used[String(n)]) n++; s.seat = String(n++); });
    g.seatStart = start; A.save(); A.toast("تم توليد " + list.length + " رقم جلوس"); render();
  };
  H.clrSeats = function () { if (!A.confirm("مسح أرقام الجلوس لهذا الصف؟")) return; A.studentsOf(A.curGrade().id).forEach(function (s) { s.seat = ""; }); A.save(); render(); };
  H.genSecrets = function () {
    var g = A.curGrade(), len = parseInt(A.ar2en($("#secLen").value), 10);
    if (isNaN(len) || len < 3 || len > 9) { A.toast("عدد الخانات من 3 إلى 9"); return; }
    var list = A.studentsOf(g.id);
    if (list.some(function (s) { return s.secret; }) && !A.confirm("سيتم استبدال الأرقام السرية الحالية لهذا الصف. متابعة؟")) return;
    var used = {}; db.students.forEach(function (s) { if (s.gradeId !== g.id && s.secret) used[s.secret] = 1; });
    var lo = Math.pow(10, len - 1), span = 9 * lo, free = span - Object.keys(used).length;
    if (free < list.length) { A.toast("عدد الخانات صغير لا يكفي"); return; }
    var buf = new Uint32Array(1);
    list.forEach(function (s) {
      var v; do { crypto.getRandomValues(buf); v = String(lo + (buf[0] % span)); } while (used[v]);
      used[v] = 1; s.secret = v;
    });
    db.settings.seatDigits = len; A.save(); A.toast("تم توليد الأرقام السرية"); render();
  };
  H.clrSecrets = function () { if (!A.confirm("مسح الأرقام السرية لهذا الصف؟")) return; A.studentsOf(A.curGrade().id).forEach(function (s) { s.secret = ""; }); A.save(); render(); };
  function comFields() { return [{ k: "no", label: "رقم اللجنة", req: 1, digits: 1, inputmode: "numeric" }, { k: "place", label: "المقر (مثال: فصل 1/1)" }, { k: "cap", label: "السعة", digits: 1, inputmode: "numeric" }]; }
  function comValidate(cur) {
    return function (o) {
      if (!/^\d+$/.test(o.no)) return "رقم اللجنة رقم صحيح";
      if (!/^\d+$/.test(o.cap) || +o.cap < 1) return "السعة رقم أكبر من صفر";
      if (db.committees.some(function (c) { return c !== cur && String(c.no) === o.no; })) return "رقم اللجنة مستخدم";
      return "";
    };
  }
  H.addCom = function () {
    var next = db.committees.reduce(function (m, c) { return Math.max(m, +c.no); }, 0) + 1;
    A.openForm("إضافة لجنة", comFields(), { no: next, cap: 25 }, function (o) { db.committees.push({ id: A.uid(), no: o.no, place: o.place, cap: +o.cap }); db.committees.sort(function (a, b) { return a.no - b.no; }); A.save(); render(); }, comValidate(null));
  };
  H.editCom = function (el) {
    var c = db.committees.filter(function (x) { return x.id === el.dataset.id; })[0];
    A.openForm("تعديل لجنة", comFields(), c, function (o) { c.no = o.no; c.place = o.place; c.cap = +o.cap; db.committees.sort(function (a, b) { return a.no - b.no; }); A.save(); render(); }, comValidate(c));
  };
  H.delCom = function (el) {
    var c = db.committees.filter(function (x) { return x.id === el.dataset.id; })[0];
    if (!A.confirm("حذف اللجنة " + c.no + "؟ الطلاب الموزعون عليها سيصبحون بدون لجنة.")) return;
    db.students.forEach(function (s) { if (String(s.committee) === String(c.no)) s.committee = ""; });
    db.committees = db.committees.filter(function (x) { return x !== c; }); A.save(); render();
  };
  H.autoCom = function () {
    A.openForm("إنشاء لجان تلقائيًا", [{ k: "count", label: "عدد اللجان", digits: 1, inputmode: "numeric" }, { k: "cap", label: "سعة اللجنة", digits: 1, inputmode: "numeric" }], { count: 4, cap: 25 }, function (o) {
      if (db.committees.length && !A.confirm("سيتم استبدال اللجان الحالية. متابعة؟")) return;
      db.students.forEach(function (s) { s.committee = ""; });
      db.committees = []; for (var i = 1; i <= +o.count; i++) db.committees.push({ id: A.uid(), no: String(i), place: "", cap: +o.cap });
      A.save(); render();
    }, function (o) { return (+o.count >= 1 && +o.count <= 200 && +o.cap >= 1) ? "" : "أدخل عدد لجان وسعة صحيحين"; });
  };
  H.distCom = function () {
    var g = A.curGrade(), list = A.studentsOf(g.id).filter(function (s) { return s.seat; });
    if (!db.committees.length) { A.toast("أضف لجانًا أولًا"); return; }
    if (A.studentsOf(g.id).some(function (s) { return !s.seat; })) { A.toast("ولّد أرقام الجلوس أولًا. الطلاب بدون رقم جلوس لن يُوزعوا."); }
    var load = {}; db.committees.forEach(function (c) { load[c.no] = db.students.filter(function (s) { return s.gradeId !== g.id && String(s.committee) === String(c.no); }).length; });
    var ci = 0, left = 0;
    list.forEach(function (s) {
      while (ci < db.committees.length && load[db.committees[ci].no] >= db.committees[ci].cap) ci++;
      if (ci >= db.committees.length) { s.committee = ""; left++; return; }
      s.committee = String(db.committees[ci].no); load[db.committees[ci].no]++;
    });
    A.save(); A.toast(left ? "سعة اللجان لا تكفي: " + left + " طالب بدون لجنة" : "تم توزيع الطلاب"); render();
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
    var list = A.studentsOf(g.id).filter(function (s) {
      if (state.mc && s.cls !== state.mc) return false;
      if (isR2 && A.calc(s, "yr").result !== "دور ثان") return false;
      var q = A.ar2en(state.mq).toLowerCase();
      return !q || (s.name + " " + s.nid + " " + s.seat).toLowerCase().indexOf(q) >= 0;
    });
    var h = '<h2 class="ptitle">رصد الدرجات - ' + esc(g.name) + " - " + A.TERMS[term] + "</h2>";
    h += '<div class="toolbar"><div class="seg"><button data-act="mode" data-m="a" class="' + (mode === "a" ? "on" : "") + '">التقييمات</button><button data-act="mode" data-m="w" class="' + (mode === "w" ? "on" : "") + '">الامتحانات التحريرية</button></div><button data-act="mundo"' + (A.canUndo() ? "" : " disabled") + '>↶ تراجع</button><button data-act="mredo"' + (A.canRedo() ? "" : " disabled") + '>↷ إعادة</button><button data-act="clrMarks">مسح درجات هذا الوضع</button><button data-act="printMarks">طباعة كشف الرصد</button></div>';
    h += '<div class="bar"><input id="mq" type="search" placeholder="بحث بالاسم أو رقم الجلوس..." value="' + esc(state.mq) + '"><select id="mc">' + opt(classesOf(g.id), state.mc, "كل الفصول") + '</select><span class="count">' + list.length + ' طالب. اكتب "غ" للغائب في المادة. الفاصلة العشرية مقبولة.</span></div>';
    if (isR2) h += '<p class="note">الدور الثاني: يظهر فقط طلاب الدور الثاني، وتُرصد درجتهم في المواد التي رسبوا فيها فقط (الدرجة الكلية للمادة).</p>';
    h += '<div class="wrap tall"><table class="marks" id="mtbl" data-term="' + term + '" data-mode="' + mode + '"><thead><tr><th rowspan="2">م</th><th rowspan="2">الاسم</th><th rowspan="2">الجلوس</th><th rowspan="2">السري</th><th rowspan="2">الفصل</th>';
    subs.forEach(function (s) { h += '<th>' + esc(s.name) + "</th>"; });
    if (!isR2) h += '<th rowspan="2">المجموع</th><th rowspan="2">%</th><th rowspan="2">التقدير</th>';
    h += '<th rowspan="2">النتيجة</th></tr><tr>';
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
    var h = '<tr data-sid="' + st.id + '" class="' + (st.absent ? "absent" : "") + '"><td>' + (i + 1) + "</td><td>" + esc(st.name) + "</td><td>" + esc(st.seat) + "</td><td>" + esc(st.secret) + "</td><td>" + esc(st.cls) + "</td>";
    var yr = isR2 ? A.calc(st, "yr") : null, yrFail = {};
    if (yr) yr.fails.forEach(function (s) { yrFail[s.id] = 1; });
    subs.forEach(function (s) {
      var field = isR2 ? "w" : mode, max = isR2 ? s.a + s.w : (mode === "a" ? s.a : s.w);
      var m = A.getMark(term, st.id, s.id), v = m[field];
      var dis = max <= 0 || st.absent || (isR2 && !yrFail[s.id]);
      h += '<td class="' + (dis ? "dis" : "") + '"><input class="mi" data-sub="' + s.id + '" data-max="' + max + '" value="' + (v == null ? "" : esc(v)) + '"' + (dis ? " disabled" : "") + ' inputmode="decimal"></td>';
    });
    if (!isR2) h += '<td class="tot">' + c.total + '</td><td class="pct">' + c.pct + '</td><td class="gr">' + esc(c.grade) + "</td>";
    h += '<td class="res ' + resClass(c.result) + '">' + esc(c.result) + "</td></tr>";
    return h;
  }
  function resClass(r) { return r === "ناجح" ? "ok" : (r === "راسب" || r === "متعثر") ? "bad" : r === "دور ثان" ? "mid" : ""; }
  V.marks_after = function () {
    var tbl = $("#mtbl"); if (!tbl) return;
    tbl.addEventListener("change", function (e) {
      var inp = e.target; if (!inp.classList.contains("mi")) return;
      if (tbl.dataset.term !== db.ui.term || tbl.dataset.mode !== db.ui.mode) return;
      var tr = inp.closest("tr"), st = A.student(tr.dataset.sid), term = db.ui.term, field = term === "r2" ? "w" : db.ui.mode;
      var v = A.num(inp.value), max = +inp.dataset.max;
      if (v === undefined || (typeof v === "number" && v > max)) {
        inp.classList.add("badv"); A.toast(v === undefined ? "قيمة غير صحيحة" : "الدرجة أكبر من النهاية العظمى (" + max + ")");
        var cur = A.getMark(term, st.id, inp.dataset.sub)[field]; inp.value = cur == null ? "" : cur; setTimeout(function () { inp.classList.remove("badv"); }, 1200); return;
      }
      A.snap(); A.setMark(term, st.id, inp.dataset.sub, field, v); A.save(true); db.ui.dirty++;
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
    var cnt = { "ناجح": 0, "دور ثان": 0, "راسب": 0, "متعثر": 0, "غائب": 0, "غير مكتمل": 0 };
    rows.forEach(function (x) { cnt[x.c.result] = (cnt[x.c.result] || 0) + 1; });
    var done = rows.filter(function (x) { return x.c.complete && x.c.result !== "غائب"; });
    var tots = done.map(function (x) { return x.c.pct; });
    var avg = tots.length ? A.r1(tots.reduce(function (a, b) { return a + b; }, 0) / tots.length) : 0;
    var h = '<h2 class="ptitle">النتيجة والإحصاء - ' + esc(g.name) + " - " + A.TERMS[term] + "</h2>";
    h += '<div class="toolbar"><button data-act="expRes">تصدير النتيجة CSV</button><a class="btn" href="#print">المطبوعات</a></div>';
    h += '<div class="stats"><div class="stat ok"><b>' + A.d(cnt["ناجح"]) + '</b><span>ناجح</span></div>' + (term === "t1" ? '<div class="stat bad"><b>' + A.d(cnt["متعثر"]) + "</b><span>متعثر</span></div>" : '<div class="stat"><b>' + A.d(cnt["دور ثان"]) + '</b><span>دور ثان</span></div><div class="stat bad"><b>' + A.d(cnt["راسب"]) + "</b><span>راسب</span></div>") +
      '<div class="stat"><b>' + A.d(cnt["غائب"]) + '</b><span>غائب</span></div><div class="stat"><b>' + A.d(cnt["غير مكتمل"]) + '</b><span>غير مكتمل</span></div><div class="stat"><b>' + A.d(avg) + '%</b><span>متوسط النسبة المئوية</span></div><div class="stat"><b>' + A.d(done.length ? A.r1(cnt["ناجح"] / done.length * 100) : 0) + '%</b><span>نسبة النجاح</span></div></div>';
    if (term !== "r2" && subs.length) {
      h += '<div class="card"><h3>إحصاء المواد</h3><div class="wrap"><table><thead><tr><th>المادة</th><th>المتوسط</th><th>الأعلى</th><th>الأدنى</th><th>نسبة النجاح</th><th>عدد الراسبين</th></tr></thead><tbody>';
      subs.forEach(function (s) {
        var vals = [], p = 0;
        rows.forEach(function (x) { var r = x.c.rows.filter(function (y) { return y.sub.id === s.id; })[0]; if (r && r.t != null && !x.s.absent) { vals.push(r.t); if (r.pass) p++; } });
        h += "<tr><td>" + esc(s.name) + "</td><td>" + A.d(vals.length ? A.r1(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length) : "-") + "</td><td>" + A.d(vals.length ? Math.max.apply(null, vals) : "-") + "</td><td>" + A.d(vals.length ? Math.min.apply(null, vals) : "-") + "</td><td>" + A.d(vals.length ? A.r1(p / vals.length * 100) + "%" : "-") + "</td><td>" + A.d(vals.length - p) + "</td></tr>";
      });
      h += "</tbody></table></div></div>";
    }
    h += '<div class="wrap"><table class="wide"><thead><tr><th>الترتيب</th><th>الاسم</th><th>الجلوس</th>' + (term === "r2" ? "" : "<th>المجموع</th><th>النسبة</th><th>التقدير</th>") + "<th>النتيجة</th><th>ملاحظات</th></tr></thead><tbody>";
    var order = rows.slice().sort(function (a, b) { return (ranks[a.s.id] || 9999) - (ranks[b.s.id] || 9999) || A.cmpStudent(a.s, b.s); });
    order.forEach(function (x) {
      var note = x.c.fails.length ? "رسوب في: " + x.c.fails.map(function (s) { return s.name; }).join("، ") : (x.c.missing ? "درجات ناقصة" : (x.c.result === "ناجح" && x.c.pct >= 95 ? "متفوق" : ""));
      h += "<tr><td>" + A.d(ranks[x.s.id] || "-") + "</td><td>" + esc(x.s.name) + "</td><td>" + A.d(x.s.seat) + "</td>" + (term === "r2" ? "" : "<td>" + A.d(x.c.total) + " / " + A.d(x.c.max) + "</td><td>" + A.d(x.c.pct) + "%</td><td>" + esc(x.c.grade) + "</td>") + '<td class="' + resClass(x.c.result) + '">' + esc(x.c.result) + "</td><td>" + esc(note) + "</td></tr>";
    });
    h += "</tbody></table></div>";
    if (!rows.length) h += '<p class="empty">لا توجد بيانات.</p>';
    return h;
  };
  H.expRes = function () {
    var g = A.curGrade(), term = db.ui.term, subs = A.subjectsOf(g.id);
    var head = ["الاسم", "رقم الجلوس"].concat(subs.map(function (s) { return s.name; })).concat(["المجموع", "النهاية العظمى", "النسبة", "التقدير", "النتيجة"]);
    var out = [head.map(A.csvCell).join(",")];
    A.studentsOf(g.id).forEach(function (s) {
      var c = A.calc(s, term); if (c.na) return;
      var row = [s.name, s.seat].concat(c.rows.map(function (r) { return r.t == null ? "" : r.t; })).concat([c.total, c.max, c.pct, c.grade, c.result]);
      out.push(row.map(A.csvCell).join(","));
    });
    A.download("results-" + g.name + "-" + term + ".csv", out.join("\r\n"));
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
    return '<h2 class="ptitle">النسخ الاحتياطي والاسترجاع</h2><div class="card"><p>البيانات محفوظة داخل المتصفح على هذا الجهاز فقط. إذا فعّلت كلمة المرور من الإعدادات فهي مشفّرة والنسخة الاحتياطية تُشفَّر بنفس الكلمة (ولا تُسترجع كلمة المرور إذا نُسيت). إذا مُسحت بيانات المتصفح أو تغير الجهاز تضيع. احفظ النسخة في مكان آمن.</p><p>آخر نسخة احتياطية: <b>' + esc(lb) + '</b></p><div class="toolbar"><button class="primary" data-act="backup">حفظ نسخة احتياطية (ملف)</button><button data-act="restore">استرجاع نسخة احتياطية</button><input type="file" id="fileRestore" accept=".json,application/json" hidden></div><p class="muted">ملف النسخة يحتوي أسماء وأرقام قومية للطلاب. لا ترسله لأحد ولا ترفعه على الإنترنت.</p></div>';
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
          if (!A.confirm("سيتم استبدال كل البيانات الحالية بالنسخة (" + (d.students || []).length + " طالب). متابعة؟")) return;
          if (d.v !== 2) { var b = A.blank(); b.students = d.students.map(function (x) { x.id = x.id || A.uid(); return x; }); d = b; d.migrated = true; }
          Object.keys(db).forEach(function (k) { delete db[k]; }); Object.assign(db, d);
          var bl = A.blank(); Object.keys(bl).forEach(function (k) { if (db[k] == null) db[k] = bl[k]; });
          Object.keys(bl.settings).forEach(function (k) { if (db.settings[k] == null) db.settings[k] = bl.settings[k]; });
          Object.keys(bl.ui).forEach(function (k) { if (db.ui[k] == null) db.ui[k] = bl.ui[k]; });
          ["t1", "t2", "r2"].forEach(function (t) { if (!db.marks[t]) db.marks[t] = {}; });
          db.ui.dirty = 0; A.save(true); A.toast("تم استرجاع النسخة"); render();
        } catch (err) { alert("الملف غير صالح"); }
        }
      };
      r.readAsText(f); e.target.value = "";
    };
  };
  H.backup = function () {
    A.exportBackup().then(function () { db.ui.lastBackup = Date.now(); db.ui.dirty = 0; A.save(true); A.toast("تم تنزيل النسخة الاحتياطية المشفرة"); render(); });
  };
  H.restore = function () { $("#fileRestore").click(); };

  // ---------- settings
  V.settings = function () {
    var s = db.settings;
    var h = '<h2 class="ptitle">ضبط وتهيئة النظام</h2><div class="card"><h3>قواعد النجاح</h3><div class="grid3"><label>نسبة النجاح في المادة %<input data-set="passPct" data-n="1" value="' + s.passPct + '"></label><label>أقصى عدد مواد للرسوب فيها وله دور ثان<input data-set="maxFails" data-n="1" value="' + s.maxFails + '"></label><label class="chk"><input type="checkbox" data-set="indic"' + (s.indic ? " checked" : "") + '> عرض الأرقام بالهندية (٠١٢) في النتيجة والمطبوعات</label></div><p class="muted">القواعد الافتراضية عامة. راجع قرارات الوزارة والإدارة التعليمية لصفك وعدّلها هنا.</p></div>';
    h += '<div class="card"><h3>التقديرات (النسبة المئوية الدنيا لكل تقدير)</h3><div class="wrap"><table><thead><tr><th>التقدير</th><th>من نسبة %</th><th></th></tr></thead><tbody>';
    s.scale.forEach(function (x, i) { h += '<tr><td><input data-sc="l" data-i="' + i + '" value="' + esc(x.label) + '"></td><td><input data-sc="m" data-i="' + i + '" value="' + x.min + '"></td><td><button class="mini del" data-act="delScale" data-i="' + i + '">حذف</button></td></tr>'; });
    h += '</tbody></table></div><div class="toolbar"><button data-act="addScale">+ إضافة تقدير</button><button data-act="defScale">استعادة الافتراضي</button></div></div>';
    h += A.accountCard();
    h += '<div class="card"><h3>بيانات تجريبية والمسح</h3><div class="toolbar"><button data-act="demo">تحميل بيانات تجريبية (طلاب وهميون)</button><button class="del" data-act="wipe">مسح كل البيانات</button></div><p class="muted">البيانات التجريبية تُضاف للصف الحالي لتجربة النظام فقط.</p></div>';
    return h;
  };
  H.addScale = function () { db.settings.scale.push({ min: 0, label: "تقدير جديد" }); A.save(); render(); };
  H.defScale = function () { db.settings.scale = JSON.parse(JSON.stringify(A.SCALE)); A.save(); render(); };
  H.delScale = function (el) { if (db.settings.scale.length <= 1) return; db.settings.scale.splice(+el.dataset.i, 1); A.save(); render(); };
  H.wipe = function () {
    var t = window.prompt("لمسح كل بيانات النظام اكتب كلمة: مسح");
    if (t !== "مسح") return;
    var b = A.blank(); Object.keys(db).forEach(function (k) { delete db[k]; }); Object.assign(db, b); A.save(true); location.hash = "#home"; render();
  };
  H.demo = function () {
    var g = A.curGrade(); if (!g) { A.toast("اختر المرحلة أولًا"); return; }
    var first = ["أحمد", "محمد", "محمود", "مريم", "سلمى", "يوسف", "نور", "عمر", "هنا", "كريم", "ليلى", "علي", "ياسمين", "آدم", "فاطمة"], mid = ["حسن", "إبراهيم", "سعيد", "طارق", "خالد", "مصطفى", "عادل", "ناصر"], last = ["عبد الله", "السيد", "عثمان", "فتحي", "رمضان", "جمال"];
    var n = 0; for (var i = 0; i < 20; i++) {
      var nm = first[i % first.length] + " " + mid[(i * 3) % mid.length] + " " + last[(i * 5) % last.length];
      db.students.push({ id: A.uid(), gradeId: g.id, name: nm + " (تجريبي)", nid: "", gender: i % 2 ? "أنثى" : "ذكر", status: "مستجد", enrollType: "منتظم", religion: "مسلم", cls: "1/" + (1 + i % 2), seat: "", secret: "", committee: "", absent: false }); n++;
    }
    A.save(); A.toast("تمت إضافة " + n + " طالب تجريبي"); render();
  };

  // ---------- help
  V.help = function () {
    return '<h2 class="ptitle">التعليمات</h2><div class="card"><ol class="steps plain"><li><b>بيانات المدرسة:</b> اكتب اسم المدرسة والإدارة، اختر المرحلة، وارفع الشعار.</li><li><b>الصفوف والمواد:</b> راجع المواد ودرجاتها (تقييمات وتحريري) لكل صف وعدّلها.</li><li><b>بيانات الطلاب:</b> أضف الطلاب أو استوردهم من ملف CSV. الرقم القومي يملأ النوع وتاريخ الميلاد تلقائيًا.</li><li><b>الجلوس واللجان:</b> ولّد أرقام الجلوس والأرقام السرية ووزّع الطلاب على اللجان.</li><li><b>رصد الدرجات:</b> اختر الصف والفصل الدراسي من الشريط العلوي، ثم التقييمات أو التحريري، واكتب الدرجات. Enter ينتقل للطالب التالي.</li><li><b>فحص الأخطاء:</b> راجع التكرار والنواقص قبل الطباعة.</li><li><b>النتيجة والإحصاء:</b> الترتيب والنجاح والرسوب والدور الثاني والمجموع السنوي.</li><li><b>المطبوعات:</b> شيت الكنترول، شهادات الدرجات، شهادات التقدير، بطاقات الجلوس، كشوف اللجان، أغلفة الأوراق، إخطارات أولياء الأمور.</li><li><b>النسخ الاحتياطي:</b> احفظ ملف نسخة بعد كل جلسة.</li></ol></div><div class="card warn"><b>تنبيه:</b> البيانات تُخزّن في هذا المتصفح فقط وبدون كلمة سر. أي شخص يفتح هذا الجهاز يرى الطلاب وأرقامهم القومية. لا تستخدم النظام على جهاز مشترك، وراجع مع إدارة المدرسة قواعد حفظ بيانات الطلاب.</div>';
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
    else if (t.id === "ss") { state.ss = t.value; render(); }
    else if (t.id === "sa") { state.sa = t.value; render(); }
    else if (t.id === "mc") { state.mc = t.value; render(); }
    else if (t.id === "ctxGrade") { db.ui.grade = t.value; state.sc = state.mc = ""; A.save(true); render(); }
    else if (t.id === "ctxTerm") { db.ui.term = t.value; A.save(true); render(); }
    else if (t.hasAttribute("data-abs")) { var s = A.student(t.dataset.abs); s.absent = t.checked; A.save(); render(); }
    else if (t.hasAttribute("data-set")) {
      var k = t.dataset.set;
      if (t.type === "checkbox") db.settings[k] = t.checked;
      else if (t.dataset.n) { var n = parseFloat(A.ar2en(t.value)); if (isNaN(n) || n < 0 || (k === "passPct" && n > 100)) { A.toast("قيمة غير صحيحة"); render(); return; } db.settings[k] = n; }
      else db.settings[k] = t.value.trim();
      A.save(); renderShell(); if (k === "school") $("#ctxSchool").textContent = db.settings.school || "كنترول المدرسة";
    } else if (t.hasAttribute("data-sc")) {
      var i = +t.dataset.i, x = db.settings.scale[i];
      if (t.dataset.sc === "l") x.label = t.value.trim(); else { var m = parseFloat(A.ar2en(t.value)); if (isNaN(m) || m < 0 || m > 100) { A.toast("النسبة من 0 إلى 100"); render(); return; } x.min = m; }
      A.save();
    }
  });
  document.addEventListener("click", function (e) {
    if (e.target.id === "bkGo") location.hash = "#backup";
  });
  A.boot = render;
})();