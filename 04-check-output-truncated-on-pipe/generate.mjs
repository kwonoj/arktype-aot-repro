// Writes src/generated/: `files` scripts, each with `perFile` definitions that
// `ark check` reports as an error, so that the report is larger than 64 kB.
// Usage: node generate.mjs [files=20] [perFile=20]
import { mkdirSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const outDir = join(dirname(fileURLToPath(import.meta.url)), "src", "generated")

export const generate = (files = 20, perFile = 20) => {
	rmSync(outDir, { recursive: true, force: true })
	mkdirSync(outDir, { recursive: true })
	for (let f = 0; f < files; f++) {
		let text = `import { type } from "arktype"\n\n`
		for (let n = 0; n < perFile; n++) {
			// "strin" is a typo, which `ark check` reports as a ParseError
			text += `export const Field${n} = type({ name: "strin" })\n`
		}
		writeFileSync(join(outDir, `fields${String(f).padStart(3, "0")}.ts`), text)
	}
}

if (process.argv[1] === fileURLToPath(import.meta.url))
	generate(...process.argv.slice(2).map(Number))
