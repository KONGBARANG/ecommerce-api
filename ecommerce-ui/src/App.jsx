import { useEffect, useState } from "react";

import { apiRequest } from "./api";
import Auth from "./pages/Auth";
import AdminDashboard from "./pages/AdminDashboard";
import Checkout from "./pages/Checkout";
import Home from "./pages/Home";
import Profile from "./pages/Profile";
import ProductDetail from "./pages/ProductDetail";
import Navbar from "./components/Navbar";

function getStoredUser() {
  if (!localStorage.getItem("minishop_token")) return null;

  const id = localStorage.getItem("minishop_user_id");
  const name = localStorage.getItem("minishop_user_name");

  if (!id || !name) return null;

  return {
    id: Number(id),
    name,
    email: localStorage.getItem("minishop_user_email") || "",
    is_admin: localStorage.getItem("minishop_user_is_admin") === "true",
  };
}

function storeUser(user) {
  localStorage.setItem("minishop_user_id", String(user.id));
  localStorage.setItem("minishop_user_name", user.name);
  localStorage.setItem("minishop_user_email", user.email);
  localStorage.setItem("minishop_user_is_admin", String(user.is_admin));
}

function clearStoredAuth() {
  localStorage.removeItem("minishop_token");
  localStorage.removeItem("minishop_user_id");
  localStorage.removeItem("minishop_user_name");
  localStorage.removeItem("minishop_user_email");
  localStorage.removeItem("minishop_user_is_admin");
}

function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [page, setPage] = useState("home");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cart, setCart] = useState([]);
  const [token, setToken] = useState(
    () => localStorage.getItem("minishop_token") || ""
  );
  const [user, setUser] = useState(getStoredUser);
  const [authLoading, setAuthLoading] = useState(
    () => Boolean(localStorage.getItem("minishop_token"))
  );
  const [authMode, setAuthMode] = useState("login");
  const [authMessage, setAuthMessage] = useState("");

  useEffect(() => {
    function syncPathname() {
      setPathname(window.location.pathname);
    }

    window.addEventListener("popstate", syncPathname);
    return () => window.removeEventListener("popstate", syncPathname);
  }, []);

  useEffect(() => {
    if (!token) return undefined;

    let active = true;

    async function verifySession() {
      try {
        const response = await apiRequest("/me", {}, token);

        if (response.status === 401) {
          clearStoredAuth();
          if (active) {
            setToken("");
            setUser(null);
            setAuthLoading(false);
          }
          return;
        }

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Could not verify your account.");
        }

        if (active) {
          storeUser(data.user);
          setUser(data.user);
          setAuthMessage("");
        }
      } catch (error) {
        if (active) {
          setAuthMessage(`Could not verify your saved login: ${error.message}`);
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    verifySession();

    return () => {
      active = false;
    };
  }, [token]);

  function handleAuthenticated(data) {
    localStorage.setItem("minishop_token", data.token);
    storeUser(data.user);
    setToken(data.token);
    setUser(data.user);
    setAuthLoading(true);
    setAuthMessage("");
    setPage(cart.length > 0 ? "checkout" : "home");
  }

  async function handleLogout() {
    try {
      if (token) {
        const response = await apiRequest(
          "/logout",
          { method: "POST" },
          token
        );
        if (!response.ok && response.status !== 401) {
          throw new Error("The server could not revoke this login token.");
        }
      }
      setAuthMessage("");
    } catch (error) {
      setAuthMessage(
        `${error.message} You have been signed out on this device; the token expires in 7 days.`
      );
    } finally {
      clearStoredAuth();
      setToken("");
      setUser(null);
      setAuthLoading(false);
      setPage("home");
    }
  }

  function openAuth(mode) {
    setAuthMode(mode);
    setPage("auth");
  }

  function openAdmin() {
    window.history.pushState({}, "", "/admintest");
    setPathname("/admintest");
  }

  function exitAdmin() {
    window.history.pushState({}, "", "/");
    setPathname("/");
    setPage("home");
  }

  function handleProfileUpdated(updatedUser) {
    storeUser(updatedUser);
    setUser(updatedUser);
  }

  function handleAddToCart(product) {
    setCart((previous) => {
      const found = previous.find((item) => item.id === product.id);

      if (found) {
        return previous.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previous, { ...product, quantity: 1 }];
    });
  }

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const checkoutNeedsLogin = page === "checkout" && cart.length > 0 && !user;
  const isAdminRoute = pathname.replace(/\/+$/, "") === "/admintest";

  if (isAdminRoute) {
    return (
      <AdminDashboard
        token={token}
        user={user}
        authLoading={authLoading}
        onAuthenticated={handleAuthenticated}
        onLogout={handleLogout}
        onExit={exitAdmin}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar
        cartCount={cartCount}
        setPage={setPage}
        user={user}
        onLogin={() => openAuth("login")}
        onRegister={() => openAuth("register")}
        onLogout={handleLogout}
        onProfile={() => setPage("profile")}
        onAdmin={openAdmin}
      />

      {authMessage && (
        <p className="bg-amber-100 text-amber-800 text-sm text-center px-4 py-2" role="status">
          {authMessage}
        </p>
      )}

      {page === "home" && (
        <Home
          setPage={setPage}
          setSelectedProduct={setSelectedProduct}
          addToCart={handleAddToCart}
        />
      )}

      {page === "detail" && (
        <ProductDetail
          product={selectedProduct}
          setPage={setPage}
          addToCart={handleAddToCart}
        />
      )}

      {page === "auth" && (
        <Auth
          defaultMode={authMode}
          onSuccess={handleAuthenticated}
          setPage={setPage}
        />
      )}

      {page === "profile" && user && (
        <Profile
          user={user}
          token={token}
          onProfileUpdated={handleProfileUpdated}
          setPage={setPage}
        />
      )}

      {page === "checkout" &&
        (authLoading ? (
          <p className="text-center py-16 text-gray-600">Checking your account...</p>
        ) : checkoutNeedsLogin ? (
          <Auth
            checkoutRequired
            onSuccess={handleAuthenticated}
            setPage={setPage}
          />
        ) : (
          <Checkout
            cart={cart}
            setCart={setCart}
            setPage={setPage}
            user={user}
            token={token}
          />
        ))}
    </div>
  );
}

export default App;
