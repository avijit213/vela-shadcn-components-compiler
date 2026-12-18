use std::cell::Cell;

use oxc_allocator::Box as OxcBox;
use oxc_ast::ast::*;
use oxc_semantic::NodeId;
use oxc_span::SPAN;

use crate::rules::{AstHelper, RewritePlan};
use crate::schema::{AdapterSchema, resolve_namespace_member};

pub fn map_jsx_tag<'a>(
    tag: &mut JSXElementName<'a>,
    ast: &AstHelper<'a>,
    adapter: &AdapterSchema,
    plan: &mut RewritePlan,
) {
    match tag {
        JSXElementName::Identifier(id) => {
            if let Some(renamed) = plan.lucide_renames.get(id.name.as_str()) {
                id.name = ast.allocator.alloc_str(renamed).into();
            }
        }
        JSXElementName::IdentifierReference(id) => {
            if let Some(renamed) = plan.lucide_renames.get(id.name.as_str()) {
                id.name = ast.allocator.alloc_str(renamed).into();
            }
        }
        JSXElementName::MemberExpression(mem) => {
            if let JSXMemberExpressionObject::IdentifierReference(obj) = &mem.object {
                if obj.name.as_str() == "React" && mem.property.name.as_str() == "Fragment" {
                    let emitted = plan.insert_runtime_import("Fragment");
                    *tag = JSXElementName::IdentifierReference(OxcBox::new_in(ast.ident(&emitted), ast.allocator));
                    return;
                }
                if let Some(spec) = plan.radix_aliases.get(obj.name.as_str()).cloned() {
                    let prop = mem.property.name.as_str();
                    let (sym, is_intrinsic) =
                        resolve_namespace_member(adapter.imports.namespace_packages.get(&spec), prop);
                    let emitted = if !is_intrinsic {
                        plan.insert_runtime_import(&sym)
                    } else {
                        sym
                    };
                    if is_intrinsic {
                        *tag = JSXElementName::Identifier(OxcBox::new_in(
                            JSXIdentifier {
                                node_id: Cell::new(NodeId::DUMMY),
                                span: SPAN,
                                name: ast.allocator.alloc_str(&emitted).into(),
                            },
                            ast.allocator,
                        ));
                    } else {
                        *tag = JSXElementName::IdentifierReference(OxcBox::new_in(ast.ident(&emitted), ast.allocator));
                    }
                }
            }
        }
        _ => {}
    }
}

pub fn map_jsx_attribute<'a>(attr: &mut JSXAttribute<'a>, ast: &AstHelper<'a>, adapter: &AdapterSchema) {
    if let JSXAttributeName::Identifier(id) = &mut attr.name {
        if let Some(renamed) = adapter.jsx.attributes.get(id.name.as_str()) {
            id.name = ast.allocator.alloc_str(renamed).into();
        }
    }
}

pub fn rewrite_polymorphic_ternary<'a>(
    expr: &mut Expression<'a>,
    ast: &AstHelper<'a>,
    adapter: &AdapterSchema,
    plan: &mut RewritePlan,
) {
    let Expression::ConditionalExpression(cond) = expr else {
        return;
    };
    let Expression::Identifier(test_id) = &cond.test else {
        return;
    };
    if test_id.name.as_str() != adapter.jsx.polymorphic.prop {
        return;
    }
    let Expression::Identifier(wt) = &cond.consequent else {
        return;
    };
    if wt.name.as_str() != adapter.jsx.polymorphic.slot {
        return;
    }
    if let Expression::StringLiteral(wf) = &cond.alternate {
        let tag_name = wf.value.as_str().to_string();
        plan.runtime_imports
            .insert(adapter.jsx.polymorphic.intrinsic_wrapper.clone());
        cond.alternate = Expression::StaticMemberExpression(OxcBox::new_in(
            StaticMemberExpression {
                node_id: Cell::new(NodeId::DUMMY),
                span: SPAN,
                object: ast.ident_expr(&adapter.jsx.polymorphic.intrinsic_wrapper),
                property: IdentifierName {
                    node_id: Cell::new(NodeId::DUMMY),
                    span: SPAN,
                    name: ast.allocator.alloc_str(&tag_name).into(),
                },
                optional: false,
            },
            ast.allocator,
        ));
    }
}

pub fn try_lower_namespace_member_expr<'a>(
    expr: &mut Expression<'a>,
    ast: &AstHelper<'a>,
    adapter: &AdapterSchema,
    plan: &mut RewritePlan,
) -> bool {
    let Expression::StaticMemberExpression(mem) = expr else {
        return false;
    };
    let Expression::Identifier(obj) = &mem.object else {
        return false;
    };
    let Some(spec) = plan.radix_aliases.get(obj.name.as_str()).cloned() else {
        return false;
    };
    let (sym, is_intrinsic) =
        resolve_namespace_member(adapter.imports.namespace_packages.get(&spec), mem.property.name.as_str());
    let emitted = if !is_intrinsic {
        plan.insert_runtime_import(&sym)
    } else {
        sym
    };
    *expr = ast.ident_expr(&emitted);
    true
}
