// Builds one module that defines one arktype Type, with and without the plugin.
import { spawnSync } from "node:child_process";

const build = (env) =>
  spawnSync("npx", ["rsbuild", "build"], {
    encoding: "utf8",
    env: { ...process.env, ...env },
  });

const plain = build({ NO_ARK: "1" });
console.log(`without the plugin: exit ${plain.status}`);

const withPlugin = build({});
console.log(`with precompile.rsbuild(): exit ${withPlugin.status}`);

if (withPlugin.status !== 0) {
  console.log((withPlugin.stdout + withPlugin.stderr).trim());
  console.log("FAIL: the build fails only with the plugin");
  process.exit(1);
}
console.log("PASS: the build passes with the plugin");
