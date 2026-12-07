/* نشر النتيجة على صفحة HTML عامة داخل نفس مستودع الموقع (GitHub Pages) */
(function () {
  var A = App, K = "ec_pub_v1";

  A.pubCfg = function () { try { return JSON.parse(localStorage.getItem(K) || "{}") || {}; } catch (e) { return {}; } };
  A.pubSet = function (o) { var c = A.pubCfg(); Object.keys(o).forEach(function (k) { if (o[k] == null) delete c[k]; else c[k] = o[k]; }); localStorage.setItem(K, JSON.stringify(c)); return c; };
  A.pubRepo = function () { return A.pubCfg().repo || "amr-sheirf/results"; };
  A.pubBase = function () {
    var c = A.pubCfg();
    if (c.base) return c.base;
    if (/github\.io$/i.test(location.hostname || "")) return location.origin + location.pathname.replace(/[^\/]*$/, "");
    return "https://amr-sheirf.github.io/results/";
  };
  A.pubTermName = function (t) { return t === "t1" ? "الفصل الدراسي الأول" : t === "t2" ? "الفصل الدراسي الثاني" : "النتيجة السنوية (آخر العام)"; };
  A.pubFile = function (t) { return (t === "t1" ? "term1" : t === "t2" ? "term2" : "year") + ".html"; };
  A.pubLink = function (t) { return A.pubBase() + A.pubFile(t); };

  // ---- فحص اكتمال البيانات قبل النشر: أي خانة فاضية = ناقصة
  A.pubCheck = function (term) {
    var terms = term === "yr" ? ["t1", "t2"] : [term], miss = [], warn = [];
    A.db.grades.forEach(function (g) {
      var subs = A.subjectsOf(g.id), list = A.studentsOf(g.id);
      if (!subs.length || !list.length) return;
      list.forEach(function (st) {
        var bad = [];
        terms.forEach(function (tm) {
          subs.forEach(function (sub) {
            var m = A.getMark(tm, st.id, sub.id), p = [];
            if (sub.a > 0 && (m.a == null || m.a === "")) p.push("التحريري");
            if (sub.w > 0 && (m.w == null || m.w === "")) p.push("الأعمال");
            if (p.length) bad.push(sub.name + (term === "yr" ? " (" + (tm === "t1" ? "الفصل الأول" : "الفصل الثاني") + ")" : "") + ": " + p.join(" و"));
          });
        });
        if (bad.length) miss.push({ grade: g.name, name: st.name, seat: st.seat || "", items: bad });
      });
      list.forEach(function (st) { if (!String(st.seat || "").trim()) warn.push({ grade: g.name, name: st.name, msg: "من غير رقم جلوس — البحث برقم الجلوس مش هيلاقيه" }); });
    });
    var s = A.db.settings || {};
    if (!String(s.school || "").trim()) warn.push({ grade: "", name: "بيانات المدرسة", msg: "اسم المدرسة فاضي" });
    if ((+s.days1 || 0) + (+s.days2 || 0) <= 0) warn.push({ grade: "", name: "أيام الدراسة", msg: "أيام الدراسة غير مضبوطة — نسبة الحضور مش هتظهر" });
    return { missing: miss, warn: warn };
  };

  A.pubB64 = function (str) {
    var bytes = new TextEncoder().encode(str), bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  };

  // ---- بناء صفحة HTML مستقلة (بدون أي ملفات خارجية)
  A.pubBuild = function (term) {
    var db = A.db, s = db.settings || {}, rows = [];
    db.grades.forEach(function (g) {
      var subs = A.subjectsOf(g.id);
      if (!subs.length) return;
      A.studentsOf(g.id).forEach(function (st) {
        var c = A.calc(st, term), at = A.att(st);
        rows.push({
          g: g.name, n: st.name, k: st.cls || "", s: String(st.seat || ""),
          t: c.total, m: c.max, p: c.pct, gr: c.grade || "", r: c.result,
          at: at && at.fail ? at.pct : null,
          nt: c.result === "غايب" ? "غايب في كل المواد" : (c.fails.length ? ((term === "t1" ? "دون المستوى في: " : "دور ثاني في: ") + c.fails.map(function (x) { return x.name; }).join("، ")) : (c.missing ? "درجات ناقصة" : "")),
          d: c.rows.map(function (r) { return [r.sub.name, r.t == null ? "—" : r.t, r.sub.a + r.sub.w, r.status || "", r.sub.inTotal ? 1 : 0]; })
        });
      });
    });
    var data = {
      school: s.school || "", admin: s.admin || "", dir: s.directorate || "", year: s.year || "",
      term: term, label: A.pubTermName(term), at: new Date().toISOString().slice(0, 16).replace("T", " "), rows: rows
    };
    return "<!doctype html>\n<html lang=\"ar\" dir=\"rtl\"><head><meta charset=\"utf-8\">\n" +
      "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<meta name=\"robots\" content=\"noindex,nofollow\">\n" +
      "<title>" + esc(data.label) + " - " + esc(data.school) + "</title>\n<style>" + CSS + "</style></head><body>\n" +
      "<header><div class=\"wrap\"><div class=\"sch\">" + esc(data.school) + "</div><div class=\"sub\">" +
      esc([data.admin, data.dir].filter(Boolean).join(" — ")) + "</div><div class=\"badge\">" + esc(data.label) +
      (data.year ? " — العام الدراسي " + esc(data.year) : "") + "</div></div></header>\n" +
      "<main class=\"wrap\"><div class=\"search\"><input id=\"q\" type=\"search\" autocomplete=\"off\" placeholder=\"اكتب اسم الطالب أو رقم الجلوس\">" +
      "<div id=\"hint\"></div></div><div id=\"out\"></div></main>\n" +
      "<footer class=\"wrap\">آخر تحديث: " + esc(data.at) + " — عدد الطلاب: " + rows.length + "</footer>\n" +
      "<script>var DATA=" + JSON.stringify(data).replace(/</g, "\\u003c") + ";" + PAGEJS + "<\/script>\n</body></html>";
  };

  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }

  var CSS = "body{margin:0;font-family:'Segoe UI',Tahoma,Arial,sans-serif;background:#f6f2ea;color:#2b2b2b}" +
    ".wrap{max-width:900px;margin:0 auto;padding:0 14px}" +
    "header{background:#2B2B40;color:#fff;padding:18px 0 16px;border-bottom:5px solid #E8B23A}" +
    ".sch{font-size:22px;font-weight:700}.sub{opacity:.8;font-size:13px;margin-top:3px}" +
    ".badge{display:inline-block;margin-top:10px;background:#E8B23A;color:#2B2B40;font-weight:700;padding:6px 14px;border-radius:999px;font-size:14px}" +
    ".search{margin:18px 0 10px;background:#fff;border:1px solid #e3d9c6;border-radius:14px;padding:12px}" +
    "#q{width:100%;box-sizing:border-box;font:inherit;font-size:17px;padding:12px 14px;border:2px solid #d8cbb2;border-radius:10px;background:#fffdf8}" +
    "#q:focus{outline:none;border-color:#E8B23A}" +
    "#hint{font-size:13px;color:#6b6357;margin-top:8px}" +
    ".card{background:#fff;border:1px solid #e3d9c6;border-radius:14px;padding:14px;margin:12px 0}" +
    ".top{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;border-bottom:1px dashed #e3d9c6;padding-bottom:10px}" +
    ".nm{font-size:19px;font-weight:700}.meta{font-size:13px;color:#6b6357}" +
    ".res{font-weight:700;padding:5px 12px;border-radius:999px;font-size:14px;background:#eee}" +
    ".ok{background:#e5f5e5;color:#1d6b1d}.bad{background:#fde7e7;color:#a11}.mid{background:#fff2d8;color:#8a5a00}" +
    ".grid{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}" +
    ".cell{background:#faf6ee;border:1px solid #ece2cf;border-radius:10px;padding:7px 12px;font-size:14px}" +
    ".cell b{display:block;font-size:12px;color:#6b6357;font-weight:600}" +
    "table{width:100%;border-collapse:collapse;font-size:14px;margin-top:6px}" +
    "th,td{border:1px solid #ece2cf;padding:6px 8px;text-align:center}th{background:#f5eddd;font-size:13px}" +
    "td.n{text-align:right}.out{color:#8a5a00}tr.o td{background:#fdfaf3}" +
    ".note{margin-top:10px;font-size:13px;color:#8a5a00}" +
    ".empty{text-align:center;color:#6b6357;padding:26px;font-size:15px}" +
    "footer{color:#6b6357;font-size:12px;padding:18px 14px 30px;text-align:center}" +
    "@media print{header{background:#fff;color:#000}.search{display:none}}";

  var PAGEJS =
    "var AR='٠١٢٣٤٥٦٧٨٩';function en(x){return String(x).replace(/[٠-٩]/g,function(d){return AR.indexOf(d)});}" +
    "function nz(x){return en(x).toLowerCase().replace(/[\\u064B-\\u0652\\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\\s+/g,' ').trim();}" +
    "function resClass(r){return r==='ناجح'?'ok':(r==='دور ثان'?'mid':'bad');}" +
    "function card(x){var h='<div class=\"card\"><div class=\"top\"><div><div class=\"nm\">'+esc(x.n)+'</div><div class=\"meta\">'+(x.s?'جلوس '+esc(x.s)+' · ':'')+esc(x.g)+(x.k?' · '+esc(x.k):'')+'</div></div><div class=\"res '+resClass(x.r)+'\">'+esc(x.r)+'</div></div>';" +
    "h+='<div class=\"grid\"><div class=\"cell\"><b>المجموع</b>'+esc(x.t)+' / '+esc(x.m)+'</div><div class=\"cell\"><b>النسبة</b>'+esc(x.p)+'%</div>'+(x.gr?'<div class=\"cell\"><b>التقدير</b>'+esc(x.gr)+'</div>':'')+(x.at!=null?'<div class=\"cell\"><b>نسبة الحضور</b>'+esc(x.at)+'%</div>':'')+'</div>';" +
    "h+='<table><thead><tr><th>المادة</th><th>الدرجة</th><th>من</th><th>الحالة</th></tr></thead><tbody>';" +
    "x.d.forEach(function(r){h+='<tr class=\"'+(r[4]?'':'o')+'\"><td class=\"n\">'+esc(r[0])+(r[4]?'':' <small>(خارج المجموع)</small>')+'</td><td>'+esc(r[1])+'</td><td>'+esc(r[2])+'</td><td class=\"out\">'+esc(r[3])+'</td></tr>';});" +
    "h+='</tbody></table>'+(x.nt?'<div class=\"note\">'+esc(x.nt)+'</div>':'')+'</div>';return h;}" +
    "function esc(s){return String(s==null?'':s).replace(/[&<>\"]/g,function(c){return ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'})[c]});}" +
    "var q=document.getElementById('q'),out=document.getElementById('out'),hint=document.getElementById('hint');" +
    "function run(){var v=nz(q.value);if(!v){out.innerHTML='<div class=\"empty\">اكتب اسم الطالب أو رقم الجلوس لعرض النتيجة</div>';hint.textContent='عدد الطلاب في الصفحة: '+DATA.rows.length;return;}" +
    "var hit=DATA.rows.filter(function(x){return nz(x.n).indexOf(v)>=0||en(x.s).indexOf(en(v))>=0;});" +
    "hit.sort(function(a,b){return nz(a.n).localeCompare(nz(b.n),'ar');});" +
    "hint.textContent=hit.length?('نتيجة البحث: '+hit.length+' طالب'):'مفيش طالب بالاسم أو رقم الجلوس ده';" +
    "out.innerHTML=hit.length?hit.map(card).join(''):'<div class=\"empty\">مفيش نتيجة مطابقة. راجع الاسم أو رقم الجلوس.</div>';}" +
    "q.addEventListener('input',run);run();";

  // ---- نافذة النشر
  A.pubDialog = function (term) {
    var dlg = A.$("#dlg"), E = A.esc, link = A.pubLink(term), cfg = A.pubCfg(), chk = A.pubCheck(term);
    var h = '<div class="mbody"><h3>' + E(A.pubTermName(term)) + '</h3>';
    if (chk.missing.length) {
      h += '<div class="card"><b>مش هينفع النشر دلوقتي — فيه بيانات ناقصة:</b><ul style="margin:8px 18px 0;padding:0">';
      chk.missing.slice(0, 12).forEach(function (m) {
        h += '<li style="margin:4px 0">' + E(m.name) + (m.seat ? ' (جلوس ' + E(m.seat) + ')' : '') + ' — ' + E(m.grade) + ': ' + E(m.items.join('، ')) + '</li>';
      });
      h += '</ul>' + (chk.missing.length > 12 ? '<p class="muted">وكمان ' + A.d(chk.missing.length - 12) + ' طالب فيهم نفس المشكلة.</p>' : '') + '</div>';
    }
    if (chk.warn.length) {
      h += '<div class="card"><b>ملاحظات (مش هتمنع النشر):</b><ul style="margin:8px 18px 0;padding:0">';
      chk.warn.slice(0, 6).forEach(function (m) { h += '<li style="margin:4px 0">' + E(m.name) + ': ' + E(m.msg) + '</li>'; });
      h += '</ul>' + (chk.warn.length > 6 ? '<p class="muted">و' + A.d(chk.warn.length - 6) + ' ملاحظة كمان.</p>' : '') + '</div>';
    }
    h += '<div class="card"><label>رابط الموقع العام (اللينك اللي بيتنشر عليه — GitHub Pages أو Cloudflare Pages)</label><input id="pbase" value="' + E(A.pubBase()) + '" style="width:100%" placeholder="https://example.pages.dev/">';
    h += '<label>المستودع على جيت هاب</label><input id="prepo" value="' + E(A.pubRepo()) + '" style="width:100%">';
    h += '<label>توكن جيت هاب (يتحفظ على الجهاز ده بس، ومش بيتحط في النسخة الاحتياطية)</label><input id="ptok" type="password" style="width:100%" placeholder="' + (cfg.token ? 'محفوظ بالفعل — سيب الحقل فاضي لو مش عايز تغيّره' : 'ghp_… الصقه هنا مرة واحدة') + '">';
    h += '<div class="actions"><button class="primary" id="pgo"' + (chk.missing.length ? ' disabled' : '') + '>نشر / تحديث الصفحة</button><button id="pdel">إلغاء النشر</button><button id="pcopy">نسخ الرابط</button><button id="pclose">إغلاق</button></div>';
    h += '<p id="pmsg" class="muted"></p></div></div>';
    dlg.innerHTML = h;
    var msg = A.$("#pmsg", dlg);
    function normBase(v) { v = String(v || "").trim(); if (!v) return ""; if (!/\/$/.test(v)) v += "/"; return v; }
    function saveCfg() {
      var t = A.$("#ptok", dlg).value.trim(), r = A.$("#prepo", dlg).value.trim(), b = normBase(A.$("#pbase", dlg).value);
      if (t) A.pubSet({ token: t });
      if (r && r !== A.pubRepo()) A.pubSet({ repo: r });
      if (b) A.pubSet({ base: b }); else A.pubSet({ base: null });
      link = A.pubLink(term);
    }
    A.$("#pbase", dlg).oninput = function () {
      var b = normBase(this.value); if (!b) return;
      link = b + A.pubFile(term);
    };
    A.$("#pclose", dlg).onclick = function () { dlg.close(); };
    A.$("#pcopy", dlg).onclick = function () {
      var done = function () { msg.textContent = "تم نسخ الرابط"; };
      var fb = function () {
        try {
          var t = document.createElement("textarea"); t.value = link; t.style.position = "fixed"; t.style.opacity = "0";
          document.body.appendChild(t); t.select(); document.execCommand("copy"); document.body.removeChild(t); done();
        } catch (e) { msg.textContent = "مش قادر أنسخ تلقائيًا."; }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, fb); else fb();
    };
    A.$("#pgo", dlg).onclick = function () {
      saveCfg();
      if (!A.pubCfg().token) { msg.textContent = "لازم تلصق توكن جيت هاب مرة واحدة الأول."; return; }
      msg.textContent = "بيتم النشر…";
      A.pubPush(term, function (ok, code, j) {
        if (ok) msg.textContent = "تم النشر ✅ — الصفحة بتظهر خلال دقيقة تقريبًا. اضغط «نسخ الرابط» وخده.";
        else msg.textContent = "فشل النشر: " + ((j && (j.message || (j.error && j.error.message))) || ("كود " + code)) + (code === 401 ? " — التوكن مش صح أو منتهي." : code === 404 ? " — المستودع مش موجود أو التوكن مالوش صلاحية عليه." : "");
      });
    };
    A.$("#pdel", dlg).onclick = function () {
      if (!A.confirm("حذف الصفحة المنشورة؟ اللينك هيقف.")) return;
      saveCfg(); msg.textContent = "بيتم الحذف…";
      A.pubRemove(term, function (ok, code, j) {
        msg.textContent = ok ? "اتشالت ✅ — اللينك هيقف خلال دقيقة." : ("فشل الحذف: " + ((j && j.message) || ("كود " + code)));
      });
    };
    dlg.showModal();
  };

  // ---- النشر على جيت هاب
  A.pubPush = function (term, cb) {
    var cfg = A.pubCfg(), repo = A.pubRepo(), path = A.pubFile(term), token = cfg.token;
    if (!token) return cb(false, 0, { message: "مفيش توكن محفوظ" });
    var api = "https://api.github.com/repos/" + repo + "/contents/" + path;
    var hdr = { "Authorization": "Bearer " + token, "Accept": "application/vnd.github+json" };
    var html = A.pubBuild(term);
    fetch(api + "?ref=main", { headers: hdr }).then(function (r) {
      return r.ok ? r.json() : (r.status === 404 ? null : r.json().then(function (j) { throw j; }));
    }).then(function (cur) {
      var body = { message: "نشر " + A.pubTermName(term), content: A.pubB64(html), branch: "main" };
      if (cur && cur.sha) body.sha = cur.sha;
      return fetch(api, { method: "PUT", headers: Object.assign({ "Content-Type": "application/json" }, hdr), body: JSON.stringify(body) });
    }).then(function (r) { return r.json().then(function (j) { cb(r.ok, r.status, j, html.length); }); })
      .catch(function (e) { cb(false, 0, e || {}); });
  };
  A.pubRemove = function (term, cb) {
    var cfg = A.pubCfg(), repo = A.pubRepo(), path = A.pubFile(term), token = cfg.token;
    if (!token) return cb(false, 0, { message: "مفيش توكن محفوظ" });
    var api = "https://api.github.com/repos/" + repo + "/contents/" + path;
    var hdr = { "Authorization": "Bearer " + token, "Accept": "application/vnd.github+json" };
    fetch(api + "?ref=main", { headers: hdr }).then(function (r) {
      if (r.status === 404) return cb(true, 404, { message: "الصفحة مش منشورة أصلًا" });
      return r.json().then(function (j) {
        return fetch(api, { method: "DELETE", headers: Object.assign({ "Content-Type": "application/json" }, hdr), body: JSON.stringify({ message: "إلغاء نشر " + A.pubTermName(term), sha: j.sha, branch: "main" }) })
          .then(function (r2) { return r2.json().then(function (j2) { cb(r2.ok, r2.status, j2); }); });
      });
    }).catch(function (e) { cb(false, 0, e || {}); });
  };
})();
