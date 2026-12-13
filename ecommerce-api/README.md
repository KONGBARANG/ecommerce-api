# E-commerce API

REST API សម្រាប់កម្មវិធីហាងអនឡាញ MiniShop។ API នេះប្រើ Laravel ដើម្បីផ្តល់ទិន្នន័យប្រភេទទំនិញ និងផលិតផល ព្រមទាំងបង្កើតការបញ្ជាទិញ និងកាត់បន្ថយស្តុកដោយស្វ័យប្រវត្តិ។

## បច្ចេកវិទ្យា

- PHP 8.2+
- Laravel 12
- SQLite តាមការកំណត់ដើម (អាចប្តូរទៅ MySQL បាន)
- Laravel Sanctum ប្រើសម្រាប់ API authentication តាម Bearer token និងការកំណត់សិទ្ធិ Admin

## តម្រូវការមុនដំឡើង

- PHP 8.2 ឬថ្មីជាងនេះ និង extensions ដែល Laravel ត្រូវការ
- Composer
- Node.js និង npm (ត្រូវការតែពេល build assets របស់ Laravel)

## ដំឡើង និងដំណើរការ

បើក PowerShell នៅក្នុងថត `ecommerce-api` ហើយរត់៖

```powershell
composer install
if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
}
php artisan key:generate
if (-not (Test-Path database\database.sqlite)) {
    New-Item -ItemType File -Path database\database.sqlite
}
php artisan migrate --seed
php artisan serve
```

បន្ទាប់ពី server ដំណើរការ API មាន base URL៖

```text
http://127.0.0.1:8000/api
```

Seeder បញ្ចូល category `Electronics` និងផលិតផល demo ចំនួន 4។ ការបញ្ជាទិញនឹងរក្សាទុកក្នុង database ដដែល។

បើត្រូវការ build assets របស់ Laravel អាចរត់បន្ថែម៖

```powershell
npm install
npm run build
```

### ប្រើ MySQL

កែតម្លៃ `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` និង `DB_PASSWORD` ក្នុង `.env` ឱ្យត្រូវនឹង MySQL របស់អ្នក រួចរត់៖

```powershell
php artisan migrate --seed
```

## API Endpoints

Endpoints ខាងក្រោមប្រើ prefix `/api` ហើយ response ជាទម្រង់ JSON។

| Method | Endpoint | មុខងារ |
|---|---|---|
| `GET` | `/api/categories` | បង្ហាញ category ទាំងអស់ |
| `GET` | `/api/products` | បង្ហាញផលិតផលទាំងអស់ រួមជាមួយ category |
| `POST` | `/api/register` | ចុះឈ្មោះ demo account និងទទួលបាន access token |
| `POST` | `/api/login` | ចូលគណនី និងទទួលបាន access token |
| `GET` | `/api/me` | បង្ហាញគណនីដែលបាន login (ត្រូវការ Bearer token) |
| `PATCH` | `/api/profile` | កែឈ្មោះ និង email របស់គណនី |
| `POST` | `/api/logout` | ចាកចេញ និងលុប token បច្ចុប្បន្ន |
| `GET` | `/api/orders` | បង្ហាញ orders របស់គណនីដែលបាន login |
| `POST` | `/api/orders` | បង្កើត order ថ្មី (ត្រូវការ login) |
| `GET` | `/api/payments` | បង្ហាញ payments របស់គណនីដែលបាន login |
| `POST` | `/api/payments` | បង្កើត dynamic KHQR សម្រាប់ order របស់អ្នក |
| `POST` | `/api/payments/{id}/verify` | ផ្ទៀងផ្ទាត់ស្ថានភាពជាមួយ Bakong |
| `GET` | `/api/admin/dashboard` | ស្ថិតិការលក់ និងការទូទាត់ (admin only) |
| `GET` | `/api/admin/orders` | បញ្ជី order និង payment status (admin only) |
| `GET` | `/api/admin/products` | បញ្ជីផលិតផល (admin only) |
| `POST` | `/api/admin/products` | បន្ថែមផលិតផល (admin only) |

### Register និង Login

គណនី demo ត្រូវការឈ្មោះ, email ទម្រង់ត្រឹមត្រូវ និង password យ៉ាងតិច 8 តួអក្សរ។ មិនមានការផ្ញើ ឬបញ្ជាក់អ៊ីមែលទេ ដូច្នេះអាចប្រើអ៊ីមែលសាកល្បងដូចជា `buyer@example.test`។ ការបន្ថែមផលិតផលទៅ cart អាចធ្វើជា guest បាន ប៉ុន្តែត្រូវ register/login មុនបញ្ជាទិញ។ Frontend រក្សា access token រយៈពេល 7 ថ្ងៃ ហើយផ្ញើវាជា `Authorization: Bearer <token>` ទៅ endpoints ដែលត្រូវការ login។

**សុវត្ថិភាព៖** orders និង payments ត្រូវបានកំណត់ឱ្យអាចមើល/កែបានតែដោយម្ចាស់គណនី។ មុន deploy production សូមពិនិត្យ authentication, HTTPS និងការកំណត់ CORS ឱ្យត្រឹមត្រូវ។

បន្ទាប់ពីទាញយកការកែប្រែនេះ សូមដំណើរការក្នុងថត `ecommerce-api` ដើម្បីបន្ថែម `user_id` ទៅ orders ដែលមានស្រាប់៖

```powershell
php artisan migrate
```

### User Profile និង Admin Panel

អ្នកប្រើដែលបាន login អាចចុច **Profile** ដើម្បីកែឈ្មោះ/email និងមើលប្រវត្តិ orders របស់ខ្លួន។ Admin dashboard មាននៅ `http://localhost:5173/admintest`; server ក៏ពិនិត្យ role `is_admin` ដូច្នេះការដឹង URL ឬ credentials ធម្មតាមិនគ្រប់គ្រាន់ដើម្បីចូលបានទេ។

ដើម្បីបង្កើត demo admin សូមកំណត់ `ADMIN_EMAIL` និង `ADMIN_PASSWORD` ក្នុង `.env` ដែលមិនត្រូវ commit រួចរត់៖

```powershell
php artisan config:clear
php artisan db:seed --class=AdminSeeder
```

សម្រាប់ demo អាចប្រើ `admintest@test.com` និង password ដែលបានកំណត់ក្នុង `.env`។ Password `123456` ខ្សោយខ្លាំង—ប្រើតែ local testing ហើយប្តូរជា password ខ្លាំងមុន deploy។

ឧទាហរណ៍បង្កើត demo account៖

```http
POST /api/register
Content-Type: application/json
Accept: application/json
```

```json
{
  "name": "Demo Buyer",
  "email": "buyer@example.test",
  "password": "demo-password-123",
  "password_confirmation": "demo-password-123"
}
```

### កំណត់ Bakong

ដាក់ `BAKONG_API_TOKEN` និង `BAKONG_ACCOUNT_ID` ក្នុង `.env`។ បញ្ជាក់ `BAKONG_MERCHANT_NAME` និង `BAKONG_MERCHANT_CITY` ឱ្យត្រូវនឹងព័ត៌មានគណនី។ API URL ដើមប្រើ Bakong Production ដើម្បីឱ្យអាចផ្ទៀងផ្ទាត់ការទូទាត់ពិត៖

```dotenv
BAKONG_API_URL=https://api-bakong.nbc.gov.kh/v1
BAKONG_CURRENCY=USD
BAKONG_QR_EXPIRY_MINUTES=10
```

សម្រាប់ SIT/testing ប្តូរ `BAKONG_API_URL` ទៅ `https://sit-api-bakong.nbc.gov.kh/v1` ហើយប្រើ token ដែលត្រូវនឹងបរិស្ថាននោះ។ កុំដាក់ token ក្នុង frontend ឬ commit `.env`។

### ឧទាហរណ៍៖ បង្កើតការបញ្ជាទិញ

```http
POST /api/orders
Authorization: Bearer <token>
Content-Type: application/json
Accept: application/json
```

```json
{
  "customer_name": "Sokha",
  "customer_email": "sokha@example.com",
  "customer_phone": "012345678",
  "shipping_address": "Phnom Penh, Cambodia",
  "delivery_method": "standard",
  "payment_method": "khqr",
  "items": [
    {
      "product_id": 1,
      "quantity": 2
    }
  ]
}
```

#### Fields និងការកំណត់

| Field | តម្រូវការ | តម្លៃ/ច្បាប់ |
|---|---|---|
| `customer_name` | ត្រូវការ | អក្សរ មិនលើស 255 តួ |
| `customer_email` | មិនបាច់ | ត្រូវជាអ៊ីមែលត្រឹមត្រូវ ប្រសិនបើផ្តល់ |
| `customer_phone` | ត្រូវការ | អក្សរ មិនលើស 30 តួ |
| `shipping_address` | ត្រូវការ | អក្សរ |
| `delivery_method` | ត្រូវការ | `standard`, `express`, `pickup` |
| `payment_method` | ត្រូវការ | `khqr`, `mobile_banking`, `cod` |
| `items` | ត្រូវការ | Array មានយ៉ាងតិច 1 item |
| `items.*.product_id` | ត្រូវការ | ID ដែលមានក្នុងតារាង `products` |
| `items.*.quantity` | ត្រូវការ | ចំនួនគត់ ចាប់ពី 1 ឡើងទៅ និងមិនលើសស្តុក |

សម្រាប់ការសាកល្បង ថ្លៃដឹកជញ្ជូនគ្រប់ជម្រើស (`standard`, `express`, `pickup`) គឺ $0.00។ តម្លៃផលិតផលត្រូវបានយកពី database ខាង server ហើយ total ស្មើនឹង subtotal។

#### Response ពេលជោគជ័យ

HTTP `201 Created`៖

```json
{
  "message": "Order created successfully",
  "order": {
    "order_number": "ORD-A1B2C3D4",
    "customer_name": "Sokha",
    "total_amount": "20.00",
    "delivery_method": "standard",
    "delivery_fee": "0.00",
    "payment_method": "khqr",
    "payment_status": "pending",
    "status": "pending"
  }
}
```

`order_number` ត្រូវបានបង្កើតដោយ server។ ការបង្កើត order និងការកាត់ស្តុកដំណើរការក្នុង database transaction; បើស្តុកមិនគ្រប់ ឬ validation បរាជ័យ API ត្រឡប់កំហុស validation ជា HTTP `422`។

### ឧទាហរណ៍៖ បង្កើត Payment

```http
POST /api/payments
Authorization: Bearer <token>
Content-Type: application/json
Accept: application/json
```

```json
{
  "order_id": 1
}
```

API នឹងបង្កើត KHQR dynamic តាមចំនួនសរុបរបស់ order។ Response មាន `payment.qr_string` ដែល frontend អាចបង្ហាញជារូប QR; `qr_md5` ត្រូវប្រើ server-side សម្រាប់ផ្ទៀងផ្ទាត់។ បើ payment `pending` ដែល QR មិនទាន់ផុតកំណត់មានរួច API នឹងប្រើ record ដដែលវិញ។ បើ QR ផុតកំណត់ វានឹងបង្កើត payment record ថ្មី ដោយរក្សាទុក record ចាស់ ដើម្បីកុំឱ្យបាត់ QR ដែលអាចត្រូវបានបង់រួច។

ពេលអតិថិជនបាន scan និងបង់ប្រាក់រួច ហៅ verify ខាងក្រោម។ បើ QR ផុតកំណត់ ត្រូវ verify វាមុនស្នើ QR ថ្មី៖

```http
POST /api/payments/1/verify
Authorization: Bearer <token>
Accept: application/json
```

Server នឹងសួរ Bakong ដោយ `qr_md5` ហើយកំណត់ order/payment ជា `paid` តែពេល Bakong បញ្ជាក់ transaction, ចំនួនប្រាក់, currency និងអ្នកទទួលត្រូវគ្នា។ Token រក្សាទុកតែនៅ server ក្នុង `.env`។

## តេស្ត

```powershell
php artisan test
```

## ផ្នែកសំខាន់ៗក្នុងគម្រោង

```text
app/Http/Controllers/   Controllers សម្រាប់ categories, products, orders និង payments
app/Models/             Eloquent models
database/migrations/    Database schema
database/seeders/       ទិន្នន័យ demo
routes/api.php          API routes
```
