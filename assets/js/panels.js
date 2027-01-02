// The panels of the demonstration host.
import { readModified, toHex } from "./datastream.js";

const MARGIN = 3;
const STATE_LABELS = { done: "Done", active: "In progress", planned: "Planned" };
const STATE_COLORS = { done: "", active: "yellow", planned: "blue" };

/**
 * Divides text into lines at the spaces.
 * @param {string} text The text.
 * @param {number} width The maximum length of a line.
 * @returns {string[]} The lines.
 */
export function wrapText(text, width) {
  const lines = [""];
  for (const word of text.split(" ")) {
    const line = lines.at(-1);
    if (line && line.length + 1 + word.length > width) lines.push(word);
    else lines[lines.length - 1] = line ? `${line} ${word}` : word;
  }
  return lines;
}

/** The base class of all panels. It draws the title, the message and the keys. */
export class Panel {
  /** @param {string} title The title on the first row. */
  constructor(title) {
    this.title = title;
  }

  /**
   * Draws the full panel.
   * @param {import("./screen.js").Screen} screen The screen.
   * @param {string} message An error message, if there is one.
   */
  draw(screen, message = "") {
    screen.clear();
    screen.write(1, Math.floor((screen.columns - this.title.length) / 2) + 1, this.title, "white");
    this.drawBody(screen);
    screen.write(screen.rows - 2, MARGIN, message, "red");
    screen.write(screen.rows, MARGIN, this.keys(), "blue");
  }

  /**
   * Draws the part between the title and the message.
   * @param {import("./screen.js").Screen} _screen The screen.
   */
  drawBody(_screen) {}

  /**
   * Gives the keys for the last row.
   * @returns {string} The keys and their functions.
   */
  keys() {
    return "F3=Back";
  }

  /**
   * Answers the Enter key.
   * @param {import("./screen.js").Screen} _screen The screen with the input.
   * @returns {{panel?: Panel, message?: string}} The next panel or a message.
   */
  enter(_screen) {
    return {};
  }

  /**
   * Writes a paragraph on as many rows as necessary.
   * @param {import("./screen.js").Screen} screen The screen.
   * @param {number} row The first row.
   * @param {string} text The text.
   * @param {string} color The name of the color.
   * @returns {number} The row after the paragraph.
   */
  paragraph(screen, row, text, color = "turquoise") {
    const lines = wrapText(text, screen.columns - 2 * MARGIN + 2);
    lines.forEach((line, index) => screen.write(row + index, MARGIN, line, color));
    return row + lines.length;
  }

  /**
   * Writes names on the left and states on the right.
   * @param {import("./screen.js").Screen} screen The screen.
   * @param {number} row The first row.
   * @param {{name: string, state: string, label?: string}[]} items The items.
   * @param {number} column The column of the states.
   * @returns {number} The row after the list.
   */
  stateList(screen, row, items, column) {
    items.forEach((item, index) => {
      screen.write(row + index, MARGIN, item.name);
      screen.write(row + index, column, item.label ?? STATE_LABELS[item.state], STATE_COLORS[item.state]);
    });
    return row + items.length;
  }
}

/** A panel that starts other panels. */
export class MenuPanel extends Panel {
  /**
   * @param {string} title The title.
   * @param {{panel: Panel, name: string, about: string}[]} options The options, from 1.
   */
  constructor(title, options) {
    super(title);
    this.options = options;
  }

  drawBody(screen) {
    let row = this.paragraph(screen, 3, "Type the number of an option. Then press Enter.") + 1;
    this.options.forEach(({ name, about }, index) => {
      const choice = String(index + 1);
      screen.write(row, MARGIN, `${choice}  ${name}`, "white", choice);
      // A small screen has the explanation on the next row.
      const wide = screen.columns >= 80;
      screen.write(wide ? row : row + 1, wide ? 24 : MARGIN + 3, about, "", choice);
      row += wide ? 2 : 3;
    });
    screen.write(row + 1, MARGIN, "Option ===>", "turquoise");
    screen.addField("option", row + 1, MARGIN + 12, 2);
  }

  keys() {
    return "Enter=Select";
  }

  enter(screen) {
    const option = screen.field("option").value.trim();
    if (!option) return { message: `Type a number from 1 to ${this.options.length}.` };
    const selected = this.options[Number(option) - 1];
    return selected ? { panel: selected.panel } : { message: `There is no option ${option}.` };
  }
}

/** The host types and their states. */
export class HostsPanel extends Panel {
  /** @param {{name: string, display: string, state: string, label: string}[]} hosts The hosts. */
  constructor(hosts) {
    super("Hosts");
    this.hosts = hosts;
  }

  drawBody(screen) {
    let row = 3;
    for (const host of this.hosts) {
      screen.write(row, MARGIN, host.name, "white");
      row = this.stateList(screen, row + 1, [{ ...host, name: `${host.display} display` }], 18) + 1;
    }
    this.paragraph(screen, row + 1, "Connections can be secure, with TLS and certificates. The DOS program does not have them.");
  }
}

/** The steps of the roadmap. */
export class RoadmapPanel extends Panel {
  /** @param {{version: string, steps: {name: string, state: string}[]}[]} versions The versions. */
  constructor(versions) {
    super("Roadmap");
    this.versions = versions;
  }

  drawBody(screen) {
    let row = 3;
    let number = 0;
    for (const { version, steps } of this.versions) {
      screen.write(row, MARGIN, `Version ${version}`, "white");
      const items = steps.map((step) => ({ ...step, name: `${String(++number).padStart(2)} ${step.name}` }));
      row = this.stateList(screen, row + 1, items, 29);
    }
  }
}

/** Two input fields that show the keyboard rules and the data for the host. */
export class PracticePanel extends Panel {
  constructor() {
    super("Keyboard practice");
  }

  drawBody(screen) {
    const row = this.paragraph(screen, 3, "Type a letter in the number field. The keyboard locks. Press Reset to unlock it.") + 1;
    screen.write(row, MARGIN, "Name");
    screen.addField("name", row, 12, 12);
    screen.write(row + 2, MARGIN, "Number");
    screen.addField("number", row + 2, 12, 6, true);
  }

  keys() {
    return "Enter=Send  F3=Back";
  }

  enter(screen) {
    const bytes = toHex(readModified(screen));
    const name = screen.field("name").value.trim();
    return { panel: new SentPanel(name, bytes) };
  }
}

/** The answer to the practice panel. It shows the bytes that the terminal sent. */
export class SentPanel extends Panel {
  /**
   * @param {string} name The name that the person typed.
   * @param {string} bytes The bytes in hexadecimal.
   */
  constructor(name, bytes) {
    super("The host received your data");
    this.name = name;
    this.bytes = bytes;
  }

  drawBody(screen) {
    let row = this.paragraph(screen, 3, this.name ? `Hello, ${this.name}.` : "You did not type a name.", "white") + 1;
    row = this.paragraph(screen, row, "A 3270 terminal sends nothing until you press Enter. Then it sends the key, the position of the cursor and each field that you changed:") + 1;
    row = this.paragraph(screen, row, this.bytes, "yellow") + 1;
    this.paragraph(screen, row, "7D is the Enter key. 11 starts the address of a field. The text is in EBCDIC.");
  }
}

/**
 * Makes the first panel and all panels below it.
 * @param {{roadmap: object[], hosts: object[]}} data The data of the page.
 * @returns {Panel} The menu.
 */
export function createPanels({ roadmap, hosts }) {
  return new MenuPanel("OpenPCOMM", [
    { name: "Hosts", about: "The systems you can connect to", panel: new HostsPanel(hosts) },
    { name: "Roadmap", about: "The 14 steps to version 1.0", panel: new RoadmapPanel(roadmap) },
    { name: "Keyboard", about: "See how a 3270 keyboard locks", panel: new PracticePanel() },
  ]);
}
