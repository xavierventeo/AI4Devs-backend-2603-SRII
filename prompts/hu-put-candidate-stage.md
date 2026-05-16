# HU: Actualizar la etapa del proceso de un candidato

## Historia de Usuario

**Como** hiring manager de una empresa en LTI,
**quiero** actualizar la fase actual del proceso de selección de un candidato para una posición concreta,
**para** reflejar en el ATS en qué paso del flujo de entrevistas se encuentra tras moverlo en el tablero Kanban.

---

## Descripción Completa

Implementar el endpoint `PUT /candidates/:id/stage` que actualice el campo `Application.currentInterviewStep` de la candidatura que vincula al candidato (`:id`) con la posición indicada en el body.

La operación debe:

1. Localizar la **Application** por la pareja `(candidateId, positionId)`.
2. Validar que el nuevo paso (`interviewStepId`) exista y pertenezca al **mismo flujo de entrevistas** (`InterviewFlow`) asociado a esa posición.
3. Persistir el cambio de forma **atómica** (una única operación de actualización en base de datos).
4. Devolver la aplicación actualizada con el nombre legible de la nueva etapa.

El candidato no tiene una “etapa global”: la fase vive en `Application`, porque un mismo candidato puede estar en procesos distintos para posiciones diferentes (véase justificación de `positionId`).

---

## Justificación de por qué `positionId` es obligatorio en el body

En el modelo de datos, **la etapa actual no pertenece a `Candidate`**, sino a **`Application`**:

| Entidad | Campo relevante | Significado |
|---------|-----------------|-------------|
| `Candidate` | — | Persona; no almacena fase del proceso |
| `Application` | `currentInterviewStep` | Fase actual **para una posición concreta** |
| `Application` | `candidateId` + `positionId` | Identifica de forma unívoca la candidatura |

Un candidato puede tener **varias aplicaciones activas** a distintas posiciones. Ejemplo del seed:

- **John Doe** (`candidateId = 1`) aplica a:
  - `positionId = 1` (Software Engineer) → `Application` con su propio `currentInterviewStep`
  - `positionId = 2` (Data Scientist) → otra `Application` con otro `currentInterviewStep`

Si el endpoint solo recibiera `candidateId` (path) y `interviewStepId` (body), **no sería posible saber qué candidatura actualizar**. Actualizar todas las aplicaciones del candidato sería incorrecto desde negocio; actualizar la primera encontrada sería arbitrario y frágil.

Por tanto, **`positionId` en el body es obligatorio** para identificar la `Application` correcta mediante:

```text
WHERE candidateId = :id AND positionId = :positionId
```

---

## Criterios de Aceptación

| # | Criterio |
|---|----------|
| AC-1 | Dado un `candidateId`, `positionId` e `interviewStepId` válidos y coherentes, el endpoint devuelve `200` y la aplicación actualizada con la nueva etapa. |
| AC-2 | El campo `Application.currentInterviewStep` en base de datos queda actualizado al `interviewStepId` enviado. |
| AC-3 | El `interviewStepId` debe pertenecer al `InterviewFlow` de la posición (`Position.interviewFlowId`). Si no, devuelve `400`. |
| AC-4 | Si no existe `Application` para la pareja `(candidateId, positionId)`, devuelve `404` con `{ "error": "Application not found" }`. |
| AC-5 | Si el candidato (`:id`) no existe, devuelve `404` con `{ "error": "Candidate not found" }`. |
| AC-6 | Si falta `positionId` o `interviewStepId` en el body, o no son enteros positivos, devuelve `400`. |
| AC-7 | Si `:id` no es un entero positivo, devuelve `400` con `{ "error": "Invalid ID format" }`. |
| AC-8 | La respuesta no expone datos sensibles del candidato (email, phone, address). |
| AC-9 | La actualización es atómica: no se deja la aplicación en estado intermedio si falla la validación. |

---

## Contrato HTTP

### Request

| Campo | Valor |
|-------|-------|
| **Método** | `PUT` |
| **URL** | `/candidates/:id/stage` |
| **Path param** | `id` — ID numérico del candidato (`Candidate.id`) |
| **Content-Type** | `application/json` |

#### Request body

| Campo | Tipo | Obligatorio | Descripción |
|-------|------|-------------|-------------|
| `positionId` | `integer` | Sí | ID de la posición (`Position.id`) cuya candidatura se actualiza |
| `interviewStepId` | `integer` | Sí | ID del nuevo paso (`InterviewStep.id`) |

#### Ejemplo de request

```http
PUT /candidates/1/stage
Content-Type: application/json

{
  "positionId": 1,
  "interviewStepId": 3
}
```

### Response exitosa — `200 OK`

```json
{
  "applicationId": 1,
  "candidateId": 1,
  "positionId": 1,
  "currentInterviewStepId": 3,
  "currentInterviewStep": "Manager Interview"
}
```

### Tipos

```typescript
interface UpdateCandidateStageRequest {
  positionId: number;
  interviewStepId: number;
}

interface UpdateCandidateStageResponse {
  applicationId: number;
  candidateId: number;
  positionId: number;
  currentInterviewStepId: number;
  currentInterviewStep: string;
}
```

---

## Tablas y Campos Implicados

| Tabla | Campos utilizados | Rol en la operación |
|-------|-------------------|---------------------|
| **Candidate** | `id` | Validar que el candidato del path existe |
| **Application** | `id`, `candidateId`, `positionId`, `currentInterviewStep` | Localizar y actualizar la candidatura |
| **Position** | `id`, `interviewFlowId` | Validar posición y obtener el flujo de entrevistas |
| **InterviewStep** | `id`, `interviewFlowId`, `name` | Validar que el nuevo paso pertenece al flujo y devolver su nombre |

### Camino relacional

```
Candidate.id (= :id)
  → Application (WHERE candidateId = :id AND positionId = body.positionId)
    → UPDATE currentInterviewStep = body.interviewStepId

Position.id (= body.positionId)
  → interviewFlowId
    → InterviewStep (WHERE id = body.interviewStepId AND interviewFlowId = Position.interviewFlowId)
```

### Query lógica (referencia para implementación)

1. `findUnique` / `findFirst` en `Application` con `candidateId` + `positionId` (incluir `position` e `interviewStep` si hace falta para validar).
2. Comprobar que `InterviewStep.interviewFlowId === Position.interviewFlowId`.
3. `update` en `Application` con `currentInterviewStep: interviewStepId`.
4. Devolver DTO con `InterviewStep.name`.

---

## Ficheros a Modificar / Crear

Siguiendo la arquitectura en `backend/documentation/proyecto.md` y `backend/documentation/buenas-practicas.md`:

| Capa | Fichero | Acción | Detalle |
|------|---------|--------|---------|
| **Routes** | `src/routes/candidateRoutes.ts` | **Modificar** | Añadir `router.put('/:id/stage', updateCandidateStage)` **antes** de `router.get('/:id', ...)` por buena práctica de rutas más específicas primero |
| **Presentation** | `src/presentation/controllers/candidateController.ts` | **Modificar** | `updateCandidateStage`: validar path/body, delegar al servicio, mapear HTTP |
| **Application** | `src/application/services/candidateService.ts` | **Modificar** | `updateCandidateStage(candidateId, body)`: orquestar validaciones y persistencia |
| **Application** | `src/application/validator.ts` | **Modificar** | `validateUpdateStageData(body)`: `positionId` e `interviewStepId` enteros positivos |
| **Domain** | `src/domain/models/Application.ts` | **Modificar** | `findByCandidateAndPosition(candidateId, positionId)` y método de actualización de etapa |
| **Domain** | `src/domain/models/Candidate.ts` | **Modificar** (opcional) | Reutilizar `findOne` para comprobar existencia del candidato |
| **API Spec** | `api-spec.yaml` | **Modificar** | Path `PUT /candidates/{id}/stage` |
| **Docs** | `backend/documentation/proyecto.md` | **Modificar** | Añadir endpoint a la tabla de la API |

No se requieren cambios en `schema.prisma`.

---

## Errores Esperados y Códigos HTTP

| Escenario | Código | Body |
|-----------|--------|------|
| `:id` no numérico, ≤ 0 | `400` | `{ "error": "Invalid ID format" }` |
| Body sin `positionId` o `interviewStepId` | `400` | `{ "error": "positionId and interviewStepId are required" }` |
| `positionId` o `interviewStepId` no enteros positivos | `400` | `{ "error": "Invalid request body" }` |
| `interviewStepId` no pertenece al flujo de la posición | `400` | `{ "error": "Interview step does not belong to the position interview flow" }` |
| Candidato no existe | `404` | `{ "error": "Candidate not found" }` |
| No hay Application para `(candidateId, positionId)` | `404` | `{ "error": "Application not found" }` |
| Error inesperado / BD | `500` | `{ "error": "Internal Server Error" }` |

---

## Requisitos No Funcionales

### Seguridad
- No exponer email, teléfono ni dirección del candidato en la respuesta.
- Endpoint de escritura: validar todos los inputs antes de persistir.

### Rendimiento
- Resolver validación y actualización con el mínimo número de queries (ideal: 1 lectura con `include` + 1 `update`).
- Evitar N+1; no cargar todas las aplicaciones del candidato si solo se actualiza una.

### Validación
- Validar path param y body antes de tocar la base de datos.
- Validar coherencia de negocio: paso ∈ flujo de la posición.

### Atomicidad
- La actualización de `Application.currentInterviewStep` debe ser una única operación `UPDATE`.
- Las validaciones de existencia y pertenencia al flujo deben completarse **antes** del `UPDATE`; si fallan, no se modifica la BD.

### Exposición mínima de datos
- La respuesta solo incluye identificadores de aplicación/candidato/posición y la etapa actual (id + nombre).
- No devolver notas, fechas ni datos de entrevistas pasadas salvo que se pida explícitamente en otra HU.

---

## Documentación a Actualizar

| Documento | Cambio |
|-----------|--------|
| `backend/api-spec.yaml` | Añadir `PUT /candidates/{id}/stage` con request/response y errores |
| `backend/documentation/proyecto.md` | Añadir el endpoint a la tabla de endpoints (sección 6) |

---

## Tests Backend Recomendados

### Tests unitarios

| # | Test | Tipo |
|---|------|------|
| T-1 | `updateCandidateStage` actualiza y devuelve la etapa correcta (happy path) | Unit |
| T-2 | Lanza/retorna error si no existe Application para `(candidateId, positionId)` | Unit |
| T-3 | Lanza/retorna error si el candidato no existe | Unit |
| T-4 | Rechaza `interviewStepId` de otro `InterviewFlow` | Unit |
| T-5 | `validateUpdateStageData` rechaza body sin `positionId` | Unit |
| T-6 | `validateUpdateStageData` rechaza body sin `interviewStepId` | Unit |
| T-7 | `validateUpdateStageData` rechaza valores no numéricos o ≤ 0 | Unit |

### Tests de integración / controlador

| # | Test | Tipo |
|---|------|------|
| T-8 | `PUT /candidates/:id/stage` con datos válidos devuelve `200` y estructura esperada | Integration |
| T-9 | `PUT /candidates/999/stage` devuelve `404` Candidate not found | Integration |
| T-10 | `PUT /candidates/1/stage` sin application para esa posición devuelve `404` | Integration |
| T-11 | `PUT /candidates/abc/stage` devuelve `400` Invalid ID format | Integration |
| T-12 | Body inválido (paso de otro flujo) devuelve `400` | Integration |
| T-13 | La respuesta no contiene campos sensibles del candidato | Integration |
| T-14 | Tras el PUT, `GET /positions/:positionId/candidates` refleja la nueva etapa | Integration |

---

## Definition of Done

- [x] Endpoint `PUT /candidates/:id/stage` implementado y accesible.
- [x] `positionId` e `interviewStepId` obligatorios y validados en el body.
- [x] Justificación de negocio cubierta: se actualiza la `Application` correcta.
- [x] Validación de que `interviewStepId` pertenece al flujo de la posición.
- [x] Respuesta `200` conforme al contrato HTTP.
- [x] Errores `400` y `404` según la tabla definida.
- [x] Actualización atómica de `Application.currentInterviewStep`.
- [x] Sin exposición de datos sensibles.
- [x] `GET /positions/:id/candidates` sigue funcionando y muestra la etapa actualizada.
- [x] `api-spec.yaml` y `proyecto.md` actualizados.
- [x] Tests T-1 a T-14 implementados y pasando.
- [x] `npm run build` y `npm test` exitosos.
