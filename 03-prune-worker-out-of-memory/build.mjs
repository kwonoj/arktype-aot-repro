// A production Rsbuild build of src/index.js with the @ark/aot plugin.
// Prints each warning, the time, and whether the build pruned.
// Usage: node build.mjs [--no-prune]
import { rmSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { getHeapStatistics } from "node:v8"
import { precompile } from "@ark/aot/unplugin"
import { createRsbuild } from "@rsbuild/core"

const root = dirname(fileURLToPath(import.meta.url))
rmSync(join(root, "dist"), { recursive: true, force: true })
// the plugin keeps what it built here
rmSync(join(root, "node_modules", ".cache"), { recursive: true, force: true })

const options = process.argv.includes("--no-prune") ? { prune: false } : undefined
console.log(
	`heap_size_limit ${Math.round(getHeapStatistics().heap_size_limit / 1024 / 1024)} MB, plugin options ${JSON.stringify(options)}`
)

const started = Date.now()
const rsbuild = await createRsbuild({
	cwd: root,
	config: {
		source: { entry: { index: "./src/index.js" } },
		output: { minify: false, sourceMap: false },
		performance: { chunkSplit: { strategy: "all-in-one" } },
		logLevel: "error",
		plugins: [precompile.rsbuild(options)]
	}
})
const { stats, close } = await rsbuild.build().catch(error => {
	console.log(`BUILD THREW: code=${error.code} message=${JSON.stringify(String(error.message).trim())}`)
	console.log(`RESULT: the build failed (${error.code ?? "error"})`)
	process.exit(2)
})
await close()

const { warnings = [] } = stats.toJson({ all: false, warnings: true })
for (const warning of warnings) console.log(`WARNING: ${warning.message.trim().slice(0, 400)}`)
console.log(`built in ${((Date.now() - started) / 1000).toFixed(1)} s, ${warnings.length} warnings`)

const notPruned = warnings.some(warning => warning.message.includes("prune: off"))
console.log(notPruned ? "RESULT: prune is off" : "RESULT: no prune warning")
process.exit(notPruned ? 1 : 0)
