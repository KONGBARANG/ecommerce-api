<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrderStoreTest extends TestCase
{
    use RefreshDatabase;

    public function test_delivery_fee_is_zero_for_every_delivery_option(): void
    {
        $user = User::factory()->create();
        $category = Category::create(['name' => 'Test Category']);
        $product = Product::create([
            'category_id' => $category->id,
            'name' => 'Test Product',
            'price' => 10,
            'stock' => 5,
        ]);
        $token = $user->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/orders', [
                'customer_name' => 'Demo Buyer',
                'customer_email' => 'buyer@example.test',
                'customer_phone' => '012345678',
                'shipping_address' => 'Phnom Penh',
                'delivery_method' => 'express',
                'delivery_fee' => 99,
                'payment_method' => 'cod',
                'items' => [
                    ['product_id' => $product->id, 'quantity' => 2],
                ],
            ])
            ->assertCreated()
            ->assertJsonPath('order.delivery_fee', '0.00')
            ->assertJsonPath('order.total_amount', '20.00');
    }
}
