import {
  Calendar,
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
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
import { signal } from "vela";
import { Button } from "../components/ui/button.tsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card.tsx";
import { Input } from "../components/ui/input.tsx";

export default function PlaygroundPage() {
  const darkPreview = signal(false);
  const selectedDay = signal<Date | undefined>(new Date(2026, 0, 15));
  const form = useForm({
    defaultValues: { email: "" },
    validator: {
      validate: (vals) => (!vals.email.includes("@") ? { email: "Valid email required" } : {}),
    },
  });

  return (
    <div class="space-y-8">
      <header class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold tracking-tight">Vela UI Composites Playground</h1>
          <p class="text-sm text-muted-foreground">
            Zero-React Calendar, Form, Command, DropdownMenu, Carousel, Switch, and Toaster
          </p>
        </div>
        <a href="/" class="text-sm underline">
          Back to Home
        </a>
      </header>

      <h2 class="sr-only">Composite Controls</h2>
      <div class="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Calendar & Switch</CardTitle>
            <CardDescription>Signal-driven date selection and toggle controls</CardDescription>
          </CardHeader>
          <CardContent class="space-y-4">
            <div class="flex items-center gap-3">
              <Switch
                aria-label="Preview toggle"
                defaultChecked={false}
                onCheckedChange={(v) => darkPreview.set(v)}
              />
              <span class="text-sm">{darkPreview() ? "Enabled" : "Disabled"}</span>
            </div>
            <Calendar initialMonth={new Date(2026, 0, 1)} onSelect={(d) => selectedDay.set(d)} />
            <p data-slot="selected-date" class="text-xs text-muted-foreground">
              Selected: {selectedDay()?.toDateString() ?? "None"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Menu, Command, Carousel & Form</CardTitle>
            <CardDescription>Interactive overlay, filtering, and validation primitives</CardDescription>
          </CardHeader>
          <CardContent class="space-y-4">
            <div class="flex items-center gap-3">
              <DropdownMenu>
                <DropdownMenuTrigger class="rounded-md border px-3 py-1.5 text-sm">
                  Actions Menu
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => toast.success("Action triggered")}>
                    Trigger Toast
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Button onClick={() => toast.info("Quick notification")}>Notify</Button>
            </div>

            <Command class="border">
              <CommandInput placeholder="Filter commands..." />
              <CommandList>
                <CommandGroup heading="Suggestions">
                  <CommandItem value="Deploy">Deploy</CommandItem>
                  <CommandItem value="Settings">Settings</CommandItem>
                </CommandGroup>
              </CommandList>
            </Command>

            <Carousel itemCount={2} class="rounded-md border p-3">
              <CarouselContent>
                <CarouselItem>Slide One</CarouselItem>
                <CarouselItem>Slide Two</CarouselItem>
              </CarouselContent>
              <div class="mt-2 flex gap-2">
                <CarouselPrevious />
                <CarouselNext />
              </div>
            </Carousel>

            <Form>
              <form onSubmit={form.handleSubmit(() => toast.success("Form submitted"))} class="space-y-2">
                <FormField error={form.errors().email}>
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input {...form.register("email")} placeholder="ada@vela.dev" />
                    </FormControl>
                    <FormMessage>{form.errors().email}</FormMessage>
                  </FormItem>
                </FormField>
                <Button type="submit">Submit Form</Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
      <Toaster />
    </div>
  );
}
