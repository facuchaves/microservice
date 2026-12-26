# Microservice

Microservicio TCP de la plantilla. Escucha en el puerto `9090` y persiste entidades en MySQL.

Este README cubre el arranque local de este repo. Gateway, React y React Native se documentan en sus propios tickets de Etapa 0.

## Requisitos

- Node.js 20
- Yarn 4 (`corepack enable`)
- MySQL local

## Configuración

No pises `.env`. Ese archivo puede tener conexiones reales y no se versiona.

1. Copiá el ejemplo:

```bash
cp .env.example .env.local
```

2. Completá `.env.local` con la base **local**. El proceso carga `.env.local` primero y después `.env`.

Variables:

- `DDBB_HOST`
- `DDBB_USERNAME`
- `DDBB_PASSWORD`
- `DDBB_DATABASE`
- `PORT` (opcional, default `9090`)
- `NEW_RELIC_LICENSE_KEY` (opcional en local)
- `STORAGE_DRIVER` (default `local`)
- `STORAGE_LOCAL_PATH` (default `uploads`)
- `STORAGE_PUBLIC_BASE_URL` (default `http://127.0.0.1:8080/uploads`)

No versiones `.env`, `.env.local` ni secretos.

## MySQL local

Creá una base y un usuario locales. Ejemplo:

```sql
CREATE DATABASE mysql_microservice;
CREATE USER 'app'@'localhost' IDENTIFIED BY 'app';
GRANT ALL ON mysql_microservice.* TO 'app'@'localhost';
```

En `.env.local`:

```
DDBB_HOST=127.0.0.1
DDBB_USERNAME=app
DDBB_PASSWORD=app
DDBB_DATABASE=mysql_microservice
```

TypeORM usa `synchronize: true` en este entorno, así que el esquema se crea al arrancar.

## Arranque

```bash
yarn install
yarn start:dev
```

El microservicio queda en `0.0.0.0:9090` con transporte TCP.

Comandos TCP actuales:

- `get_all_entities`
- `list_entities`
- `get_entity_by_id`
- `create_entity`
- `replace_entity`
- `patch_entity`
- `edit_entity`
- `upload_entity_image`
- `delete_entity_image`
- `delete_entity_by_id`

El contrato usa `id` numérico. `create_entity`, `get_entity_by_id` y `get_all_entities` devuelven el modelo completo.

DTOs:

- create: campos escribibles, sin `id`
- replace: reemplazo completo, sin `id`
- patch: campos opcionales, sin `id`
- response: `id` + modelo completo

El gateway HTTP local, cuando esté conectado, es el que expone Swagger en `http://localhost:8080/api/swagger` y `GET /api/resource`. Un GET de prueba para los clientes queda en ese gateway.

## Tests

```bash
yarn test
yarn lint
yarn typecheck
```

Los tests usan SQLite en memoria. No necesitan MySQL.

## Qué no versionar

- `.env`
- `.env.local`
- logs de New Relic
- cualquier secreto
