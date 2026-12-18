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
import { type Child, signal } from "vela";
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

interface MemberRow extends Record<string, unknown> {
  readonly name: string;
  readonly role: string;
  readonly status: string;
}

const TEAM_MEMBERS: readonly MemberRow[] = [
  { name: "Ada Lovelace", role: "Owner", status: "Active" },
  { name: "Alan Turing", role: "Admin", status: "Active" },
  { name: "Grace Hopper", role: "Engineer", status: "Invited" },
  { name: "Margaret Hamilton", role: "Lead", status: "Active" },
];

export default function DashboardPage(): Child {
  const inviteOpen = signal(false);
  const autoDeploy = signal(true);
  const table = createDataTable({
    data: TEAM_MEMBERS,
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
    <div class="space-y-8">
      <header class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-3xl font-bold tracking-tight">Vela Cloud Console</h1>
          <p class="text-sm text-muted-foreground">
            Zero-React SaaS Dashboard powered by compiled shadcn/ui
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
        </div>
      </header>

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
                        <button type="button" onClick={() => table.toggleSort("name")} class="font-medium">
                          Name
                        </button>
                      </th>
                      <th class="px-4 py-2 font-medium">Role</th>
                      <th class="px-4 py-2 font-medium">Status</th>
                      <th class="px-4 py-2 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {table.pageRows().map((row) => (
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

      <Toaster />
    </div>
  );
}
