import express from 'express'
import cors from 'cors'
import multer from 'multer'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { readStore, updateStore, uploadsDir, ensureDirs } from './db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.join(__dirname, '..')
const PORT = process.env.PORT || 3001
const JWT_SECRET = process.env.JWT_SECRET || 'fogon-dev-secret-change-me'

ensureDirs()

const app = express()
app.use(cors())
app.use(express.json({ limit: '2mb' }))
app.use('/uploads', express.static(uploadsDir))

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')
    cb(null, `${Date.now()}-${safe}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      cb(new Error('Solo se permiten imágenes'))
      return
    }
    cb(null, true)
  },
})

function auth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) {
    res.status(401).json({ error: 'No autorizado' })
    return
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET)
    next()
  } catch {
    res.status(401).json({ error: 'Sesión inválida' })
  }
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function isStoreOpen(hours) {
  const map = {
    0: 'domingo',
    1: 'lunes',
    2: 'martes',
    3: 'miercoles',
    4: 'jueves',
    5: 'viernes',
    6: 'sabado',
  }
  const now = new Date()
  const day = map[now.getDay()]
  const row = hours.find((h) => h.day === day)
  if (!row || !row.enabled) return false
  const toMinutes = (hhmm) => {
    const [h, m] = hhmm.split(':').map(Number)
    return h * 60 + m
  }
  const current = now.getHours() * 60 + now.getMinutes()
  return current >= toMinutes(row.open) && current <= toMinutes(row.close)
}

function publicProduct(product) {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price,
    stock: product.stock,
    category: product.category,
    image: product.image,
    tag: product.tag || '',
    available: Boolean(product.available && product.stock > 0),
  }
}

// Auth
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {}
  const store = readStore()
  if (
    username !== store.admin.username ||
    !bcrypt.compareSync(String(password || ''), store.admin.passwordHash)
  ) {
    res.status(401).json({ error: 'Usuario o contraseña incorrectos' })
    return
  }
  const token = jwt.sign({ role: 'admin', username }, JWT_SECRET, {
    expiresIn: '7d',
  })
  res.json({ token, username })
})

app.get('/api/auth/me', auth, (req, res) => {
  res.json({ username: req.user.username, role: req.user.role })
})

// Public catalog
app.get('/api/catalog', (_req, res) => {
  const store = readStore()
  res.json({
    products: store.products
      .filter((p) => p.available)
      .map(publicProduct),
    hours: store.hours,
    payments: store.payments.filter((p) => p.enabled),
    promos: store.promos.filter((p) => p.active),
    openNow: isStoreOpen(store.hours),
  })
})

app.post('/api/coupons/validate', (req, res) => {
  const code = String(req.body?.code || '')
    .trim()
    .toUpperCase()
  const subtotal = Number(req.body?.subtotal || 0)
  const store = readStore()
  const coupon = store.coupons.find(
    (c) => c.code.toUpperCase() === code && c.active,
  )
  if (!coupon) {
    res.status(404).json({ error: 'Cupón no válido' })
    return
  }
  if (coupon.maxUses != null && coupon.used >= coupon.maxUses) {
    res.status(400).json({ error: 'Cupón agotado' })
    return
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    res.status(400).json({ error: 'Cupón vencido' })
    return
  }
  if (subtotal < (coupon.minTotal || 0)) {
    res.status(400).json({
      error: `Mínimo de compra ${coupon.minTotal}`,
    })
    return
  }
  const discount =
    coupon.type === 'percent'
      ? Math.round((subtotal * coupon.value) / 100)
      : Math.min(coupon.value, subtotal)
  res.json({
    code: coupon.code,
    description: coupon.description,
    type: coupon.type,
    value: coupon.value,
    discount,
  })
})

app.post('/api/orders', (req, res) => {
  const { items, paymentMethodId, couponCode, customerName, note } = req.body || {}
  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'El pedido está vacío' })
    return
  }

  let order
  try {
    updateStore((store) => {
      if (!isStoreOpen(store.hours)) {
        throw new Error('El local está cerrado en este horario')
      }

      const payment = store.payments.find(
        (p) => p.id === paymentMethodId && p.enabled,
      )
      if (!payment) {
        throw new Error('Método de pago no disponible')
      }

      const lines = []
      let subtotal = 0
      for (const line of items) {
        const product = store.products.find((p) => p.id === line.productId)
        const qty = Number(line.qty || 0)
        if (!product || !product.available) {
          throw new Error('Hay productos no disponibles')
        }
        if (qty < 1 || qty > product.stock) {
          throw new Error(`Stock insuficiente para ${product.name}`)
        }
        product.stock -= qty
        const lineTotal = product.price * qty
        subtotal += lineTotal
        lines.push({
          productId: product.id,
          name: product.name,
          price: product.price,
          qty,
          lineTotal,
        })
      }

      let discount = 0
      let appliedCoupon = null
      if (couponCode) {
        const coupon = store.coupons.find(
          (c) =>
            c.code.toUpperCase() === String(couponCode).toUpperCase() &&
            c.active,
        )
        if (!coupon) throw new Error('Cupón no válido')
        if (coupon.maxUses != null && coupon.used >= coupon.maxUses) {
          throw new Error('Cupón agotado')
        }
        if (subtotal < (coupon.minTotal || 0)) {
          throw new Error('No se alcanza el mínimo del cupón')
        }
        discount =
          coupon.type === 'percent'
            ? Math.round((subtotal * coupon.value) / 100)
            : Math.min(coupon.value, subtotal)
        coupon.used += 1
        appliedCoupon = coupon.code
      }

      // Simple promo: percent by category already reflected only via coupons for clarity;
      // keep active promos informational on catalog.
      const total = Math.max(0, subtotal - discount)
      order = {
        id: uid('order'),
        createdAt: new Date().toISOString(),
        customerName: customerName || '',
        note: note || '',
        paymentMethodId: payment.id,
        paymentMethodName: payment.name,
        couponCode: appliedCoupon,
        lines,
        subtotal,
        discount,
        total,
        status: 'received',
      }
      store.orders.unshift(order)
      return store
    })
  } catch (err) {
    res.status(400).json({ error: err.message || 'No se pudo crear el pedido' })
    return
  }

  res.status(201).json(order)
})

// Admin: products
app.get('/api/admin/products', auth, (_req, res) => {
  res.json(readStore().products)
})

app.post('/api/admin/products', auth, upload.single('image'), (req, res) => {
  const body = req.body || {}
  const product = {
    id: uid('prod'),
    name: String(body.name || '').trim(),
    description: String(body.description || '').trim(),
    price: Number(body.price || 0),
    stock: Number(body.stock || 0),
    category: String(body.category || 'Platos'),
    tag: String(body.tag || ''),
    available: body.available === 'true' || body.available === true,
    image: req.file ? `/uploads/${req.file.filename}` : String(body.image || ''),
  }
  if (!product.name || product.price < 0) {
    res.status(400).json({ error: 'Nombre y precio son obligatorios' })
    return
  }
  updateStore((store) => {
    store.products.unshift(product)
    return store
  })
  res.status(201).json(product)
})

app.put('/api/admin/products/:id', auth, upload.single('image'), (req, res) => {
  const body = req.body || {}
  let updated = null
  updateStore((store) => {
    const idx = store.products.findIndex((p) => p.id === req.params.id)
    if (idx === -1) return store
    const current = store.products[idx]
    updated = {
      ...current,
      name: body.name != null ? String(body.name).trim() : current.name,
      description:
        body.description != null
          ? String(body.description).trim()
          : current.description,
      price: body.price != null ? Number(body.price) : current.price,
      stock: body.stock != null ? Number(body.stock) : current.stock,
      category: body.category != null ? String(body.category) : current.category,
      tag: body.tag != null ? String(body.tag) : current.tag,
      available:
        body.available != null
          ? body.available === 'true' || body.available === true
          : current.available,
      image: req.file
        ? `/uploads/${req.file.filename}`
        : body.image != null
          ? String(body.image)
          : current.image,
    }
    store.products[idx] = updated
    return store
  })
  if (!updated) {
    res.status(404).json({ error: 'Producto no encontrado' })
    return
  }
  res.json(updated)
})

app.delete('/api/admin/products/:id', auth, (req, res) => {
  let removed = false
  updateStore((store) => {
    const before = store.products.length
    store.products = store.products.filter((p) => p.id !== req.params.id)
    removed = store.products.length < before
    return store
  })
  if (!removed) {
    res.status(404).json({ error: 'Producto no encontrado' })
    return
  }
  res.json({ ok: true })
})

// Admin: hours
app.get('/api/admin/hours', auth, (_req, res) => {
  res.json(readStore().hours)
})

app.put('/api/admin/hours', auth, (req, res) => {
  const hours = Array.isArray(req.body) ? req.body : req.body?.hours
  if (!Array.isArray(hours)) {
    res.status(400).json({ error: 'Formato inválido' })
    return
  }
  updateStore((store) => {
    store.hours = hours
    return store
  })
  res.json(hours)
})

// Admin: payments
app.get('/api/admin/payments', auth, (_req, res) => {
  res.json(readStore().payments)
})

app.put('/api/admin/payments', auth, (req, res) => {
  const payments = Array.isArray(req.body) ? req.body : req.body?.payments
  if (!Array.isArray(payments)) {
    res.status(400).json({ error: 'Formato inválido' })
    return
  }
  updateStore((store) => {
    store.payments = payments
    return store
  })
  res.json(payments)
})

// Admin: promos
app.get('/api/admin/promos', auth, (_req, res) => {
  res.json(readStore().promos)
})

app.post('/api/admin/promos', auth, (req, res) => {
  const body = req.body || {}
  const promo = {
    id: uid('promo'),
    name: String(body.name || '').trim(),
    description: String(body.description || '').trim(),
    type: body.type || 'percent',
    value: Number(body.value || 0),
    category: body.category || null,
    active: body.active !== false,
  }
  updateStore((store) => {
    store.promos.unshift(promo)
    return store
  })
  res.status(201).json(promo)
})

app.put('/api/admin/promos/:id', auth, (req, res) => {
  let updated = null
  updateStore((store) => {
    const idx = store.promos.findIndex((p) => p.id === req.params.id)
    if (idx === -1) return store
    updated = { ...store.promos[idx], ...req.body, id: store.promos[idx].id }
    store.promos[idx] = updated
    return store
  })
  if (!updated) {
    res.status(404).json({ error: 'Promo no encontrada' })
    return
  }
  res.json(updated)
})

app.delete('/api/admin/promos/:id', auth, (req, res) => {
  updateStore((store) => {
    store.promos = store.promos.filter((p) => p.id !== req.params.id)
    return store
  })
  res.json({ ok: true })
})

// Admin: coupons
app.get('/api/admin/coupons', auth, (_req, res) => {
  res.json(readStore().coupons)
})

app.post('/api/admin/coupons', auth, (req, res) => {
  const body = req.body || {}
  const coupon = {
    id: uid('cupon'),
    code: String(body.code || '')
      .trim()
      .toUpperCase(),
    description: String(body.description || '').trim(),
    type: body.type || 'percent',
    value: Number(body.value || 0),
    minTotal: Number(body.minTotal || 0),
    maxUses: body.maxUses == null || body.maxUses === '' ? null : Number(body.maxUses),
    used: 0,
    active: body.active !== false,
    expiresAt: body.expiresAt || null,
  }
  if (!coupon.code) {
    res.status(400).json({ error: 'El código es obligatorio' })
    return
  }
  updateStore((store) => {
    store.coupons.unshift(coupon)
    return store
  })
  res.status(201).json(coupon)
})

app.put('/api/admin/coupons/:id', auth, (req, res) => {
  let updated = null
  updateStore((store) => {
    const idx = store.coupons.findIndex((c) => c.id === req.params.id)
    if (idx === -1) return store
    const body = req.body || {}
    updated = {
      ...store.coupons[idx],
      ...body,
      id: store.coupons[idx].id,
      code: body.code
        ? String(body.code).trim().toUpperCase()
        : store.coupons[idx].code,
      used: store.coupons[idx].used,
    }
    store.coupons[idx] = updated
    return store
  })
  if (!updated) {
    res.status(404).json({ error: 'Cupón no encontrado' })
    return
  }
  res.json(updated)
})

app.delete('/api/admin/coupons/:id', auth, (req, res) => {
  updateStore((store) => {
    store.coupons = store.coupons.filter((c) => c.id !== req.params.id)
    return store
  })
  res.json({ ok: true })
})

app.get('/api/admin/orders', auth, (_req, res) => {
  res.json(readStore().orders)
})

// Production: serve frontend build
const distDir = path.join(rootDir, 'dist')
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir))
  app.get(/^(?!\/api\/|\/uploads\/).*/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'))
  })
}

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(400).json({ error: err.message || 'Error inesperado' })
})

app.listen(PORT, () => {
  console.log(`FOGÓN API en http://localhost:${PORT}`)
  console.log('Admin: usuario admin / contraseña fogon123')
})
