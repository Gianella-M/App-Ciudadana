# Architecture Rules

## Arquitectura general

El proyecto utiliza arquitectura modular full stack.

Frontend y backend deben mantenerse desacoplados.

## Frontend

Estructura esperada:

src/
├── components/
├── pages/
├── layouts/
├── routes/
├── services/
├── hooks/
├── context/
├── types/
├── utils/
├── maps/

Reglas:
- no colocar lógica en App.tsx
- crear componentes reutilizables
- mantener componentes pequeños
- separar lógica de presentación
- usar hooks personalizados
- evitar duplicación

## Backend

Estructura esperada:

src/
├── controllers/
├── services/
├── routes/
├── middlewares/
├── prisma/
├── utils/
├── types/
├── config/

Reglas:
- controllers livianos
- lógica en services
- middlewares reutilizables
- manejo centralizado de errores
- async/await correctamente

## Reglas generales

- usar TypeScript estricto
- usar nombres claros
- evitar archivos gigantes
- evitar lógica duplicada
- usar imports limpios
- usar arquitectura escalable

## Trabajo colaborativo

El proyecto será desarrollado por 3 personas.

El código debe:
- minimizar conflictos Git
- mantener separación clara
- permitir trabajo simultáneo