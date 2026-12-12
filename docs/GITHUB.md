# نشر مستودع Darb على GitHub

1. أنشئ مستودعًا عامًا باسم `darb` بدون إنشاء README أو .gitignore أو License إضافيين؛ الملفات موجودة بالفعل.
2. افتح Terminal داخل مجلد المشروع بعد فك الضغط، ثم نفّذ:

```bash
git init
git add .
git commit -m "Release Darb indoor navigation prototype"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/darb.git
git push -u origin main
```

3. راجع `.gitignore` وتأكد أن ملفات `.env` وقواعد البيانات والنسخ الاحتياطية والمفاتيح الخاصة لا تُرفع.
4. اربط المستودع بـ Render بعد ذلك. راجع `DEPLOY.md`.
