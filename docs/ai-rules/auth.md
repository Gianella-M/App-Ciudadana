# Authentication Rules

El sistema utiliza:
- JWT Authentication
- bcrypt
- Context API
- localStorage
- rutas protegidas

## Reglas JWT

El token debe incluir:
- userId
- email
- role

Nunca incluir:
- password

## Backend

Implementar:
- login
- register
- verifyToken middleware
- role middleware
- manejo correcto de errores

## Frontend

Implementar:
- AuthContext
- useAuth hook
- persistencia de sesión
- logout funcional
- ProtectedRoute

## Axios

Usar interceptor para:
Authorization: Bearer <token>

## Roles

Roles válidos:
- SUPER_ADMIN
- EXPERTO
- OPERADOR
- CIUDADANO

## Seguridad

- passwords siempre hasheadas
- usar bcrypt.compare
- nunca devolver password
- validar token correctamente

## UX

- loading states
- mensajes de error claros
- redirección post-login
- persistencia al refrescar