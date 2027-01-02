# Brin - Sistema contable automatizado

Contabilidad por partida doble para uso personal. Moneda base CUP, con USD, EUR y MLC.

Stack: Next.js (App Router) + Supabase (Postgres y Auth) + Vercel.

## Puesta en marcha
1. Crear un proyecto en Supabase y ejecutar `supabase/schema.sql` en el SQL Editor.
2. Copiar `.env.example` a `.env.local` con la URL y la clave anon del proyecto.
3. `npm install` y `npm run dev`.

## Estado
- [x] Paso 1: base, login, plan de cuentas
- [x] Paso 2: registro de asientos
- [x] Rediseño visual: tema oscuro/claro, cristal, barra inferior, PWA
- [x] Paso 3: libro mayor por cuenta y balance de comprobacion
- [x] Anular y editar asientos (ejecutar supabase/paso-4-anular-editar.sql)
- [x] Filtro por fechas en el libro mayor
- [x] Estado de resultados mensual
- [x] Despliegue en Vercel
