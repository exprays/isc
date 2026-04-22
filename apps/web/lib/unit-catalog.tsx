import {
  ArrowsLeftRight,
  ChartLineUp,
  CheckCircle,
  Clock,
  Eye,
  Funnel,
  Lightning,
  ShareNetwork,
  Timer,
} from "@phosphor-icons/react";

export const UNIT_CATALOG = [
  {
    type: "filter",
    label: "Filter",
    icon: Funnel,
    description:
      "CEL expression gate - evaluates a boolean condition and drops signals that do not match.",
    color: "#B8C97A",
    category: "Routing",
  },
  {
    type: "transform",
    label: "Transform",
    icon: ArrowsLeftRight,
    description:
      "JSONata transformation - reshapes signal payloads using JSONata expressions.",
    color: "#7AB8C9",
    category: "Processing",
  },
  {
    type: "branch",
    label: "Branch",
    icon: ShareNetwork,
    description:
      "Conditional routing - splits signal flow into true/false paths based on CEL conditions.",
    color: "#C9A87A",
    category: "Routing",
  },
  {
    type: "enrich",
    label: "Enrich",
    icon: Lightning,
    description:
      "HTTP lookup enrichment - merges external API response data into signal payloads.",
    color: "#A87AC9",
    category: "Processing",
  },
  {
    type: "aggregate",
    label: "Aggregate",
    icon: ChartLineUp,
    description:
      "Window accumulation - groups signals by key and accumulates values over tumbling or sliding windows.",
    color: "#7AC9A8",
    category: "Processing",
  },
  {
    type: "dedupe",
    label: "Dedupe",
    icon: CheckCircle,
    description:
      "Duplicate suppression - prevents duplicate signals from passing through within a configurable time window.",
    color: "#C97A9A",
    category: "Control",
  },
  {
    type: "delay",
    label: "Delay",
    icon: Clock,
    description:
      "Timed buffer - holds signals for a configured duration before forwarding to the next unit.",
    color: "#9AC97A",
    category: "Control",
  },
  {
    type: "rate_limit",
    label: "Rate Limit",
    icon: Timer,
    description:
      "Throughput control - limits the number of signals passing through per time window.",
    color: "#C9C97A",
    category: "Control",
  },
  {
    type: "log",
    label: "Log",
    icon: Eye,
    description:
      "Signal recording - captures signals for debugging, audit trails, and monitoring dashboards.",
    color: "#999",
    category: "Observability",
  },
] as const;

export function getUnitDefinition(type: string) {
  return UNIT_CATALOG.find((unit) => unit.type === type);
}
