# LTI Backend - Documentación de Base de Datos

## 1. Motor y Conexión

| Aspecto | Valor |
|---------|-------|
| **Motor** | PostgreSQL |
| **ORM** | Prisma ^5.13.0 |
| **Despliegue** | Docker Compose (imagen `postgres`) |
| **Puerto** | Configurable vía `${DB_PORT}` (por defecto 5432) |
| **Base de datos** | Configurable vía `${DB_NAME}` |

---

## 2. Diagrama Entidad-Relación

```mermaid
erDiagram
    Candidate {
        Int id PK
        String firstName
        String lastName
        String email UK
        String phone
        String address
    }

    Education {
        Int id PK
        String institution
        String title
        DateTime startDate
        DateTime endDate
        Int candidateId FK
    }

    WorkExperience {
        Int id PK
        String company
        String position
        String description
        DateTime startDate
        DateTime endDate
        Int candidateId FK
    }

    Resume {
        Int id PK
        String filePath
        String fileType
        DateTime uploadDate
        Int candidateId FK
    }

    Company {
        Int id PK
        String name UK
    }

    Employee {
        Int id PK
        Int companyId FK
        String name
        String email UK
        String role
        Boolean isActive
    }

    InterviewType {
        Int id PK
        String name
        String description
    }

    InterviewFlow {
        Int id PK
        String description
    }

    InterviewStep {
        Int id PK
        Int interviewFlowId FK
        Int interviewTypeId FK
        String name
        Int orderIndex
    }

    Position {
        Int id PK
        Int companyId FK
        Int interviewFlowId FK
        String title
        String description
        String status
        Boolean isVisible
        String location
        String jobDescription
        String requirements
        String responsibilities
        Float salaryMin
        Float salaryMax
        String employmentType
        String benefits
        String companyDescription
        DateTime applicationDeadline
        String contactInfo
    }

    Application {
        Int id PK
        Int positionId FK
        Int candidateId FK
        DateTime applicationDate
        Int currentInterviewStep FK
        String notes
    }

    Interview {
        Int id PK
        Int applicationId FK
        Int interviewStepId FK
        Int employeeId FK
        DateTime interviewDate
        String result
        Int score
        String notes
    }

    Candidate ||--o{ Education : "tiene"
    Candidate ||--o{ WorkExperience : "tiene"
    Candidate ||--o{ Resume : "tiene"
    Candidate ||--o{ Application : "aplica"

    Company ||--o{ Employee : "emplea"
    Company ||--o{ Position : "publica"

    InterviewFlow ||--o{ InterviewStep : "contiene"
    InterviewFlow ||--o{ Position : "asignado a"

    InterviewType ||--o{ InterviewStep : "clasifica"

    InterviewStep ||--o{ Application : "paso actual"
    InterviewStep ||--o{ Interview : "paso de"

    Position ||--o{ Application : "recibe"

    Application ||--o{ Interview : "genera"

    Employee ||--o{ Interview : "realiza"
```

---

## 3. Entidades y Atributos

### 3.1 Candidate

Entidad central que representa a un candidato en el sistema de reclutamiento.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|--------------|-------------|
| `id` | `Int` | PK, autoincrement | Identificador único |
| `firstName` | `String` | VARCHAR(100), NOT NULL | Nombre del candidato |
| `lastName` | `String` | VARCHAR(100), NOT NULL | Apellido del candidato |
| `email` | `String` | VARCHAR(255), UNIQUE, NOT NULL | Email del candidato |
| `phone` | `String?` | VARCHAR(15) | Teléfono (opcional) |
| `address` | `String?` | VARCHAR(100) | Dirección (opcional) |

**Relaciones**: Un candidato tiene muchas `Education`, `WorkExperience`, `Resume` y `Application`.

---

### 3.2 Education

Registro académico asociado a un candidato.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|--------------|-------------|
| `id` | `Int` | PK, autoincrement | Identificador único |
| `institution` | `String` | VARCHAR(100), NOT NULL | Nombre de la institución |
| `title` | `String` | VARCHAR(250), NOT NULL | Título obtenido |
| `startDate` | `DateTime` | NOT NULL | Fecha de inicio |
| `endDate` | `DateTime?` | | Fecha de fin (opcional) |
| `candidateId` | `Int` | FK → Candidate.id | Candidato asociado |

---

### 3.3 WorkExperience

Experiencia laboral de un candidato.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|--------------|-------------|
| `id` | `Int` | PK, autoincrement | Identificador único |
| `company` | `String` | VARCHAR(100), NOT NULL | Nombre de la empresa |
| `position` | `String` | VARCHAR(100), NOT NULL | Puesto desempeñado |
| `description` | `String?` | VARCHAR(200) | Descripción del puesto (opcional) |
| `startDate` | `DateTime` | NOT NULL | Fecha de inicio |
| `endDate` | `DateTime?` | | Fecha de fin (opcional) |
| `candidateId` | `Int` | FK → Candidate.id | Candidato asociado |

---

### 3.4 Resume

CV o documento adjunto de un candidato.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|--------------|-------------|
| `id` | `Int` | PK, autoincrement | Identificador único |
| `filePath` | `String` | VARCHAR(500), NOT NULL | Ruta del archivo |
| `fileType` | `String` | VARCHAR(50), NOT NULL | Tipo MIME del archivo |
| `uploadDate` | `DateTime` | NOT NULL | Fecha de subida |
| `candidateId` | `Int` | FK → Candidate.id | Candidato asociado |

---

### 3.5 Company

Empresa que publica posiciones y gestiona el reclutamiento.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|--------------|-------------|
| `id` | `Int` | PK, autoincrement | Identificador único |
| `name` | `String` | UNIQUE, NOT NULL | Nombre de la empresa |

**Relaciones**: Una empresa tiene muchos `Employee` y `Position`.

---

### 3.6 Employee

Empleado de una empresa que puede participar como entrevistador.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|--------------|-------------|
| `id` | `Int` | PK, autoincrement | Identificador único |
| `companyId` | `Int` | FK → Company.id | Empresa a la que pertenece |
| `name` | `String` | NOT NULL | Nombre del empleado |
| `email` | `String` | UNIQUE, NOT NULL | Email del empleado |
| `role` | `String` | NOT NULL | Rol (ej: "Interviewer", "Hiring Manager") |
| `isActive` | `Boolean` | DEFAULT true | Estado activo/inactivo |

**Relaciones**: Un empleado tiene muchas `Interview`.

---

### 3.7 InterviewType

Tipo de entrevista (ej: HR, Técnica, Manager).

| Campo | Tipo | Restricciones | Descripción |
|-------|------|--------------|-------------|
| `id` | `Int` | PK, autoincrement | Identificador único |
| `name` | `String` | NOT NULL | Nombre del tipo de entrevista |
| `description` | `String?` | | Descripción (opcional) |

**Relaciones**: Un tipo de entrevista se usa en muchos `InterviewStep`.

---

### 3.8 InterviewFlow

Flujo completo de entrevistas para un proceso de selección.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|--------------|-------------|
| `id` | `Int` | PK, autoincrement | Identificador único |
| `description` | `String?` | | Descripción del flujo (opcional) |

**Relaciones**: Un flujo contiene muchos `InterviewStep` y se asigna a muchas `Position`.

---

### 3.9 InterviewStep

Paso individual dentro de un flujo de entrevistas.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|--------------|-------------|
| `id` | `Int` | PK, autoincrement | Identificador único |
| `interviewFlowId` | `Int` | FK → InterviewFlow.id | Flujo al que pertenece |
| `interviewTypeId` | `Int` | FK → InterviewType.id | Tipo de entrevista |
| `name` | `String` | NOT NULL | Nombre del paso |
| `orderIndex` | `Int` | NOT NULL | Orden dentro del flujo |

**Relaciones**: Un paso tiene muchas `Application` (como paso actual) y muchas `Interview`.

---

### 3.10 Position

Posición/vacante publicada por una empresa.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|--------------|-------------|
| `id` | `Int` | PK, autoincrement | Identificador único |
| `companyId` | `Int` | FK → Company.id | Empresa que publica |
| `interviewFlowId` | `Int` | FK → InterviewFlow.id | Flujo de entrevistas asociado |
| `title` | `String` | NOT NULL | Título del puesto |
| `description` | `String` | NOT NULL | Descripción corta |
| `status` | `String` | DEFAULT "Draft" | Estado (Draft, Open, etc.) |
| `isVisible` | `Boolean` | DEFAULT false | Visibilidad pública |
| `location` | `String` | NOT NULL | Ubicación |
| `jobDescription` | `String` | NOT NULL | Descripción completa del trabajo |
| `requirements` | `String?` | | Requisitos (opcional) |
| `responsibilities` | `String?` | | Responsabilidades (opcional) |
| `salaryMin` | `Float?` | | Salario mínimo (opcional) |
| `salaryMax` | `Float?` | | Salario máximo (opcional) |
| `employmentType` | `String?` | | Tipo de empleo (opcional) |
| `benefits` | `String?` | | Beneficios (opcional) |
| `companyDescription` | `String?` | | Descripción de la empresa (opcional) |
| `applicationDeadline` | `DateTime?` | | Fecha límite de aplicación (opcional) |
| `contactInfo` | `String?` | | Información de contacto (opcional) |

**Relaciones**: Una posición tiene muchas `Application`.

---

### 3.11 Application

Candidatura de un candidato a una posición específica.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|--------------|-------------|
| `id` | `Int` | PK, autoincrement | Identificador único |
| `positionId` | `Int` | FK → Position.id | Posición a la que aplica |
| `candidateId` | `Int` | FK → Candidate.id | Candidato que aplica |
| `applicationDate` | `DateTime` | NOT NULL | Fecha de la aplicación |
| `currentInterviewStep` | `Int` | FK → InterviewStep.id | Paso actual en el proceso |
| `notes` | `String?` | | Notas (opcional) |

**Relaciones**: Una aplicación tiene muchas `Interview`.

---

### 3.12 Interview

Entrevista específica realizada dentro de una aplicación.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|--------------|-------------|
| `id` | `Int` | PK, autoincrement | Identificador único |
| `applicationId` | `Int` | FK → Application.id | Aplicación asociada |
| `interviewStepId` | `Int` | FK → InterviewStep.id | Paso de entrevista |
| `employeeId` | `Int` | FK → Employee.id | Entrevistador |
| `interviewDate` | `DateTime` | NOT NULL | Fecha de la entrevista |
| `result` | `String?` | | Resultado (ej: "Passed") |
| `score` | `Int?` | | Puntuación numérica |
| `notes` | `String?` | | Notas del entrevistador |

---

## 4. Relaciones entre Entidades

### Relaciones 1:N

| Entidad padre | Entidad hija | FK en hija | Descripción |
|---------------|-------------|------------|-------------|
| `Candidate` | `Education` | `candidateId` | Formación académica del candidato |
| `Candidate` | `WorkExperience` | `candidateId` | Experiencia laboral del candidato |
| `Candidate` | `Resume` | `candidateId` | CVs/documentos del candidato |
| `Candidate` | `Application` | `candidateId` | Candidaturas del candidato |
| `Company` | `Employee` | `companyId` | Empleados de la empresa |
| `Company` | `Position` | `companyId` | Posiciones de la empresa |
| `InterviewFlow` | `InterviewStep` | `interviewFlowId` | Pasos del flujo de entrevistas |
| `InterviewFlow` | `Position` | `interviewFlowId` | Posiciones que usan este flujo |
| `InterviewType` | `InterviewStep` | `interviewTypeId` | Pasos de este tipo de entrevista |
| `InterviewStep` | `Application` | `currentInterviewStep` | Aplicaciones en este paso |
| `InterviewStep` | `Interview` | `interviewStepId` | Entrevistas de este paso |
| `Position` | `Application` | `positionId` | Aplicaciones a esta posición |
| `Application` | `Interview` | `applicationId` | Entrevistas de esta aplicación |
| `Employee` | `Interview` | `employeeId` | Entrevistas realizadas por este empleado |

### Restricciones de integridad

- Todas las foreign keys usan `ON DELETE RESTRICT` / `ON UPDATE CASCADE`
- Campos únicos: `Candidate.email`, `Company.name`, `Employee.email`
- No se permiten eliminaciones en cascada, lo que protege la integridad referencial pero requiere eliminar registros hijos antes del padre

---

## 5. Índices

| Tabla | Campo(s) | Tipo |
|-------|----------|------|
| `Candidate` | `email` | UNIQUE |
| `Company` | `name` | UNIQUE |
| `Employee` | `email` | UNIQUE |

No existen índices adicionales definidos. Se recomienda añadir índices en las foreign keys más consultadas (`candidateId`, `positionId`, `applicationId`) para mejorar el rendimiento de las queries con joins.

---

## 6. Historial de Migraciones

| Fecha | Migración | Cambios |
|-------|-----------|---------|
| 2024-05-28 08:27 | `20240528082702_` | Creación inicial: Candidate, Education, WorkExperience, Resume |
| 2024-05-28 08:50 | `20240528085016_` | Extensión: Company, Employee, InterviewType, InterviewFlow, InterviewStep, Position, Application, Interview |
| 2024-05-28 11:05 | `20240528110522_` | Añade `Application.status` (TEXT NOT NULL) |
| 2024-05-28 14:08 | `20240528140846_` | Elimina `Application.status` (revierte migración anterior) |

---

## 7. Datos de Seed

El script `prisma/seed.ts` genera los siguientes datos de ejemplo:

| Entidad | Registros | Detalles |
|---------|-----------|---------|
| Company | 1 | LTI |
| InterviewFlow | 2 | Proceso estándar de desarrollo y proceso de Data Science |
| Position | 2 | Software Engineer (remoto), Data Scientist (remoto) |
| Candidate | 3 | John Doe, Jane Smith, Carlos García |
| InterviewType | 3 | HR Interview, Technical Interview, Hiring Manager Interview |
| InterviewStep | 3 | Initial Screening, Technical Interview, Manager Interview |
| Employee | 2 | Alice Johnson (Interviewer), Bob Miller (Hiring Manager) |
| Application | 4 | Diversas combinaciones candidato-posición |
| Interview | 3 | Entrevistas en paso de screening inicial |

### Ejecución del seed

```bash
cd backend
ts-node prisma/seed.ts
```
