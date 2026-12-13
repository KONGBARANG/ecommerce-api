<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PaymentStoreTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private string $token;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create();
        $this->token = $this->user->createToken('test')->plainTextToken;

        config([
            'services.bakong.account_id' => 'minishop@devb',
            'services.bakong.merchant_name' => 'MiniShop',
            'services.bakong.merchant_city' => 'Phnom Penh',
            'services.bakong.currency' => 'USD',
            'services.bakong.qr_expiry_minutes' => 10,
        ]);
    }

    public function test_payment_is_created_once_and_reused_while_pending(): void
    {
        $order = Order::create([
            'order_number' => 'ORD-PAYTEST1',
            'user_id' => $this->user->id,
            'total_amount' => 12,
            'status' => 'pending',
            'customer_name' => 'Test Customer',
            'customer_email' => 'test@example.com',
            'customer_phone' => '012345678',
            'shipping_address' => 'Phnom Penh',
            'delivery_method' => 'standard',
            'delivery_fee' => 0,
            'payment_method' => 'khqr',
            'payment_status' => 'pending',
        ]);

        $payload = ['order_id' => $order->id];

        $this->withToken($this->token)->postJson('/api/payments', $payload)
            ->assertCreated()
            ->assertJsonPath('payment.payment_method', 'khqr')
            ->assertJsonPath('payment.payment_status', 'pending')
            ->assertJsonPath('payment.transaction_id', null)
            ->assertJsonPath('payment.paid_at', null);

        $this->withToken($this->token)->postJson('/api/payments', $payload)
            ->assertOk();

        $this->assertDatabaseCount('payments', 1);

        $this->withToken($this->token)->getJson('/api/payments')
            ->assertOk()
            ->assertJsonPath('0.id', 1)
            ->assertJsonPath('0.payment_status', 'pending')
            ->assertJsonPath('0.order.order_number', 'ORD-PAYTEST1');
    }

    public function test_expired_qr_is_preserved_when_a_replacement_is_created(): void
    {
        $order = Order::create([
            'order_number' => 'ORD-PAYTEST2',
            'user_id' => $this->user->id,
            'total_amount' => 12,
            'status' => 'pending',
            'customer_name' => 'Test Customer',
            'customer_email' => 'test@example.com',
            'customer_phone' => '012345678',
            'shipping_address' => 'Phnom Penh',
            'delivery_method' => 'standard',
            'delivery_fee' => 0,
            'payment_method' => 'khqr',
            'payment_status' => 'pending',
        ]);

        $expiredPayment = $order->payments()->create([
            'payment_method' => 'khqr',
            'amount' => 12,
            'currency' => 'USD',
            'payment_status' => 'pending',
            'qr_string' => 'expired-qr-payload',
            'qr_md5' => 'expired-qr-md5',
            'expires_at' => now()->subMinute(),
        ]);

        $this->withToken($this->token)->postJson('/api/payments', ['order_id' => $order->id])
            ->assertCreated()
            ->assertJsonPath('payment.payment_status', 'pending');

        $this->assertDatabaseCount('payments', 2);
        $this->assertSame('expired-qr-payload', $expiredPayment->fresh()->qr_string);
    }
}
