<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
   public function up(): void
{
    Schema::table('orders', function (Blueprint $table) {
        $table->string('customer_name');
        $table->string('customer_email')->nullable();
        $table->string('customer_phone');
        $table->text('shipping_address');

        $table->string('delivery_method');
        $table->decimal('delivery_fee', 10, 2)->default(0);

        $table->string('payment_method');
        $table->string('payment_status')->default('pending');
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            //
        });
    }
};
