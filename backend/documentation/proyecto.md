# LTI Backend - Documentación Técnica del Proyecto

## 1. Visión General

**LTI (Talent Tracking System)** es un sistema de seguimiento de talento (ATS) compuesto por un frontend en React y un backend en Express.js con TypeScript. Este documento se centra exclusivamente en el backend.

El backend expone una API REST para la gestión de candidatos, posiciones, procesos de entrevistas y aplicaciones dentro de un flujo de reclutamiento.

---

## 2. Tipo de Arquitectura

El proyecto sigue una **arquitectura en capas inspirada en Clean Architecture / Hexagonal**, con la siguiente separación:

```
src/
├── domain/           → Modelos de dominio (entidades de negocio)
├── application/      → Lógica de aplicación (servicios, validadores)
├── infrastructure/   → Comunicación con infraestructura (actualmente vacío, Prisma vive en los modelos)
├── presentation/     → Controladores (capa de presentación)
├── routes/           → Definición de rutas Express
└── index.ts          → Punto de entrada del servidor
```

### Capas identificadas

| Capa | Directorio | Responsabilidad |
|------|-----------|-----------------|
| **Domain** | `src/domain/models/` | Entidades de negocio con lógica de persistencia integrada (Active Record) |
| **Application** | `src/application/` | Servicios de aplicación y validaciones |
| **Presentation** | `src/presentation/controllers/` | Controladores que manejan peticiones HTTP |
| **Routes** | `src/routes/` | Definición de endpoints Express |
| **Infrastructure** | `src/infrastructure/` | Capa prevista para infraestructura (actualmente sin uso) |

### Patrón dominante: Active Record

Aunque la estructura de carpetas sugiere Clean Architecture, los modelos de dominio implementan el **patrón Active Record**: cada entidad instancia su propio `PrismaClient` y contiene métodos `save()` y `findOne()` que acceden directamente a la base de datos. No existe una capa de repositorios separada.

---

## 3. Stack Tecnológico

| Tecnología | Versión | Propósito |
|-----------|---------|-----------|
| **Node.js** | - | Runtime del servidor |
| **Express.js** | ^4.19.2 | Framework HTTP |
| **TypeScript** | ^4.9.5 | Lenguaje con tipado estático |
| **Prisma** | ^5.13.0 | ORM para PostgreSQL |
| **PostgreSQL** | (Docker) | Base de datos relacional |
| **Multer** | ^1.4.5-lts.1 | Gestión de subida de archivos |
| **dotenv** | ^16.4.5 | Gestión de variables de entorno |
| **CORS** | ^2.8.5 | Middleware de Cross-Origin |
| **Swagger (jsdoc + ui)** | ^6.2.8 / ^5.0.0 | Documentación de API (dependencias instaladas, no implementado) |
| **Jest** | ^29.7.0 | Framework de testing |
| **ts-jest** | ^29.1.2 | Soporte TypeScript para Jest |
| **ESLint** | ^9.2.0 | Linting de código |
| **Prettier** | ^3.2.5 | Formateo de código |
| **Docker Compose** | v3.1 | Orquestación del contenedor de PostgreSQL |

---

## 4. Uso de Prisma

### Configuración

- **Provider**: PostgreSQL
- **Generator**: `prisma-client-js` con targets `native` y `debian-openssl-3.0.x`
- **URL de conexión**: hardcodeada en `schema.prisma` (debería usar `env("DATABASE_URL")`)

### Instancia del cliente

`PrismaClient` se instancia en **múltiples lugares** de forma independiente:

- `src/index.ts` — se inyecta en `req.prisma` mediante middleware (pero no se usa en la práctica)
- Cada modelo de dominio (`Candidate.ts`, `Education.ts`, `WorkExperience.ts`, etc.) crea su propia instancia `new PrismaClient()`

### Seed

El archivo `prisma/seed.ts` puebla la base de datos con datos de ejemplo: una empresa (LTI), dos posiciones, tres candidatos con educación y experiencia, tipos de entrevistas, flujos, pasos, empleados, aplicaciones y entrevistas.

---

## 5. Flujo Interno del Backend

### Flujo de una petición HTTP (ejemplo: POST /candidates)

```
Cliente HTTP
    │
    ▼
Express Router (candidateRoutes.ts)
    │  router.post('/', ...)
    ▼
Controlador (candidateController.ts)
    │  addCandidate(req.body)
    ▼
Servicio (candidateService.ts)
    │  1. validateCandidateData()   ← validator.ts
    │  2. new Candidate(data)
    │  3. candidate.save()          ← Active Record → Prisma → PostgreSQL
    │  4. Guarda Education, WorkExperience, Resume
    ▼
Respuesta JSON al cliente
```

### Flujo de GET /candidates/:id

```
Express Router → getCandidateById (controller)
    → findCandidateById (service)
        → Candidate.findOne(id) (Active Record con includes de relaciones)
```

### Flujo de GET /positions/:id/candidates

```
Express Router (positionRoutes.ts)
    → getCandidatesByPosition (positionController.ts)
        → getCandidatesByPositionId (positionService.ts)
            → Position.findWithApplicationsAndCandidates(id)
            → calculateAverageScore() por aplicación
    → Responde array [{ fullName, currentInterviewStep, averageScore }]
```

### Flujo de PUT /candidates/:id/stage

```
Express Router (candidateRoutes.ts)
    → updateCandidateStageHandler (candidateController.ts)
        → updateCandidateStage (candidateService.ts)
            → validateUpdateStageData()
            → ensureCandidateExists()
            → findCandidateApplication()
            → ensureInterviewStepBelongsToPositionFlow()
            → Application.updateCurrentInterviewStep()
            → mapUpdatedStageResponse()
    → Responde { applicationId, candidateId, positionId, currentInterviewStepId, currentInterviewStep }
```

### Flujo de POST /upload

```
Express → uploadFile (fileUploadService.ts)
    → Multer procesa el archivo
    → Responde con { filePath, fileType }
```

---

## 6. Endpoints de la API

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/` | Health check — devuelve "Hola LTI!" |
| `POST` | `/candidates` | Crear un nuevo candidato con educación, experiencia y CV |
| `GET` | `/candidates/:id` | Obtener un candidato por ID con todas sus relaciones |
| `PUT` | `/candidates/:id/stage` | Actualizar la etapa del proceso de un candidato para una posición |
| `GET` | `/positions/:id/candidates` | Listar candidatos en proceso para una posición (nombre, fase actual, puntuación media) |
| `POST` | `/upload` | Subir un archivo (PDF o DOCX, máx. 10MB) |

### Especificación OpenAPI

El archivo `api-spec.yaml` documenta los endpoints `/candidates` (POST), `/candidates/{id}/stage` (PUT), `/positions/{id}/candidates` (GET) y `/upload` (POST) en formato OpenAPI 3.0. No está integrado con Swagger UI en el servidor a pesar de que las dependencias están instaladas.

---

## 7. Configuración del Proyecto

### TypeScript (`tsconfig.json`)

- **Target**: ES5
- **Module**: CommonJS
- **Strict mode**: activado
- **Output**: `./dist`
- **esModuleInterop**: activado

### Jest (`jest.config.js`)

- Preset: `ts-jest`
- Environment: `node`
- Tests en `src/**/*.test.ts` (unitarios y de controlador)
- Configuración: `roots: ['<rootDir>/src']`, excluye `dist/`
- Suites actuales: `positionService`, `positionController`, `candidateService.stage`, `candidateController.stage`, `validator.stage`

### Scripts NPM

| Script | Comando | Descripción |
|--------|---------|-------------|
| `start` | `node dist/index.js` | Ejecutar build de producción |
| `dev` | `ts-node-dev --respawn --transpile-only src/index.ts` | Desarrollo con hot-reload |
| `build` | `tsc` | Compilar TypeScript |
| `test` | `jest` | Ejecutar tests |
| `prisma:init` | `npx prisma init` | Inicializar Prisma |
| `prisma:generate` | `npx prisma generate` | Generar cliente Prisma |
| `start:prod` | `npm run build && npm start` | Build + start en producción |

### Docker Compose

Define un único servicio `db` con imagen `postgres`, usando variables de entorno del archivo `.env` para `POSTGRES_PASSWORD`, `POSTGRES_USER`, `POSTGRES_DB` y el puerto.
