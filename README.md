# FOGÓN — Tienda online para locales de comida

App con tienda pública + backend + panel de administración.

## Cómo correrlo

```bash
npm install
npm run dev
```

- Tienda: http://localhost:5173
- Admin: http://localhost:5173/admin
- API: http://localhost:3001

### Acceso admin

- Usuario: `admin`
- Contraseña: `fogon123`

## Qué podés configurar en /admin

- Productos (nombre, descripción, precio, stock, categoría)
- Imagen por producto (se muestra en la tienda)
- Horarios de atención
- Métodos de pago
- Promos
- Cupones de descuento
- Pedidos recibidos

## Scripts

```bash
npm run dev      # API + frontend juntos
npm run build    # build de producción
npm start        # sirve API (+ frontend si ya corriste build)
```
