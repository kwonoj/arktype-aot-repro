# arktype-aot-repro

Small projects that show defects in `@ark/aot` 3.0.4 with `arktype` 3.0.4. Each folder is one defect and has its own `package.json`. No folder depends on another folder.

## Requirements

- Node 22.12 or later. `@ark/aot` does not start on an older version.
- npm.

## How to run a repro

Each folder uses the same two commands. Run them in the folder of the defect:

```sh
cd <folder>
npm install --ignore-scripts
npm run repro
```

If the defect is present, `npm run repro` prints a line that starts with `FAIL` and exits with code 1. The `README.md` in each folder has the full output and the cause. The `ISSUE.md` in each folder is the draft of the upstream report.

## Defects

- `01-rspack-binary-asset-corruption`: The Rspack plugin changes the bytes of an imported binary file. The plugin has a transform that Rspack applies to each module, and Rspack runs it as a text loader on an asset module. The bytes that are not valid UTF-8 are replaced, so the output file is larger than the source and is not a valid image. To see it, run `npm run repro` in the folder. The script makes a JPEG file and builds one module that imports it, without and with `precompile.rsbuild()`. Then it compares the size and the SHA-256 hash of the output with the source. `npm run repro:rspack` does the same with `@rspack/core` and `precompile.rspack()`.

- `02-false-props-read-errors`: `ark check` reports "reads props, which a standalone validator lacks" for values that are not an arktype Type. Examples are `this.props` in a React class component and a read of `label`, `message`, `to` or `readonly` on a callback parameter. If the file imports a type from a module that also exports a Type, the report appears. No configuration turns the rule off. To see it, run `npm run repro` in the folder. The script runs `ark check --json` on each file in `src/cases` and prints each error. Each file must have 0 errors, because no file reads a member of a Type.

- `03-prune-worker-out-of-memory`: On a large bundle, the plugin prints `prune: off, because reading the bundle's modules threw Error [ERR_WORKER_OUT_OF_MEMORY]`. The build continues, but the plugin does not prune (remove the validator code that the bundle does not use). The plugin reads the modules of the bundle in a worker thread, and the worker exceeds the heap limit of V8. To see it, run `npm run repro` in the folder. The script generates 9.6 MB of modules and builds them with `--max-old-space-size=512`. The lower heap limit is necessary, because generated modules of this size do not exceed the default limit. The `README.md` in the folder lists the results at the default limit.

- `04-check-output-truncated-on-pipe`: If stdout is a pipe, `ark check` can stop before it writes the full report. `ark check --json` writes only the first 65,536 bytes, so the output is not valid JSON. The text report is cut if the program that reads the pipe is slow, for example `ark check | (sleep 1; wc -c)`. A redirect to a file gives the full report. The cause is a call to `process.exit()` directly after `console.log`. To see it, run `npm run repro` in the folder. The script generates source files that give a large report. It runs `ark check` into a file, into a pipe, and into a pipe with a slow reader. Then it compares the byte counts.

- `05-check-eisdir-on-script-named-folder`: If the folder holds a directory that has a name like a script file, `ark check <folder>` stops with an `EISDIR` error. An example of such a directory is `src/widgets/Download.tsx/`. A glob such as `"src/**/*.ts"` works. To see it, run `npm run repro` in the folder. The script runs `ark check src` on a project that has such a directory and prints the error.

- `06-check-skips-build-out-dist-folders`: `ark check` skips each directory named `build`, `out` or `dist`. This is also true for a directory in `src`. A definition in `src/build/schema.ts` that the build cannot precompile gives no error. To see it, run `npm run repro` in the folder. The script runs `ark check` on a file in `src/build` that has such a definition. Then it runs `ark check` on a copy of the file in a directory with a different name. Only the copy gives the error.

- `07-rspack-rebuild-module-hook-error`: A build with the Rspack plugin fails on `@rspack/core` 2.3.3 and later with `compilation.rebuildModule() is only supported in compiler.hooks.finishMake`. The plugin calls `compilation.rebuildModule()` in a `finishModules` hook, and Rspack 2.3.3 and later accept that call only in `finishMake`. The same build passes on Rspack 2.3.2. To see it, run `npm run repro` in the folder. The script builds one module that defines one Type with `@rspack/core` 2.3.6, without and with `precompile.rsbuild()`. Folders 01, 03 and 08 use Rspack 2.3.2 for this reason.

- `08-prune-same-name-type-export-no-exports`: A production build with the default plugin configuration fails with `export 'Shape' (imported as 'Shape') was not found in './same-name' (module has no exports)`. The module exports a Type and a TypeScript type that have the same name: `export const Shape = type(...)` and `export type Shape = typeof Shape.infer`. The build passes with `prune: false`, without the plugin, or with a different name for the TypeScript type. The cause is not known. To see it, run `npm run repro` in the folder. The script builds the same entry with each of these configurations and prints the result of each build.
