import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const dataDir = path.join(__dirname, 'data')
export const uploadsDir = path.join(__dirname, 'uploads')
const dbPath = path.join(dataDir, 'store.json')

const DAYS = [
  'lunes',
  'martes',
  'miercoles',
  'jueves',
  'viernes',
  'sabado',
  'domingo',
]

function defaultStore() {
  const passwordHash = bcrypt.hashSync('fogon123', 10)
  return {
    admin: {
      username: 'admin',
      passwordHash,
    },
    products: [
      {
        id: 'emp-carne',
        name: 'Empanadas de carne',
        description: 'Jugo a cuchillo, cebolla y un toque de comino. Por unidad.',
        price: 1800,
        stock: 40,
        category: 'Entradas',
        image:
          'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80',
        tag: 'Clásico',
        available: true,
      },
      {
        id: 'provoleta',
        name: 'Provoleta a la parrilla',
        description: 'Queso derretido, orégano y aceite de oliva.',
        price: 7200,
        stock: 20,
        category: 'Entradas',
        image:
          'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=800&q=80',
        tag: '',
        available: true,
      },
      {
        id: 'milanesa',
        name: 'Milanesa napolitana',
        description: 'Con papas fritas, jamón, queso y salsa casera.',
        price: 14500,
        stock: 15,
        category: 'Platos',
        image:
          'https://images.unsplash.com/photo-1632778149955-e80f8ceca2e8?auto=format&fit=crop&w=800&q=80',
        tag: 'Más pedido',
        available: true,
      },
      {
        id: 'burger',
        name: 'Burger Fogón',
        description: 'Doble smash, cheddar, pickles y salsa de la casa.',
        price: 12800,
        stock: 25,
        category: 'Platos',
        image:
          'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
        tag: '',
        available: true,
      },
      {
        id: 'ensalada',
        name: 'Ensalada de estación',
        description: 'Hojas verdes, tomate cherry, queso fresco y vinagreta.',
        price: 8900,
        stock: 18,
        category: 'Platos',
        image:
          'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
        tag: '',
        available: true,
      },
      {
        id: 'pizza',
        name: 'Pizza muzzarella',
        description: 'Masa a la piedra, mozzarella y orégano. Para compartir.',
        price: 11200,
        stock: 12,
        category: 'Platos',
        image:
          'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80',
        tag: '',
        available: true,
      },
      {
        id: 'agua',
        name: 'Agua con gas',
        description: '500 ml, bien fría.',
        price: 2200,
        stock: 50,
        category: 'Bebidas',
        image:
          'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=800&q=80',
        tag: '',
        available: true,
      },
      {
        id: 'limonada',
        name: 'Limonada casera',
        description: 'Limón, menta y un toque de jengibre.',
        price: 3800,
        stock: 30,
        category: 'Bebidas',
        image:
          'https://images.unsplash.com/photo-1523677011783-c91d1bbe2fdc?auto=format&fit=crop&w=800&q=80',
        tag: 'Fresca',
        available: true,
      },
      {
        id: 'flan',
        name: 'Flan casero',
        description: 'Con dulce de leche y crema.',
        price: 4500,
        stock: 16,
        category: 'Postres',
        image:
          'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=800&q=80',
        tag: '',
        available: true,
      },
      {
        id: 'brownie',
        name: 'Brownie caliente',
        description: 'Chocolate intenso, servido con helado de vainilla.',
        price: 5200,
        stock: 14,
        category: 'Postres',
        image:
          'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80',
        tag: '',
        available: true,
      },
    ],
    hours: DAYS.map((day) => ({
      day,
      open: day === 'domingo' ? '11:00' : '11:30',
      close: day === 'domingo' ? '15:00' : '23:00',
      enabled: true,
    })),
    payments: [
      { id: 'efectivo', name: 'Efectivo', enabled: true },
      { id: 'transferencia', name: 'Transferencia', enabled: true },
      { id: 'mercadopago', name: 'Mercado Pago', enabled: false },
    ],
    promos: [
      {
        id: 'promo-envio',
        name: 'Envío gratis',
        description: 'En pedidos mayores a $20.000',
        type: 'free_shipping',
        value: 20000,
        active: true,
      },
      {
        id: 'promo-10',
        name: '10% en bebidas',
        description: 'Descuento en la categoría Bebidas',
        type: 'percent',
        value: 10,
        category: 'Bebidas',
        active: true,
      },
    ],
    coupons: [
      {
        id: 'cupon-bienvenida',
        code: 'FOGON10',
        description: '10% de descuento en el total',
        type: 'percent',
        value: 10,
        minTotal: 0,
        maxUses: 100,
        used: 0,
        active: true,
        expiresAt: null,
      },
      {
        id: 'cupon-fixed',
        code: 'SABOR2000',
        description: '$2000 de descuento',
        type: 'fixed',
        value: 2000,
        minTotal: 10000,
        maxUses: 50,
        used: 0,
        active: true,
        expiresAt: null,
      },
    ],
    orders: [],
  }
}

export function ensureDirs() {
  fs.mkdirSync(dataDir, { recursive: true })
  fs.mkdirSync(uploadsDir, { recursive: true })
}

export function readStore() {
  ensureDirs()
  if (!fs.existsSync(dbPath)) {
    const store = defaultStore()
    writeStore(store)
    return store
  }
  return JSON.parse(fs.readFileSync(dbPath, 'utf8'))
}

export function writeStore(store) {
  ensureDirs()
  fs.writeFileSync(dbPath, JSON.stringify(store, null, 2), 'utf8')
}

export function updateStore(mutator) {
  const store = readStore()
  const next = mutator(store) ?? store
  writeStore(next)
  return next
}
