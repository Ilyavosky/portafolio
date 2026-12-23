import { sound } from "./sound";
import { $, $$ } from "./util";

const ADDRESS = "ilyacortesruiz@gmail.com";
const COPY_LABEL = "Copiar dirección";

export function initMail() {
  const dialog = $<HTMLDialogElement>(".mail");
  const copy = $<HTMLButtonElement>(".mail-copy");

  $$<HTMLAnchorElement>('a[href^="mailto:"]:not([data-mail])').forEach((link) =>
    link.addEventListener("click", (event) => {
      if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      event.preventDefault();
      copy.textContent = COPY_LABEL;
      dialog.showModal();
    }),
  );

  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(ADDRESS);
      copy.textContent = "Dirección copiada";
      sound("success");
    } catch {
      copy.textContent = "Selecciona la dirección de arriba y cópiala";
    }
  });

  $$("[data-mail]", dialog).forEach((link) => link.addEventListener("click", () => dialog.close()));
  $(".mail-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    if (!inside) dialog.close();
  });
}
