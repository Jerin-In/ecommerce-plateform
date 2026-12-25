import { useState } from "react";
import "./App.css";


const  products = [
  {id: 1, name: "Wireless Headphones", category: "Electronics", price: 2499, oldPrice: 3999, image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600", rating:4.8},
  {id: 2, name: "Smart Watch", category: "Electronics", price: 1899, oldPrice: 2999, image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600", rating: 4.6},
  {id: 3, name: "Running Shoes", category: "Fashion", price: 1599, oldPrice: 2499, image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600", rating:4.4},
  {id: 4, name: "Travel Backpack", category: "Fashion", price: 999, oldPrice: 1499, image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600", rating:4.4},
  {id: 5, name: "Coffee Maker", category: "Home", price: 3299, oldPrice:  4499, image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600", rating: 4.3},
  {id: 6, name: "Desk Lamp", category: "Home", price: 799, oldPrice: 1199, image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600", rating: 4.3},
  {id: 7, name: "Gaming Controller", category: "Electronics", price: 2199, oldPrice: 2999, image: "https://images.unsplash.com/photo-1592840496694-26d035b52b48?w=600", rating: 4.8},
  {id: 8, name: "Skincare Set", category: "Beauty", price: 1299, oldPrice: 1799, image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=600", rating: 4.5},
];


function  App(){

  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);



  function addToCart(product){
    setCart(current => {
      const existing = current.find(
        item => item.id === product.id
    );
  
      if(existing){
        return current.map(
          item => item.id === product.id ? {...item, quantity: item.quantity + 1}:item 
        );
      }
      return [...current, {...product, quantity: 1}];
    });
  }


  function increaseQuantity(id){
    setCart(current => current.map(item => item.id === id?{...item, quantity: item.quantity+1}:item
  )
); 
}

function decreaseQuantity(id){
  setCart(current => current.map(item => item.id === id ? {...item, quantity: item.quantity -1}:item
  ).filter(item=>item.quantity > 0)
);
}


function removeProduct(id){
  setCart(current => current.filter(item => item.id !== id)
);
}
const cartCount = cart.reduce((total, item)=> total +  item.quantity, 0);
const subtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);



return (
  <div className="app">
    <header className="navbar">
      <h2>MarketHub</h2>

      <button className="cart-button" onClick={()=>setShowCart(!showCart)}>
        Cart ({cartCount})
      </button>
    </header>
    <main>
      {!showCart ? (
        <section className="products-section">
          <h2>Featured Products</h2>
          <div className="product-grid">
            {products.map(product=>(
              <article className="product-card" key={product.id}>
                <div className="product-image">
                  <img className="product-photo" src={product.image} alt={product.name} loading="lazy"/>
          </div>
          <div className="product-info">
            <span className="product-category">
              {product.category}
            </span>
            <h3>{product.name}</h3>
            <span className="rating">
              ★{product.rating}
            </span>



            <div className="price-low">
              <strong> {product.price} </strong>
              <del> {product.oldPrice} </del>
            </div>
            <button className="add-button" onClick={()=>addToCart(product)}>
               + ADD TO CART
            </button>
            </div>
            </article>
            ))}
            </div>
            </section>
      ) : (
        <section className="cart-page">
          <h2>Shopping Cart</h2>
          {cart.length === 0 ? ( <p>Your cart is empty.</p> ) : ( cart.map(item=>(
            <div className="cart-item" key={item.id}>
              <img src={item.image} alt={item.name}/>
              <div>
                <h3>{item.name}</h3>
                <p>{item.price}</p>
                <button onClick={()=>decreaseQuantity(item.id)}>
                  -
                </button>
                <span>{item.quantity}</span>
                <button onClick={()=>increaseQuantity(item.id)}>
                  +
                </button>
                <button onClick={()=>removeProduct(item.id)}>
                  Remove
                </button>
              </div>
            </div>
          ))
          )}
          <h2>
            Subtotal: ₹{subtotal.toLocaleString("en-IN")}
          </h2>
          <button onClick={()=>setShowCart(false)}>
            Continue Shopping
          </button>
        </section>
            )}
            </main>
          </div>    
);


}



export default App;