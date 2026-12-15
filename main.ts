import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const NEEDS_QUOTE = /[",\n\r]/;
const DOUBLE_QUOTE = /"/g;

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The input directory holds exactly one <id>.in file.
const inName = readdirSync(inDir)[0];
const rows = JSON.parse(readFileSync(inDir + '/' + inName, 'utf8'));

// Null-prototype map: keys such as __proto__ or constructor stay ordinary
// entries. It first marks seen columns, then is reused as the column index.
const colMap = Object.create(null);
const columns = [];
const rowPairs = [];
let pairs = null;

// prefix always ends with '.' (or is '' at the top level), so a field name
// is a single concatenation.
function walk(obj, prefix) {
  const keys = Object.keys(obj);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const value = obj[key];
    const name = prefix + key;
    let cell;
    if (value !== null && typeof value === 'object') {
      if (!Array.isArray(value)) {
        walk(value, name + '.');
        continue;
      }
      cell = JSON.stringify(value);
    } else if (typeof value === 'string') {
      cell = value;
    } else if (value === null) {
      cell = '';
    } else {
      cell = String(value);
    }
    pairs.push(name, cell);
    if (colMap[name] === undefined) {
      colMap[name] = 1;
      columns.push(name);
    }
  }
}

function esc(s) {
  if (s === '') return s;
  return NEEDS_QUOTE.test(s) ? '"' + s.replace(DOUBLE_QUOTE, '""') + '"' : s;
}

for (let i = 0; i < rows.length; i++) {
  pairs = [];
  walk(rows[i], '');
  rowPairs.push(pairs);
}

// Default sort(): UTF-16 code-unit order, no comparator.
columns.sort();
const nCols = columns.length;
for (let i = 0; i < nCols; i++) {
  colMap[columns[i]] = i;
}

const parts = [];
for (let i = 0; i < nCols; i++) {
  if (i > 0) parts.push(',');
  parts.push(esc(columns[i]));
}
parts.push('\n');

for (let i = 0; i < rowPairs.length; i++) {
  const p = rowPairs[i];
  // Sparse array: holes join as empty cells, so no fill pass is needed.
  const cells = new Array(nCols);
  for (let j = 0; j < p.length; j += 2) {
    cells[colMap[p[j]]] = esc(p[j + 1]);
  }
  parts.push(cells.join(','), '\n');
}

writeFileSync(outDir + '/' + inName.slice(0, -3) + '.out', parts.join(''));
