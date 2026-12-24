<div dir="rtl">

# موقع شركة الماس لتجارة إكسسوارات الهاتف

موقع عادي (HTML و CSS و JavaScript) بدون أي أداة بناء. كل ملف تشوفه هنا هو نفسه اللي يشتغل بالموقع.

- الموقع: https://almas-store-iq.pages.dev
- لوحة التحكم: https://almas-store-iq.pages.dev/admin.html
- قاعدة البيانات وتسجيل الدخول: Firebase، مشروع `almas-store-60fb6`
- الاستضافة: Cloudflare Pages (مشروع `almas-store-iq`)، وتتحدث وحدها من أي تغيير بـ GitHub
- الرابط القديم https://almas-store-iq.vercel.app باقي على آخر نسخة نزلت عليه وما يتحدث بعد، لأن `vercel.json` موگف النشر عليه

## وين أغيّر الأشياء؟

| الشي | وين |
|---|---|
| رقم الواتساب، العنوان، الدوام، الانستغرام | `config.js` |
| ملاحظة الضمان بوصل التصليح | `config.js`، السطر `repairNote` |
| مدة حفظ معلومات الزبون بصفحة الخصوصية | `config.js`، السطر `privacyKeep` |
| مدة الرد على طلب حذف المعلومات | `config.js`، السطر `privacyReply` |
| حد «قرب يخلص» بالمخزن | `config.js`، السطر `low` |
| قائمة موديلات الهواتف | `models.js` |
| المنتجات والأسعار والعروض والعطل وكل شي ثاني | لوحة التحكم |
| ألوان الخلفية المتحركة | `colors.js` |

إذا تغير وقت الدوام، غيّره بـ `config.js` (السطور `hours` و `open` و `close`)، وهم بأول `bill.js` لأن الفاتورة مكتوب بيها الدوام بجملة أقصر، وبـ `assistant.js` بجواب الدوام.

## الصفحات

| الصفحة | شنو تسوي |
|---|---|
| `index.html` | الرئيسية: المنتجات، المستعمل، الرصيد، الصيانة، الطلب، التواصل |
| `favorites.html` | المفضلة |
| `compare.html` | مقارنة هاتفين أو ثلاثة، والهواتف مكتوبة بالرابط `?ids=` |
| `account.html` | حساب الزبون وطلباته ونقاطه |
| `track.html` | تتبع الطلب |
| `repair.html` | متابعة التصليح برقم الوصل، وصور الاستلام بآخر 4 أرقام |
| `prices.html` | أسعار التصليح |
| `warranty.html` | الضمان والإرجاع وفحص الضمان |
| `invoice.html` | فاتورة الزبون برابطها |
| `review.html` | كتابة رأي |
| `about.html` | من نحن |
| `privacy.html` | سياسة الخصوصية |
| `404.html` | تطلع وحدها لأي رابط غلط |
| `admin.html` | لوحة التحكم |

المنتج ما عنده صفحة وحدها، ينفتح بنافذة بالرئيسية، ورابطه `/?p=رقم_المنتج`.

## الملفات المشتركة

| الملف | شنو بيه |
|---|---|
| `config.js` | إعدادات المحل. يتحمل أول واحد |
| `common.js` | الدوال المشتركة باسم `ALMAS`: السعر، الواتساب، البحث، قراءة قاعدة البيانات، سعر الدولار، العطل، العدادات، تسجيل الأخطاء، وتحليلات Vercel (بالرابط القديم بس) |
| `page.css` | شكل الصفحات الداخلية |
| `store.js` | أزرار الهيدر، السلة، تسجيل الدخول |
| `shop.js` | المفضلة، آخر ما شفت، المقارنة، «شنو جهازك؟»، الفيديو |
| `hours.js` | شريط العطلة، «مفتوح الآن»، ورسالة وقت الإغلاق |
| `products.js` `used.js` `offers.js` `credit.js` `shipping.js` `works.js` `reviews.js` `location.js` `extras.js` | كل ملف قسم من أقسام الرئيسية |
| `assistant.js` | المساعد الآلي |
| `i18n.js` | اللغات: زر اللغة، وتبديل النص العربي بترجمته. لوحة التحكم ما تستخدمه |
| `ar.json` `en.json` `ku.json` | نصوص الواجهة بنفس المفاتيح. حتى تصلح ترجمة كوردية أو إنكليزية، غيّر النص بـ `ku.json` أو `en.json`. نص `ar.json` لازم يبقى نفس المكتوب بالصفحة حرف بحرف، لأن الموقع يدور عليه |
| `logo.png` `logo.webp` `logo-mark.png` `logo-256.webp` | اللوجو الكامل، والعلامة وحدها بدون كتابة للأحجام الصغيرة والفواتير |
| `bill.js` | رسم الفواتير وعروض الأسعار صورة و PDF |
| `qr.js` | رمز QR لوصل التصليح وملصقات الأسعار |
| `print.js` | نافذة الطباعة (A5 و 80mm و A4) |
| `poster.js` | صورة المنتج للستوري والمربع |
| `product-art.js` | مصمم صور المنتجات باللوحة: يركب المنتج على خلفية المحل ويكتب الاسم والمواصفات من خانات المنتج |
| `admin-art.js` | مربع «صمّم الصورة» بنماذج المنتجات والمستعمل والعروض، يربط `product-art.js` باللوحة |
| `notice.js` | إعلان المحل فوگ الصفحة الرئيسية، ومحفوظ بـ `settings/notice` |
| `admin-notice.js` | صفحة «الإعلانات» باللوحة، وبيها النصوص الجاهزة |
| `ai-cut.js` | الذكاء اللي يقص المنتج من الصورة. يشتغل داخل المتصفح، والصورة ما تطلع من الجهاز |
| `admin-brand.js` | «جيب المنتج من موقع الشركة» بنموذج المنتجات: يقرا الصورة المرفوعة، يدور الموديل بموقع الشركة نفسها (الشركات بـ `BRANDS` بأول الملف، أو برابط المنتج)، ويعبي الاسم والمواصفات والصورة الرسمية. ما يحفظ شي وحده |
| `_worker.js` | الجزء الوحيد اللي يشتغل على سيرفر Cloudflare، وللوحة بس: `/api/see` يقرا الصورة (Workers AI، حد مجاني يومي)، و `/api/get` يجيب صفحة أو صورة المنتج من موقع الشركة. يحتاج تسجيل دخول مالك أو مشرف |
| `_routes.json` و `wrangler.toml` | إعدادات Cloudflare: بس عناوين `/api` تمر من السيرفر، وربط الذكاء. ما بيهن مفاتيح |
| `ai-model-*.bin` `ai-run-*.bin` `ai-ort.mjs` `ai-ort-glue.mjs` | ملفات الذكاء (23 ميگا، تنزل مرة وحدة بأول صورة، والزبون ما ينزلها). لا تغير أسماءها. الرخص بـ `ai-licenses.txt` |

ملفات اللوحة: `admin.html` (الهيكل)، `admin.css` (الشكل)، `admin.js` (الأساس وكل الأقسام القديمة)، `admin-shop.js` (الدولار، الاستيراد، الجملة، المحذوفات، الملصقات، صورة النشر)، `admin-more.js` (الملخص، النسخة الاحتياطية، العطل، المتابعة، وصل التصليح، صور الاستلام)، `admin-log.js` (سجل التعديلات).
`admin-money.js`: مبيعات المحل ودفتر الديون وسعر الشراء والربح، للمالك بس.

## قاعدة البيانات (Firestore)

الحقول اللي عليها ★ اختيارية، وإذا ما موجودة الموقع يشتغل بدونها.

- **products**: `name`، `desc`، `price` (دينار)، `cat` (chargers, cases, audio, screen, phones, other)، `brand`، `tag`، `hidden`، `imgs`، `thumb`، `imgCount`، `created`، `updated`
  - ★ `cur` ‏(IQD أو USD)، `usd` السعر بالدولار، `stock` الكمية، `out` نافذ، `models` الموديلات المتوافقة، `specs` ‏{mem, ram, screen, cpu, cam, bat}، `video`، `tr` ترجمة الاسم والوصف ‏{en: {name, desc}, ku: {name, desc}}، `del` وقت الحذف (إذا موجود فالمنتج بالمحذوفات)
- **usedDevices**: `model`، `storage`، `condition`، `battery`، `price`، `currency`، `warranty`، `status`، `pics`، `cover`، `picCount`، ★ `specs`، ★ `del`
- **offers**: `title`، `desc`، `oldPrice`، `newPrice`، `currency`، `ends`، `active`، `cover`
- **coupons**/{الكود}: `type`، `value`، `min`، `end`، `on`
- **orders** و **orderTrack**/{رقم الطلب}: الطلب، وحالته للزبون بدون اسمه
- **repairs**/{رقم الوصل} (عامة): `device`، `issue`، `price`، `status`، `history`، ★ `intake` (أكو صور استلام)
- **repairsPrivate**/{رقم الوصل} (للوحة بس): `name`، `phone`، ★ `intake` ‏{key, n, note}، ★ `told` وقت ما تبلّغ الزبون إنه جهازه جاهز
- **intake**/{رقم الوصل-آخر 4 أرقام}: `note`، `n`، والصور جوه بـ `pics/0..5`
- **repairPrices**، **warranties**، **reviews**، **works** و **worksFull**، **quotes**، **invoices**، **counters**، **loyalty** و **loyaltyAdj**، **users**، **admins**
- **settings**: `shipping`، `credit`، `location`، `warranty`، `loyalty`، `channel`، `about`، `works`، `fx` ‏{rate, step, at}، `holidays` ‏{list: [{from, to, a, b, why}]}
- **debts** (للمالك بس): `name`، `phone`، `amount`، `paid` مجموع الدفعات، `done`، `pays` ‏[{a المبلغ, day, t}]، `day`، `note`، `sale` رقم البيعة إذا جاي من المبيعات
- **sales** (للمالك بس): `pid` رقم المنتج أو فارغ، `name`، `price`، `qty`، `total`، `pay` ‏(cash أو debt)، `cost` سعر الشراء وقت البيع، `day`، `t`، `took` شكد نقص من المخزن، `debt`، `who`
- **costs**/{رقم المنتج} (للمالك بس): `v` سعر الشراء، `cur`. محفوظ هنا ومو بالمنتج حتى ما يوصل لصفحات الزبائن
- **counts**: عدادات بدون أي معلومة شخصية. `wa_المنتج`، `cart_المنتج`، `q_الكلمة`، وكل واحد بيه `n`
- **log**: سجل التعديلات. `at`، `by`، `who`، `kind`، `name`، `act`، `ch` ‏[{f, a, b}]
- **errors**: أخطاء الموقع. `msg`، `src`، `page`، `ua`، `at`

قواعد الحماية مكتوبة بـ Firebase Console ← Firestore ← Rules. أي قسم جديد بقاعدة البيانات يحتاج قاعدة هناك، وإلا القراءة والكتابة تنرفض.

## شلون أضيف ميزة جديدة؟

1. قسم جديد بالرئيسية: سوي ملف `.js` وحده، واستخدم دوال `ALMAS` من `common.js` (مثلاً `ALMAS.list("اسم_القسم")` و `ALMAS.wa("رسالة")`)، وضيف سطر `<script>` بآخر `index.html`.
2. صفحة جديدة: انسخ `privacy.html` وغيّر اللي جوه `<main>`.
3. قسم جديد باللوحة: ضيف زر بالقائمة بيه `data-t="اسم"` و `<section class="pane" id="p-اسم">` بـ `admin.html`، والكود بـ `admin-more.js`، واسم الصلاحية بـ `PG` جوه `admin.js`.
4. للكتابة بقاعدة البيانات من اللوحة، خذ `setDoc` و `updateDoc` من `/admin-log.js` حتى التغيير ينكتب بالسجل وحده.
5. الألوان من المتغيرات (`--navy`، `--blue`، `--cyan`، `--ice`)، وجرّب الوضع الليلي وعرض 360px.

## شلون أرفع تعديل؟

1. افتح https://github.com/rh7Xfr/almas-store
2. «Add file» ثم «Upload files»، واسحب الملفات اللي تغيرت.
3. اضغط «Commit changes». Cloudflare ينشرها وحده خلال دقيقة تقريباً.

للرجوع لنسخة قديمة: من Cloudflare ← Workers & Pages ← almas-store-iq ← Deployments، اختار نسخة قبلها واضغط «Rollback to this deployment».

</div>
