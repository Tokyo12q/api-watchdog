import semver from "semver";
import type { RegistryVersionInfo } from "./types.js";

/**
 * Looks up the latest published version of an npm package from the
 * public npm registry.
 */
export async function getLatestVersion(
  packageName: string
): Promise<RegistryVersionInfo | null> {
  // Scoped packages like @types/node must be encoded as @types%2Fnode
  const formattedName = packageName.replace("/", "%2F");
  const url = `https://registry.npmjs.org/${formattedName}/latest`;

  const res = await fetch(url, {
    signal: AbortSignal.timeout(5000),
    headers: {
      "Accept": "application/json",
      "User-Agent": "api-watchdog",
    },
  });
  if (!res.ok) {
    return null;
  }

  const data = (await res.json()) as any;
  const latestVersion = data.version;
  if (!latestVersion) return null;

  return {
    latestVersion,
    publishedAt: data.time,
    homepage: data.homepage,
    repositoryUrl:
      typeof data.repository === "string"
        ? data.repository
        : data.repository?.url,
  };
}

/** Extracts the major version number from a semver string or range. */
export function extractMajor(version: string): number | null {
  const minVer = semver.minVersion(version);
  if (minVer) return minVer.major;
  const cleaned = semver.clean(version);
  if (cleaned) {
    const parsed = semver.parse(cleaned);
    if (parsed) return parsed.major;
  }
  const match = version.match(/(\d+)\.\d+\.\d+/);
  return match ? parseInt(match[1], 10) : null;
}

/** Determines if upgrading from currentRange to latestVersion is a breaking change. */
export function isBreakingUpgrade(currentRange: string, latestVersion: string): boolean {
  const currentMin = semver.minVersion(currentRange);
  const latestClean = semver.clean(latestVersion) || semver.minVersion(latestVersion)?.version;

  if (!currentMin || !latestClean) {
    const cMajor = extractMajor(currentRange);
    const lMajor = extractMajor(latestVersion);
    return cMajor !== null && lMajor !== null && lMajor > cMajor;
  }

  const latestParsed = semver.parse(latestClean);
  if (!latestParsed) return false;

  // Major version jump (e.g. 1.x -> 2.x)
  if (latestParsed.major > currentMin.major) {
    return true;
  }

  // 0.x releases: minor version bumps contain breaking changes (e.g. 0.1.x -> 0.2.x)
  if (currentMin.major === 0 && latestParsed.major === 0 && latestParsed.minor > currentMin.minor) {
    return true;
  }

  return false;
}
