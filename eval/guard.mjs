// Is this path inside data/cord/holdout/ or data/sroie/holdout/? Shared by the server and the scorers, which refuse the
// holdout unless they are explicitly started for the one holdout run.
//
// Windows paths are compared case-insensitively, with trailing dots and spaces stripped from each
// segment (Windows ignores them), and through realpath when the path exists, so "Data/CORD/holdout",
// "data/cord/holdout./x", a lowercase drive letter or a link all count as the holdout.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function canonical(p) {
  let abs = path.resolve(p);
  try { abs = fs.realpathSync.native(abs); } catch {}
  const segments = abs.split(/[\\/]+/).map((s) => (process.platform === "win32" ? s.replace(/[. ]+$/, "") : s));
  const joined = segments.join("/");
  return process.platform === "win32" ? joined.toLowerCase() : joined;
}

const HOLDOUTS = ["cord", "sroie"].map((set) => canonical(path.join(ROOT, "data", set, "holdout")));

export function isHoldoutPath(p) {
  const c = canonical(p);
  return HOLDOUTS.some((h) => c === h || c.startsWith(h + "/") || c.startsWith(h.replace(/holdout$/, "spare-holdout")));
}
