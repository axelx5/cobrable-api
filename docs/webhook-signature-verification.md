# Verificación de Firma de Webhooks de MercadoPago

## Descripción

MercadoPago envía una firma HMAC-SHA256 en el header `x-signature` para validar la autenticidad de las notificaciones webhooks. Este documento describe el proceso de verificación y su implementación en la API.

## Headers enviados por MercadoPago

| Header         | Descripción                     | Ejemplo                                                                             |
| -------------- | ------------------------------- | ----------------------------------------------------------------------------------- |
| `x-signature`  | Firma HMAC con timestamp y hash | `ts=1704908010,v1=618c85345248dd820d5fd456117c2ab2ef8eda45a0282ff693eac24131a5e839` |
| `x-request-id` | Identificador único del request | `abc-123-uuid`                                                                      |

## Proceso de verificación

### 1. Extraer datos del header `x-signature`

El header tiene el formato: `ts={timestamp},v1={hash}`

- `ts` → Timestamp en segundos de cuando MP envió la notificación
- `v1` → Hash HMAC-SHA256 en formato hexadecimal

### 2. Construir el manifest string

El template es:

```
id:{data.id};request-id:{x-request-id};ts:{ts};
```

Donde:

- `data.id` → Viene del **query param** `?data.id=xxx` (no del body)
- `x-request-id` → Viene del header `x-request-id`
- `ts` → Extraído del header `x-signature`

**Importante:** Si alguno de estos valores no está presente, se debe **remover** esa parte del template. Por ejemplo, si no hay `x-request-id`:

```
id:{data.id};ts:{ts};
```

### 3. Calcular HMAC-SHA256

```
hash = HMAC-SHA256(secret_key, manifest)
```

Donde:

- `secret_key` → Clave secreta de la aplicación en MP (obtenida de "Tus integraciones > Webhooks")
- `manifest` → String construido en el paso anterior

### 4. Comparar firmas

Comparar el hash calculado con el valor `v1` extraído del header `x-signature`. Deben coincidir exactamente.

## Implementación

### Arquitectura

Se implementa como un **middleware de NestJS** que se aplica a la ruta del webhook receiver:

```
src/webhook-receiver/
├── middleware/
│   └── webhook-signature.middleware.ts
├── webhook-signature-verifier.service.ts
├── webhook-receiver.service.ts
├── webhook-receiver.controller.ts
└── webhook-receiver.module.ts
```

### Flujo del middleware

```
Request recibido en POST /webhooks/incoming/:hookUrl?env=test&data.id=123
│
├─ 1. Extraer headers: x-signature, x-request-id
├─ 2. Extraer query params: data.id, env
├─ 3. Extraer path param: hookUrl
│
├─ 4. Buscar webhook por hookUrl
│   └─ Si no existe → 404
│
├─ 5. Determinar ambiente (query param env o live_mode del body)
│
├─ 6. Obtener secret key del workspace según ambiente
│   └─ mp_webhook_secret_test o mp_webhook_secret_prod
│
├─ 7. ¿Hay secret key configurada?
│   │
│   ├─ NO → Loguear warning → next() (permitir request)
│   │       TODO: Hacer obligatorio en producción
│   │
│   └─ SÍ → Continuar verificación
│       │
│       ├─ 8. Extraer ts y v1 del x-signature
│       │   └─ Si no se puede parsear → 401
│       │
│       ├─ 9. Construir manifest string
│       │
│       ├─ 10. Calcular HMAC-SHA256(manifest, secret_key)
│       │
│       ├─ 11. ¿Hash calculado == v1?
│       │   │
│       │   ├─ NO → 401 { error: "Invalid signature" }
│       │   └─ SÍ → next()
│       │
│       └─ 12. (Opcional) Verificar tolerancia de timestamp
│           └─ Si |now - ts| > tolerancia → 401 (replay attack)
│
└─ 13. Controller procesa la notificación normalmente
```

### Campos nuevos en Workspace

| Campo                    | Tipo              | Descripción                                     |
| ------------------------ | ----------------- | ----------------------------------------------- |
| `mp_webhook_secret_test` | varchar, nullable | Clave secreta de MP para ambiente de pruebas    |
| `mp_webhook_secret_prod` | varchar, nullable | Clave secreta de MP para ambiente de producción |

### Comportamiento actual

| Escenario                         | Comportamiento                                  |
| --------------------------------- | ----------------------------------------------- |
| Workspace sin secret key          | Permite el request, loguea warning              |
| Workspace con secret key válida   | Verifica firma, permite si coincide             |
| Workspace con secret key inválida | Rechaza con 401                                 |
| Header x-signature ausente        | Rechaza con 401 (si hay secret key configurada) |

### TODO pendiente

> **Hacer la verificación de firma obligatoria en producción.**
>
> Actualmente, si el workspace no tiene una secret key configurada, se permite el request sin verificar la firma. Esto es útil para desarrollo y testing, pero en producción debería ser obligatorio tener una secret key configurada y rechazar cualquier request sin firma válida.
>
> Esto se puede implementar con una variable de entorno `ENFORCE_SIGNATURE_VERIFICATION=true` en producción o verificando que el workspace tenga al menos una secret key configurada antes de permitir requests.

## Referencias

- [Documentación oficial de MercadoPago - Validar origen de una notificación](https://www.mercadopago.com.ar/developers/es/docs/your-integrations/notifications/webhooks#bookmark_2_validar_origen_de_una_notificacion)
