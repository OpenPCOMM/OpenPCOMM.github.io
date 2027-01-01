// The bytes that a 3270 terminal sends when you press Enter.

/** The 64 codes of the 12-bit buffer addresses. */
const ADDRESS_CODES = Array.from({ length: 64 }, (_, value) => {
  // Bits 0 and 1 make the byte a graphic EBCDIC character.
  if (value === 0x21) return 0x61;
  const low = value & 0x0f;
  const punctuation = low === 0 || low > 9;
  return (punctuation ? 0x40 : 0xc0) | value;
}).map((code, value) => (value === 0x30 ? 0xf0 : code));

const AID_ENTER = 0x7d;
const SET_BUFFER_ADDRESS = 0x11;

/** EBCDIC ranges of code page 037: the first character, the last one and the first code. */
const EBCDIC_RANGES = [
  ["a", "i", 0x81], ["j", "r", 0x91], ["s", "z", 0xa2],
  ["A", "I", 0xc1], ["J", "R", 0xd1], ["S", "Z", 0xe2], ["0", "9", 0xf0],
];
const EBCDIC_OTHER = { " ": 0x40, ".": 0x4b, "-": 0x60, ",": 0x6b, "'": 0x7d, "&": 0x50, "/": 0x61, "@": 0x7c };
const SUBSTITUTE = 0x3f;

/**
 * Changes a screen position to a 12-bit address.
 * @param {number} position The screen position, less than 4096.
 * @returns {number[]} Two bytes.
 */
export function encodeAddress(position) {
  return [ADDRESS_CODES[position >> 6], ADDRESS_CODES[position & 0x3f]];
}

/**
 * Changes a character to EBCDIC.
 * @param {string} character One character.
 * @returns {number} The code in code page 037, or the substitute code.
 */
export function toEbcdic(character) {
  const range = EBCDIC_RANGES.find(([first, last]) => character >= first && character <= last);
  if (range) return range[2] + character.charCodeAt(0) - range[0].charCodeAt(0);
  return EBCDIC_OTHER[character] ?? SUBSTITUTE;
}

/**
 * Makes the answer to a Read Modified command after the Enter key.
 * @param {import("./screen.js").Screen} screen The screen.
 * @returns {number[]} The key, the cursor address and each modified field.
 */
export function readModified(screen) {
  const fields = screen.fields.filter((field) => field.modified);
  return [
    AID_ENTER,
    ...encodeAddress(screen.cursor),
    ...fields.flatMap((field) => [SET_BUFFER_ADDRESS, ...encodeAddress(field.start), ...[...field.value].map(toEbcdic)]),
  ];
}

/**
 * Writes bytes in hexadecimal.
 * @param {number[]} bytes The bytes.
 * @returns {string} Two digits for each byte, with spaces between them.
 */
export function toHex(bytes) {
  return bytes.map((byte) => byte.toString(16).toUpperCase().padStart(2, "0")).join(" ");
}
