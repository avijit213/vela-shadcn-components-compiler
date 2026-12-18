import type { Child } from "vela";
import "../styles/app.css";

export default function DashboardLayout(props: { readonly children?: Child }): Child {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Vela shadcn/ui SaaS Dashboard</title>
      </head>
      <body class="min-h-screen bg-background text-foreground antialiased">
        <main class="mx-auto max-w-6xl px-6 py-10">{props.children}</main>
      </body>
    </html>
  );
}
