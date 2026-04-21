import { Command } from "commander";
import chalk from "chalk";
import ora from "ora";
import { requireToken, readConfig, writeConfig } from "../config";
import { apiClient } from "../api";

export const orgCommand = new Command("org")
  .description("Manage ISC organisations");

orgCommand
  .command("list")
  .description("List orgs you belong to")
  .action(async () => {
    requireToken();
    const spinner = ora("Fetching orgs...").start();
    try {
      const { request } = apiClient();
      const orgs = await request<any[]>("/orgs");
      spinner.stop();
      const { activeOrg } = readConfig() as any;
      (orgs ?? []).forEach((o) => {
        const active = o.id === activeOrg ? chalk.hex("#B8C97A")(" ← active") : "";
        console.log(chalk.hex("#B8C97A")(o.name), chalk.dim(o.slug), chalk.dim(o.id), active);
      });
    } catch (err: any) {
      spinner.fail(chalk.red(err.message));
      process.exit(1);
    }
  });

orgCommand
  .command("switch <orgId>")
  .description("Set active organisation")
  .action((orgId: string) => {
    requireToken();
    writeConfig({ activeProject: orgId } as any);
    console.log(chalk.hex("#2D4A10")(`Active org set to: ${orgId}`));
  });
