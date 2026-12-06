/* excel.js — xlsx export (self-contained writer, no external library).
   Every sheet gets: a title row, a clear header row, one field per cell,
   column widths, right-to-left view, frozen header, and A4 print setup. */
(function () {
  var A = window.App;
  var TE = window.TextEncoder ? new TextEncoder() : null;
  function u8(s) { return TE ? TE.encode(s) : (function () { var b = [], i; for (i = 0; i < s.length; i++) b.push(s.charCodeAt(i) & 255); return new Uint8Array(b); })(); }
  function xesc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
  }
  function colName(i) { var s = "", n = i + 1; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }

  // cell style keys -> cellXfs index
  var S = { d: 0, h: 1, t: 2, n: 3, title: 4, b: 5, tot: 6, note: 7, lab: 8, tx: 9, pc: 10 };
  A.XS = S;

  var STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="1"><numFmt numFmtId="165" formatCode="0.0&quot;%&quot;"/></numFmts>' +
    '<fonts count="4">' +
    '<font><sz val="11"/><name val="Arial"/><family val="2"/></font>' +
    '<font><b/><sz val="11"/><name val="Arial"/><family val="2"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/><family val="2"/></font>' +
    '<font><b/><sz val="14"/><name val="Arial"/><family val="2"/></font>' +
    '</fonts>' +
    '<fills count="4">' +
    '<fill><patternFill patternType="none"/></fill>' +
    '<fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FF2B2B40"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF6E7DA"/><bgColor indexed="64"/></patternFill></fill>' +
    '</fills>' +
    '<borders count="2">' +
    '<border><left/><right/><top/><bottom/><diagonal/></border>' +
    '<border><left style="thin"><color rgb="FF9C8F86"/></left><right style="thin"><color rgb="FF9C8F86"/></right><top style="thin"><color rgb="FF9C8F86"/></top><bottom style="thin"><color rgb="FF9C8F86"/></bottom><diagonal/></border>' +
    '</borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="11">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="right" vertical="top" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>';

  function sheetXml(sh) {
    var o = [];
    o.push('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>');
    o.push('<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">');
    o.push('<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>');
    var nr = sh.rows.length, nc = 1;
    sh.rows.forEach(function (r) { if (r.length > nc) nc = r.length; });
    o.push('<dimension ref="A1:' + colName(nc - 1) + Math.max(1, nr) + '"/>');
    var pane = "";
    if (sh.freeze) { var f = sh.freeze; pane = '<pane ySplit="' + f + '" topLeftCell="A' + (f + 1) + '" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A' + (f + 1) + '" sqref="A' + (f + 1) + '"/>'; }
    o.push('<sheetViews><sheetView rightToLeft="1" workbookViewId="0">' + pane + '</sheetView></sheetViews>');
    o.push('<sheetFormatPr defaultRowHeight="18"/>');
    if (sh.cols && sh.cols.length) {
      o.push('<cols>' + sh.cols.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join("") + '</cols>');
    }
    o.push('<sheetData>');
    sh.rows.forEach(function (r, ri) {
      var h = sh.h && sh.h[ri], cells = [];
      r.forEach(function (c, ci) {
        if (c === null || c === undefined || c === "") return;
        var v, s, t;
        if (typeof c === "object") { v = c.v; s = c.s; t = c.t; } else { v = c; }
        if (v === null || v === undefined || v === "") return;
        var ref = colName(ci) + (ri + 1), st = s == null ? "" : ' s="' + (typeof s === "number" ? s : S[s]) + '"';
        if (typeof v === "number" && t !== "s" && isFinite(v)) cells.push('<c r="' + ref + '"' + st + '><v>' + v + '</v></c>');
        else cells.push('<c r="' + ref + '" t="inlineStr"' + st + '><is><t xml:space="preserve">' + xesc(v) + '</t></is></c>');
      });
      o.push('<row r="' + (ri + 1) + '"' + (h ? ' ht="' + h + '" customHeight="1"' : "") + '>' + cells.join("") + '</row>');
    });
    o.push('</sheetData>');
    if (sh.filterRow) o.push('<autoFilter ref="A' + sh.filterRow + ':' + colName(nc - 1) + Math.max(sh.filterRow, nr) + '"/>');
    if (sh.merges && sh.merges.length) o.push('<mergeCells count="' + sh.merges.length + '">' + sh.merges.map(function (m) { return '<mergeCell ref="' + m + '"/>'; }).join("") + '</mergeCells>');
    o.push('<printOptions horizontalCentered="1"/>');
    o.push('<pageMargins left="0.25" right="0.25" top="0.5" bottom="0.5" header="0.2" footer="0.2"/>');
    o.push('<pageSetup paperSize="9" orientation="' + (sh.landscape ? "landscape" : "portrait") + '" fitToWidth="1" fitToHeight="0"/>');
    var hd = xesc(sh.header ? '&C&"Arial,Bold"' + sh.header : "");
    var ft = xesc('&C' + (sh.footer || 'صفحة &P من &N'));
    o.push('<headerFooter><oddHeader>' + hd + '</oddHeader><oddFooter>' + ft + '</oddFooter></headerFooter>');
    o.push('</worksheet>');
    return o.join("");
  }

  // ---- zip (store, no compression)
  var CRC = (function () { var t = [], n, c, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF, i; for (i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var parts = [], central = [], off = 0, i;
    files.forEach(function (f) {
      var name = u8(f.name), data = f.data, crc = crc32(data);
      var lh = new Uint8Array(30 + name.length), dv = new DataView(lh.buffer);
      dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0x0800, true); dv.setUint16(8, 0, true);
      dv.setUint16(10, 0, true); dv.setUint16(12, 23585, true);
      dv.setUint32(14, crc, true); dv.setUint32(18, data.length, true); dv.setUint32(22, data.length, true);
      dv.setUint16(26, name.length, true); dv.setUint16(28, 0, true);
      lh.set(name, 30);
      parts.push(lh, data);
      var cd = new Uint8Array(46 + name.length), d2 = new DataView(cd.buffer);
      d2.setUint32(0, 0x02014b50, true); d2.setUint16(4, 20, true); d2.setUint16(6, 20, true); d2.setUint16(8, 0x0800, true);
      d2.setUint16(10, 0, true); d2.setUint16(12, 0, true); d2.setUint16(14, 23585, true);
      d2.setUint32(16, crc, true); d2.setUint32(20, data.length, true); d2.setUint32(24, data.length, true);
      d2.setUint16(28, name.length, true); d2.setUint16(30, 0, true); d2.setUint16(32, 0, true); d2.setUint16(34, 0, true);
      d2.setUint16(36, 0, true); d2.setUint32(38, 0, true); d2.setUint32(42, off, true);
      cd.set(name, 46);
      central.push(cd);
      off += lh.length + data.length;
    });
    var cdSize = central.reduce(function (a, b) { return a + b.length; }, 0);
    var eo = new Uint8Array(22), d3 = new DataView(eo.buffer);
    d3.setUint32(0, 0x06054b50, true); d3.setUint16(8, files.length, true); d3.setUint16(10, files.length, true);
    d3.setUint32(12, cdSize, true); d3.setUint32(16, off, true);
    var all = parts.concat(central, [eo]), total = all.reduce(function (a, b) { return a + b.length; }, 0);
    var out = new Uint8Array(total), p = 0;
    for (i = 0; i < all.length; i++) { out.set(all[i], p); p += all[i].length; }
    return out;
  }

  function safeName(n) { return String(n || "ورقة").replace(/[\\\/\?\*\[\]:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 31) || "ورقة"; }

  // book: { sheets:[{name, cols:[], rows:[], h:{}, merges:[], freeze:n, landscape:bool, header, footer, filterRow}] }
  A.xlsxBlob = function (book) {
    var sheets = book.sheets.map(function (sh) { sh.name = safeName(sh.name); return sh; });
    var files = [];
    var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join("") +
      '</Types>';
    files.push({ name: "[Content_Types].xml", data: u8(ct) });
    files.push({ name: "_rels/.rels", data: u8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>') });
    files.push({ name: "xl/workbook.xml", data: u8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<workbookPr/>' +
      '<sheets>' + sheets.map(function (s, i) { return '<sheet name="' + xesc(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join("") + '</sheets>' +
      (function () {
        var dn = sheets.map(function (s, i) {
          if (!s.printTitles) return "";
          return '<definedName name="_xlnm.Print_Titles" localSheetId="' + i + '">\'' + xesc(s.name).replace(/'/g, "''") + '\'!$1:$' + s.printTitles + '</definedName>';
        }).join("");
        return dn ? '<definedNames>' + dn + '</definedNames>' : "";
      })() +
      '</workbook>') });
    files.push({ name: "xl/_rels/workbook.xml.rels", data: u8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join("") +
      '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '</Relationships>') });
    files.push({ name: "xl/styles.xml", data: u8(STYLES) });
    sheets.forEach(function (s, i) { files.push({ name: "xl/worksheets/sheet" + (i + 1) + ".xml", data: u8(sheetXml(s)) }); });
    return new Blob([zip(files)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  };

  A.xlsxDownload = function (name, book) {
    var blob = A.xlsxBlob(book), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  };

  // ---- shared column schemes: the page table, the export, the template and the import all read these
  // أعمدة سجل الطلاب بنفس ترتيب وأسماء كشفه الورقي (من اليمين إلى اليسار): م، اسم التلميذ، رقم الجلوس، الفصل، النوع، الديانة، حالة القيد، رقم/اللجنة، الرقم السري/نصف العام، مقر اللجنة، الرقم القومي، الرقم السري/آخر العام، الكود، الدمج
  var SC = {
    students: [
      { h: "م", k: "_i", t: "n", w: 5, sys: 1 },
      { h: "اسم التلميذ", k: "name", t: "tx", w: 30 },
      { h: "رقم الجلوس", k: "seat", t: "t", w: 11 },
      { h: "الفصل", k: "cls", t: "t", w: 8 },
      { h: "النوع", k: "gender", t: "t", w: 8 },
      { h: "الديانة", k: "religion", t: "t", w: 9 },
      { h: "حالة القيد", k: "status", t: "t", w: 10 },
      { h: "رقم", h2: "اللجنة", k: "committee", t: "t", w: 10 },
      { h: "الرقم السري", h2: "نصف العام", k: "secret", t: "t", w: 14 },
      { h: "مقر اللجنة", k: "commPlace", t: "t", w: 13 },
      { h: "الرقم القومي", k: "nid", t: "t", w: 19 },
      { h: "الرقم السري", h2: "آخر العام", k: "secret2", t: "t", w: 14 },
      { h: "الكود", k: "code", t: "t", w: 12 },
      { h: "الدمج", k: "merge", t: "t", w: 10 }
    ],
    // بيانات إضافية خاصة بالتطبيق: تُصدَّر في ورقة منفصلة ولا تُستورد
    extra: [
      { h: "م", k: "_i", t: "n", w: 5, sys: 1 },
      { h: "اسم التلميذ", k: "name", t: "tx", w: 30 },
      { h: "رقم الجلوس", k: "seat", t: "t", w: 11 },
      { h: "رقم اللجنة", k: "committee", t: "t", w: 9 },
      { h: "م. الحضور", k: "pres", t: "t", w: 9 },
      { h: "رقم الصفحة", k: "page", t: "t", w: 9 },
      { h: "غياب ف1", k: "abs1", t: "n", w: 8 },
      { h: "غياب ف2", k: "abs2", t: "n", w: 8 },
      { h: "نسبة الحضور % (تلقائي)", k: "_att", t: "pc", w: 16, sys: 1 }
    ]
  };
  A.SCHEMA = SC;
  A.colName = colName;
  // عنوان العمود كما يُعرض ويُكتب في الملف: سطران للأعمدة ذات السطرين (رقم/اللجنة، الرقم السري/نصف العام، الرقم السري/آخر العام)
  A.colHead = function (c) { return c.h2 ? c.h + "\n" + c.h2 : c.h; };
  // مطابقة عناوين الاستيراد: تتجاهل المسافات وهمزات الألف والتاء المربوطة والياء
  A.normHdr = function (s) {
    return String(s == null ? "" : s).replace(/[\u064B-\u0652\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
      .replace(/\s+/g, "").trim();
  };
  A.stuEditKeys = function () { return SC.students.filter(function (c) { return !c.sys; }).map(function (c) { return c.k; }); };
  A.stuCols = function () { return SC.students.map(function (c) { return A.colHead(c); }); };
  A.stuKeys = function () { return SC.students.map(function (c) { return c.k; }); };

  A.stuRows = function (list, scheme) {
    var cols = scheme || SC.students;
    return list.map(function (s, i) {
      var at = A.att(s), row = [];
      cols.forEach(function (c) {
        if (c.k === "_i") row.push({ v: i + 1, s: "n" });
        else if (c.k === "_att") row.push(at.recorded && at.pct != null ? { v: at.pct, s: "pc" } : { v: "—", s: "n" });
        else if (c.k === "name") row.push({ v: s.name || "", s: "tx" });
        else if (c.t === "n") row.push(s[c.k] == null || s[c.k] === "" ? { v: "", s: "n" } : { v: +s[c.k], s: "n" });
        else row.push({ v: s[c.k] == null ? "" : String(s[c.k]), s: "t" });
      });
      return row;
    });
  };

  function stuBook(cols, list, title, name) {
    var n = cols.length, last = colName(n - 1);
    var rows = [[{ v: title, s: "title" }], cols.map(function (c) { return { v: A.colHead(c), s: "h" }; })];
    A.stuRows(list, cols).forEach(function (r) { rows.push(r); });
    return {
      name: name, cols: cols.map(function (c) { return c.w; }), rows: rows,
      h: { 0: 26, 1: 42 }, merges: ["A1:" + last + "1"], freeze: 2, filterRow: 2, printTitles: 2,
      landscape: false, header: "", footer: "صفحة &P من &N"  // العنوان مكتوب في سطر 1 ومتكرر كـ printTitles، فمفيش هيدر طباعة مكرر
    };
  }
  A.stuSheet = function (list, title) { return stuBook(SC.students, list, title, "الطلاب"); };
  A.stuExtraSheet = function (list, title) { return stuBook(SC.extra, list, title, "الحضور والجلوس"); };
})();
