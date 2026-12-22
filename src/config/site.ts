/**
 * Datos de la empresa y del sitio en un solo lugar.
 * Cambia aquí y se actualiza en todas las páginas (navbar, footer, contacto, legales, SEO).
 */
export const SITE = {
  url: 'https://devser.com.co',
  name: 'DevSer',
  legalName: 'SERVICIOS DE DESARROLLO DE SOFTWARE DEVSER S.A.S.',
  tagline: 'Tu sueño, llevado a la realidad',
  description:
    'DevSer crea software a la medida, integraciones de API, páginas web y automatización para empresas y emprendedores en Colombia.',
  locale: 'es_CO',
  ogImage: '/assets/portada-og.png',

  nit: '902135837-1',
  city: 'Medellín, Antioquia', // domicilio

  contact: {
    email: 'contactanos@devser.com.co',
    // WhatsApp: código de país + número, sin '+' ni espacios
    whatsapp: '573163617030',
    whatsappDisplay: '+57 316 361 7030',
    whatsappMessage: 'Hola DevSer, quiero hablar sobre un proyecto',
  },

  // Lista de espera: oculta hasta que exista la API y la base de datos.
  // Para mostrar el formulario de nuevo, cambia a true (y configura api.listaEspera).
  mostrarListaEspera: false,

  // Fase 4: endpoints de la API.
  // Mientras sean null:
  //  - lista de espera → modo visual (muestra éxito, NO guarda datos)
  //  - contacto        → abre el correo del visitante con el mensaje prellenado
  api: {
    listaEspera: null as string | null, // 'https://api.devser.com.co/lista-espera'
    contacto: null as string | null, // 'https://api.devser.com.co/contacto'
  },

  // Fase 3: código de verificación de dominio de Meta (Business Manager → Seguridad de la marca → Dominios)
  metaDomainVerification: '',
} as const;

export const NAV_LINKS = [
  { href: '/#servicios', label: 'Servicios' },
  { href: '/#nosotros', label: 'Nosotros' },
  { href: '/#productos', label: 'Productos' },
  { href: '/#proceso', label: 'Cómo trabajamos' },
  { href: '/#contacto', label: 'Contacto' },
] as const;

export const whatsappUrl = (message: string = SITE.contact.whatsappMessage) =>
  `https://wa.me/${SITE.contact.whatsapp}?text=${encodeURIComponent(message)}`;
