/**
 * Utilidades de formularios: validación con mensajes en español,
 * marcado accesible de errores (aria-invalid / aria-describedby) y envío a la API.
 */

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function errorElementFor(control: Control): HTMLElement | null {
  const form = control.form;
  if (control.type === 'checkbox' && form) {
    return form.querySelector<HTMLElement>(`[data-error-for="${control.name}"]`);
  }
  return control.closest('.field')?.querySelector<HTMLElement>('.field__error') ?? null;
}

function messageFor(control: Control): string {
  const v = control.validity;
  const value = control.value.trim();

  if (v.valueMissing || (control.required && control.type !== 'checkbox' && value === '')) {
    if (control.type === 'checkbox') return 'Debes aceptar para continuar.';
    if (control instanceof HTMLSelectElement) return 'Selecciona una opción.';
    return 'Este campo es obligatorio.';
  }
  if (control.type === 'email' && (v.typeMismatch || !EMAIL_RE.test(value))) {
    return 'Escribe un correo válido, por ejemplo nombre@dominio.com.';
  }
  if (v.tooShort && 'minLength' in control) return `Escribe al menos ${control.minLength} caracteres.`;
  if (v.tooLong && 'maxLength' in control) return `Máximo ${control.maxLength} caracteres.`;
  if (v.patternMismatch) {
    return control.type === 'tel' ? 'Escribe un teléfono válido (solo números, +, espacios o guiones).' : 'El formato no es válido.';
  }
  return '';
}

export function setError(control: Control, message: string): void {
  const errorEl = errorElementFor(control);
  const wrapper = control.type === 'checkbox' ? control.closest('.check') : control.closest('.field');
  wrapper?.classList.toggle('has-error', Boolean(message));

  if (errorEl) {
    if (!errorEl.id) errorEl.id = `${control.id || control.name}-error`;
    errorEl.textContent = message;
  }
  if (message) {
    control.setAttribute('aria-invalid', 'true');
    if (errorEl) control.setAttribute('aria-describedby', errorEl.id);
  } else {
    control.removeAttribute('aria-invalid');
    control.removeAttribute('aria-describedby');
  }
}

export function validateControl(control: Control): boolean {
  if (control.disabled) return true;
  const message = messageFor(control);
  setError(control, message);
  return message === '';
}

/** Valida todo el formulario. Devuelve true si es válido; si no, enfoca el primer error. */
export function validateForm(form: HTMLFormElement): boolean {
  const controls = Array.from(form.elements).filter(
    (el): el is Control =>
      (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) &&
      el.type !== 'hidden' &&
      !el.closest('[data-honeypot]'),
  );

  let firstInvalid: Control | null = null;
  for (const control of controls) {
    if (!validateControl(control) && !firstInvalid) firstInvalid = control;
  }
  firstInvalid?.focus();
  return firstInvalid === null;
}

/** Revalida en vivo los campos que ya mostraron un error. */
export function enableLiveValidation(form: HTMLFormElement): void {
  const handler = (event: Event) => {
    const target = event.target as Control;
    if (target.getAttribute('aria-invalid') === 'true') validateControl(target);
  };
  form.addEventListener('input', handler);
  form.addEventListener('change', handler);
  form.addEventListener(
    'blur',
    (event) => {
      const target = event.target as Control;
      if (target.matches?.('input:not([type=checkbox]):not([type=radio]), select, textarea') && target.value.trim() !== '') {
        validateControl(target);
      }
    },
    true,
  );
}

/** true si el campo trampa (anti‑spam) fue llenado por un bot. */
export function isBot(form: HTMLFormElement): boolean {
  const trap = form.querySelector<HTMLInputElement>('[data-honeypot] input');
  return Boolean(trap && trap.value.trim() !== '');
}

export function setSubmitting(form: HTMLFormElement, submitting: boolean, label = 'Enviando…'): void {
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (!button) return;
  if (submitting) {
    button.dataset.label = button.innerHTML;
    button.textContent = label;
    button.disabled = true;
  } else {
    if (button.dataset.label) button.innerHTML = button.dataset.label;
    button.disabled = false;
  }
}

/** Envía JSON a la API. Lanza un Error si la respuesta no es 2xx. */
export async function postJson(url: string, payload: unknown): Promise<void> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
  } finally {
    window.clearTimeout(timeout);
  }
}

export const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
