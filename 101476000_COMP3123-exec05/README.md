# CELPIP Mentor Pro

Plataforma web full-stack orientada a preparación de **CELPIP General** con rutas didácticas, práctica cronometrada, simulacros y feedback de IA (orientativo).

> Aviso: Todo el contenido incluido es **original** y diseñado para entrenamiento pedagógico. No se reproducen materiales oficiales protegidos.

## Stack técnico

- Node.js + Express (backend y APIs)
- Frontend SPA en HTML/CSS/JavaScript (responsive + dark mode)
- OpenAI API (feedback de Writing y Speaking)
- Persistencia local en navegador (MVP), con modelo de datos listo para escalar a Supabase/PostgreSQL

## Funcionalidades implementadas

- Landing profesional
- Onboarding inicial
- Autenticación demo por API
- Dashboard con progreso general y por habilidad
- Secciones dedicadas: Listening, Reading, Writing, Speaking
- Temporizadores por práctica y simulacro
- Writing editor + word count + checklist + feedback IA
- Speaking con grabación desde navegador + transcript + feedback IA
- Mock test con resumen y próximos pasos
- Historial de sesiones
- Notas y bookmarks
- Perfil con racha/meta básica
- Dark mode
- Disclaimer explícito de score no oficial

## Arquitectura

- `src/index.js`: servidor Express, rutas de página, APIs y conexión OpenAI
- `public/*`: UI completa (landing + app + estilos + lógica cliente)
- `data/seed-content.json`: contenido inicial
- `data/data-model.json`: entidades/relaciones del modelo de producto

## Variables de entorno

Copiar `.env.example` a `.env`:

```bash
PORT=8081
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-4.1-mini
```

Si `OPENAI_API_KEY` no existe, el sistema usa feedback heurístico local para no bloquear el flujo.

## Instalación local

```bash
npm install
npm run dev
```

Abrir: `http://localhost:8081`

## Scripts

- `npm run dev`: inicia servidor
- `npm start`: inicia servidor
- `npm test`: verificación sintáctica básica

## Deploy en Vercel

1. Subir repo a GitHub.
2. Crear proyecto en Vercel e importar repositorio.
3. Configurar variables de entorno:
   - `PORT` (opcional)
   - `OPENAI_API_KEY`
   - `OPENAI_MODEL`
4. Build command: `npm install`
5. Output: no build step (Node server).
6. Configurar `Start Command`: `npm start`.

> Recomendación: en producción real, migrar de storage local a DB (Supabase/PostgreSQL) y añadir rate limits + auth robusta.

## Decisiones técnicas

- Se priorizó un MVP funcional robusto con dependencias permitidas por el entorno.
- El diseño del modelo de datos y APIs deja camino para escalado a SaaS multi-tenant.
- La integración IA usa backend para evitar exponer credenciales en frontend.

## Seguridad mínima aplicada

- Claves IA sólo por variables de entorno
- Sin exposición de secretos en cliente
- Validación mínima de payloads requeridos
- Manejo de errores API

## Roadmap recomendado

- Migrar a Next.js App Router + TypeScript + Tailwind + shadcn/ui
- Auth real (Supabase Auth)
- Base de datos PostgreSQL con historial persistente por usuario
- Panel admin para contenido y analytics
- i18n ES/EN
- Límite de uso IA por plan
- Cola de procesamiento para análisis de audio
