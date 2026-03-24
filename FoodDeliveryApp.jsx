import {
  useState, useEffect, useCallback, useMemo,
  createContext, useContext, useReducer
} from "react";

// ════════════════════════════════════════════════════════════════
//  SECTION 1 — CUSTOM ROUTER  (simulates React Router DOM)
//  Concepts: BrowserRouter, Routes, Route, Link, useNavigate,
//            useParams, useLocation
// ════════════════════════════════════════════════════════════════
const RouterContext = createContext(null);

function Router({ children }) {
  const [route, setRoute] = useState({ path: "/", params: {} });
  const navigate = useCallback((path) => {
    setRoute((prev) => {
      const params = {};
      if (path.startsWith("/order/")) {
        params.id = path.replace("/order/", "");
      }
      return { path, params };
    });
  }, []);
  return (
    <RouterContext.Provider value={{ route, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

function useNavigate() { return useContext(RouterContext).navigate; }
function useParams()   { return useContext(RouterContext).route.params; }
function useLocation() { const { route } = useContext(RouterContext); return { pathname: route.path }; }

function Link({ to, children, style = {}, className }) {
  const navigate = useNavigate();
  return (
    <span onClick={() => navigate(to)} style={{ cursor: "pointer", ...style }} className={className}>
      {children}
    </span>
  );
}

// ════════════════════════════════════════════════════════════════
//  SECTION 2 — REDUX STORE  (useReducer as Redux)
//  Concepts: createStore, action, reducer, dispatch,
//            useSelector, useDispatch, Provider
// ════════════════════════════════════════════════════════════════
const initialState = {
  cart:   [],      // [{ id, name, emoji, price, category, qty }]
  orders: [],      // [{ id, items, total, date, status }]
  toast:  null,    // notification message
};

function rootReducer(state, action) {
  switch (action.type) {
    case "ADD_TO_CART": {
      const exists = state.cart.find((i) => i.id === action.payload.id);
      if (exists) {
        return {
          ...state,
          cart: state.cart.map((i) =>
            i.id === action.payload.id ? { ...i, qty: i.qty + 1 } : i
          ),
          toast: `${action.payload.name} qty updated`,
        };
      }
      return {
        ...state,
        cart: [...state.cart, { ...action.payload, qty: 1 }],
        toast: `${action.payload.name} added!`,
      };
    }
    case "REMOVE_FROM_CART":
      return {
        ...state,
        cart: state.cart.filter((i) => i.id !== action.payload),
        toast: "Item removed",
      };
    case "UPDATE_QTY":
      if (action.payload.qty <= 0) {
        return { ...state, cart: state.cart.filter((i) => i.id !== action.payload.id) };
      }
      return {
        ...state,
        cart: state.cart.map((i) =>
          i.id === action.payload.id ? { ...i, qty: action.payload.qty } : i
        ),
      };
    case "PLACE_ORDER": {
      const order = {
        id: `ORD-${String(Date.now()).slice(-6)}`,
        items: [...state.cart],
        total: state.cart.reduce((s, i) => s + i.price * i.qty, 0),
        date: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
        status: "Confirmed",
      };
      return { cart: [], orders: [order, ...state.orders], toast: "Order placed!" };
    }
    case "CLEAR_TOAST":
      return { ...state, toast: null };
    default:
      return state;
  }
}

const StoreContext = createContext(null);
function useSelector(fn) { return fn(useContext(StoreContext).state); }
function useDispatch()    { return useContext(StoreContext).dispatch; }

// ════════════════════════════════════════════════════════════════
//  SECTION 3 — CUSTOM HOOKS
//  Concepts: useState, useEffect, useMemo, useCallback
// ════════════════════════════════════════════════════════════════

/** useCart — wraps all cart-related Redux operations */
function useCart() {
  const cart    = useSelector((s) => s.cart);
  const dispatch = useDispatch();
  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.qty, 0), [cart]);
  const cartTotal = useMemo(() => cart.reduce((s, i) => s + i.price * i.qty, 0), [cart]);
  const addToCart     = useCallback((item) => dispatch({ type: "ADD_TO_CART", payload: item }), [dispatch]);
  const removeFromCart = useCallback((id)  => dispatch({ type: "REMOVE_FROM_CART", payload: id }), [dispatch]);
  const updateQty     = useCallback((id, qty) => dispatch({ type: "UPDATE_QTY", payload: { id, qty } }), [dispatch]);
  const placeOrder    = useCallback(() => dispatch({ type: "PLACE_ORDER" }), [dispatch]);
  return { cart, cartCount, cartTotal, addToCart, removeFromCart, updateQty, placeOrder };
}

/** useMenuFilter — search + category filter logic */
function useMenuFilter(items) {
  const [query, setQuery]       = useState("");
  const [category, setCategory] = useState("All");
  const filtered = useMemo(() =>
    items.filter((item) => {
      const matchQ   = item.name.toLowerCase().includes(query.toLowerCase());
      const matchCat = category === "All" || item.category === category;
      return matchQ && matchCat;
    }),
    [items, query, category]
  );
  return { query, setQuery, category, setCategory, filtered };
}

// ════════════════════════════════════════════════════════════════
//  SECTION 4 — STATIC DATA
// ════════════════════════════════════════════════════════════════
const MENU = [
  { id:1,  name:"Butter Chicken",    category:"Indian",   price:280, emoji:"🍛", rating:4.8, time:"25 min", veg:false },
  { id:2,  name:"Paneer Tikka",      category:"Indian",   price:240, emoji:"🧆", rating:4.6, time:"20 min", veg:true  },
  { id:3,  name:"Biryani",           category:"Indian",   price:300, emoji:"🍚", rating:4.9, time:"40 min", veg:false },
  { id:4,  name:"Margherita Pizza",  category:"Pizza",    price:320, emoji:"🍕", rating:4.7, time:"30 min", veg:true  },
  { id:5,  name:"BBQ Chicken Pizza", category:"Pizza",    price:380, emoji:"🍕", rating:4.9, time:"35 min", veg:false },
  { id:6,  name:"Classic Burger",    category:"Burgers",  price:180, emoji:"🍔", rating:4.5, time:"15 min", veg:false },
  { id:7,  name:"Veggie Burger",     category:"Burgers",  price:160, emoji:"🍔", rating:4.3, time:"15 min", veg:true  },
  { id:8,  name:"Pasta Arrabiata",   category:"Italian",  price:260, emoji:"🍝", rating:4.4, time:"25 min", veg:true  },
  { id:9,  name:"Mango Lassi",       category:"Drinks",   price:90,  emoji:"🥭", rating:4.7, time:"5 min",  veg:true  },
  { id:10, name:"Cold Coffee",       category:"Drinks",   price:120, emoji:"☕", rating:4.6, time:"5 min",  veg:true  },
  { id:11, name:"Chicken Shawarma",  category:"Snacks",   price:150, emoji:"🌯", rating:4.5, time:"10 min", veg:false },
  { id:12, name:"Spring Rolls",      category:"Snacks",   price:140, emoji:"🥢", rating:4.3, time:"15 min", veg:true  },
];
const CATEGORIES = ["All","Indian","Pizza","Burgers","Italian","Drinks","Snacks"];

// ════════════════════════════════════════════════════════════════
//  SECTION 5 — SHARED UI
// ════════════════════════════════════════════════════════════════
function Toast() {
  const toast    = useSelector((s) => s.toast);
  const dispatch = useDispatch();
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => dispatch({ type: "CLEAR_TOAST" }), 2200);
    return () => clearTimeout(t);
  }, [toast, dispatch]);
  if (!toast) return null;
  return (
    <div style={{
      position:"fixed", bottom:20, right:20, zIndex:999,
      background:"var(--color-background-success)",
      color:"var(--color-text-success)",
      border:"0.5px solid var(--color-border-success)",
      borderRadius:"var(--border-radius-md)",
      padding:"10px 18px", fontSize:14, fontWeight:500,
    }}>
      ✓ {toast}
    </div>
  );
}

function Navbar() {
  const { cartCount } = useCart();
  const { pathname }  = useLocation();
  const navigate      = useNavigate();
  const links = [
    { label:"Menu",   path:"/"       },
    { label:"Orders", path:"/orders" },
  ];
  return (
    <nav style={{
      position:"sticky", top:0, zIndex:100,
      background:"var(--color-background-primary)",
      borderBottom:"0.5px solid var(--color-border-tertiary)",
      padding:"0 24px", display:"flex",
      alignItems:"center", justifyContent:"space-between", height:56,
    }}>
      <span
        onClick={() => navigate("/")}
        style={{ fontSize:17, fontWeight:500, cursor:"pointer",
                 color:"var(--color-text-primary)" }}
      >
        🍔 FoodRush
      </span>
      <div style={{ display:"flex", gap:8, alignItems:"center" }}>
        {links.map(({ label, path }) => (
          <button key={path} onClick={() => navigate(path)} style={{
            background: pathname === path
              ? "var(--color-background-secondary)"
              : "transparent",
            border:"0.5px solid " + (pathname === path
              ? "var(--color-border-secondary)"
              : "transparent"),
            color: pathname === path
              ? "var(--color-text-primary)"
              : "var(--color-text-secondary)",
            padding:"6px 14px", borderRadius:"var(--border-radius-md)",
            fontSize:14, fontWeight:500, cursor:"pointer",
          }}>
            {label}
          </button>
        ))}
        <button onClick={() => navigate("/cart")} style={{
          background: cartCount > 0
            ? "var(--color-background-warning)"
            : "var(--color-background-secondary)",
          border: "0.5px solid " + (cartCount > 0
            ? "var(--color-border-warning)"
            : "var(--color-border-secondary)"),
          color: cartCount > 0
            ? "var(--color-text-warning)"
            : "var(--color-text-secondary)",
          padding:"6px 16px", borderRadius:"var(--border-radius-md)",
          fontSize:14, fontWeight:500, cursor:"pointer",
          display:"flex", alignItems:"center", gap:6,
        }}>
          🛒 Cart
          {cartCount > 0 && (
            <span style={{
              background:"var(--color-text-warning)",
              color:"var(--color-background-primary)",
              borderRadius:999, padding:"1px 7px", fontSize:12, fontWeight:500,
            }}>{cartCount}</span>
          )}
        </button>
      </div>
    </nav>
  );
}

// ════════════════════════════════════════════════════════════════
//  SECTION 6 — FOOD CARD (Props + State + useCart hook)
// ════════════════════════════════════════════════════════════════
function FoodCard({ food }) {          // ← Props: food object
  const { cart, addToCart, updateQty } = useCart();
  const cartItem = cart.find((i) => i.id === food.id);
  return (
    <div style={{
      background:"var(--color-background-primary)",
      border:"0.5px solid var(--color-border-tertiary)",
      borderRadius:"var(--border-radius-lg)",
      overflow:"hidden", display:"flex", flexDirection:"column",
    }}>
      <div style={{
        background:"var(--color-background-secondary)",
        padding:"24px 0", textAlign:"center", fontSize:42,
        position:"relative",
      }}>
        {food.emoji}
        <span style={{
          position:"absolute", top:8, right:10,
          background: food.veg
            ? "var(--color-background-success)"
            : "var(--color-background-danger)",
          color: food.veg
            ? "var(--color-text-success)"
            : "var(--color-text-danger)",
          border:"0.5px solid " + (food.veg
            ? "var(--color-border-success)"
            : "var(--color-border-danger)"),
          borderRadius:"var(--border-radius-md)",
          fontSize:10, fontWeight:500, padding:"2px 7px",
        }}>
          {food.veg ? "VEG" : "NON-VEG"}
        </span>
      </div>
      <div style={{ padding:"14px 16px", flex:1, display:"flex", flexDirection:"column", gap:6 }}>
        <span style={{ fontSize:11, color:"var(--color-text-tertiary)", textTransform:"uppercase", letterSpacing:"0.6px" }}>
          {food.category}
        </span>
        <p style={{ margin:0, fontWeight:500, fontSize:15, color:"var(--color-text-primary)" }}>{food.name}</p>
        <div style={{ display:"flex", gap:12, fontSize:12, color:"var(--color-text-secondary)" }}>
          <span>⭐ {food.rating}</span>
          <span>⏱ {food.time}</span>
        </div>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginTop:"auto", paddingTop:8 }}>
          <span style={{ fontWeight:500, fontSize:16, color:"var(--color-text-primary)" }}>₹{food.price}</span>
          {!cartItem ? (
            <button
              onClick={() => addToCart(food)}
              style={{
                background:"var(--color-background-secondary)",
                border:"0.5px solid var(--color-border-secondary)",
                color:"var(--color-text-primary)",
                padding:"6px 14px", borderRadius:"var(--border-radius-md)",
                fontSize:13, fontWeight:500, cursor:"pointer",
              }}
            >
              + Add
            </button>
          ) : (
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <button onClick={() => updateQty(food.id, cartItem.qty - 1)} style={qtyBtnStyle}>−</button>
              <span style={{ fontWeight:500, minWidth:16, textAlign:"center", fontSize:14 }}>{cartItem.qty}</span>
              <button onClick={() => updateQty(food.id, cartItem.qty + 1)} style={qtyBtnStyle}>+</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
const qtyBtnStyle = {
  background:"var(--color-background-secondary)",
  border:"0.5px solid var(--color-border-secondary)",
  color:"var(--color-text-primary)",
  width:28, height:28, borderRadius:"var(--border-radius-md)",
  cursor:"pointer", fontWeight:500, fontSize:16,
  display:"flex", alignItems:"center", justifyContent:"center",
};

// ════════════════════════════════════════════════════════════════
//  SECTION 7 — PAGES  (Routing targets)
// ════════════════════════════════════════════════════════════════

/** Route: "/" — Home / Menu */
function HomePage() {
  const { query, setQuery, category, setCategory, filtered } = useMenuFilter(MENU);
  return (
    <div style={{ minHeight:"100vh", background:"var(--color-background-tertiary)" }}>
      {/* Banner */}
      <div style={{
        background:"var(--color-background-primary)",
        borderBottom:"0.5px solid var(--color-border-tertiary)",
        padding:"32px 24px",
      }}>
        <p style={{ margin:"0 0 4px 0", fontSize:12, color:"var(--color-text-tertiary)", textTransform:"uppercase", letterSpacing:"1px" }}>
          Delivering in 30 minutes
        </p>
        <h1 style={{ margin:"0 0 16px 0", fontSize:"clamp(24px,4vw,40px)", fontWeight:500, color:"var(--color-text-primary)" }}>
          What would you like today?
        </h1>
        <div style={{ maxWidth:480, position:"relative" }}>
          <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", fontSize:16 }}>🔍</span>
          <input
            type="text"
            placeholder="Search food..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              width:"100%", padding:"10px 12px 10px 40px",
              border:"0.5px solid var(--color-border-secondary)",
              borderRadius:"var(--border-radius-md)",
              fontSize:14, background:"var(--color-background-secondary)",
              color:"var(--color-text-primary)", boxSizing:"border-box",
            }}
          />
        </div>
      </div>

      <div style={{ maxWidth:1100, margin:"0 auto", padding:"24px" }}>
        {/* Category Pills */}
        <div style={{ display:"flex", gap:8, marginBottom:24, flexWrap:"wrap" }}>
          {CATEGORIES.map((cat) => (
            <button key={cat} onClick={() => setCategory(cat)} style={{
              padding:"6px 16px", borderRadius:999,
              border:"0.5px solid " + (category === cat
                ? "var(--color-border-primary)"
                : "var(--color-border-tertiary)"),
              background: category === cat
                ? "var(--color-background-secondary)"
                : "transparent",
              color: category === cat
                ? "var(--color-text-primary)"
                : "var(--color-text-secondary)",
              fontSize:13, fontWeight:500, cursor:"pointer",
            }}>{cat}</button>
          ))}
        </div>

        <p style={{ fontSize:12, color:"var(--color-text-tertiary)", marginBottom:16 }}>
          {filtered.length} items
        </p>

        {/* Food Grid */}
        <div style={{
          display:"grid",
          gridTemplateColumns:"repeat(auto-fill, minmax(220px, 1fr))",
          gap:16,
        }}>
          {filtered.map((food) => <FoodCard key={food.id} food={food} />)}
        </div>

        {filtered.length === 0 && (
          <div style={{ textAlign:"center", padding:"60px 0", color:"var(--color-text-tertiary)" }}>
            <div style={{ fontSize:40, marginBottom:12 }}>🍽️</div>
            <p style={{ margin:0 }}>No items found. Try a different search.</p>
          </div>
        )}
      </div>
    </div>
  );
}

/** Route: "/cart" — Cart Page */
function CartPage() {
  const { cart, cartTotal, removeFromCart, updateQty, placeOrder } = useCart();
  const navigate = useNavigate();
  const [placed, setPlaced] = useState(false);

  const deliveryFee = 40;
  const taxes       = Math.round(cartTotal * 0.05);
  const grandTotal  = cartTotal + deliveryFee + taxes;

  const handlePlaceOrder = () => {
    placeOrder();
    setPlaced(true);
    setTimeout(() => navigate("/orders"), 1800);
  };

  if (placed) return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:16, background:"var(--color-background-tertiary)" }}>
      <div style={{ fontSize:52 }}>🎉</div>
      <p style={{ fontWeight:500, fontSize:20, color:"var(--color-text-primary)", margin:0 }}>Order Placed!</p>
      <p style={{ color:"var(--color-text-secondary)", margin:0, fontSize:14 }}>Redirecting to your orders…</p>
    </div>
  );

  if (cart.length === 0) return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:16, background:"var(--color-background-tertiary)" }}>
      <div style={{ fontSize:52 }}>🛒</div>
      <p style={{ fontWeight:500, fontSize:20, color:"var(--color-text-primary)", margin:0 }}>Your cart is empty</p>
      <button onClick={() => navigate("/")} style={primaryBtn}>Browse Menu</button>
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", background:"var(--color-background-tertiary)", padding:"32px 24px" }}>
      <div style={{ maxWidth:720, margin:"0 auto" }}>
        <h1 style={{ fontWeight:500, fontSize:28, color:"var(--color-text-primary)", marginBottom:24 }}>Your Cart</h1>

        {/* Cart Items */}
        <div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:24 }}>
          {cart.map((item) => (
            <div key={item.id} style={{
              background:"var(--color-background-primary)",
              border:"0.5px solid var(--color-border-tertiary)",
              borderRadius:"var(--border-radius-lg)",
              padding:"14px 18px", display:"flex", alignItems:"center", gap:14,
            }}>
              <span style={{ fontSize:32 }}>{item.emoji}</span>
              <div style={{ flex:1 }}>
                <p style={{ margin:"0 0 2px 0", fontWeight:500, fontSize:15, color:"var(--color-text-primary)" }}>{item.name}</p>
                <p style={{ margin:0, fontSize:13, color:"var(--color-text-secondary)" }}>₹{item.price}</p>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <button onClick={() => updateQty(item.id, item.qty - 1)} style={qtyBtnStyle}>−</button>
                <span style={{ fontWeight:500, minWidth:16, textAlign:"center" }}>{item.qty}</span>
                <button onClick={() => updateQty(item.id, item.qty + 1)} style={qtyBtnStyle}>+</button>
              </div>
              <span style={{ fontWeight:500, minWidth:60, textAlign:"right", color:"var(--color-text-primary)" }}>
                ₹{item.price * item.qty}
              </span>
              <button onClick={() => removeFromCart(item.id)} style={{
                background:"transparent", border:"none",
                color:"var(--color-text-tertiary)", cursor:"pointer", fontSize:16, padding:4,
              }}>✕</button>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div style={{
          background:"var(--color-background-primary)",
          border:"0.5px solid var(--color-border-tertiary)",
          borderRadius:"var(--border-radius-lg)", padding:24,
        }}>
          <h2 style={{ margin:"0 0 18px 0", fontWeight:500, fontSize:18, color:"var(--color-text-primary)" }}>Order Summary</h2>
          {[
            { label:"Subtotal",    val: cartTotal },
            { label:"Delivery",    val: deliveryFee },
            { label:"Taxes (5%)", val: taxes },
          ].map(({ label, val }) => (
            <div key={label} style={{ display:"flex", justifyContent:"space-between", marginBottom:10, fontSize:14, color:"var(--color-text-secondary)" }}>
              <span>{label}</span><span>₹{val}</span>
            </div>
          ))}
          <div style={{ height:"0.5px", background:"var(--color-border-tertiary)", margin:"14px 0" }} />
          <div style={{ display:"flex", justifyContent:"space-between", fontWeight:500, fontSize:17, color:"var(--color-text-primary)", marginBottom:20 }}>
            <span>Total</span><span>₹{grandTotal}</span>
          </div>
          <button onClick={handlePlaceOrder} style={{ ...primaryBtn, width:"100%", padding:14, fontSize:16 }}>
            Place Order · ₹{grandTotal}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Route: "/orders" — Order History (list of past orders) */
function OrdersPage() {
  const orders   = useSelector((s) => s.orders);
  const navigate = useNavigate();

  if (orders.length === 0) return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:16, background:"var(--color-background-tertiary)" }}>
      <div style={{ fontSize:52 }}>📦</div>
      <p style={{ fontWeight:500, fontSize:20, color:"var(--color-text-primary)", margin:0 }}>No orders yet</p>
      <button onClick={() => navigate("/")} style={primaryBtn}>Start Ordering</button>
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", background:"var(--color-background-tertiary)", padding:"32px 24px" }}>
      <div style={{ maxWidth:700, margin:"0 auto" }}>
        <h1 style={{ fontWeight:500, fontSize:28, color:"var(--color-text-primary)", marginBottom:24 }}>Your Orders</h1>
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          {orders.map((order) => (
            <div
              key={order.id}
              onClick={() => navigate(`/order/${order.id}`)}
              style={{
                background:"var(--color-background-primary)",
                border:"0.5px solid var(--color-border-tertiary)",
                borderRadius:"var(--border-radius-lg)", padding:"18px 20px",
                cursor:"pointer",
              }}
            >
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 }}>
                <div>
                  <p style={{ margin:"0 0 2px 0", fontSize:13, fontWeight:500, color:"var(--color-text-primary)" }}>{order.id}</p>
                  <p style={{ margin:0, fontSize:12, color:"var(--color-text-tertiary)" }}>{order.date}</p>
                </div>
                <span style={{
                  background:"var(--color-background-success)",
                  color:"var(--color-text-success)",
                  border:"0.5px solid var(--color-border-success)",
                  borderRadius:"var(--border-radius-md)",
                  fontSize:12, fontWeight:500, padding:"3px 10px",
                }}>
                  {order.status}
                </span>
              </div>
              <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:10 }}>
                {order.items.map((item) => (
                  <span key={item.id} style={{
                    background:"var(--color-background-secondary)",
                    border:"0.5px solid var(--color-border-tertiary)",
                    borderRadius:"var(--border-radius-md)",
                    fontSize:12, padding:"3px 8px", color:"var(--color-text-secondary)",
                  }}>
                    {item.emoji} {item.name} ×{item.qty}
                  </span>
                ))}
              </div>
              <div style={{ display:"flex", justifyContent:"space-between", fontSize:14, color:"var(--color-text-secondary)" }}>
                <span>{order.items.reduce((s, i) => s + i.qty, 0)} items · Tap to view details</span>
                <span style={{ fontWeight:500, color:"var(--color-text-primary)" }}>₹{order.total}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Route: "/order/:id" — Order Detail (demonstrates useParams) */
function OrderDetailPage() {
  const { id }   = useParams();              // ← useParams hook (path parameter)
  const orders   = useSelector((s) => s.orders);
  const navigate = useNavigate();
  const order    = orders.find((o) => String(o.id) === id);

  if (!order) return (
    <div style={{ minHeight:"100vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:16, background:"var(--color-background-tertiary)" }}>
      <div style={{ fontSize:48 }}>❓</div>
      <p style={{ fontWeight:500, color:"var(--color-text-primary)" }}>Order not found</p>
      <button onClick={() => navigate("/orders")} style={primaryBtn}>View All Orders</button>
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", background:"var(--color-background-tertiary)", padding:"32px 24px" }}>
      <div style={{ maxWidth:560, margin:"0 auto" }}>
        <button onClick={() => navigate("/orders")} style={{
          background:"transparent", border:"none", cursor:"pointer",
          color:"var(--color-text-secondary)", fontSize:14, marginBottom:20,
          display:"flex", alignItems:"center", gap:6, padding:0,
        }}>← Back to Orders</button>

        <div style={{
          background:"var(--color-background-primary)",
          border:"0.5px solid var(--color-border-tertiary)",
          borderRadius:"var(--border-radius-lg)", padding:28,
        }}>
          <div style={{ textAlign:"center", marginBottom:24 }}>
            <div style={{ fontSize:44, marginBottom:10 }}>✅</div>
            <span style={{
              background:"var(--color-background-success)",
              color:"var(--color-text-success)",
              border:"0.5px solid var(--color-border-success)",
              borderRadius:"var(--border-radius-md)",
              fontSize:12, fontWeight:500, padding:"4px 12px",
            }}>{order.status}</span>
            <p style={{ fontWeight:500, fontSize:18, color:"var(--color-text-primary)", margin:"14px 0 2px 0" }}>Order Details</p>
            <p style={{ margin:0, fontSize:12, color:"var(--color-text-tertiary)" }}>{order.id} · {order.date}</p>
          </div>

          {order.items.map((item) => (
            <div key={item.id} style={{
              display:"flex", alignItems:"center", gap:14, padding:"12px 0",
              borderBottom:"0.5px solid var(--color-border-tertiary)",
            }}>
              <span style={{ fontSize:26 }}>{item.emoji}</span>
              <div style={{ flex:1 }}>
                <p style={{ margin:"0 0 2px 0", fontWeight:500, fontSize:14, color:"var(--color-text-primary)" }}>{item.name}</p>
                <p style={{ margin:0, fontSize:12, color:"var(--color-text-secondary)" }}>₹{item.price} × {item.qty}</p>
              </div>
              <span style={{ fontWeight:500, color:"var(--color-text-primary)" }}>₹{item.price * item.qty}</span>
            </div>
          ))}

          <div style={{ marginTop:18, paddingTop:16, borderTop:"0.5px solid var(--color-border-tertiary)" }}>
            <div style={{ display:"flex", justifyContent:"space-between", fontWeight:500, fontSize:16, color:"var(--color-text-primary)" }}>
              <span>Total Paid</span>
              <span>₹{order.total}</span>
            </div>
          </div>

          <button onClick={() => navigate("/")} style={{ ...primaryBtn, width:"100%", marginTop:20 }}>
            Order More Food 🍽️
          </button>
        </div>
      </div>
    </div>
  );
}

// Shared button style
const primaryBtn = {
  background:"var(--color-background-secondary)",
  border:"0.5px solid var(--color-border-secondary)",
  color:"var(--color-text-primary)",
  padding:"10px 24px", borderRadius:"var(--border-radius-md)",
  fontSize:14, fontWeight:500, cursor:"pointer",
};

// ════════════════════════════════════════════════════════════════
//  SECTION 8 — ROOT APP  (Provider + Router + Routes)
// ════════════════════════════════════════════════════════════════
function AppContent() {
  const { route } = useContext(RouterContext);
  const path      = route.path;
  return (
    <div style={{ fontFamily:"var(--font-sans)", minHeight:"100vh" }}>
      <Navbar />
      <Toast />
      {path === "/"               && <HomePage />}
      {path === "/cart"           && <CartPage />}
      {path === "/orders"         && <OrdersPage />}
      {path.startsWith("/order/") && <OrderDetailPage />}
    </div>
  );
}

export default function App() {
  const [state, dispatch] = useReducer(rootReducer, initialState);
  return (
    <StoreContext.Provider value={{ state, dispatch }}>
      <Router>
        <AppContent />
      </Router>
    </StoreContext.Provider>
  );
}
