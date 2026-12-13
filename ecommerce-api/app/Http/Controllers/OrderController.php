<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    public function index()
    {
        return Order::with('orderItems.product')
            ->latest()
            ->get();
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'customer_name' => 'required|string|max:255',
            'customer_email' => 'nullable|email',
            'customer_phone' => 'required|string|max:30',
            'shipping_address' => 'required|string',

            'delivery_method' => 'required|in:standard,express,pickup',
            'payment_method' => 'required|in:khqr,mobile_banking,cod',

            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
        ]);

        // Delivery Fee
        $deliveryFees = [
            'standard' => 2,
            'express' => 5,
            'pickup' => 0,
        ];

        $deliveryFee = $deliveryFees[$data['delivery_method']];

        $order = DB::transaction(function () use (
            $data,
            $deliveryFee
        ) {
            $subtotal = 0;
            $orderItems = [];

            foreach ($data['items'] as $item) {

                $product = Product::where('id', $item['product_id'])
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($product->stock < $item['quantity']) {
                    throw ValidationException::withMessages([
                        'stock' => "Not enough stock for {$product->name}",
                    ]);
                }

                $price = $product->price;
                $quantity = $item['quantity'];
                $itemSubtotal = $price * $quantity;

                $subtotal += $itemSubtotal;

                $orderItems[] = [
                    'product_id' => $product->id,
                    'quantity' => $quantity,
                    'price' => $price,
                    'subtotal' => $itemSubtotal,
                ];

                // Reduce stock
                $product->decrement('stock', $quantity);
            }

            // Create Order
            $order = Order::create([
                'order_number' => 'ORD-' . strtoupper(Str::random(8)),

                'customer_name' => $data['customer_name'],
                'customer_email' => $data['customer_email'] ?? null,
                'customer_phone' => $data['customer_phone'],
                'shipping_address' => $data['shipping_address'],

                'delivery_method' => $data['delivery_method'],
                'delivery_fee' => $deliveryFee,

                'payment_method' => $data['payment_method'],
                'payment_status' => 'pending',

                'total_amount' => $subtotal + $deliveryFee,
                
                'status' => 'pending',
            ]);

            // Create Order Items
            foreach ($orderItems as $item) {
                $order->orderItems()->create($item);
            }

            return $order;
        });

        return response()->json([
            'message' => 'Order created successfully',
            'order' => $order,
        ], 201);
    }
}