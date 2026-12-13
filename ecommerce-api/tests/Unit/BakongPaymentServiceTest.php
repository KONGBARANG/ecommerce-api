<?php

namespace Tests\Unit;

use App\Models\Order;
use App\Models\Payment;
use App\Services\BakongPaymentService;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class BakongPaymentServiceTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.bakong.account_id' => 'minishop@devb',
            'services.bakong.merchant_name' => 'MiniShop',
            'services.bakong.merchant_city' => 'Phnom Penh',
            'services.bakong.currency' => 'USD',
            'services.bakong.qr_expiry_minutes' => 10,
            'services.bakong.base_url' => 'https://sit-api-bakong.nbc.gov.kh/v1',
            'services.bakong.token' => 'test-token',
        ]);
    }

    public function test_it_generates_a_dynamic_qr_and_matching_md5(): void
    {
        $order = new Order(['order_number' => 'ORD-TEST1234']);
        $payment = new Payment(['amount' => '47.00']);

        $result = app(BakongPaymentService::class)->generateQr($order, $payment);

        $this->assertNotEmpty($result['qr_string']);
        $this->assertSame(md5($result['qr_string']), $result['qr_md5']);
        $this->assertSame('USD', $result['currency']);
        $this->assertTrue($result['expires_at']->isFuture());
    }

    public function test_it_only_confirms_a_matching_bakong_transaction(): void
    {
        Http::fake([
            'https://sit-api-bakong.nbc.gov.kh/v1/check_transaction_by_md5' => Http::response([
                'responseCode' => 0,
                'responseMessage' => 'Success',
                'data' => [
                    'hash' => 'bakong-transaction-hash',
                    'toAccountId' => 'minishop@devb',
                    'amount' => 47,
                    'currency' => 'USD',
                ],
            ]),
        ]);

        $payment = new Payment([
            'amount' => '47.00',
            'currency' => 'USD',
            'qr_md5' => '0123456789abcdef0123456789abcdef',
        ]);

        $result = app(BakongPaymentService::class)->verify($payment);

        $this->assertSame('paid', $result['status']);
        $this->assertSame('bakong-transaction-hash', $result['transaction_id']);
    }

    public function test_it_does_not_confirm_a_transaction_with_the_wrong_amount(): void
    {
        Http::fake([
            'https://sit-api-bakong.nbc.gov.kh/v1/check_transaction_by_md5' => Http::response([
                'responseCode' => 0,
                'data' => [
                    'hash' => 'bakong-transaction-hash',
                    'toAccountId' => 'minishop@devb',
                    'amount' => 46,
                    'currency' => 'USD',
                ],
            ]),
        ]);

        $payment = new Payment([
            'amount' => '47.00',
            'currency' => 'USD',
            'qr_md5' => '0123456789abcdef0123456789abcdef',
        ]);

        $result = app(BakongPaymentService::class)->verify($payment);

        $this->assertSame('mismatch', $result['status']);
    }
}
