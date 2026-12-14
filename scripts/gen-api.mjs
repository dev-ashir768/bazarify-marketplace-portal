import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";

const candidates = [
  process.env.OPENAPI_SPEC,
  "../marketplace-apis/docs/openapi.json", // local monorepo
  "../apis/docs/openapi.json", // live VPS: sibling folders (portal|website + apis)
  "./apis/docs/openapi.json", // live VPS: apis nested under app
].filter(Boolean);

const spec = candidates.find((p) => existsSync(p));
if (!spec) {
  console.error("openapi.json not found. Tried:\n  " + candidates.join("\n  "));
  process.exit(1);
}

console.log(`gen:api ← ${spec}`);
execFileSync(
  process.execPath,
  [
    "./node_modules/openapi-typescript/bin/cli.js",
    spec,
    "-o",
    "types/api.d.ts",
  ],
  { stdio: "inherit" },
);
