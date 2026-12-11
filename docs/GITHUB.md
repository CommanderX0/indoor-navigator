# رفع المشروع على GitHub (خطوة بخطوة)

> أنا مقدرش أرفع بالنيابة عنك لأن ده محتاج حسابك. الخطوات دي بتاخد 5 دقايق.

1. ادخل على github.com وسجّل حساب (لو مفيش)، ثم **New repository**:
   - الاسم: `indoor-navigator` · **Public** · **متحطش** README ولا .gitignore ولا License (موجودين في المشروع).
2. فك ضغط المشروع، وافتح Terminal جوه المجلد (`indoor-navigator`) ونفّذ:

```
git init -b main
git config user.name "اسمك"
git config user.email "ايميلك@example.com"
git add .
git status          # راجع القايمة: لازم مفيش ملفات .db ولا secret.key ولا .env
git commit -m "Initial commit"
git remote add origin https://github.com/اسم-المستخدم/indoor-navigator.git
git push -u origin main
```

3. بعد الرفع افتح تبويب **Actions**: هتلاقي الاختبارات (CI) بتشتغل لوحدها، ولازم تطلع علامة ✓ خضراء.
4. من **About** (الترس فوق يمين الصفحة): اكتب وصف قصير وضيف Topics زي `indoor-navigation`, `accessibility`, `pwa`, `nodejs`.
5. ضيف رابط التطبيق المنشور في خانة Website لما تنشره (راجع `DEPLOY.md`).

ملاحظات:
- GitHub Pages **مبتشغّلش** تطبيقات Node. الرابط بتاع التجربة بييجي من الاستضافة (Render أو غيره)، وGitHub للكود فقط.
- لو اتسرّب باسورد أو مفتاح بالغلط في أي commit: غيّره فوراً (حذفه من آخر نسخة مش كفاية).
