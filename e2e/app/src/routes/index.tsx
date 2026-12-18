import { type Child, signal } from "vela";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion.tsx";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";

export default function ShadcnShowcasePage(): Child {
  const dialogOpen = signal(false);
  const currency = signal("usd");
  const clicks = signal(0);

  return (
    <div class="space-y-8">
      <header class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold tracking-tight">Vela shadcn/ui Compiler E2E</h1>
          <p class="text-sm text-muted-foreground">Zero React runtime — compiled Vela TSX + Tailwind v4</p>
        </div>
        <div class="flex items-center gap-3">
          <a href="/playground" class="text-sm underline">
            Composites Playground
          </a>
          <Badge variant="secondary">Compiled</Badge>
        </div>
      </header>

      <h2 class="sr-only">Component Demos</h2>
      <Card>
        <CardHeader>
          <CardTitle>Stateless & Interactive Controls</CardTitle>
          <CardDescription>Button, Input, Dialog, Tabs, Select, and Accordion</CardDescription>
        </CardHeader>
        <CardContent class="space-y-6">
          <div class="flex flex-wrap items-center gap-3">
            <Button onClick={() => clicks.set(clicks() + 1)}>Clicks: {clicks()}</Button>
            <Input aria-label="Email input" placeholder="ada@vela.dev" class="max-w-xs" />
          </div>

          <Dialog open={dialogOpen}>
            <DialogTrigger class="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
              Open Settings Dialog
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Workspace Preferences</DialogTitle>
                <DialogDescription>Configure your compiled Vela shadcn settings.</DialogDescription>
              </DialogHeader>
              <div class="mt-4 flex justify-end">
                <DialogClose class="inline-flex h-9 items-center justify-center rounded-md border border-input px-4 py-2 text-sm">
                  Close Dialog
                </DialogClose>
              </div>
            </DialogContent>
          </Dialog>

          <Tabs itemIds={["overview", "security"]} defaultValue="overview">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="security">Security</TabsTrigger>
            </TabsList>
            <TabsContent value="overview">Overview panel content</TabsContent>
            <TabsContent value="security">Security panel content</TabsContent>
          </Tabs>

          <div class="max-w-xs">
            <Select
              value={currency}
              options={[
                { value: "usd", label: "USD ($)" },
                { value: "eur", label: "EUR (€)" },
              ]}
            >
              <SelectTrigger aria-label="Currency selector">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="usd">USD ($)</SelectItem>
                <SelectItem value="eur">EUR (€)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Accordion defaultValue="item-1">
            <AccordionItem value="item-1">
              <AccordionTrigger>Does this ship React?</AccordionTrigger>
              <AccordionContent>
                No. Every component compiles to fine-grained Vela signals and DOM bindings.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>
      </Card>
    </div>
  );
}
