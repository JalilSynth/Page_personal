/**
 * Botones «Ver en 3D» de las tarjetas: abren la ventana común (components/Visor3dDialog.astro), muestran la captura
 * grande y montan encima el visor del modelo (scripts/visor3d.ts, chunk aparte). Al cerrar se libera todo.
 */
export function initVisorDialog(): void {
  const dlg = document.querySelector<HTMLDialogElement>('dialog[data-visor-dialog]');
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-visor-open]');
  if (!dlg || !buttons.length || typeof dlg.showModal !== 'function') return;
  const art = dlg.querySelector<HTMLElement>('[data-visor-art]')!;
  // La captura se crea aquí y no en el HTML: un <img> sin src en el marcado sale como imagen rota.
  const img = document.createElement('img');
  img.width = 800;
  img.height = 800;
  img.alt = '';
  img.decoding = 'async';
  img.dataset.visorImg = '';
  art.prepend(img);
  const title = dlg.querySelector<HTMLElement>('[data-visor-title]')!;
  let teardown: (() => void) | null = null;
  let opener: HTMLElement | null = null;
  const close = () => dlg.close();
  dlg.querySelector('[data-visor-close]')?.addEventListener('click', close);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  dlg.addEventListener('close', () => {
    teardown?.();
    teardown = null;
    opener?.focus();
  });
  buttons.forEach((b) => {
    b.hidden = false;
    b.addEventListener('click', async () => {
      opener = b;
      const name = b.dataset.name ?? 'Producto';
      title.textContent = `${name} en 3D`;
      img.src = b.dataset.shot ?? '';
      img.alt = `${name}, modelo 3D.`;
      art.dataset.visor3d = b.dataset.visorOpen;
      art.dataset.name = name;
      art.dataset.bg = getComputedStyle(art).backgroundColor || '#f3ece0';
      dlg.showModal();
      const { mountVisor } = await import('./visor3d');
      if (dlg.open) teardown = await mountVisor(art);
      if (!dlg.open) { teardown?.(); teardown = null; }
    });
  });
}
