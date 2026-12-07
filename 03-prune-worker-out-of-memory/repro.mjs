// Generates the synthetic modules, then runs build.mjs in a process whose V8
// heap limit is `heapMb`. The precompiler's worker thread gets the same limit.
// Usage: node repro.mjs [modules=200] [kbPerModule=50] [heapMb=512|default]
import { spawnSync } from "node:child_process"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { generate } from "./generate.mjs"

const root = dirname(fileURLToPath(import.meta.url))
const [modules = "200", kbPerModule = "50", heapMb = "512"] = process.argv.slice(2)

const made = generate(Number(modules), Number(kbPerModule))
console.log(
	`${made.modules} modules, ${(made.bytes / 1024 / 1024).toFixed(1)} MB of source, heap limit: ${heapMb}`
)

const env = { ...process.env }
if (heapMb !== "default") env.NODE_OPTIONS = `--max-old-space-size=${heapMb}`
const { status } = spawnSync(process.execPath, [join(root, "build.mjs")], {
	cwd: root,
	env,
	stdio: "inherit"
})

console.log(
	status === 0 ? "\nPASS: the build pruned"
	: status === 1 ? "\nFAIL: the precompiler's worker ran out of memory, and the build went on with prune off"
	: "\nFAIL: the precompiler's worker ran out of memory, and the build failed"
)
process.exit(status ?? 2)
