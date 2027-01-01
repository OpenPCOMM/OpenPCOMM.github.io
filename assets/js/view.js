// Draws a session in the page.

/** Draws the screen, the operator information area and the window title. */
export class TerminalView {
  /**
   * @param {HTMLElement} output The element for the screen.
   * @param {HTMLElement} title The element for the window title.
   * @param {HTMLElement} status The live region for screen readers.
   * @param {HTMLElement} resetButton The button that unlocks the keyboard.
   */
  constructor(output, title, status, resetButton) {
    Object.assign(this, { output, title, status, resetButton });
  }

  /**
   * Draws the full session.
   * @param {import("./session.js").Session} session The session.
   * @param {boolean} newPanel True if a screen reader must read the panel.
   */
  draw({ screen }, newPanel) {
    this.output.style.setProperty("--columns", screen.columns);
    this.title.textContent = `Session A - demonstration [${screen.rows} x ${screen.columns}]`;
    const rows = Array.from({ length: screen.rows }, (_, row) => this.#row(screen, row));
    this.output.replaceChildren(...rows, this.#informationArea(screen));
    this.resetButton.classList.toggle("needed", screen.canReset);
    if (newPanel) this.status.textContent = screen.toString();
    else if (screen.inhibit) this.status.textContent = `Keyboard locked. ${screen.inhibit.slice(1).trim()}.`;
  }

  /**
   * Draws one row. Cells with the same look share one element.
   * @param {import("./screen.js").Screen} screen The screen.
   * @param {number} row The row, from 0.
   * @returns {HTMLElement} The row.
   */
  #row(screen, row) {
    const line = document.createElement("div");
    let run = null;
    for (let position = row * screen.columns; position < (row + 1) * screen.columns; position += 1) {
      const { character, color, choice, input } = screen.look(position);
      const look = [color, input && "input", choice && "choice", position === screen.cursor && "cursor"].filter(Boolean).join(" ");
      if (run?.className !== look) {
        run = document.createElement("span");
        run.className = look;
        if (choice) run.dataset.choice = choice;
        line.append(run);
      }
      run.textContent += character;
    }
    return line;
  }

  /**
   * Draws the row below the screen: the lock and the cursor position.
   * @param {import("./screen.js").Screen} screen The screen.
   * @returns {HTMLElement} The row.
   */
  #informationArea(screen) {
    const row = String(Math.floor(screen.cursor / screen.columns) + 1).padStart(2, "0");
    const column = String((screen.cursor % screen.columns) + 1).padStart(3, "0");
    const line = document.createElement("div");
    line.className = "oia";
    line.textContent = `TA  ${screen.inhibit}`.padEnd(screen.columns - 7) + `${row}/${column}`;
    return line;
  }

  /**
   * Finds the screen position below the pointer.
   * @param {PointerEvent} event The event.
   * @param {import("./screen.js").Screen} screen The screen.
   * @returns {number} The position. It is always on the screen.
   */
  positionAt(event, screen) {
    const first = this.output.firstElementChild.getBoundingClientRect();
    const limit = (value, maximum) => Math.max(0, Math.min(maximum - 1, Math.floor(value)));
    const column = limit(((event.clientX - first.left) / first.width) * screen.columns, screen.columns);
    const row = limit((event.clientY - first.top) / first.height, screen.rows);
    return row * screen.columns + column;
  }
}
