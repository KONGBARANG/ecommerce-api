<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    protected $fillable = [
        'order_number',
        'total_amount',
        'status',

        'customer_name',
        'customer_email',
        'customer_phone',
        'shipping_address',

        'delivery_method',
        'delivery_fee',

        'payment_method',
        'payment_status',
    ];

    public function orderItems()
    {
        return $this->hasMany(OrderItem::class);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class);
    }
}
