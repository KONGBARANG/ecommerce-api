
import { useState } from "react"

import Navbar from "./components/Navbar"
import Home from "./pages/Home"
import ProductDetail from "./pages/ProductDetail"
import Checkout from "./pages/Checkout"

function App() {

  const [page, setPage] = useState("home")
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [cart, setCart] = useState([])

  // Add to Cart
  function addToCart(product) {

    setCart(prev => {
      const found = prev.find(
        item => item.id === product.id
      )

      if (found) {
        return prev.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }

      return [...prev, {
        ...product,
        quantity: 1
      }]
    })
  }

  const cartCount = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  )

  return (
    <div className="min-h-screen bg-gray-100">

      <Navbar
        cartCount={cartCount}
        setPage={setPage}
      />

      {page === "home" && (
        <Home
          setPage={setPage}
          setSelectedProduct={setSelectedProduct}
          addToCart={addToCart}
        />
      )}

      {page === "detail" && (
        <ProductDetail
          product={selectedProduct}
          setPage={setPage}
          addToCart={addToCart}
        />
      )}

      {page === "checkout" && (
        <Checkout
          cart={cart}
          setCart={setCart}
          setPage={setPage}
        />
      )}
    </div>
  )
}

export default App
