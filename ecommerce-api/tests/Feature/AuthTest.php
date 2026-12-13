<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use App\Models\User;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_email_account_can_register_login_and_logout(): void
    {
        $credentials = [
            'name' => 'Demo Buyer',
            'email' => 'buyer@example.test',
            'password' => 'demo-password-123',
            'password_confirmation' => 'demo-password-123',
        ];

        $this->postJson('/api/register', $credentials)
            ->assertCreated()
            ->assertJsonPath('user.email', 'buyer@example.test')
            ->assertJsonMissingPath('user.password');

        $this->assertDatabaseHas('users', [
            'email' => 'buyer@example.test',
            'email_verified_at' => null,
        ]);

        $login = $this->postJson('/api/login', [
            'email' => $credentials['email'],
            'password' => $credentials['password'],
        ])->assertOk();

        $token = $login->json('token');

        $this->withToken($token)
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('user.name', 'Demo Buyer');

        $this->withToken($token)
            ->postJson('/api/logout')
            ->assertOk();

        $this->withToken($token)
            ->getJson('/api/me')
            ->assertUnauthorized();
    }

    public function test_order_and_payment_endpoints_require_login(): void
    {
        $this->getJson('/api/orders')->assertUnauthorized();
        $this->postJson('/api/orders')->assertUnauthorized();
        $this->getJson('/api/payments')->assertUnauthorized();
        $this->postJson('/api/payments')->assertUnauthorized();
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
    }

    public function test_profile_can_be_updated_without_granting_admin_access(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->patchJson('/api/profile', [
                'name' => 'Updated Buyer',
                'email' => 'updated@example.test',
                'is_admin' => true,
            ])
            ->assertOk()
            ->assertJsonPath('user.name', 'Updated Buyer')
            ->assertJsonPath('user.is_admin', false);

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'is_admin' => false,
        ]);

        $this->withToken($token)
            ->getJson('/api/admin/dashboard')
            ->assertForbidden();
    }
}
