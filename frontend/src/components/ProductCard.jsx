function ProductCard({product, onAddToCart}){
    return (
        <article className="product-card">
            <div className="product-image">
                <img className="product-photo" 
                src={product.image}
                alt={product.name}
                loading="lazy"
                />
            </div>
            <div className="product-info">
                <span className="product-category">
                    {product.category}
                </span>
                <h3>{product.name}</h3>
                <span className="rating">
                    ★ {product.rating}
                </span>
                <div className="price-row">
                    <strong>₹{product.price.toLocaleString("en-IN")}</strong>
                    <del>₹{product.oldPrice.toLocaleString("en-IN")}</del>
                </div>
                <button className="add-button" onClick={()=>onAddToCart(product)}>
                    + ADD TO CART
                </button>
            </div>
        </article>
    )
}

export default ProductCard;