import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../api";

async function readJson(response) {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "The admin request failed.");
  }
  return data;
}

function AdminDashboard({ token, user, authLoading, onAuthenticated, onLogout, onExit }) {
  const [credentials, setCredentials] = useState({
    email: "admintest@test.com",
    password: "",
  });
  const [summary, setSummary] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [productForm, setProductForm] = useState({
    category_id: "",
    name: "",
    price: "",
    stock: "",
    image: "",
  });
  const [loading, setLoading] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadDashboard = useCallback(async () => {
    const [dashboardData, orderData, productData, categoryData] = await Promise.all([
      apiRequest("/admin/dashboard", {}, token).then(readJson),
      apiRequest("/admin/orders", {}, token).then(readJson),
      apiRequest("/admin/products", {}, token).then(readJson),
      apiRequest("/categories").then(readJson),
    ]);

    setSummary(dashboardData.summary);
    setOrders(orderData.data);
    setProducts(productData);
    setCategories(categoryData);
  }, [token]);

  useEffect(() => {
    if (authLoading || !user?.is_admin || !token) return undefined;

    let active = true;
    Promise.resolve()
      .then(loadDashboard)
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, loadDashboard, token, user?.is_admin]);

  function handleCredentialChange(event) {
    setCredentials((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function handleLogin(event) {
    event.preventDefault();
    setLoginLoading(true);
    setError("");

    try {
      const data = await readJson(await apiRequest("/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      }));

      if (!data.user.is_admin) {
        await apiRequest("/logout", { method: "POST" }, data.token);
        throw new Error("This account does not have admin access.");
      }

      setLoading(true);
      onAuthenticated(data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoginLoading(false);
    }
  }

  function handleProductChange(event) {
    setProductForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function handleCreateProduct(event) {
    event.preventDefault();
    setSavingProduct(true);
    setError("");
    setMessage("");

    try {
      const data = await readJson(await apiRequest(
        "/admin/products",
        {
          method: "POST",
          body: JSON.stringify(productForm),
        },
        token
      ));

      setMessage(data.message);
      setProductForm({
        category_id: "",
        name: "",
        price: "",
        stock: "",
        image: "",
      });
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingProduct(false);
    }
  }

  if (authLoading) {
    return <p className="text-center py-16 text-gray-600">Checking admin access...</p>;
  }

  if (!user?.is_admin) {
    return (
      <main className="max-w-md mx-auto px-4 py-16">
        <section className="bg-white border rounded-2xl shadow-sm p-7">
          <button onClick={onExit} className="text-green-700 text-sm mb-5">
            ← Back to MiniShop
          </button>
          <h1 className="text-2xl font-bold">Admin Login</h1>
          <p className="text-sm text-gray-500 mt-2">
            Sign in with an administrator account to continue.
          </p>
          <form onSubmit={handleLogin} className="space-y-4 mt-6">
            <label className="block text-sm font-medium">
              Email
              <input
                name="email"
                type="email"
                value={credentials.email}
                onChange={handleCredentialChange}
                autoComplete="username"
                required
                className="w-full border rounded-lg p-3 mt-2"
              />
            </label>
            <label className="block text-sm font-medium">
              Password
              <input
                name="password"
                type="password"
                value={credentials.password}
                onChange={handleCredentialChange}
                autoComplete="current-password"
                required
                className="w-full border rounded-lg p-3 mt-2"
              />
            </label>
            {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
            <button
              type="submit"
              disabled={loginLoading}
              className="w-full bg-green-700 hover:bg-green-800 disabled:bg-gray-400 text-white py-3 rounded-lg font-semibold"
            >
              {loginLoading ? "Signing in..." : "Login to Admin"}
            </button>
          </form>
          {user && (
            <button onClick={onLogout} className="w-full mt-4 text-gray-600">
              Logout current account
            </button>
          )}
        </section>
      </main>
    );
  }

  const statCards = summary
    ? [
        ["Orders", summary.orders],
        ["Pending Orders", summary.pending_orders],
        ["Paid Payments", summary.paid_payments],
        ["Pending Payments", summary.pending_payments],
        ["Revenue", `$${Number(summary.revenue).toFixed(2)}`],
        ["Products", summary.products],
      ]
    : [];

  return (
    <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      <header className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <p className="text-sm text-green-700 font-semibold">ADMIN PANEL</p>
          <h1 className="text-3xl font-bold">MiniShop Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Signed in as {user.name}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={onExit} className="border px-4 py-2 rounded-lg">
            View Store
          </button>
          <button onClick={onLogout} className="bg-gray-800 text-white px-4 py-2 rounded-lg">
            Logout
          </button>
        </div>
      </header>

      {error && <p className="bg-red-100 text-red-700 p-3 rounded-lg" role="alert">{error}</p>}
      {message && <p className="bg-green-100 text-green-700 p-3 rounded-lg" role="status">{message}</p>}
      {loading && !summary ? (
        <p className="text-gray-500">Loading dashboard...</p>
      ) : (
        <>
          <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {statCards.map(([label, value]) => (
              <article key={label} className="bg-white border rounded-xl p-5 shadow-sm">
                <p className="text-sm text-gray-500">{label}</p>
                <p className="text-2xl font-bold mt-2">{value}</p>
              </article>
            ))}
          </section>

          <section className="bg-white border rounded-2xl p-5 shadow-sm">
            <h2 className="text-xl font-bold mb-4">Orders and payment status</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="p-3">Order</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Total</th>
                    <th className="p-3">Order Status</th>
                    <th className="p-3">Payment</th>
                    <th className="p-3">Transaction</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const payment = order.payments?.find(
                      (item) => item.payment_status === "paid"
                    ) || order.payments?.[0];

                    return (
                      <tr key={order.id} className="border-t">
                        <td className="p-3 font-medium">{order.order_number}</td>
                        <td className="p-3">
                          <div>{order.customer_name}</div>
                          <div className="text-gray-500">{order.user?.email}</div>
                        </td>
                        <td className="p-3">${Number(order.total_amount).toFixed(2)}</td>
                        <td className="p-3">{order.status}</td>
                        <td className="p-3">
                          <div>{order.payment_method}</div>
                          <div className={order.payment_status === "paid" ? "text-green-700" : "text-amber-700"}>
                            {order.payment_status}
                          </div>
                        </td>
                        <td className="p-3 break-all">{payment?.transaction_id || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {orders.length === 0 && <p className="text-gray-500 py-4">No orders yet.</p>}
            </div>
          </section>

          <section className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white border rounded-2xl p-5 shadow-sm">
              <h2 className="text-xl font-bold mb-4">Add product</h2>
              <form onSubmit={handleCreateProduct} className="space-y-3">
                <label className="block text-sm font-medium">
                  Category
                  <select
                    name="category_id"
                    value={productForm.category_id}
                    onChange={handleProductChange}
                    required
                    className="w-full border rounded-lg p-3 mt-1"
                  >
                    <option value="">Choose category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-medium">
                  Product name
                  <input name="name" value={productForm.name} onChange={handleProductChange} required maxLength={255} className="w-full border rounded-lg p-3 mt-1" />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-sm font-medium">
                    Price (USD)
                    <input name="price" type="number" min="0.01" step="0.01" value={productForm.price} onChange={handleProductChange} required className="w-full border rounded-lg p-3 mt-1" />
                  </label>
                  <label className="block text-sm font-medium">
                    Stock
                    <input name="stock" type="number" min="0" step="1" value={productForm.stock} onChange={handleProductChange} required className="w-full border rounded-lg p-3 mt-1" />
                  </label>
                </div>
                <label className="block text-sm font-medium">
                  Image URL (optional)
                  <input name="image" type="url" value={productForm.image} onChange={handleProductChange} className="w-full border rounded-lg p-3 mt-1" />
                </label>
                <button
                  type="submit"
                  disabled={savingProduct || categories.length === 0}
                  className="bg-green-700 hover:bg-green-800 disabled:bg-gray-400 text-white px-5 py-3 rounded-lg font-semibold"
                >
                  {savingProduct ? "Adding..." : "Add product"}
                </button>
              </form>
            </div>

            <div className="bg-white border rounded-2xl p-5 shadow-sm">
              <h2 className="text-xl font-bold mb-4">Products ({products.length})</h2>
              <div className="space-y-3 max-h-[34rem] overflow-auto">
                {products.map((product) => (
                  <div key={product.id} className="flex justify-between gap-3 border-b pb-3">
                    <div>
                      <p className="font-medium">{product.name}</p>
                      <p className="text-sm text-gray-500">{product.category?.name}</p>
                    </div>
                    <div className="text-right text-sm">
                      <p>${Number(product.price).toFixed(2)}</p>
                      <p className="text-gray-500">Stock: {product.stock}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  );
}

export default AdminDashboard;
