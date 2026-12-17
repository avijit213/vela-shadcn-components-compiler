import "../styles/app.css";
import { type Child, Meta, Title } from "vela";

export default function E2ELayout(props: { readonly children: Child }): Child {
  return (
    <div class="dark min-h-screen bg-background text-foreground antialiased">
      <Title>Vela shadcn/ui E2E Testbed</Title>
      <Meta
        name="description"
        content="End-to-end verification app for compiled shadcn/ui components on Vela."
      />
      <main class="mx-auto max-w-4xl px-6 py-10">{props.children}</main>
    </div>
  );
}
