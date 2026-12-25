import products from "../data/products";

import ProductCard from "../components/ProductCard";

function Home({onAddToCart}){
    return (
        <main className="home-page">
            <section className="hero-section">
                <h1>Welcome to MarketHub</h1>
                <p>Discover amazing products at great price.</p>
            </section>
            <section className="products-heading">
                <div className="section-heading">
                    <h2>Featured Products</h2>
                    <p>Explore our latest collection</p>
                </div>

                <div className="product-grid">
                    {products.map((product) => (
                        <ProductCard
                        key={product.id}
                        product={product}
                        onAddToCart={onAddToCart}
                        />
                    )
                )
            }
                </div>
            </section>
            
        </main>
    );
}


export default Home;