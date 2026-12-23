# ساخت APK تقویم هوشمند

این پروژه با Capacitor برای اندروید آماده شده است. شناسه برنامه:
`com.hoseinkh8725.calendar`

## ساخت خودکار APK در GitHub

1. فایل ZIP را از حالت فشرده خارج کنید و محتویات آن را در مخزن GitHub خود قرار دهید.
2. تغییرات را روی شاخه `main` ثبت (Commit/Push) کنید.
3. در GitHub وارد بخش **Actions** شوید.
4. گردش‌کار **Build Android APK** را انتخاب کنید و در صورت نیاز روی **Run workflow** بزنید.
5. پس از پایان موفق، از بخش **Artifacts** فایل `smart-calendar-debug-apk` را دریافت کنید.
6. فایل APK داخل ZIP دانلودشده با نام `app-debug.apk` است.

## ساخت روی رایانه با Android Studio

پیش‌نیازها: Node.js 22، JDK 21، Android Studio و Android SDK.

```bash
npm install
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

سپس در Android Studio پروژه `android` را باز و از منوی Build گزینه Build APK(s) را انتخاب کنید.

## نکته امنیتی

اگر بعداً API key یا اطلاعات محرمانه به برنامه اضافه شد، آن‌ها را داخل کد سمت کاربر یا APK قرار ندهید. برای کلیدهای محرمانه از یک backend امن استفاده کنید.
