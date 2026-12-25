// Lets `node --test` load the app's TypeScript as it is: "@/…" paths, imports
// without an extension, JSON files, and "server-only" (which throws outside Next).
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";

const ROOT = new URL("../", import.meta.url).href;

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
    if (/^next\/\w+$/.test(specifier)) return next(`${specifier}.js`, context);
    const from = context.parentURL ?? "";
    const path = specifier.startsWith("@/")
      ? ROOT + specifier.slice(2)
      : /^\.\.?\//.test(specifier) && from.startsWith(ROOT) && !from.includes("/node_modules/")
        ? new URL(specifier, from).href
        : specifier;
    if (path.endsWith(".json")) return { ...next(path, { ...context, importAttributes: { type: "json" } }), importAttributes: { type: "json" } };
    return next(path !== specifier && existsSync(new URL(`${path}.ts`)) ? `${path}.ts` : path, context);
  },
});
