
import { useState } from "react";

const API_URL = "http://127.0.0.1:8000/api";

const deliveryOptions = [
  { value: "standard", label: "Standard Delivery", fee: 2, time: "2–3 days" },
  { value: "express", label: "Express Delivery", fee: 5, time: "Within 24 hours" },
  { value: "pickup", label: "Store Pickup", fee: 0, time: "Pick up at store" },
];

const paymentOptions = [
  { value: "khqr", label: "KHQR / Bakong", description: "Pay using KHQR" },
  { value: "cod", label: "Cash on Delivery", description: "Pay when receiving products" },
];

function Checkout({ cart, setCart, setPage }) {
  const [form, setForm] = useState({
    customer_name: "",
    customer_email: "",
    customer_phone: "",
    shipping_address: "",
    delivery_method: "standard",
    payment_method: "khqr",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);

  // Calculate subtotal
  const subtotal = cart.reduce((total, item) => {
    return total + Number(item.price) * item.quantity;
  }, 0);

  // Get selected delivery fee
  const selectedDelivery = deliveryOptions.find(
    (option) => option.value === form.delivery_method
  );

  const deliveryFee = selectedDelivery?.fee || 0;
  const total = subtotal + deliveryFee;

  // Update form
  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  // Submit Order
  async function handleSubmit(e) {
    e.preventDefault();

    if (cart.length === 0) {
      setError("Your cart is empty.");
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
      const response = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(orderData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to create order."
        );
      }

      setSuccess(data.order);
      setCart([]);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Order success
  if (success) {
    return (
      <div className="max-w-xl mx-auto mt-12 bg-white p-8 rounded-2xl shadow text-center">
        <div className="text-green-600 text-5xl mb-4">✓</div>

        <h2 className="text-2xl font-bold">
          Order Successful!
        </h2>

        <p className="text-gray-500 mt-2">
          Your order has been created.
        </p>

        <div className="bg-gray-50 p-4 rounded-xl mt-6 text-left">
          <p>Order Number: <b>{success.order_number}</b></p>
          <p>Total: <b>${Number(success.total_amount).toFixed(2)}</b></p>
          <p>Payment: <b>{success.payment_method}</b></p>
          <p>Payment Status: <b>{success.payment_status}</b></p>
        </div>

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

                    <b>${option.fee.toFixed(2)}</b>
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
