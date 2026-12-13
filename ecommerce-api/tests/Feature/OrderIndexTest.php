<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrderIndexTest extends TestCase
{
    use RefreshDatabase;

    public function test_orders_can_be_listed_with_their_items(): void
    {
        $user = User::factory()->create();
        $order = Order::create([
            'order_number' => 'ORD-TEST1234',
            'user_id' => $user->id,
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

        $token = $user->createToken('test')->plainTextToken;

        $this->withToken($token)->getJson('/api/orders')
            ->assertOk()
            ->assertJsonPath('0.id', $order->id)
            ->assertJsonPath('0.order_number', 'ORD-TEST1234')
            ->assertJsonPath('0.order_items', []);
    }
}
