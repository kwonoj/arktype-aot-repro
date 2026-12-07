# 05: `ark check <folder>` stops with `EISDIR` when the folder has a directory with the name of a script

## Expected

`ark check src` checks the scripts in `src`. A directory with a name such as `Download.tsx` is a directory: the check reads the scripts in it.

## Actual

```
$ npx arktype check src
EISDIR: illegal operation on a directory, read
```

Exit code 1. The message does not name the path. `ark check` with no argument and `ark check "src/**/*.{ts,tsx}"` work.

## Run

```sh
npm install --ignore-scripts
npm run repro
```

The folder has `src/schema.ts` (one definition) and `src/widgets/Download.tsx/index.tsx`, where `Download.tsx` is a directory.

## Output

```

> repro-05-check-eisdir-on-script-named-folder@0.0.0 repro
> node repro.mjs

$ ark check 
src/schema.ts:3:23  accepted
1 site in 3 files: 1 accepted (100.0%)
(exit code 0)

$ ark check src/**/*.{ts,tsx}
src/schema.ts:3:23  accepted
1 site in 2 files: 1 accepted (100.0%)
(exit code 0)

$ ark check src
EISDIR: illegal operation on a directory, read
(exit code 1)

FAIL: `ark check src` stops with EISDIR, because src/widgets/Download.tsx is a directory
```

## Cause

`node_modules/@ark/aot/out/check.js`, `sourcesOf`, lines 24 to 50:

```js
for (const path of matches) {
    const stat = statSync(path, { throwIfNoEntry: false });
    if (!stat)
        continue;
    if (!stat.isDirectory()) {
        if (scriptFile.test(path))
            files.add(path);
    }
    else if (!dirs.some(dir => path.startsWith(dir + sep)))
        dirs.push(path);
}
for (const dir of dirs) {
    for (const file of globSync(defaultSources, {
        cwd: dir,
        exclude: isExcluded
    }))
        files.add(realPathOf(resolve(dir, file)));
}
```

The first loop calls `statSync` for each match and separates directories from files. The second loop, which reads what a directory holds, adds each match of `**/*.{ts,tsx,...}` with no `statSync`. `src/widgets/Download.tsx` matches the glob, so the directory goes into the list of files, and `readFileSync(file, "utf8")` at line 143 throws `EISDIR`.

With no argument, and with a glob, each match goes through the first loop, which is why those work. In the glob case the first loop puts `src/widgets/Download.tsx` in `dirs`, and the second loop finds `index.tsx` in it.

A fix: use `withFileTypes: true` in the second `globSync` and skip directories, or call `statSync` there too.

## Versions

- `@ark/aot` 3.0.4 and `arktype` 3.0.4. 3.0.4 is the newest `@ark/aot` on npm (`npm view @ark/aot version`), so there is no newer version to test.
- Node 24.22.1, npm 11.11.0, macOS (darwin arm64).
