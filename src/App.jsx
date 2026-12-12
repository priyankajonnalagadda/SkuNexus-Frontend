import React, { useEffect, useMemo, useState } from 'react';
import { ShoppingBag, Search, UserRound, Package, LayoutDashboard, LogOut, Plus, Minus, Trash2, ArrowRight, ShieldCheck, Menu, X, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';

const API = (import.meta.env.VITE_API_URL || 'https://skunexus-ecommerce-backend.vercel.app').replace(/\/$/, '');
const money = v => `₹${Number(v || 0).toLocaleString('en-IN')}`;
const getToken = () => localStorage.getItem('skunexus_token') || '';
async function request(path, options={}) {
  const headers = {'Content-Type':'application/json', ...(options.headers||{})};
  if (getToken()) headers.Authorization = `Bearer ${getToken()}`;
  const res = await fetch(`${API}${path}`, {...options, headers});
  const data = await res.json().catch(()=>({message:'Unexpected server response'}));
  if (!res.ok || data.success === false) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}
export default function App(){
  const [products,setProducts]=useState([]), [cart,setCart]=useState(null), [orders,setOrders]=useState([]);
  const [user,setUser]=useState(()=>{try{return JSON.parse(localStorage.getItem('skunexus_user')||'null')}catch{return null}});
  const [token,setToken]=useState(getToken()), [page,setPage]=useState('shop'), [query,setQuery]=useState('');
  const [busy,setBusy]=useState(false), [notice,setNotice]=useState(''), [error,setError]=useState('');
  const [authOpen,setAuthOpen]=useState(false), [authMode,setAuthMode]=useState('login'), [mobileOpen,setMobileOpen]=useState(false);
  const [auth,setAuth]=useState({name:'',email:'',password:''}), [shipping,setShipping]=useState('Hyderabad, Telangana, India');
  const [checkoutResult,setCheckoutResult]=useState(null);
  const [adding,setAdding]=useState('');
  const flash=(msg, bad=false)=>{setNotice(bad?'':msg);setError(bad?msg:'');setTimeout(()=>{setNotice('');setError('')},5000)};
  async function loadProducts(){try{const d=await request('/api/v1/products');setProducts(d.data||[])}catch(e){flash(e.message,true)}}
  async function loadPrivate(){
    if(!getToken())return;
    try{const [c,o]=await Promise.all([request('/api/v1/cart'),request('/api/v1/orders')]);setCart(c.data||c);setOrders(o.data||[])}catch(e){setCart(null); if(/token|unauthor|forbidden/i.test(e.message)){localStorage.removeItem('skunexus_token');localStorage.removeItem('skunexus_user');setToken('');setUser(null)}}
  }
  useEffect(()=>{loadProducts();},[]);
  useEffect(()=>{if(token)loadPrivate();else{setCart(null);setOrders([])}},[token]);
  const cartItems=cart?.items || cart?.cartItems || [];
  const cartCount=cartItems.reduce((n,i)=>n+Number(i.quantity||0),0);
  const filtered=useMemo(()=>products.filter(p=>`${p.name} ${p.description||''} ${p.sku||''}`.toLowerCase().includes(query.toLowerCase())),[products,query]);
  async function submitAuth(e){
    e.preventDefault();setBusy(true);
    try{
      const path=authMode==='register'?'/api/v1/auth/register':'/api/v1/auth/login';
      const body=authMode==='register'?{name:auth.name,email:auth.email,password:auth.password}:{email:auth.email,password:auth.password};
      const d=await request(path,{method:'POST',body:JSON.stringify(body)});
      const t=d.token||d.data?.token; const u=d.user||d.data?.user;
      if(!t)throw new Error('Authentication succeeded but no token was returned.');
      localStorage.setItem('skunexus_token',t);localStorage.setItem('skunexus_user',JSON.stringify(u||{}));setToken(t);setUser(u||{});setAuthOpen(false);setAuth({name:'',email:'',password:''});flash('Welcome to SkuNexus.');setPage('shop');
    }catch(e){flash(e.message,true)}finally{setBusy(false)}
  }
  async function addToCart(p){
    if(!token){setAuthOpen(true);setAuthMode('login');return}
    setAdding(p.id);
    try{await request('/api/v1/cart/items',{method:'POST',body:JSON.stringify({productId:p.id,quantity:1})});await loadPrivate();flash(`${p.name} added to your cart.`)}
    catch(e){flash(e.message,true)}finally{setAdding('')}
  }
  async function removeItem(itemId){try{await request(`/api/v1/cart/items/${itemId}`,{method:'DELETE'});await loadPrivate();flash('Item removed.')}catch(e){flash(e.message,true)}}
  async function changeQty(item,delta){
    // Cart API supports adding quantities; removal endpoint removes the cart line.
    if(delta<0 && item.quantity<=1){await removeItem(item.id);return}
    if(delta>0){try{await request('/api/v1/cart/items',{method:'POST',body:JSON.stringify({productId:item.productId||item.product?.id,quantity:1})});await loadPrivate()}catch(e){flash(e.message,true)}}
    else flash('To reduce this item, remove it and add the desired quantity again.',true);
  }
  async function checkout(e){
    e.preventDefault();setBusy(true);
    try{const d=await request('/api/v1/orders/checkout',{method:'POST',body:JSON.stringify({shippingAddress:shipping})});setCheckoutResult(d.data||d);await loadPrivate();flash('Order placed. Complete the mock payment from the order details or API.');setPage('orders')}
    catch(e){flash(e.message,true)}finally{setBusy(false)}
  }
  async function refresh(){setBusy(true);await loadProducts();await loadPrivate();setBusy(false);flash('Store refreshed.')}
  function logout(){localStorage.removeItem('skunexus_token');localStorage.removeItem('skunexus_user');setToken('');setUser(null);setPage('shop');flash('You have been signed out.')}
  const total=cartItems.reduce((n,i)=>n+Number(i.quantity||0)*Number(i.product?.price||i.price||0),0);
  return <div className="app-shell">
    <header className="topbar"><a className="brand" onClick={()=>setPage('shop')}><span className="brand-mark">S</span><span>Sku<span>Nexus</span><small>COMMERCE, CONNECTED</small></span></a>
      <nav className={mobileOpen?'nav open':'nav'}><button className={page==='shop'?'navlink active':'navlink'} onClick={()=>{setPage('shop');setMobileOpen(false)}}>Shop</button><button className={page==='orders'?'navlink active':'navlink'} onClick={()=>{setPage('orders');setMobileOpen(false)}}>My orders</button><button className={page==='cart'?'navlink active':'navlink'} onClick={()=>{setPage('cart');setMobileOpen(false)}}>Cart <span className="count">{cartCount}</span></button></nav>
      <div className="top-actions">{user?<><span className="user-chip"><UserRound size={15}/>{user.name||user.email||'Account'}</span><button className="icon-btn" title="Sign out" onClick={logout}><LogOut size={18}/></button></>:<button className="signin" onClick={()=>setAuthOpen(true)}><UserRound size={16}/> Sign in</button>}<button className="menu-btn" onClick={()=>setMobileOpen(!mobileOpen)}>{mobileOpen?<X/>:<Menu/>}</button></div>
    </header>
    <main>
      <section className="hero"><div className="hero-copy"><div className="eyebrow"><span/> SMARTER COMMERCE STARTS HERE</div><h1>Everything you need.<br/><em>One seamless</em> store.</h1><p>Discover quality essentials, shop with confidence, and keep every order in sync.</p><button className="primary-btn" onClick={()=>document.getElementById('catalog')?.scrollIntoView({behavior:'smooth'})}>Explore products <ArrowRight size={17}/></button></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-box"><ShoppingBag size={76} strokeWidth={1.1}/><span>SKU<br/>NEXUS</span></div><div className="float-card"><CheckCircle2 size={17}/> Secure checkout</div><div className="float-tag">01 / DISCOVER</div></div><div className="hero-bottom"><span>BUILT FOR BETTER EVERYDAY</span><span>01 — 03</span></div></section>
      {(notice||error)&&<div className={error?'toast error':'toast'}><span>{error?<AlertCircle size={17}/>:<CheckCircle2 size={17}/>}</span>{error||notice}<button onClick={()=>{setError('');setNotice('')}}>×</button></div>}
      {page==='shop'&&<section id="catalog" className="section"><div className="section-head"><div><div className="eyebrow dark">THE COLLECTION</div><h2>Shop essentials<span>.</span></h2><p>Thoughtful picks, ready when you are.</p></div><div className="catalog-tools"><label className="search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search products"/></label><button className="refresh" onClick={refresh} title="Refresh"><RefreshCw size={17}/></button></div></div>
        {filtered.length?<div className="product-grid">{filtered.map((p,i)=><article className="product-card" key={p.id}><div className={`product-visual visual-${i%4}`}><span className="product-number">SKU / {String(i+1).padStart(2,'0')}</span><div className="product-symbol"><Package size={58} strokeWidth={1}/></div><span className="stock">{p.inventory?.quantity>0?'IN STOCK':'CHECK AVAILABILITY'}</span></div><div className="product-info"><div className="product-meta"><span>{p.sku||'SKU NEXUS'}</span><span>{p.category?.name||'ESSENTIALS'}</span></div><h3>{p.name}</h3><p>{p.description||'A quality everyday essential, selected for you.'}</p><div className="product-buy"><strong>{money(p.price)}</strong><button onClick={()=>addToCart(p)} disabled={adding===p.id}>{adding===p.id?'Adding…':<><Plus size={16}/> Add to cart</>}</button></div></div></article>)}</div>:<div className="empty"><Package size={35}/><h3>{query?'No matching products':'Your collection is getting ready'}</h3><p>{query?'Try another search term.':'Products will appear here as soon as they are available.'}</p><button className="text-btn" onClick={refresh}>Refresh products <ArrowRight size={15}/></button></div>}
      </section>}
      {page==='cart'&&<section className="section page-section"><div className="eyebrow dark">YOUR SELECTION</div><h2>Shopping cart<span>.</span></h2>{!token?<div className="empty"><ShoppingBag size={34}/><h3>Sign in to view your cart</h3><button className="primary-btn" onClick={()=>setAuthOpen(true)}>Sign in <ArrowRight size={16}/></button></div>:cartItems.length?<div className="cart-layout"><div className="cart-list">{cartItems.map(i=><div className="cart-row" key={i.id}><div className="cart-thumb"><Package/></div><div className="cart-desc"><b>{i.product?.name||i.name||'Product'}</b><small>{i.product?.sku||''}</small><strong>{money(i.product?.price||i.price)}</strong></div><div className="qty"><button onClick={()=>changeQty(i,-1)}><Minus size={14}/></button><span>{i.quantity}</span><button onClick={()=>changeQty(i,1)}><Plus size={14}/></button></div><button className="delete" onClick={()=>removeItem(i.id)}><Trash2 size={17}/></button></div>)}</div><aside className="summary"><h3>Order summary</h3><div><span>Subtotal</span><b>{money(total)}</b></div><div><span>Shipping</span><b>Calculated later</b></div><div className="summary-total"><span>Estimated total</span><strong>{money(total)}</strong></div><button className="primary-btn full" onClick={()=>setPage('checkout')}>Continue to checkout <ArrowRight size={16}/></button><small><ShieldCheck size={14}/> Secure checkout experience</small></aside></div>:<div className="empty"><ShoppingBag size={35}/><h3>Your cart is empty</h3><p>Find something you love and add it to your cart.</p><button className="primary-btn" onClick={()=>setPage('shop')}>Browse products <ArrowRight size={16}/></button></div>}</section>}
      {page==='checkout'&&<section className="section page-section"><div className="eyebrow dark">ALMOST THERE</div><h2>Checkout<span>.</span></h2>{!token?<div className="empty"><h3>Please sign in first</h3><button className="primary-btn" onClick={()=>setAuthOpen(true)}>Sign in</button></div>:<form className="checkout-form" onSubmit={checkout}><label>Shipping address<textarea value={shipping} onChange={e=>setShipping(e.target.value)} required rows="3"/></label><div className="checkout-note"><ShieldCheck/> Payments are currently in mock mode for this demo.</div><button className="primary-btn full" disabled={busy}>{busy?'Placing order…':'Place order'} <ArrowRight size={16}/></button></form>}</section>}
      {page==='orders'&&<section className="section page-section"><div className="eyebrow dark">ORDER HISTORY</div><h2>Your orders<span>.</span></h2>{!token?<div className="empty"><h3>Sign in to view your orders</h3><button className="primary-btn" onClick={()=>setAuthOpen(true)}>Sign in</button></div>:orders.length?<div className="orders-list">{orders.map(o=><article className="order-card" key={o.id}><div><small>ORDER / {o.id.slice(-8).toUpperCase()}</small><h3>{money(o.total)}</h3><span className={`status ${String(o.status).toLowerCase()}`}>{o.status}</span></div><div><small>PLACED</small><p>{o.createdAt?new Date(o.createdAt).toLocaleDateString('en-IN'):'—'}</p></div><div><small>ITEMS</small><p>{o.items?.length||o.orderItems?.length||'—'}</p></div><button className="order-action" onClick={()=>flash(`Order ${o.id} — ${o.status}`)}>Details <ArrowRight size={15}/></button></article>)}</div>:<div className="empty"><Package size={35}/><h3>No orders yet</h3><p>Your completed purchases will appear here.</p><button className="primary-btn" onClick={()=>setPage('shop')}>Start shopping <ArrowRight size={16}/></button></div>}</section>}
    </main>
    <footer><div className="footer-brand"><span className="brand-mark">S</span><b>SkuNexus</b></div><p>Commerce, connected. Built for the way you shop.</p><span>© {new Date().getFullYear()} SkuNexus</span></footer>
    {authOpen&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setAuthOpen(false)}}><form className="auth-modal" onSubmit={submitAuth}><button type="button" className="modal-close" onClick={()=>setAuthOpen(false)}>×</button><div className="brand-mark large">S</div><div className="eyebrow dark">{authMode==='login'?'WELCOME BACK':'JOIN SKUNEXUS'}</div><h2>{authMode==='login'?'Sign in':'Create account'}<span>.</span></h2><p>Access your cart and keep track of every order.</p>{authMode==='register'&&<label>Your name<input required value={auth.name} onChange={e=>setAuth({...auth,name:e.target.value})} placeholder="Full name"/></label>}<label>Email address<input type="email" required value={auth.email} onChange={e=>setAuth({...auth,email:e.target.value})} placeholder="you@example.com"/></label><label>Password<input type="password" minLength="8" required value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})} placeholder="At least 8 characters"/></label><button className="primary-btn full" disabled={busy}>{busy?'Please wait…':authMode==='login'?'Sign in':'Create account'} <ArrowRight size={16}/></button><div className="switch-auth">{authMode==='login'?"New to SkuNexus?":"Already have an account?"} <button type="button" onClick={()=>setAuthMode(authMode==='login'?'register':'login')}>{authMode==='login'?'Create account':'Sign in'}</button></div></form></div>}
  </div>
}