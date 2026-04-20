import { Command } from "commander";
import { authCommand }     from "./commands/auth";
import { signalsCommand }  from "./commands/signals";
import { projectsCommand } from "./commands/projects";

const program = new Command();

program
  .name("isc")
  .description("ISC — Integrated Signal Core CLI")
  .version("0.1.0");

program.addCommand(authCommand);
program.addCommand(signalsCommand);
program.addCommand(projectsCommand);

program.parse(process.argv);
