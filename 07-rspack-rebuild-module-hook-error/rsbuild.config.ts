import { precompile } from "@ark/aot/unplugin";
import { defineConfig } from "@rsbuild/core";

export default defineConfig({
  source: { entry: { index: "./src/index.ts" } },
  output: { target: "node" },
  plugins: process.env.NO_ARK ? [] : [precompile.rsbuild()],
});
