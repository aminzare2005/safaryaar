# نقشه راه و طرح معماری MVP1

این سند برنامه اجرایی ساخت اولین نسخه MVP برای موتور جستجوی هوشمند و مکالمه‌محور تورهای مسافرتی در پوشه `mvp1/` است.

---

## ۱. هدف و دامنه MVP1

- **هدف اصلی:** ساخت یک محصول زنده و قابل تست (End-to-End) با داده‌های واقعی **جاباما تور** (`https://api.jabama.tours/api/v1`) برای اعتبارسنجی تجربه جستجوی مکالمه‌محور و مقایسه هوشمند تورها.
- **مخاطب هدف:** مسافران به دنبال مقاصد خاص و تورهای باکیفیت/لوکس که به جای کار با فیلترهای سنتی، نیاز خود را به زبان ساده می‌نویسند.
- **مدل درآمدی در MVP1:** هدایت کاربر به صفحه رزرو آژانس مبدا از طریق **لینک ارجاع (Affiliate Redirect)** همراه با **ثبت و ردیابی کلیک‌ها (Click Tracking)**.

---

## ۲. تصمیم‌های فنی و معماری

| بخش | انتخاب نهایی | دلیل |
|---|---|---|
| **استک فنی** | Fullstack TypeScript (`Next.js App Router` + `Tailwind CSS`) | یکپارچگی زبان در کل پروژه (فرانت‌اند، بک‌اند، اسکریپت‌های Sync) |
| **دیتابیس** | `SQLite` + `Drizzle ORM` | راه‌اندازی فوری بدون نیاز به سرور مجزا، با اسکیمای رابطه‌ای آماده برای ارتقا به PostgreSQL |
| **هوش مصنوعی** | `Vercel AI SDK` | پشتیبانی همزمان از OpenAI، Google Gemini و OpenRouter از طریق تنظیمات `.env` |
| **استراتژی داده** | همگام‌سازی محلی (Local Sync) در **Unified Schema** | سرعت بالا در جستجو و مقایسه، استقلال از محدودیت‌های لحظه‌ای API مبدا، و آمادگی برای افزودن آژانس‌های بعدی |
| **رابط کاربری (UI/UX)** | رابط هیبریدی RTL (چت مکالمه‌محور + کارت تورها + جدول مقایسه) با استفاده از **VibeFarsi MCP (کامپوننت‌های آماده shadcn فارسی)** | بهترین تجربه برای کشف، پالایش مکالمه‌ای و مقایسه سریع قیمت و امکانات؛ استفاده از کامپوننت‌های آماده صفحه چت AI و UI فارسی |

---

## ۳. داده‌های موجود از جاباما (خلاصه بررسی API)

- کل تورهای قابل دریافت در `/tours/listing`: حدود **۸۱۹ تور**
- فیلدهای کلیدی لیست و جزئیات (`/tours/{public_id}`):
  - شناسه و لینک: `id`, `public_id`, `slug`, `title`
  - قیمت و مدت: `price` (`amount`, `discounted_price`, `currency`), `duration` (`days`, `nights`)
  - موقعیت: `location.origin`, `location.destination` (شهر، استان، زون)
  - امکانات و سطح کیفی: `accommodation_type`, `transportation`, `meal_summary`, `badges` (`luxury`, `trusted_organizer`, `confirmed_departure`), `difficulty`, `age_group`
  - جزئیات تکمیلی: `short_description`, `full_description`, `inclusions`, `itineraries`, `cancellation_policy`, `departure_dates`, `is_available`, `available_seats`, `thumbnail`

---

## ۴. اسکیمای یکپارچه داده (Unified Schema)

### جدول `tours`
- `id` (PK)
- `source_agency` (مثلاً `'jabama'`)
- `external_id`, `public_id`, `slug`
- `title`, `short_description`, `full_description`
- `origin_city`, `destination_city`, `destination_province`
- `duration_days`, `duration_nights`
- `price_amount`, `discounted_price`, `currency`
- `accommodation_type`, `transportation`, `difficulty_level`, `age_group`
- `is_luxury`, `is_trusted`, `is_confirmed_departure`, `is_available`
- `meals_json`, `badges_json`, `categories_json`, `inclusions_json`, `departure_dates_json`
- `thumbnail_url`, `source_url`
- `synced_at`, `raw_payload_json`

### جدول `affiliate_clicks`
- `id` (PK)
- `tour_id` (FK -> `tours.id`)
- `source_agency`, `public_id`
- `query_context` (متن جستجوی کاربر که منجر به کلیک شد)
- `session_id`, `clicked_at`

---

## ۵. جریان کار هوش مصنوعی (AI Search & Comparison Flow)

1. کاربر پیام خود را به زبان ساده می‌نویسد (مثال: «تور لوکس ۴ روزه جنوب با اقامتگاه خاص و اتوبوس VIP از تهران»).
2. **لایه استخراج ساختار (Query Extraction):** مدل هوش مصنوعی پارامترهای ساختاریافته (مبدا، مقصد، بودجه، تعداد روز، نوع اقامت، لوکس بودن، کلمات کلیدی) را استخراج می‌کند (با `generateObject` / Tool Calling).
3. **لایه جستجو در SQLite:** کوئری بهینه روی جدول `tours` اجرا شده و کاندیداهای برتر برمی‌گردند.
4. **لایه رتبه‌بندی و مقایسه (Ranking & Summary):** هوش مصنوعی کاندیداها را بر اساس نیاز کاربر تحلیل، بهترین ۳ تا ۵ گزینه را انتخاب و دلیل پیشنهاد + خلاصه مقایسه قیمت و امکانات را تولید می‌کند.
5. **خروجی UI:** پاسخ مکالمه‌محور + کارت‌های تعاملی تور + جدول مقایسه Side-by-Side + دکمه «مشاهده و رزرو» با ردیابی کلیک (`/api/go/[tourId]`).

---

## ۶. مراحل پیاده‌سازی

1. **فاز ۱ — اسکلت پروژه و دیتابیس:** راه‌اندازی Next.js + Tailwind (RTL) + Drizzle ORM + SQLite در `mvp1/`.
2. **فاز ۲ — Sync Engine جاباما:** اسکریپت `sync:jabama` برای دریافت تورها از API جاباما و ذخیره در Unified Schema.
3. **فاز ۳ — موتور جستجوی هوش مصنوعی:** پیاده‌سازی `/api/chat` با Vercel AI SDK و ابزار جستجوی SQLite.
4. **فاز ۴ — رابط کاربری هیبریدی و Affiliate Tracking:** نصب/فعال‌سازی **VibeFarsi MCP** (توسط کاربر پیش از اجرای این فاز) و استفاده از کامپوننت‌های آماده shadcn فارسی آن (از جمله صفحه چت AI، کارت‌ها و جدول) برای ساخت رابط کاربری + مسیر ریدایرکت `/api/go/[id]`.
5. **فاز ۵ — تست و بازبینی:** تست کوئری‌های متنوع فارسی، بررسی صحت لینک‌ها و ثبت کلیک‌ها.
