# مستندات API جاباما تور (`https://api.jabama.tours/api/v1`)

> [!NOTE]
> این مستندات به‌صورت مستقیم از کلاینت رسمی فرانت‌اند (`https://jabama.tours`) و تست زنده اندپوینت‌های عمومی استخراج شده است.
> مسیرهای استاندارد داکیومنت لاراول روی سرور (`/docs/api` و `/docs/api.json` مربوط به پکیج Scramble) در حال حاضر خطای `500 Server Error` برمی‌گردانند و `/api/documentation` و `/swagger` و `/openapi.json` نیز `404` هستند؛ بنابراین مستندات رسمی OpenAPI به‌صورت عمومی اکسپوز نشده است.

---

## اطلاعات پایه (Base Info)

- **Base URL:** `https://api.jabama.tours/api/v1`
- **فرمت پاسخ‌ها:** JSON با ساختار استاندارد لاراول (`{"data": ...}` و برای لیست‌های صفحه‌بندی‌شده `data`, `meta`, `links`)
- **هدر پیشنهادی:** `Accept: application/json`

---

## ۱. اندپوینت‌های عمومی (Public — بدون نیاز به احراز هویت)

این اندپوینت‌ها در تست زنده با کد `200 OK` پاسخ داده‌اند:

### صفحه اصلی و جستجو
| متد | مسیر | توضیح و پارامترها |
|---|---|---|
| `GET` | `/homepage` | دریافت داده‌های صفحه اصلی. پارامترهای اختیاری: `include_hero=0`، `section` |
| `GET` | `/homepage/hero-media` | دریافت مدیای بخش Hero صفحه اصلی |
| `GET` | `/homepage/tour-media` | دریافت مدیای چند تور به‌صورت دسته‌ای (`?public_ids=id1,id2,...` حداکثر ۲۴ مورد) |
| `GET` | `/homepage/tours/{public_id}/media` | دریافت مدیای یک تور خاص |
| `GET` | `/search/suggestions` | پیشنهادهای جستجو (`?q=...`) |
| `GET` | `/calendar/holidays` | دریافت لیست تعطیلات تقویم |
| `GET` | `/versions` | دریافت اطلاعات نسخه‌ها |

### تورها (Tours)
| متد | مسیر | توضیح و پارامترها |
|---|---|---|
| `GET` | `/tours` | لیست تورها با پشتیبانی از فیلترها، `page` و `per_page` |
| `GET` | `/tours/listing` | لیست کامل صفحه PLP شامل `tours` (`data`, `meta`, `links`)، `categories`، `locations` و `profile` |
| `GET` | `/tours/bootstrap` | دریافت داده‌های اولیه صفحه تورها با فیلترها |
| `GET` | `/tours/filter-options` | گزینه‌های فیلتر (`categories`, `locations`) |
| `GET` | `/tours/filter-counts` | تعداد نتایج به تفکیک فیلترها |
| `GET` | `/tours/bookable-count` | تعداد تورهای قابل رزرو بر اساس فیلترها |
| `GET` | `/tours/profile` | دریافت جزئیات پروفایل فیلتر/مقصد |
| `GET` | `/tours/featured` | تورهای ویژه (`?limit=6`) |
| `GET` | `/tours/last-minute` | تورهای لحظه آخری (`?limit=6`) |
| `GET` | `/tours/testimonials` | نظرات/تجربه‌های منتخب (`?limit=...`) |
| `GET` | `/tours/category/{slug}` | تورهای یک دسته‌بندی خاص با فیلتر و صفحه‌بندی |
| `GET` | `/tours/location/{slug}` | تورهای یک مقصد خاص با فیلتر و صفحه‌بندی |
| `GET` | `/tours/cancellation-alternatives` | تورهای جایگزین در صورت کنسلی |
| `GET` | `/tours/{public_id}` | جزئیات کامل یک تور با `public_id` |
| `GET` | `/tours/{public_id}/reviews` | نظرات یک تور (`?page=1&sort=newest`) |
| `GET` | `/tours/{public_id}/similar` | تورهای مشابه (`?page=1&per_page=5`) |

#### پارامترهای فیلتر تورها (Query Parameters)
در اندپوینت‌های لیست و فیلتر تورها (`/tours`, `/tours/listing`, `/tours/filter-options`, `/tours/filter-counts`, `/tours/bookable-count`) این پارامترها پشتیبانی می‌شوند:
- **صفحه‌بندی و جستجو:** `page`, `per_page`, `search`, `available_only`
- **تاریخ و مدت:** `duration_type`, `date_preset`, `start_date`, `end_date`
- **دسته‌بندی و ویژگی‌ها:** `categories`, `tags`, `event`, `age_group`, `capacity`, `transportation`, `difficulty_levels`, `difficulty_level`, `min_rating`
- **قیمت:** `min_price`, `max_price`
- **لیدر و برگزارکننده:** `leader_id`, `vendor_id`
- **مبدا (Origin):** `origin_location_id`, `origin_location_ids`, `origin_province_ids`, `origin_city_ids`, `origin_area_ids`, `origin_zone_ids`, `origin_attraction_ids`
- **مقصد (Destination):** `destination_location_id`, `destination_location_ids`, `destination_province_ids`, `destination_city_ids`, `destination_area_ids`, `destination_zone_ids`, `destination_attraction_ids`

---

## ۲. احراز هویت و حساب کاربری (`/auth/*`)

- `POST` `/auth/otp/request` و `POST` `/auth/otp/verify` (ورود با OTP)
- `POST` `/auth/login`, `POST` `/auth/register`, `POST` `/auth/logout`, `POST` `/auth/refresh`, `POST` `/auth/restore`
- `POST` `/auth/password/login`, `/auth/password`, `/auth/password-reset`
- `POST` `/auth/password/otp/request` و `/auth/password/otp/verify`
- `POST` `/auth/password-reset/otp/request` و `/auth/password-reset/otp/verify`
- `POST` `/auth/phone/otp/request` و `/auth/phone/otp/verify`
- `POST` `/auth/coordination-phone`, `/auth/coordination-phone/otp/request`, `/auth/coordination-phone/otp/verify`
- `POST` `/auth/digipay/otp/request` و `/auth/digipay/otp/verify`
- `GET` `/auth/me`, `/auth/profile`, `/auth/identity`, `/auth/account-info`

---

## ۳. امکانات کاربری (نیازمند توکن احراز هویت)

### علاقه‌مندی‌ها (Favorites)
- `GET` `/favorites` (`?page=1&per_page=15`)
- `GET` `/favorites/ids`
- `POST` `/favorites/tours/{public_id}` (افزودن به علاقه‌مندی)
- `DELETE` `/favorites/tours/{public_id}` (حذف از علاقه‌مندی)

### کیف پول، معرف، افیلیت و نظرات
- `GET` `/wallet/balance`
- `GET/POST` `/referrals`, `/referrals/status`, `/referrals/verify`, `/referrals/promotion`, `/referrals/acknowledge`
- `GET/POST` `/affiliate-links`, `/affiliate-links/remember`, `/affiliate-links/visits`
- `/reviews/prompt`
- `/marketing/first-login-discount`, `/marketing/first-login-discount/cta-click`

### چت با لیدر (Leader Chat)
- `/leader-chat/homepage`, `/leader-chat/homepage/messages`
- `/leader-chat/threads`, `/leader-chat/unread-count`, `/leader-chat/notify-shown`
- `/leader-chat/messages/{id}`
- `/leader-documents`

### آپلود فایل
- `/uploads`, `/uploads/{id}/chunks/{chunk}`

---

## ۴. اندپوینت‌های پنل مدیریت و وندور (`/panel/*`)

این مسیرها مخصوص پنل ادمین و برگزارکنندگان (Vendor/Leader) هستند و بدون دسترسی پنل قابل استفاده نیستند:
- **تورها و پیش‌نویس‌ها:** `/panel/tours`, `/panel/tours/{id}`, `/panel/tours/{id}/departures`, `/panel/tours/{id}/stats`, `/panel/tour-drafts`, `/panel/tour-profiles`, `/panel/tour-departures/*`
- **رزروها و مالی:** `/panel/bookings`, `/panel/bookings/{id}/participants`, `/panel/finance/guarantee-payments`, `/panel/finance/refunds`, `/panel/payout-requests`, `/panel/digipay/credits`
- **تنظیمات صفحه اصلی و مکان‌ها:** `/panel/homepage/*`, `/panel/locations`, `/panel/location-suggestions`
- **کاربران، لیدرها و وندورها:** `/panel/users`, `/panel/guides`, `/panel/operators`, `/panel/contracts`, `/panel/discount-codes`, `/panel/affiliate/tours`
- **چت، نظرات و ریلز:** `/panel/leader-chat/*`, `/panel/reviews/*`, `/panel/reels/*`, `/panel/form-submissions`, `/panel/activity-logs`, `/panel/summary`
