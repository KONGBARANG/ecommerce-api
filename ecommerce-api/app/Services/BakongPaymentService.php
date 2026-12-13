<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Payment;
use Illuminate\Support\Facades\Http;
use KHQR\BakongKHQR;
use KHQR\Helpers\KHQRData;
use KHQR\Models\IndividualInfo;

class BakongPaymentService
{
    public function generateQr(Order $order, Payment $payment): array
    {
        $currency = strtoupper((string) config('services.bakong.currency', 'USD'));
        if ($currency !== 'USD') {
            throw new \InvalidArgumentException(
                'This store prices orders in USD; BAKONG_CURRENCY must be USD.'
            );
        }

        $expiresAt = now()->addMinutes(
            max(1, (int) config('services.bakong.qr_expiry_minutes', 10))
        );

        $result = BakongKHQR::generateIndividual(new IndividualInfo(
            bakongAccountID: (string) config('services.bakong.account_id'),
            merchantName: (string) config('services.bakong.merchant_name'),
            merchantCity: (string) config('services.bakong.merchant_city'),
            currency: KHQRData::CURRENCY_USD,
            amount: round((float) $payment->amount, 2),
            billNumber: $order->order_number,
            expirationTimestamp: (string) ($expiresAt->getTimestamp() * 1000),
        ));

        if (
            ($result->status['code'] ?? 1) !== 0 ||
            !is_array($result->data) ||
            empty($result->data['qr']) ||
            empty($result->data['md5'])
        ) {
            throw new \RuntimeException('Bakong KHQR generation failed.');
        }

        return [
            'qr_string' => $result->data['qr'],
            'qr_md5' => $result->data['md5'],
            'currency' => $currency,
            'expires_at' => $expiresAt,
        ];
    }

    public function verify(Payment $payment): array
    {
        $token = (string) config('services.bakong.token');
        $baseUrl = rtrim((string) config('services.bakong.base_url'), '/');

        if ($token === '' || $baseUrl === '' || !$payment->qr_md5) {
            return [
                'status' => 'error',
                'http_status' => 503,
                'message' => 'Bakong verification is not configured for this payment.',
            ];
        }

        $response = Http::timeout(15)
            ->withToken($token)
            ->acceptJson()
            ->post($baseUrl . '/check_transaction_by_md5', [
                'md5' => $payment->qr_md5,
            ]);

        if ($response->status() === 401) {
            return [
                'status' => 'error',
                'http_status' => 503,
                'message' => 'The Bakong API token is invalid or expired.',
            ];
        }

        if ($response->status() === 403) {
            return [
                'status' => 'error',
                'http_status' => 502,
                'message' => 'Bakong API rejected this server.',
            ];
        }

        if (!$response->successful()) {
            return [
                'status' => 'error',
                'http_status' => 502,
                'message' => 'Bakong transaction verification failed.',
            ];
        }

        $body = $response->json();
        if (!is_array($body)) {
            return [
                'status' => 'error',
                'http_status' => 502,
                'message' => 'Bakong returned an invalid response.',
            ];
        }

        $responseCode = (int) ($body['responseCode'] ?? -1);
        if ($responseCode === 1) {
            return ['status' => 'pending'];
        }

        if ($responseCode !== 0) {
            return [
                'status' => 'error',
                'http_status' => 502,
                'message' => 'Bakong could not verify this transaction.',
            ];
        }

        $transaction = $body['data'] ?? null;
        if (
            !is_array($transaction) ||
            empty($transaction['hash']) ||
            !isset($transaction['amount'], $transaction['currency']) ||
            empty($transaction['toAccountId'])
        ) {
            return [
                'status' => 'error',
                'http_status' => 502,
                'message' => 'Bakong returned incomplete transaction details.',
            ];
        }

        $expectedAccount = (string) config('services.bakong.account_id');
        $expectedCurrency = strtoupper((string) $payment->currency);
        $actualCurrency = strtoupper((string) $transaction['currency']);
        $expectedAmount = (int) round((float) $payment->amount * 100);
        $actualAmount = is_numeric($transaction['amount'])
            ? (int) round((float) $transaction['amount'] * 100)
            : -1;

        if (
            strcasecmp((string) $transaction['toAccountId'], $expectedAccount) !== 0 ||
            $actualCurrency !== $expectedCurrency ||
            $actualAmount !== $expectedAmount
        ) {
            return ['status' => 'mismatch'];
        }

        return [
            'status' => 'paid',
            'transaction_id' => (string) $transaction['hash'],
        ];
    }
}
