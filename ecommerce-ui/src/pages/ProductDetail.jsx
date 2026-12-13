
function ProductDetail({ product, setPage, addToCart }) {

  if (!product) {
    return <p className="p-8">Product not found</p>
  }

  return (
    <div className="max-w-5xl mx-auto p-6">

      <button
        onClick={() => setPage("home")}
        className="text-green-700 mb-6"
      >
        ← Back to Products
      </button>

      <div className="grid md:grid-cols-2 gap-10 bg-white rounded-2xl p-6 shadow-sm">

        <img
          src={product.image || "https://placehold.co/500x400"}
          alt={product.name}
          className="w-full h-80 object-cover rounded-xl"
        />

        <div className="flex flex-col justify-center">

          <h1 className="text-3xl font-bold">
            {product.name}
          </h1>

          <p className="text-gray-500 mt-3">
            {product.description || "Quality product"}
          </p>

          <h2 className="text-3xl font-bold text-green-700 mt-5">
            ${Number(product.price).toFixed(2)}
          </h2>

          <p className="mt-4 text-gray-600">
            Available Stock: {product.stock}
          </p>

          <button
            disabled={product.stock <= 0}
            onClick={() => {
              addToCart(product)
              setPage("checkout")
            }}
            className="bg-green-700 text-white py-3 rounded-xl mt-6 disabled:bg-gray-400"
          >
            Add to Cart & Checkout
          </button>

        </div>

      </div>
    </div>
  )
}

export default ProductDetail
