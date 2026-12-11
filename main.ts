// The 3-Ingredient Home Recipe That Tastes Expensive — make.fun bounty
// u-jackxyz72-the-3-ingredient-home-recipe-that-tastes-c8a3559f
//
// Prints one original 3-ingredient recipe line — a dish that tastes like
// it came from an expensive restaurant — to /output/entry.txt and stdout.
//
// The line is held as named parts (dish, method, finish) instead of one
// flat string literal, so each part can be reasoned about on its own and
// the entry is validated BEFORE anything is written. Validation runs
// first and the file is only written once the line is known good, with a
// read-back assert afterwards confirming the write landed byte-identical.
//
// Why this angle: the 2,100+ lines already on the board cluster on the
// same handful of dishes — charred cabbage in miso butter, skin-on
// chicken thighs with lemon, brown-butter gnocchi with sage, miso
// spaghetti, smashed potatoes, dry-seared mushrooms. This line picks a
// corner almost nobody touched: dessert. Ripe pears, browned butter,
// cold mascarpone — three cheap ingredients, one pan, and the trick is
// letting the butter go nut-brown and finishing with flaky salt, so a
// $3 dessert eats like the $30 one on a tasting menu.
//
// Run: node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Gate from the bounty brief: one line, at most 160 characters.
const MIN_CHARS = 1;
const MAX_CHARS = 160;

interface RecipeParts {
  dish: string;
  method: string;
  finish: string;
}

// Each part carries no leading or trailing space; the composer below is
// the only place spacing is added, so a part can never smuggle in a
// double space or a trailing space at the end of the line.
const PARTS: RecipeParts = {
  dish: "Roast ripe pears in browned butter until caramel-edged,",
  method: "spoon over cold mascarpone, finish with flaky salt —",
  finish: "a $30 dessert for $3.",
};

function composeLine(parts: RecipeParts): string {
  // Join the named parts with exactly one space each. Because no part
  // has edge whitespace, the result has no double spaces and no leading
  // or trailing whitespace by construction.
  return [parts.dish, parts.method, parts.finish].join(" ");
}

function charCount(line: string): number {
  // Count real characters (code points), not UTF-16 code units: a line
  // with characters outside the BMP must be measured the way the gate
  // measures it, or an over-long line could slip through a `.length`
  // check that undercounts it.
  return [...line].length;
}

function validateLine(line: string): void {
  // Every gate rule, checked before the line is allowed near the disk.
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("recipe line must be a single line");
  }
  if (line.trim().length === 0) {
    throw new Error("recipe line must not be only whitespace");
  }
  if (line !== line.trim()) {
    throw new Error("recipe line must not have leading or trailing whitespace");
  }
  const count = charCount(line);
  if (count < MIN_CHARS || count > MAX_CHARS) {
    throw new Error(
      `recipe line must be ${MIN_CHARS}-${MAX_CHARS} characters, got ${count}`,
    );
  }
  // A recipe line is one sentence: it must end on sentence-ending
  // punctuation, so a trailing fragment smuggled in after a comma can
  // never pass as the entry.
  if (!/[.!?]$/.test(line)) {
    throw new Error("recipe line must end with sentence-ending punctuation");
  }
  // The brief demands three named ingredients plus one small trick.
  // Butter is the trick here twice over (browned, not just melted) and
  // flaky salt is the finish; assert the names are present so a later
  // edit cannot silently drop an ingredient.
  for (const ingredient of ["pears", "butter", "mascarpone"]) {
    if (!line.toLowerCase().includes(ingredient)) {
      throw new Error(`recipe line must name all three ingredients (missing ${ingredient})`);
    }
  }
  if (!line.includes("browned butter") || !line.includes("flaky salt")) {
    throw new Error("recipe line must name the trick (browned butter, flaky salt)");
  }
}

function outputDir(): string {
  // The grader sandbox provides a writable /output. Locally, fall back to
  // ./output so `node main.ts` still works and exits 0.
  const explicit = process.env.OUTPUT_DIR;
  const preferred = explicit ?? "/output";
  try {
    mkdirSync(preferred, { recursive: true });
    return preferred;
  } catch (err) {
    // An explicitly requested directory must not fail silently: writing
    // entry.txt somewhere else while still exiting 0 would leave the
    // caller looking in an empty directory. Only the built-in default
    // may fall back to ./output.
    if (explicit !== undefined) {
      throw new Error(
        `cannot create OUTPUT_DIR ${JSON.stringify(explicit)}: ${(err as Error).message}`,
      );
    }
    const local = join(process.cwd(), "output");
    mkdirSync(local, { recursive: true });
    return local;
  }
}

// Validate first: a bad line must fail here, before entry.txt is touched.
const line = composeLine(PARTS);
validateLine(line);

const dir = outputDir();
const target = join(dir, "entry.txt");
writeFileSync(target, line, "utf8");

// Read-back assert: the file on disk must be byte-identical to the line
// that passed validation, catching a silent or partial write.
const written = readFileSync(target, "utf8");
if (written !== line) throw new Error("entry.txt does not match the validated line");
console.log(line);
console.log(`(${charCount(line)} characters)`);
