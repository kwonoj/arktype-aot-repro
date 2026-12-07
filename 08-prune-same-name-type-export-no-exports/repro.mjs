// Production Rsbuild builds of two entries. The only difference between them:
// the module that exports the Type also exports a type alias with the same
// name (`export type Shape = typeof Shape.infer`) or with another name.
import { rmSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { precompile } from "@ark/aot/unplugin"
import { createRsbuild } from "@rsbuild/core"

const root = dirname(fileURLToPath(import.meta.url))

const build = async (entry, plugins) => {
	rmSync(join(root, "dist"), { recursive: true, force: true })
	rmSync(join(root, "node_modules", ".cache"), { recursive: true, force: true })
	const rsbuild = await createRsbuild({
		cwd: root,
		config: {
			source: { entry: { index: `./src/${entry}.ts` } },
			logLevel: "silent",
			plugins
		}
	})
	let firstError
	rsbuild.onAfterBuild(({ stats }) => {
		firstError = stats?.toJson({ all: false, errors: true }).errors[0]?.message
	})
	try {
		const { close } = await rsbuild.build()
		await close()
		return "ok"
	} catch (error) {
		return `FAILED\n      ${String(firstError ?? error.message).trim().split("\n").slice(0, 2).join("\n      ")}`
	}
}

let failed = false
for (const entry of ["entry-other-name", "entry-same-name"]) {
	for (const [label, plugins] of [
		["no plugin              ", []],
		["plugin, prune: false   ", [precompile.rsbuild({ prune: false })]],
		["plugin, default options", [precompile.rsbuild()]]
	]) {
		const result = await build(entry, plugins)
		failed ||= result !== "ok"
		console.log(`${entry}  ${label}  ${result}`)
	}
}

console.log(failed ? "\nFAIL: a build failed" : "\nPASS: each build passed")
process.exit(failed ? 1 : 0)
