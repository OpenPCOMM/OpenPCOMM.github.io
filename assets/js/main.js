// Starts the demonstration in the page.
import { Keyboard } from "./keyboard.js";
import { createPanels } from "./panels.js";
import { Session } from "./session.js";
import { TerminalView } from "./view.js";

const find = (id) => document.getElementById(id);
const narrow = matchMedia("(max-width: 45rem)");

/**
 * Selects the screen width for the window.
 * @returns {number} 40 columns on a phone, or 80 columns.
 */
const columns = () => (narrow.matches ? 40 : 80);

const output = find("demo-screen");
const input = find("demo-input");
const view = new TerminalView(output, find("demo-title"), find("demo-status"), document.querySelector("[data-key=reset]"));
const data = JSON.parse(find("demo-data").textContent);
const session = new Session(createPanels(data), columns(), (changed, newPanel) => view.draw(changed, newPanel));

new Keyboard(input, session);
narrow.addEventListener("change", () => session.resize(columns()));

output.addEventListener("click", (event) => {
  const choice = event.target.dataset.choice;
  if (choice) {
    session.choose(choice);
    return;
  }
  const position = view.positionAt(event, session.screen);
  session.edit((screen) => {
    // A click on protected text keeps the cursor in its field, ready for input.
    if (!screen.inhibit && screen.fieldAt(position)) screen.cursor = position;
  });
  input.focus({ preventScroll: true });
});

const buttons = {
  enter: () => session.enter(),
  next: () => session.edit((screen) => screen.moveToField(1, true)),
  reset: () => session.edit((screen) => screen.reset()),
  back: () => session.back(),
};
for (const button of document.querySelectorAll("[data-key]")) {
  // The screen keeps the focus. A phone thus keeps its keyboard open.
  button.addEventListener("pointerdown", (event) => event.preventDefault());
  button.addEventListener("click", () => buttons[button.dataset.key]());
}
