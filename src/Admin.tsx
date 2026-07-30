import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  api,
  formatPrice,
  getToken,
  imageUrl,
  setToken,
  type Coupon,
  type HourRow,
  type PaymentMethod,
  type Product,
  type Promo,
} from './lib/api'

type Tab = 'productos' | 'horarios' | 'pagos' | 'promos' | 'cupones' | 'pedidos'

const emptyProduct = {
  name: '',
  description: '',
  price: '',
  stock: '',
  category: 'Platos',
  tag: '',
  available: true,
  image: '',
}

export default function Admin() {
  const [tokenReady, setTokenReady] = useState(Boolean(getToken()))
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('productos')
  const [message, setMessage] = useState<string | null>(null)

  const [products, setProducts] = useState<Product[]>([])
  const [hours, setHours] = useState<HourRow[]>([])
  const [payments, setPayments] = useState<PaymentMethod[]>([])
  const [promos, setPromos] = useState<Promo[]>([])
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [orders, setOrders] = useState<
    {
      id: string
      createdAt: string
      total: number
      status: string
      paymentMethodName: string
      customerName?: string
    }[]
  >([])

  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({ ...emptyProduct })
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')

  const [promoForm, setPromoForm] = useState({
    name: '',
    description: '',
    type: 'percent',
    value: '',
    category: '',
    active: true,
  })

  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    type: 'percent',
    value: '',
    minTotal: '0',
    maxUses: '',
    active: true,
  })

  const previewUrl = useMemo(() => {
    if (preview) return preview
    if (form.image) return imageUrl(form.image)
    return ''
  }, [preview, form.image])

  async function loadAll() {
    const [p, h, pay, pr, c, o] = await Promise.all([
      api.products.list(),
      api.hours.list(),
      api.payments.list(),
      api.promos.list(),
      api.coupons.list(),
      api.orders.list(),
    ])
    setProducts(p)
    setHours(h)
    setPayments(pay)
    setPromos(pr)
    setCoupons(c)
    setOrders(o)
  }

  useEffect(() => {
    if (!tokenReady) return
    void api
      .me()
      .then(() => loadAll())
      .catch(() => {
        setToken(null)
        setTokenReady(false)
      })
  }, [tokenReady])

  useEffect(() => {
    if (!imageFile) {
      setPreview('')
      return
    }
    const url = URL.createObjectURL(imageFile)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [imageFile])

  async function handleLogin(e: FormEvent) {
    e.preventDefault()
    setLoginError(null)
    try {
      const result = await api.login(username, password)
      setToken(result.token)
      setTokenReady(true)
      setPassword('')
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Error de login')
    }
  }

  function logout() {
    setToken(null)
    setTokenReady(false)
  }

  function startEdit(product: Product) {
    setEditingId(product.id)
    setForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      stock: String(product.stock),
      category: product.category,
      tag: product.tag || '',
      available: product.available,
      image: product.image,
    })
    setImageFile(null)
    setTab('productos')
  }

  function resetProductForm() {
    setEditingId(null)
    setForm({ ...emptyProduct })
    setImageFile(null)
  }

  async function saveProduct(e: FormEvent) {
    e.preventDefault()
    const data = new FormData()
    data.set('name', form.name)
    data.set('description', form.description)
    data.set('price', form.price)
    data.set('stock', form.stock)
    data.set('category', form.category)
    data.set('tag', form.tag)
    data.set('available', String(form.available))
    if (form.image && !imageFile) data.set('image', form.image)
    if (imageFile) data.set('image', imageFile)

    try {
      if (editingId) await api.products.update(editingId, data)
      else await api.products.create(data)
      setMessage(editingId ? 'Producto actualizado' : 'Producto creado')
      resetProductForm()
      await loadAll()
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Error al guardar')
    }
  }

  async function removeProduct(id: string) {
    if (!confirm('¿Eliminar este producto?')) return
    await api.products.remove(id)
    setMessage('Producto eliminado')
    await loadAll()
  }

  async function saveHours() {
    await api.hours.save(hours)
    setMessage('Horarios guardados')
  }

  async function savePayments() {
    await api.payments.save(payments)
    setMessage('Métodos de pago guardados')
  }

  async function createPromo(e: FormEvent) {
    e.preventDefault()
    await api.promos.create({
      name: promoForm.name,
      description: promoForm.description,
      type: promoForm.type,
      value: Number(promoForm.value || 0),
      category: promoForm.category || null,
      active: promoForm.active,
    })
    setPromoForm({
      name: '',
      description: '',
      type: 'percent',
      value: '',
      category: '',
      active: true,
    })
    setMessage('Promo creada')
    await loadAll()
  }

  async function createCoupon(e: FormEvent) {
    e.preventDefault()
    await api.coupons.create({
      code: couponForm.code,
      description: couponForm.description,
      type: couponForm.type,
      value: Number(couponForm.value || 0),
      minTotal: Number(couponForm.minTotal || 0),
      maxUses: couponForm.maxUses === '' ? null : Number(couponForm.maxUses),
      active: couponForm.active,
    })
    setCouponForm({
      code: '',
      description: '',
      type: 'percent',
      value: '',
      minTotal: '0',
      maxUses: '',
      active: true,
    })
    setMessage('Cupón creado')
    await loadAll()
  }

  if (!tokenReady) {
    return (
      <div className="admin-shell">
        <form className="admin-login" onSubmit={handleLogin}>
          <h1>Admin FOGÓN</h1>
          <p>Configurá productos, stock, precios, horarios, pagos y cupones.</p>
          <label>
            Usuario
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
          </label>
          <label>
            Contraseña
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          {loginError ? <p className="error-text">{loginError}</p> : null}
          <button className="btn btn-primary" type="submit">
            Entrar
          </button>
          <p className="muted">Usuario: admin · Contraseña: fogon123</p>
          <a href="/">Volver a la tienda</a>
        </form>
      </div>
    )
  }

  return (
    <div className="admin-shell">
      <header className="admin-top">
        <div>
          <strong>FOGÓN Admin</strong>
          <span>Panel de configuración del local</span>
        </div>
        <div className="admin-top-actions">
          <a href="/">Ver tienda</a>
          <button type="button" className="btn btn-ghost-dark" onClick={logout}>
            Salir
          </button>
        </div>
      </header>

      <nav className="admin-tabs">
        {(
          [
            ['productos', 'Productos'],
            ['horarios', 'Horarios'],
            ['pagos', 'Pagos'],
            ['promos', 'Promos'],
            ['cupones', 'Cupones'],
            ['pedidos', 'Pedidos'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? 'active' : ''}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {message ? <p className="admin-msg">{message}</p> : null}

      {tab === 'productos' ? (
        <section className="admin-grid">
          <form className="admin-card" onSubmit={saveProduct}>
            <h2>{editingId ? 'Editar producto' : 'Nuevo producto'}</h2>
            <label>
              Nombre
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <label>
              Descripción
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </label>
            <div className="admin-row">
              <label>
                Precio
                <input
                  required
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </label>
              <label>
                Stock
                <input
                  required
                  type="number"
                  min="0"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                />
              </label>
            </div>
            <div className="admin-row">
              <label>
                Categoría
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                >
                  <option>Entradas</option>
                  <option>Platos</option>
                  <option>Bebidas</option>
                  <option>Postres</option>
                </select>
              </label>
              <label>
                Etiqueta
                <input
                  value={form.tag}
                  onChange={(e) => setForm({ ...form, tag: e.target.value })}
                  placeholder="Más pedido"
                />
              </label>
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={form.available}
                onChange={(e) =>
                  setForm({ ...form, available: e.target.checked })
                }
              />
              Visible en la tienda
            </label>
            <label>
              Imagen del producto
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              />
            </label>
            {previewUrl ? (
              <img className="admin-preview" src={previewUrl} alt="Vista previa" />
            ) : (
              <p className="muted">Subí una imagen para mostrarla en la tienda.</p>
            )}
            <div className="admin-row">
              <button className="btn btn-primary" type="submit">
                {editingId ? 'Guardar cambios' : 'Crear producto'}
              </button>
              {editingId ? (
                <button
                  type="button"
                  className="btn btn-ghost-dark"
                  onClick={resetProductForm}
                >
                  Cancelar
                </button>
              ) : null}
            </div>
          </form>

          <div className="admin-card">
            <h2>Listado ({products.length})</h2>
            <div className="admin-list">
              {products.map((product) => (
                <div className="admin-product" key={product.id}>
                  <img src={imageUrl(product.image)} alt="" />
                  <div>
                    <strong>{product.name}</strong>
                    <p>
                      {formatPrice(product.price)} · stock {product.stock} ·{' '}
                      {product.category}
                    </p>
                    <p className="muted">
                      {product.available ? 'Visible' : 'Oculto'}
                    </p>
                  </div>
                  <div className="admin-product-actions">
                    <button type="button" onClick={() => startEdit(product)}>
                      Editar
                    </button>
                    <button type="button" onClick={() => removeProduct(product.id)}>
                      Borrar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {tab === 'horarios' ? (
        <section className="admin-card">
          <h2>Horarios disponibles</h2>
          <div className="admin-list">
            {hours.map((row, idx) => (
              <div className="admin-hour" key={row.day}>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={row.enabled}
                    onChange={(e) => {
                      const next = [...hours]
                      next[idx] = { ...row, enabled: e.target.checked }
                      setHours(next)
                    }}
                  />
                  {row.day}
                </label>
                <input
                  type="time"
                  value={row.open}
                  onChange={(e) => {
                    const next = [...hours]
                    next[idx] = { ...row, open: e.target.value }
                    setHours(next)
                  }}
                />
                <input
                  type="time"
                  value={row.close}
                  onChange={(e) => {
                    const next = [...hours]
                    next[idx] = { ...row, close: e.target.value }
                    setHours(next)
                  }}
                />
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-primary" onClick={saveHours}>
            Guardar horarios
          </button>
        </section>
      ) : null}

      {tab === 'pagos' ? (
        <section className="admin-card">
          <h2>Métodos de pago</h2>
          <div className="admin-list">
            {payments.map((payment, idx) => (
              <label className="check" key={payment.id}>
                <input
                  type="checkbox"
                  checked={payment.enabled}
                  onChange={(e) => {
                    const next = [...payments]
                    next[idx] = { ...payment, enabled: e.target.checked }
                    setPayments(next)
                  }}
                />
                {payment.name}
              </label>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={savePayments}
          >
            Guardar pagos
          </button>
        </section>
      ) : null}

      {tab === 'promos' ? (
        <section className="admin-grid">
          <form className="admin-card" onSubmit={createPromo}>
            <h2>Nueva promo</h2>
            <label>
              Nombre
              <input
                required
                value={promoForm.name}
                onChange={(e) =>
                  setPromoForm({ ...promoForm, name: e.target.value })
                }
              />
            </label>
            <label>
              Descripción
              <input
                value={promoForm.description}
                onChange={(e) =>
                  setPromoForm({ ...promoForm, description: e.target.value })
                }
              />
            </label>
            <div className="admin-row">
              <label>
                Tipo
                <select
                  value={promoForm.type}
                  onChange={(e) =>
                    setPromoForm({ ...promoForm, type: e.target.value })
                  }
                >
                  <option value="percent">Porcentaje</option>
                  <option value="fixed">Monto fijo</option>
                  <option value="free_shipping">Envío gratis</option>
                </select>
              </label>
              <label>
                Valor
                <input
                  type="number"
                  value={promoForm.value}
                  onChange={(e) =>
                    setPromoForm({ ...promoForm, value: e.target.value })
                  }
                />
              </label>
            </div>
            <button className="btn btn-primary" type="submit">
              Crear promo
            </button>
          </form>
          <div className="admin-card">
            <h2>Promos activas</h2>
            <div className="admin-list">
              {promos.map((promo) => (
                <div className="admin-simple-row" key={promo.id}>
                  <div>
                    <strong>{promo.name}</strong>
                    <p className="muted">{promo.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.promos.remove(promo.id)
                      await loadAll()
                    }}
                  >
                    Borrar
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {tab === 'cupones' ? (
        <section className="admin-grid">
          <form className="admin-card" onSubmit={createCoupon}>
            <h2>Nuevo cupón</h2>
            <label>
              Código
              <input
                required
                value={couponForm.code}
                onChange={(e) =>
                  setCouponForm({
                    ...couponForm,
                    code: e.target.value.toUpperCase(),
                  })
                }
              />
            </label>
            <label>
              Descripción
              <input
                value={couponForm.description}
                onChange={(e) =>
                  setCouponForm({
                    ...couponForm,
                    description: e.target.value,
                  })
                }
              />
            </label>
            <div className="admin-row">
              <label>
                Tipo
                <select
                  value={couponForm.type}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, type: e.target.value })
                  }
                >
                  <option value="percent">Porcentaje</option>
                  <option value="fixed">Monto fijo</option>
                </select>
              </label>
              <label>
                Valor
                <input
                  type="number"
                  required
                  value={couponForm.value}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, value: e.target.value })
                  }
                />
              </label>
            </div>
            <div className="admin-row">
              <label>
                Mínimo de compra
                <input
                  type="number"
                  value={couponForm.minTotal}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, minTotal: e.target.value })
                  }
                />
              </label>
              <label>
                Usos máximos
                <input
                  type="number"
                  value={couponForm.maxUses}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, maxUses: e.target.value })
                  }
                  placeholder="Sin límite"
                />
              </label>
            </div>
            <button className="btn btn-primary" type="submit">
              Crear cupón
            </button>
          </form>
          <div className="admin-card">
            <h2>Cupones</h2>
            <div className="admin-list">
              {coupons.map((coupon) => (
                <div className="admin-simple-row" key={coupon.id}>
                  <div>
                    <strong>{coupon.code}</strong>
                    <p className="muted">
                      {coupon.description} · usados {coupon.used}
                      {coupon.maxUses != null ? `/${coupon.maxUses}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.coupons.remove(coupon.id)
                      await loadAll()
                    }}
                  >
                    Borrar
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {tab === 'pedidos' ? (
        <section className="admin-card">
          <h2>Pedidos recibidos</h2>
          <div className="admin-list">
            {orders.length === 0 ? (
              <p className="muted">Todavía no hay pedidos.</p>
            ) : (
              orders.map((order) => (
                <div className="admin-simple-row" key={order.id}>
                  <div>
                    <strong>{order.id}</strong>
                    <p className="muted">
                      {new Date(order.createdAt).toLocaleString('es-AR')} ·{' '}
                      {order.customerName || 'Sin nombre'} ·{' '}
                      {order.paymentMethodName}
                    </p>
                  </div>
                  <strong>{formatPrice(order.total)}</strong>
                </div>
              ))
            )}
          </div>
        </section>
      ) : null}
    </div>
  )
}
