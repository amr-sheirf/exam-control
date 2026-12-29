# كنترول المدرسة / School Exam Control

Offline Arabic (RTL) web app for running a school exam control office: students, seat and secret numbers, committees, marks entry, results, printouts, backup.

- Static files only. No server, no tracking, no network calls.
- All data is stored in the browser (localStorage) on the device. Take a backup file after each session.
- Student import and export use real .xlsx files (SheetJS community build, bundled in vendor/, Apache-2.0).
- This repository contains code only. Never commit backup files or student data.

## نسخة الملف الواحد (تشغيل offline)

`node build-single.mjs` يبني `dist/exam-control.html`: ملف HTML واحد فيه كل الـCSS والـJS والخطوط (Cairo) والأيقونة جوّه، من غير service worker — يفتح بالدبل كليك على ويندوز ويشتغل بدون إنترنت، وبيستخدم localStorage زي الموقع.

- بعد أي تعديل في الكود، أعد تشغيل الأمر عشان النسخة الواحدة تتحدّث.
- `dist/` مش بيتعملها commit (ملف مولّد).
