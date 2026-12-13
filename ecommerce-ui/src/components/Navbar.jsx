
function Navbar({ cartCount, setPage }) {
  return (
    <nav className="bg-white shadow px-8 py-4 flex justify-between items-center">
      <h1
        onClick={() => setPage("home")}
        className="text-2xl font-bold text-green-700 cursor-pointer"
      >
        MiniShop.
      </h1>

      <button
        onClick={() => setPage("checkout")}
        className="bg-green-700 text-white px-5 py-2 rounded-lg"
      >
       Cart ({cartCount})
      </button>
    </nav>
  )
}

export default Navbar
