// A small 3270 screen: text, input fields, a cursor and the keyboard rules.

/** The reasons that the keyboard can be locked, as the program shows them. */
export const Inhibit = Object.freeze({
  None: "",
  System: "X  System",
  Protected: "X  Protected field",
  Numeric: "X  Numbers only",
  Full: "X  Field is full",
});

/** An input field on one row. */
export class Field {
  /**
   * Makes an empty field.
   * @param {string} name The name that a panel uses to find the field.
   * @param {number} start The position of the first character.
   * @param {number} length The number of characters.
   * @param {boolean} numeric True if the field accepts only numbers.
   */
  constructor(name, start, length, numeric = false) {
    Object.assign(this, { name, start, length, numeric });
    this.characters = Array(length).fill("");
    this.modified = false;
  }

  /** The text of the field, without the empty positions. */
  get value() {
    return this.characters.join("");
  }

  /**
   * Tells if a screen position is in this field.
   * @param {number} position The screen position.
   * @returns {boolean} True if the field contains the position.
   */
  contains(position) {
    return position >= this.start && position < this.start + this.length;
  }
}

/** The contents of the screen and the state of the keyboard. */
export class Screen {
  /**
   * Makes an empty screen.
   * @param {number} rows The number of rows.
   * @param {number} columns The number of columns.
   */
  constructor(rows, columns) {
    this.rows = rows;
    this.columns = columns;
    this.clear();
  }

  /** Erases the text, the fields and the lock. */
  clear() {
    this.cells = Array.from({ length: this.rows * this.columns }, () => ({ character: " ", color: "", choice: "" }));
    this.fields = [];
    this.cursor = 0;
    this.inhibit = Inhibit.None;
  }

  /**
   * Writes protected text. Text that is too long stops at the edge.
   * @param {number} row The row, from 1.
   * @param {number} column The column, from 1.
   * @param {string} text The text.
   * @param {string} color The name of the color. An empty name is green.
   * @param {string} choice The option that a click on this text selects.
   */
  write(row, column, text, color = "", choice = "") {
    const start = this.position(row, column);
    [...text].slice(0, this.columns - column + 1).forEach((character, offset) => {
      this.cells[start + offset] = { character, color, choice };
    });
  }

  /**
   * Adds an input field. The cursor goes to the first field of the screen.
   * @param {string} name The name of the field.
   * @param {number} row The row, from 1.
   * @param {number} column The column of the first character, from 1.
   * @param {number} length The number of characters.
   * @param {boolean} numeric True if the field accepts only numbers.
   */
  addField(name, row, column, length, numeric = false) {
    const field = new Field(name, this.position(row, column), length, numeric);
    if (this.fields.length === 0) this.cursor = field.start;
    this.fields.push(field);
  }

  /**
   * Changes a row and a column to a position.
   * @param {number} row The row, from 1.
   * @param {number} column The column, from 1.
   * @returns {number} The position, from 0.
   */
  position(row, column) {
    return (row - 1) * this.columns + column - 1;
  }

  /**
   * Finds the field at a position.
   * @param {number} position The screen position.
   * @returns {Field|undefined} The field, if there is one.
   */
  fieldAt(position) {
    return this.fields.find((field) => field.contains(position));
  }

  /**
   * Finds a field by its name.
   * @param {string} name The name of the field.
   * @returns {Field|undefined} The field, if there is one.
   */
  field(name) {
    return this.fields.find((field) => field.name === name);
  }

  /**
   * Types one character at the cursor. An incorrect character locks the keyboard.
   * @param {string} character The character.
   */
  type(character) {
    if (this.inhibit) return;
    const field = this.fieldAt(this.cursor);
    if (!field) {
      // The position after a full field is protected, but that reason is clearer.
      this.inhibit = this.fieldAt(this.cursor - 1) ? Inhibit.Full : Inhibit.Protected;
    } else if (field.numeric && !/[0-9.-]/.test(character)) {
      this.inhibit = Inhibit.Numeric;
    } else {
      field.characters[this.cursor - field.start] = character;
      field.modified = true;
      this.cursor += 1;
    }
  }

  /** Erases the character before the cursor, if it is in the same field. */
  backspace() {
    const field = this.fieldAt(this.cursor - 1);
    if (this.inhibit || !field) return;
    this.cursor -= 1;
    field.characters[this.cursor - field.start] = "";
    field.modified = true;
  }

  /**
   * Moves the cursor. It continues on the opposite edge.
   * @param {number} distance The number of positions. A negative number goes back.
   */
  move(distance) {
    if (this.inhibit) return;
    const size = this.cells.length;
    this.cursor = (this.cursor + distance + size) % size;
  }

  /**
   * Moves the cursor to the next or the previous field.
   * @param {number} direction 1 for the next field, -1 for the previous field.
   * @param {boolean} wrap True to continue from the last field to the first.
   * @returns {boolean} False if there is no field in that direction.
   */
  moveToField(direction, wrap = false) {
    if (this.inhibit) return false;
    const starts = this.fields.map((field) => field.start);
    const target = direction > 0
      ? starts.find((start) => start > this.cursor) ?? (wrap ? starts[0] : undefined)
      : starts.findLast((start) => start < this.cursor);
    if (target === undefined) return false;
    this.cursor = target;
    return true;
  }

  /** True if incorrect input locked the keyboard. */
  get canReset() {
    return this.inhibit !== Inhibit.None && this.inhibit !== Inhibit.System;
  }

  /** Unlocks the keyboard, unless the host is busy. */
  reset() {
    if (this.canReset) this.inhibit = Inhibit.None;
  }

  /**
   * Gives the character, the color and the type of one position.
   * @param {number} position The screen position.
   * @returns {{character: string, color: string, choice: string, input: boolean}} The cell.
   */
  look(position) {
    const field = this.fieldAt(position);
    return field
      ? { character: field.characters[position - field.start] || " ", color: "", choice: "", input: true }
      : { ...this.cells[position], input: false };
  }

  /**
   * Gives the text of the screen for a screen reader.
   * @returns {string} The rows that are not empty.
   */
  toString() {
    const text = this.cells.map((cell) => cell.character).join("");
    return Array.from({ length: this.rows }, (_, row) => text.slice(row * this.columns, (row + 1) * this.columns).trim())
      .filter(Boolean)
      .join(".\n");
  }
}
