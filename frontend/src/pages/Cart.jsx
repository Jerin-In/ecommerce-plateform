import {useCart} from "../context/CartContext";

function Cart({onContinueShopping}){
    const {
        cart,
        subtotal,
        increaseQuantity,
        decreaseQuantity,
        removeQuantity,

    }=useCart();
    return (
        <main className="cart-page">
            <h1>Shopping Cart</h1>
            {cart.length === 0 ? (
                <div className="empty-cart">
                    <h2>Your cart is empty</h2>
                    <p>Add some products to get started.</p>

                    <button onClick={onContinueShopping}>
                        Continue Shopping
                    </button>
                </div>
            ) : (
                <>
                <div className="cart-items">
                    {cart.map((item) => (
                        <article className="cart-item" key={item.id}>
                            <img
                            src={item.image}
                            alt={item.name}
                            />
                            
                            <div className="cart-item-info">
                                <h3>{item.name}</h3>


                                <p>
                                  ₹{item.price.toLocaleString("en-IN")}  
                                </p>
                            <div className="quantity-controls">
                                <button onClick={() => decreaseQuantity(item.id)}>
                                -
                                </button>
                                <span>{item.quantity}</span>
                                <button onClick={()=>removeProduct(item.id)}>
                                    Remove
                                </button>
                            </div>
                            <strong>
                                ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                            </strong>
                        </article>
                    ))}
                </div>
                <div className="cart-summary">
                    <h2>Order Summary</h2>
                    <p>
                        Subtotal: 
                        <strong>₹{subtotal.toLocaleString("en-IN")}</strong>
                    </p>
                    <p>Shipping: Calculated at checkout</p>
                    <h3>
                        Total: ₹{subtotal.toLocaleString("en-IN")}
                    </h3>
                    <button className="checkout-button">
                        Proceed to Checkout
                    </button>
                    </div>
                    </>
                )}
            </main>
        );
    }
export default Cart;