# `@ark/aot` 3.0.4: `ark check` skips folders with the name `build`, `out` or `dist` at any depth (for example `src/build`), with no message

### Report

`ark check src` does not check scripts in `src/build`, `src/out` or `src/dist`, and the report does not mention it. These are source folders in some projects (for example code for a "build" feature). The bundler plugin transforms them (its filter excludes only `node_modules`), so `ark check` can pass while the build fails.

### Repro

The same file in four folders, and `src/index.ts` that imports all four:

```ts
// src/build/schema.ts, src/out/schema.ts, src/dist/schema.ts, src/forms/schema.ts
import { type } from "arktype"
export const Field = type({ name: "strin" }) // ParseError
```

```
$ npx arktype check src
src/forms/schema.ts:4:22  type({ name: "strin" }) throws a ParseError
  'strin' is unresolvable. Did you mean 'string'?
  Fix the definition, which throws the same ParseError at runtime, or set allowUnsafe: true to build anyway, with a warning.
1 site in 2 files: 0 accepted (0.0%)

$ npx arktype check src/build/schema.ts
ark check was given src/build/schema.ts, which holds scripts only in directories it skips (node_modules, out, dist and build) or as declaration files. Name a script, a directory holding scripts or a glob that matches some.

$ npx arktype check src/build
src/build/schema.ts:4:22  type({ name: "strin" }) throws a ParseError
  ...
1 site in 1 file: 0 accepted (0.0%)
```

Expected: four reports for `ark check src`, and a check of a file that is named explicitly.

### Cause

`out/check.js`:

```js
const ignoredDirs = /(^|[/\\])(node_modules|out|dist|build)([/\\]|$)/;
const isExcluded = (path) => ignoredDirs.test(path) || path.endsWith(".d.ts");
```

The expression matches the name at any depth, and `sourcesOf` uses it for each glob, for patterns that the user names too. `ark check src/build` works only because that glob runs with `cwd` set to the folder.

### Suggestion

Skip `out`, `dist` and `build` only at the top of the `cwd`, do not apply the exclusion to explicit paths, and print the folders that were skipped.

### Versions

`@ark/aot` 3.0.4, `arktype` 3.0.4, Node 24.22.1, macOS arm64.
