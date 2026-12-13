
function Navbar({
  cartCount,
  setPage,
  user,
  onLogin,
  onRegister,
  onLogout,
  onProfile,
  onAdmin,
}) {
  return (
    <nav className="bg-white shadow px-4 md:px-8 py-4 flex flex-wrap gap-3 justify-between items-center">
      <h1
        onClick={() => setPage("home")}
        className="text-2xl font-bold text-green-700 cursor-pointer"
      >
        MiniShop.
      </h1>

      <div className="flex items-center gap-2">
        {user ? (
          <>
            <span className="hidden sm:inline text-sm text-gray-600">
              Hi, {user.name}
            </span>
            <button
              onClick={onProfile}
              className="border border-green-700 text-green-700 hover:bg-green-50 px-3 py-2 rounded-lg text-sm"
            >
              Profile
            </button>
            {user.is_admin && (
              <button
                onClick={onAdmin}
                className="bg-gray-800 hover:bg-gray-900 text-white px-3 py-2 rounded-lg text-sm"
              >
                Admin
              </button>
            )}
            <button
              onClick={onLogout}
              className="border border-gray-300 hover:bg-gray-50 px-3 py-2 rounded-lg text-sm"
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <button
              onClick={onLogin}
              className="border border-green-700 text-green-700 hover:bg-green-50 px-3 py-2 rounded-lg text-sm"
            >
              Login
            </button>
            <button
              onClick={onRegister}
              className="bg-green-700 hover:bg-green-800 text-white px-3 py-2 rounded-lg text-sm"
            >
              Register
            </button>
          </>
        )}

        <button
          onClick={() => setPage("checkout")}
          className="bg-green-700 text-white px-4 py-2 rounded-lg"
        >
          Cart ({cartCount})
        </button>
      </div>
    </nav>
  )
}

export default Navbar
