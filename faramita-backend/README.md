# faramita-backend

Spring Boot + MyBatis backend for Faramita GUIDE management.

## Defaults

- Port: `8081`
- Package: `online.faramita.backend`
- Database: `faramita`

## Setup

1. Execute `sql/01_schema.sql`
2. Execute `sql/02_seed_admin.sql`
3. Start the app:

```powershell
mvn spring-boot:run
```

## Main endpoints

- `POST /api/admin/auth/login`
- `GET /api/admin/auth/me`
- `POST /api/admin/auth/logout`
- `GET /api/admin/guides`
- `GET /api/admin/guides/{id}`
- `POST /api/admin/guides`
- `PUT /api/admin/guides/{id}`
- `GET /api/public/guides`
- `GET /api/public/guides/{slug}`
