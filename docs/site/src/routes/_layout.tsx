import type { Child } from "vela";
import "../styles/app.css";

export default function DocsSiteLayout(props: { readonly children?: Child }): Child {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Vela X shadcn — Zero-React Component Compiler &amp; Docs</title>
      </head>
      <body class="min-h-screen bg-[#07090f] text-[#f3f6fc] antialiased">{props.children}</body>
    </html>
  );
}
