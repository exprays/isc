"use client"

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  Plus, 
  Search, 
  Activity, 
  Cpu, 
  Users, 
  ChevronRight,
  Home,
  ArrowUpDown,
  Zap,
  Shield,
  Box,
  Terminal,
  Info
} from "lucide-react";

import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type Project = {
  id: string;
  name: string;
  ingestKey: string;
  _count: { signals: number; pipelines: number };
};

type Tenant = {
  id: string;
  name: string;
  slug: string;
  projects: Project[];
};

type SortOption = "name" | "signals" | "units" | "newest";

export function TenantOverviewClient({ tenant, orgSlug }: { tenant: Tenant; orgSlug: string }) {
  const [isCreating, setIsCreating] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const router = useRouter();

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const res = await fetch("/api/projects", {
      method: "POST",
      body: JSON.stringify({ name: projectName, orgId: tenant.id }),
      headers: { "Content-Type": "application/json" },
    });

    if (res.ok) {
      setIsCreating(false);
      setProjectName("");
      router.refresh();
    } else {
      alert("Failed to create project");
    }
    setLoading(false);
  }

  const sortedAndFilteredProjects = useMemo(() => {
    let result = tenant.projects.filter(p => 
      p.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    switch (sortBy) {
      case "name":
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "signals":
        result.sort((a, b) => b._count.signals - a._count.signals);
        break;
      case "units":
        result.sort((a, b) => b._count.pipelines - a._count.pipelines);
        break;
      case "newest":
        // Assuming higher ID or later in array is newer if no createdAt is available
        // If we had createdAt, we'd use that.
        result.reverse(); 
        break;
    }

    return result;
  }, [tenant.projects, searchQuery, sortBy]);

  const totalSignals = tenant.projects.reduce((acc, p) => acc + p._count.signals, 0);
  const totalUnits = tenant.projects.reduce((acc, p) => acc + p._count.pipelines, 0);

  const sortLabel = {
    name: "Name (A-Z)",
    signals: "Most Signals",
    units: "Most Units",
    newest: "Recently Created"
  }[sortBy];

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12 px-4">
      {/* Breadcrumb */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink 
              render={<Link href="/dashboard" />}
              className="flex items-center gap-1 cursor-pointer"
            >
              <Home className="size-3.5" />
              <span>Dashboard</span>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Organizations</BreadcrumbPage>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{tenant.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tight">
              {tenant.name}
            </h1>
            <Badge variant="secondary" className="bg-[var(--isc-sage)]/20 text-[var(--isc-dark-sage)] border-none font-bold uppercase tracking-widest text-[10px]">
              Enterprise
            </Badge>
          </div>
          <p className="text-muted-foreground font-body max-w-xl">
            Manage your high-density signal infrastructure and pipeline units across multiple projects.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            className="hidden md:flex border-[var(--isc-dark-sage)]/20 text-[var(--isc-dark-sage)] cursor-pointer"
          >
            Settings
          </Button>
          <Button 
            onClick={() => setIsCreating(true)}
            className="bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] shadow-xl cursor-pointer"
          >
            <Plus className="mr-2 size-4" />
            New Project
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none bg-white shadow-sm ring-1 ring-[var(--isc-dark-sage)]/5">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2 uppercase font-display font-bold text-[10px] tracking-widest">
              <Activity className="size-3 text-[var(--isc-sage)]" />
              Total Signals
            </CardDescription>
            <CardTitle className="text-3xl tabular-nums">{totalSignals.toLocaleString()}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-[10px] text-muted-foreground font-body">Signals ingested across all projects this month.</div>
          </CardContent>
        </Card>
        <Card className="border-none bg-white shadow-sm ring-1 ring-[var(--isc-dark-sage)]/5">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2 uppercase font-display font-bold text-[10px] tracking-widest">
              <Cpu className="size-3 text-[var(--isc-sage)]" />
              Active Units
            </CardDescription>
            <CardTitle className="text-3xl tabular-nums">{totalUnits.toLocaleString()}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-[10px] text-muted-foreground font-body">Processing primitives currently active in production.</div>
          </CardContent>
        </Card>
        <Card className="border-none bg-white shadow-sm ring-1 ring-[var(--isc-dark-sage)]/5">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2 uppercase font-display font-bold text-[10px] tracking-widest">
              <Users className="size-3 text-[var(--isc-sage)]" />
              Projects
            </CardDescription>
            <CardTitle className="text-3xl tabular-nums">{tenant.projects.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-[10px] text-muted-foreground font-body">Individual project nodes deployed within this tenant.</div>
          </CardContent>
        </Card>
      </div>

      {/* Projects Grid */}
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input 
              placeholder="Search projects..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white border-[var(--isc-dark-sage)]/10 focus-visible:ring-[var(--isc-sage)]"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground hidden sm:inline">Sort by:</span>
            <DropdownMenu>
              <DropdownMenuTrigger render={
                <Button variant="ghost" size="sm" className="text-xs cursor-pointer gap-2 border-[var(--isc-dark-sage)]/5">
                  {sortLabel}
                  <ArrowUpDown className="size-3" />
                </Button>
              } />
              <DropdownMenuContent align="end" className="bg-white border-[var(--isc-dark-sage)]/10">
                <DropdownMenuItem className="cursor-pointer text-xs" onClick={() => setSortBy("newest")}>Recently Created</DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer text-xs" onClick={() => setSortBy("name")}>Name (A-Z)</DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer text-xs" onClick={() => setSortBy("signals")}>Most Signals</DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer text-xs" onClick={() => setSortBy("units")}>Most Units</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedAndFilteredProjects.map((project) => (
            <Link 
              key={project.id} 
              href={`/dashboard/${orgSlug}/${project.id}`}
              className="group cursor-pointer"
            >
              <Card className="h-full border-none bg-white ring-1 ring-[var(--isc-dark-sage)]/5 transition-all hover:ring-[var(--isc-sage)] hover:shadow-lg relative overflow-hidden">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-[10px] font-bold text-[var(--isc-sage)] mb-1 uppercase tracking-widest font-display">
                        Project_Node
                      </div>
                      <CardTitle className="text-xl group-hover:text-[var(--isc-dark-sage)] transition-colors">
                        {project.name}
                      </CardTitle>
                    </div>
                    <div className="size-8 rounded-full bg-[var(--isc-canvas)] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0">
                      <ChevronRight className="size-4 text-[var(--isc-dark-sage)]" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-[var(--isc-canvas)]/50 rounded-md border border-[var(--isc-dark-sage)]/5">
                      <div className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Signals</div>
                      <div className="text-sm font-display font-bold text-[var(--isc-dark-sage)]">{project._count.signals}</div>
                    </div>
                    <div className="p-3 bg-[var(--isc-canvas)]/50 rounded-md border border-[var(--isc-dark-sage)]/5">
                      <div className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Units</div>
                      <div className="text-sm font-display font-bold text-[var(--isc-dark-sage)]">{project._count.pipelines}</div>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="pt-0 flex items-center justify-between text-[9px] font-display font-bold text-muted-foreground/50 border-t border-[var(--isc-dark-sage)]/5 mt-2 py-4">
                  <div className="truncate max-w-[150px]">
                    ID: {project.id.toUpperCase()}
                  </div>
                  <Badge variant="outline" className="font-display border-[var(--isc-dark-sage)]/10 text-[var(--isc-dark-sage)]/40 px-1.5 py-0 rounded text-[8px]">
                    ACTIVE
                  </Badge>
                </CardFooter>
              </Card>
            </Link>
          ))}

          {sortedAndFilteredProjects.length === 0 && (
            <div className="col-span-full py-24 text-center border-2 border-dashed border-[var(--isc-dark-sage)]/10 rounded-xl bg-white/40">
              <div className="flex flex-col items-center gap-3">
                <div className="size-12 rounded-full bg-[var(--isc-canvas)] flex items-center justify-center">
                  <Plus className="size-6 text-[var(--isc-dark-sage)]/30" />
                </div>
                <div>
                  <div className="text-[var(--isc-dark-sage)]/60 font-display font-bold uppercase tracking-[0.2em] mb-1">
                    No Projects Found
                  </div>
                  <p className="text-xs text-muted-foreground mb-6">
                    {searchQuery ? `No results for "${searchQuery}"` : "Initialize your first project node to start ingesting signals."}
                  </p>
                  <Button 
                    variant="link"
                    onClick={() => setIsCreating(true)}
                    className="text-[var(--isc-dark-sage)] underline hover:text-[var(--isc-sage)] transition-colors uppercase tracking-[0.2em] text-[10px] font-bold cursor-pointer"
                  >
                    Initialize_New_Project()
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <Dialog open={isCreating} onOpenChange={setIsCreating}>
        <DialogContent 
          showCloseButton={false}
          className="sm:max-w-[900px] bg-transparent border-none shadow-none p-0 overflow-hidden !block"
        >
          <div className="flex min-h-[600px] w-full rounded-2xl overflow-hidden shadow-2xl bg-white relative">
            {/* Custom Close Button */}
            <button 
              onClick={() => setIsCreating(false)}
              className="absolute top-6 right-6 z-50 p-2.5 rounded-full hover:bg-[var(--isc-canvas)]/80 transition-colors cursor-pointer group"
              aria-label="Close"
            >
              <Plus className="size-5 text-[var(--isc-dark-sage)]/40 group-hover:text-[var(--isc-dark-sage)] rotate-45 transition-colors" />
            </button>

            {/* Sidebar Info */}
            <div className="hidden sm:flex w-[320px] shrink-0 bg-[var(--isc-dark-sage)] p-12 flex-col justify-between text-[var(--isc-sage)]">
              <div className="space-y-12">
                <div className="size-14 rounded-2xl bg-[var(--isc-sage)] flex items-center justify-center shadow-inner">
                  <Box className="size-7 text-[var(--isc-dark-sage)]" />
                </div>
                <div className="space-y-5">
                  <h3 className="font-display font-bold text-xl leading-tight uppercase tracking-widest text-white">
                    Provisioning_Node
                  </h3>
                  <p className="text-xs opacity-80 font-body leading-relaxed text-[var(--isc-sage)]">
                    Initializing a new project creates an isolated compute cluster, unique ingest keys, and dedicated pipeline primitives.
                  </p>
                </div>
                <div className="space-y-6 pt-10 border-t border-white/10">
                  <div className="flex items-center gap-4">
                    <Shield className="size-5 shrink-0 text-[var(--isc-sage)]" />
                    <div className="text-[11px] font-bold uppercase tracking-widest text-white/90">Secure Ingestion</div>
                  </div>
                  <div className="flex items-center gap-4">
                    <Zap className="size-5 shrink-0 text-[var(--isc-sage)]" />
                    <div className="text-[11px] font-bold uppercase tracking-widest text-white/90">Real-time Pulse</div>
                  </div>
                  <div className="flex items-center gap-4">
                    <Terminal className="size-5 shrink-0 text-[var(--isc-sage)]" />
                    <div className="text-[11px] font-bold uppercase tracking-widest text-white/90">CLI Control</div>
                  </div>
                </div>
              </div>
              <div className="text-[10px] font-mono opacity-50 tracking-widest uppercase">
                ISC_DEPLOYMENT_V1.0.4
              </div>
            </div>

            {/* Form Area */}
            <div className="flex-1 p-12 lg:p-16 flex flex-col bg-white">
              <DialogHeader className="mb-12 text-left space-y-4 pr-8">
                <DialogTitle className="text-4xl font-display font-bold text-[var(--isc-dark-sage)] tracking-tight">
                  Deploy New Node
                </DialogTitle>
                <DialogDescription className="font-body text-sm leading-relaxed text-muted-foreground max-w-md">
                  Enter a unique identifier for your project. This will be used to scope all signals and units.
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleCreateProject} className="flex-1 flex flex-col">
                <div className="space-y-10 flex-1">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] uppercase tracking-[0.2em] font-bold text-[var(--isc-dark-sage)] font-display">
                        Project Identifier
                      </label>
                      <div className="flex items-center gap-2 text-[10px] text-[var(--isc-sage)] font-bold uppercase tracking-widest">
                        <Info className="size-3.5" />
                        Alpha-numeric only
                      </div>
                    </div>
                    <Input 
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      placeholder="e.g. PRODUCTION_CLUSTER_X"
                      required
                      autoFocus
                      className="h-16 bg-white border-2 border-[var(--isc-dark-sage)]/10 focus-visible:border-[var(--isc-sage)] focus-visible:ring-4 focus-visible:ring-[var(--isc-sage)]/10 focus-visible:ring-offset-0 text-lg font-display placeholder:opacity-30 rounded-xl px-5 transition-all shadow-sm"
                    />
                  </div>

                  <div className="bg-[var(--isc-canvas)]/30 p-6 rounded-2xl border border-[var(--isc-dark-sage)]/10 flex gap-5 items-start shadow-sm">
                    <div className="size-10 rounded-full bg-white flex items-center justify-center shrink-0 border border-[var(--isc-dark-sage)]/5 shadow-sm mt-0.5">
                      <Activity className="size-5 text-[var(--isc-sage)]" />
                    </div>
                    <div className="text-[13px] leading-relaxed text-[var(--isc-dark-sage)]/70 font-body">
                      Note: Project names are immutable once deployed. Ensure your naming convention aligns with your system architecture.
                    </div>
                  </div>
                </div>

                <div className="pt-10 mt-10 border-t border-[var(--isc-dark-sage)]/10 flex flex-col-reverse sm:flex-row items-center justify-end gap-4">
                  <Button 
                    type="button" 
                    variant="ghost" 
                    onClick={() => setIsCreating(false)}
                    className="h-14 w-full sm:w-auto border-none text-[var(--isc-dark-sage)]/60 hover:text-[var(--isc-dark-sage)] hover:bg-[var(--isc-canvas)]/50 cursor-pointer font-bold tracking-wide rounded-xl px-8 transition-colors"
                  >
                    Cancel_Operation
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={loading}
                    className="h-14 w-full sm:w-auto bg-[var(--isc-dark-sage)] text-[var(--isc-sage)] shadow-xl hover:shadow-2xl hover:bg-[var(--isc-dark-sage)]/90 transition-all cursor-pointer px-10 rounded-xl font-bold tracking-wide"
                  >
                    {loading ? "PROVISIONING..." : "DEPLOY_PROJECT_NODE()"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
