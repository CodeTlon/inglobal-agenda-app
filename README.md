# InGlobal Agenda (mobile)

App Expo (React Native, Expo Router, NativeWind) para Grúas InGlobal — gestiona la Agenda
(eventos, grúas, empresas, operarios) desde el celular.
Es un cliente HTTP puro de la API en `app/api/**` del repo `inglobal-site` (Route Handlers que
reexportan la misma lógica de negocio que usa el dashboard web — ver `lib/agenda-business.ts`
allá), autenticado con la sesión de Better Auth del propio dispositivo (Bearer).

No hay pantalla de registro: las cuentas se crean a mano desde `/dashboard/usuarios` en el
sitio web, igual que hoy.

## Setup

```bash
npm install
cp .env.example .env.local   # completar con los mismos valores que inglobal-site (dev o prod)
npx expo start
```

Variables (`EXPO_PUBLIC_*`, van al bundle — mismo nivel de confianza que `NEXT_PUBLIC_*` en el sitio):

- `EXPO_PUBLIC_API_BASE_URL` — origin del sitio Next.js desplegado (prod: `https://www.gruasinglobal.com`; test: `https://inglobal-test.51.91.253.54.sslip.io`; ambos en Coolify).

## Estructura

```
src/
  app/
    (auth)/login.tsx              Login (Better Auth vía la API del sitio, sin registro)
    (tabs)/
      agenda/                      Calendario (mes / semana / día) + alta/edición de eventos
      catalogos/                   Grúas / Empresas / Operarios (alta, edición, activo/inactivo, borrado)
      perfil/                      Sesión + "Vincular TV" (pairing QR, pair-tv.tsx)
  lib/
    auth.ts                        Sesión: token en expo-secure-store, login/logout contra /api/auth/*
    api.ts                         Wrapper fetch + Bearer JWT hacia app/api/** de inglobal-site
    agenda-view.ts                 Helpers de vista (semana, estado visual, carriles). Adaptado de inglobal-site/lib/agenda-view.ts,
                                   NO es copia: difiere en el fin de jornada por defecto (ver AGENTS.md)
    agenda-api.ts                  Wrappers tipados de /api/agenda/* (eventos, grúas, empresas, operarios)
    media-upload.ts                Sube imágenes a POST /api/storage/upload del sitio
    telefono.ts                    Validación de teléfono opcional (mismo formato que el backend)
  components/
    EventoForm.tsx                 Alta/edición de evento (acepta fecha/hora iniciales del calendario)
    EmpresaRapidaModal.tsx         Alta rápida de empresa desde el formulario de evento
```

## Alta rápida de servicios

- **Mes**: tocar un día abre la Semana; **mantenerlo apretado** abre "Nuevo evento" con ese día cargado.
- **Semana**: tocar el espacio libre de un día (vacío o con servicios) carga uno en esa fecha; tocar un servicio
  sigue abriendo su detalle y tocar el número del día abre la vista Día. También sirve mantener apretado el número.
- **Día**: tocar una franja horaria libre abre el formulario con ese día y esa hora (en punto).
- **Botón +**: en Semana y Día usa el día que se está mirando; en Mes, hoy.
- Los días pasados no admiten alta (se avisa con un diálogo).
- En el formulario, el botón **Nueva** junto al buscador de empresas (o "Crear «texto buscado»" si no hay
  resultados) da de alta una empresa con nombre, tipo, contacto y teléfono y la deja elegida. Si ya existe una
  con el mismo nombre (sin distinguir mayúsculas ni acentos) no la duplica y ofrece elegir la existente. El logo
  y las notas se completan después en Catálogos. Capturas en `screenshots/alta-rapida-*.png`.

## Pairing QR (vincular una TV)

`Perfil → Vincular TV` abre la cámara y escanea el QR que muestra `/agenda-tv/pair` en el
sitio web. Antes de aprobar, la app pide al servidor (`GET /api/tv-pair/info`) un código de verificación de
6 dígitos y lo muestra: hay que comprobar que coincide con el que la TV muestra debajo del QR, porque aprobar
le da a la TV una sesión completa de la cuenta. Aprobar loguea esa TV sin escribir usuario/contraseña — ver
`app/api/tv-pair/**` y `lib/tv-pair-codigo.ts` en `inglobal-site` para el flujo completo.

## Avisos push

Perfil -> "Recibir avisos". La app registra su Expo push token en `POST /api/push/registrar` (`src/lib/push.ts`)
y recibe dos avisos desde `inglobal-site`: recordatorio de los servicios de mañana (19:00, hora de Córdoba) y
reservas sin confirmar a menos de 2 h de su inicio. Tocar un aviso abre la agenda o el evento. **No funciona
en Expo Go (Android) ni en web/emulador**: requiere un build nativo (`eas build --profile preview`) en un
dispositivo físico. En iOS de producción además hace falta la cuenta de Apple Developer.

## Pendiente / no incluido en esta primera versión

- Trabajos (mini-blog por cliente, contenido rico TipTap) — sigue editándose solo desde el dashboard web.
- Cambio de contraseña in-app (si el usuario tiene `must_change_password`, la app le pide que lo haga desde el panel web).
- Google Play: la app sigue en prueba cerrada (ver `docs/tienda/play-store.md`). En iOS ya está publicada en App Store (1.1.2).

## Changelog

- **2026-12-16** — **1.1.2 publicada en App Store** y funcionando contra `https://www.gruasinglobal.com`
  (https://apps.apple.com/ar/app/inglobal-agenda/id6810508533). Android sigue en prueba cerrada de Google Play.
- **2026-12-14** — Alta rápida de servicios desde el calendario (mantener apretado un día en Mes/Semana,
  tocar el espacio libre de un día en Semana o una franja libre en Día) y alta de empresa nueva desde el
  formulario de evento, con control de nombre duplicado. Pedido del cliente (REQ-01 y REQ-02, dic 2026).
  Ya no se exige tener empresas cargadas para entrar a "Nuevo evento".
  Versión 1.1.2 (build nuevo a TestFlight). Verificado en web con Playwright contra una base descartable:
  en Día la hora tocada llega bien también en web, en Semana los días pasados no son botón, y "Crear"
  aparece aunque ya haya una empresa elegida cuando la búsqueda no coincide con ninguna.
