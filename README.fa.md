<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/navtally/Navtally/main/public/brand/navtally-horizontal-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/navtally/Navtally/main/public/brand/navtally-horizontal-light.svg">
    <img alt="Navtally" src="https://raw.githubusercontent.com/navtally/Navtally/main/public/brand/navtally-horizontal-light.svg" width="360">
  </picture>
</p>

<p align="center"><strong>Navigate your trading. Measure your edge.</strong></p>
<p align="center" dir="rtl"><strong>مسیر معامله‌گری‌ات را هدایت کن؛ مزیت معاملاتی‌ات را بسنج.</strong></p>

<p align="center">
  <a href="./README.md"><img alt="English version" src="https://img.shields.io/badge/ENGLISH-EN-334155?style=for-the-badge&labelColor=08131F"></a>
  <a href="./README.fa.md"><img alt="نسخه فارسی — زبان فعلی" src="https://img.shields.io/badge/PERSIAN-FA-007E77?style=for-the-badge&labelColor=08131F"></a>
</p>

<p align="right" dir="rtl">
  یک ژورنال معاملاتی شخصی با رویکرد Local-first برای ثبت، سنجش و بهبود عملکرد معاملاتی. تمام اعداد و شاخص‌ها بر اساس معاملاتی محاسبه می‌شوند که روی دستگاه خودت ذخیره کرده‌ای؛ بدون نیاز به حساب کاربری، فضای ابری یا اتصال به صرافی.
</p>

<p align="center">
  <a href="https://github.com/navtally/Navtally/actions/workflows/ci.yml"><img alt="CI workflow status" src="https://img.shields.io/github/actions/workflow/status/navtally/Navtally/ci.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=CI&labelColor=08131F"></a>
  <a href="https://github.com/navtally/Navtally/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/navtally/Navtally?style=for-the-badge&logo=github&logoColor=F4F7FA&color=007E77&labelColor=08131F"></a>
  <a href="https://github.com/navtally/Navtally/forks"><img alt="GitHub forks" src="https://img.shields.io/github/forks/navtally/Navtally?style=for-the-badge&logo=github&logoColor=F4F7FA&color=007E77&labelColor=08131F"></a>
  <a href="https://github.com/navtally/Navtally"><img alt="Version 1.0.1" src="https://img.shields.io/badge/version-1.0.1-007E77?style=for-the-badge&labelColor=08131F"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-007E77?style=for-the-badge&labelColor=08131F"></a>
  <a href="https://nodejs.org"><img alt="Node.js 22.13.0 or newer" src="https://img.shields.io/badge/Node.js-%E2%89%A522.13.0-007E77?style=for-the-badge&logo=nodedotjs&logoColor=00C9BA&labelColor=08131F"></a>
  <a href="#data-privacy-and-persistence"><img alt="Local-first, no cloud" src="https://img.shields.io/badge/Local--first-No%20Cloud-007E77?style=for-the-badge&labelColor=08131F"></a>
</p>

<p align="center">
  <a href="https://nextjs.org"><img alt="Next.js 16.5.1" src="https://img.shields.io/badge/Next.js-16.5.1-000000?style=flat-square&logo=nextdotjs&logoColor=white"></a>
  <a href="https://react.dev"><img alt="React 19.3.1" src="https://img.shields.io/badge/React-19.3.1-61DAFB?style=flat-square&logo=react&logoColor=black"></a>
  <a href="https://www.typescriptlang.org"><img alt="TypeScript 5.9.3" src="https://img.shields.io/badge/TypeScript-5.9.3-3178C6?style=flat-square&logo=typescript&logoColor=white"></a>
  <a href="https://nodejs.org/api/sqlite.html"><img alt="SQLite via node:sqlite" src="https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?style=flat-square&logo=sqlite&logoColor=white"></a>
  <a href="https://tailwindcss.com"><img alt="Tailwind CSS 3.4.19" src="https://img.shields.io/badge/Tailwind_CSS-3.4.19-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white"></a>
</p>

<p align="center" dir="rtl">
  <a href="#overview">معرفی</a> ·
  <a href="#key-features">قابلیت‌ها</a> ·
  <a href="#screenshots">تصاویر</a> ·
  <a href="#quick-start">شروع سریع</a> ·
  <a href="#data-privacy-and-persistence">داده‌ها و حریم خصوصی</a> ·
  <a href="#verification">اعتبارسنجی</a> ·
  <a href="#license">مجوز</a>
</p>

<p align="center">
  <img src="docs/screenshots/desktop-dark.png" alt="داشبورد NAVTALLY در حالت تاریک" width="920">
</p>

---

<a id="overview"></a>
<h2 dir="rtl" align="right">معرفی</h2>

<p dir="rtl" align="right">
  NAVTALLY یک ژورنال معاملاتی <strong>شخصی و تک‌کاربره با معماری Local-first</strong> است. این برنامه برای معامله‌گرانی ساخته شده که می‌خواهند عملکرد خود را ثبت، اندازه‌گیری و بهبود دهند؛ بدون اینکه اطلاعات معاملاتی‌شان را در اختیار یک سرویس آنلاین قرار دهند.
</p>

<ul dir="rtl" align="right">
  <li><strong>اطلاعاتت روی دستگاه خودت باقی می‌ماند.</strong> معاملات در یک پایگاه داده محلی SQLite ذخیره می‌شوند و خود NAVTALLY اطلاعات معاملاتی تو را بارگذاری نمی‌کند.</li>
  <li><strong>بدون حساب کاربری و بدون اتصال خارجی.</strong> هیچ سیستم احراز هویت، اتصال به صرافی یا API خارجی وجود ندارد؛ تمام شاخص‌ها از معاملاتی محاسبه می‌شوند که خودت ثبت می‌کنی.</li>
  <li><strong>طراحی‌شده برای معاملات آتی خطی با مارجین USDT.</strong> پوزیشن‌های Long و Short، اعمال صحیح اهرم فقط یک بار، کارمزدها، فاندینگ و تفکیک شفاف سود و زیان تحقق‌یافته از تحقق‌نیافته.</li>
</ul>

<a id="screenshots"></a>
<h2 dir="rtl" align="right">تصاویر برنامه</h2>

<p dir="rtl" align="right"><strong>داشبورد دسکتاپ در حالت روشن:</strong></p>

<p align="center">
  <img src="docs/screenshots/desktop-light.png" alt="داشبورد NAVTALLY در حالت روشن" width="920">
</p>

<p dir="rtl" align="right"><strong>نمای موبایل در حالت تاریک و روشن:</strong></p>

<p align="center">
  <img src="docs/screenshots/mobile-dark.png" alt="NAVTALLY در موبایل، حالت تاریک" width="250">
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-light.png" alt="NAVTALLY در موبایل، حالت روشن" width="250">
</p>

<a id="key-features"></a>
<h2 dir="rtl" align="right">قابلیت‌های اصلی</h2>

<h3 dir="rtl" align="right">معاملات و موقعیت‌ها</h3>

<ul dir="rtl" align="right">
  <li>ثبت، ویرایش و حذف موقعیت‌های معاملاتی <strong>Long</strong> یا <strong>Short</strong> در معاملات آتی خطی.</li>
  <li>ارزش‌گذاری موقعیت‌های باز بر اساس قیمت Mark واردشده توسط کاربر، همراه با تفکیک <strong>سود و زیان تحقق‌یافته و تحقق‌نیافته</strong>.</li>
  <li>محاسبه خودکار <strong>اندازه موقعیت، مقدار (Quantity)، سود و زیان خالص، بازده سرمایه (ROI) و قیمت سربه‌سر</strong>.</li>
  <li>ثبت <strong>کارمزد معاملات</strong> و <strong>کارمزد فاندینگ</strong>؛ مقدار منفی فاندینگ به معنای دریافت اعتبار توسط معامله‌گر است.</li>
  <li>ثبت <strong>حد ضرر (Stop Loss)، حد سود (Take Profit)، استراتژی و یادداشت‌ها</strong> برای هر معامله.</li>
</ul>

<h3 dir="rtl" align="right">تحلیل عملکرد و داشبورد</h3>

<ul dir="rtl" align="right">
  <li>محاسبه شاخص‌ها بر اساس معاملات واقعی: <strong>نرخ برد، ضریب سود (Profit Factor)، حداکثر افت سرمایه (Maximum Drawdown)، میانگین سود و زیان، زنجیره برد و باخت و عملکرد استراتژی‌ها</strong>.</li>
  <li><strong>نمودار موجودی تحقق‌یافته حساب</strong> با بازه‌های زمانی یک‌ماهه، سه‌ماهه، شش‌ماهه و یک‌ساله.</li>
  <li>محاسبه افت سرمایه بر اساس توالی تک‌تک معاملات بسته‌شده؛ بنابراین سقف‌ها و کف‌های ثبت‌شده در یک روز پنهان نمی‌مانند.</li>
  <li>امکان <strong>جست‌وجو</strong> و فیلتر فهرست معاملات بر اساس وضعیت، نتیجه، جهت معامله و استراتژی.</li>
</ul>

<h3 dir="rtl" align="right">داده‌ها و انتقال اطلاعات</h3>

<ul dir="rtl" align="right">
  <li>خروجی و ورود اطلاعات با فرمت <strong>CSV</strong> برای استفاده در نرم‌افزارهای صفحه‌گسترده.</li>
  <li><strong>بکاپ کامل و بازیابی JSON</strong> شامل معاملات، موجودی اولیه حساب و واحد پول.</li>
  <li>ذخیره‌سازی محلی با SQLite که اطلاعات را پس از بستن و اجرای مجدد برنامه حفظ می‌کند.</li>
</ul>

<h3 dir="rtl" align="right">رابط کاربری</h3>

<ul dir="rtl" align="right">
  <li>نوار کناری واکنش‌گرا، منوی کشویی موبایل، پنجره‌های دسترس‌پذیر، وضعیت‌های خالی و اعلان‌ها.</li>
  <li>پشتیبانی از <strong>زبان‌های انگلیسی و فارسی</strong> همراه با تغییر خودکار جهت LTR و RTL، ارقام فارسی و تاریخ شمسی.</li>
  <li>پوسته‌های <strong>روشن، تاریک و هماهنگ با تنظیمات سیستم</strong>.</li>
</ul>

<h3 dir="rtl" align="right">حساب و تنظیمات</h3>

<ul dir="rtl" align="right">
  <li>امکان تنظیم موجودی اولیه و واحد پول نمایشی حساب (<strong>USD</strong> یا <strong>USDT</strong>) در هر زمان.</li>
</ul>

<a id="quick-start"></a>
<h2 dir="rtl" align="right">شروع سریع</h2>

<h3 dir="rtl" align="right">حالت توسعه (Development)</h3>

```bash
git clone https://github.com/navtally/Navtally.git
cd Navtally
npm install
npm run dev
```

<p dir="rtl" align="right">
  سپس آدرس <a href="http://localhost:3100">http://localhost:3100</a> را در مرورگر باز کن. پورت <code>3100</code> برای جلوگیری از تداخل با برنامه‌های محلی دیگری انتخاب شده که ممکن است از قبل پورت <code>3000</code> را اشغال کرده باشند.
</p>

<h3 dir="rtl" align="right">حالت Production</h3>

```bash
npm run build
npm start
```

<p dir="rtl" align="right">
  برنامه در حالت Production نیز از همان پورت <code>3100</code> استفاده می‌کند.
</p>

<a id="requirements"></a>
<h2 dir="rtl" align="right">نیازمندی‌ها</h2>

<ul dir="rtl" align="right">
  <li><strong>Node.js نسخه 22.13.0 یا جدیدتر.</strong> ذخیره‌سازی اطلاعات از ماژول داخلی <a href="https://nodejs.org/api/sqlite.html"><code>node:sqlite</code></a> استفاده می‌کند. این ماژول از نسخه 22.13.0 به بعد بدون نیاز به فلگ <code>--experimental-sqlite</code> در دسترس است؛ نسخه‌های قدیمی‌تر به این فلگ نیاز دارند. نسخه فعلی LTS یعنی <strong>26.x</strong> پیشنهاد می‌شود؛ نسخه <strong>24.x</strong> نیز سازگار است.</li>
  <li><strong>npm</strong> که همراه Node.js نصب می‌شود و برای نصب وابستگی‌ها و اجرای دستورات پروژه به کار می‌رود.</li>
</ul>

<p dir="rtl" align="right">
  برای اجرای NAVTALLY به پایگاه داده خارجی، حساب کاربری، کلید API یا سرویس ابری نیازی نیست.
</p>

<a id="technology-stack"></a>
<h2 dir="rtl" align="right">فناوری‌های استفاده‌شده</h2>

<table dir="rtl" align="right">
  <thead>
    <tr><th>لایه</th><th>فناوری</th></tr>
  </thead>
  <tbody>
    <tr><td>محیط اجرا</td><td><code>Node.js &gt;= 22.13.0</code></td></tr>
    <tr><td>فریم‌ورک</td><td>Next.js 16.5.1 (App Router)</td></tr>
    <tr><td>رابط کاربری</td><td>React 19.3.1</td></tr>
    <tr><td>زبان برنامه‌نویسی</td><td>TypeScript 5.9.3</td></tr>
    <tr><td>استایل‌دهی</td><td>Tailwind CSS 3.4.19</td></tr>
    <tr><td>نمودارها</td><td>Recharts 3.11.3</td></tr>
    <tr><td>ذخیره‌سازی</td><td>SQLite با ماژول داخلی <code>node:sqlite</code></td></tr>
  </tbody>
</table>

<a id="data-privacy-and-persistence"></a>
<h2 dir="rtl" align="right">داده‌ها، حریم خصوصی و نحوه ذخیره‌سازی</h2>

<p dir="rtl" align="right">
  NAVTALLY یک برنامه Local-first و تک‌کاربره است. این برنامه <strong>هیچ سیستم احراز هویت، اتصال به صرافی یا API خارجی ندارد</strong>؛ تمام اطلاعات و شاخص‌های برنامه از معاملاتی به دست می‌آیند که روی همین دستگاه ذخیره شده‌اند.
</p>

<p dir="rtl" align="right">
  پایگاه داده به‌صورت خودکار در مسیر <code>data/navtally.db</code> ایجاد می‌شود. برای اجرای تست‌ها یا یک نمونه مستقل می‌توان مسیر آن را با متغیر محیطی <code>NAVTALLY_DB_PATH</code> تغییر داد:
</p>

```bash
NAVTALLY_DB_PATH="$PWD/.test-data/demo.db" npm run dev
```

<p dir="rtl" align="right">
  متغیر قدیمی <code>NORTHSTAR_DB_PATH</code> همچنان به‌عنوان مسیر جایگزین پشتیبانی می‌شود. همچنین اگر هیچ‌کدام از این متغیرها تنظیم نشده باشند و فایل <code>data/navtally.db</code> هنوز وجود نداشته باشد، در صورت وجود فایل قدیمی <code>data/northstar.db</code> از نسخه‌های قبلی، همان فایل به‌صورت خودکار مورد استفاده قرار می‌گیرد؛ بنابراین با ارتقای برنامه، ژورنال قبلی رها نمی‌شود.
</p>

<p dir="rtl" align="right">
  در اولین اجرا، ژورنال خالی است. موجودی اولیه پیش‌فرض <code>25,000 USD</code> است و می‌توان آن را از تنظیمات حساب تغییر داد. هیچ معامله‌ای از قبل به برنامه اضافه نمی‌شود.
</p>

<p dir="rtl" align="right"><strong>بکاپ‌گیری و انتقال اطلاعات به‌صورت دستی و تحت کنترل کاربر انجام می‌شود:</strong></p>

<ul dir="rtl" align="right">
  <li><strong>Data → Full JSON backup:</strong> معاملات را همراه با موجودی اولیه و واحد پول حساب صادر می‌کند. تنظیمات رابط کاربری مانند زبان و پوسته به‌صورت محلی ذخیره می‌شوند و <strong>جزء فایل بکاپ نیستند</strong>.</li>
  <li><strong>Trades CSV:</strong> فهرست معاملات را برای استفاده در نرم‌افزارهای صفحه‌گسترده صادر می‌کند.</li>
  <li>بازیابی بکاپ JSON، ژورنال فعلی را در قالب یک تراکنش جایگزین می‌کند؛ ورود اطلاعات CSV نیز امکان افزودن معاملات یا جایگزینی آن‌ها را دارد.</li>
  <li>محدودیت ۸ مگابایت فقط برای CSV است. پشتیبان JSON شناسه و زمان ثبت معاملات را نگه می‌دارد.</li>
  <li>هنگام افزودن، ردیف‌ها با ژورنال و ردیف‌های قبلی فایل مقایسه می‌شوند. هنگام جایگزینی فقط ردیف‌های قبلی فایل بررسی می‌شوند. می‌توانید موارد تکراری را رد کنید یا همهٔ ردیف‌ها را نگه دارید.</li>
  <li>عددها را با نقطهٔ اعشار و بدون جداکنندهٔ هزارگان وارد کنید. سود و زیان خالص هر معامله پس از محاسبهٔ کارمزد و فاندینگ به سنت گرد می‌شود. در نیم‌سنت دقیق، گرد کردن در جهت دور شدن از صفر است.</li>
  <li>فایل‌های نامعتبر پیش از اعمال تغییرات اعتبارسنجی می‌شوند و در صورت وجود خطا، پایگاه داده بدون تغییر باقی می‌ماند.</li>
</ul>

<p dir="rtl" align="right">
  پوشه <code>data/</code> در Git نادیده گرفته شده است؛ خود NAVTALLY این اطلاعات را به هیچ سروری ارسال نمی‌کند.
</p>

<a id="verification"></a>
<h2 dir="rtl" align="right">اعتبارسنجی و اجرای تست‌ها</h2>

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

<p dir="rtl" align="right">
  دستور <code>npm run verify</code> هر چهار مرحله را به‌ترتیب اجرا می‌کند. مجموعه تست‌ها محاسبات سود و زیان معاملات Long و Short، اعمال اهرم دقیقاً یک بار، کارمزد معاملات و فاندینگ، قیمت سربه‌سر، محاسبات افت سرمایه و منحنی ارزش حساب، اعتبارسنجی اطلاعات، رفت‌وبرگشت CSV و JSON، عملیات ثبت و ویرایش و حذف معاملات (CRUD) و ماندگاری اطلاعات SQLite میان اتصال‌های مختلف را پوشش می‌دهد.
</p>

<a id="pnl-calculation-model"></a>
<h2 dir="rtl" align="right">مدل محاسبه سود و زیان (P&L)</h2>

<p dir="rtl" align="right">
  محاسبات NAVTALLY برای قراردادهای آتی خطی با مارجین USDT بر اساس فرمول‌های زیر انجام می‌شود:
</p>

```text
notional   = margin × leverage
quantity   = notional ÷ entry price
gross P&L  = (valuation price − entry price) × quantity × direction
net P&L    = gross P&L − trading fees − funding fees
ROI        = net P&L ÷ margin
```

<p dir="rtl" align="right">
  اهرم فقط یک بار و از طریق محاسبه اندازه موقعیت اعمال می‌شود و دوباره در محاسبه سود و زیان ضرب نخواهد شد. برای معاملات بسته‌شده از قیمت خروج و برای معاملات باز از قیمت Mark استفاده می‌شود. موجودی تحقق‌یافته حساب برابر است با سرمایه اولیه به‌علاوه سود و زیان خالص معاملات بسته‌شده. سود و زیان معاملات باز به‌صورت جداگانه و به‌عنوان مقدار تحقق‌نیافته گزارش می‌شود و فقط در محاسبه ارزش کل حساب (Equity) لحاظ می‌شود.
</p>

<a id="localization-rtl-and-themes"></a>
<h2 dir="rtl" align="right">زبان، راست‌چین و پوسته‌ها</h2>

<ul dir="rtl" align="right">
  <li>زبان‌های رابط کاربری: <strong>انگلیسی و فارسی</strong>؛ انتخاب زبان از تنظیمات حساب انجام می‌شود.</li>
  <li>جهت نمایش رابط به‌صورت خودکار با زبان تغییر می‌کند: <strong>LTR</strong> برای انگلیسی و <strong>RTL</strong> برای فارسی. همچنین زبان فارسی با ارقام فارسی و تاریخ شمسی از طریق <code>Intl</code> نمایش داده می‌شود.</li>
  <li>پوسته‌ها: <strong>روشن، تاریک و هماهنگ با سیستم</strong>. در رابط فارسی از فونت محلی و همراه برنامه <strong>Vazirmatn</strong> استفاده می‌شود.</li>
</ul>

<a id="license"></a>
<h2 dir="rtl" align="right">مجوز استفاده</h2>

<p dir="rtl" align="right">
  کد منبع متعلق به پروژه تحت مجوز <a href="./LICENSE">MIT License</a> منتشر شده است.
  Copyright (c) 2026 Amir Mehrdadi.
</p>

<p dir="rtl" align="right">
  فونت <strong>Vazirmatn</strong> که در مسیر <code>public/fonts/Vazirmatn/</code> قرار دارد، مجوز جداگانه <strong>SIL Open Font License 1.1</strong> دارد. متن کامل این مجوز در فایل <a href="public/fonts/Vazirmatn/OFL.txt"><code>public/fonts/Vazirmatn/OFL.txt</code></a> موجود است. مجوز MIT جایگزین مجوز این فونت متعلق به شخص ثالث نمی‌شود و بر آن اولویت ندارد.
</p>

<a id="project-structure"></a>
<h2 dir="rtl" align="right">ساختار پروژه</h2>

```text
app/            صفحات و مسیرهای API در Next.js App Router
components/     داشبورد، نمودارها، جدول‌ها و پنجره‌های برنامه
lib/            مخزن SQLite، محاسبات مالی، تحلیل، اعتبارسنجی و CSV/JSON
public/brand/   لوگوها، آیکون‌های برنامه و Web Manifest
public/fonts/   فونت محلی Vazirmatn و مجوز OFL آن
tests/          مجموعه تست‌های Node.js
data/           پایگاه داده محلی SQLite (نادیده‌گرفته‌شده توسط Git)
```
