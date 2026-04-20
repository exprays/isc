import { Command } from "commander";
import chalk from "chalk";
import ora from "ora";
import { requireToken } from "../config";
import { apiClient } from "../api";
import { writeConfig } from "../config";

export const projectsCommand = new Command("projects")
  .description("Manage ISC projects");

projectsCommand
  .command("list <orgId>")
  .description("List all projects for an org")
  .action(async (orgId: string) => {
    requireToken();
    const spinner = (ora as any)("Fetching projects...").start();
    try {
      const { request } = apiClient();
      const projects = await request<any[]>(`/orgs/${orgId}/projects`);
      spinner.stop();
      projects.forEach((p) => {
        console.log(chalk.hex("#B8C97A")(p.name), chalk.dim(p.id));
      });
    } catch (err: any) {
      spinner.fail(chalk.red(err.message));
      process.exit(1);
    }
  });

projectsCommand
  .command("use <projectId>")
  .description("Set active project for CLI session")
  .action((projectId: string) => {
    requireToken();
    writeConfig({ activeProject: projectId });
    console.log(chalk.hex("#2D4A10")(`Active project set to: ${projectId}`));
  });
