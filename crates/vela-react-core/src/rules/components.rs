use std::cell::Cell;

use oxc_allocator::{Box as OxcBox, CloneIn};
use oxc_ast::ast::*;
use oxc_semantic::NodeId;
use oxc_span::SPAN;

use crate::rules::{AstHelper, RewritePlan};

pub fn try_unwrap_component_wrapper<'a>(
    expr: &mut Expression<'a>,
    hook_name: &str,
    ast: &AstHelper<'a>,
) -> bool {
    if hook_name != "forwardRef" && hook_name != "memo" {
        return false;
    }
    let Expression::CallExpression(call) = expr else {
        return false;
    };
    let forward_ref_props_ty = if hook_name == "forwardRef" {
        call.type_arguments
            .as_ref()
            .and_then(|targs| targs.params.get(1))
            .map(|p| p.clone_in(ast.allocator))
    } else {
        None
    };
    let Some(arg0) = call.arguments.first_mut() else {
        return false;
    };
    let Some(inner) = arg0.as_expression_mut() else {
        return false;
    };
    match inner {
        Expression::ArrowFunctionExpression(arrow) => {
            if arrow.params.items.len() > 1 {
                arrow.params.items.truncate(1);
            }
            if let Some(cloned_ty) = forward_ref_props_ty {
                if let Some(first_param) = arrow.params.items.first_mut() {
                    if first_param.type_annotation.is_none() {
                        first_param.type_annotation = Some(OxcBox::new_in(
                            TSTypeAnnotation {
                                node_id: Cell::new(NodeId::DUMMY),
                                span: SPAN,
                                type_annotation: cloned_ty,
                            },
                            ast.allocator,
                        ));
                    }
                }
            }
            *expr = inner.clone_in(ast.allocator);
            true
        }
        Expression::FunctionExpression(func) => {
            if func.params.items.len() > 1 {
                func.params.items.truncate(1);
            }
            *expr = inner.clone_in(ast.allocator);
            true
        }
        _ => false,
    }
}

pub fn try_lower_react_children<'a>(
    expr: &mut Expression<'a>,
    ast: &AstHelper<'a>,
    plan: &mut RewritePlan,
) -> bool {
    let Expression::StaticMemberExpression(mem) = expr else {
        return false;
    };
    let Expression::StaticMemberExpression(inner) = &mem.object else {
        return false;
    };
    let Expression::Identifier(react_id) = &inner.object else {
        return false;
    };
    if react_id.name.as_str() != "React" || inner.property.name.as_str() != "Children" {
        return false;
    }
    plan.runtime_imports.insert("Children".to_string());
    let prop_name = mem.property.name.as_str().to_string();
    *expr = Expression::StaticMemberExpression(OxcBox::new_in(
        StaticMemberExpression {
            node_id: Cell::new(NodeId::DUMMY),
            span: SPAN,
            object: ast.ident_expr("Children"),
            property: IdentifierName {
                node_id: Cell::new(NodeId::DUMMY),
                span: SPAN,
                name: ast.allocator.alloc_str(&prop_name).into(),
            },
            optional: mem.optional,
        },
        ast.allocator,
    ));
    true
}
