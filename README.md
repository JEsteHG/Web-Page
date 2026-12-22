# devser-web

Sitio web estático de **SERVICIOS DE DESARROLLO DE SOFTWARE DEVSER S.A.S.** — [devser.com.co](https://devser.com.co).
Construido con [Astro](https://astro.build) según `ARQUITECTURA_SITIO_WEB.md`.

## Comandos

| Comando | Acción |
|---|---|
| `npm install` | Instala dependencias |
| `npm run dev` | Servidor local en `http://localhost:4321` |
| `npm run build` | Genera el sitio estático en `dist/` |
| `npm run preview` | Sirve `dist/` para revisarlo antes de publicar |
| `npm run assets` | Regenera favicon, iconos, `logo.png` y `portada-og.png` |

## Dónde cambiar las cosas

| Qué | Dónde |
|---|---|
| Correo, WhatsApp, NIT, ciudad, dirección, endpoints de API, verificación de Meta | `src/config/site.ts` |
| Colores, tipografía, espaciados | `src/styles/tokens.css` |
| Textos de cada sección | `src/components/*.astro` |
| Términos / Política de datos | `src/pages/terminos.astro`, `src/pages/politica-datos.astro` |
| Logo | Trazados vectoriales en `src/config/brand.mjs` (original en `brand-src/logo-oficial.png`); luego `npm run assets` |

## Estructura

```
src/
├─ config/site.ts          datos de la empresa (una sola fuente)
├─ layouts/                BaseLayout (head, SEO, navbar, footer) y LegalLayout
├─ components/             Navbar, Hero, Servicios, SobreNosotros, Productos,
│                          ListaEspera, ComoTrabajamos, Contacto, Footer, Logo
├─ pages/                  index, terminos, politica-datos, gracias, 404
├─ scripts/                main.ts (navbar, reveal, scrollspy), forms.ts (validación)
└─ styles/                 tokens.css, global.css
public/                    favicon, robots.txt, staticwebapp.config.json, manifest, assets/
```

## Formularios

- **Lista de espera:** mientras `SITE.api.listaEspera` sea `null`, funciona en **modo visual** (valida y muestra éxito, **no guarda datos**).
  En la Fase 4 basta con poner `'https://api.devser.com.co/lista-espera'`: se envía un `POST` JSON con
  `tipoPersona, nombres, apellidos | razonSocial, correo, producto, autorizacionDatos, fechaAutorizacion, origen`.
- **Contacto:** mientras `SITE.api.contacto` sea `null`, abre el correo del visitante con el mensaje prellenado
  (y ofrece WhatsApp como alternativa). Con API configurada, hace `POST` y redirige a `/gracias`.
- Ambos tienen un campo trampa anti‑spam y checkbox obligatorio de autorización de datos.

## Docker (opcional)

La imagen compila el sitio con Node y lo sirve con nginx sin root en el puerto **8080**.
La configuración está en [Dockerfile](Dockerfile) y [docker/](docker/) (rutas limpias, 404, caché y cabeceras de seguridad).

```powershell
docker build -t devser-web .
docker run --rm -p 8080:8080 devser-web
```

Abre http://localhost:8080. La ruta de salud es `/salud` (responde 200).
Sirve para probar en local o desplegar en un servicio de contenedores (por ejemplo, Azure App Service con `WEBSITES_PORT=8080`).

## Despliegue en Azure Static Web Apps

El sitio se publica en Azure Static Web Apps (plan Free), que lo sirve desde la red global de Azure.

- [public/staticwebapp.config.json](public/staticwebapp.config.json): URLs limpias (`/terminos` → `terminos.html`),
  página 404, caché y cabeceras de seguridad.
- [infra/](infra/): crea el recurso y la identidad con la que GitHub despliega (OIDC, sin secretos guardados).
- [.github/workflows/produccion.yml](.github/workflows/produccion.yml): compila y publica cada vez que hay cambios en `main`.

Primera vez:

1. `az login` y luego `powershell -ExecutionPolicy Bypass -File .\infra\desplegar.ps1`.
2. En GitHub, crea el entorno `produccion` (Settings → Environments) con las 5 variables que imprime el script.
3. Sube los cambios a `main`: el workflow publica el sitio.
4. Dominio: corre el script con `-Dominio devser.com.co`, crea en Cloudflare los registros que imprime
   (con el proxy desactivado, "Solo DNS") y vuelve a correrlo para agregar `www`.

Para probar la configuración en local: `npx @azure/static-web-apps-cli start dist --app-location dist`.

**Verificación de Meta**: agrega el registro TXT en el DNS de Cloudflare, o pega el código en
`metaDomainVerification` de `src/config/site.ts` y vuelve a publicar.
