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
| `POST` | `/api/payments` | បង្កើត payment ដែលមានស្ថានភាព `pending` សម្រាប់ order |

> **ចំណាំ៖** `GET /api/orders` បង្ហាញព័ត៌មានអតិថិជនរបស់ orders ទាំងអស់ ហើយបច្ចុប្បន្នមិនទាន់មាន authentication ទេ។ ប្រើសម្រាប់ development/testing ប៉ុណ្ណោះ; មុន deploy ត្រូវដាក់ admin authentication និង authorization។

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

API នឹងបង្កើត payment ដោយយក `payment_method` និងចំនួនទឹកប្រាក់ពី order។ `transaction_id` និង `paid_at` នឹងនៅជា `null` ខណៈ payment ស្ថិតក្នុង `pending`; បើ payment មួយកំពុង `pending` រួច API នឹងប្រើ record ដដែលវិញ ហើយបើ order បានបង់រួច នឹងត្រឡប់ HTTP `422`។ មុខងារនេះគ្រាន់តែបង្កើត payment record ប៉ុណ្ណោះ—មិនទាន់ភ្ជាប់ payment gateway ឬបញ្ជាក់ការទូទាត់ពិតទេ។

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
