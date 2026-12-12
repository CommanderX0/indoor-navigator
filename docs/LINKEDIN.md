# Darb | درب — LinkedIn launch kit

## Suggested Arabic post (prototype / pilot stage)

اشتغلت على مشروع **درب (Darb)** 🧭 — منصة للملاحة داخل المباني متعددة الطوابق، بفكرة إن الوصول للمكان داخل جامعة أو مستشفى أو منشأة كبيرة يكون أوضح وأسهل، خصوصًا لما نحتاج مسارًا يراعي إمكانية الوصول.

أهم ما يقدمه المشروع:
- حساب المسارات بين الأماكن وعلى أكثر من طابق باستخدام Dijkstra.
- وضع مسارات ميسّرة يعتمد على بيانات المصاعد ويتجنب السلالم المتحركة.
- بلاغات مجتمعية عن الأعطال والممرات المغلقة والازدحام.
- إعادة حساب المسار عند وجود عائق مؤثر.
- محرر خرائط لإضافة المباني والأدوار ونقاط الاهتمام.
- نقاط بداية عبر QR، وإرشادات نصية وصوتية.
- واجهة عربية/إنجليزية، ونسخة PWA قابلة للتثبيت وتدعم استخدام الخرائط التي سبق تحميلها دون اتصال.
- تصدير بيانات الحساب وحذفه من داخل التطبيق أو عبر صفحة ويب مستقلة.

**التقنيات:** Node.js، SQLite، JavaScript، SVG، Service Workers، Docker وGitHub Actions.

المشروع حاليًا في مرحلة النموذج الوظيفي والاستعداد لتجربة ميدانية؛ الخريطة المرفقة تجريبية وليست مبنى حقيقيًا تم مسحه ميدانيًا بعد. الخطوة التالية هي تجهيز الاستضافة الدائمة، اختيار مبنى تجريبي بالتنسيق مع إدارته، ثم اختبار دقة المسارات وتجربة الاستخدام مع مستخدمين حقيقيين.

حابب أسمع ملاحظاتكم، خصوصًا عن تجربة استخدام الملاحة الداخلية وإمكانية الوصول.

Demo: [أضف الرابط بعد النشر والاختبار] | GitHub: [أضف رابط المستودع]

#SoftwareEngineering #NodeJS #Accessibility #PWA #IndoorNavigation #WebDevelopment

## Suggested English post

I’ve been building **Darb (درب)** 🧭, an indoor navigation platform for multi-floor buildings. The goal is to make it easier to find rooms and facilities in places such as universities and hospitals, with route options that account for mapped accessibility constraints.

The prototype includes multi-floor route planning with Dijkstra, lift-aware accessible routing, community obstacle reports, route recalculation, a map editor, QR starting points, voice guidance, Arabic/English UI and an installable offline-capable PWA. It also includes account data export and deletion flows.

**Stack:** Node.js, SQLite, Vanilla JavaScript, SVG, Service Workers, Docker and GitHub Actions.

Darb is currently a functional prototype being prepared for a controlled field pilot. The bundled map is demonstration data, not a surveyed real-world venue. The next milestone is a verified building map and usability testing with real visitors, including people with accessibility needs.

I’d appreciate feedback on indoor navigation, accessibility and the product direction.

Demo: [add verified URL] | GitHub: [add repository URL]

#SoftwareEngineering #NodeJS #Accessibility #PWA #IndoorNavigation #WebDevelopment

## Media and claims

- Prefer the mobile demo video for the LinkedIn feed.
- Replace any screenshot/clip if it could be mistaken for a real, surveyed building.
- Do not claim a production deployment, real user testing, verified accessibility or operational reliability until those activities have actually happened.
- Add the live demo and repository URLs only after testing the deployed version.
