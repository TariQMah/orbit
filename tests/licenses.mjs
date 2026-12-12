import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const packages = JSON.parse(readFileSync("package-lock.json")).packages;
let notices = "Orbit · Third-party runtime notices\n";
for (const [path, p] of Object.entries(packages)) {
  if (!path) continue;
  assert.ok(
    ["ISC", "MIT", "BSD-3-Clause", "Apache-2.0", "MPL-2.0"].includes(p.license),
    path + " — review license " + p.license,
  );
  if (!p.dev) {
    assert.ok(["ISC", "MIT"].includes(p.license));
    notices +=
      "\n" +
      path.slice(13) +
      " " +
      p.version +
      "\n" +
      readFileSync(path + "/LICENSE", "utf8") +
      "\n";
  }
}
if (process.argv.includes("--bundle")) {
  writeFileSync("dist/LICENSE.txt", readFileSync("LICENSE"));
  writeFileSync("dist/THIRD-PARTY.txt", notices);
}
console.log(
  "Checked licenses for",
  Object.keys(packages).length - 1,
  "locked packages",
);
