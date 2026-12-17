import ts from "typescript";
import type { CompileDiagnostic } from "../types.ts";
import { collectImportRewrite, type ImportRewritePlan, resolveRadixMemberName } from "./imports.ts";

const JSX_ATTR_RENAMES: Readonly<Record<string, string>> = {
  className: "class",
  htmlFor: "for",
  readOnly: "readonly",
  tabIndex: "tabindex",
  onChange: "onInput",
};

const HTML_ATTR_TAG_MAP: Readonly<Record<string, string>> = {
  HTMLAttributes: "div",
  ButtonHTMLAttributes: "button",
  InputHTMLAttributes: "input",
  TextareaHTMLAttributes: "textarea",
  AnchorHTMLAttributes: "a",
  LabelHTMLAttributes: "label",
  SVGAttributes: "svg",
};

interface StateHookBinding {
  readonly getter: string;
  readonly setter: string;
}

/**
 * Transforms a React/shadcn TypeScript/JSX AST into idiomatic Vela TSX:
 * - Rewrites React/Radix/Base UI/Lucide imports
 * - Unwraps `React.forwardRef`
 * - Lowers `useState` → `signal`, `useMemo` → `computed`, `useEffect` → `onMount`/`effect`, `useId` → `useStableId`
 * - Normalizes JSX attributes (`className` → `class`, `htmlFor` → `for`, `onChange` → `onInput`)
 */
export function transformShadcnSource(
  sourceText: string,
  filename: string,
  runtimeImport: string,
): {
  readonly code: string;
  readonly diagnostics: readonly CompileDiagnostic[];
  readonly convertedHooks: readonly string[];
  readonly rewrittenImports: readonly string[];
} {
  const sourceFile = ts.createSourceFile(
    filename,
    sourceText,
    ts.ScriptTarget.ES2023,
    true,
    ts.ScriptKind.TSX,
  );

  const plan: ImportRewritePlan = {
    velaImports: new Set<string>(),
    velaTypeImports: new Set<string>(),
    velaUiImports: new Set<string>(),
    runtimeImports: new Set<string>(),
    runtimeTypeImports: new Set<string>(),
    passthroughImports: [],
    rewrittenSpecifiers: [],
    diagnostics: [],
    lucideRenames: new Map<string, string>(),
    radixAliases: new Map<string, string>(),
  };

  const stateBindings = new Map<string, StateHookBinding>();
  const setterToState = new Map<string, string>();
  const convertedHooks: string[] = [];

  // Pass 1: Scan imports and `useState` bindings so Pass 2 can rewrite reads/writes accurately.
  for (const stmt of sourceFile.statements) {
    if (ts.isImportDeclaration(stmt) && ts.isStringLiteral(stmt.moduleSpecifier)) {
      const spec = stmt.moduleSpecifier.text;
      const named: string[] = [];
      let nsAlias: string | null = null;
      const clause = stmt.importClause;
      if (clause?.namedBindings) {
        if (ts.isNamedImports(clause.namedBindings)) {
          for (const el of clause.namedBindings.elements) named.push(el.name.text);
        } else if (ts.isNamespaceImport(clause.namedBindings)) {
          nsAlias = clause.namedBindings.name.text;
        }
      }
      collectImportRewrite(spec, named, nsAlias, plan);
    }
  }

  const scanHooks = (node: ts.Node): void => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isArrayBindingPattern(node.name) &&
      node.initializer &&
      ts.isCallExpression(node.initializer)
    ) {
      const callee = node.initializer.expression;
      const calleeName = ts.isIdentifier(callee)
        ? callee.text
        : ts.isPropertyAccessExpression(callee) &&
            ts.isIdentifier(callee.expression) &&
            callee.expression.text === "React"
          ? callee.name.text
          : "";
      if (calleeName === "useState" && node.name.elements.length >= 2) {
        const first = node.name.elements[0];
        const second = node.name.elements[1];
        if (
          first &&
          ts.isBindingElement(first) &&
          ts.isIdentifier(first.name) &&
          second &&
          ts.isBindingElement(second) &&
          ts.isIdentifier(second.name)
        ) {
          stateBindings.set(first.name.text, { getter: first.name.text, setter: second.name.text });
          setterToState.set(second.name.text, first.name.text);
        }
      }
    }
    ts.forEachChild(node, scanHooks);
  };
  scanHooks(sourceFile);

  // Pass 2: AST transformation
  const transformer: ts.TransformerFactory<ts.SourceFile> = (context) => {
    const f = context.factory;

    const mapTagName = (tagName: ts.JsxTagNameExpression): ts.JsxTagNameExpression => {
      if (ts.isIdentifier(tagName)) {
        const renamed = plan.lucideRenames.get(tagName.text);
        if (renamed) return f.createIdentifier(renamed);
      }
      if (ts.isPropertyAccessExpression(tagName) && ts.isIdentifier(tagName.expression)) {
        const ns = tagName.expression.text;
        const spec = plan.radixAliases.get(ns);
        if (spec) {
          const resolved = resolveRadixMemberName(spec, tagName.name.text);
          if (!resolved.isIntrinsic) {
            plan.runtimeImports.add(resolved.symbol);
          }
          return f.createIdentifier(resolved.symbol);
        }
      }
      return tagName;
    };

    const visit = (node: ts.Node): ts.Node | undefined => {
      // Strip "use client" directive
      if (ts.isExpressionStatement(node) && ts.isStringLiteral(node.expression)) {
        if (node.expression.text === "use client" || node.expression.text === "use server") {
          return undefined;
        }
      }

      // Drop rewritten imports (they will be emitted cleanly at the top)
      if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
        const spec = node.moduleSpecifier.text;
        if (plan.rewrittenSpecifiers.includes(spec)) {
          return undefined;
        }
      }

      // Rewrite `export { ... } from "@radix-ui/react-*"` -> `from "@vela/shadcn-runtime"`
      if (
        ts.isExportDeclaration(node) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier)
      ) {
        const spec = node.moduleSpecifier.text;
        if (
          spec.startsWith("@radix-ui/react-") ||
          spec.startsWith("@base-ui/react") ||
          spec === "lucide-react"
        ) {
          plan.rewrittenSpecifiers.push(spec);
          return f.updateExportDeclaration(
            node,
            node.modifiers,
            node.isTypeOnly,
            node.exportClause,
            f.createStringLiteral(runtimeImport),
            node.attributes,
          );
        }
      }

      // Lower `extends React.ComponentProps<"button">` in interface heritage clauses
      if (ts.isExpressionWithTypeArguments(node)) {
        const exprText = ts.isPropertyAccessExpression(node.expression)
          ? node.expression.name.text
          : ts.isIdentifier(node.expression)
            ? node.expression.text
            : "";
        const mappedTag = HTML_ATTR_TAG_MAP[exprText];
        if (mappedTag) {
          plan.runtimeTypeImports.add("ComponentProps");
          return f.createExpressionWithTypeArguments(f.createIdentifier("ComponentProps"), [
            f.createLiteralTypeNode(f.createStringLiteral(mappedTag)),
          ]);
        }
        if (
          (exprText === "ComponentProps" || exprText === "ComponentPropsWithoutRef") &&
          node.typeArguments &&
          node.typeArguments.length === 1
        ) {
          const arg = node.typeArguments[0];
          if (arg && ts.isLiteralTypeNode(arg) && ts.isStringLiteral(arg.literal)) {
            plan.runtimeTypeImports.add("ComponentProps");
            return f.createExpressionWithTypeArguments(f.createIdentifier("ComponentProps"), [arg]);
          }
        }
      }

      // Lower `React.ComponentProps<"button">`, `React.ComponentProps<typeof ...>`, `React.HTMLAttributes<...>`, `React.ReactNode`
      if (ts.isTypeReferenceNode(node)) {
        const typeName = ts.isQualifiedName(node.typeName)
          ? node.typeName.right.text
          : ts.isIdentifier(node.typeName)
            ? node.typeName.text
            : "";
        if (typeName === "ReactNode") {
          plan.velaTypeImports.add("Child");
          return f.createTypeReferenceNode("Child");
        }
        if (typeName === "ElementRef") {
          return f.createTypeReferenceNode("HTMLElement");
        }
        const mappedTag = HTML_ATTR_TAG_MAP[typeName];
        if (mappedTag) {
          plan.runtimeTypeImports.add("ComponentProps");
          return f.createTypeReferenceNode(f.createIdentifier("ComponentProps"), [
            f.createLiteralTypeNode(f.createStringLiteral(mappedTag)),
          ]);
        }
        if (
          (typeName === "ComponentProps" || typeName === "ComponentPropsWithoutRef") &&
          node.typeArguments &&
          node.typeArguments.length === 1
        ) {
          const arg = node.typeArguments[0];
          if (arg && ts.isLiteralTypeNode(arg) && ts.isStringLiteral(arg.literal)) {
            plan.runtimeTypeImports.add("ComponentProps");
            return f.createTypeReferenceNode(f.createIdentifier("ComponentProps"), [arg]);
          }
          plan.runtimeTypeImports.add("AnyComponentProps");
          return f.createTypeReferenceNode("AnyComponentProps");
        }
      }

      // Lower `const [x, setX] = useState(init)` -> `const x = signal(init)`
      if (ts.isVariableStatement(node) && node.declarationList.declarations.length === 1) {
        const decl = node.declarationList.declarations[0];
        if (
          decl &&
          ts.isArrayBindingPattern(decl.name) &&
          decl.initializer &&
          ts.isCallExpression(decl.initializer) &&
          ts.isIdentifier(decl.initializer.expression) &&
          decl.initializer.expression.text === "useState" &&
          decl.name.elements.length >= 1
        ) {
          const first = decl.name.elements[0];
          if (first && ts.isBindingElement(first) && ts.isIdentifier(first.name)) {
            convertedHooks.push("useState->signal");
            plan.velaImports.add("signal");
            const visitedArgs = decl.initializer.arguments.map(
              (a) => ts.visitNode(a, visit) as ts.Expression,
            );
            return f.createVariableStatement(
              node.modifiers,
              f.createVariableDeclarationList(
                [
                  f.createVariableDeclaration(
                    first.name,
                    undefined,
                    undefined,
                    f.createCallExpression(
                      f.createIdentifier("signal"),
                      decl.initializer.typeArguments,
                      visitedArgs,
                    ),
                  ),
                ],
                ts.NodeFlags.Const,
              ),
            );
          }
        }
      }

      // Lower `asChild ? Slot : "button"` -> `asChild ? Slot : Primitive.button`
      if (
        ts.isConditionalExpression(node) &&
        ts.isIdentifier(node.whenTrue) &&
        node.whenTrue.text === "Slot" &&
        ts.isStringLiteral(node.whenFalse)
      ) {
        plan.runtimeImports.add("Primitive");
        return f.updateConditionalExpression(
          node,
          ts.visitNode(node.condition, visit) as ts.Expression,
          node.questionToken,
          node.whenTrue,
          node.colonToken,
          f.createPropertyAccessExpression(
            f.createIdentifier("Primitive"),
            f.createIdentifier(node.whenFalse.text),
          ),
        );
      }

      // Unwrap `React.forwardRef((props, _ref) => ...)` -> `(props) => ...`
      if (ts.isCallExpression(node)) {
        const isForwardRef =
          (ts.isIdentifier(node.expression) && node.expression.text === "forwardRef") ||
          (ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === "forwardRef");
        if (isForwardRef && node.arguments.length >= 1) {
          const inner = node.arguments[0];
          if (inner && (ts.isArrowFunction(inner) || ts.isFunctionExpression(inner))) {
            const firstParam = inner.parameters[0];
            const visitedFirstParam = firstParam
              ? (ts.visitNode(firstParam, visit) as ts.ParameterDeclaration)
              : undefined;
            const forwardedPropsType =
              node.typeArguments && node.typeArguments.length >= 2
                ? (ts.visitNode(node.typeArguments[1], visit) as ts.TypeNode)
                : undefined;
            const typedFirstParam =
              visitedFirstParam && !visitedFirstParam.type && forwardedPropsType
                ? f.updateParameterDeclaration(
                    visitedFirstParam,
                    visitedFirstParam.modifiers,
                    visitedFirstParam.dotDotDotToken,
                    visitedFirstParam.name,
                    visitedFirstParam.questionToken,
                    forwardedPropsType,
                    visitedFirstParam.initializer,
                  )
                : visitedFirstParam;
            const cleanParams = typedFirstParam ? [typedFirstParam] : [];
            const cleanBody = ts.visitNode(inner.body, visit) as ts.ConciseBody;
            return f.createArrowFunction(
              undefined,
              undefined,
              cleanParams,
              undefined,
              f.createToken(ts.SyntaxKind.EqualsGreaterThanToken),
              cleanBody,
            );
          }
        }
      }

      // Lower `setX(val)` and React hooks (`useMemo`, `useEffect`, `useLayoutEffect`, `useCallback`, `useRef`, `useId`, `React.*`)
      if (ts.isCallExpression(node)) {
        const hookName = ts.isIdentifier(node.expression)
          ? node.expression.text
          : ts.isPropertyAccessExpression(node.expression) &&
              ts.isIdentifier(node.expression.expression) &&
              node.expression.expression.text === "React"
            ? node.expression.name.text
            : "";

        if (hookName) {
          const stateName = setterToState.get(hookName);
          if (stateName) {
            const visitedArgs = node.arguments.map((a) => ts.visitNode(a, visit) as ts.Expression);
            return f.createCallExpression(
              f.createPropertyAccessExpression(f.createIdentifier(stateName), f.createIdentifier("set")),
              undefined,
              visitedArgs,
            );
          }

          if (hookName === "useMemo" && node.arguments.length >= 1) {
            convertedHooks.push("useMemo->computed");
            plan.velaImports.add("computed");
            const fnArg = ts.visitNode(node.arguments[0], visit) as ts.Expression;
            return f.createCallExpression(f.createIdentifier("computed"), undefined, [fnArg]);
          }

          if ((hookName === "useEffect" || hookName === "useLayoutEffect") && node.arguments.length >= 1) {
            const fnArg = ts.visitNode(node.arguments[0], visit) as ts.Expression;
            const depsArg = node.arguments[1];
            const isEmptyDeps =
              depsArg !== undefined &&
              ts.isArrayLiteralExpression(depsArg) &&
              depsArg.elements.length === 0;
            if (isEmptyDeps) {
              convertedHooks.push(`${hookName}->onMount`);
              plan.velaImports.add("onMount");
              return f.createCallExpression(f.createIdentifier("onMount"), undefined, [fnArg]);
            }
            convertedHooks.push(`${hookName}->effect`);
            plan.velaImports.add("effect");
            return f.createCallExpression(f.createIdentifier("effect"), undefined, [fnArg]);
          }

          if (hookName === "useCallback" && node.arguments.length >= 1) {
            convertedHooks.push("useCallback->identity");
            return ts.visitNode(node.arguments[0], visit) as ts.Expression;
          }

          if (hookName === "useRef") {
            convertedHooks.push("useRef->refObject");
            const initArg = node.arguments[0]
              ? (ts.visitNode(node.arguments[0], visit) as ts.Expression)
              : f.createIdentifier("undefined");
            return f.createObjectLiteralExpression([f.createPropertyAssignment("current", initArg)], false);
          }

          if (hookName === "useId") {
            convertedHooks.push("useId->useStableId");
            plan.velaUiImports.add("useStableId");
            return f.createCallExpression(f.createIdentifier("useStableId"), undefined, []);
          }

          if (
            ts.isPropertyAccessExpression(node.expression) &&
            (hookName === "createContext" || hookName === "useContext")
          ) {
            plan.velaImports.add(hookName);
            const visitedArgs = node.arguments.map((a) => ts.visitNode(a, visit) as ts.Expression);
            return f.createCallExpression(f.createIdentifier(hookName), node.typeArguments, visitedArgs);
          }
        }
      }

      // Rewrite `<RadixAlias>.<Member>` value references (e.g. `DialogPrimitive.Trigger`)
      if (
        ts.isPropertyAccessExpression(node) &&
        ts.isIdentifier(node.expression) &&
        plan.radixAliases.has(node.expression.text)
      ) {
        const spec = plan.radixAliases.get(node.expression.text);
        if (spec) {
          const resolved = resolveRadixMemberName(spec, node.name.text);
          if (!resolved.isIntrinsic) {
            plan.runtimeImports.add(resolved.symbol);
          }
          return f.createIdentifier(resolved.symbol);
        }
      }

      // Rewrite state variable reads `count` -> `count()` (skipping declarations, property access names, and JSX attribute names)
      if (ts.isIdentifier(node) && stateBindings.has(node.text)) {
        const parent = node.parent;
        const isDeclName =
          (ts.isVariableDeclaration(parent) && parent.name === node) ||
          (ts.isBindingElement(parent) && parent.name === node) ||
          (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
          (ts.isJsxAttribute(parent) && parent.name === node) ||
          (ts.isPropertyAssignment(parent) && parent.name === node);
        if (!isDeclName) {
          return f.createCallExpression(f.createIdentifier(node.text), undefined, []);
        }
      }

      // Normalize JSX attributes (`className` -> `class`, `htmlFor` -> `for`, `onChange` -> `onInput`)
      if (ts.isJsxAttribute(node) && ts.isIdentifier(node.name)) {
        const renamed = JSX_ATTR_RENAMES[node.name.text];
        if (renamed) {
          const nextInit = node.initializer
            ? (ts.visitNode(node.initializer, visit) as ts.JsxAttributeValue)
            : undefined;
          return f.createJsxAttribute(f.createIdentifier(renamed), nextInit);
        }
      }

      // Map Radix / Lucide JSX tag names
      if (ts.isJsxOpeningElement(node)) {
        const nextTag = mapTagName(node.tagName);
        const nextAttrs = ts.visitNode(node.attributes, visit) as ts.JsxAttributes;
        return f.updateJsxOpeningElement(node, nextTag, node.typeArguments, nextAttrs);
      }
      if (ts.isJsxSelfClosingElement(node)) {
        const nextTag = mapTagName(node.tagName);
        const nextAttrs = ts.visitNode(node.attributes, visit) as ts.JsxAttributes;
        return f.updateJsxSelfClosingElement(node, nextTag, node.typeArguments, nextAttrs);
      }
      if (ts.isJsxClosingElement(node)) {
        return f.updateJsxClosingElement(node, mapTagName(node.tagName));
      }

      return ts.visitEachChild(node, visit, context);
    };

    return (sf) => {
      const statements: ts.Statement[] = [];
      for (const stmt of sf.statements) {
        const visited = visit(stmt);
        if (visited !== undefined) statements.push(visited as ts.Statement);
      }
      return f.updateSourceFile(sf, statements);
    };
  };

  const transformed = ts.transform(sourceFile, [transformer]);
  const printer = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed });
  const bodyCode = printer.printFile(transformed.transformed[0] ?? sourceFile).trim();
  transformed.dispose();

  const headerLines: string[] = [];
  if (plan.velaImports.size > 0 || plan.velaTypeImports.size > 0) {
    const parts: string[] = [];
    for (const t of [...plan.velaTypeImports].sort()) parts.push(`type ${t}`);
    for (const v of [...plan.velaImports].sort()) parts.push(v);
    headerLines.push(`import { ${parts.join(", ")} } from "vela";`);
  }
  if (plan.velaUiImports.size > 0) {
    headerLines.push(`import { ${[...plan.velaUiImports].sort().join(", ")} } from "vela/ui";`);
  }
  if (plan.runtimeImports.size > 0 || plan.runtimeTypeImports.size > 0) {
    const parts: string[] = [];
    for (const t of [...plan.runtimeTypeImports].sort()) parts.push(`type ${t}`);
    for (const r of [...plan.runtimeImports].sort()) parts.push(r);
    headerLines.push(`import { ${parts.join(", ")} } from ${JSON.stringify(runtimeImport)};`);
  }

  const finalCode = headerLines.length > 0 ? `${headerLines.join("\n")}\n\n${bodyCode}\n` : `${bodyCode}\n`;

  return {
    code: finalCode,
    diagnostics: plan.diagnostics,
    convertedHooks: [...new Set(convertedHooks)],
    rewrittenImports: [...new Set(plan.rewrittenSpecifiers)],
  };
}
