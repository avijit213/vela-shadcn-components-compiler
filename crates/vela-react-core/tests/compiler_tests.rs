use vela_react_core::compile_react_to_vela;

const SHADCN_ADAPTER_JSON: &str = r#"{
  "name": "@vela/adapter-shadcn",
  "version": "1.0.0",
  "runtimePackage": "@vela/shadcn-runtime",
  "imports": {
    "reactPackage": "react",
    "namespacePrefixes": ["@radix-ui/react-", "@base-ui/react"],
    "namespacePackages": {
      "@radix-ui/react-dialog": {
        "prefix": "Dialog",
        "exports": ["Dialog", "DialogTrigger", "DialogContent", "DialogTitle", "DialogClose"]
      },
      "@radix-ui/react-slot": {
        "prefix": "Slot",
        "exports": ["Slot"]
      },
      "@radix-ui/react-switch": {
        "prefix": "Switch",
        "exports": ["Switch"],
        "intrinsicSubparts": ["Thumb"]
      }
    },
    "iconPackages": {
      "lucide-react": {
        "fallback": "XIcon",
        "map": { "X": "XIcon", "Check": "CheckIcon" }
      }
    },
    "utilsSpecifiers": ["cn", "@/lib/utils"],
    "utilsSuffix": "/lib/utils",
    "unsupportedPackages": ["react-dom"]
  },
  "hooks": {
    "state": "signal",
    "memo": "computed",
    "mount": "onMount",
    "effect": "effect",
    "stableId": "useStableId",
    "contextCreate": "createContext",
    "contextRead": "useContext"
  },
  "jsx": {
    "attributes": {
      "className": "class",
      "htmlFor": "for",
      "onChange": "onInput",
      "tabIndex": "tabindex",
      "readOnly": "readonly"
    },
    "polymorphic": {
      "prop": "asChild",
      "slot": "Slot",
      "intrinsicWrapper": "Primitive"
    }
  },
  "types": {
    "htmlAttributes": { "HTMLAttributes": "div", "ButtonHTMLAttributes": "button" },
    "componentPropsNames": ["ComponentProps", "ComponentPropsWithoutRef"],
    "reactNodeTarget": "Child",
    "elementRefTarget": "HTMLElement"
  }
}"#;

#[test]
fn compiles_button_forward_ref_and_slot() {
    let src = r#"
      "use client";
      import * as React from "react";
      import { Slot } from "@radix-ui/react-slot";
      import { cn } from "@/lib/utils";

      export interface ButtonProps extends React.ComponentProps<"button"> {
        asChild?: boolean;
      }

      export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
        ({ className, asChild = false, ...props }, _ref) => {
          const Comp = asChild ? Slot : "button";
          return <Comp className={cn("px-4", className)} {...props} />;
        }
      );
    "#;

    let out = compile_react_to_vela(src, "button.tsx", SHADCN_ADAPTER_JSON, None).expect("compiles");
    assert!(!out.code.contains("use client"));
    assert!(!out.code.contains("forwardRef"));
    assert!(!out.code.contains("className="));
    assert!(out.code.contains("Primitive.button"));
    assert!(out.code.contains("class={cn("));
    assert!(out.code.contains("from \"@vela/shadcn-runtime\""));
}

#[test]
fn preserves_shadowed_parameter_and_expands_shorthand_object() {
    let src = r#"
      import { useState } from "react";
      function around(page, total) {
        return [page, total];
      }
      export function Prompt({ onSend }: { onSend: (m: string, o: unknown) => void }) {
        const [page, setPage] = useState(1);
        const [model, setModel] = useState("gpt");
        const [research, setResearch] = useState(false);
        return (
          <button type="button" onClick={() => { setPage(page + 1); onSend("hi", { model, research }); }}>
            {around(page, 10)}
          </button>
        );
      }
    "#;

    let out = compile_react_to_vela(src, "prompt.tsx", SHADCN_ADAPTER_JSON, None).expect("compiles");
    assert!(out.code.contains("function around(page, total)"));
    assert!(out.code.contains("page.set(page() + 1)"));
    assert!(out.code.contains("model: model()"));
    assert!(out.code.contains("research: research()"));
}

#[test]
fn lowers_universal_react_apis() {
    let src = r#"
      import * as React from "react";
      import { createPortal } from "react-dom";
      import { useControllableState } from "@radix-ui/react-use-controllable-state";

      export function UniversalWidget({ open, children }: { open?: boolean; children: React.ReactNode }) {
        const [count, dispatch] = React.useReducer((s: number, a: number) => s + a, 0);
        const [isOpen, setIsOpen] = useControllableState({ prop: open, defaultProp: false });
        const countKids = React.Children.count(children);
        return (
          <React.Fragment>
            <button onClick={() => { dispatch(1); setIsOpen(true); }}>
              {count} / {countKids} / {String(isOpen)}
            </button>
            {createPortal(<span>{count}</span>, document.body)}
          </React.Fragment>
        );
      }
    "#;

    let out = compile_react_to_vela(src, "UniversalWidget.tsx", SHADCN_ADAPTER_JSON, None).expect("compiles");
    assert!(out.code.contains("useReducer"));
    assert!(out.code.contains("useControllableState"));
    assert!(out.code.contains("Children.count"));
    assert!(out.code.contains("createPortal"));
    assert!(out.code.contains("<Fragment>"));
    assert!(out.code.contains("count()"));
    assert!(out.code.contains("isOpen()"));
    assert!(!out.code.contains("react-dom"));
    assert!(out.diagnostics.is_empty());
}
