# LTI Backend - Buenas Prácticas y Reglas de Desarrollo

## 1. Convenciones de Código Existentes

### Nomenclatura

| Elemento | Convención | Ejemplo |
|----------|-----------|---------|
| Archivos de modelos | PascalCase | `Candidate.ts`, `WorkExperience.ts` |
| Archivos de servicios | camelCase | `candidateService.ts`, `fileUploadService.ts` |
| Archivos de controladores | camelCase | `candidateController.ts` |
| Archivos de rutas | camelCase | `candidateRoutes.ts` |
| Clases | PascalCase | `class Candidate`, `class Education` |
| Métodos y funciones | camelCase | `addCandidate()`, `findCandidateById()` |
| Variables | camelCase | `candidateData`, `savedCandidate` |
| Constantes (regex) | UPPER_SNAKE_CASE | `NAME_REGEX`, `EMAIL_REGEX` |
| Campos de BD | camelCase | `firstName`, `candidateId`, `startDate` |
| Tablas de BD | PascalCase | `Candidate`, `WorkExperience` |

### Estructura de archivos

```
src/
├── index.ts                          → Punto de entrada y configuración Express
├── domain/
│   └── models/
│       ├── Candidate.ts              → Un archivo por entidad
│       ├── Education.ts
│       └── ...
├── application/
│   ├── services/
│   │   ├── candidateService.ts       → Candidatos y actualización de etapa
│   │   ├── positionService.ts        → Listado de candidatos por posición
│   │   └── fileUploadService.ts
│   └── validator.ts                  → Validaciones centralizadas
├── presentation/
│   └── controllers/
│       ├── candidateController.ts    → Candidatos y PUT /:id/stage
│       └── positionController.ts     → GET /positions/:id/candidates
├── routes/
│   ├── candidateRoutes.ts
│   └── positionRoutes.ts
└── infrastructure/                   → (Reservado para repos/adapters)
```

### Tests

Los tests viven junto al código que prueban, con sufijo `.test.ts` o `.stage.test.ts` cuando agrupan casos de una HU concreta:

```
src/application/services/positionService.test.ts
src/application/services/candidateService.stage.test.ts
src/presentation/controllers/positionController.test.ts
```
```

---

## 2. Patrones de Diseño en Uso

### Active Record

Cada modelo de dominio encapsula tanto el estado como la lógica de persistencia. Los modelos contienen métodos `save()` (create/update) y `findOne()` (read).

```typescript
// Patrón Active Record: el modelo gestiona su propia persistencia
const candidate = new Candidate(data);
await candidate.save();

const found = await Candidate.findOne(id);
```

**Regla**: Al crear nuevos modelos, seguir este patrón con métodos `save()` y `static findOne()`.

### Service Layer

La capa de servicios (`application/services/`) orquesta la lógica de negocio: valida datos, instancia modelos y coordina la persistencia de entidades relacionadas.

### Controller Pattern

Los controladores (`presentation/controllers/`) manejan la transformación request/response HTTP y delegan la lógica al servicio correspondiente.

### Errores de dominio en servicios

Los servicios exponen clases de error tipadas que el controlador mapea a códigos HTTP:

| Error | Servicio | HTTP |
|-------|----------|------|
| `PositionNotFoundError` | `positionService` | 404 |
| `CandidateNotFoundError` | `candidateService` | 404 |
| `ApplicationNotFoundError` | `candidateService` | 404 |
| `InterviewStepFlowMismatchError` | `candidateService` | 400 |

Usar `Object.setPrototypeOf` en las clases de error por compatibilidad con `instanceof` en target ES5.

### Extract Method en servicios

Cuando un caso de uso tiene varios pasos de validación u orquestación, extraer funciones privadas con nombres que expresen intención (`ensure*`, `find*`, `map*`). Ejemplo en `updateCandidateStage`:

- `ensureCandidateExists` — comprueba que el candidato existe
- `findCandidateApplication` — localiza la aplicación o lanza error
- `ensureInterviewStepBelongsToPositionFlow` — valida coherencia de negocio
- `mapUpdatedStageResponse` — construye el DTO de respuesta

La función pública exportada queda como orquestador legible; la lógica de negocio y el contrato HTTP no cambian.

En `positionService`, `calculateAverageScore` ya sigue el mismo criterio para el GET de candidatos por posición.

---

## 3. Reglas de Desarrollo del Proyecto

### 3.1 Estructura de capas

Al añadir una nueva funcionalidad, crear los archivos siguiendo la estructura:

1. **Modelo** en `domain/models/NombreEntidad.ts`
2. **Servicio** en `application/services/nombreEntidadService.ts`
3. **Controlador** en `presentation/controllers/nombreEntidadController.ts`
4. **Rutas** en `routes/nombreEntidadRoutes.ts`
5. **Registrar** las rutas en `index.ts`

### 3.2 Modelos de dominio

- Cada modelo debe tener un constructor que acepte un objeto de datos
- Implementar método `save()` para create/update (discriminar por presencia de `id`)
- Implementar método estático `findOne(id)` para lectura
- Los campos opcionales deben marcarse con `?` en TypeScript

### 3.3 Validaciones

- Las validaciones de entrada se centralizan en `application/validator.ts`
- Cada tipo de dato tiene su función de validación dedicada
- Las validaciones lanzan `Error` con mensajes descriptivos
- Las longitudes máximas de campos deben coincidir con las del schema de Prisma

### 3.4 Manejo de errores

El proyecto sigue este patrón de manejo de errores:

```typescript
try {
    // Lógica de negocio
} catch (error: unknown) {
    if (error instanceof Error) {
        res.status(400).json({ message: error.message });
    } else {
        res.status(500).json({ message: "An unexpected error occurred" });
    }
}
```

- Errores de Prisma (`P2002` unique constraint, `P2025` record not found) se capturan y traducen a mensajes de usuario
- Existe un middleware global de errores en `index.ts` como red de seguridad

### 3.5 API REST

- Los endpoints siguen la convención REST: `/<recurso>` para colecciones, `/<recurso>/:id` para elementos
- Respuestas exitosas de creación usan código `201`
- Respuestas de error usan `400` (validación), `404` (no encontrado), `500` (error interno)
- El body se parsea como JSON mediante `express.json()`

### 3.6 Base de datos

- Las migraciones se gestionan con `npx prisma migrate dev`
- El cliente de Prisma se regenera con `npx prisma generate`
- Los datos de prueba se cargan con `ts-node prisma/seed.ts`

---

## 4. Buenas Prácticas Existentes

### Lo que se hace bien

1. **Separación en capas**: La estructura de carpetas define claramente las responsabilidades de cada capa (domain, application, presentation, routes).

2. **Validación de entrada centralizada**: Toda la validación de datos de candidatos se realiza en un único archivo (`validator.ts`) con funciones granulares por tipo de dato.

3. **Manejo de errores de Prisma**: El servicio de candidatos captura errores específicos de Prisma (como `P2002` para duplicados de email) y los traduce a mensajes comprensibles.

4. **TypeScript estricto**: El `tsconfig.json` tiene `strict: true` activado, lo que fuerza un tipado más robusto.

5. **Filtrado de archivos**: El servicio de upload filtra por tipo MIME y limita el tamaño a 10MB.

6. **Especificación OpenAPI**: Existe un archivo `api-spec.yaml` que documenta formalmente los endpoints.

7. **Herramientas de calidad**: ESLint y Prettier están configurados como dependencias de desarrollo.

8. **CORS configurado**: El middleware de CORS está habilitado para el frontend local.

9. **Variables de entorno**: Docker Compose utiliza variables de entorno para la configuración de la base de datos.

10. **Funciones extraídas en servicios**: `positionService` y `candidateService` separan cálculo, validación y mapeo en funciones con responsabilidad única.

11. **Cobertura de tests**: Los endpoints `GET /positions/:id/candidates` y `PUT /candidates/:id/stage` tienen tests unitarios y de controlador.

---

## 5. Guía Rápida para Nuevos Desarrolladores

### Añadir un nuevo recurso (ejemplo: "Department")

1. **Definir el modelo en Prisma**:
   - Añadir el modelo en `prisma/schema.prisma`
   - Ejecutar `npx prisma migrate dev --name add_department`
   - Ejecutar `npx prisma generate`

2. **Crear el modelo de dominio**:
   - `src/domain/models/Department.ts` con constructor, `save()` y `findOne()`

3. **Crear validaciones**:
   - Añadir funciones de validación en `application/validator.ts` o crear un archivo dedicado

4. **Crear el servicio**:
   - `src/application/services/departmentService.ts`

5. **Crear el controlador**:
   - `src/presentation/controllers/departmentController.ts`

6. **Crear las rutas**:
   - `src/routes/departmentRoutes.ts`

7. **Registrar las rutas**:
   - En `src/index.ts`: `app.use('/departments', departmentRoutes);`

8. **Actualizar la especificación**:
   - Añadir los endpoints en `api-spec.yaml`

### Comandos útiles

```bash
# Desarrollo
npm run dev                         # Servidor con hot-reload

# Base de datos
npx prisma migrate dev              # Crear/aplicar migración
npx prisma generate                 # Regenerar cliente
npx prisma studio                   # UI web para la BD
ts-node prisma/seed.ts              # Cargar datos de ejemplo

# Build y producción
npm run build                       # Compilar TypeScript
npm start                           # Iniciar servidor compilado

# Testing
npm test                            # Ejecutar tests

# Docker
docker-compose up -d                # Levantar PostgreSQL
docker-compose down                 # Parar PostgreSQL
```
