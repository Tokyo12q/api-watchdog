export interface DependencyInfo {
  name: string;
  currentRange: string; // what's in package.json, e.g. "^1.2.0"
  installedVersion?: string; // what's actually in package-lock, if we can find it
}

export interface RegistryVersionInfo {
  latestVersion: string;
  publishedAt?: string;
  homepage?: string;
  repositoryUrl?: string;
}

export interface WatchResult {
  dependency: DependencyInfo;
  registry: RegistryVersionInfo | null;
  isBehind: boolean;
  majorVersionJump: boolean; // true if latest major > current major (likely breaking)
  error?: string;
}
