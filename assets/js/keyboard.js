// Changes keys and the text of a phone keyboard into session actions.

// The input element always holds this text. Android then reports the Backspace key.
const SENTINEL = "\u00a0";

/**
 * Compares two values of the input element.
 * @param {string} before The value before the change.
 * @param {string} after The value after the change.
 * @returns {{erase: number, insert: string}} The characters to erase and to add at the end.
 */
export function compareInput(before, after) {
  let same = 0;
  while (same < before.length && before[same] === after[same]) same += 1;
  return { erase: before.length - same, insert: after.slice(same) };
}

/** Sends the keys of an input element to a session. */
export class Keyboard {
  /**
   * @param {HTMLInputElement} input The input element.
   * @param {import("./session.js").Session} session The session.
   */
  constructor(input, session) {
    this.input = input;
    this.session = session;
    this.#clear();
    input.addEventListener("keydown", (event) => this.#keyDown(event));
    input.addEventListener("input", (event) => this.#change(event));
    input.addEventListener("compositionend", () => this.#clear());
  }

  /** The keys with a function. An action returns false to let the browser use the key. */
  #actions = {
    Enter: (session) => session.enter(),
    F3: (session) => session.back(),
    Escape: (session) => session.edit((screen) => screen.reset()),
    Backspace: (session) => session.edit((screen) => screen.backspace()),
    ArrowLeft: (session) => session.edit((screen) => screen.move(-1)),
    ArrowRight: (session) => session.edit((screen) => screen.move(1)),
    ArrowUp: (session) => session.edit((screen) => screen.move(-screen.columns)),
    ArrowDown: (session) => session.edit((screen) => screen.move(screen.columns)),
    Tab: (session, event) => {
      // After the last field, Tab goes to the next part of the page.
      let moved = false;
      session.edit((screen) => { moved = screen.moveToField(event.shiftKey ? -1 : 1); });
      return moved;
    },
  };

  /**
   * Does the action of a key.
   * @param {KeyboardEvent} event The event.
   */
  #keyDown(event) {
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    const action = this.#actions[event.key];
    if (action && action(this.session, event) !== false) {
      event.preventDefault();
      this.#clear();
    }
  }

  /**
   * Sends changed text to the session.
   * @param {InputEvent} event The event.
   */
  #change(event) {
    const { erase, insert } = compareInput(this.previous, this.input.value);
    this.previous = this.input.value;
    this.session.edit((screen) => {
      for (let count = 0; count < erase; count += 1) screen.backspace();
    });
    if (insert) this.session.type(insert);
    // A change during composition breaks the keyboards of some phones.
    if (!event.isComposing) this.#clear();
  }

  /** Puts the input element back to its first state. */
  #clear() {
    this.input.value = SENTINEL;
    this.previous = SENTINEL;
  }
}
