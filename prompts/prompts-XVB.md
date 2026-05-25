## Prompt 0 - Documentar y entender el sistema

Actúa como un Senior Backend Engineer especializado en Express.js, TypeScript, Prisma y arquitectura de APIs escalables.

Tu tarea es analizar exhaustivamente el repositorio ANTES de escribir cualquier cambio y generar documentación técnica precisa para entender el sistema actual y definir claramente cómo se debe programar dentro de este proyecto.

# Objetivo principal

Generar documentación técnica del backend enfocada en:

- arquitectura actual incluyendo el tipo de arquitectura como hexagonal, clean,...
- tecnologías utilizadas
- uso actual de Prisma
- entidades y relaciones de base de datos incluyendo diagrama ER en formato mermaid
- flujo interno del backend
- convenciones del código
- reglas de desarrollo del proyecto
- buenas prácticas existentes
- patrones de diseño

Analiza obligatoriamente:

- `README.md`
- `@backend/src`
- `@backend/api-spec.yaml`
- `@backend/tsconfig.json`
- `@backend/jest.config.js`
- `@backend/prisma`
- `@backend/package.json`
- `@docker-compose.yml`

⚠️ NO revises `@frontend`.

⚠️ No añadas instrucciones de instalación que ya están definidas en @README.md

Genera en resultado del análisis en los archivos:
backend/documentation/proyecto.md
backend/documentation/base-de-datos.md
backend/documentation/buenas-practicas.md

## Prompt 1 - Generar la base de datos a partir de Prisma
Eres un desarrollador backend experto en Prisma y PostgreSQL.

Genera la base de datos del proyecto usando la configuración existente.

Revisa:

- @backend/prisma
- @docker-compose.yml
- package.json
- @.env

Levanta la base de datos, aplica las migraciones de Prisma, genera el cliente y ejecuta el seed si existe.

No modifiques el schema salvo que sea imprescindible. Devuelve los comandos usados y cómo verificar que la base de datos quedó lista.


## HU1 - GET /positions/:id/candidates

### Prompt 2 - Definir HU

Eres experto en producto y backend para sistemas ATS.

A esta historia de usuario le falta detalle tecnico y especifico para permitir al developer ser autonomo al implementarla.

Entiende la necesidad y proporciona una historia de usuario mejorada, clara, especifica y concisa, acorde a buenas practicas de producto y backend.

Necesidad:

`GET /positions/:id/candidates`

Este endpoint recogerá todos los candidatos en proceso para una determinada posición, es decir, todas las aplicaciones para un determinado positionID. Debe proporcionar la siguiente información básica:

- Nombre completo del candidato (de la tabla candidate).
- current_interview_step: en qué fase del proceso está el candidato (de la tabla application).
- La puntuación media del candidato. Recuerda que cada entrevist (interview) realizada por el candidato tiene un sco

Genera un fichero en markdown con la HU en la carpeta @prompts:

- Historia de usuario mejorada.
- Descripcion completa de la funcionalidad.
- Criterios de aceptacion.
- Contrato HTTP: metodo, URL, path params, response y ejemplo.
- Lista exhaustiva de tablas y campos implicados.
- Ficheros o capas a modificar acorde a la arquitectura y buenas practicas documentadas en `backend/documentation`.
- Errores esperados y codigos HTTP.
- Requisitos no funcionales: seguridad, rendimiento, validacion y exposicion minima de datos.
- Documentacion que debe actualizarse.
- Tests backend recomendados para validar la HU.
- Definition of Done.

No implementes codigo.

### Prompt 3 - Implementar backend

Implementa la tarea de backend para `GET /positions/:id/candidates` definida en la HU `@prompts/hu-get-position-candidates.md`.

Y apoyandote en:
- Las convenciones, patrones y reglas de desarrollo de `@backend/documentation/buenas-practicas.md` (capas, nomenclatura, manejo de errores, validaciones y guía para nuevos recursos).
- La arquitectura y flujo interno descritos en `@backend/documentation/proyecto.md`.
- El modelo de datos y relaciones en `@backend/documentation/base-de-datos.md`.
- El formato de código existente en `@backend` identificado en el Prompt 0.

Implementa lo necesario para entregar la HU completa:

- Endpoint `GET /positions/:id/candidates`.
- Flujo coherente con el repo: ruta, controlador, servicio y Prisma.
- Calculo de `averageScore`.
- Validaciones y errores definidos en la HU.
- Documentacion en `backend/api-spec.yaml`.
- Tests backend indicados en la Definition of Done.

Respeta el alcance: no implementes otras operaciones, no cambies `schema.prisma`, no expongas datos personales no solicitados y no hagas refactors ajenos.

Resume archivos modificados y decisiones relevantes y actualiza la documentación del proyecto.


## HU2 - PUT /candidates/:id/stage

### Prompt 4 - Definir HU

Eres experto en producto y backend para sistemas ATS.

A esta historia de usuario le falta detalle tecnico y especifico para permitir al developer ser autonomo al implementarla.

Entiende la necesidad y proporciona una historia de usuario mejorada, clara, especifica y concisa, acorde a buenas practicas de producto y backend.

Necesidad:

`PUT /candidates/:id/stage`

Este endpoint actualizará la etapa del candidato movido. Permite modificar la fase actual del proceso de entrevista en la que se encuentra un candidato específico.

Genera un fichero en markdown con la HU en la carpeta @prompts:

- Historia de usuario mejorada.
- Descripcion completa de la funcionalidad.
- Criterios de aceptacion.
- Justificacion de por que `positionId` es obligatorio en el body.
- Contrato HTTP: metodo, URL, path params, request body, response y ejemplos.
- Lista exhaustiva de tablas y campos implicados.
- Ficheros o capas a modificar acorde a la arquitectura y buenas practicas documentadas en `backend/documentation`.
- Errores esperados y codigos HTTP.
- Requisitos no funcionales: seguridad, rendimiento, validacion, atomicidad y exposicion minima de datos.
- Documentacion que debe actualizarse.
- Tests backend recomendados para validar la HU.
- Definition of Done.

No implementes codigo.

### Prompt 5 - Implementar backend

Implementa la tarea de backend para `PUT /candidates/:id/stage` definida en la HU `@prompts/hu-put-candidate-stage.md`.

Y apoyandote en:
- Las convenciones, patrones y reglas de desarrollo de `@backend/documentation/buenas-practicas.md` (capas, nomenclatura, manejo de errores, validaciones y guía para nuevos recursos).
- La arquitectura y flujo interno descritos en `@backend/documentation/proyecto.md`.
- El modelo de datos y relaciones en `@backend/documentation/base-de-datos.md`.
- El formato de código existente en `@backend` identificado en el Prompt 0.
- La implementación previa de `GET /positions/:id/candidates`, que debe seguir funcionando.

Implementa lo necesario para entregar la HU completa:

- Endpoint `PUT /candidates/:id/stage`.
- Flujo coherente con el repo: ruta, controlador, servicio y Prisma.
- Validaciones y errores definidos en la HU.
- Respuesta con la aplicacion actualizada y la nueva etapa actual.
- Documentacion en `backend/api-spec.yaml`.
- Tests backend indicados en la Definition of Done.

Respeta el alcance: no implementes otras operaciones, no cambies `schema.prisma`, no expongas datos personales no solicitados y no hagas refactors ajenos.

Resume archivos modificados y decisiones relevantes y actualiza la documentación del proyecto.


## Prompt 6 - Refactor Extract method
Identifica oportunidades para hacer un refactor, si corresponde a los endpoints: - GET /positions/:id/candidates - PUT /candidates/:id/stage.

El foco principal debe ser detectar casos donde aplicar: Extract Method o Inline Method

Identificar oportunidades de refactorización, únicamente si aportan claridad, mantenibilidad o reducción de duplicación. 

De las oportunidades que identifiques, propón una única acción como prioritaria para ser implementada.

Analiza, propón una oportunidad y explica en detalle el por qué se debería refactorizar.

Pideme autorización para proceder con la implementación del refactor.

### Ejercicio completado