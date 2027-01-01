import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { encodeAddress, readModified, toEbcdic, toHex } from "../assets/js/datastream.js";
import { compareInput } from "../assets/js/keyboard.js";
import { createPanels, wrapText } from "../assets/js/panels.js";
import { Inhibit, Screen } from "../assets/js/screen.js";
import { Session } from "../assets/js/session.js";

const DATA = {
  hosts: [{ name: "IBM mainframe", display: "3270", state: "done", label: "Works today" }],
  roadmap: [{ version: "0.1", steps: [{ name: "Foundation", state: "done" }] }],
};

/**
 * Starts a session with a host that answers immediately.
 * @param {number} columns The number of columns.
 * @returns {Session} The session.
 */
function start(columns = 80) {
  return new Session(createPanels(DATA), columns, () => {}, (task) => task());
}

/**
 * Makes a screen with one text field and one numeric field.
 * @returns {Screen} The screen.
 */
function form() {
  const screen = new Screen(24, 80);
  screen.addField("name", 2, 2, 3);
  screen.addField("number", 3, 2, 3, true);
  return screen;
}

test("buffer addresses agree with the 3270 address table", () => {
  const known = { 0: "40 40", 79: "C1 4F", 80: "C1 50", 1760: "5B 60", 1919: "5D 7F", 2112: "61 40", 3072: "F0 40" };
  for (const [position, expected] of Object.entries(known)) {
    assert.equal(toHex(encodeAddress(Number(position))), expected);
  }
  const codes = Array.from({ length: 64 }, (_, value) => encodeAddress(value)[1]);
  assert.equal(new Set(codes).size, 64);
});

test("text becomes EBCDIC", () => {
  assert.equal(toHex([..."AIJRSZaz09 ~"].map(toEbcdic)), "C1 C9 D1 D9 E2 E9 81 A9 F0 F9 40 3F");
});

test("Read Modified sends only the changed fields", () => {
  const screen = form();
  assert.equal(toHex(readModified(screen)), "7D C1 D1");
  screen.type("A");
  assert.equal(toHex(readModified(screen)), "7D C1 D2 11 C1 D1 C1");
});

test("incorrect input locks the keyboard until Reset", () => {
  const screen = form();
  [..."ABCD"].forEach((character) => screen.type(character));
  assert.equal(screen.inhibit, Inhibit.Full);
  assert.equal(screen.field("name").value, "ABC");
  screen.reset();
  screen.moveToField(1);
  screen.type("x");
  assert.equal(screen.inhibit, Inhibit.Numeric);
  screen.reset();
  screen.cursor = 0;
  screen.type("x");
  assert.equal(screen.inhibit, Inhibit.Protected);
});

test("field movement stops at the last field unless it wraps", () => {
  const screen = form();
  assert.equal(screen.moveToField(1), true);
  assert.equal(screen.moveToField(1), false);
  assert.equal(screen.moveToField(1, true), true);
  assert.equal(screen.cursor, screen.field("name").start);
});

test("backspace stays in the field", () => {
  const screen = form();
  screen.type("A");
  screen.backspace();
  screen.backspace();
  assert.equal(screen.field("name").value, "");
  assert.equal(screen.cursor, screen.field("name").start);
});

test("the menu opens panels and explains incorrect options", () => {
  const session = start();
  session.enter();
  assert.match(session.screen.toString(), /Type a number from 1 to 3/);
  session.type("9");
  session.enter();
  assert.match(session.screen.toString(), /There is no option 9/);
  session.choose("2");
  assert.equal(session.panel.title, "Roadmap");
  session.back();
  session.back();
  assert.equal(session.panel.title, "OpenPCOMM");
});

test("the keyboard stays locked while the host works", () => {
  const session = new Session(createPanels(DATA), 80, () => {}, () => {});
  session.enter();
  session.edit((screen) => screen.reset());
  assert.equal(session.screen.inhibit, Inhibit.System);
});

test("long practice data fits on both screen widths", () => {
  for (const columns of [40, 80]) {
    const session = start(columns);
    session.choose("3");
    session.type("ABCDEFGHIJKL");
    session.edit((screen) => screen.moveToField(1));
    session.type("123456");
    session.enter();
    assert.match(session.screen.toString().replaceAll(".\n", " "), /F6.*The text is in EBCDIC.*F3=Back/);
  }
});

test("phone keyboards can replace the text that they sent", () => {
  assert.deepEqual(compareInput("_he", "_hello"), { erase: 0, insert: "llo" });
  assert.deepEqual(compareInput("_teh", "_the"), { erase: 2, insert: "he" });
  assert.deepEqual(compareInput("_", ""), { erase: 1, insert: "" });
});

test("wrapText divides lines at spaces", () => {
  assert.deepEqual(wrapText("one two three", 7), ["one two", "three"]);
});

test("the names of the roadmap steps fit beside their states", () => {
  const data = readFileSync(new URL("../_data/roadmap.yml", import.meta.url), "utf8");
  const names = [...data.matchAll(/name: "?([^",]+)/g)].map((match) => match[1]);
  assert.equal(names.length, 14);
  for (const name of names) assert.ok(name.length <= 22, name);
});
