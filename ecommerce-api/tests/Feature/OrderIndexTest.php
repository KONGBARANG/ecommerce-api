<?php

namespace Tests\Feature;

use App\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrderIndexTest extends TestCase
{
    use RefreshDatabase;

    public function test_orders_can_be_listed_with_their_items(): void
    {
        $order = Order::create([
            'order_number' => 'ORD-TEST1234',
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

        $this->getJson('/api/orders')
            ->assertOk()
            ->assertJsonPath('0.id', $order->id)
            ->assertJsonPath('0.order_number', 'ORD-TEST1234')
            ->assertJsonPath('0.order_items', []);
    }
}
