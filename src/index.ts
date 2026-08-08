#!/usr/bin/env node
import { Command } from "commander";
import chalk from "chalk";
import { scanProject } from "./scanner.js";
import { getLatestVersion, isBreakingUpgrade } from "./registry.js";
import type { WatchResult } from "./types.js";

const program = new Command();

program
  .name("api-watchdog")
  .description("Checks your dependencies for new versions that may contain breaking changes")
  .argument("[path]", "path to project (defaults to current directory)", ".")
  .action(async (projectPath: string) => {
    try {
      console.log(chalk.bold(`\nScanning ${projectPath}...\n`));

      const deps = scanProject(projectPath);
      console.log(`Found ${deps.length} dependencies. Checking npm registry...\n`);

      const results: WatchResult[] = await Promise.all(
        deps.map(async (dep) => {
          try {
            const registry = await getLatestVersion(dep.name);
            if (!registry) {
              return {
                dependency: dep,
                registry: null,
                isBehind: false,
                majorVersionJump: false,
                error: "Package not found on npm registry",
              };
            }

            const majorVersionJump = isBreakingUpgrade(dep.currentRange, registry.latestVersion);

            return {
              dependency: dep,
              registry,
              isBehind: registry.latestVersion !== dep.currentRange.replace(/[\^~]/, ""),
              majorVersionJump,
            };
          } catch (err) {
            return {
              dependency: dep,
              registry: null,
              isBehind: false,
              majorVersionJump: false,
              error: err instanceof Error ? err.message : String(err),
            };
          }
        })
      );

      printReport(results);
    } catch (err) {
      console.error(chalk.red(`Error: ${err instanceof Error ? err.message : String(err)}`));
      process.exit(1);
    }
  });

function printReport(results: WatchResult[]) {
  const risky = results.filter((r) => r.majorVersionJump);
  const ok = results.filter((r) => !r.majorVersionJump && !r.error);
  const failed = results.filter((r) => !!r.error);

  if (risky.length > 0) {
    console.log(chalk.red.bold(`⚠  ${risky.length} package(s) with potential breaking changes:\n`));
    for (const r of risky) {
      console.log(
        `  ${chalk.red("●")} ${chalk.bold(r.dependency.name)}  ${r.dependency.currentRange} → ${chalk.red(r.registry?.latestVersion ?? "?")}`
      );
    }
    console.log();
  }

  if (ok.length > 0) {
    console.log(chalk.green(`✓ ${ok.length} package(s) look up to date or safely within range.`));
  }

  if (failed.length > 0) {
    console.log(chalk.yellow(`\n✖ ${failed.length} package(s) could not be verified:`));
    for (const r of failed) {
      console.log(`  ${chalk.yellow("●")} ${chalk.bold(r.dependency.name)} (${r.error})`);
    }
  }

  console.log(chalk.dim(`\nTip: review release notes for the packages above before upgrading.\n`));
}

program.parseAsync();
