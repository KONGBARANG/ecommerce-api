<?php

namespace Tests\Feature;

use App\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PaymentStoreTest extends TestCase
{
    use RefreshDatabase;

    public function test_payment_is_created_once_and_reused_while_pending(): void
    {
        $order = Order::create([
            'order_number' => 'ORD-PAYTEST1',
            'total_amount' => 12,
            'status' => 'pending',
            'customer_name' => 'Test Customer',
            'customer_email' => 'test@example.com',
            'customer_phone' => '012345678',
            'shipping_address' => 'Phnom Penh',
            'delivery_method' => 'standard',
            'delivery_fee' => 2,
            'payment_method' => 'khqr',
            'payment_status' => 'pending',
        ]);

        $payload = ['order_id' => $order->id];

        $this->postJson('/api/payments', $payload)
            ->assertCreated()
            ->assertJsonPath('payment.payment_method', 'khqr')
            ->assertJsonPath('payment.payment_status', 'pending')
            ->assertJsonPath('payment.transaction_id', null)
            ->assertJsonPath('payment.paid_at', null);

        $this->postJson('/api/payments', $payload)
            ->assertCreated();

        $this->assertDatabaseCount('payments', 1);

        $this->getJson('/api/payments')
            ->assertOk()
            ->assertJsonPath('0.id', 1)
            ->assertJsonPath('0.payment_status', 'pending')
            ->assertJsonPath('0.order.order_number', 'ORD-PAYTEST1');
    }
}
