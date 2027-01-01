// A session connects the keys, the screen and the panels.
import { Inhibit, Screen } from "./screen.js";

const ROWS = 24;
const HOST_DELAY_MS = 220;

export class Session {
  /**
   * Starts a session at the first panel.
   * @param {import("./panels.js").Panel} panel The first panel.
   * @param {number} columns The number of columns.
   * @param {(session: Session, newPanel: boolean) => void} onChange Runs after each change.
   * @param {(task: () => void, delay: number) => void} schedule Starts a task after a delay.
   */
  constructor(panel, columns, onChange, schedule = (task, delay) => setTimeout(task, delay)) {
    Object.assign(this, { onChange, schedule });
    this.path = [panel];
    this.resize(columns);
  }

  /** The panel that the screen shows. */
  get panel() {
    return this.path.at(-1);
  }

  /**
   * Draws the panel on a screen with a different width.
   * @param {number} columns The number of columns.
   */
  resize(columns) {
    this.screen = new Screen(ROWS, columns);
    this.show();
  }

  /**
   * Draws the panel again.
   * @param {string} message An error message, if there is one.
   */
  show(message = "") {
    this.panel.draw(this.screen, message);
    this.onChange(this, true);
  }

  /**
   * Does an action on the screen, then reports the change.
   * @param {(screen: Screen) => void} action The action.
   */
  edit(action) {
    action(this.screen);
    this.onChange(this, false);
  }

  /**
   * Types text, one character at a time.
   * @param {string} text The text.
   */
  type(text) {
    this.edit((screen) => [...text].forEach((character) => screen.type(character)));
  }

  /** Sends the screen to the demonstration host. */
  enter() {
    this.#send(() => {
      const { panel, message } = this.panel.enter(this.screen);
      if (panel) this.path.push(panel);
      return message;
    });
  }

  /** Goes back to the panel before this one. */
  back() {
    this.#send(() => {
      if (this.path.length > 1) this.path.pop();
    });
  }

  /**
   * Selects an option of a menu.
   * @param {string} choice The number of the option.
   */
  choose(choice) {
    this.screen.reset();
    if (this.screen.inhibit) return;
    const field = this.screen.field("option");
    this.screen.cursor = field.start;
    field.characters.fill("");
    this.type(choice);
    this.enter();
  }

  /**
   * Locks the keyboard while the host works, then shows its answer.
   * @param {() => string|undefined} work Changes the path and can return a message.
   */
  #send(work) {
    if (this.screen.inhibit) return;
    this.edit((screen) => { screen.inhibit = Inhibit.System; });
    this.schedule(() => this.show(work()), HOST_DELAY_MS);
  }
}
