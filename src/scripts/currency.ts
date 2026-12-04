/**
 * Toggle MXN/USD. Sin JS el HTML muestra ambos precios (el toggle está oculto).
 * Con JS: html[data-currency] oculta la moneda no elegida (regla en global.css), los botones
 * llevan aria-pressed y la elección se recuerda en localStorage.
 */
export type Currency = 'mxn' | 'usd';
export const STORAGE_KEY = 'currency';

const isCurrency = (v: unknown): v is Currency => v === 'mxn' || v === 'usd';

export function readCurrency(lang: string, storage: Pick<Storage, 'getItem'> | null): Currency {
  try {
    const v = storage?.getItem(STORAGE_KEY);
    if (isCurrency(v)) return v;
  } catch {
    /* localStorage bloqueado: se usa el valor por defecto */
  }
  return lang === 'es' ? 'mxn' : 'usd';
}

export function initCurrency(): void {
  const toggles = document.querySelectorAll<HTMLElement>('[data-currency-toggle]');
  let store: Storage | null = null;
  try {
    store = window.localStorage;
  } catch {
    store = null;
  }

  const apply = (cur: Currency) => {
    document.documentElement.dataset.currency = cur;
    toggles.forEach((group) =>
      group.querySelectorAll<HTMLButtonElement>('button[data-currency]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.currency === cur));
      }),
    );
  };

  apply(readCurrency(document.documentElement.lang, store));
  toggles.forEach((group) => {
    group.hidden = false;
    group.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLButtonElement>('button[data-currency]');
      const cur = b?.dataset.currency;
      if (!b || !isCurrency(cur)) return;
      apply(cur);
      try {
        store?.setItem(STORAGE_KEY, cur);
      } catch {
        /* sin almacenamiento: la elección vale solo para esta visita */
      }
    });
  });
}
