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
- افتح /dashboard بحساب إدارة موجود في الباك إند، وبعدها /dashboard/qr لإنشاء الترابيزات وطباعة الأكواد. استخدم عنوان HTTPS اللي الموبايل يقدر يفتحه.
- افتح نفس /table/{qrToken} من متصفحين، وضيف مشروب باسم مختلف من كل واحد. السلة بتتحدث كل ٣ ثواني.
- أرسل الطلب وتابع /order/{orderId}. الدفع تجريبي ويسجل الحالة فقط. إجمالي الطلب من السيرفر شامل الخدمة.
- غيّر الحالة من لوحة الإدارة وراجع التحديث في صفحة العميل.
- لما السيرفر يفصل، الصفحة الرئيسية بتعرض منيو معاينة وسلة محلية بحد ١٠ منتجات. طلبات المعاينة مش بتتبعت للسيرفر.

## الكود

- src/app/pages فيه الشاشات وكل شاشة ليها ملف TypeScript وHTML.
- src/app/components فيه الأجزاء المشتركة زي الكارت والـ Navbar.
- src/app/services/api.service.ts فيه مسارات Spring Boot.
- src/app/services/cart.service.ts فيه بيانات السلة وحساب الكميات والخدمة.
- src/app/services/auth.service.ts فيه تسجيل الدخول وحماية صفحات الإدارة.

## الاختبار والبناء

```powershell
npm test -- --watch=false --browsers=ChromeHeadless
npm run build
```

ملفات الإنتاج في dist/smart-cafe0ang. على سيرفر الاستضافة وجّه /api إلى Spring Boot، وخلي روابط Angular ترجع index.html عند فتحها مباشرة. بروكسي التطوير مش بيتضمّن في ملفات الإنتاج.
