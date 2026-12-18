# Smart Cafe · Angular 14

## التشغيل المحلي

من فولدر المشروع شغّل الأوامر دي في PowerShell. استخدم Node 16.20.2 مع Angular CLI المحلي.

```powershell
fnm env --shell powershell | Out-String | Invoke-Expression
fnm use 16
npm ci
npm start
```

افتح [المنيو](http://localhost:4200/). لو المكتبات متسطبة بالفعل مش محتاج تعيد npm ci.
ملف proxy.conf.js بيوجّه طلبات /api إلى Spring Boot على 127.0.0.1:8080. عشان تغيّر العنوان حدد BACKEND_URL في التيرمينال قبل التشغيل. أعد تشغيل ng serve بعد تعديل البروكسي.

## تجربة الطلب

- من Scan QR اختار رقم الترابيزة واضغط Join table، أو انسخ الرابط من Copy link. الكاميرا بتشتغل لما تختار Scan with camera.
- افتح /dashboard بحساب أدمن لازم يكون موجود في جدول `app_users` (role ADMIN وباسورد BCrypt)، مفيش seeding تلقائي، وبعدها /dashboard/qr لإنشاء الترابيزات وطباعة الأكواد. استخدم عنوان HTTPS اللي الموبايل يقدر يفتحه.
- افتح نفس /table/{qrToken} من متصفحين، وضيف مشروب باسم مختلف من كل واحد. السلة بتتحدث كل ٣ ثواني.
- أرسل الطلب وتابع /order/{orderId}. إجمالي الطلب من السيرفر شامل الخدمة.
- غيّر الحالة من لوحة الإدارة وراجع التحديث في صفحة العميل.
- لو السيرفر واقف هتظهر رسالة خطأ بسيطة فيها زرار Retry.

## الكود

- `src/app/components` فيه كل الكومبوننتس، كل واحد في فولدر لوحده: navbar وscanner وproduct-card وmenu وorder وlogin وdashboard وqr.
- `src/app/models` فيه شكل الداتا، كل interface في ملف `*.model.ts`.
- `src/app/service/cafe.service.ts` فيه كل طلبات الـ API، وبيرجّع Promises بنستخدمها بـ `async/await`.
- `src/app/service/cart.service.ts` فيه بيانات الترابيزة والسلة وحساب الخدمة.
- `src/app/service/auth.service.ts` فيه تسجيل الدخول وحفظ الـ token.
- `src/app/interceptors/auth.interceptor.ts` بيضيف الـ token لطلبات `/api`.
- صفحات الأدمن (dashboard وqr) بتتأكد إنك أدمن في `ngOnInit` وبترجّعك لـ `/admin/login` لو لأ.

## الاختبار والبناء

```powershell
npm test -- --watch=false --browsers=ChromeHeadless
npm run build
```

ملفات الإنتاج في dist/smart-cafe0ang. على سيرفر الاستضافة وجّه /api إلى Spring Boot، وخلي روابط Angular ترجع index.html عند فتحها مباشرة. بروكسي التطوير مش بيتضمّن في ملفات الإنتاج.
