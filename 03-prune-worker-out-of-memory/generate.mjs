// Writes src/generated/: `modules` script files of about `kbPerModule` kB each,
// and src/generated/index.js that imports each one.
// Usage: node generate.mjs [modules=2000] [kbPerModule=50]
import { mkdirSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = dirname(fileURLToPath(import.meta.url))
const outDir = join(root, "src", "generated")

const functionText = (m, f) => `export function widget_${m}_${f}(first, second) {
	const state = { total: first + ${f}, items: [second, first, "item-${m}-${f}"], next: first ? second : null }
	if (state.total > ${m % 97}) {
		return state.items.map((item, index) => ({ item, index, total: state.total + index }))
	}
	return [{ item: state.next, index: -1, total: ${m + f} }]
}
`

export const generate = (modules = 2000, kbPerModule = 50) => {
	rmSync(outDir, { recursive: true, force: true })
	mkdirSync(outDir, { recursive: true })
	const perFunction = functionText(1000, 100).length
	const functions = Math.max(1, Math.round((kbPerModule * 1024) / perFunction))
	let bytes = 0
	const index = []
	for (let m = 0; m < modules; m++) {
		let text = ""
		for (let f = 0; f < functions; f++) text += functionText(m, f)
		writeFileSync(join(outDir, `widget${m}.js`), text)
		bytes += text.length
		index.push(`import { widget_${m}_0 } from "./widget${m}.js"`)
	}
	index.push(
		`export const widgets = [${Array.from({ length: modules }, (_, m) => `widget_${m}_0`).join(", ")}]`
	)
	writeFileSync(join(outDir, "index.js"), index.join("\n") + "\n")
	return { modules, functions, bytes }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const [modules, kbPerModule] = process.argv.slice(2).map(Number)
	const made = generate(modules || undefined, kbPerModule || undefined)
	console.log(
		`${made.modules} modules, ${made.functions} functions each, ${(made.bytes / 1024 / 1024).toFixed(1)} MB of source in src/generated`
	)
}
