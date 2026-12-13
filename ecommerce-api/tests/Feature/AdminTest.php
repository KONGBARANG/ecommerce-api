<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_view_dashboard_and_add_a_product(): void
    {
        $admin = User::factory()->create();
        $admin->is_admin = true;
        $admin->save();
        $token = $admin->createToken('admin-test')->plainTextToken;
        $category = Category::create(['name' => 'Accessories']);

        $this->withToken($token)
            ->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('summary.products', 0);

        $this->withToken($token)
            ->postJson('/api/admin/products', [
                'category_id' => $category->id,
                'name' => 'Demo Mouse',
                'price' => 12.5,
                'stock' => 10,
            ])
            ->assertCreated()
            ->assertJsonPath('product.name', 'Demo Mouse');

        $this->assertDatabaseHas('products', [
            'name' => 'Demo Mouse',
            'stock' => 10,
        ]);
    }
}
