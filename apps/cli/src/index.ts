import { Command } from "commander";
import { authCommand }     from "./commands/auth";
import { signalsCommand }  from "./commands/signals";
import { projectsCommand } from "./commands/projects";
import { s1Command }       from "./commands/s1";
import { billingCommand }  from "./commands/billing";
import { auditCommand }    from "./commands/audit";
import { orgCommand }      from "./commands/org";
import { snapshotCommand } from "./commands/snapshot";

const program = new Command();

program
  .name("isc")
  .description("ISC — Integrated Signal Core CLI")
  .version("0.1.0")
  .option("-k, --api-key <key>", "S1 API key (overrides token auth)");

// Set API key in env if passed
program.hook("preAction", (thisCommand) => {
  const opts = thisCommand.opts();
  if (opts.apiKey) {
    process.env.ISC_API_KEY = opts.apiKey;
  }
});

program.addCommand(authCommand);
program.addCommand(signalsCommand);
program.addCommand(projectsCommand);
program.addCommand(s1Command);
program.addCommand(billingCommand);
program.addCommand(auditCommand);
program.addCommand(orgCommand);
program.addCommand(snapshotCommand);

program.parse(process.argv);
