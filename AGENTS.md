# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v58.0.0/ before writing any code.

# InGlobal Agenda (app móvil)

App Expo (Expo ~58, React Native 0.88, React 19.3, NativeWind 4, Expo Router) para Grúas InGlobal S.R.L.
Gestiona la **agenda de servicios**: eventos, grúas, empresas y operarios. Es un cliente HTTP de la API
del repo hermano `inglobal-site` (`app/api/agenda/**`, `app/api/tv-pair/**`); no tiene backend propio.
Detalle de setup, estructura y pairing de TV en `README.md`; build y deploy en `docs/deployment.md`.

## Comandos
- `npx expo start` — desarrollo (Expo Go tiene límites, ver `docs/deployment.md`).
- `npm run lint` — `expo lint`. No hay tests automatizados.
- `npx tsc --noEmit` — chequeo de tipos.
- `eas update` / `eas build` — ver `docs/deployment.md`.

## Arquitectura en una mirada
- Auth: Better Auth vía la API del sitio (`src/lib/auth.ts`, plugin bearer). La app guarda UN token en expo-secure-store
  y cada request lleva `Authorization: Bearer <token>` (`src/lib/api.ts`). Cuenta única: no hay roles de usuario.
  Las cuentas se crean desde `/dashboard/usuarios` del sitio.
- Datos: toda lectura/escritura pasa por `src/lib/agenda-api.ts`. Los tipos viven en `src/lib/types.ts`.
  El backend (`inglobal-site`) es la fuente de verdad del esquema y de las reglas de negocio.
- Imágenes: se suben a `POST /api/storage/upload` del sitio, que las guarda en el bucket `media` (S3/MinIO) y devuelve la URL (`src/lib/media-upload.ts`).
- Vistas de agenda: mes, semana y día en `src/components/agenda/*` y `src/app/(tabs)/agenda/index.tsx`;
  helpers compartidos en `src/lib/agenda-view.ts`.
- Alta rápida: `nuevoEvento(fecha, hora?)` en `agenda/index.tsx` navega a `evento/nuevo?fecha=&hora=`
  (long-press en Mes, espacio libre de un día en Semana, franja libre en Día). En la vista Día la capa de tarjetas
  usa `pointerEvents="box-none"` para que los toques en espacio vacío lleguen a la grilla.
- Empresas se pueden crear desde el form de evento (`EmpresaRapidaModal`); por eso "Nuevo evento" solo exige
  grúas y operarios cargados. El modal compara nombres con `normalizar` para no duplicar empresas.

## Modelo de dominio (lo que no se deduce rápido del código)
- **Empresas** tienen `tipo`: `frecuente` o `particular`. En Catálogos se muestran en dos sub-pestañas.
  `contacto` y `telefono` son opcionales.
- **Operarios** tienen `roles` (lista FIJA: Gruista, Hidrogruista, Ayudante, Carretonero) y teléfono opcional.
  Eliminar un operario es **baja lógica** (`eliminado_at`): pasa a la vista "Ex operarios" y se conserva en el
  historial de eventos. Para editar la lista de roles hay que cambiar `ROLES_OPERARIO` en ambos repos.
- "roles" tiene dos significados: el rol de usuario `trabajador` (ya eliminado) y los roles de operario (vigentes).
- Estados de evento: `reserva`, `programado`, `en_curso`, `finalizado`, `cancelado`. Una reserva vencida se
  muestra como cancelada (`getEstadoVisual`).

## Avisos push
`src/lib/push.ts` (permiso, token, alta/baja), registro automático al loguearse en `src/app/_layout.tsx`, interruptor
en Perfil. El backend (`inglobal-site`: `app/api/push/registrar`, `app/api/agenda/cron/notificar`) decide qué se avisa.
Destinatarios: todos los dispositivos logueados (sin vínculo operario-celular). Probar requiere build nativo.

## Entornos
Tres entornos, definidos en `inglobal-site/.ai/context/ENVIRONMENTS.md` (fuente de verdad):
desarrollo (Postgres + MinIO locales del sitio, rama `dev`), homologación (rama `test`, perfil EAS `preview`, pendiente de definir) y
producción (rama `main`, perfil `production`). Flujo: `dev` → `test` → `main`. **Se trabaja en `dev`**; no commitear directo a `main` (producción).
Plantillas de variables: `.env.staging.example` y `.env.production.example`.

### Entorno local
1. En `../inglobal-site`: `npm run db:local:up` y `npm run dev:local`.
2. En esta app: `npm run start:local` (celular físico en el mismo Wi-Fi) o `npm run start:local -- --emulator` (Android).
   Inyecta la URL del sitio local sin tocar tu `.env.local`.
3. Cuentas de prueba y datos del seed: `inglobal-site/.ai/context/ENVIRONMENTS.md` (todo lo ficticio lleva el prefijo `ZZ-PRUEBA`).

## Gotchas
- **Fin de jornada por defecto (`hora_fin` vacío):** esta app usa 18:00 para el estado visual y 23:59 para
  ubicar el evento por día; `inglobal-site` usa 23:59. Divergencia vigente y deliberada; no la unifiques sin decidirlo.
- Cambios de esquema (migraciones Drizzle) se hacen en `inglobal-site/drizzle`; acá solo se adaptan tipos y UI.
- El `.env.local` apunta al sitio (`EXPO_PUBLIC_API_BASE_URL`), que puede ser producción: no crear ni borrar datos
  de prueba sin limpiarlos.

## Más contexto
Decisiones, estado actual, issues conocidos y preguntas abiertas de ambos repos: `../inglobal-site/.ai/context/`
(`DECISIONS.md`, `CURRENT_STATE.md`, `KNOWN_ISSUES.md`, `OPEN_QUESTIONS.md`). Este repo no duplica esa información.
