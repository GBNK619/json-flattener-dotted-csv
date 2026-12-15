# Strategy

Single pass over the parsed rows, built for least CPU time with byte-exact
output. Pure Node, no dependencies, no network.

## Flattening

Each row is walked recursively. A nested plain object is descended into with
its key appended to a dotted prefix; the prefix is carried with a trailing
dot so every field name costs one string concatenation. Every other value is
a leaf cell: strings pass through unchanged, numbers and booleans go through
`String(v)`, `null` becomes an empty cell that still names its column, and
arrays are serialized with `JSON.stringify`. An empty object contributes no
column at all, because the recursion simply finds no leaves under it.

Leaf results are collected per row in one flat array of alternating
name/cell pairs. That avoids allocating a map or object per row and keeps the
later placement loop a simple stride-2 scan.

## Columns

Column names are deduplicated in a null-prototype object created with
`Object.create(null)`, so hostile keys such as `__proto__` or `constructor`
behave as ordinary entries. First sight of a name appends it to the column
list; after all rows are walked, the list is ordered with the default
`sort()` and no comparator, which is exactly UTF-16 code-unit order. The same
null-prototype object is then reused as the name-to-index map, so no second
map is allocated.

## CSV emission

Each row is materialized as a sparse array sized to the column count; only
present cells are assigned, and holes join as empty fields, which skips a
fill pass over every row. Quoting is decided by one precompiled regular
expression testing for comma, double quote, LF, or CR — nothing else triggers
quotes, so leading/trailing spaces or tabs and empty fields stay bare.
Embedded double quotes are doubled. The header goes through the same quoting
function as data cells.

Output is accumulated as an array of string chunks (header fields, row
lines, LF terminators) and written with a single `writeFileSync`, so there is
one join and one write for the whole file. Every line, including the header
and the last row, ends with exactly one LF; an empty input array therefore
produces just the header line's LF, and a row with no columns produces an
empty line.

Validated against the public examples byte for byte.
