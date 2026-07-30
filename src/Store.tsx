import { useEffect, useMemo, useState } from 'react'
import {
  api,
  formatPrice,
  imageUrl,
  type PaymentMethod,
  type Product,
  type Promo,
} from './lib/api'

type CartLine = {
  item: Product
  qty: number
}

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1800&q=80'

const CATEGORIES = ['Entradas', 'Platos', 'Bebidas', 'Postres'] as const

export default function Store() {
  const [products, setProducts] = useState<Product[]>([])
  const [payments, setPayments] = useState<PaymentMethod[]>([])
  const [promos, setPromos] = useState<Promo[]>([])
  const [openNow, setOpenNow] = useState(true)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [activeCategory, setActiveCategory] = useState<string>('Todos')
  const [cart, setCart] = useState<CartLine[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [badgePop, setBadgePop] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const [paymentMethodId, setPaymentMethodId] = useState('')
  const [couponInput, setCouponInput] = useState('')
  const [couponDiscount, setCouponDiscount] = useState(0)
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null)
  const [customerName, setCustomerName] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function loadCatalog() {
    setLoading(true)
    setError(null)
    try {
      const data = await api.catalog()
      setProducts(data.products)
      setPayments(data.payments)
      setPromos(data.promos)
      setOpenNow(data.openNow)
      setPaymentMethodId((prev) => prev || data.payments[0]?.id || '')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el menú')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadCatalog()
  }, [])

  const filtered = useMemo(() => {
    if (activeCategory === 'Todos') return products
    return products.filter((item) => item.category === activeCategory)
  }, [activeCategory, products])

  const itemCount = cart.reduce((sum, line) => sum + line.qty, 0)
  const subtotal = cart.reduce((sum, line) => sum + line.item.price * line.qty, 0)
  const total = Math.max(0, subtotal - couponDiscount)

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 1800)
    return () => window.clearTimeout(id)
  }, [toast])

  useEffect(() => {
    document.body.style.overflow = cartOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [cartOpen])

  useEffect(() => {
    setCouponDiscount(0)
    setAppliedCoupon(null)
  }, [cart])

  function addToCart(item: Product) {
    if (!item.available || item.stock < 1) {
      setToast('Sin stock')
      return
    }
    setCart((prev) => {
      const existing = prev.find((line) => line.item.id === item.id)
      if (existing) {
        if (existing.qty >= item.stock) {
          setToast('Stock máximo alcanzado')
          return prev
        }
        return prev.map((line) =>
          line.item.id === item.id ? { ...line, qty: line.qty + 1 } : line,
        )
      }
      return [...prev, { item, qty: 1 }]
    })
    setBadgePop(true)
    window.setTimeout(() => setBadgePop(false), 350)
    setToast(`${item.name} agregado`)
  }

  function updateQty(id: string, delta: number) {
    setCart((prev) =>
      prev
        .map((line) => {
          if (line.item.id !== id) return line
          const nextQty = line.qty + delta
          if (nextQty > line.item.stock) {
            setToast('Stock máximo alcanzado')
            return line
          }
          return { ...line, qty: nextQty }
        })
        .filter((line) => line.qty > 0),
    )
  }

  async function applyCoupon() {
    try {
      const result = await api.validateCoupon(couponInput, subtotal)
      setCouponDiscount(result.discount)
      setAppliedCoupon(result.code)
      setToast(`Cupón ${result.code} aplicado`)
    } catch (err) {
      setCouponDiscount(0)
      setAppliedCoupon(null)
      setToast(err instanceof Error ? err.message : 'Cupón inválido')
    }
  }

  async function checkout() {
    if (cart.length === 0 || submitting) return
    if (!openNow) {
      setToast('El local está cerrado ahora')
      return
    }
    if (!paymentMethodId) {
      setToast('Elegí un método de pago')
      return
    }
    setSubmitting(true)
    try {
      const order = await api.createOrder({
        items: cart.map((line) => ({
          productId: line.item.id,
          qty: line.qty,
        })),
        paymentMethodId,
        couponCode: appliedCoupon || undefined,
        customerName,
      })
      setToast(`Pedido ${order.id} confirmado`)
      setCart([])
      setCouponInput('')
      setCouponDiscount(0)
      setAppliedCoupon(null)
      setCartOpen(false)
      await loadCatalog()
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'No se pudo confirmar')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="app">
      <header className="site-header">
        <a className="brand" href="#inicio">
          Fog<span>ón</span>
        </a>
        <nav className="nav-links" aria-label="Principal">
          <a href="#menu">Menú</a>
          <a href="#como">Cómo funciona</a>
          <a href="/admin">Admin</a>
        </nav>
        <button
          type="button"
          className="cart-btn"
          onClick={() => setCartOpen(true)}
          aria-label="Abrir carrito"
        >
          Pedido
          <span className={`badge ${badgePop ? 'pop' : ''}`}>{itemCount}</span>
        </button>
      </header>

      <main>
        <section className="hero" id="inicio" aria-label="Inicio">
          <div className="hero-media" aria-hidden="true">
            <img
              src={HERO_IMAGE}
              alt=""
              width={1800}
              height={1200}
              fetchPriority="high"
            />
          </div>
          <div className="hero-content">
            <p className="hero-brand">
              Fog<em>ón</em>
            </p>
            <h1 className="hero-title">Tu local de comida, online y listo.</h1>
            <p className="hero-copy">
              Armá el pedido, elegí cómo pagar y nosotros lo preparamos caliente.
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#menu">
                Ver menú
              </a>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setCartOpen(true)}
              >
                Ir al pedido
              </button>
            </div>
            <p className={`open-pill ${openNow ? 'is-open' : 'is-closed'}`}>
              {openNow ? 'Abierto ahora' : 'Cerrado en este horario'}
            </p>
          </div>
        </section>

        <section className="section" id="menu">
          <div className="section-head">
            <h2>Menú del día</h2>
            <p>
              Productos, stock y precios salen del panel de administración.
            </p>
          </div>

          {promos.length > 0 ? (
            <div className="promo-strip">
              {promos.map((promo) => (
                <div key={promo.id} className="promo-chip">
                  <strong>{promo.name}</strong>
                  <span>{promo.description}</span>
                </div>
              ))}
            </div>
          ) : null}

          <div className="filters" role="tablist" aria-label="Categorías">
            <button
              type="button"
              className={`filter-chip ${activeCategory === 'Todos' ? 'active' : ''}`}
              onClick={() => setActiveCategory('Todos')}
            >
              Todos
            </button>
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                className={`filter-chip ${activeCategory === category ? 'active' : ''}`}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          {loading ? <p className="muted">Cargando menú…</p> : null}
          {error ? <p className="error-text">{error}</p> : null}

          <div className="menu-grid">
            {filtered.map((item) => (
              <article key={item.id} className="menu-item">
                <div className="menu-item-media">
                  <img
                    src={imageUrl(item.image)}
                    alt={item.name}
                    loading="lazy"
                  />
                  {item.tag ? (
                    <span className="menu-item-tag">{item.tag}</span>
                  ) : null}
                </div>
                <div className="menu-item-body">
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  <div className="stock-line">
                    Stock: {item.stock}
                    {!item.available ? ' · Agotado' : ''}
                  </div>
                  <div className="menu-item-foot">
                    <span className="price">{formatPrice(item.price)}</span>
                    <button
                      type="button"
                      className="add-btn"
                      onClick={() => addToCart(item)}
                      disabled={!item.available}
                    >
                      Agregar
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="section how" id="como">
          <div className="section-head">
            <h2>Cómo funciona</h2>
            <p>
              Pensado para locales que quieren vender online sin complicarse.
            </p>
          </div>
          <div className="how-steps">
            <div className="how-step">
              <h3>Elegís del menú</h3>
              <p>Entradas, platos, bebidas y postres de tu cocina.</p>
            </div>
            <div className="how-step">
              <h3>Armás el pedido</h3>
              <p>Aplicás cupón, elegís pago y confirmás.</p>
            </div>
            <div className="how-step">
              <h3>Lo preparamos</h3>
              <p>El stock se actualiza solo cuando confirmás el pedido.</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div>
          <strong>FOGÓN</strong> — tienda online para locales de comida
        </div>
        <div>
          <a href="/admin">Ir al admin</a>
        </div>
      </footer>

      <div
        className={`overlay ${cartOpen ? 'open' : ''}`}
        onClick={() => setCartOpen(false)}
        aria-hidden={!cartOpen}
      />

      <aside
        className={`cart-drawer ${cartOpen ? 'open' : ''}`}
        aria-hidden={!cartOpen}
        aria-label="Carrito de pedido"
      >
        <div className="cart-header">
          <h2>Tu pedido</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setCartOpen(false)}
            aria-label="Cerrar carrito"
          >
            ×
          </button>
        </div>

        <div className="cart-body">
          {cart.length === 0 ? (
            <p className="cart-empty">
              Todavía no hay nada. Mirá el menú y agregá tu primer plato.
            </p>
          ) : (
            cart.map((line) => (
              <div className="cart-line" key={line.item.id}>
                <img src={imageUrl(line.item.image)} alt="" />
                <div>
                  <h3>{line.item.name}</h3>
                  <div className="meta">{formatPrice(line.item.price)}</div>
                  <div className="qty">
                    <button
                      type="button"
                      onClick={() => updateQty(line.item.id, -1)}
                      aria-label="Restar"
                    >
                      −
                    </button>
                    <span>{line.qty}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(line.item.id, 1)}
                      aria-label="Sumar"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="cart-line-total">
                  {formatPrice(line.item.price * line.qty)}
                </div>
              </div>
            ))
          )}

          {cart.length > 0 ? (
            <div className="checkout-box">
              <label>
                Tu nombre
                <input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Para el local"
                />
              </label>

              <label>
                Método de pago
                <select
                  value={paymentMethodId}
                  onChange={(e) => setPaymentMethodId(e.target.value)}
                >
                  {payments.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="coupon-row">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Cupón"
                />
                <button type="button" className="btn btn-ghost-dark" onClick={applyCoupon}>
                  Aplicar
                </button>
              </div>
              {appliedCoupon ? (
                <p className="coupon-ok">
                  {appliedCoupon}: −{formatPrice(couponDiscount)}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="cart-footer">
          <div className="cart-summary">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          {couponDiscount > 0 ? (
            <div className="cart-summary soft">
              <span>Descuento</span>
              <span>−{formatPrice(couponDiscount)}</span>
            </div>
          ) : null}
          <div className="cart-summary">
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={checkout}
            disabled={cart.length === 0 || submitting || !openNow}
          >
            {submitting ? 'Enviando…' : 'Confirmar pedido'}
          </button>
        </div>
      </aside>

      <div className={`toast ${toast ? 'show' : ''}`} role="status">
        {toast}
      </div>
    </div>
  )
}
