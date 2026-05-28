# Prisma Rules

El proyecto utiliza:
- Prisma ORM
- PostgreSQL

## Reglas generales

- usar Prisma exclusivamente
- evitar SQL raw salvo necesidad extrema
- respetar schema.prisma actual
- no modificar modelos sin autorización

## Relaciones

Mantener relaciones correctas entre:
- User
- FossilRecord
- FossilImage
- Validation

## ENUMS

Usar enums existentes:
- UserRole
- ApprovalStatus
- FossilType
- MaterialType
- PlaceType
- AgeRange
- BuildingRelation

## Queries

Preferir:
- include
- select
- where
- orderBy

Evitar:
- queries innecesarias
- lógica compleja repetida

## Seguridad

Nunca devolver:
- password

## Migraciones

Usar:
npx prisma migrate dev

No modificar tablas manualmente en PostgreSQL.