# Catálogo Científico de Muestras Planetarias (NestJS + REST + GraphQL + AOP)

Servidor desarrollado en **NestJS** para una base científica de exploración planetaria encargado de catalogar, consultar, actualizar y dar de baja muestras geológicas y anomalías biológicas halladas en distintos sectores del planeta.

El proyecto implementa de manera conjunta:
- **API REST** (`/api/samples`)
- **API GraphQL** (`/graphql`, con GraphiQL integrado)
- **Interfaz Web Interactiva** (`/`, servida directamente desde NestJS)
- **Programación Orientada a Aspectos (AOP)** (Middlewares, Pipes, Decoradores + `Reflector`, Interceptores y Filtro Global de Excepciones)
- **Logs estructurados en consola y archivo** (`logs/server.log`, ignorado en Git)
- **Documentación JSDoc** en todo el código fuente
- **Clean Code & Arquitectura modular desacoplada**

---

## 1. Requisitos previos

- **Node.js** `>= 20.x` (probado en `v22.14.0`)
- **npm** `>= 10.x`

---

## 2. Instalación y configuración

1. Clonar el repositorio:
   ```bash
   git clone <URL_DEL_REPOSITORIO>
   cd planetary-samples-api
   ```

2. Instalar las dependencias:
   ```bash
   npm install
   ```

3. *(Opcional)* Configurar variables de entorno copiando el archivo de ejemplo:
   ```bash
   cp .env.example .env
   ```
   Variables soportadas:
   | Variable | Valor por defecto | Descripción |
   | --- | --- | --- |
   | `PORT` | `3000` | Puerto HTTP del servidor |
   | `NODE_ENV` | `development` | Entorno de ejecución |
   | `DATA_FILE_PATH` | `data/samples.json` | Archivo local de persistencia |
   | `LOG_LEVEL` | `debug` | Nivel mínimo de log (`verbose`, `debug`, `log`, `warn`, `error`) |
   | `LOG_TO_FILE` | `true` | Guarda trazas en `LOG_DIR/server.log` |
   | `LOG_DIR` | `logs` | Directorio para archivos de log |

   > **Nota:** El servidor funciona sin necesidad de instalar motores de bases de datos externos; al iniciar por primera vez genera automáticamente `data/samples.json` con muestras iniciales de prueba. Ni `.env`, ni `node_modules`, ni `data/` ni `logs/` se suben al repositorio (ver `.gitignore`).

---

## 3. Ejecución y pruebas

```bash
# Modo desarrollo con recarga automática
npm run start:dev

# Compilar a producción
npm run build

# Ejecutar compilado
npm run start:prod

# Pruebas unitarias (servicio y aspectos AOP)
npm test

# Pruebas End-to-End (Web UI, REST y GraphQL)
npm run test:e2e
```

---

## 4. Modelo de datos de muestra

Cada muestra geológica o anomalía biológica cuenta con los siguientes campos:

| Campo | Tipo | Valores / Restricciones |
| --- | --- | --- |
| `id` | `string` (UUID v4) | Generado automáticamente por el servidor |
| `title` | `string` | Entre 3 y 120 caracteres |
| `description` | `string` | Entre 10 y 1000 caracteres |
| `status` | `SampleStatus` | `Quarantined`, `Scanning`, `Cataloged`, `Decommissioned` |
| `detectedProperties` | `DetectedProperty[]` | Mínimo 1 propiedad única entre: `Radioactive`, `Organic`, `Crystalline`, `Volatile` |
| `collectionDate` | `string` (ISO 8601) | Ej. `2026-12-16T10:30:00.000Z` |
| `sector` | `ExplorationSector` | `Cráter Norte`, `Subsuelo Alpha`, `Zona Abisal` (en GraphQL: `CRATER_NORTE`, `SUBSUELO_ALPHA`, `ZONA_ABISAL`) |
| `createdAt` / `updatedAt` | `string` (ISO 8601) | Gestionados automáticamente |

---

## 5. Interfaz Web (`http://localhost:3000`)

Al iniciar el servidor y abrir `http://localhost:3000` en el navegador, se accede al panel **Catálogo de Muestras Planetarias**, que permite:
- Alternar en vivo entre **API REST** (`/api/samples`) y **API GraphQL** (`/graphql`) mediante el selector superior.
- Visualizar métricas en tiempo real por estado (`Quarantined`, `Scanning`, `Cataloged`, `Decommissioned`).
- Consultar y filtrar muestras por texto, sector, estado y propiedad detectada.
- Crear, editar y eliminar muestras desde el formulario lateral.
- Inspeccionar en vivo la operación ejecutada, la cabecera `X-Request-Id` y la respuesta JSON completa en el **Inspector API & AOP**.
- Abrir **GraphiQL** directamente en `http://localhost:3000/graphql`.

---

## 6. Documentación de la API REST

Todas las respuestas exitosas siguen la envoltura AOP uniforme:
```json
{
  "success": true,
  "timestamp": "2026-12-17T16:50:00.000Z",
  "path": "/api/samples",
  "operation": "REST_LIST_SAMPLES",
  "requestId": "...",
  "data": []
}
```

### Endpoints disponibles

- `GET /api/samples` — Lista muestras (filtros opcionales por query string: `status`, `sector`, `property`, `search`).
- `GET /api/samples/stats` — Resumen estadístico por estado.
- `GET /api/samples/:id` — Obtiene una muestra por UUID.
- `POST /api/samples` — Crea una nueva muestra (`201 Created`).
- `PATCH /api/samples/:id` — Actualiza parcialmente una muestra.
- `PUT /api/samples/:id` — Actualiza una muestra.
- `DELETE /api/samples/:id` — Elimina una muestra por UUID.

### Ejemplos con `curl`

```bash
# Listar muestras filtrando por sector
curl "http://localhost:3000/api/samples?sector=Zona%20Abisal"

# Crear una muestra
curl -X POST http://localhost:3000/api/samples \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Núcleo Basáltico Gamma",
    "description": "Muestra mineral con emisión ionizante detectada en superficie norte.",
    "status": "Quarantined",
    "detectedProperties": ["Radioactive", "Crystalline"],
    "collectionDate": "2026-12-16T15:00:00.000Z",
    "sector": "Cráter Norte"
  }'

# Actualizar estado
curl -X PATCH http://localhost:3000/api/samples/<UUID> \
  -H "Content-Type: application/json" \
  -d '{"status": "Scanning"}'

# Eliminar muestra
curl -X DELETE http://localhost:3000/api/samples/<UUID>
```

---

## 7. Documentación de la API GraphQL (`/graphql`)

### Queries de ejemplo

```graphql
query {
  samples(filter: { status: Scanning }) {
    id
    title
    description
    status
    detectedProperties
    collectionDate
    sector
  }
  sampleStats {
    total
    quarantined
    scanning
    cataloged
    decommissioned
  }
}
```

### Mutations de ejemplo

```graphql
mutation {
  createSample(
    input: {
      title: "Anomalía Orgánica Profunda"
      description: "Tejido bioluminiscente adherido a roca sedimentaria abisal."
      status: Quarantined
      detectedProperties: [Organic, Volatile]
      collectionDate: "2026-12-16T18:20:00.000Z"
      sector: ZONA_ABISAL
    }
  ) {
    id
    title
    status
    sector
  }
}
```

```graphql
mutation {
  updateSample(
    id: "<UUID>"
    input: { status: Cataloged }
  ) {
    id
    status
    updatedAt
  }
}
```

```graphql
mutation {
  removeSample(id: "<UUID>") {
    id
    title
  }
}
```

---

## 8. Arquitectura AOP, Logs y Clean Code

### Programación Orientada a Aspectos (AOP)
1. **Middleware de correlación (`RequestContextMiddleware`)**: asigna o propaga `x-request-id` en cada petición HTTP (REST y GraphQL) y lo expone en `X-Request-Id`.
2. **Decorador personalizado (`@AuditOperation`) + `Reflector`**: etiqueta declarativamente cada endpoint y resolver con el nombre de operación de negocio.
3. **Interceptor de trazabilidad (`LoggingInterceptor`)**: intercepta llamadas REST y GraphQL (`GqlExecutionContext`) para registrar inicio, fin, estado y latencia exacta en milisegundos.
4. **Interceptor de envoltura REST (`HttpResponseTransformInterceptor`)**: estandariza las respuestas HTTP sin alterar los tipos del esquema GraphQL.
5. **Pipes de validación (`ValidationPipe` global y `ParseUuidPipe`)**: validan DTOs y formato UUID v4 antes de alcanzar la capa de servicio.
6. **Filtro global de excepciones (`AllExceptionsFilter`)**: captura errores HTTP y GraphQL de forma transversal, los registra en el logger y devuelve respuestas seguras y uniformes.

### Estructura del proyecto

```text
src/
├── app.module.ts
├── main.ts
├── common/
│   ├── logger/
│   │   ├── app-logger.service.ts
│   │   └── logger.module.ts
│   └── aspects/
│       ├── decorators/audit-operation.decorator.ts
│       ├── filters/all-exceptions.filter.ts
│       ├── interceptors/
│       │   ├── http-response-transform.interceptor.ts
│       │   └── logging.interceptor.ts
│       ├── middleware/request-context.middleware.ts
│       ├── pipes/parse-uuid.pipe.ts
│       └── utils/execution-context.helper.ts
└── samples/
    ├── dto/
    ├── entities/
    ├── enums/
    ├── repositories/
    ├── samples.controller.ts
    ├── samples.module.ts
    ├── samples.resolver.ts
    └── samples.service.ts
public/
├── images/
│   └── space-backdrop.jpg
├── models/
│   └── planetmodel.glb
├── index.html
├── styles.css
├── app.js
└── planet-viewer.js
```

---

## 9. Flujo de trabajo GitFlow

El repositorio sigue la metodología **GitFlow**:
- `main`: rama principal estable (única evaluada en la entrega final).
- `dev`: rama de integración continua donde convergen las funcionalidades.
- `feat/*`: ramas de características desarrolladas por los integrantes del equipo y fusionadas hacia `dev`.
- `fix/*`: ramas para correcciones puntuales originadas desde `dev` y fusionadas a `dev`.
- `release/*`: ramas de estabilización previas al despliegue final desde `dev` hacia `main`.
