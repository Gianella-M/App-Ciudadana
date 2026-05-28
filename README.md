# Fósiles Urbanos Corrientes - Ciencia Comunitaria

Plataforma colaborativa de ciencia ciudadana para el registro y validación científica de fósiles urbanos en la provincia de Corrientes, Argentina.

## 📋 Descripción del Proyecto

Sistema web full-stack que permite a ciudadanos registrar hallazgos fósiles mediante fotografías y geolocalización, con validación científica por expertos antes de su publicación pública.

## 🎯 Objetivos

- Facilitar el registro ciudadano de fósiles urbanos
- Validar científicamente los hallazgos mediante expertos
- Crear un mapa interactivo de fósiles aprobados
- Gestionar roles y permisos para diferentes tipos de usuarios
- Mantener un sistema escalable y modular

## 👥 Roles del Sistema

### SUPER_ADMIN
- Backup y restore de base de datos
- Gestión completa del sistema
- Administración de usuarios
- Estadísticas generales

### EXPERTO
- Aprobar/rechazar hallazgos
- Editar clasificación científica
- Moderar publicaciones

### OPERADOR
- Cargar registros manualmente
- Editar información básica

### CIUDADANO
- Registrarse/login
- Cargar observaciones
- Subir imágenes
- Consultar publicaciones aprobadas

## 🛠 Stack Tecnológico

### Frontend
- **React 18** - Framework UI
- **TypeScript** - Tipado estático
- **Vite** - Build tool
- **Tailwind CSS** - Estilos
- **React Router DOM** - Enrutamiento
- **Axios** - Cliente HTTP
- **React Leaflet + Leaflet** - Mapas interactivos
- **Zustand** - Gestión de estado
- **PWA** - Progressive Web App

### Backend
- **Node.js** - Runtime
- **Express.js** - Framework web
- **TypeScript** - Tipado estático
- **Prisma ORM** - ORM para PostgreSQL
- **JWT** - Autenticación
- **Multer** - Upload de archivos
- **bcrypt** - Encriptación de contraseñas
- **dotenv** - Variables de entorno
- **cors** - CORS

### Base de Datos
- **PostgreSQL** - Base de datos relacional
- **Prisma ORM** - Mapeo objeto-relacional

## 📁 Estructura del Proyecto

```
ProyectoFinalCienciaCiudadana/
├── frontend/                 # Aplicación React
│   ├── src/
│   │   ├── components/      # Componentes reutilizables
│   │   ├── pages/          # Páginas de la aplicación
│   │   ├── layouts/        # Layouts comunes
│   │   ├── routes/         # Configuración de rutas
│   │   ├── services/       # Servicios API
│   │   ├── hooks/          # Custom hooks
│   │   ├── context/        # Context API
│   │   ├── types/          # Tipos TypeScript
│   │   ├── utils/          # Utilidades
│   │   ├── assets/         # Assets estáticos
│   │   ├── styles/         # Estilos globales
│   │   └── maps/           # Componentes de mapas
│   ├── public/
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   └── vite.config.ts
│
├── backend/                 # API Express
│   ├── src/
│   │   ├── config/         # Configuración
│   │   ├── controllers/    # Controladores
│   │   ├── routes/         # Rutas API
│   │   ├── middlewares/    # Middlewares
│   │   ├── services/       # Lógica de negocio
│   │   ├── prisma/         # Cliente Prisma
│   │   ├── utils/          # Utilidades
│   │   ├── types/          # Tipos TypeScript
│   │   ├── uploads/        # Archivos subidos
│   │   └── app.ts          # Entry point
│   ├── prisma/
│   │   └── schema.prisma  # Esquema de BD
│   ├── package.json
│   └── tsconfig.json
│
├── .gitignore
├── README.md
└── .env.example
```

## 🚀 Instalación y Configuración

### Prerrequisitos

- Node.js 18+
- PostgreSQL 14+
- Git

### Configuración de Variables de Entorno

#### Backend
```bash
cd backend
cp .env.example .env
```
Editar `.env` con:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/fosiles_urbanos"
JWT_SECRET="tu-secret-jwt-aqui"
JWT_EXPIRES_IN="7d"
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
```

#### Frontend
```bash
cd frontend
cp .env.example .env
```
Editar `.env` con:
```env
VITE_API_URL=http://localhost:5000/api
VITE_MAP_TILE_LAYER=https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png
```

### Instalación de Dependencias

```bash
# Backend
cd backend
npm install

# Frontend
cd frontend
npm install
```

### Configuración de Base de Datos

```bash
cd backend
npx prisma generate
npx prisma migrate dev --name init
npx prisma db seed  # Opcional: para datos iniciales
```

### Ejecución del Proyecto

```bash
# Backend (terminal 1)
cd backend
npm run dev

# Frontend (terminal 2)
cd frontend
npm run dev
```

El frontend estará disponible en `http://localhost:5173`
El backend estará disponible en `http://localhost:5000`

## 🔄 Flujo de Trabajo Git

### Ramas

- `main` - Producción
- `develop` - Desarrollo integrado
- `feature/*` - Nuevas funcionalidades
- `bugfix/*` - Corrección de bugs
- `hotfix/*` - Correcciones urgentes en producción

### Convenciones de Commits

```
feat: añadir nueva funcionalidad
fix: corregir bug
docs: actualizar documentación
style: cambios de formato/código
refactor: refactorización
test: añadir tests
chore: tareas de mantenimiento
```

Ejemplo:
```
feat(auth): implementar login con JWT
fix(map): corregir error en geolocalización
docs: actualizar README con instrucciones de instalación
```

### Pull Requests

1. Crear rama desde `develop`
2. Desarrollar la funcionalidad
3. Hacer commits descriptivos
4. Crear PR hacia `develop`
5. Solicitar revisión de al menos 1 compañero
6. Resolver conflictos si existen
7. Merge después de aprobación

## 👨‍💻 División de Tareas (3 Desarrolladores)

### Desarrollador 1: Frontend
- Componentes UI reutilizables
- Páginas y layouts
- Integración con mapas Leaflet
- Formularios de registro
- Estado global (Zustand)
- Responsive design

### Desarrollador 2: Backend
- API REST endpoints
- Autenticación y autorización
- Lógica de negocio
- Upload de imágenes
- Middleware de seguridad
- Manejo de errores

### Desarrollador 3: Base de Datos + Dashboard
- Diseño de esquema Prisma
- Migraciones y seeds
- Dashboard administrativo
- Estadísticas y reportes
- Validación científica
- Optimización de queries

## 📡 API Endpoints

### Autenticación
- `POST /api/auth/register` - Registro de usuario
- `POST /api/auth/login` - Inicio de sesión
- `POST /api/auth/refresh` - Refrescar token
- `POST /api/auth/logout` - Cerrar sesión

### Usuarios
- `GET /api/users/profile` - Obtener perfil
- `PUT /api/users/profile` - Actualizar perfil
- `GET /api/users` - Listar usuarios (admin)

### Fósiles
- `POST /api/fossils` - Crear registro
- `GET /api/fossils` - Listar registros
- `GET /api/fossils/:id` - Obtener registro
- `PUT /api/fossils/:id` - Actualizar registro
- `DELETE /api/fossils/:id` - Eliminar registro
- `GET /api/fossils/approved` - Fósiles aprobados (público)

### Expertos
- `PUT /api/experts/fossils/:id/approve` - Aprobar fósil
- `PUT /api/experts/fossils/:id/reject` - Rechazar fósil
- `GET /api/experts/pending` - Fósiles pendientes

### Admin
- `GET /api/admin/stats` - Estadísticas
- `POST /api/admin/backup` - Backup BD
- `POST /api/admin/restore` - Restore BD
- `GET /api/admin/users` - Gestión usuarios

### Uploads
- `POST /api/uploads/image` - Subir imagen

## 🔐 Seguridad

- Autenticación JWT con tokens de acceso y refresh
- Encriptación de contraseñas con bcrypt
- Validación de inputs
- Sanitización de datos
- CORS configurado
- Rate limiting (recomendado para producción)
- HTTPS obligatorio en producción

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

## 📱 PWA

La aplicación está configurada como Progressive Web App para funcionar offline y ser instalable en dispositivos móviles.

## 🎨 Diseño

Paleta de colores inspirada en geología y naturaleza:
- Tonos piedra/gris
- Verdes suaves
- Marrones claros
- Detalles naturales

## 🚀 Mejoras Futuras

- [ ] Notificaciones push para validaciones
- [ ] Sistema de comentarios en fósiles
- [ ] Gamificación con insignias
- [ ] Exportación de datos en CSV/GeoJSON
- [ ] Integración con redes sociales
- [ ] Modo offline completo
- [ ] Cámara integrada en app móvil
- [ ] Reconocimiento de imágenes con IA
- [ ] API pública para terceros
- [ ] Dashboard de estadísticas avanzado
- [ ] Sistema de reportes
- [ ] Multi-idioma (español/inglés)

## 📄 Licencia

Este proyecto es desarrollado como Proyecto Final de Carrera universitario.

## 👨‍🏫 Contacto

Para consultas sobre el proyecto, contactar con el equipo de desarrollo.

---

**Nota:** Este proyecto sigue principios de arquitectura limpia, modularización y buenas prácticas de desarrollo para facilitar el mantenimiento y escalabilidad.
=======
# App-Ciudadana


Edit 1: Hola
>>>>>>> a076ddda3c56b4797cd6880fe1ea65b7baded854
