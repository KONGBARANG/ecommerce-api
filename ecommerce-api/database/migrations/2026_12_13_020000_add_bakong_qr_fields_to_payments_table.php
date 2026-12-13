<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->longText('qr_string')->nullable();
            $table->string('qr_md5', 32)->nullable()->unique();
            $table->string('currency', 3)->default('USD');
            $table->timestamp('expires_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropUnique(['qr_md5']);
            $table->dropColumn(['qr_string', 'qr_md5', 'currency', 'expires_at']);
        });
    }
};
