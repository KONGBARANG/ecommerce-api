
import { useEffect, useState } from "react"
import ProductCard from "../components/ProductCard"

const API = "http://127.0.0.1:8000/api"

function Home({ setPage, setSelectedProduct, addToCart }) {

  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])

  useEffect(() => {
    fetch(`${API}/categories`)
      .then(res => res.json())
      .then(data => setCategories(data))

    fetch(`${API}/products`)
      .then(res => res.json())
      .then(data => setProducts(data))
  }, [])

  function viewProduct(product) {
    setSelectedProduct(product)
    setPage("detail")
  }

  return (
    <div className="max-w-6xl mx-auto p-6">

      <div className="mb-8">
        <h2 className="text-3xl font-bold">
          Welcome to MiniShop
        </h2>
        <p className="text-gray-500 mt-2">
          Find your favorite products
        </p>
      </div>

      <h2 className="text-xl font-bold mb-4">
        Categories
      </h2>

      <div className="flex flex-wrap gap-3 mb-8">
        {categories.map(category => (
          <span
            key={category.id}
            className="bg-white px-5 py-2 rounded-lg shadow-sm"
          >
            {category.name}
          </span>
        ))}
      </div>

      <h2 className="text-xl font-bold mb-5">
        All Products
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">

        {products.map(product => (
          <ProductCard
            key={product.id}
            product={product}
            onView={viewProduct}
            onAddToCart={addToCart}
          />
        ))}

      </div>

    </div>
  )
}

export default Home
