use std::cell::Cell;
use std::collections::{HashMap, HashSet};

use oxc_allocator::{Box as OxcBox, CloneIn, Vec as OxcVec};
use oxc_ast::ast::*;
use oxc_semantic::{NodeId, Scoping, SymbolId};
use oxc_span::SPAN;

use crate::analyzer::callee_hook_name;
use crate::rules::{AstHelper, RewritePlan};
use crate::schema::AdapterSchema;

pub fn is_state_ref(
    id: &IdentifierReference<'_>,
    scoping: &Scoping,
    state_symbols: &HashSet<SymbolId>,
    state_names: &HashMap<String, String>,
) -> bool {
    if let Some(ref_id) = id.reference_id.get() {
        if let Some(sym_id) = scoping.get_reference(ref_id).symbol_id() {
            return state_symbols.contains(&sym_id);
        }
    }
    state_names.contains_key(id.name.as_str())
}

pub fn try_lower_use_state_declarator<'a>(
    decl: &mut VariableDeclarator<'a>,
    ast: &AstHelper<'a>,
    adapter: &AdapterSchema,
    plan: &mut RewritePlan,
) -> bool {
    let BindingPattern::ArrayPattern(arr) = &decl.id else {
        return false;
    };
    let Some(Expression::CallExpression(call)) = &mut decl.init else {
        return false;
    };
    if callee_hook_name(&call.callee) != Some("useState") || arr.elements.len() < 2 {
        return false;
    }
    let Some(BindingPattern::BindingIdentifier(first)) = &arr.elements[0] else {
        return false;
    };
    plan.converted_hooks.insert("useState->signal".to_string());
    plan.vela_imports.insert(adapter.hooks.state.clone());
    let mut args = OxcVec::new_in(ast.allocator);
    for a in &call.arguments {
        args.push(a.clone_in(ast.allocator));
    }
    let next_init = ast.call_expr(ast.ident_expr(&adapter.hooks.state), args);
    decl.id = BindingPattern::BindingIdentifier(first.clone_in(ast.allocator));
    decl.init = Some(next_init);
    true
}

pub fn try_lower_hook_call<'a>(
    expr: &mut Expression<'a>,
    hook_name: &str,
    ast: &AstHelper<'a>,
    adapter: &AdapterSchema,
    plan: &mut RewritePlan,
    setter_to_state: &HashMap<String, String>,
) -> bool {
    let Expression::CallExpression(call) = expr else {
        return false;
    };

    if let Some(state_name) = setter_to_state.get(hook_name).cloned() {
        let mut args = OxcVec::new_in(ast.allocator);
        for a in &call.arguments {
            args.push(a.clone_in(ast.allocator));
        }
        let set_callee = Expression::StaticMemberExpression(OxcBox::new_in(
            StaticMemberExpression {
                node_id: Cell::new(NodeId::DUMMY),
                span: SPAN,
                object: ast.ident_expr(&state_name),
                property: IdentifierName {
                    node_id: Cell::new(NodeId::DUMMY),
                    span: SPAN,
                    name: ast.allocator.alloc_str("set").into(),
                },
                optional: false,
            },
            ast.allocator,
        ));
        *expr = ast.call_expr(set_callee, args);
        return true;
    }

    if hook_name == "useMemo" && !call.arguments.is_empty() {
        plan.converted_hooks.insert("useMemo->computed".to_string());
        plan.vela_imports.insert(adapter.hooks.memo.clone());
        let mut args = OxcVec::new_in(ast.allocator);
        args.push(call.arguments[0].clone_in(ast.allocator));
        *expr = ast.call_expr(ast.ident_expr(&adapter.hooks.memo), args);
        return true;
    }

    if (hook_name == "useEffect" || hook_name == "useLayoutEffect") && !call.arguments.is_empty() {
        let is_empty_deps = matches!(
            call.arguments.get(1).and_then(|a| a.as_expression()),
            Some(Expression::ArrayExpression(arr)) if arr.elements.is_empty()
        );
        let target = if is_empty_deps {
            plan.converted_hooks.insert(format!("{hook_name}->onMount"));
            &adapter.hooks.mount
        } else {
            plan.converted_hooks.insert(format!("{hook_name}->effect"));
            &adapter.hooks.effect
        };
        plan.vela_imports.insert(target.clone());
        let mut args = OxcVec::new_in(ast.allocator);
        args.push(call.arguments[0].clone_in(ast.allocator));
        *expr = ast.call_expr(ast.ident_expr(target), args);
        return true;
    }

    if hook_name == "useCallback" && !call.arguments.is_empty() {
        plan.converted_hooks.insert("useCallback->identity".to_string());
        if let Some(arg0) = call.arguments[0].as_expression() {
            *expr = arg0.clone_in(ast.allocator);
            return true;
        }
    }

    if hook_name == "useRef" {
        plan.converted_hooks.insert("useRef->refObject".to_string());
        let init_expr = call
            .arguments
            .first()
            .and_then(|a| a.as_expression())
            .map(|e| e.clone_in(ast.allocator))
            .unwrap_or_else(|| ast.ident_expr("undefined"));
        let mut props = OxcVec::new_in(ast.allocator);
        props.push(ObjectPropertyKind::ObjectProperty(OxcBox::new_in(
            ObjectProperty {
                node_id: Cell::new(NodeId::DUMMY),
                span: SPAN,
                kind: PropertyKind::Init,
                key: PropertyKey::StaticIdentifier(OxcBox::new_in(
                    IdentifierName {
                        node_id: Cell::new(NodeId::DUMMY),
                        span: SPAN,
                        name: ast.allocator.alloc_str("current").into(),
                    },
                    ast.allocator,
                )),
                value: init_expr,
                method: false,
                shorthand: false,
                computed: false,
            },
            ast.allocator,
        )));
        *expr = Expression::ObjectExpression(OxcBox::new_in(
            ObjectExpression {
                node_id: Cell::new(NodeId::DUMMY),
                span: SPAN,
                properties: props,
            },
            ast.allocator,
        ));
        return true;
    }

    if hook_name == "useId" {
        plan.converted_hooks.insert("useId->useStableId".to_string());
        plan.vela_ui_imports.insert(adapter.hooks.stable_id.clone());
        *expr = ast.call_expr(ast.ident_expr(&adapter.hooks.stable_id), OxcVec::new_in(ast.allocator));
        return true;
    }

    if matches!(
        hook_name,
        "useReducer" | "useTransition" | "useDeferredValue" | "useControllableState" | "cloneElement" | "createPortal"
    ) {
        let runtime_fn = hook_name.to_string();
        plan.runtime_imports.insert(runtime_fn.clone());
        plan.converted_hooks.insert(format!("{hook_name}->runtimeShim"));
        let mut args = OxcVec::new_in(ast.allocator);
        for a in &call.arguments {
            args.push(a.clone_in(ast.allocator));
        }
        *expr = ast.call_expr(ast.ident_expr(&runtime_fn), args);
        return true;
    }

    false
}
