import { useEffect, useMemo, useState } from 'react'
import {
  CATEGORIES,
  MENU,
  formatPrice,
  type Category,
  type MenuItem,
} from './data/menu'

type CartLine = {
  item: MenuItem
  qty: number
}

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1800&q=80'

function App() {
  const [activeCategory, setActiveCategory] = useState<Category | 'Todos'>(
    'Todos',
  )
  const [cart, setCart] = useState<CartLine[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [badgePop, setBadgePop] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const filtered = useMemo(() => {
    if (activeCategory === 'Todos') return MENU
    return MENU.filter((item) => item.category === activeCategory)
  }, [activeCategory])

  const itemCount = cart.reduce((sum, line) => sum + line.qty, 0)
  const total = cart.reduce((sum, line) => sum + line.item.price * line.qty, 0)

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

  function addToCart(item: MenuItem) {
    setCart((prev) => {
      const existing = prev.find((line) => line.item.id === item.id)
      if (existing) {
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
        .map((line) =>
          line.item.id === id ? { ...line, qty: line.qty + delta } : line,
        )
        .filter((line) => line.qty > 0),
    )
  }

  function checkout() {
    if (cart.length === 0) return
    setToast('Pedido listo para el local')
    setCart([])
    setCartOpen(false)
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
              Armá el pedido, elegí retiro o delivery, y nosotros lo
              preparamos caliente.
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
          </div>
        </section>

        <section className="section" id="menu">
          <div className="section-head">
            <h2>Menú del día</h2>
            <p>
              Platos hechos en cocina local. Sumá lo que quieras al pedido y
              confirmá cuando estés listo.
            </p>
          </div>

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

          <div className="menu-grid">
            {filtered.map((item) => (
              <article key={item.id} className="menu-item">
                <div className="menu-item-media">
                  <img src={item.image} alt={item.name} loading="lazy" />
                  {item.tag ? (
                    <span className="menu-item-tag">{item.tag}</span>
                  ) : null}
                </div>
                <div className="menu-item-body">
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  <div className="menu-item-foot">
                    <span className="price">{formatPrice(item.price)}</span>
                    <button
                      type="button"
                      className="add-btn"
                      onClick={() => addToCart(item)}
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
              <p>Sumás cantidades y revisás el total antes de confirmar.</p>
            </div>
            <div className="how-step">
              <h3>Lo preparamos</h3>
              <p>Retiro en el local o delivery, según cómo opere tu negocio.</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div>
          <strong>FOGÓN</strong> — tienda online para locales de comida
        </div>
        <div>Hecho para pedir rico, rápido y sin vueltas.</div>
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
                <img src={line.item.image} alt="" />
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
        </div>

        <div className="cart-footer">
          <div className="cart-summary">
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={checkout}
            disabled={cart.length === 0}
          >
            Confirmar pedido
          </button>
        </div>
      </aside>

      <div className={`toast ${toast ? 'show' : ''}`} role="status">
        {toast}
      </div>
    </div>
  )
}

export default App
