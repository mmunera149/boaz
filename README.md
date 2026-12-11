# Boaz · Strength in him.

Tu app personal: agenda, finanzas, gym, hábitos, viajes y más. Funciona en iPhone, iPad y Mac desde el navegador, y se puede "instalar" en la pantalla de inicio como una app.

## Qué hay en cada carpeta

- `web/`: la app (la página que se publica).
- `supabase/schema.sql`: la base de datos (se pega una sola vez en Supabase).
- `ESPECIFICACION.md`: lo que acordamos que debe hacer la app.
- `prototipo/`: la primera versión de prueba (ya no se usa).

## Estado

- **Listo:** Inicio, Agenda (día, semana, algún día), crear/editar tareas con pasos, agregar rápido, tareas que pasan solas al día siguiente, aviso de tarea estancada, entrar y recuperar contraseña.
- **Siguiente:** Finanzas, Gym, Hábitos, Viajes, Journal, Metas y el resto del menú Más.

## Probarla sin nada configurado

Mientras `web/js/config.js` esté vacío, la app abre en **modo de prueba**: usa datos de ejemplo guardados solo en ese navegador.

Para abrirla en el computador, dentro de la carpeta `web`:

```bash
python3 -m http.server 8000
```

y luego abre http://localhost:8000

## Ponerla en marcha de verdad (unos 15 minutos)

1. **Crea el proyecto:** entra a https://supabase.com, crea una cuenta gratis y un proyecto nuevo (región: la más cercana, por ejemplo São Paulo).
2. **Crea la base de datos:** en el proyecto ve a **SQL Editor → New query**, pega todo el contenido de `supabase/schema.sql` y dale **Run**.
3. **Crea tu usuario:** ve a **Authentication → Users → Add user → Create new user**, escribe tu correo y una contraseña, y marca **Auto Confirm User**.
4. **Cierra el registro:** en **Authentication → Sign In / Providers**, desactiva **Allow new users to sign up**. Así nadie más puede crear cuenta en tu app.
5. **Conecta la app:** en **Project Settings → API** copia la *Project URL* y la *anon public key* y pégalas en `web/js/config.js`:
   ```js
   export const SUPABASE_URL = 'https://xxxx.supabase.co';
   export const SUPABASE_ANON_KEY = 'eyJ...';
   ```
   Esta llave puede estar en la página sin problema: la base de datos solo deja ver tus datos a tu usuario.
6. **Para recuperar contraseña:** en **Authentication → URL Configuration**, pon en *Site URL* la dirección donde publiques la app.
7. **Publica la carpeta `web`:** la forma más simple es GitHub Pages (gratis). También sirven Netlify, Vercel o Cloudflare Pages.
8. **Instálala en el iPhone:** abre la dirección en Safari → botón Compartir → **Agregar a pantalla de inicio**. En el Mac: Safari → Archivo → **Agregar al Dock**.

## Cómo funcionan las tareas que pasan solas

Cada día, al abrir la app, las tareas de días anteriores que no marcaste pasan a hoy y muestran "↻ N días". Si una lleva 3 días o más, aparece un aviso para decidir qué hacer con ella: hacerla hoy, darle otra fecha, dividirla en pasos, moverla a Algún día o eliminarla.

## Agregar rápido

Botón **+** (o ⌘K en el Mac). Entiende frases como:

- `llamar a mamá mañana 8pm`
- `estudiar cálculo viernes #estudios`
- `pagar arriendo hoy !!` (urgente)
- `aprender a hacer pan algún día`

Si no dices el área, va a Personal.
