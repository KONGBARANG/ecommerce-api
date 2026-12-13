# E-commerce API

REST API សម្រាប់កម្មវិធីហាងអនឡាញ MiniShop។ API នេះប្រើ Laravel ដើម្បីផ្តល់ទិន្នន័យប្រភេទទំនិញ និងផលិតផល ព្រមទាំងបង្កើតការបញ្ជាទិញ និងកាត់បន្ថយស្តុកដោយស្វ័យប្រវត្តិ។

## បច្ចេកវិទ្យា

- PHP 8.2+
- Laravel 12
- SQLite តាមការកំណត់ដើម (អាចប្តូរទៅ MySQL បាន)
- Laravel Sanctum មានក្នុង Composer dependencies ប៉ុន្តែ API បច្ចុប្បន្នមិនទាន់បើក authentication ទេ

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
| `GET` | `/api/orders` | បង្ហាញ orders ទាំងអស់ រួមទាំង items និងផលិតផល |
| `POST` | `/api/orders` | បង្កើតការបញ្ជាទិញថ្មី |
| `GET` | `/api/payments` | បង្ហាញ payments ទាំងអស់ និងលេខ order |
| `POST` | `/api/payments` | បង្កើត dynamic KHQR សម្រាប់ order និងបង្ហាញ QR payload |
| `POST` | `/api/payments/{id}/verify` | ផ្ទៀងផ្ទាត់ស្ថានភាពជាមួយ Bakong ហើយកត់ត្រា paid ប្រសិនបើទិន្នន័យត្រូវគ្នា |

> **ចំណាំ៖** `GET /api/orders` បង្ហាញព័ត៌មានអតិថិជនរបស់ orders ទាំងអស់។ Endpoints orders និង payments បច្ចុប្បន្នមិនទាន់មាន authentication/authorization ទេ ហើយ verification មានតែ rate limit ប៉ុណ្ណោះ។ ប្រើសម្រាប់ development/testing; មុន deploy ត្រូវដាក់ authentication និងកំណត់សិទ្ធិឱ្យត្រឹមត្រូវ។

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

ថ្លៃដឹកជញ្ជូន៖ `standard` = $2, `express` = $5, `pickup` = $0។ តម្លៃផលិតផលត្រូវបានយកពី database ខាង server ហើយ total គឺ subtotal បូកថ្លៃដឹកជញ្ជូន។

#### Response ពេលជោគជ័យ

HTTP `201 Created`៖

```json
{
  "message": "Order created successfully",
  "order": {
    "order_number": "ORD-A1B2C3D4",
    "customer_name": "Sokha",
    "total_amount": "22.00",
    "delivery_method": "standard",
    "delivery_fee": "2.00",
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
