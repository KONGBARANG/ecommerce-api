<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PaymentController extends Controller
{
    public function index()
    {
        return Payment::with('order:id,order_number')
            ->latest()
            ->get();
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'order_id' => 'required|exists:orders,id',
        ]);

        $payment = DB::transaction(function () use ($data) {
            $order = Order::where('id', $data['order_id'])
                ->lockForUpdate()
                ->firstOrFail();

            if ($order->payment_status === 'paid') {
                return null;
            }

            $existingPayment = $order->payments()
                ->where('payment_status', 'pending')
                ->latest()
                ->first();

            if ($existingPayment) {
                return $existingPayment;
            }

            return $order->payments()->create([
                'payment_method' => $order->payment_method,
                'amount' => $order->total_amount,
                'payment_status' => 'pending',
            ]);
        });

        if (!$payment) {
            return response()->json([
                'message' => 'This order has already been paid.',
            ], 422);
        }

        return response()->json([
            'message' => 'Payment created successfully.',
            'payment' => $payment,
        ], 201);
    }
}
