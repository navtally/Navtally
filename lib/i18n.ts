import type { AppLanguage } from "@/lib/types";

/**
 * Single translation table keyed by the exact English source string.
 *
 * The English UI uses these keys as its default copy, with approved overrides
 * below. Persian is served from this table. Values may contain `{{name}}`
 * placeholders which are substituted by `interpolate`.
 *
 * The table also covers server/validation messages so `translateServerMessage`
 * can localize dynamic API error strings and import details.
 */
export const MESSAGES_FA: Record<string, string> = {
  // ── Outcome / side enum labels ─────────────────────────────────────────────
  Win: "برد",
  Loss: "باخت",
  Closed: "بسته",
  "Closed trades": "معاملات بسته‌شده",
  fees: "کارمزد",

  // ── Trade analysis panel ───────────────────────────────────────────────────
  "Trade performance": "عملکرد معاملاتی",
  "Closed trade outcomes": "نتایج معاملات بسته‌شده",
  "Avg. net gain": "میانگین سود خالص",
  "Avg. net loss": "میانگین زیان خالص",
  "Avg. return on margin": "میانگین بازده مارجین",
  "Most profitable strategy": "سودآورترین استراتژی",
  "{{percent}} win": "{{percent}} برد",
  "{{count}} trade": "{{count}} معامله",
  "{{count}} trades": "{{count}} معامله",
  "{{count}} trade · {{amount}} net": "{{count}} معامله · {{amount}} خالص",
  "{{count}} trades · {{amount}} net": "{{count}} معامله · {{amount}} خالص",
  "No closed trades yet": "هنوز معاملهٔ بسته‌شده‌ای ثبت نشده است",
  "Record a closed trade to see trade outcomes, average gains and losses, and strategy performance.":
    "برای دیدن نتایج معاملات، میانگین سود و زیان و عملکرد استراتژی‌ها، یک معاملهٔ بسته‌شده ثبت کنید.",
  "Record a trade": "ثبت معامله",
  "{{wins}} wins · {{losses}} losses": "{{wins}} برد · {{losses}} باخت",
  "{{wins}} wins · {{losses}} losses · {{be}} BE":
    "{{wins}} برد · {{losses}} باخت · {{be}} سربه‌سر",
  "Filter by result": "فیلتر بر اساس نتیجه",
  "Filter by direction": "فیلتر بر اساس جهت",
  "Filter by strategy": "فیلتر بر اساس استراتژی",
  "Settings saved.": "تنظیمات ذخیره شد.",
  "Realized account balance: {{amount}}": "موجودی تحقق‌یافتهٔ حساب: {{amount}}",
  "Account equity: {{equity}} including estimated P&L from {{count}} open position.":
    "ارزش کل حساب: {{equity}}، با احتساب سود و زیان برآوردی {{count}} پوزیشن باز.",
  "Account equity: {{equity}} including estimated P&L from {{count}} open positions.":
    "ارزش کل حساب: {{equity}}، با احتساب سود و زیان برآوردی {{count}} پوزیشن باز.",
  "No open positions.": "پوزیشن بازی وجود ندارد.",
  "Record your first USDT-margined futures trade. Realized balance starts at {{amount}} and every metric updates from your local database.":
    "نخستین معاملهٔ فیوچرز با مارجین USDT خود را ثبت کنید. موجودی تحقق‌یافته از {{amount}} آغاز می‌شود و تمام شاخص‌ها از دیتابیس محلی شما به‌روزرسانی می‌شوند.",
  "Realized balance: {{amount}} · {{count}} closed trade":
    "موجودی تحقق‌یافته: {{amount}} · {{count}} معاملهٔ بسته‌شده",
  "Realized balance: {{amount}} · {{count}} closed trades":
    "موجودی تحقق‌یافته: {{amount}} · {{count}} معاملهٔ بسته‌شده",

  // ── Shared actions / chrome ────────────────────────────────────────────────
  Cancel: "لغو",
  Delete: "حذف",
  Close: "بستن",
  Search: "جستجو",
  Reset: "بازنشانی",
  All: "همه",
  Optional: "اختیاری",
  Required: "الزامی",
  units: "واحد",
  "Saving…": "در حال ذخیره…",
  "Working…": "در حال انجام…",
  "Deleting…": "در حال حذف…",
  "Close dialog": "بستن پنجره",
  "Dismiss notification": "بستن اعلان",
  "Open navigation menu": "باز کردن منو",
  "Close notifications": "بستن اعلان‌ها",

  // ── Sidebar / navigation ───────────────────────────────────────────────────
  Overview: "نمای کلی",
  "Realized balance chart": "نمودار موجودی تحقق‌یافته",
  "Trade analysis": "تحلیل معاملات",
  "Trade log": "تاریخچهٔ معاملات",
  "Trading journal": "ژورنال معاملاتی",
  "Add trade": "افزودن معامله",
  Workspace: "داشبورد",
  "Risk monitor": "پایش ریسک",
  "Drawdown monitor": "پایش افت سرمایه",
  "Drawdown warning": "هشدار افت سرمایه",
  "of {{value}}%": "از {{value}}٪",
  "Peak-to-trough drawdown on realized balance.":
    "افت از سقف تا کف موجودی تحقق‌یافته.",
  "Drawdown appears after your first closed trade.":
    "افت پس از نخستین معاملهٔ بسته‌شده نمایش داده می‌شود.",
  "At or above the {{value}}% threshold · review risk":
    "افت سرمایه به {{value}}٪ رسیده یا از آن گذشته است. ریسک معاملات را بررسی کنید.",
  "Below the {{value}}% threshold": "کمتر از آستانهٔ {{value}}٪",
  "Monitoring only · no automatic trading action":
    "فقط پایش · بدون اقدام خودکار معاملاتی",
  Ready: "آماده",
  "Journal status": "وضعیت ژورنال",
  "{{closed}} closed · {{open}} open": "{{closed}} بسته · {{open}} باز",
  "Add your first trade to begin tracking.":
    "برای شروع ثبت عملکرد، نخستین معاملهٔ خود را ثبت کنید.",
  "{{rate}}% win": "{{rate}}٪ برد",
  "Local trader": "معامله‌گر",
  "Local SQLite journal · v1.1": "ژورنال معاملاتی محلی · نسخهٔ ۱.۱",
  "Navtally home": "خانهٔ نَو تَلی",
  "Close navigation menu": "بستن منو",
  "Primary navigation": "منوی اصلی",
  Navigation: "منو",

  // ── Topbar ─────────────────────────────────────────────────────────────────
  Navtally: "نَو تَلی",
  "Local SQLite": "SQLite محلی",
  Data: "داده",
  "Journal summary": "خلاصهٔ ژورنال",
  "No activity yet": "هنوز فعالیتی نیست",
  "Calculated from recorded trades": "محاسبه‌شده از معاملات ثبت‌شده",
  "Your journal is ready": "ژورنال شما آماده است",
  "Record your first trade to start the realized balance chart and performance metrics.":
    "برای دیدن نمودار موجودی تحقق‌یافته و شاخص‌های معاملات بسته‌شده، یک معاملهٔ بسته‌شده ثبت کنید.",
  "Performance snapshot": "خلاصهٔ عملکرد",
  "Win rate": "نرخ برد",
  Open: "باز",
  Unrealized: "تحقق‌نیافته",
  "Based on recorded trades": "بر اساس معاملات ثبت‌شده",
  "Open the trade log": "باز کردن تاریخچهٔ معاملات",
  "Review recent trades": "مرور معاملات اخیر",
  "{{currency}} account": "حساب {{currency}}",
  Notifications: "اعلان‌ها",
  "Welcome to Navtally": "به نَو تَلی خوش آمدید",
  "Start tracking your trades with the New trade button.":
    "با دکمهٔ «معاملهٔ جدید» رهگیری معاملات خود را آغاز کنید.",
  "Data management": "مدیریت داده",
  "Import, export, or backup your journal data anytime.":
    "هر زمان داده‌های ژورنال را وارد، صادر یا پشتیبان کنید.",

  // ── Dashboard ──────────────────────────────────────────────────────────────
  "Personal journal": "ژورنال شخصی",
  "Local-only": "ذخیره روی دستگاه",
  "Trading overview": "نمای کلی معاملات",
  "Your journal starts here": "ژورنال شما از اینجا آغاز می‌شود",
  "Review trade log": "مرور تاریخچهٔ معاملات",
  "Realized balance": "موجودی تحقق‌یافته",
  "Unrealized P&L": "سود و زیان تحقق‌نیافته",
  "Account equity": "ارزش کل حساب",
  "Margin in use": "مارجین پوزیشن‌های باز",
  Realized: "تحقق‌یافته",
  Total: "کل",
  Collateral: "مارجین درگیر",
  "Initial {{initial}} + closed P&L": "موجودی اولیه ({{initial}}) + سود و زیان خالص تحقق‌یافته",
  "{{count}} open position · mark to market":
    "{{count}} پوزیشن باز · بر اساس قیمت مبنا",
  "{{count}} open positions · mark to market":
    "{{count}} پوزیشن باز · بر اساس قیمت مبنا",
  "0 open positions · mark to market": "۰ پوزیشن باز · بر اساس قیمت مبنا",
  "Realized balance + unrealized P&L":
    "موجودی تحقق‌یافته + سود و زیان تحقق‌نیافته",
  "Locked collateral · {{fees}} total fees":
    "مارجین پوزیشن‌های باز · {{fees}} خالص کارمزد و فاندینگ همهٔ معاملات",
  "Persisted in local SQLite": "ذخیره‌شده در SQLite محلی",
  "USD / USDT linear futures": "فیوچرز خطی USD / USDT",
  "Manual entries only · No exchange connection": "فقط ورود دستی · بدون اتصال به صرافی",
  "Net P&L": "سود/زیان خالص",
  "{{percent}} return on starting balance": "بازده {{percent}} روی موجودی اولیه",
  "Starts after your first closed trade": "پس از نخستین معاملهٔ بسته‌شده آغاز می‌شود",
  "No closed trades": "بدون معاملهٔ بسته",
  "Awaiting first close": "در انتظار اولین معامله بسته‌شده",
  "Profit factor": "فاکتور سود",
  "{{amount}} total net gains": "{{amount}} مجموع سود معاملات سودده، پس از هزینه‌ها",
  "Total net gains ÷ absolute total net losses":
    "مجموع سود معاملات سودده ÷ قدرمطلق مجموع زیان معاملات زیان‌ده، پس از هزینه‌ها",
  "No loss data yet": "هنوز باختی ثبت نشده",
  "Max drawdown": "بیشترین افت سرمایه",
  "Peak-to-trough on realized balance": "از سقف تا کف موجودی تحقق‌یافته",
  "{{count}} day from peak to trough": "{{count}} روز از سقف تا کف",
  "{{count}} days from peak to trough": "{{count}} روز از سقف تا کف",
  "Same-day drawdown": "افت در همان روز",
  "No drawdown recorded": "افتی ثبت نشده است",
  "Navtally · Single-user local trading journal · Not financial advice.":
    "نَو تَلی · ژورنال معاملاتی محلی تک‌کاربره · توصیهٔ مالی نیست.",
  "Stored on this device · No external API": "ذخیره روی این دستگاه · بدون API خارجی",
  "Delete this trade?": "این معامله حذف شود؟",
  "Delete trade": "حذف معامله",
  "This action cannot be undone.": "این عمل قابل بازگشت نیست.",
  "Deleting this trade updates your balance, performance metrics, and realized balance chart. This can't be undone.":
    "با حذف این معامله، موجودی، شاخص‌های عملکرد و نمودار موجودی تحقق‌یافته به‌روزرسانی می‌شوند. حذف معامله قابل بازگشت نیست.",
  Entry: "ورود",
  "{{symbol}} trade recorded.": "معاملهٔ {{symbol}} ثبت شد.",
  "{{symbol}} trade updated.": "معاملهٔ {{symbol}} به‌روزرسانی شد.",
  "{{symbol}} trade deleted.": "معاملهٔ {{symbol}} حذف شد.",

  // ── Equity chart ───────────────────────────────────────────────────────────
  "Portfolio performance": "عملکرد پرتفوی",
  "1M": "۱ ماه",
  "3M": "۳ ماه",
  "6M": "۶ ماه",
  "1Y": "۱ سال",
  "Realized balance from closed trades · through {{date}}":
    "موجودی تحقق‌یافته از معاملات بسته‌شده · تا {{date}}",
  "closed only": "فقط معاملات بسته‌شده",
  "Account equity incl. unrealized":
    "ارزش کل حساب با احتساب سود و زیان تحقق‌نیافته",
  "{{label}} return": "بازده {{label}}",
  "Daily P&L": "سود/زیان روزانه",
  "Trades closed": "معاملات بسته‌شده",
  Drawdown: "افت سرمایه",
  "Your realized balance chart starts with a closed trade":
    "نمودار موجودی تحقق‌یافته پس از ثبت اولین معاملهٔ بسته‌شده نمایش داده می‌شود",
  "Starting balance: {{amount}}. Record a closed trade to see the chart.":
    "موجودی اولیه: {{amount}}. برای دیدن نمودار، یک معاملهٔ بسته‌شده ثبت کنید.",
  "Add your first trade": "افزودن نخستین معامله",
  "Best day": "بهترین روز",
  "Worst day": "بدترین روز",
  "Avg. holding time": "میانگین مدت نگهداری پوزیشن",
  "Current streak": "برد یا باخت پیاپی",
  "{{count}} win": "{{count}} برد",
  "{{count}} wins": "{{count}} برد",
  "{{count}} loss": "{{count}} باخت",
  "{{count}} losses": "{{count}} باخت",
  "Realized balance chart ({{label}}). Starting balance for the period: {{from}}. Ending balance: {{to}}.":
    "نمودار موجودی تحقق‌یافته ({{label}}). موجودی ابتدای بازه: {{from}}. موجودی پایان بازه: {{to}}.",

  // ── Execution panel ────────────────────────────────────────────────────────
  "Track and analyze your trading performance":
    "عملکرد معاملاتی خود را رهگیری و تحلیل کنید",
  "New trade": "معاملهٔ جدید",
  "Trade distribution": "توزیع معاملات",
  Wins: "بردها",
  Losses: "باخت‌ها",
  Breakeven: "سربه‌سر",
  "Best strategy": "بهترین استراتژی",
  "Total P&L": "سود/زیان کل",
  "Recent trades": "معاملات اخیر",
  "No trades yet": "هنوز معامله‌ای نیست",

  // ── Trades table ───────────────────────────────────────────────────────────
  "Open and closed trades": "معاملات باز و بسته‌شده",
  "No positions recorded yet.": "هنوز پوزیشنی ثبت نشده است.",
  "{{shown}} of {{total}} positions shown · {{open}} open":
    "نمایش {{shown}} از {{total}} معامله · {{open}} پوزیشن باز در ژورنال",
  "Export CSV": "دریافت خروجی CSV",
  "No trades recorded yet": "هنوز معامله‌ای ثبت نشده است",
  "Record an open position or a closed futures trade to populate your journal and dashboard.":
    "یک پوزیشن باز یا معاملهٔ بسته‌شدهٔ فیوچرز ثبت کنید تا در ژورنال و داشبورد نمایش داده شود.",
  "Record your first trade": "ثبت نخستین معامله",
  "Download empty CSV template": "دانلود قالب خالی CSV",
  "Search symbol, strategy, or notes…": "جست‌وجو بر اساس نماد، استراتژی یا یادداشت…",
  "Search trades": "جستجوی معاملات",
  "All results": "همهٔ نتایج",
  "Long & short": "لانگ و شورت",
  Long: "لانگ",
  Short: "شورت",
  "All strategies": "همهٔ استراتژی‌ها",
  "No trades match these filters": "هیچ معامله‌ای با این فیلترها مطابقت ندارد",
  "Try another symbol, direction, or result.":
    "نماد، جهت یا نتیجهٔ دیگری را امتحان کنید.",
  "Reset filters": "بازنشانی فیلترها",
  Trade: "معامله",
  Direction: "جهت",
  Status: "وضعیت",
  "Exit / mark": "قیمت خروج / قیمت مبنا",
  Qty: "مقدار",
  Margin: "مارجین",
  "Return on margin": "بازده مارجین",
  Actions: "عملیات",
  "Mark to market": "بر اساس قیمت مبنا",
  "{{side}} · fees {{fees}}": "{{side}} · کارمزد {{fees}}",
  "on margin": "بر مبنای مارجین",
  Quantity: "مقدار",
  Mark: "قیمت مبنا",
  Exit: "خروج",
  "Showing {{first}}–{{last}} of {{total}} · Page {{page}} of {{pages}}":
    "نمایش {{first}}–{{last}} از {{total}} · صفحهٔ {{page}} از {{pages}}",
  "Previous page": "صفحهٔ قبل",
  "Next page": "صفحهٔ بعد",
  "Edit {{symbol}} trade": "ویرایش معاملهٔ {{symbol}}",
  "Delete {{symbol}} trade": "حذف معاملهٔ {{symbol}}",

  // ── Trade modal ────────────────────────────────────────────────────────────
  "Edit trade": "ویرایش معامله",
  "Update the position, execution details, or notes. Metrics recalculate instantly.":
    "پوزیشن، جزئیات اجرا یا یادداشت‌ها را به‌روزرسانی کنید. شاخص‌ها بی‌درنگ بازمحاسبه می‌شوند.",
  "Record a USDT-margined linear futures position. Quantity and P&L are calculated from margin and leverage.":
    "یک پوزیشن فیوچرز خطی با مارجین USDT ثبت کنید. مقدار و سود/زیان از مارجین و اهرم محاسبه می‌شوند.",
  "Leverage is applied once through position size. P&L is never multiplied by leverage twice.":
    "ارزش اسمی پوزیشن برابر است با مارجین × اهرم. سود و زیان بر اساس مقدار حاصل محاسبه می‌شود.",
  "Save changes": "ذخیرهٔ تغییرات",
  "Record trade": "ثبت معامله",
  "Open position": "پوزیشن باز",
  "Closed trade": "معاملهٔ بسته‌شده",
  Symbol: "نماد",
  Strategy: "استراتژی",
  Timing: "زمان‌بندی",
  "Entry date": "تاریخ ورود",
  "Entry time": "ساعت ورود",
  "Exit date": "تاریخ خروج",
  "Exit time": "ساعت خروج",
  "Local time": "زمان محلی",
  "Entered in your device time zone. Stored as UTC.":
    "بر اساس منطقهٔ زمانی دستگاه شما وارد می‌شود و به‌صورت UTC ذخیره می‌شود.",
  "This local time was skipped when the clocks changed. Choose another time.":
    "با تغییر ساعت تابستانی، این زمان از ساعت محلی حذف شده است. زمان دیگری انتخاب کنید.",
  "Position & execution": "پوزیشن و اجرا",
  "Entry price": "قیمت ورود",
  "Exit price": "قیمت خروج",
  "Mark price": "قیمت مبنای ارزش‌گذاری",
  Leverage: "اهرم",
  "1× – 125×": "۱ تا ۱۲۵ برابر",
  "Fees & risk": "کارمزد و ریسک",
  "Trading fees": "کارمزد معاملات",
  "Funding fees": "فاندینگ",
  "Negative means you received funding.": "عدد منفی یعنی فاندینگ دریافت کرده‌اید.",
  "Stop loss": "حد ضرر",
  "Take profit": "حد سود",
  Notes: "یادداشت",
  "Position preview": "پیش‌نمایش پوزیشن",
  "Position notional": "ارزش اسمی پوزیشن",
  "Break-even": "قیمت سربه‌سر",
  "Gross P&L": "سود/زیان ناخالص",
  "Total fees": "کارمزد کل",
  "Realized net P&L": "سود و زیان خالص تحقق‌یافته",
  "Unrealized net P&L": "سود و زیان خالص تحقق‌نیافته",
  "Net P&L = (valuation price − entry price) × quantity × direction − trading fees − funding. Direction is +1 for long and −1 for short. The valuation price is the exit price for closed trades and the mark price for open positions.":
    "سود و زیان خالص = (قیمت مبنا − قیمت ورود) × مقدار × ضریب جهت − کارمزد معامله − فاندینگ. ضریب جهت برای لانگ ۱+ و برای شورت ۱− است. قیمت مبنا برای معاملهٔ بسته‌شده، قیمت خروج و برای پوزیشن باز، قیمت مبنای ارزش‌گذاری است.",
  "Unrealized P&L uses the mark price and is not added to realized balance.":
    "سود و زیان تحقق‌نیافته از قیمت مبنای ارزش‌گذاری محاسبه می‌شود و به موجودی تحقق‌یافته افزوده نمی‌شود.",
  "Enter entry price, margin, and leverage to see position notional and P&L.":
    "برای مشاهدهٔ ارزش اسمی پوزیشن و سود/زیان، قیمت ورود، مارجین و اهرم را وارد کنید.",
  "Some fields need attention before this trade can be saved.":
    "پیش از ذخیرهٔ این معامله، برخی فیلدها نیاز به اصلاح دارند.",
  "The trade could not be saved.": "ذخیرهٔ معامله ممکن نشد.",
  "Enter the last price you know. If you leave this blank, the calculation uses the entry price.":
    "آخرین قیمتی را که در اختیار دارید وارد کنید. اگر این فیلد را خالی بگذارید، محاسبه بر اساس قیمت ورود انجام می‌شود.",
  "Setup quality, execution, mistakes, market context…":
    "کیفیت ستاپ، نحوهٔ اجرای معامله، اشتباهات، شرایط بازار…",
  "Liquidity sweep": "جمع‌آوری نقدینگی",

  // ── Settings modal ─────────────────────────────────────────────────────────
  "Account settings": "تنظیمات حساب",
  "Set the starting balance, currency, language, and appearance.":
    "موجودی اولیه، واحد پول، زبان و ظاهر را تنظیم کنید.",
  "Language and appearance changes apply immediately.":
    "تغییر زبان و ظاهر فوراً اعمال می‌شود.",
  "Save settings": "ذخیرهٔ تنظیمات",
  "Starting balance": "موجودی اولیه",
  "Your starting balance is the baseline for realized return and the realized balance chart. Changing it doesn't record a deposit.":
    "موجودی اولیه مبنای بازده تحقق‌یافته و نمودار موجودی تحقق‌یافته است. تغییر آن واریزی ثبت نمی‌کند.",
  Current: "کنونی",
  "Account currency": "واحد پول حساب",
  "USD and USDT are treated as equivalent account units.":
    "USD و USDT به‌عنوان واحدهای معادل حساب در نظر گرفته می‌شوند.",
  "Interface language": "زبان رابط",
  "Interface text and number formatting": "متن رابط و قالب‌بندی اعداد",
  Appearance: "ظاهر",
  System: "سیستم",
  Light: "روشن",
  Dark: "تیره",
  "Follows your device's appearance setting": "مطابق تنظیم ظاهر دستگاه",
  "Light theme": "ظاهر روشن",
  "Dark theme": "ظاهر تیره",
  "You have {{count}} recorded trade":
    "شما {{count}} معاملهٔ ثبت‌شده دارید",
  "You have {{count}} recorded trades":
    "شما {{count}} معاملهٔ ثبت‌شده دارید",
  "Changing the starting balance recalculates return percentages and drawdown, but never modifies trade P&L.":
    "تغییر موجودی اولیه، درصدهای بازده و افت سرمایه را بازمحاسبه می‌کند، اما هرگز سود/زیان معاملات را تغییر نمی‌دهد.",
  "Settings are stored in the local SQLite database on this device. Nothing leaves this device.":
    "تنظیمات در دیتابیس محلی SQLite روی همین دستگاه ذخیره می‌شوند. هیچ داده‌ای از این دستگاه خارج نمی‌شود.",
  "Check the account settings before saving.":
    "پیش از ذخیره، تنظیمات حساب را بررسی کنید.",
  "Settings could not be saved.": "ذخیرهٔ تنظیمات ممکن نشد.",

  // ── Data modal ─────────────────────────────────────────────────────────────
  "Journal data & backups": "داده‌های ژورنال و نسخه‌های پشتیبان",
  "Import or export trades, or restore a journal backup. Files are processed on this device.":
    "معاملات را وارد کنید، خروجی بگیرید یا نسخهٔ پشتیبان ژورنال را بازیابی کنید. فایل‌ها روی همین دستگاه پردازش می‌شوند.",
  Export: "خروجی‌گیری",
  "Trades CSV": "فایل CSV معاملات",
  "{{count}} trade · open in a spreadsheet or re-import into Navtally":
    "{{count}} معامله · قابل باز کردن در برنامه‌های صفحه‌گسترده و ورود دوباره به نَو تَلی",
  "{{count}} trades · open in a spreadsheet or re-import into Navtally":
    "{{count}} معامله · قابل باز کردن در برنامه‌های صفحه‌گسترده و ورود دوباره به نَو تَلی",
  "Full JSON backup": "پشتیبان کامل JSON",
  "Trades plus account settings for a complete restore":
    "معاملات به‌همراه تنظیمات حساب برای بازیابی کامل",
  "Import trades from CSV": "ورود معاملات از CSV",
  "Use a CSV exported from Navtally, or include these required columns: symbol, side, entry_date, entry_price, margin, leverage, strategy. Navtally checks every row before saving.":
    "از فایل CSV خروجی نَو تَلی استفاده کنید یا این ستون‌های الزامی را در فایل بگذارید: symbol، side، entry_date، entry_price، margin، leverage، strategy. همهٔ ردیف‌ها پیش از ذخیره بررسی می‌شوند.",
  "This replaces every trade in your journal with the trades in this CSV. This can't be undone.":
    "معاملات این فایل CSV جای همهٔ معاملات فعلی ژورنال را می‌گیرند. این کار قابل بازگشت نیست.",
  "This adds trades from the CSV to your journal. Importing the same trades again creates duplicates.":
    "معاملات فایل CSV به ژورنال اضافه می‌شوند. اگر همان معاملات را دوباره وارد کنید، تکراری ثبت می‌شوند.",
  "Append trades": "افزودن معاملات",
  "Replace all trades": "جایگزینی همهٔ معاملات",
  "Choose CSV": "انتخاب CSV",
  "Restore JSON backup": "بازیابی پشتیبان JSON",
  "Restoring replaces your current trades and account settings with those in the backup. To keep a copy of your current journal, download a backup first.":
    "نسخهٔ پشتیبان جای همهٔ معاملات و تنظیمات فعلی حساب را می‌گیرد. اگر می‌خواهید یک نسخه از ژورنال فعلی را نگه دارید، ابتدا نسخهٔ پشتیبان آن را دانلود کنید.",
  "Choose backup": "انتخاب پشتیبان",
  "Full restore replaces existing data": "بازیابی کامل، دادهٔ موجود را جایگزین می‌کند",
  "Import mode: {{mode}}": "روش ورود: {{mode}}",
  "Add to existing trades": "افزودن به معاملات فعلی",
  "This replaces all current trades and account settings with the contents of the backup. This can't be undone.":
    "همهٔ معاملات و تنظیمات فعلی حساب با محتوای نسخهٔ پشتیبان جایگزین می‌شوند. این کار قابل بازگشت نیست.",
  "Restore backup": "بازیابی پشتیبان",
  "Import CSV": "ورود CSV",
  "Backup restored. {{count}} trade recovered.":
    "نسخهٔ پشتیبان بازیابی شد. تعداد معاملات بازیابی‌شده: {{count}}.",
  "Backup restored. {{count}} trades recovered.":
    "نسخهٔ پشتیبان بازیابی شد. تعداد معاملات بازیابی‌شده: {{count}}.",
  "Imported {{count}} trade.": "{{count}} معامله وارد شد.",
  "Imported {{count}} trades.": "{{count}} معامله وارد شد.",
  "Exact duplicate trades": "معاملات کاملاً تکراری",
  "Showing the first 100 matches.": "۱۰۰ مورد نخست نمایش داده می‌شود.",
  "No duplicates remain. Confirm to keep all rows.": "مورد تکراری باقی نمانده است. حفظ همهٔ ردیف‌ها را تأیید کنید.",
  "Skip duplicates": "رد کردن تکراری‌ها",
  "Invalid or duplicate trade ID.": "شناسهٔ معامله نامعتبر یا تکراری است.",
  "Invalid trade timestamp.": "زمان ثبت معامله نامعتبر است.",
  "Too many columns. Check decimal separators.": "تعداد ستون‌ها بیش از حد است. جداکننده‌های اعشار را بررسی کنید.",
  "Keep all rows": "حفظ همهٔ ردیف‌ها",
  "Use at most 15 significant digits and 18 decimal places.": "حداکثر ۱۵ رقم معنادار و ۱۸ رقم اعشار وارد کنید.",
  "Position size must remain positive at eight decimal places.": "اندازهٔ موقعیت باید با هشت رقم اعشار مثبت باقی بماند.",
  "Calculated quantity is outside the supported range. Check entry price and margin.": "حجم محاسبه‌شده خارج از محدودهٔ مجاز است. قیمت ورود و مارجین را بررسی کنید.",
  "Calculated P&L exceeds cent precision. Check prices, margin and fees.": "محاسبهٔ سود و زیان با دقت سنت ممکن نیست. قیمت‌ها، مارجین و کارمزدها را بررسی کنید.",
  "Calculated return exceeds supported precision. Check margin, prices and fees.": "بازده محاسبه‌شده از دقت پشتیبانی‌شده فراتر است. مارجین، قیمت‌ها و کارمزدها را بررسی کنید.",
  "Calculated break-even price is outside the supported range.": "قیمت سربه‌سر محاسبه‌شده خارج از محدودهٔ مجاز است.",
  "Review duplicate trades before importing.": "پیش از ورود، معاملات تکراری را بررسی کنید.",
  "Use a decimal number with a dot and no grouping separators.": "عدد را با نقطهٔ اعشار و بدون جداکنندهٔ هزارگان وارد کنید.",
  "Import failed.": "ورود داده ناموفق بود.",
  "Navtally checks the file before saving. If it finds an error, your journal stays as it is.":
    "نَو تَلی فایل را پیش از ذخیره بررسی می‌کند. اگر فایل خطایی داشته باشد، ژورنال بدون تغییر می‌ماند.",
  "The selected file is empty.": "فایل انتخاب‌شده خالی است.",
  "The selected file is larger than 8 MB.":
    "فایل انتخاب‌شده بزرگ‌تر از ۸ مگابایت است.",
  "The selected file could not be read.": "خواندن فایل انتخاب‌شده ممکن نشد.",

  // ── Confirm dialog ─────────────────────────────────────────────────────────
  "This removes the trade from the journal and recalculates all metrics. It cannot be undone.":
    "این کار معامله را از ژورنال حذف کرده و تمام شاخص‌ها را بازمحاسبه می‌کند. قابل بازگشت نیست.",

  // ── Server / validation messages ───────────────────────────────────────────
  "Symbol is required.": "نماد الزامی است.",
  "Use 2–20 characters: letters, numbers, ., /, _ or -.":
    "نماد باید ۲ تا ۲۰ نویسه داشته باشد. با حرف انگلیسی یا رقم لاتین شروع کنید. پس از نویسهٔ اول، نقطه، اسلش، زیرخط و خط تیره هم مجازند. فاصله و دیگر نویسه‌های سفید نادیده گرفته می‌شوند.",
  "Choose Long or Short.": "لانگ یا شورت را انتخاب کنید.",
  "Choose Open or Closed.": "باز یا بسته را انتخاب کنید.",
  "Enter a valid entry date.": "تاریخ ورود معتبر وارد کنید.",
  "Entry date cannot be in the future.": "تاریخ ورود نمی‌تواند در آینده باشد.",
  "Enter a valid entry time.": "ساعت ورود معتبر وارد کنید.",
  "Closed trades need an exit date.": "معاملات بسته‌شده به تاریخ خروج نیاز دارند.",
  "Exit date cannot be in the future.": "تاریخ خروج نمی‌تواند در آینده باشد.",
  "Enter a valid exit time.": "ساعت خروج معتبر وارد کنید.",
  "Exit must be at or after the entry time.":
    "تاریخ و ساعت خروج باید هم‌زمان با ورود یا پس از آن باشد.",
  "Entry price is required.": "قیمت ورود الزامی است.",
  "Entry price must be greater than zero.": "قیمت ورود باید بزرگ‌تر از صفر باشد.",
  "Exit price is required for closed trades.":
    "برای معاملات بسته‌شده، قیمت خروج را وارد کنید.",
  "Exit price must be greater than zero.": "قیمت خروج باید بزرگ‌تر از صفر باشد.",
  "Mark price must be a number.": "قیمت مبنای ارزش‌گذاری باید عدد باشد.",
  "Mark price must be greater than zero.":
    "قیمت مبنای ارزش‌گذاری باید بزرگ‌تر از صفر باشد.",
  "Margin is required.": "مارجین الزامی است.",
  "Margin must be greater than zero.": "مارجین باید بزرگ‌تر از صفر باشد.",
  "Margin is above the supported limit.": "مارجین از حد مجاز بیشتر است.",
  "Leverage is required.": "اهرم الزامی است.",
  "Leverage must be a whole number.": "اهرم باید عدد صحیح باشد.",
  "Leverage must be between 1× and 125×.": "اهرم باید بین ۱ تا ۱۲۵ برابر باشد.",
  "Trading fees are required (use 0 if none).":
    "کارمزد معاملات الزامی است (اگر نیست ۰ وارد کنید).",
  "Trading fees cannot be negative.": "کارمزد معاملات نمی‌تواند منفی باشد.",
  "Trading fees are above the supported limit.":
    "کارمزد معاملات از حد مجاز بیشتر است.",
  "Funding fees must be a number.": "فاندینگ باید عدد باشد.",
  "Funding fees are above the supported limit.":
    "فاندینگ از حد مجاز بیشتر است.",
  "Stop loss must be a number.": "حد ضرر باید عدد باشد.",
  "Stop loss must be greater than zero.": "حد ضرر باید بزرگ‌تر از صفر باشد.",
  "Long stop loss must be below the entry price.":
    "حد ضرر لانگ باید پایین‌تر از قیمت ورود باشد.",
  "Short stop loss must be above the entry price.":
    "حد ضرر شورت باید بالاتر از قیمت ورود باشد.",
  "Take profit must be a number.": "حد سود باید عدد باشد.",
  "Take profit must be greater than zero.": "حد سود باید بزرگ‌تر از صفر باشد.",
  "Long take profit must be above the entry price.":
    "حد سود لانگ باید بالاتر از قیمت ورود باشد.",
  "Short take profit must be below the entry price.":
    "حد سود شورت باید پایین‌تر از قیمت ورود باشد.",
  "Position notional is outside the supported range.":
    "ارزش اسمی پوزیشن خارج از محدودهٔ پشتیبانی‌شده است.",
  "Strategy is required.": "استراتژی الزامی است.",
  "Strategy must be 60 characters or fewer.":
    "استراتژی باید حداکثر ۶۰ نویسه باشد.",
  "Notes must be 2,000 characters or fewer.":
    "یادداشت باید حداکثر ۲٬۰۰۰ نویسه باشد.",
  "Initial balance is required.": "موجودی اولیه الزامی است.",
  "Initial balance must be greater than zero.":
    "موجودی اولیه باید بزرگ‌تر از صفر باشد.",
  "Initial balance is above the supported limit.":
    "موجودی اولیه از حد مجاز بیشتر است.",
  "Choose USD or USDT.": "USD یا USDT را انتخاب کنید.",
  "Choose English or Persian.": "انگلیسی یا فارسی را انتخاب کنید.",
  "Choose light, dark, or system appearance.":
    "ظاهر روشن، تیره یا سیستم را انتخاب کنید.",
  "CSV contains an unterminated quoted value.":
    "یکی از مقادیر فایل CSV علامت نقل‌قول پایانی ندارد.",
  "Could not read CSV.": "خواندن فایل CSV ممکن نشد.",
  "CSV must include a header and at least one trade.":
    "فایل CSV باید سرستون و حداقل یک معامله داشته باشد.",
  "CSV did not contain any trade rows.": "فایل CSV هیچ ردیف معامله‌ای ندارد.",
  "File is not valid JSON.": "فایل JSON معتبر نیست.",
  "Backup file is empty.":
    "فایل خالی است یا حاوی نسخهٔ پشتیبان نَو تَلی نیست. یک فایل پشتیبان JSON که از نَو تَلی خروجی گرفته‌اید انتخاب کنید.",
  "Unsupported backup version. Expected version 1.":
    "فایل پشتیبان نسخهٔ ۱ را انتخاب کنید. نسخهٔ این فایل متفاوت است یا مشخص نشده است.",
  "Backup has no trades array.":
    "فهرست معاملات در فایل پشتیبان وجود ندارد یا معتبر نیست.",
  "Request body must be valid JSON.": "بدنهٔ درخواست باید JSON معتبر باشد.",
  "Request host is not allowed.": "میزبان درخواست مجاز نیست.",
  "Unsupported CSV version marker.": "نشانگر نسخهٔ CSV پشتیبانی نمی‌شود.",
  "Cross-origin requests are not allowed.":
    "درخواست‌های از مبدأ دیگر مجاز نیستند.",
  "Cross-site requests are not allowed.":
    "درخواست‌های بین‌سایتی مجاز نیستند.",
  "Content-Type must be application/json.":
    "نوع محتوای درخواست باید application/json باشد.",
  "Request body is too large.": "بدنهٔ درخواست بیش از حد بزرگ است.",
  "This file is not a supported backup.":
    "این فایل پشتیبان پشتیبانی‌شده نیست.",
  "Please fix the highlighted trade fields.":
    "لطفاً فیلدهای مشخص‌شدهٔ معامله را اصلاح کنید.",
  "Could not save the trade. Check the local database.":
    "معامله ذخیره نشد. دوباره تلاش کنید.",
  "Please fix the highlighted settings.":
    "لطفاً تنظیمات مشخص‌شده را اصلاح کنید.",
  "Could not save settings. Check the local database.":
    "تنظیمات ذخیره نشد. دوباره تلاش کنید.",
  "Import payload is empty.": "دادهٔ ورودی خالی است.",
  "Choose a CSV or JSON import.": "ورود CSV یا JSON را انتخاب کنید.",
  "The selected file is too large (maximum 8 MB).":
    "فایل انتخاب‌شده بیش از حد بزرگ است (حداکثر ۸ مگابایت).",
  "CSV import stopped. No trades were changed.":
    "ورود CSV متوقف شد. هیچ معامله‌ای تغییر نکرد.",
  "Backup could not be restored. No data was changed.":
    "بازیابی پشتیبان ممکن نشد. هیچ داده‌ای تغییر نکرد.",
  "Import failed. Check the file and local database.":
    "ورود داده انجام نشد. دوباره تلاش کنید.",
  "Cannot reach the local journal server. Is the app still running?":
    "دسترسی به سرور محلی ژورنال ممکن نیست. آیا برنامه هنوز اجرا می‌شود؟",
  "The request could not be completed.": "درخواست کامل نشد.",
  "Trade could not be deleted.": "حذف معامله ممکن نشد.",
  "Trade not found.": "معامله پیدا نشد.",
  "Could not update the trade. Check the local database.":
    "ویرایش معامله انجام نشد. دوباره تلاش کنید.",
  "Could not delete the trade. Check the local database.":
    "معامله حذف نشد. دوباره تلاش کنید.",

  // ── Document metadata ──────────────────────────────────────────────────────
  "Navtally — Personal Trading Journal": "نَو تَلی، ژورنال معاملاتی شخصی",
};

const UI_MESSAGES_EN: Record<string, string> = {
  "Record your first trade to start the realized balance chart and performance metrics.":
    "Record a closed trade to start the realized balance chart and see closed-trade metrics.",
  "Initial {{initial}} + closed P&L": "Starting balance ({{initial}}) + realized net P&L",
  "Locked collateral · {{fees}} total fees":
    "Open-position collateral · {{fees}} net fees and funding across all trades",
  "{{shown}} of {{total}} positions shown · {{open}} open":
    "Showing {{shown}} of {{total}} trades · {{open}} open in the journal",
  "Leverage is applied once through position size. P&L is never multiplied by leverage twice.":
    "Position notional equals margin × leverage. P&L uses the resulting quantity.",
};

/**
 * Approved English presentation for raw server/validation messages.
 *
 * The API, CSV parser, and validator keep their original wire messages stable,
 * so the raw message is the lookup key. The interface still shows the approved
 * wording through this map for standalone errors, field errors, and embedded
 * CSV/backup detail messages. Unknown messages fall back to the raw string.
 */
export const MESSAGES_EN: Record<string, string> = {
  "Use 2–20 characters: letters, numbers, ., /, _ or -.":
    "Use 2–20 characters. Start with an English letter or a digit (0–9). After the first character, you can also use ., /, _, or -. Whitespace is ignored.",
  "Exit must be at or after the entry time.":
    "The exit date and time must be the same as or later than the entry date and time.",
  "Could not save the trade. Check the local database.":
    "Couldn’t save the trade. Try again.",
  "Could not save settings. Check the local database.":
    "Couldn’t save settings. Try again.",
  "Import failed. Check the file and local database.":
    "Couldn’t complete the import. Try again.",
  "Could not update the trade. Check the local database.":
    "Couldn't update the trade. Try again.",
  "Could not delete the trade. Check the local database.":
    "Couldn't delete the trade. Try again.",
  "CSV contains an unterminated quoted value.":
    "A value in the CSV is missing its closing double quote.",
  "Unsupported backup version. Expected version 1.":
    "Choose a version 1 backup. This backup uses a different or missing version.",
  "Backup file is empty.":
    "The file is empty or does not contain a Navtally backup. Choose a JSON backup exported from Navtally.",
  "Backup has no trades array.":
    "The backup file is missing a valid trade list.",
};

/** Labels for trade/settings field identifiers used in import details. */
const FIELD_LABELS_EN: Record<string, string> = {
  symbol: "Symbol",
  side: "Direction",
  status: "Status",
  entryDate: "Entry date",
  entryTime: "Entry time",
  exitDate: "Exit date",
  exitTime: "Exit time",
  entryPrice: "Entry price",
  exitPrice: "Exit price",
  markPrice: "Mark price",
  margin: "Margin",
  leverage: "Leverage",
  tradingFees: "Trading fees",
  fundingFees: "Funding fees",
  stopLoss: "Stop loss",
  takeProfit: "Take profit",
  strategy: "Strategy",
  notes: "Notes",
  initialBalance: "Starting balance",
  currency: "Account currency",
  language: "Interface language",
  theme: "Appearance",
};

export const FIELD_LABELS_FA: Record<string, string> = {
  symbol: "نماد",
  side: "جهت",
  status: "وضعیت",
  entryDate: "تاریخ ورود",
  entryTime: "ساعت ورود",
  exitDate: "تاریخ خروج",
  exitTime: "ساعت خروج",
  entryPrice: "قیمت ورود",
  exitPrice: "قیمت خروج",
  markPrice: "قیمت مبنای ارزش‌گذاری",
  margin: "مارجین",
  leverage: "اهرم",
  tradingFees: "کارمزد معاملات",
  fundingFees: "فاندینگ",
  stopLoss: "حد ضرر",
  takeProfit: "حد سود",
  strategy: "استراتژی",
  notes: "یادداشت",
  initialBalance: "موجودی اولیه",
  currency: "واحد پول",
  language: "زبان",
  theme: "ظاهر",
};

export type TranslationParams = Record<string, string | number>;

function toPersianDigits(value: string): string {
  return value.replace(/[0-9]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

export function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template;
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, key: string) => {
    const value = params[key];
    return value === undefined || value === null ? match : String(value);
  });
}

/**
 * UI translator. Unknown keys fall back to the English source string.
 */
export function translate(
  language: AppLanguage,
  key: string,
  params?: TranslationParams,
): string {
  const messages = language === "fa" ? MESSAGES_FA : UI_MESSAGES_EN;
  const template = Object.hasOwn(messages, key) ? messages[key] : key;
  return interpolate(template, params);
}

export function createTranslator(language: AppLanguage) {
  return (key: string, params?: TranslationParams) =>
    translate(language, key, params);
}

export type Translator = ReturnType<typeof createTranslator>;

/**
 * Localizes a dynamic message coming from the server (validation errors, import
 * details). Known messages are translated exactly; otherwise well-known
 * fragments are substituted and Latin digits are converted to Persian digits.
 */
export function translateServerMessage(
  message: string,
  language: AppLanguage,
): string {
  if (!message) return message;

  if (language === "en") {
    const exact = MESSAGES_EN[message];
    if (exact) return exact;

    let display = message;
    for (const [raw, approved] of Object.entries(MESSAGES_EN)) {
      if (display.includes(raw)) display = display.split(raw).join(approved);
    }
    return display;
  }

  const exact = MESSAGES_FA[message];
  if (exact) return exact;

  let result = message;
  const entries = Object.entries(MESSAGES_FA).sort(
    (a, b) => b[0].length - a[0].length,
  );
  for (const [english, persian] of entries) {
    if (english.length > 3 && result.includes(english)) {
      result = result.split(english).join(persian);
    }
  }
  return toPersianDigits(result);
}

export function translateFieldErrors(
  errors: Record<string, string>,
  language: AppLanguage,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(errors).map(([field, message]) => [
      field,
      translateServerMessage(message, language),
    ]),
  );
}

export function translateFieldName(
  field: string,
  language: AppLanguage,
): string {
  const labels = language === "fa" ? FIELD_LABELS_FA : FIELD_LABELS_EN;
  return Object.hasOwn(labels, field) ? labels[field] : field;
}

export function translateDetail(
  detail: string,
  language: AppLanguage,
): string {
  let result = detail.replace(
    /(^|\s)([A-Za-z]+):/g,
    (_, prefix: string, field: string) => `${prefix}${translateFieldName(field, language)}:`,
  );

  if (language === "en") return translateServerMessage(result, language);

  result = result.replace(/^Row\s+(\d+):\s*/i, (_, row: string) => {
    return `سطر ${toPersianDigits(row)}: `;
  });
  result = result.replace(/^Trade\s+(\d+):\s*/i, (_, row: string) => {
    return `معاملهٔ ${toPersianDigits(row)}: `;
  });
  result = result.replace(/^Settings\s*·\s*/, "تنظیمات · ");

  result = result.replace(
    /CSV is missing required columns:\s*([^.]*)\./i,
    (_, columns: string) => `ستون‌های الزامی CSV وجود ندارند: ${columns}.`,
  );

  // Add import-only guidance after localization so literal file values stay in English.
  return translateServerMessage(result, language)
    .replaceAll(
      MESSAGES_FA["Choose Long or Short."],
      "برای جهت معامله، Long یا Short را در فایل وارد کنید.",
    )
    .replaceAll(
      MESSAGES_FA["Choose Open or Closed."],
      "برای وضعیت معامله، Open یا Closed را در فایل وارد کنید.",
    );
}
