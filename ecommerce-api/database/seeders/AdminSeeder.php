<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $email = (string) config('admin.email');
        $password = (string) config('admin.password');

        if ($email === '' || $password === '') {
            throw new RuntimeException(
                'Set ADMIN_EMAIL and ADMIN_PASSWORD in the local .env before running AdminSeeder.'
            );
        }

        $user = User::firstOrNew(['email' => strtolower($email)]);
        $user->name = 'Admin Test';
        $user->email = strtolower($email);
        $user->password = $password;
        $user->is_admin = true;
        $user->save();
    }
}
