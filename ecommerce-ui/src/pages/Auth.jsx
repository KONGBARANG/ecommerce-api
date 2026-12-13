import { useState } from "react";
import { apiRequest } from "../api";

function Auth({ defaultMode = "login", checkoutRequired = false, onSuccess, setPage }) {
  const [mode, setMode] = useState(defaultMode);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    password_confirmation: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isRegistering = mode === "register";

  function handleChange(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    const payload = {
      email: form.email,
      password: form.password,
      ...(isRegistering
        ? {
            name: form.name,
            password_confirmation: form.password_confirmation,
          }
        : {}),
    };

    try {
      const response = await apiRequest(
        isRegistering ? "/register" : "/login",
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json();

      if (!response.ok) {
        const validationMessage = data.errors
          ? Object.values(data.errors).flat()[0]
          : data.message;
        throw new Error(validationMessage || "Unable to sign in.");
      }

      onSuccess(data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setError("");
  }

  return (
    <main className="max-w-md mx-auto px-4 py-12">
      <section className="bg-white rounded-2xl shadow-sm border p-7">
        <h1 className="text-2xl font-bold text-center">
          {isRegistering ? "Create your account" : "Welcome back"}
        </h1>
        <p className="text-sm text-gray-500 text-center mt-2">
          {checkoutRequired
            ? "Sign in or create a demo account to complete your purchase."
            : "Sign in to your MiniShop account."}
        </p>

        <div className="grid grid-cols-2 gap-2 mt-6 p-1 bg-gray-100 rounded-lg">
          <button
            type="button"
            onClick={() => changeMode("login")}
            className={`py-2 rounded-md ${!isRegistering ? "bg-white shadow-sm font-semibold" : "text-gray-600"}`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => changeMode("register")}
            className={`py-2 rounded-md ${isRegistering ? "bg-white shadow-sm font-semibold" : "text-gray-600"}`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-6">
          {isRegistering && (
            <div>
              <label htmlFor="auth-name" className="block text-sm font-medium mb-1">
                Name
              </label>
              <input
                id="auth-name"
                name="name"
                value={form.name}
                onChange={handleChange}
                autoComplete="name"
                required
                maxLength={255}
                className="w-full border rounded-lg p-3"
                placeholder="Your name"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium mb-1">
              Email
            </label>
            <input
              id="auth-email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              required
              maxLength={255}
              className="w-full border rounded-lg p-3"
              placeholder="demo@example.test"
            />
            {isRegistering && (
              <p className="text-xs text-gray-500 mt-1">
                Demo email is fine. No verification email is sent.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-sm font-medium mb-1">
              Password
            </label>
            <input
              id="auth-password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              autoComplete={isRegistering ? "new-password" : "current-password"}
              required
              minLength={isRegistering ? 8 : undefined}
              className="w-full border rounded-lg p-3"
              placeholder={isRegistering ? "At least 8 characters" : "Password"}
            />
          </div>

          {isRegistering && (
            <div>
              <label htmlFor="auth-password-confirmation" className="block text-sm font-medium mb-1">
                Confirm password
              </label>
              <input
                id="auth-password-confirmation"
                name="password_confirmation"
                type="password"
                value={form.password_confirmation}
                onChange={handleChange}
                autoComplete="new-password"
                required
                minLength={8}
                className="w-full border rounded-lg p-3"
                placeholder="Enter your password again"
              />
            </div>
          )}

          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-700 hover:bg-green-800 disabled:bg-gray-400 text-white py-3 rounded-lg font-semibold"
          >
            {loading
              ? "Please wait..."
              : isRegistering
                ? "Create Account"
                : "Login"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setPage("home")}
          className="w-full mt-4 text-green-700 font-medium"
        >
          Back to shopping
        </button>
      </section>
    </main>
  );
}

export default Auth;
