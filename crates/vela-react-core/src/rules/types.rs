use std::cell::Cell;

use oxc_allocator::{Box as OxcBox, CloneIn, Vec as OxcVec};
use oxc_ast::ast::*;
use oxc_semantic::NodeId;
use oxc_span::SPAN;

use crate::rules::{AstHelper, RewritePlan};
use crate::schema::AdapterSchema;

pub fn lower_ts_type_name(type_name: &TSTypeName<'_>) -> Option<String> {
    match type_name {
        TSTypeName::IdentifierReference(id) => Some(id.name.as_str().to_string()),
        TSTypeName::QualifiedName(q) => Some(q.right.name.as_str().to_string()),
        TSTypeName::ThisExpression(_) => None,
    }
}

pub fn try_lower_component_props_type<'a>(
    type_name: &TSTypeName<'a>,
    type_args: Option<&OxcBox<'a, TSTypeParameterInstantiation<'a>>>,
    ast: &AstHelper<'a>,
    adapter: &AdapterSchema,
    plan: &mut RewritePlan,
) -> Option<TSType<'a>> {
    let name = lower_ts_type_name(type_name)?;
    if name == "ReactNode" {
        plan.vela_type_imports.insert(adapter.types.react_node_target.clone());
        return Some(TSType::TSTypeReference(OxcBox::new_in(
            TSTypeReference {
                node_id: Cell::new(NodeId::DUMMY),
                span: SPAN,
                type_name: ast.type_ident(&adapter.types.react_node_target),
                type_arguments: None,
            },
            ast.allocator,
        )));
    }
    if name == "ElementRef" {
        return Some(TSType::TSTypeReference(OxcBox::new_in(
            TSTypeReference {
                node_id: Cell::new(NodeId::DUMMY),
                span: SPAN,
                type_name: ast.type_ident(&adapter.types.element_ref_target),
                type_arguments: None,
            },
            ast.allocator,
        )));
    }
    if let Some(tag) = adapter.types.html_attributes.get(&name) {
        plan.runtime_type_imports.insert("ComponentProps".to_string());
        let mut params = OxcVec::new_in(ast.allocator);
        params.push(TSType::TSLiteralType(OxcBox::new_in(
            TSLiteralType {
                node_id: Cell::new(NodeId::DUMMY),
                span: SPAN,
                literal: TSLiteral::StringLiteral(OxcBox::new_in(
                    StringLiteral {
                        node_id: Cell::new(NodeId::DUMMY),
                        span: SPAN,
                        value: ast.allocator.alloc_str(tag).into(),
                        raw: None,
                        lone_surrogates: false,
                    },
                    ast.allocator,
                )),
            },
            ast.allocator,
        )));
        return Some(TSType::TSTypeReference(OxcBox::new_in(
            TSTypeReference {
                node_id: Cell::new(NodeId::DUMMY),
                span: SPAN,
                type_name: ast.type_ident("ComponentProps"),
                type_arguments: Some(OxcBox::new_in(
                    TSTypeParameterInstantiation {
                        node_id: Cell::new(NodeId::DUMMY),
                        span: SPAN,
                        params,
                    },
                    ast.allocator,
                )),
            },
            ast.allocator,
        )));
    }
    if adapter.types.component_props_names.iter().any(|c| c == &name) {
        if let Some(args) = type_args {
            if args.params.len() == 1 {
                if let TSType::TSLiteralType(_) = &args.params[0] {
                    plan.runtime_type_imports.insert("ComponentProps".to_string());
                    let mut params = OxcVec::new_in(ast.allocator);
                    params.push(args.params[0].clone_in(ast.allocator));
                    return Some(TSType::TSTypeReference(OxcBox::new_in(
                        TSTypeReference {
                            node_id: Cell::new(NodeId::DUMMY),
                            span: SPAN,
                            type_name: ast.type_ident("ComponentProps"),
                            type_arguments: Some(OxcBox::new_in(
                                TSTypeParameterInstantiation {
                                    node_id: Cell::new(NodeId::DUMMY),
                                    span: SPAN,
                                    params,
                                },
                                ast.allocator,
                            )),
                        },
                        ast.allocator,
                    )));
                }
            }
        }
        plan.runtime_type_imports.insert("AnyComponentProps".to_string());
        return Some(TSType::TSTypeReference(OxcBox::new_in(
            TSTypeReference {
                node_id: Cell::new(NodeId::DUMMY),
                span: SPAN,
                type_name: ast.type_ident("AnyComponentProps"),
                type_arguments: None,
            },
            ast.allocator,
        )));
    }
    None
}

pub fn try_lower_interface_heritage<'a>(
    heritage: &mut TSInterfaceHeritage<'a>,
    ast: &AstHelper<'a>,
    adapter: &AdapterSchema,
    plan: &mut RewritePlan,
) -> bool {
    let name = match &heritage.expression {
        Expression::Identifier(id) => Some(id.name.as_str().to_string()),
        Expression::StaticMemberExpression(m) => Some(m.property.name.as_str().to_string()),
        _ => None,
    };
    let Some(name) = name else {
        return false;
    };
    if let Some(tag) = adapter.types.html_attributes.get(&name) {
        plan.runtime_type_imports.insert("ComponentProps".to_string());
        heritage.expression = ast.ident_expr("ComponentProps");
        let mut params = OxcVec::new_in(ast.allocator);
        params.push(TSType::TSLiteralType(OxcBox::new_in(
            TSLiteralType {
                node_id: Cell::new(NodeId::DUMMY),
                span: SPAN,
                literal: TSLiteral::StringLiteral(OxcBox::new_in(
                    StringLiteral {
                        node_id: Cell::new(NodeId::DUMMY),
                        span: SPAN,
                        value: ast.allocator.alloc_str(tag).into(),
                        raw: None,
                        lone_surrogates: false,
                    },
                    ast.allocator,
                )),
            },
            ast.allocator,
        )));
        heritage.type_arguments = Some(OxcBox::new_in(
            TSTypeParameterInstantiation {
                node_id: Cell::new(NodeId::DUMMY),
                span: SPAN,
                params,
            },
            ast.allocator,
        ));
        return true;
    }
    if adapter.types.component_props_names.iter().any(|c| c == &name) {
        if let Some(args) = &heritage.type_arguments {
            if args.params.len() == 1 {
                if let TSType::TSLiteralType(_) = &args.params[0] {
                    plan.runtime_type_imports.insert("ComponentProps".to_string());
                    heritage.expression = ast.ident_expr("ComponentProps");
                    return true;
                }
            }
        }
    }
    false
}
