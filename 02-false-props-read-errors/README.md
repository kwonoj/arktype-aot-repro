# 02: false "reads props, which a standalone validator lacks" errors (R4) on values that are not Types

## Expected

`ark check` (and a build with the plugin) reports a read of a Type member only where the value can be an arktype Type.

## Actual

It reports rule `R4` errors such as `this.props reads props, which a standalone validator lacks` for `this.props` in a class, and `item.label reads label, ...` for a parameter of a callback that is a JSX attribute. None of these values is a Type. The process exits with code 1, and a bundler build with the plugin fails with the same message.

## Run

```sh
npm install --ignore-scripts
npm run repro
```

`repro.mjs` runs `ark check <file> --json` for each file in `src/cases`. No file there reads a member of a Type, so each file must have 0 errors. Files `01` to `05` show the defect. Files `10` to `15` are controls that differ in one point and pass.

To see the plain report for one file: `npx arktype check src/cases/01-class-destructure.tsx`

```
src/cases/01-class-destructure.tsx:11:11  label reads label, which a standalone validator lacks
  the build can't tell where `this.props` comes from, so it may be a Type, which the standalone runtime replaces with a validator
  If it isn't a Type, annotate it with its type. If it is, build with runtime: "arktype".
src/cases/01-class-destructure.tsx:11:21  this.props reads props, which a standalone validator lacks
  the build can't tell where `this` comes from, so it may be a Type, which the standalone runtime replaces with a validator
  If it isn't a Type, annotate it with its type. If it is, build with runtime: "arktype".
0 sites in 1 file: 0 accepted (100.0%), 2 errors outside a site
```

## Output of `npm run repro`

```

> repro-02-false-props-read-errors@0.0.0 repro
> node repro.mjs

FAIL  src/cases/01-class-destructure.tsx  (2 errors, expected 0)
        11:11  [R4] label reads label, which a standalone validator lacks
          the build can't tell where `this.props` comes from, so it may be a Type, which the standalone runtime replaces with a validator
        11:21  [R4] this.props reads props, which a standalone validator lacks
          the build can't tell where `this` comes from, so it may be a Type, which the standalone runtime replaces with a validator
FAIL  src/cases/02-class-member-access.tsx  (1 errors, expected 0)
        11:10  [R4] this.props reads props, which a standalone validator lacks
          the build can't tell where `this` comes from, so it may be a Type, which the standalone runtime replaces with a validator
FAIL  src/cases/03-plain-class-inherited-members.ts  (6 errors, expected 0)
        15:10  [R4] this.props reads props, which a standalone validator lacks
          the build can't tell where `this` comes from, so it may be a Type, which the standalone runtime replaces with a validator
        18:11  [R4] this.label reads label, which a standalone validator lacks
          the build can't tell where `this` comes from, so it may be a Type, which the standalone runtime replaces with a validator
        18:23  [R4] this.message reads message, which a standalone validator lacks
          the build can't tell where `this` comes from, so it may be a Type, which the standalone runtime replaces with a validator
        18:37  [R4] this.to reads to, which a standalone validator lacks
          the build can't tell where `this` comes from, so it may be a Type, which the standalone runtime replaces with a validator
        18:46  [R4] this.readonly reads readonly, which a standalone validator lacks
          the build can't tell where `this` comes from, so it may be a Type, which the standalone runtime replaces with a validator
        18:61  [R4] this.default reads default, which a standalone validator lacks
          the build can't tell where `this` comes from, so it may be a Type, which the standalone runtime replaces with a validator
FAIL  src/cases/04-jsx-callback-params.tsx  (4 errors, expected 0)
        17:54  [R4] item.label reads label, which a standalone validator lacks
          the build can't tell where `item` comes from, so it may be a Type, which the standalone runtime replaces with a validator
        18:54  [R4] item.message reads message, which a standalone validator lacks
          the build can't tell where `item` comes from, so it may be a Type, which the standalone runtime replaces with a validator
        19:54  [R4] item.to reads to, which a standalone validator lacks
          the build can't tell where `item` comes from, so it may be a Type, which the standalone runtime replaces with a validator
        20:54  [R4] item.readonly reads readonly, which a standalone validator lacks
          the build can't tell where `item` comes from, so it may be a Type, which the standalone runtime replaces with a validator
FAIL  src/cases/05-hint-does-not-apply-to-this.tsx  (3 errors, expected 0)
        12:10  [R4] this.props reads props, which a standalone validator lacks
          the build can't tell where `this` comes from, so it may be a Type, which the standalone runtime replaces with a validator
        15:24  [R4] this.props reads props, which a standalone validator lacks
          the build can't tell where `this` comes from, so it may be a Type, which the standalone runtime replaces with a validator
        19:11  [R4] this.props reads props, which a standalone validator lacks
          the build can't tell where `this` comes from, so it may be a Type, which the standalone runtime replaces with a validator
ok    src/cases/10-control-no-schema-import.tsx  (0 errors, expected 0)
ok    src/cases/11-control-type-only-barrel.tsx  (0 errors, expected 0)
ok    src/cases/12-control-import-type-from-plain-module.tsx  (0 errors, expected 0)
ok    src/cases/13-control-own-props-field.ts  (0 errors, expected 0)
ok    src/cases/14-control-annotated-or-destructured-callback-param.tsx  (0 errors, expected 0)
ok    src/cases/15-control-self-alias.tsx  (0 errors, expected 0)

FAIL: 16 false errors on values that are not arktype Types
```

## The minimal trigger

Two conditions are necessary.

1. The file imports from a module that exports an arktype Type. The import can be type-only: `import type { Shape } from "./schemas"` and `import { type Shape } from "./schemas"` both trigger it. A value import triggers it too.
2. The file reads a member with the name of a Type method from a value that the build cannot follow. The names are the keys of `typeMemberKinds` in `out/graph.js` (lines 623 to 683). They include `props`, `label`, `message`, `to`, `readonly`, `default`, `optional`, `in`, `out`, `as`, `and`, `or`, `get`, `map`, `filter`, `pick`, `omit`, `merge`, `extract`, `exclude`, `select`, `describe`, `configure`, `required`, `partial`, `array`.

Values that the build cannot follow, as found here:

- `this` in a class, for each member that the class body does not declare itself. `props` from `React.Component` is the common case. React is not necessary: `03-plain-class-inherited-members.ts` has no React, and the base class is in the same file. Destructuring (`const { label } = this.props`) gives two errors, one for `props` and one for `label`. Member access (`this.props.label`) gives one.
- A parameter of a function that is the value of a JSX attribute, when the component's props type cannot be read from source (a component from a package, or a `declare const`): `<List render={item => item.label} />`.

What makes the errors disappear:

| Change | Result |
| --- | --- |
| No import from the module that exports a Type (`10`) | no error |
| The type comes through a file with only `export type { Shape } from "./schemas"` (`11`) | no error |
| The imported type comes from a module that has no arktype (`12`) | no error |
| The class body declares `props` and assigns it in the constructor (`13`) | no error |
| The callback parameter has a type annotation, or is destructured, or the component is a function in the same file with typed props (`14`) | no error |
| The attribute is on an intrinsic element such as `<ul onClick={...}>` | no error |
| `const self: Panel = this; self.props.label` (`15`) | no error |
| `this: Panel` parameter, `const props: Props = this.props`, `(this.props as Props).label` (`05`) | still an error |

The config in `ark.json` is not part of the trigger: the result is the same with no `ark.json` and with only `{ "precompile": { "preset": "smallest" } }`. The result is also the same with `react` 19.2.0 installed.

Not reproduced: reads of `.label`, `.message`, `.to`, `.readonly` on parameters of plain callbacks such as `items.map(item => item.label)`, `promise.then(...)`, or on untyped function parameters. Only the JSX attribute form gave these errors here.

The original observation was that some class components with the same import had no report. No property of the class was found that gives this result, apart from a class that declares `props` itself. Each class shape that was tried is reported: with a `state` field, with a constructor, with `static defaultProps`, with an arrow function property, `export default class`. The condition on the imports is the one that decides.

## No option turns it off

- `allowUnsafe` does not cover it: `npm run repro -- --allow-unsafe` gives the same 16 errors.
- `members` has no key for `props`: `--members '{"props":true}'` stops with `members.props must be removed (was true)`.
- No comment suppresses it. `// @ark-runtime` before the statement replaces the error with a different one (`a runtime island returns arktype's errors, ...` under `optimizeErrors: "size"`).
- The hint says `If it isn't a Type, annotate it with its type.` For `this`, a `this:` parameter annotation has no effect (`05`).

## Cause

- `out/precompile.js` line 1954, `importsArk(source, id)`: a module gets the standalone checks when its text has an import (by a regular expression, so type-only imports count) of a module that names arktype and exports an arktype value. That is condition 1, and it is why a type-only barrel hides the file.
- `out/graph.js` line 3280, `unavailableReadOf`, and line 4542, `isUnsureRead`: a member read is "unsure" when the name is a key of `typeMemberKinds` (or a member that the `members` option drops) and the kind of the object has the `unknown` bit, or the `opaque` bit for a name that is not an introspection member.
- `out/graph.js` line 2616, `thisKindOf`, and line 2725, `instanceKindOf`: the kind of `this` comes only from the members that the class body itself holds. A member that the class inherits has no known kind.
- `out/graph.js` line 1403, `passedKindOf`: a callback that is a JSX attribute of a component gets `opaque` when `jsxCallbackParamKindOf` (line 1959) cannot read the component's props type.
- `out/precompile.js` line 5876, in `unavailableReadDiagnosticOf`: the diagnostic. For an unsure read its severity is always `error`. `unresolvedReadsOf` (line 5622) uses `this.unsafeSeverity` for a similar guess, so `allowUnsafe` covers that one but not this one.

## Versions

- `@ark/aot` 3.0.4 and `arktype` 3.0.4. 3.0.4 is the newest `@ark/aot` on npm (`npm view @ark/aot version`), so there is no newer version to test.
- Node 24.22.1, npm 11.11.0, macOS (darwin arm64).
- A production build with `precompile.rspack({ prune: false })` on `@rspack/core` 2.3.2 fails with the same message (`Module build failed ... this.props reads props, which a standalone validator lacks`). This was run once by hand and is not part of `npm run repro`.
