# LinkedIn kit

## Post (Arabic)
بنيت تطبيق ويب للتنقل داخل المباني الكبيرة 🧭

المشكلة: الـ GPS مبيشتغلش جوه المباني، وكلنا ضعنا مرة في جامعة أو مستشفى. والأصعب لمن حد محتاج مسار من غير سلالم.

اللي بيعمله:
• أقصر مسار بين أي مكانين وعلى أكتر من دور، مع اتجاهات ("امشِ 45 متر، لف يسار، استخدم المصعد")
• وضع ذوي الهمم: بيستخدم المصاعد بس، ولو مصعد اتعطل بيلف على مصعد تاني
• المستخدمين بيبلّغوا عن العوائق (صيانة، مصعد معطل)، والبلاغ بيتفعّل لما 3 يأكدوه، وبينتهي لوحده، والمسار بيتغير تلقائياً
• محرر خرائط جوه التطبيق: ترفع صورة المخطط وترسم الممرات والمصاعد، فأي مبنى جديد يتضاف من غير كود
• "الأقرب": أقرب دورة مياه أو مدخل بضغطة، وأكواد QR تتعلّق في الأماكن فيبدأ المسار من اللي مسحها
• بيشتغل بدون إنترنت (PWA) وبيقرا الاتجاهات بصوت عالي
• عربي وإنجليزي، أكتر من مبنى، وصلاحيات (مستخدم / مدير مبنى / أدمن)

التقنية: Node.js وSQLite من غير أي مكتبات خارجية، وJavaScript خالص في الواجهة، و54 اختبار آلي.

اتبنى بمساعدة Claude (AI)، وأنا اللي حددت الفكرة والمتطلبات وراجعت وجرّبت.
أكتر حاجة اتعلمتها: الخوارزمية كانت الجزء الأسهل. الصعب هو تفاصيل المنتج: الأمان، البلاغات المزيفة، وإزاي حد مش مبرمج يضيف مبنى.

التجربة: [رابط] | الكود: [رابط GitHub]
هحب أسمع رأيكم وملاحظاتكم 🙏

#SoftwareEngineering #NodeJS #Accessibility #WebDevelopment #IndoorNavigation

## Post (English)
I built a web app for indoor navigation 🧭

GPS doesn't work inside buildings, and we've all been lost in a campus or hospital. It's worse when you need a step-free route.

What it does:
• Shortest multi-floor routes with turn-by-turn directions
• Accessible mode: lifts only, and a detour via another lift when one breaks
• Crowd-sourced obstacle reports: confirmed by 3 users, auto-expiring, and routes change automatically
• A built-in map editor: upload a floor plan, draw walkways and lifts, publish a new building without code
• "Nearest restroom/entrance" in one tap, and printable QR codes that start the route from where you scan
• Works offline (installable PWA) and reads directions aloud
• Arabic/English, multi-building, role-based access

Stack: Node.js + SQLite with zero dependencies, vanilla JS client, 54 automated tests.

Built with Claude (AI) assistance; I defined the idea and requirements, reviewed and tested it.
Biggest lesson: routing was the easy part. The hard part was the product details: security, fake reports, and letting non-programmers add a building.

Demo: [link] | Code: [GitHub link]
Feedback welcome 🙏

## Videos
- `docs/demo-mobile.mp4` (27 s, 9:16, phone layout) – best for the LinkedIn mobile feed.
- `docs/demo.mp4` (33 s, desktop).

## Desktop video script (docs/demo.mp4, 33 s, no audio)
1. Route between floors with directions (0–8 s)  2. English switch (8–12 s)  3. Sign in as admin, report "lift out of order" at the cafeteria (12–22 s)
4. Accessible route detours via the other lift (22–28 s)  5. Map editor (28–33 s).
Upload the MP4 directly to the post (LinkedIn prefers MP4, under 5 minutes). Put links in the first comment if reach matters to you.

## Before you post
- Replace the [links]. Make sure the repo has no database files or passwords (`.gitignore` already excludes them).
- Be ready for technical questions: read `server/app.js`, `public/js/routing.js` and `server/mapcheck.js` until you can explain them.
- Don't claim "production-ready" or user numbers you don't have.
