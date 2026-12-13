
function ProductCard({ product, onView, onAddToCart }) {
  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-lg transition">

      <img
        src={product.image || "https://placehold.co/400x300"}
        alt={product.name}
        className="w-full h-48 object-cover"
      />

      <div className="p-4">

        <h3 className="font-bold text-lg">
          {product.name}
        </h3>

        <p className="text-green-700 font-bold text-xl mt-2">
          ${Number(product.price).toFixed(2)}
        </p>

        <p className="text-gray-500 text-sm mt-1">
          Stock: {product.stock}
        </p>

        <div className="flex gap-2 mt-4">

          <button
            onClick={() => onView(product)}
            className="flex-1 border border-green-700 text-green-700 py-2 rounded-lg hover:bg-green-50"
          >
            View
          </button>

          <button
            onClick={() => onAddToCart(product)}
            disabled={product.stock <= 0}
            className="flex-1 bg-green-700 text-white py-2 rounded-lg hover:bg-green-800 disabled:bg-gray-400"
          >
            Add to Cart
          </button>

        </div>
      </div>
    </div>
  )
}

export default ProductCard
