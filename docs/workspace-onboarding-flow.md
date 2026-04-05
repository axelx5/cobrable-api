# Flujo completo de alta de Workspace

## Diagrama del flujo

### Fase 1: Invitación (Backoffice)

```
Backoffice                    API
──────────                    ───

1. POST /invitations
   Body: { email, role }
   ↓
                              → Crea Invitation con token único
                                (status: pending, expira en 7d)
                              ← Devuelve { id, token, email, role }

2. Genera link de invitación:
   https://app.cobrable.com/invite?token=<token>

3. Envía email al usuario con el link
```

### Fase 2: Registro del Usuario (Frontend + Supabase)

```
Usuario                     Frontend              Supabase
───────                     ────────              ────────

1. Click en link de invitación
   → Frontend extrae token de la URL

2. Se registra con email + password
   (o login si ya tiene cuenta)
                            → POST /auth/v1/signup
                            ← Devuelve JWT externo
```

### Fase 3: Validación y Creación del Workspace

```
Frontend                    API
────────                    ───

1. POST /auth/validate
   Body: {
     external_token: <JWT de Supabase>,
     invitation_token: <token de la invitación>
   }
   ↓
                              → Valida JWT externo con JWKS
                              → Busca invitación pendiente
                              → Verifica email coincida
                              → Crea User
                              → Crea Workspace (nombre default)
                              → Crea Webhook (hook_url: UUID)
                              → Crea Membership (user+workspace)
                              → Marca invitación como accepted
                              ← Devuelve:
                                 {
                                   access_token,
                                   refresh_token,
                                   user,
                                   memberships: [{
                                     workspaceId,
                                     role
                                   }]
                                 }
```

### Fase 4: Configuración del Workspace

```
Frontend                    API
────────                    ───

1. PATCH /workspaces/:id
   Headers:
     Authorization: Bearer <access_token>
     X-Workspace-Id: <workspace_id>
   Body: {
     name: "Mi Empresa",
     mp_client_id: "...",
     mp_client_secret: "...",
     mp_access_token: "...",
     mp_refresh_token: "...",
     mp_user_id: "...",
     mp_user_email: "...",
     mp_user_name: "...",
     status: "connected"
   }
   ↓
                              → JwtAuthGuard valida token
                              → WorkspaceGuard verifica membership
                              → Actualiza workspace
                              ← Devuelve workspace actualizado
```

### Fase 5: Workspace Operativo

```
El usuario ahora puede:

1. GET /webhooks
   → Obtener su webhook con hook_url

2. Configurar el webhook en MercadoPago con la URL:
   https://api.cobrable.com/webhooks/incoming/{hook_url}
   (este endpoint se construirá después)

3. Ver notificaciones:
   GET /external-events?workspace_id=<id>
   GET /payments?workspace_id=<id>
   GET /subscriptions?workspace_id=<id>
```

## Resumen de endpoints involucrados

| #   | Método   | Endpoint           | Fase | Descripción                            |
| --- | -------- | ------------------ | ---- | -------------------------------------- |
| 1   | `POST`   | `/invitations`     | 1    | Crear invitación (backoffice)          |
| 2   | `GET`    | `/invitations`     | 1    | Listar invitaciones                    |
| 3   | `DELETE` | `/invitations/:id` | 1    | Cancelar invitación                    |
| 4   | `POST`   | `/auth/validate`   | 3    | Validar JWT externo + invitation_token |
| 5   | `POST`   | `/auth/refresh`    | 3+   | Refrescar tokens internos              |
| 6   | `GET`    | `/auth/me`         | 3+   | Obtener usuario y memberships          |
| 7   | `PATCH`  | `/workspaces/:id`  | 4    | Configurar workspace con datos de MP   |
| 8   | `GET`    | `/webhooks`        | 5    | Obtener webhook del workspace          |

## Datos que se crean automáticamente al aceptar invitación

### User

| Campo              | Valor                                  |
| ------------------ | -------------------------------------- |
| `id`               | UUID generado                          |
| `auth_provider_id` | `sub` del JWT de Supabase              |
| `email`            | Email de la invitación                 |
| `name`             | Nombre del JWT de Supabase (si existe) |

### Workspace

| Campo              | Valor                           |
| ------------------ | ------------------------------- |
| `id`               | UUID generado                   |
| `name`             | `{email}'s workspace` (default) |
| `mp_client_id`     | `""` (vacío, completar después) |
| `mp_client_secret` | `""` (vacío, completar después) |
| `mp_access_token`  | `""` (vacío, completar después) |
| `status`           | `pending`                       |

### Webhook

| Campo          | Valor                          |
| -------------- | ------------------------------ |
| `id`           | UUID generado                  |
| `workspace_id` | FK al workspace creado         |
| `hook_url`     | UUID random (configurar en MP) |

### Membership

| Campo          | Valor                                    |
| -------------- | ---------------------------------------- |
| `user_id`      | FK al user creado                        |
| `workspace_id` | FK al workspace creado                   |
| `role`         | El de la invitación (owner/admin/viewer) |

## Arquitectura de Auth Agnóstica

### Principio de diseño

La API usa una **interfaz abstracta** `AuthProvider` que cualquier proveedor puede implementar. Cambiar de proveedor = agregar una nueva implementación + cambiar una env var.

```
AuthProvider (interface)
    ├── SupabaseAuthProvider
    ├── ClerkAuthProvider (futuro)
    └── NextAuthAuthProvider (futuro)
```

### Interfaz del proveedor

```typescript
interface AuthProviderUser {
  providerId: string; // "sub" claim
  email: string;
  name?: string;
}

interface AuthProvider {
  validateToken(token: string): Promise<AuthProviderUser>;
}
```

### Guards

- **`JwtAuthGuard`**: valida JWT interno, extrae user, lo adjunta al request
- **`WorkspaceGuard`**: verifica que el user tenga membership en el workspace del header `X-Workspace-Id`

Se combinan así:

```typescript
@UseGuards(JwtAuthGuard, WorkspaceGuard)
@Get('webhooks')
findAll(@Workspace() workspace: Workspace) { ... }
```

## Preguntas pendientes

1. **Configuración de MP**: ¿El flujo de conectar la cuenta de MP (OAuth) lo hace el frontend y manda los tokens, o la API redirige a MP y maneja el callback?

2. **Nombre del workspace**: ¿Querés que al crear el workspace por defecto se le pida al usuario que elija el nombre en el frontend, o se usa el default y lo cambia después?

3. **Guards en endpoints existentes**: ¿Querés que proteja los endpoints actuales (`/webhooks`, `/external-events`, `/payments`, `/subscriptions`, `/workspaces`) con `JwtAuthGuard` + `WorkspaceGuard`?
