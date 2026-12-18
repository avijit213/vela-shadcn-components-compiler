pub mod analyzer;
pub mod rules;
pub mod schema;
pub mod types;

use std::collections::{HashMap, HashSet};

use oxc_allocator::{Allocator, Vec as OxcVec};
use oxc_ast::ast::*;
use oxc_ast_visit::{VisitMut, walk_mut};
use oxc_codegen::Codegen;
use oxc_parser::Parser;
use oxc_semantic::{Scoping, SemanticBuilder, SymbolId};
use oxc_span::SourceType;

use crate::analyzer::{callee_hook_name, collect_local_decls, scan_state_hooks};
use crate::rules::components::{try_lower_react_children, try_unwrap_component_wrapper};
use crate::rules::directives::strip_directives_and_rewritten_imports;
use crate::rules::hooks::{is_state_ref, try_lower_hook_call, try_lower_use_state_declarator};
use crate::rules::imports::{collect_imports, rewrite_export_source};
use crate::rules::jsx::{
    map_jsx_attribute, map_jsx_tag, rewrite_polymorphic_ternary, try_lower_namespace_member_expr,
};
use crate::rules::types::{try_lower_component_props_type, try_lower_interface_heritage};
use crate::rules::{AstHelper, RewritePlan, build_import_header};
use crate::schema::AdapterSchema;
use crate::types::CompileOutput;

struct VelaTransformer<'a, 'b> {
    ast: AstHelper<'a>,
    adapter: &'b AdapterSchema,
    runtime_import: &'b str,
    plan: &'b mut RewritePlan,
    state_symbols: &'b HashSet<SymbolId>,
    state_names: &'b HashMap<String, String>,
    setter_to_state: &'b HashMap<String, String>,
    scoping: &'b Scoping,
}

impl<'a, 'b> VisitMut<'a> for VelaTransformer<'a, 'b> {
    fn visit_program(&mut self, program: &mut Program<'a>) {
        strip_directives_and_rewritten_imports(program, self.ast.allocator, &self.plan.rewritten_specifiers);
        walk_mut::walk_program(self, program);
    }

    fn visit_export_named_declaration(&mut self, decl: &mut ExportNamedDeclaration<'a>) {
        rewrite_export_source(decl, self.ast.allocator, self.adapter, self.runtime_import, self.plan);
        walk_mut::walk_export_named_declaration(self, decl);
    }

    fn visit_variable_declarator(&mut self, decl: &mut VariableDeclarator<'a>) {
        if try_lower_use_state_declarator(decl, &self.ast, self.adapter, self.plan) {
            if let Some(init) = &mut decl.init {
                walk_mut::walk_expression(self, init);
            }
            return;
        }
        walk_mut::walk_variable_declarator(self, decl);
    }

    fn visit_ts_interface_heritage(&mut self, heritage: &mut TSInterfaceHeritage<'a>) {
        if try_lower_interface_heritage(heritage, &self.ast, self.adapter, self.plan) {
            return;
        }
        walk_mut::walk_ts_interface_heritage(self, heritage);
    }

    fn visit_ts_type(&mut self, ty: &mut TSType<'a>) {
        if let TSType::TSTypeReference(tr) = ty {
            if let Some(lowered) = try_lower_component_props_type(
                &tr.type_name,
                tr.type_arguments.as_ref(),
                &self.ast,
                self.adapter,
                self.plan,
            ) {
                *ty = lowered;
                return;
            }
        }
        walk_mut::walk_ts_type(self, ty);
    }

    fn visit_object_property(&mut self, prop: &mut ObjectProperty<'a>) {
        if prop.shorthand {
            if let Expression::Identifier(id) = &prop.value {
                if is_state_ref(id, self.scoping, self.state_symbols, self.state_names) {
                    prop.shorthand = false;
                    let name = id.name.as_str().to_string();
                    prop.value = self.ast.call_expr(self.ast.ident_expr(&name), OxcVec::new_in(self.ast.allocator));
                    return;
                }
            }
        }
        walk_mut::walk_object_property(self, prop);
    }

    fn visit_expression(&mut self, expr: &mut Expression<'a>) {
        rewrite_polymorphic_ternary(expr, &self.ast, self.adapter, self.plan);

        if let Expression::CallExpression(call) = expr {
            if let Some(hook_name) = callee_hook_name(&call.callee).map(str::to_string) {
                if try_unwrap_component_wrapper(expr, &hook_name, &self.ast) {
                    self.visit_expression(expr);
                    return;
                }
                if try_lower_hook_call(
                    expr,
                    &hook_name,
                    &self.ast,
                    self.adapter,
                    self.plan,
                    self.setter_to_state,
                ) {
                    match expr {
                        Expression::CallExpression(lowered_call) => {
                            for arg in &mut lowered_call.arguments {
                                self.visit_argument(arg);
                            }
                        }
                        other => walk_mut::walk_expression(self, other),
                    }
                    return;
                }
            }
        }

        if try_lower_react_children(expr, &self.ast, self.plan) {
            return;
        }

        if try_lower_namespace_member_expr(expr, &self.ast, self.adapter, self.plan) {
            return;
        }

        if let Expression::Identifier(id) = expr {
            if is_state_ref(id, self.scoping, self.state_symbols, self.state_names) {
                let name = id.name.as_str().to_string();
                *expr = self.ast.call_expr(self.ast.ident_expr(&name), OxcVec::new_in(self.ast.allocator));
                return;
            }
        }

        walk_mut::walk_expression(self, expr);
    }

    fn visit_jsx_attribute(&mut self, attr: &mut JSXAttribute<'a>) {
        map_jsx_attribute(attr, &self.ast, self.adapter);
        walk_mut::walk_jsx_attribute(self, attr);
    }

    fn visit_jsx_opening_element(&mut self, elem: &mut JSXOpeningElement<'a>) {
        map_jsx_tag(&mut elem.name, &self.ast, self.adapter, self.plan);
        walk_mut::walk_jsx_opening_element(self, elem);
    }

    fn visit_jsx_closing_element(&mut self, elem: &mut JSXClosingElement<'a>) {
        map_jsx_tag(&mut elem.name, &self.ast, self.adapter, self.plan);
        walk_mut::walk_jsx_closing_element(self, elem);
    }
}

/// Compiles a React/shadcn TSX source string into idiomatic Vela TSX using `oxc_parser`,
/// `oxc_semantic`, and `oxc_codegen`.
pub fn compile_react_to_vela(
    source_text: &str,
    _filename: &str,
    adapter_json: &str,
    runtime_import_override: Option<&str>,
) -> Result<CompileOutput, String> {
    let adapter: AdapterSchema =
        serde_json::from_str(adapter_json).map_err(|e| format!("Invalid AdapterSchema JSON: {e}"))?;
    let runtime_import = runtime_import_override.unwrap_or(&adapter.runtime_package);

    let allocator = Allocator::default();
    let parsed = Parser::new(&allocator, source_text, SourceType::tsx()).parse();
    if !parsed.errors.is_empty() {
        return Err(parsed.errors.iter().map(|e| e.to_string()).collect::<Vec<_>>().join("; "));
    }

    let mut program = parsed.program;
    let scoping = SemanticBuilder::new().build(&program).semantic.into_scoping();

    let mut plan = RewritePlan::new(collect_local_decls(&program));
    collect_imports(&program, &adapter, &mut plan);
    let (state_symbols, state_names, setter_to_state) = scan_state_hooks(&program);

    let mut transformer = VelaTransformer {
        ast: AstHelper { allocator: &allocator },
        adapter: &adapter,
        runtime_import,
        plan: &mut plan,
        state_symbols: &state_symbols,
        state_names: &state_names,
        setter_to_state: &setter_to_state,
        scoping: &scoping,
    };
    transformer.visit_program(&mut program);

    let body = Codegen::new().build(&program).code;
    let body_trimmed = body.trim();
    let header = build_import_header(&plan, runtime_import);
    let final_code = if header.is_empty() {
        format!("{body_trimmed}\n")
    } else {
        format!("{header}\n\n{body_trimmed}\n")
    };

    Ok(CompileOutput {
        code: final_code,
        diagnostics: plan.diagnostics,
        converted_hooks: plan.converted_hooks.into_iter().collect(),
        rewritten_imports: plan.rewritten_specifiers.into_iter().collect(),
    })
}
