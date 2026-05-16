# HU: Listar candidatos en proceso para una posición

## Historia de Usuario

**Como** hiring manager de una empresa en LTI,
**quiero** consultar la lista de candidatos que están en proceso de selección para una posición específica,
**para** visualizar de un vistazo el nombre de cada candidato, la fase en la que se encuentra y su puntuación media de entrevistas, y así tomar decisiones informadas sobre el avance del proceso.

---

## Descripción Completa

Implementar el endpoint `GET /positions/:id/candidates` que devuelva todos los candidatos con una aplicación activa para la posición indicada.

Para cada candidato se debe calcular y devolver:

1. **Nombre completo**: concatenación de `Candidate.firstName` y `Candidate.lastName`.
2. **Fase actual del proceso**: nombre del `InterviewStep` al que apunta `Application.currentInterviewStep`.
3. **Puntuación media**: media aritmética de los campos `Interview.score` de todas las entrevistas asociadas a la `Application` de ese candidato para esa posición. Solo se promedian las entrevistas que tienen un `score` no nulo. Si no existen entrevistas con puntuación, devolver `null`.

La query debe resolver toda la información en una sola consulta a base de datos (Prisma con `include`/`select` anidados), evitando N+1 queries.

---

## Criterios de Aceptación

| # | Criterio |
|---|----------|
| AC-1 | Dado un `positionId` válido con aplicaciones, el endpoint devuelve `200` con un array de candidatos con `fullName`, `currentInterviewStep` y `averageScore`. |
| AC-2 | El campo `averageScore` es la media aritmética de los `score` no nulos de las entrevistas de esa aplicación, redondeada a un decimal. |
| AC-3 | Si un candidato no tiene ninguna entrevista con `score`, `averageScore` es `null`. |
| AC-4 | Dado un `positionId` válido sin aplicaciones, el endpoint devuelve `200` con un array vacío `[]`. |
| AC-5 | Dado un `positionId` que no existe en la tabla `Position`, el endpoint devuelve `404` con `{ error: "Position not found" }`. |
| AC-6 | Dado un `positionId` con formato no numérico (ej: `"abc"`), el endpoint devuelve `400` con `{ error: "Invalid ID format" }`. |
| AC-7 | No se exponen campos internos ni datos sensibles del candidato (email, phone, address, IDs internos de aplicación). |

---

## Contrato HTTP

### Request

| Campo | Valor |
|-------|-------|
| **Método** | `GET` |
| **URL** | `/positions/:id/candidates` |
| **Path param** | `id` — ID numérico de la posición (`Position.id`) |
| **Body** | Sin body |
| **Content-Type** | N/A |

### Response exitosa — `200 OK`

```json
[
  {
    "fullName": "John Doe",
    "currentInterviewStep": "Technical Interview",
    "averageScore": 4.5
  },
  {
    "fullName": "Jane Smith",
    "currentInterviewStep": "Initial Screening",
    "averageScore": null
  }
]
```

### Tipos de la response

```typescript
interface PositionCandidateResponse {
  fullName: string;
  currentInterviewStep: string;
  averageScore: number | null;
}

// Response body: PositionCandidateResponse[]
```

---

## Tablas y Campos Implicados

| Tabla | Campos utilizados | Rol en la query |
|-------|-------------------|-----------------|
| **Position** | `id` | Validar existencia de la posición |
| **Application** | `positionId`, `candidateId`, `currentInterviewStep` | Filtrar aplicaciones por posición, obtener paso actual |
| **Candidate** | `id`, `firstName`, `lastName` | Obtener nombre completo |
| **InterviewStep** | `id`, `name` | Resolver nombre del paso actual |
| **Interview** | `applicationId`, `score` | Calcular puntuación media |

### Camino relacional

```
Position.id
  → Application (WHERE positionId = :id)
    → Candidate (via candidateId) → firstName, lastName
    → InterviewStep (via currentInterviewStep) → name
    → Interview[] (via applicationId) → score
```

---

## Ficheros a Modificar / Crear

Siguiendo la arquitectura en capas documentada en `backend/documentation/proyecto.md` y las reglas de `backend/documentation/buenas-practicas.md`:

| Capa | Fichero | Acción | Detalle |
|------|---------|--------|---------|
| **Routes** | `src/routes/positionRoutes.ts` | **Crear** | Definir `router.get('/:id/candidates', ...)` |
| **Presentation** | `src/presentation/controllers/positionController.ts` | **Crear** | `getCandidatesByPosition`: parsear param, llamar al servicio, manejar response/errores |
| **Application** | `src/application/services/positionService.ts` | **Crear** | `getCandidatesByPositionId(id)`: validar existencia de posición, obtener aplicaciones con relaciones, calcular `averageScore`, mapear a DTO de respuesta |
| **Domain** | `src/domain/models/Position.ts` | **Modificar** | Añadir método estático `findWithApplicationsAndCandidates(id)` que ejecute la query Prisma con `include` anidados |
| **Entry point** | `src/index.ts` | **Modificar** | Registrar `positionRoutes` con `app.use('/positions', positionRoutes)` |
| **API Spec** | `api-spec.yaml` | **Modificar** | Añadir path `/positions/{id}/candidates` con schema de respuesta |

---

## Errores Esperados y Códigos HTTP

| Escenario | Código | Body |
|-----------|--------|------|
| `id` no numérico o negativo | `400` | `{ "error": "Invalid ID format" }` |
| Posición no encontrada en BD | `404` | `{ "error": "Position not found" }` |
| Error inesperado del servidor / BD | `500` | `{ "error": "Internal Server Error" }` |

---

## Requisitos No Funcionales

### Seguridad
- No exponer datos sensibles del candidato: `email`, `phone`, `address`, `id` del candidato ni IDs internos de `Application` o `Interview`.
- El endpoint es de solo lectura; no modifica estado.

### Rendimiento
- Resolver la información en una sola query Prisma (evitar N+1).
- Para posiciones con alto volumen de aplicaciones, el cálculo de media se realiza en la capa de aplicación sobre los datos ya cargados en memoria.

### Validación
- Validar que el path param `id` sea un entero positivo antes de consultar la BD.
- Devolver error `400` antes de ejecutar queries si el formato es inválido.

### Exposición mínima de datos
- La respuesta solo contiene los tres campos definidos en el contrato (`fullName`, `currentInterviewStep`, `averageScore`).
- No incluir datos de la posición, de la empresa ni de los entrevistadores.

---

## Documentación a Actualizar

| Documento | Cambio |
|-----------|--------|
| `backend/api-spec.yaml` | Añadir el path `/positions/{id}/candidates` con request, response y errores |
| `backend/documentation/proyecto.md` | Añadir el nuevo endpoint a la tabla de "Endpoints de la API" (sección 6) |

---

## Tests Backend Recomendados

### Tests unitarios

| # | Test | Tipo |
|---|------|------|
| T-1 | `positionService.getCandidatesByPositionId` devuelve array con datos correctos para posición con aplicaciones | Unit |
| T-2 | `positionService.getCandidatesByPositionId` devuelve array vacío para posición sin aplicaciones | Unit |
| T-3 | `positionService.getCandidatesByPositionId` lanza error si la posición no existe | Unit |
| T-4 | Cálculo de `averageScore`: media correcta con múltiples entrevistas puntuadas | Unit |
| T-5 | Cálculo de `averageScore`: devuelve `null` si ninguna entrevista tiene `score` | Unit |
| T-6 | Cálculo de `averageScore`: ignora entrevistas con `score: null` en el promedio | Unit |
| T-7 | Validación del param `id`: rechaza strings no numéricos | Unit |
| T-8 | Validación del param `id`: rechaza valores negativos y cero | Unit |

### Tests de integración

| # | Test | Tipo |
|---|------|------|
| T-9 | `GET /positions/:id/candidates` con posición válida devuelve `200` con estructura correcta | Integration |
| T-10 | `GET /positions/:id/candidates` con posición inexistente devuelve `404` | Integration |
| T-11 | `GET /positions/:id/candidates` con `id` no numérico devuelve `400` | Integration |
| T-12 | La respuesta no contiene campos sensibles (`email`, `phone`, `address`, IDs internos) | Integration |
| T-13 | `GET /positions/:id/candidates` con posición sin aplicaciones devuelve `200` y `[]` | Integration |

---

## Definition of Done

- [x] Endpoint `GET /positions/:id/candidates` implementado y accesible.
- [x] Respuesta conforme al contrato HTTP definido (estructura JSON, tipos, campos).
- [x] Validación de path param con respuesta `400` para formatos inválidos.
- [x] Respuesta `404` cuando la posición no existe.
- [x] `averageScore` calculado correctamente: media de `score` no nulos, redondeado a 1 decimal, `null` si no hay scores.
- [x] No se exponen datos sensibles ni campos fuera del contrato.
- [x] Query Prisma sin problema N+1.
- [x] Rutas registradas en `index.ts`.
- [x] `api-spec.yaml` actualizado con el nuevo endpoint.
- [x] `backend/documentation/proyecto.md` actualizado con el nuevo endpoint.
- [x] Tests unitarios y de integración implementados y pasando (T-1 a T-13).
- [x] Build (`npm run build`) exitoso sin errores de TypeScript.
