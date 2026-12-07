# 06: `ark check` skips each folder with the name `build`, `out` or `dist`, at any depth, with no message

## Expected

`ark check src` checks each script in `src`. The docs say that `ark check` with no argument skips `node_modules`, `dist`, `out` and `build`, which is sensible for build output at the top of a project. A source folder such as `src/build` is not build output.

## Actual

`src/build/schema.ts`, `src/out/schema.ts` and `src/dist/schema.ts` are not checked, and the report does not say so. The same file in `src/forms` is reported. The summary counts only the files that were read (`1 site in 2 files`), so nothing shows that three files were left out. The bundler plugin does transform these files (its filter excludes only `node_modules`, `out/host.js` lines 360 to 367), so a clean `ark check` does not mean that the build passes.

Also:

- `ark check src/build/schema.ts` refuses the file: `ark check was given src/build/schema.ts, which holds scripts only in directories it skips (node_modules, out, dist and build) or as declaration files.` A file that is named explicitly cannot be checked at all.
- `ark check src/build` (the folder itself) does check `src/build/schema.ts`. So the same file is checked or not, depending on how it is named.
- `src/index.ts` imports all four modules. Imports are not followed into the skipped folders.

## Run

```sh
npm install --ignore-scripts
npm run repro
```

`src/build`, `src/out`, `src/dist` and `src/forms` each hold the same `schema.ts` with one definition that throws a ParseError (`type({ name: "strin" })`). The script expects one report for each of the four files.

## Output

```

> repro-06-check-skips-build-out-dist-folders@0.0.0 repro
> node repro.mjs

$ ark check src
src/forms/schema.ts:4:22  type({ name: "strin" }) throws a ParseError
  'strin' is unresolvable. Did you mean 'string'?
  Fix the definition, which throws the same ParseError at runtime, or set allowUnsafe: true to build anyway, with a warning.
1 site in 2 files: 0 accepted (0.0%)
(exit code 1)

$ ark check src/build/schema.ts
ark check was given src/build/schema.ts, which holds scripts only in directories it skips (node_modules, out, dist and build) or as declaration files. Name a script, a directory holding scripts or a glob that matches some.
(exit code 1)

$ ark check src/build
src/build/schema.ts:4:22  type({ name: "strin" }) throws a ParseError
  'strin' is unresolvable. Did you mean 'string'?
  Fix the definition, which throws the same ParseError at runtime, or set allowUnsafe: true to build anyway, with a warning.
1 site in 1 file: 0 accepted (0.0%)
(exit code 1)

ark check src --json: files 2, sites 1, errors 1
reported: src/forms/schema.ts
FAIL: no report for src/build/schema.ts, src/dist/schema.ts, src/out/schema.ts
```

## Cause

`node_modules/@ark/aot/out/check.js`, lines 19 to 21:

```js
// globSync tests a directory by its name and its path, and a file by its name
const ignoredDirs = /(^|[/\\])(node_modules|out|dist|build)([/\\]|$)/;
const isExcluded = (path) => ignoredDirs.test(path) || path.endsWith(".d.ts");
```

The expression matches the name as a path segment at any depth. `sourcesOf` (line 24) gives `isExcluded` to each `globSync` call, for a pattern that the user names too. `ark check src/build` works only because its glob runs with `cwd` set to that folder, so the relative paths do not have the segment `build`.

A fix: skip `out`, `dist` and `build` only at the top of the `cwd` (or use `.gitignore`), do not apply the exclusion to a path that the user names explicitly, and print a line that says which folders were skipped.

## Versions

- `@ark/aot` 3.0.4 and `arktype` 3.0.4. 3.0.4 is the newest `@ark/aot` on npm (`npm view @ark/aot version`), so there is no newer version to test.
- Node 24.22.1, npm 11.11.0, macOS (darwin arm64).
- That the plugin transforms files in `src/build` was read from the source (`transformedFilterOf`) and was not run in a bundler.
