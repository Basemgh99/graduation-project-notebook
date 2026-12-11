# دفتر تخرج باسم – النسخة المجانية

نفس واجهة الموقع الأصلية؛ استبدلنا SQLite بتخزين Supabase PostgreSQL من الخادم فقط.

## Supabase
1. افتح https://supabase.com/dashboard وأنشئ مشروعًا جديدًا على Free.
2. SQL Editor > New query: الصق محتويات setup.sql واضغط Run.
3. تأكد من تفعيل Data API وأن public.messages متاح للـ Data API إذا ظهر خيار Exposed tables. لا تمنح anon أو authenticated صلاحيات قراءة أو كتابة.
4. انسخ Project URL من Connect أو Data API settings، وSecret key (sb_secret_...) من Settings > API Keys. لا تشارك المفاتيح.

## GitHub + Render
1. أنشئ مستودعًا خاصًا في GitHub وارفع الملفات المفكوكة في جذر المستودع، وليس ملف ZIP.
2. https://dashboard.render.com/ > New > Web Service > اختر المستودع.
3. Runtime: Node; Branch: main; Build Command: npm install; Start Command: npm start; Instance Type: Free.
4. أضف متغيرات البيئة: SUPABASE_URL، SUPABASE_SECRET_KEY، ADMIN_PASSWORD (كلمة مرور قوية فريدة 16 حرفًا أو أكثر).
5. اضغط Deploy Web Service. افتح رابط الموقع الذي يعطيك Render وأرسل رسالة اختبار.
6. افتح نفس الرابط مع /admin، اسم المستخدم admin وكلمة المرور التي اخترتها.
7. احتفظ بنسخة احتياطية من الرسائل من Supabase Table Editor (تصدير CSV).

## ملاحظات
لا تضع مفتاح Supabase أو كلمة المرور في GitHub أو index.html. لوحة الإدارة تستخدم HTTPS مع Basic Auth؛ أغلق المتصفح أو استخدم نافذة خاصة عند القراءة على جهاز مشترك.
Render Free ينام بعد 15 دقيقة دون طلبات؛ أول زيارة قد تتأخر. Supabase Free قد يتوقف بعد أسبوع من انخفاض النشاط؛ أعد تفعيله من لوحة التحكم عند الحاجة. النسخ المجانية خاضعة لحدود الاستخدام.
لم يتم نشر الموقع تلقائيًا؛ عليك إنشاء الحسابات وضبط القيم.
