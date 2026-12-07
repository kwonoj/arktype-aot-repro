# `@ark/aot` 3.0.4: `ark check <folder>` stops with `EISDIR` when the folder has a directory with a name like `Download.tsx`

### Report

Some projects have a directory for each component with the name of the component file, for example `src/widgets/Download.tsx/index.tsx`. `ark check src` then stops, and the message does not name the path:

```
$ npx arktype check src
EISDIR: illegal operation on a directory, read
$ echo $?
1
```

`npx arktype check` (no argument) and `npx arktype check "src/**/*.{ts,tsx}"` work.

### Repro

```
src/schema.ts                      export const Widget = type({ name: "string" })
src/widgets/Download.tsx/index.tsx export const Download = () => null
```

### Cause

`out/check.js`, `sourcesOf`: the first loop calls `statSync` for each match of the patterns and separates directories from files. The second loop globs `**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}` in each directory and adds each match as a file with no check. The directory `Download.tsx` matches, and `readFileSync` throws `EISDIR` in `check`.

A fix: skip directories in the second loop (`statSync`, or `globSync` with `withFileTypes: true`).

### Versions

`@ark/aot` 3.0.4, `arktype` 3.0.4, Node 24.22.1, macOS arm64.
