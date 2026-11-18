# ROUTY — Personal Productivity PWA

سیستم مدیریت اهداف، کارها، عادت‌ها، یادداشت‌ها و آمار عملکرد — فارسی/انگلیسی، RTL/LTR، تم روشن/تاریک، و PWA با پشتیبانی آفلاین.

## استقرار در Vercel

این پروژه کاملاً استاتیک است و نیازی به Build ندارد.

### روش ۱ — Vercel CLI (سریعترین)

```powershell
cd "C:\Users\Asus\Documents\Default Project\ROUTY"
npm i -g vercel
vercel
```

برای استقرار نهایی (Production):

```powershell
vercel --prod
```

### روش ۲ — اتصال مخزن GitHub

1. پروژه را در GitHub آپلود کن.
2. در Vercel گزینهٔ **Add New → Project** و سپس مخزن را انتخاب کن.
3. تنظیمات را به صورت پیشفرض بگذار:
   - **Framework Preset:** Other
   - **Build Command:** خالی
   - **Output Directory:** `.` (همین پوشه)
   - **Install Command:** خالی
4. **Deploy** را بزن.

> فایل `vercel.json` هدرهای لازم برای Service Worker و کش را تنظیم میکند.

### اجرای محلی

```powershell
cd "C:\Users\Asus\Documents\Default Project\ROUTY"
python -m http.server 8080
```

سپس `http://localhost:8080` را باز کن (ES Modules نیاز به HTTP دارند، `file://` کار نمیکند).

## نکات مهم

- **احراز هویت فعلی فقط دمو است.** اطلاعات در `localStorage` مرورگر ذخیره میشود و رمز عبور به صورت متن ساده نگهداری میشود. برای استفادهٔ واقعی باید احراز هویت سمت سرور متصل شود.
- دادهها فقط در همان مرورگر/دستگاه وجود دارند و بین دستگاهها همگام نمیشوند.
- تاریخها به صورت میلادی (ISO) ذخیره و در رابط کاربری فارسی به شمسی نمایش داده میشوند.
- جهت بهروزرسانی نسخهٔ مستقرشده، کافی است دوباره Deploy کنی؛ Service Worker به صورت network-first عمل میکند تا نسخهٔ جدید بلافاصله بارگذاری شود.

## ساختار

```
ROUTY/
├── index.html
├── style.css
├── manifest.json
├── sw.js
├── vercel.json
└── js/
    ├── main.js
    ├── store.js
    ├── router.js
    ├── ui.js
    ├── i18n.js
    ├── util.js
    └── views/
```
