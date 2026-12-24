import { $$ } from "../util";

export function initAbout() {
  const buttons = $$<HTMLButtonElement>("[data-item]");
  const notes = $$("[data-note]");
  const open = (item: string) => {
    buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.item === item)));
    notes.forEach((note) => note.classList.toggle("is-open", note.dataset.note === item));
  };
  buttons.forEach((button) => button.addEventListener("click", () => open(button.dataset.item!)));
  open(buttons[0].dataset.item!);
}
