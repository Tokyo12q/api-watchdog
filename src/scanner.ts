import { readFileSync, existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import type { DependencyInfo } from "./types.js";

/**
 * Reads a project's package.json and returns the list of dependencies
 * (dependencies + devDependencies) with their declared semver ranges.
 */
export function scanProject(projectPath: string): DependencyInfo[] {
  let pkgPath = resolve(projectPath);

  if (existsSync(pkgPath) && statSync(pkgPath).isDirectory()) {
    pkgPath = resolve(pkgPath, "package.json");
  }

  if (!existsSync(pkgPath)) {
    throw new Error(`No package.json found at ${pkgPath}`);
  }

  const raw = readFileSync(pkgPath, "utf-8");
  const pkg = JSON.parse(raw);

  const deps: Record<string, string> = {
    ...(pkg.dependencies ?? {}),
    ...(pkg.devDependencies ?? {}),
  };

  return Object.entries(deps).map(([name, currentRange]) => ({
    name,
    currentRange: String(currentRange),
  }));
}
