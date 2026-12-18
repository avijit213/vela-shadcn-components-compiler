import type { AdapterSchema } from "@vela/shadcn-schema";
import type ts from "typescript";
import type { ImportRewritePlan } from "./imports.ts";

export interface StateBinding {
  readonly getter: string;
  readonly setter: string;
}

/** Shared context passed to each AST transform rule in the compiler pipeline. */
export interface TransformContext {
  readonly factory: ts.NodeFactory;
  readonly adapter: AdapterSchema;
  readonly plan: ImportRewritePlan;
  readonly runtimeImport: string;
  readonly stateBindings: ReadonlyMap<string, StateBinding>;
  readonly setterToState: ReadonlyMap<string, string>;
  readonly convertedHooks: string[];
  readonly visit: (node: ts.Node) => ts.Node | undefined;
}

/** Explicit discriminated result from a {@link NodeTransformRule}. */
export type RuleResult =
  | { readonly handled: true; readonly node: ts.Node | undefined }
  | { readonly handled: false };

/** Single-responsibility AST transformation rule. */
export type NodeTransformRule = (node: ts.Node, ctx: TransformContext) => RuleResult;

export const UNHANDLED: RuleResult = { handled: false };

export function handled(node: ts.Node | undefined): RuleResult {
  return { handled: true, node };
}

/**
 * Evaluates a sequence of {@link NodeTransformRule} strategies until one handles the node.
 */
export function runRulePipeline(
  node: ts.Node,
  ctx: TransformContext,
  rules: readonly NodeTransformRule[],
): RuleResult {
  for (const rule of rules) {
    const result = rule(node, ctx);
    if (result.handled) return result;
  }
  return UNHANDLED;
}
