import {
  Calendar,
  createDataTable,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Switch,
  Toaster,
  toast,
  useForm,
} from "@vela/shadcn-runtime";
import { type Child, onMount, signal } from "vela";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import {
  authReadySignal,
  hydrateSessionFromStorage,
  sessionSignal,
  signInMock,
  signOutMock,
  type UserRole,
} from "@/lib/auth.ts";

interface MemberRow extends Record<string, unknown> {
  readonly name: string;
  readonly role: string;
  readonly status: string;
}

const INITIAL_MEMBERS: readonly MemberRow[] = [
  { name: "Ada Lovelace", role: "Owner", status: "Active" },
  { name: "Alan Turing", role: "Admin", status: "Active" },
  { name: "Grace Hopper", role: "Engineer", status: "Invited" },
  { name: "Margaret Hamilton", role: "Lead", status: "Active" },
];

function LoginScreen(): Child {
  const selectedRole = signal<UserRole>("Admin");
  const loginForm = useForm({
    defaultValues: { email: "", password: "" },
    validator: {
      validate: (v) => {
        const errors: Partial<Record<"email" | "password", string>> = {};
        if (!v.email.includes("@")) {
          errors.email = "Enter a valid work email";
        }
        if (v.password.length < 6) {
          errors.password = "Password must be at least 6 characters";
        }
        return errors;
      },
    },
  });

  return (
    <div class="mx-auto flex min-h-[75vh] max-w-md items-center justify-center">
      <Card class="w-full">
        <CardHeader>
          <div class="flex items-center justify-between">
            <h1 class="text-2xl font-semibold leading-none tracking-tight">Sign in to Vela Cloud</h1>
            <Badge variant="secondary">Mock Auth</Badge>
          </div>
          <CardDescription>Zero-React SaaS Dashboard compiled from shadcn/ui via Rust OXC</CardDescription>
        </CardHeader>
        <CardContent class="space-y-4">
          <Form>
            <form
              onSubmit={loginForm.handleSubmit((vals) => {
                const user = signInMock(vals.email.trim(), selectedRole());
                toast.success(`Signed in as ${user.name} (${user.role})`);
              })}
              class="space-y-4"
            >
              <FormField error={loginForm.errors().email}>
                <FormItem>
                  <FormLabel>Work Email</FormLabel>
                  <FormControl>
                    <Input {...loginForm.register("email")} placeholder="ada@vela.dev" />
                  </FormControl>
                  <FormMessage>{loginForm.errors().email}</FormMessage>
                </FormItem>
              </FormField>

              <FormField error={loginForm.errors().password}>
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input {...loginForm.register("password")} type="password" placeholder="••••••" />
                  </FormControl>
                  <FormMessage>{loginForm.errors().password}</FormMessage>
                </FormItem>
              </FormField>

              <div class="flex items-center justify-between text-sm">
                <span class="font-medium">Session Role</span>
                <div class="flex gap-2">
                  <Button
                    type="button"
                    variant={selectedRole() === "Admin" ? "default" : "outline"}
                    onClick={() => selectedRole.set("Admin")}
                  >
                    Admin
                  </Button>
                  <Button
                    type="button"
                    variant={selectedRole() === "Viewer" ? "default" : "outline"}
                    onClick={() => selectedRole.set("Viewer")}
                  >
                    Viewer
                  </Button>
                </div>
              </div>

              <Button type="submit" class="w-full">
                Sign In
              </Button>
            </form>
          </Form>

          <div class="border-t pt-4">
            <Button
              type="button"
              variant="outline"
              class="w-full"
              onClick={() => {
                const user = signInMock("demo.admin@vela.dev", "Admin");
                toast.success(`Demo login: ${user.email}`);
              }}
            >
              Quick Demo Admin Login
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function DashboardPage(): Child {
  onMount(() => {
    hydrateSessionFromStorage();
  });
  const inviteOpen = signal(false);
  const autoDeploy = signal(true);
  const invitedMembers = signal<readonly MemberRow[]>([]);
  const table = createDataTable({
    data: INITIAL_MEMBERS,
    columns: [
      { key: "name", header: "Name" },
      { key: "role", header: "Role" },
      { key: "status", header: "Status" },
    ],
    pageSize: 10,
  });

  const inviteForm = useForm({
    defaultValues: { email: "" },
    validator: {
      validate: (v) => (!v.email.includes("@") ? { email: "Enter a valid work email" } : {}),
    },
  });

  return (
    <div>
      {!authReadySignal() && (
        <div class="mx-auto flex min-h-[75vh] max-w-md items-center justify-center">
          <p class="text-sm text-muted-foreground">Restoring workspace session...</p>
        </div>
      )}
      {authReadySignal() && !sessionSignal() && <LoginScreen />}
      {authReadySignal() && sessionSignal() && (
        <div class="space-y-8">
          <header class="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 class="text-3xl font-bold tracking-tight">Vela Cloud Console</h1>
              <p class="text-sm text-muted-foreground">
                Signed in as {sessionSignal()?.name} ({sessionSignal()?.email}) · {sessionSignal()?.role}
              </p>
            </div>
            <div class="flex items-center gap-3">
              <Badge variant="secondary">Production</Badge>
              <Dialog open={inviteOpen}>
                <DialogTrigger class="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
                  Invite Member
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Invite Team Member</DialogTitle>
                    <DialogDescription>Send an organization invite link.</DialogDescription>
                  </DialogHeader>
                  <Form>
                    <form
                      onSubmit={inviteForm.handleSubmit((vals) => {
                        const local = vals.email.split("@")[0] ?? vals.email;
                        invitedMembers.set([
                          ...invitedMembers(),
                          { name: local, role: "Member", status: "Invited" },
                        ]);
                        toast.success(`Invited ${vals.email}`);
                        inviteOpen.set(false);
                      })}
                      class="mt-4 space-y-4"
                    >
                      <FormField error={inviteForm.errors().email}>
                        <FormItem>
                          <FormLabel>Work Email</FormLabel>
                          <FormControl>
                            <Input {...inviteForm.register("email")} placeholder="ada@vela.dev" />
                          </FormControl>
                          <FormMessage>{inviteForm.errors().email}</FormMessage>
                        </FormItem>
                      </FormField>
                      <div class="flex justify-end gap-2">
                        <DialogClose class="rounded-md border px-4 py-2 text-sm">Cancel</DialogClose>
                        <Button type="submit">Send Invite</Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  signOutMock();
                  toast.info("Signed out");
                }}
              >
                Sign Out
              </Button>
            </div>
          </header>

          <h2 class="sr-only">Workspace Metrics</h2>
          <section aria-label="Workspace metrics" class="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader>
                <CardDescription>Team Members</CardDescription>
                <CardTitle>{INITIAL_MEMBERS.length + invitedMembers().length}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <CardDescription>Compiler Backend</CardDescription>
                <CardTitle>Rust OXC + N-API</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <CardDescription>Auto-Deploy</CardDescription>
                <CardTitle>{autoDeploy() ? "Enabled" : "Paused"}</CardTitle>
              </CardHeader>
            </Card>
          </section>

          <h2 class="sr-only">Workspace Overview</h2>
          <Tabs itemIds={["team", "schedule", "usage"]} defaultValue="team">
            <TabsList>
              <TabsTrigger value="team">Team Directory</TabsTrigger>
              <TabsTrigger value="schedule">Release Schedule</TabsTrigger>
              <TabsTrigger value="usage">Usage Guide</TabsTrigger>
            </TabsList>

            <TabsContent value="team">
              <Card>
                <CardHeader>
                  <CardTitle>Team Members</CardTitle>
                  <CardDescription>Filter, sort, and manage workspace access</CardDescription>
                </CardHeader>
                <CardContent class="space-y-4">
                  <div class="flex flex-wrap items-center justify-between gap-3">
                    <Input
                      aria-label="Filter team members"
                      placeholder="Search name or role..."
                      class="max-w-xs"
                      onInput={(e: Event) => {
                        if (e.currentTarget instanceof HTMLInputElement) {
                          table.filter.set(e.currentTarget.value);
                        }
                      }}
                    />
                    <div class="flex items-center gap-2 text-sm">
                      <Switch
                        aria-label="Auto deploy"
                        defaultChecked={true}
                        onCheckedChange={(v) => autoDeploy.set(v)}
                      />
                      <span>Auto-deploy: {autoDeploy() ? "On" : "Off"}</span>
                    </div>
                  </div>

                  <div class="overflow-x-auto rounded-md border">
                    <table class="w-full text-left text-sm">
                      <thead class="border-b bg-muted/50">
                        <tr>
                          <th class="px-4 py-2">
                            <button
                              type="button"
                              onClick={() => table.toggleSort("name")}
                              class="font-medium"
                            >
                              Name
                            </button>
                          </th>
                          <th class="px-4 py-2 font-medium">Role</th>
                          <th class="px-4 py-2 font-medium">Status</th>
                          <th class="px-4 py-2 text-right font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ...invitedMembers().filter((m) => {
                            const q = table.filter().trim().toLowerCase();
                            return (
                              !q || m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q)
                            );
                          }),
                          ...table.pageRows(),
                        ].map((row) => (
                          <tr class="border-b last:border-0">
                            <td class="px-4 py-2 font-medium">{row.name}</td>
                            <td class="px-4 py-2 text-muted-foreground">{row.role}</td>
                            <td class="px-4 py-2">
                              <Badge variant={row.status === "Active" ? "default" : "secondary"}>
                                {row.status}
                              </Badge>
                            </td>
                            <td class="px-4 py-2 text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger class="rounded border px-2 py-1 text-xs">
                                  Manage
                                </DropdownMenuTrigger>
                                <DropdownMenuContent>
                                  <DropdownMenuItem onClick={() => toast.info(`Viewed ${row.name}`)}>
                                    View Profile
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="schedule">
              <Card>
                <CardHeader>
                  <CardTitle>Deployment Window</CardTitle>
                  <CardDescription>Select a target release date</CardDescription>
                </CardHeader>
                <CardContent>
                  <Calendar
                    initialMonth={new Date(2026, 0, 1)}
                    onSelect={(d) => toast.success(`Scheduled release for ${d.toDateString()}`)}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="usage">
              <Card>
                <CardHeader>
                  <CardTitle>How to Use in Your Vela App</CardTitle>
                  <CardDescription>
                    Install, compile, and render shadcn/ui components with zero React
                  </CardDescription>
                </CardHeader>
                <CardContent class="space-y-4 text-sm">
                  <div>
                    <p class="mb-2 font-medium">1. Initialize &amp; install components via CLI</p>
                    <pre class="overflow-x-auto rounded-md bg-muted p-3 text-xs">
                      {`vela-shadcn init\nvela-shadcn theme blue\nvela-shadcn add button badge card input dialog tabs select`}
                    </pre>
                  </div>
                  <div>
                    <p class="mb-2 font-medium">2. Import &amp; render in any Vela route</p>
                    <pre class="overflow-x-auto rounded-md bg-muted p-3 text-xs">
                      {`import { Button } from "@/components/ui/button";\nimport { toast, Toaster } from "@vela/shadcn-runtime";\n\nexport default function Page() {\n  return <Button onClick={() => toast.success("Saved!")}>Save</Button>;\n}`}
                    </pre>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      )}

      <Toaster />
    </div>
  );
}
