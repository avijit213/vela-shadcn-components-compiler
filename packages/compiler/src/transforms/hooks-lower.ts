import ts from "typescript";
import type { ImportRewritePlan } from "./imports.ts";

export interface StateHookMaps {
  readonly stateBindings: Map<string, { readonly getter: string; readonly setter: string }>;
  readonly setterToState: Map<string, string>;
}

/**
 * Scans an AST for `[x, setX] = useState(...)` / `React.useState(...)` declarations.
 */
export function scanStateHooks(sourceFile: ts.SourceFile): StateHookMaps {
  const stateBindings = new Map<string, { readonly getter: string; readonly setter: string }>();
  const setterToState = new Map<string, string>();

  const walk = (node: ts.Node): void => {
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
    ts.forEachChild(node, walk);
  };

  walk(sourceFile);
  return { stateBindings, setterToState };
}

/**
 * Unwraps `React.forwardRef<Ref, Props>((props, _ref) => ...)` into `(props: Props) => ...`.
 */
export function unwrapForwardRef(
  f: ts.NodeFactory,
  node: ts.CallExpression,
  visit: (n: ts.Node) => ts.Node | undefined,
): ts.ArrowFunction | undefined {
  const isForwardRef =
    (ts.isIdentifier(node.expression) && node.expression.text === "forwardRef") ||
    (ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === "forwardRef");
  if (!isForwardRef || node.arguments.length < 1) return undefined;

  const inner = node.arguments[0];
  if (!inner || (!ts.isArrowFunction(inner) && !ts.isFunctionExpression(inner))) return undefined;

  const firstParam = inner.parameters[0];
  const visitedFirst = firstParam
    ? (ts.visitNode(firstParam, visit) as ts.ParameterDeclaration)
    : undefined;
  const forwardedPropsType =
    node.typeArguments && node.typeArguments.length >= 2
      ? (ts.visitNode(node.typeArguments[1], visit) as ts.TypeNode)
      : undefined;
  const typedParam =
    visitedFirst && !visitedFirst.type && forwardedPropsType
      ? f.updateParameterDeclaration(
          visitedFirst,
          visitedFirst.modifiers,
          visitedFirst.dotDotDotToken,
          visitedFirst.name,
          visitedFirst.questionToken,
          forwardedPropsType,
          visitedFirst.initializer,
        )
      : visitedFirst;

  return f.createArrowFunction(
    undefined,
    undefined,
    typedParam ? [typedParam] : [],
    undefined,
    f.createToken(ts.SyntaxKind.EqualsGreaterThanToken),
    ts.visitNode(inner.body, visit) as ts.ConciseBody,
  );
}

/**
 * Lowers React hooks (`useMemo`, `useEffect`, `useLayoutEffect`, `useCallback`, `useRef`, `useId`,
 * `React.createContext`, `React.useContext`) and `useState` setters to Vela equivalents.
 */
export function lowerHookOrSetterCall(
  f: ts.NodeFactory,
  node: ts.CallExpression,
  setterToState: ReadonlyMap<string, string>,
  plan: ImportRewritePlan,
  convertedHooks: string[],
  visit: (n: ts.Node) => ts.Node | undefined,
): ts.Expression | undefined {
  const hookName = ts.isIdentifier(node.expression)
    ? node.expression.text
    : ts.isPropertyAccessExpression(node.expression) &&
        ts.isIdentifier(node.expression.expression) &&
        node.expression.expression.text === "React"
      ? node.expression.name.text
      : "";
  if (!hookName) return undefined;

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
    return f.createCallExpression(f.createIdentifier("computed"), undefined, [
      ts.visitNode(node.arguments[0], visit) as ts.Expression,
    ]);
  }

  if ((hookName === "useEffect" || hookName === "useLayoutEffect") && node.arguments.length >= 1) {
    const fnArg = ts.visitNode(node.arguments[0], visit) as ts.Expression;
    const depsArg = node.arguments[1];
    const isEmptyDeps =
      depsArg !== undefined && ts.isArrayLiteralExpression(depsArg) && depsArg.elements.length === 0;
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

  return undefined;
}
