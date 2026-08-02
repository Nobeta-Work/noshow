# noshow

Spring Boot + MyBatis backend for Noshow GUIDE management.

This folder only contains the backend service.

For full project usage, please read the repository root `README.md`.

## Profiles

- Shared config: `src/main/resources/application.yml`
- Dev template: `src/main/resources/application-dev.example.yml`
- Prod template: `src/main/resources/application-prod.example.yml`

Actual local files:

- `application-dev.yml`
- `application-prod.yml`

These real config files are intentionally ignored by Git.

## Run

Development:

```powershell
mvn spring-boot:run "-Dspring-boot.run.profiles=dev"
```

Production:

```powershell
java -jar target/noshow.jar --spring.profiles.active=prod
```

## Database

Fresh installation:

```powershell
mysql -h localhost -P 3306 -u root -p < .\sql\01_schema.sql
```

Upgrade an existing v0.4.x database:

```powershell
mysql -h localhost -P 3306 -u root -p < .\sql\v0.5.0_update.sql
```

Admin initialization:

- If no admin exists, the application can auto-create the first admin from configuration.
- Password will be encrypted with BCrypt.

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
