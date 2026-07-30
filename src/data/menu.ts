export type Category = 'Entradas' | 'Platos' | 'Bebidas' | 'Postres'

export type MenuItem = {
  id: string
  name: string
  description: string
  price: number
  category: Category
  image: string
  tag?: string
}

export const CATEGORIES: Category[] = [
  'Entradas',
  'Platos',
  'Bebidas',
  'Postres',
]

export const MENU: MenuItem[] = [
  {
    id: 'emp-carne',
    name: 'Empanadas de carne',
    description: 'Jugo a cuchillo, cebolla y un toque de comino. Por unidad.',
    price: 1800,
    category: 'Entradas',
    image:
      'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80',
    tag: 'Clásico',
  },
  {
    id: 'provoleta',
    name: 'Provoleta a la parrilla',
    description: 'Queso derretido, orégano y aceite de oliva.',
    price: 7200,
    category: 'Entradas',
    image:
      'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'milanesa',
    name: 'Milanesa napolitana',
    description: 'Con papas fritas, jamón, queso y salsa casera.',
    price: 14500,
    category: 'Platos',
    image:
      'https://images.unsplash.com/photo-1632778149955-e80f8ceca2e8?auto=format&fit=crop&w=800&q=80',
    tag: 'Más pedido',
  },
  {
    id: 'burger',
    name: 'Burger Fogón',
    description: 'Doble smash, cheddar, pickles y salsa de la casa.',
    price: 12800,
    category: 'Platos',
    image:
      'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'ensalada',
    name: 'Ensalada de estación',
    description: 'Hojas verdes, tomate cherry, queso fresco y vinagreta.',
    price: 8900,
    category: 'Platos',
    image:
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'pizza',
    name: 'Pizza muzzarella',
    description: 'Masa a la piedra, mozzarella y orégano. Para compartir.',
    price: 11200,
    category: 'Platos',
    image:
      'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'agua',
    name: 'Agua con gas',
    description: '500 ml, bien fría.',
    price: 2200,
    category: 'Bebidas',
    image:
      'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'limonada',
    name: 'Limonada casera',
    description: 'Limón, menta y un toque de jengibre.',
    price: 3800,
    category: 'Bebidas',
    image:
      'https://images.unsplash.com/photo-1523677011783-c91d1bbe2fdc?auto=format&fit=crop&w=800&q=80',
    tag: 'Fresca',
  },
  {
    id: 'flan',
    name: 'Flan casero',
    description: 'Con dulce de leche y crema.',
    price: 4500,
    category: 'Postres',
    image:
      'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'brownie',
    name: 'Brownie caliente',
    description: 'Chocolate intenso, servido con helado de vainilla.',
    price: 5200,
    category: 'Postres',
    image:
      'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80',
  },
]

export function formatPrice(value: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value)
}
