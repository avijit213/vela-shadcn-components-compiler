# Library Authoring Guide

Build, package, and distribute your own standalone **Vela UI component library** and shadcn-compatible static registry.

## 1. Scaffold a New Library

```bash
pnpm exec vela-shadcn lib create packages/my-vela-ui --name @acme/vela-ui
```

This generates:
- `package.json` & `tsconfig.json`
- `adapter.schema.json`
- `src/styles/tokens.css`
- `src/components/button.tsx`
- `src/index.ts`

## 2. Build the Static Component Registry

```bash
pnpm exec vela-shadcn lib build-registry packages/my-vela-ui
```

Emits `dist/registry/<component>.json` + `dist/registry/index.json` ready for static hosting (GitHub Pages, Cloudflare R2, Vercel) so consumers can install directly:

```bash
pnpm exec vela-shadcn add button --registry https://your-cdn.example/r
```
