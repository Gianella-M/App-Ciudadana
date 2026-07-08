# CHECKLIST DE DESPLIEGUE - FÓSILES URBANOS

## VARIABLES DE ENTORNO

### Backend (.env)
- [ ] DATABASE_URL configurada con PostgreSQL
- [ ] PORT configurado (default: 3000)
- [ ] NODE_ENV configurado (development/production)
- [ ] JWT_SECRET configurado con valor seguro
- [ ] CORS_ORIGIN configurado con URL del frontend

### Frontend (.env)
- [ ] VITE_API_URL configurada con URL del backend
- [ ] VITE_MAP_TILE_LAYER configurado (opcional, usa OpenStreetMap por defecto)

## BASE DE DATOS

### PostgreSQL
- [ ] Servidor PostgreSQL configurado y accesible
- [ ] Base de datos creada
- [ ] Usuario con permisos configurado
- [ ] Conexión de red permitida (firewall)

### Prisma
- [ ] `npx prisma generate` ejecutado
- [ ] Migraciones aplicadas: `npx prisma migrate deploy`
- [ ] Seed ejecutado (opcional): `npx prisma db seed`

## BACKEND

### Dependencias
- [ ] `npm install` ejecutado
- [ ] TypeScript compilado: `npm run build`
- [ ] Dependencias de producción instaladas

### Configuración
- [ ] CORS configurado correctamente
- [ ] Multer configurado para uploads
- [ ] Directorio uploads existe y tiene permisos de escritura
- [ ] JWT middleware configurado
- [ ] Rate limiting configurado (recomendado)

### Servicios
- [ ] Puerto disponible
- [ ] Proceso de PM2 o systemd configurado
- [ ] Logs configurados
- [ ] Health check endpoint configurado

## FRONTEND

### Dependencias
- [ ] `npm install` ejecutado
- [ ] TypeScript compilado: `npm run build`
- [ ] Build optimizado para producción

### Configuración
- [ ] API URL apunta al backend de producción
- [ ] Router configurado para modo producción
- [ ] Assets optimizados (imágenes, fonts)
- [ ] PWA configurado (opcional)

### Servicios
- [ ] Servidor web configurado (Nginx/Apache)
- [ ] HTTPS configurado con certificado SSL
- [ ] Gzip compression habilitado
- [ ] Cache headers configurados

## SEGURIDAD

### General
- [ ] HTTPS obligatorio en producción
- [ ] Headers de seguridad configurados (CSP, HSTS, X-Frame-Options)
- [ ] Variables de entorno no expuestas
- [ ] Secrets no en código fuente

### Backend
- [ ] JWT_SECRET es fuerte y único
- [ ] Rate limiting en endpoints de autenticación
- [ ] Validación de inputs en todos los endpoints
- [ ] Sanitización de datos de usuario

### Frontend
- [ ] XSS prevention implementado
- [ ] CSRF tokens configurados
- [ ] Content Security Policy configurado
- [ ] Cookies con flags Secure y HttpOnly

## MONITOREO Y LOGS

### Backend
- [ ] Sistema de logging configurado
- [ ] Logs de errores capturados
- [ ] Logs de acceso configurados
- [ ] Monitor de performance (opcional)

### Frontend
- [ ] Error tracking configurado (Sentry, etc.)
- [ ] Analytics configurado (opcional)
- [ ] Performance monitoring (opcional)

## TESTING

### Backend
- [ ] Tests unitarios ejecutados
- [ ] Tests de integración ejecutados
- [ ] Tests de API ejecutados

### Frontend
- [ ] Tests unitarios ejecutados
- [ ] Tests E2E ejecutados (Playwright/Cypress)
- [ ] Tests de accesibilidad ejecutados

## BACKUP Y RECUPERACIÓN

### Base de Datos
- [ ] Backups automáticos configurados
- [ ] Retención de backups configurada
- [ ] Procedimiento de restore documentado
- [ ] Backups almacenados en ubicación segura

### Archivos
- [ ] Backups de uploads configurados
- [ ] CDN para imágenes (opcional)
- [ ] Procedimiento de migración de archivos

## DOCUMENTACIÓN

### Deploy
- [ ] Documentación de despliegue actualziada
- [ ] Procedimiento de rollback documentado
- [ ] Contactos de emergencia actualizados

### Usuario
- [ ] README actualizado con instrucciones
- [ ] Guía de configuración actualizada
- [ ] Changelog de versión

## POST-DEPLOY

### Verificación
- [ ] Backend responde en puerto configurado
- [ ] Frontend carga correctamente
- [ ] Login/registro funcionan
- [ ] Subida de imágenes funciona
- [ ] Mapa carga correctamente
- [ ] Todos los dashboards funcionan
- [ ] Emails de configuración enviados

### Monitoreo
- [ ] Servidor monitoreado
- [ ] Alertas configuradas
- [ ] Métricas de performance revisadas
- [ ] Logs revisados por errores

## ROLLBACK PLAN

### Backend
- [ ] Versión anterior respaldada
- [ ] Comando de rollback documentado
- [ ] Tiempo máximo de downtime estimado

### Frontend
- [ ] Build anterior respaldado
- [ ] Comando de rollback documentado
- [ ] Tiempo máximo de downtime estimado

## CONTACTOS

- [ ] Equipo de desarrollo notificado
- [ ] Equipo de operaciones notificado
- [ ] Stakeholders notificados
