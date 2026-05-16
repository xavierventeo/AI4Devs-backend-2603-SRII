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