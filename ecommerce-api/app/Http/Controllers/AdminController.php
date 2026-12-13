<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminController extends Controller
{
    public function dashboard(): JsonResponse
    {
        return response()->json([
            'summary' => [
                'orders' => Order::count(),
                'pending_orders' => Order::where('status', 'pending')->count(),
                'paid_payments' => Payment::where('payment_status', 'paid')->count(),
                'pending_payments' => Payment::where('payment_status', 'pending')->count(),
                'revenue' => Order::where('payment_status', 'paid')->sum('total_amount'),
                'products' => Product::count(),
            ],
            'recent_orders' => $this->orderQuery()->limit(8)->get(),
        ]);
    }

    public function orders(): JsonResponse
    {
        return response()->json(
            $this->orderQuery()->paginate(25)
        );
    }

    public function products(): JsonResponse
    {
        return response()->json(
            Product::with('category')->latest()->get()
        );
    }

    public function storeProduct(Request $request): JsonResponse
    {
        $data = $request->validate([
            'category_id' => 'required|exists:categories,id',
            'name' => 'required|string|max:255',
            'price' => 'required|numeric|min:0.01',
            'stock' => 'required|integer|min:0',
            'image' => 'nullable|url|max:2048',
        ]);

        $product = Product::create($data)->load('category');

        return response()->json([
            'message' => 'Product created successfully.',
            'product' => $product,
        ], 201);
    }

    private function orderQuery()
    {
        return Order::with([
            'user:id,name,email',
            'orderItems.product:id,name',
            'payments:id,order_id,payment_method,amount,currency,payment_status,transaction_id,paid_at,created_at',
        ])->latest();
    }
}
