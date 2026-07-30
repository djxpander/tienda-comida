const TOKEN_KEY = 'fogon_admin_token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null) {
  if (!token) localStorage.removeItem(TOKEN_KEY)
  else localStorage.setItem(TOKEN_KEY, token)
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  auth = false,
): Promise<T> {
  const headers = new Headers(options.headers || {})
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (auth) {
    const token = getToken()
    if (token) headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(path, { ...options, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || 'Error de servidor')
  }
  return data as T
}

export type Product = {
  id: string
  name: string
  description: string
  price: number
  stock: number
  category: string
  image: string
  tag?: string
  available: boolean
}

export type HourRow = {
  day: string
  open: string
  close: string
  enabled: boolean
}

export type PaymentMethod = {
  id: string
  name: string
  enabled: boolean
}

export type Promo = {
  id: string
  name: string
  description: string
  type: string
  value: number
  category?: string | null
  active: boolean
}

export type Coupon = {
  id: string
  code: string
  description: string
  type: 'percent' | 'fixed' | string
  value: number
  minTotal: number
  maxUses: number | null
  used: number
  active: boolean
  expiresAt: string | null
}

export type Catalog = {
  products: Product[]
  hours: HourRow[]
  payments: PaymentMethod[]
  promos: Promo[]
  openNow: boolean
}

export function formatPrice(value: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value)
}

export function imageUrl(src: string) {
  if (!src) return ''
  if (src.startsWith('http') || src.startsWith('blob:')) return src
  return src
}

export const api = {
  login: (username: string, password: string) =>
    request<{ token: string; username: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  me: () => request<{ username: string }>('/api/auth/me', {}, true),
  catalog: () => request<Catalog>('/api/catalog'),
  validateCoupon: (code: string, subtotal: number) =>
    request<{
      code: string
      description: string
      discount: number
      type: string
      value: number
    }>('/api/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code, subtotal }),
    }),
  createOrder: (payload: {
    items: { productId: string; qty: number }[]
    paymentMethodId: string
    couponCode?: string
    customerName?: string
    note?: string
  }) =>
    request<{ id: string; total: number; discount: number }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  products: {
    list: () => request<Product[]>('/api/admin/products', {}, true),
    create: (form: FormData) =>
      request<Product>(
        '/api/admin/products',
        { method: 'POST', body: form },
        true,
      ),
    update: (id: string, form: FormData) =>
      request<Product>(
        `/api/admin/products/${id}`,
        { method: 'PUT', body: form },
        true,
      ),
    remove: (id: string) =>
      request<{ ok: boolean }>(
        `/api/admin/products/${id}`,
        { method: 'DELETE' },
        true,
      ),
  },
  hours: {
    list: () => request<HourRow[]>('/api/admin/hours', {}, true),
    save: (hours: HourRow[]) =>
      request<HourRow[]>('/api/admin/hours', {
        method: 'PUT',
        body: JSON.stringify(hours),
      }, true),
  },
  payments: {
    list: () => request<PaymentMethod[]>('/api/admin/payments', {}, true),
    save: (payments: PaymentMethod[]) =>
      request<PaymentMethod[]>('/api/admin/payments', {
        method: 'PUT',
        body: JSON.stringify(payments),
      }, true),
  },
  promos: {
    list: () => request<Promo[]>('/api/admin/promos', {}, true),
    create: (promo: Partial<Promo>) =>
      request<Promo>('/api/admin/promos', {
        method: 'POST',
        body: JSON.stringify(promo),
      }, true),
    update: (id: string, promo: Partial<Promo>) =>
      request<Promo>(`/api/admin/promos/${id}`, {
        method: 'PUT',
        body: JSON.stringify(promo),
      }, true),
    remove: (id: string) =>
      request<{ ok: boolean }>(`/api/admin/promos/${id}`, {
        method: 'DELETE',
      }, true),
  },
  coupons: {
    list: () => request<Coupon[]>('/api/admin/coupons', {}, true),
    create: (coupon: Partial<Coupon>) =>
      request<Coupon>('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify(coupon),
      }, true),
    update: (id: string, coupon: Partial<Coupon>) =>
      request<Coupon>(`/api/admin/coupons/${id}`, {
        method: 'PUT',
        body: JSON.stringify(coupon),
      }, true),
    remove: (id: string) =>
      request<{ ok: boolean }>(`/api/admin/coupons/${id}`, {
        method: 'DELETE',
      }, true),
  },
  orders: {
    list: () =>
      request<
        {
          id: string
          createdAt: string
          total: number
          status: string
          paymentMethodName: string
          customerName?: string
        }[]
      >('/api/admin/orders', {}, true),
  },
}
