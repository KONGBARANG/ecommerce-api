<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Payment;
use App\Services\BakongPaymentService;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use KHQR\Exceptions\KHQRException;

class PaymentController extends Controller
{
    public function index(Request $request)
    {
        return Payment::query()
            ->whereHas('order', fn ($query) => $query->where('user_id', $request->user()->id))
            ->select([
                'id',
                'order_id',
                'payment_method',
                'amount',
                'currency',
                'payment_status',
                'transaction_id',
                'paid_at',
                'expires_at',
                'created_at',
                'updated_at',
            ])
            ->with('order:id,order_number')
            ->latest()
            ->get();
    }

    public function store(Request $request, BakongPaymentService $bakong)
    {
        $data = $request->validate([
            'order_id' => 'required|integer',
        ]);

        if (
            blank(config('services.bakong.account_id')) ||
            blank(config('services.bakong.merchant_name')) ||
            blank(config('services.bakong.merchant_city'))
        ) {
            return response()->json([
                'message' => 'Bakong merchant configuration is incomplete.',
            ], 503);
        }

        try {
            [$payment, $created] = DB::transaction(function () use ($data, $bakong, $request) {
                $order = Order::whereKey($data['order_id'])
                    ->where('user_id', $request->user()->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($order->payment_status === 'paid') {
                    return [null, false];
                }

                if ($order->payment_method !== 'khqr') {
                    throw ValidationException::withMessages([
                        'order_id' => 'Bakong KHQR can only be used for KHQR orders.',
                    ]);
                }

                $payment = $order->payments()
                    ->where('payment_status', 'pending')
                    ->latest()
                    ->first();

                if (
                    $payment &&
                    $payment->qr_string &&
                    $payment->expires_at &&
                    $payment->expires_at->isFuture()
                ) {
                    return [$payment, false];
                }

                if (
                    $payment &&
                    $payment->qr_string &&
                    (!$payment->expires_at || !$payment->expires_at->isFuture())
                ) {
                    $payment = null;
                }

                $created = !$payment;
                $payment ??= $order->payments()->create([
                    'payment_method' => $order->payment_method,
                    'amount' => $order->total_amount,
                    'payment_status' => 'pending',
                    'currency' => strtoupper((string) config('services.bakong.currency', 'USD')),
                ]);

                $payment->fill($bakong->generateQr($order, $payment))->save();

                return [$payment->refresh(), $created];
            });
        } catch (KHQRException $exception) {
            report($exception);
            return response()->json([
                'message' => 'Bakong could not generate a KHQR for the configured merchant.',
            ], 422);
        }

        if (!$payment) {
            return response()->json([
                'message' => 'This order has already been paid.',
            ], 422);
        }

        return response()->json([
            'message' => $created ? 'KHQR payment created successfully.' : 'Pending KHQR payment returned.',
            'payment' => $payment,
        ], $created ? 201 : 200);
    }

    public function verify(Request $request, Payment $payment, BakongPaymentService $bakong)
    {
        abort_unless(
            $payment->order()->where('user_id', $request->user()->id)->exists(),
            404
        );

        if ($payment->payment_status === 'paid') {
            return response()->json([
                'message' => 'Payment has already been verified.',
                'payment' => $payment,
            ]);
        }

        if (blank(config('services.bakong.token'))) {
            return response()->json([
                'message' => 'Bakong API token is not configured.',
            ], 503);
        }

        try {
            $verification = $bakong->verify($payment);
        } catch (ConnectionException $exception) {
            report($exception);

            return response()->json([
                'message' => 'Could not connect to Bakong. Please try again.',
            ], 503);
        }

        if ($verification['status'] === 'pending') {
            return response()->json([
                'message' => 'Payment is still pending.',
                'payment_status' => 'pending',
            ]);
        }

        if ($verification['status'] === 'error') {
            return response()->json([
                'message' => $verification['message'],
            ], $verification['http_status']);
        }

        if ($verification['status'] === 'mismatch') {
            return response()->json([
                'message' => 'Bakong transaction details do not match this order.',
            ], 409);
        }

        $payment = DB::transaction(function () use ($payment, $verification) {
            $order = Order::whereKey($payment->order_id)
                ->lockForUpdate()
                ->firstOrFail();
            $lockedPayment = Payment::whereKey($payment->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedPayment->payment_status === 'paid') {
                return $lockedPayment;
            }

            if ($order->payment_status === 'paid') {
                return null;
            }

            $lockedPayment->update([
                'payment_status' => 'paid',
                'transaction_id' => $verification['transaction_id'],
                'paid_at' => now(),
            ]);
            $order->update(['payment_status' => 'paid']);

            return $lockedPayment->refresh();
        });

        if (!$payment) {
            return response()->json([
                'message' => 'This order has already been paid by another payment.',
            ], 409);
        }

        return response()->json([
            'message' => 'Payment verified successfully.',
            'payment' => $payment,
        ]);
    }
}
