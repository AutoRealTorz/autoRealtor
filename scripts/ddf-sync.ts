import { parseDryRun, runConfiguredDdfSync } from "../src/lib/ddf/run";

function hasFlag(name: string): boolean {
  return process.argv.includes(name);
}

function flagValue(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}

async function main() {
  const dryRun = hasFlag("--dry-run") || parseDryRun(flagValue("--dryRun"));
  const fixture = hasFlag("--fixture") || process.env.DDF_PROVIDER === "fixture";
  const result = await runConfiguredDdfSync({ dryRun, fixture });
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exit(1);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
