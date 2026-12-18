import ts from "typescript";
import { lowerHookOrSetterCall, unwrapForwardRef } from "../hooks-lower.ts";
import { handled, type NodeTransformRule, UNHANDLED } from "../pipeline.ts";

/**
 * Lowers `useState` declarations & reads, `React.forwardRef`, and React hooks
 * (`useMemo`, `useEffect`, `useLayoutEffect`, `useCallback`, `useRef`, `useId`).
 */
export const hooksAndStateRule: NodeTransformRule = (node, ctx) => {
  const f = ctx.factory;

  if (ts.isVariableStatement(node) && node.declarationList.declarations.length === 1) {
    const decl = node.declarationList.declarations[0];
    if (
      decl &&
      ts.isArrayBindingPattern(decl.name) &&
      decl.initializer &&
      ts.isCallExpression(decl.initializer)
    ) {
      const first = decl.name.elements[0];
      if (
        first &&
        ts.isBindingElement(first) &&
        ts.isIdentifier(first.name) &&
        ctx.stateBindings.has(first.name.text)
      ) {
        ctx.convertedHooks.push("useState->signal");
        ctx.plan.velaImports.add("signal");
        const visitedArgs = decl.initializer.arguments.map(
          (a) => ts.visitNode(a, ctx.visit) as ts.Expression,
        );
        return handled(
          f.createVariableStatement(
            node.modifiers,
            f.createVariableDeclarationList(
              [
                f.createVariableDeclaration(
                  f.createIdentifier(first.name.text),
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
          ),
        );
      }
    }
  }

  if (ts.isCallExpression(node)) {
    const unwrapped = unwrapForwardRef(f, node, ctx.visit);
    if (unwrapped) return handled(unwrapped);

    const loweredCall = lowerHookOrSetterCall(
      f,
      node,
      ctx.setterToState,
      ctx.plan,
      ctx.convertedHooks,
      ctx.visit,
    );
    if (loweredCall) return handled(loweredCall);
  }

  if (ts.isIdentifier(node) && ctx.stateBindings.has(node.text)) {
    const p = node.parent;
    if (ts.isShorthandPropertyAssignment(p) && p.name === node) {
      return handled(
        f.createPropertyAssignment(
          node,
          f.createCallExpression(f.createIdentifier(node.text), undefined, []),
        ),
      );
    }
    const isDeclName =
      (ts.isParameter(p) && p.name === node) ||
      (ts.isVariableDeclaration(p) && p.name === node) ||
      (ts.isBindingElement(p) && p.name === node) ||
      (ts.isPropertyAccessExpression(p) && p.name === node) ||
      (ts.isJsxAttribute(p) && p.name === node) ||
      (ts.isPropertyAssignment(p) && p.name === node);
    if (!isDeclName) {
      return handled(f.createCallExpression(f.createIdentifier(node.text), undefined, []));
    }
  }

  return UNHANDLED;
};
