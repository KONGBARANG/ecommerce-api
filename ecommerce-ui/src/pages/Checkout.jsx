
import { useCallback, useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { apiRequest } from "../api";

const deliveryOptions = [
  { value: "standard", label: "Standard Delivery", time: "2–3 days" },
  { value: "express", label: "Express Delivery", time: "Within 24 hours" },
  { value: "pickup", label: "Store Pickup", time: "Pick up at store" },
];

const paymentOptions = [
  { value: "khqr", label: "KHQR / Bakong", description: "Pay using KHQR" },
  { value: "cod", label: "Cash on Delivery", description: "Pay when receiving products" },
];

function Checkout({ cart, setCart, setPage, user, token }) {
  const [form, setForm] = useState({
    customer_name: user?.name || "",
    customer_email: user?.email || "",
    customer_phone: "",
    shipping_address: "",
    delivery_method: "standard",
    payment_method: "khqr",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [qrExpired, setQrExpired] = useState(false);
  const [expiredPaymentChecked, setExpiredPaymentChecked] = useState(false);
  const verificationInFlight = useRef(false);

  useEffect(() => {
    const expiresAt = success?.payment?.expires_at;
    if (!expiresAt) return;

    const timeout = setTimeout(
      () => setQrExpired(true),
      Math.max(0, new Date(expiresAt).getTime() - Date.now())
    );

    return () => clearTimeout(timeout);
  }, [success?.payment?.expires_at]);

  // Calculate subtotal
  const subtotal = cart.reduce((total, item) => {
    return total + Number(item.price) * item.quantity;
  }, 0);

  const deliveryFee = 0;
  const total = subtotal + deliveryFee;

  // Update form
  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  async function createPayment(orderId) {
    setPaymentLoading(true);
    setPaymentError("");

    try {
      const response = await apiRequest(
        "/payments",
        {
          method: "POST",
          body: JSON.stringify({ order_id: orderId }),
        },
        token
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create Bakong QR.");
      }

      setQrExpired(false);
      setExpiredPaymentChecked(false);
      setSuccess((current) =>
        current ? { ...current, payment: data.payment } : current
      );
    } catch (err) {
      setPaymentError(err.message);
    } finally {
      setPaymentLoading(false);
    }
  }

  const verifyPayment = useCallback(async ({ automatic = false } = {}) => {
    const payment = success?.payment;
    if (!payment?.id || verificationInFlight.current) return;

    const qrWasExpired =
      payment.expires_at &&
      new Date(payment.expires_at).getTime() <= Date.now();

    verificationInFlight.current = true;
    if (!automatic) {
      setPaymentLoading(true);
      setPaymentError("");
    }

    try {
      const response = await apiRequest(
        `/payments/${payment.id}/verify`,
        {
          method: "POST",
        },
        token
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not verify the payment.");
      }

      setPaymentError("");
      if (data.payment) {
        setSuccess((current) =>
          current
            ? {
                ...current,
                payment: data.payment,
                order: {
                  ...current.order,
                  payment_status: data.payment.payment_status,
                },
              }
            : current
        );
      } else if (data.payment_status === "pending" && qrWasExpired) {
        setExpiredPaymentChecked(true);
      }
    } catch (err) {
      setPaymentError(err.message);
    } finally {
      verificationInFlight.current = false;
      if (!automatic) setPaymentLoading(false);
    }
  }, [success, token]);

  useEffect(() => {
    const payment = success?.payment;
    if (!payment?.id || payment.payment_status === "paid" || qrExpired) return;

    const interval = setInterval(
      () => verifyPayment({ automatic: true }),
      15000
    );

    return () => clearInterval(interval);
  }, [success?.payment, qrExpired, verifyPayment]);

  // Submit Order
  async function handleSubmit(e) {
    e.preventDefault();

    if (cart.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    if (!token) {
      setError("Please log in before placing your order.");
      return;
    }

    setLoading(true);
    setError("");

    const orderData = {
      ...form,
      items: cart.map((item) => ({
        product_id: item.id,
        quantity: item.quantity,
      })),
    };

    try {
      const response = await apiRequest(
        "/orders",
        {
          method: "POST",
          body: JSON.stringify(orderData),
        },
        token
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to create order."
        );
      }

      setSuccess({ order: data.order, payment: null });
      setCart([]);

      if (data.order.payment_method === "khqr") {
        await createPayment(data.order.id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Order success
  if (success) {
    const order = success.order;
    const paymentStatus = success.payment?.payment_status || order.payment_status;
    const usesBakong = order.payment_method === "khqr";

    return (
      <div className="max-w-xl mx-auto mt-12 bg-white p-8 rounded-2xl shadow text-center">
        <div className={`text-5xl mb-4 ${paymentStatus === "paid" ? "text-green-600" : "text-blue-600"}`}>
          {paymentStatus === "paid" ? "✓" : "•"}
        </div>

        <h2 className="text-2xl font-bold">
          {paymentStatus === "paid" ? "Payment Confirmed" : "Order Created"}
        </h2>

        <p className="text-gray-500 mt-2">
          {paymentStatus === "paid"
            ? "Bakong confirmed your payment."
            : usesBakong
              ? "Your order has been created. Complete payment to confirm it."
              : "Your order has been placed. Payment will be collected on delivery."}
        </p>

        <div className="bg-gray-50 p-4 rounded-xl mt-6 text-left">
          <p>Order Number: <b>{order.order_number}</b></p>
          <p>Total: <b>${Number(order.total_amount).toFixed(2)}</b></p>
          <p>Payment: <b>{order.payment_method}</b></p>
          <p>Payment Status: <b>{paymentStatus}</b></p>
        </div>

        {usesBakong && (
          <div className="mt-6">
            {success.payment?.qr_string ? (
              <>
                <p className="font-semibold mb-3">Scan with a Bakong-enabled banking app</p>
                <div className="flex justify-center">
                  <QRCodeSVG value={success.payment.qr_string} size={240} />
                </div>
                <p className="text-sm text-gray-500 mt-3">
                  Amount: {success.payment.amount} {success.payment.currency}
                </p>
                {paymentStatus !== "paid" && (
                  <p className="text-xs text-gray-500 mt-1">
                    Payment status is checked automatically every 15 seconds.
                  </p>
                )}
                {success.payment.expires_at && (
                  <p className="text-xs text-gray-500 mt-1">
                    QR expires: {new Date(success.payment.expires_at).toLocaleString()}
                  </p>
                )}
                {paymentStatus !== "paid" && qrExpired && !expiredPaymentChecked && (
                  <p className="text-sm text-amber-700 mt-3">
                    QR expired. Check its payment status before requesting a replacement.
                  </p>
                )}
                {paymentStatus !== "paid" && qrExpired && expiredPaymentChecked && (
                    <button
                      onClick={() => createPayment(order.id)}
                      disabled={paymentLoading}
                      className="mt-4 ml-2 bg-gray-700 hover:bg-gray-800 disabled:bg-gray-400 text-white px-6 py-3 rounded-lg"
                    >
                      {paymentLoading ? "Refreshing..." : "Refresh expired QR"}
                    </button>
                  )}
                {paymentStatus !== "paid" && (
                  <button
                    onClick={verifyPayment}
                    disabled={paymentLoading}
                    className="mt-4 bg-blue-700 hover:bg-blue-800 disabled:bg-gray-400 text-white px-6 py-3 rounded-lg"
                  >
                    {paymentLoading ? "Checking..." : "I have paid - Check payment"}
                  </button>
                )}
              </>
            ) : (
              <button
                onClick={() => createPayment(order.id)}
                disabled={paymentLoading}
                className="mt-4 bg-blue-700 hover:bg-blue-800 disabled:bg-gray-400 text-white px-6 py-3 rounded-lg"
              >
                {paymentLoading ? "Creating QR..." : "Create Bakong QR"}
              </button>
            )}
            {paymentError && (
              <p className="text-red-600 mt-3" role="alert">{paymentError}</p>
            )}
          </div>
        )}

        <button
          onClick={() => setPage("home")}
          className="mt-6 bg-green-700 text-white px-6 py-3 rounded-lg"
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold">Your cart is empty</h2>
        <button
          onClick={() => setPage("home")}
          className="mt-4 text-green-700 font-semibold"
        >
          Go Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">

      <h1 className="text-3xl font-bold mb-8">
        Checkout
      </h1>

      {error && (
        <div className="bg-red-100 text-red-700 p-4 rounded-lg mb-6">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid lg:grid-cols-3 gap-8">

          {/* Checkout Form */}
          <div className="lg:col-span-2 space-y-6">

            {/* Customer Information */}
            <section className="bg-white p-6 rounded-2xl shadow-sm border">
              <h2 className="text-xl font-bold mb-5">
                01. Customer Information
              </h2>

              <div className="grid md:grid-cols-2 gap-4">

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Full Name
                  </label>
                  <input
                    name="customer_name"
                    value={form.customer_name}
                    onChange={handleChange}
                    required
                    placeholder="Enter your name"
                    className="w-full border rounded-lg p-3"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Phone Number
                  </label>
                  <input
                    name="customer_phone"
                    value={form.customer_phone}
                    onChange={handleChange}
                    required
                    placeholder="012 345 678"
                    className="w-full border rounded-lg p-3"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    name="customer_email"
                    value={form.customer_email}
                    onChange={handleChange}
                    placeholder="example@gmail.com"
                    className="w-full border rounded-lg p-3"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium mb-2">
                    Shipping Address
                  </label>
                  <textarea
                    name="shipping_address"
                    value={form.shipping_address}
                    onChange={handleChange}
                    required
                    rows="3"
                    placeholder="Enter your full address"
                    className="w-full border rounded-lg p-3"
                  />
                </div>

              </div>
            </section>

            {/* Delivery Method */}
            <section className="bg-white p-6 rounded-2xl shadow-sm border">
              <h2 className="text-xl font-bold mb-5">
                02. Delivery Method
              </h2>

              <div className="space-y-3">
                {deliveryOptions.map((option) => (
                  <label
                    key={option.value}
                    className={`flex items-center justify-between p-4 border rounded-xl cursor-pointer ${
                      form.delivery_method === option.value
                        ? "border-green-600 bg-green-50"
                        : "border-gray-200"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="delivery_method"
                        value={option.value}
                        checked={form.delivery_method === option.value}
                        onChange={handleChange}
                      />

                      <div>
                        <p className="font-semibold">
                          {option.label}
                        </p>
                        <p className="text-sm text-gray-500">
                          {option.time}
                        </p>
                      </div>
                    </div>

                    <b>${deliveryFee.toFixed(2)}</b>
                  </label>
                ))}
              </div>
            </section>

            {/* Payment Method */}
            <section className="bg-white p-6 rounded-2xl shadow-sm border">
              <h2 className="text-xl font-bold mb-5">
                03. Payment Method
              </h2>

              <div className="space-y-3">
                {paymentOptions.map((option) => (
                  <label
                    key={option.value}
                    className={`flex items-center gap-3 p-4 border rounded-xl cursor-pointer ${
                      form.payment_method === option.value
                        ? "border-green-600 bg-green-50"
                        : "border-gray-200"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      value={option.value}
                      checked={form.payment_method === option.value}
                      onChange={handleChange}
                    />

                    <div>
                      <p className="font-semibold">
                        {option.label}
                      </p>
                      <p className="text-sm text-gray-500">
                        {option.description}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            </section>

          </div>

          {/* Order Summary */}
          <aside className="bg-white p-6 rounded-2xl shadow-sm border h-fit">
            <h2 className="text-xl font-bold mb-5">
              04. Order Summary
            </h2>

            <div className="space-y-4">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between gap-3"
                >
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-gray-500">
                      ${Number(item.price).toFixed(2)} × {item.quantity}
                    </p>
                  </div>

                  <b>
                    ${(Number(item.price) * item.quantity).toFixed(2)}
                  </b>
                </div>
              ))}
            </div>

            <hr className="my-5" />

            <div className="flex justify-between mb-3">
              <span className="text-gray-500">Subtotal</span>
              <b>${subtotal.toFixed(2)}</b>
            </div>

            <div className="flex justify-between mb-3">
              <span className="text-gray-500">Delivery Fee</span>
              <b>${deliveryFee.toFixed(2)}</b>
            </div>

            <hr className="my-5" />

            <div className="flex justify-between text-xl">
              <b>Total</b>
              <b className="text-green-700">
                ${total.toFixed(2)}
              </b>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-6 bg-green-700 hover:bg-green-800 disabled:bg-gray-400 text-white py-3 rounded-xl font-semibold"
            >
              {loading ? "Processing..." : "Place Order"}
            </button>

            <p className="text-xs text-gray-500 mt-4 text-center">
              Your order will be saved securely.
            </p>
          </aside>

        </div>
      </form>
    </div>
  );
}

export default Checkout;
