import { useEffect, useState } from "react";
import { apiRequest } from "../api";

function Profile({ user, token, onProfileUpdated, setPage }) {
  const [form, setForm] = useState({ name: user.name, email: user.email });
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      try {
        const response = await apiRequest("/orders", {}, token);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Could not load your orders.");
        }
        if (active) setOrders(data);
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoadingOrders(false);
      }
    }

    loadOrders();

    return () => {
      active = false;
    };
  }, [token]);

  function handleChange(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await apiRequest(
        "/profile",
        {
          method: "PATCH",
          body: JSON.stringify(form),
        },
        token
      );
      const data = await response.json();

      if (!response.ok) {
        const validationMessage = data.errors
          ? Object.values(data.errors).flat()[0]
          : data.message;
        throw new Error(validationMessage || "Could not update your profile.");
      }

      setForm({ name: data.user.name, email: data.user.email });
      onProfileUpdated(data.user);
      setMessage(data.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="max-w-5xl mx-auto px-4 py-10 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">My Profile</h1>
          <p className="text-gray-500 mt-1">Manage your account and view your purchases.</p>
        </div>
        <button
          onClick={() => setPage("home")}
          className="border border-green-700 text-green-700 px-4 py-2 rounded-lg"
        >
          Continue shopping
        </button>
      </div>

      <section className="bg-white border rounded-2xl shadow-sm p-6">
        <h2 className="text-xl font-bold mb-5">Account details</h2>
        <form onSubmit={handleSubmit} className="grid md:grid-cols-2 gap-4">
          <label className="text-sm font-medium">
            Name
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              maxLength={255}
              className="block w-full border rounded-lg p-3 mt-2"
            />
          </label>
          <label className="text-sm font-medium">
            Email
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
              maxLength={255}
              className="block w-full border rounded-lg p-3 mt-2"
            />
          </label>
          <div className="md:col-span-2 flex items-center gap-4">
            <button
              type="submit"
              disabled={saving}
              className="bg-green-700 hover:bg-green-800 disabled:bg-gray-400 text-white px-5 py-2 rounded-lg"
            >
              {saving ? "Saving..." : "Save profile"}
            </button>
            {message && <p className="text-green-700 text-sm" role="status">{message}</p>}
          </div>
        </form>
        {error && <p className="text-red-600 text-sm mt-4" role="alert">{error}</p>}
      </section>

      <section className="bg-white border rounded-2xl shadow-sm p-6">
        <h2 className="text-xl font-bold mb-5">My orders</h2>
        {loadingOrders ? (
          <p className="text-gray-500">Loading orders...</p>
        ) : orders.length === 0 ? (
          <p className="text-gray-500">You have not placed any orders yet.</p>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const verifiedPayment = order.payments?.find(
                (payment) => payment.payment_status === "paid"
              );

              return (
                <article key={order.id} className="border rounded-xl p-4">
                  <div className="flex flex-wrap justify-between gap-3">
                    <div>
                      <p className="font-semibold">{order.order_number}</p>
                      <p className="text-sm text-gray-500">
                        {new Date(order.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">${Number(order.total_amount).toFixed(2)}</p>
                      <p className="text-sm">
                        Payment: <span className="font-medium">{order.payment_status}</span>
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 text-sm text-gray-600">
                    {order.order_items?.map((item) => (
                      <p key={item.id}>
                        {item.product?.name || "Product"} × {item.quantity}
                      </p>
                    ))}
                    {verifiedPayment?.transaction_id && (
                      <p className="mt-2 break-all">
                        Transaction: {verifiedPayment.transaction_id}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default Profile;
