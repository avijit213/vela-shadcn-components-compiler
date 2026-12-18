pub mod schema;
pub mod types;

use std::cell::Cell;
use std::collections::{BTreeSet, HashMap, HashSet};

use oxc_allocator::{Allocator, Box as OxcBox, CloneIn, Vec as OxcVec};
use oxc_ast::ast::*;
use oxc_ast_visit::{VisitMut, walk_mut};
use oxc_codegen::Codegen;
use oxc_parser::Parser;
use oxc_semantic::{NodeId, SemanticBuilder, SymbolId};
use oxc_span::{SPAN, SourceType};

use crate::schema::{AdapterSchema, resolve_namespace_member};
use crate::types::{CompileDiagnostic, CompileOutput};

struct RewritePlan {
    vela_imports: BTreeSet<String>,
    vela_type_imports: BTreeSet<String>,
    vela_ui_imports: BTreeSet<String>,
    runtime_imports: BTreeSet<String>,
    runtime_type_imports: BTreeSet<String>,
    rewritten_specifiers: HashSet<String>,
    diagnostics: Vec<CompileDiagnostic>,
    lucide_renames: HashMap<String, String>,
    radix_aliases: HashMap<String, String>,
    converted_hooks: BTreeSet<String>,
}

impl RewritePlan {
    fn new() -> Self {
        Self {
            vela_imports: BTreeSet::new(),
            vela_type_imports: BTreeSet::new(),
            vela_ui_imports: BTreeSet::new(),
            runtime_imports: BTreeSet::new(),
            runtime_type_imports: BTreeSet::new(),
            rewritten_specifiers: HashSet::new(),
            diagnostics: Vec::new(),
            lucide_renames: HashMap::new(),
            radix_aliases: HashMap::new(),
            converted_hooks: BTreeSet::new(),
        }
    }
}

fn is_namespace_pkg(spec: &str, adapter: &AdapterSchema) -> bool {
    adapter.imports.namespace_packages.contains_key(spec)
        || adapter
            .imports
            .namespace_prefixes
            .iter()
            .any(|p| spec.starts_with(p))
}

fn collect_imports(program: &Program<'_>, adapter: &AdapterSchema, plan: &mut RewritePlan) {
    for stmt in &program.body {
        let Statement::ImportDeclaration(import_decl) = stmt else {
            continue;
        };
        let spec = import_decl.source.value.as_str();
        let mut named: Vec<(String, Option<String>)> = Vec::new();
        let mut ns_alias: Option<String> = None;

        if let Some(specifiers) = &import_decl.specifiers {
            for s in specifiers {
                match s {
                    ImportDeclarationSpecifier::ImportSpecifier(sp) => {
                        let orig = sp.imported.name().as_str().to_string();
                        let local = sp.local.name.as_str().to_string();
                        named.push((orig, if local != sp.imported.name().as_str() { Some(local) } else { None }));
                    }
                    ImportDeclarationSpecifier::ImportNamespaceSpecifier(ns) => {
                        ns_alias = Some(ns.local.name.as_str().to_string());
                    }
                    ImportDeclarationSpecifier::ImportDefaultSpecifier(_) => {}
                }
            }
        }

        if spec == adapter.imports.react_package {
            plan.rewritten_specifiers.insert(spec.to_string());
            for (name, _) in &named {
                match name.as_str() {
                    "useState" => {
                        plan.vela_imports.insert(adapter.hooks.state.clone());
                    }
                    "useMemo" => {
                        plan.vela_imports.insert(adapter.hooks.memo.clone());
                    }
                    "useEffect" | "useLayoutEffect" => {
                        plan.vela_imports.insert(adapter.hooks.effect.clone());
                        plan.vela_imports.insert(adapter.hooks.mount.clone());
                    }
                    "createContext" => {
                        plan.vela_imports.insert(adapter.hooks.context_create.clone());
                    }
                    "useContext" => {
                        plan.vela_imports.insert(adapter.hooks.context_read.clone());
                    }
                    "useId" => {
                        plan.vela_ui_imports.insert(adapter.hooks.stable_id.clone());
                    }
                    "useReducer" | "useTransition" | "useDeferredValue" | "Children" | "cloneElement" | "Fragment" => {
                        plan.runtime_imports.insert(name.clone());
                    }
                    "ReactNode" => {
                        plan.vela_type_imports.insert(adapter.types.react_node_target.clone());
                    }
                    n if adapter.types.component_props_names.iter().any(|c| c == n) => {
                        plan.runtime_type_imports.insert("ComponentProps".to_string());
                    }
                    _ => {}
                }
            }
            continue;
        }

        if is_namespace_pkg(spec, adapter) {
            plan.rewritten_specifiers.insert(spec.to_string());
            let pkg_mapping = adapter.imports.namespace_packages.get(spec);
            if let Some(ns) = ns_alias {
                plan.radix_aliases.insert(ns, spec.to_string());
            }
            for (orig, alias) in &named {
                if let Some(local) = alias {
                    if adapter.imports.namespace_packages.contains_key(spec) {
                        plan.radix_aliases.insert(local.clone(), spec.to_string());
                    }
                }
                if orig == "Root" {
                    if let Some(m) = pkg_mapping {
                        plan.runtime_imports.insert(m.prefix.clone());
                    }
                } else if orig == "Slot" {
                    plan.runtime_imports.insert(adapter.jsx.polymorphic.slot.clone());
                } else {
                    plan.runtime_imports.insert(orig.clone());
                }
            }
            continue;
        }

        if let Some(icon_map) = adapter.imports.icon_packages.get(spec) {
            plan.rewritten_specifiers.insert(spec.to_string());
            for (orig, _) in &named {
                if let Some(mapped) = icon_map.map.get(orig) {
                    plan.runtime_imports.insert(mapped.clone());
                    plan.lucide_renames.insert(orig.clone(), mapped.clone());
                } else {
                    plan.diagnostics.push(CompileDiagnostic {
                        level: "warning",
                        code: "SHADCN_W001",
                        message: format!(
                            "Unmapped icon \"{orig}\" from \"{spec}\" mapped to {} fallback.",
                            icon_map.fallback
                        ),
                    });
                    plan.runtime_imports.insert(icon_map.fallback.clone());
                    plan.lucide_renames.insert(orig.clone(), icon_map.fallback.clone());
                }
            }
            continue;
        }

        if adapter.imports.utils_specifiers.iter().any(|u| u == spec) || spec.ends_with(&adapter.imports.utils_suffix) {
            plan.rewritten_specifiers.insert(spec.to_string());
            for (orig, _) in &named {
                if orig == "cn" {
                    plan.runtime_imports.insert("cn".to_string());
                }
            }
            continue;
        }

        if spec == "react-dom" {
            plan.rewritten_specifiers.insert(spec.to_string());
            let mut has_unsupported = false;
            for (orig, _) in &named {
                if orig == "createPortal" {
                    plan.runtime_imports.insert("createPortal".to_string());
                } else {
                    has_unsupported = true;
                }
            }
            if has_unsupported {
                plan.diagnostics.push(CompileDiagnostic {
                    level: "error",
                    code: "SHADCN_E001",
                    message: format!(
                        "Unsupported React DOM import \"{spec}\" — use Vela's <Portal> or DOM primitives instead."
                    ),
                });
            }
            continue;
        }

        if spec == "@radix-ui/react-use-controllable-state" {
            plan.rewritten_specifiers.insert(spec.to_string());
            plan.runtime_imports.insert("useControllableState".to_string());
            continue;
        }

        if adapter.imports.unsupported_packages.iter().any(|p| spec.starts_with(p)) {
            plan.rewritten_specifiers.insert(spec.to_string());
            plan.diagnostics.push(CompileDiagnostic {
                level: "error",
                code: "SHADCN_E001",
                message: format!(
                    "Unsupported React DOM import \"{spec}\" — use Vela's <Portal> or DOM primitives instead."
                ),
            });
        }
    }
}

fn callee_hook_name<'a>(expr: &'a Expression<'a>) -> Option<&'a str> {
    match expr {
        Expression::Identifier(id) => Some(id.name.as_str()),
        Expression::StaticMemberExpression(mem) => {
            if let Expression::Identifier(obj) = &mem.object {
                if obj.name == "React" {
                    return Some(mem.property.name.as_str());
                }
            }
            None
        }
        _ => None,
    }
}

fn scan_state_hooks(
    program: &Program<'_>,
) -> (HashSet<SymbolId>, HashMap<String, String>, HashMap<String, String>) {
    let mut state_symbols = HashSet::new();
    let mut state_names = HashMap::new();
    let mut setter_to_state = HashMap::new();

    for stmt in &program.body {
        scan_stmt_for_hooks(stmt, &mut state_symbols, &mut state_names, &mut setter_to_state);
    }
    (state_symbols, state_names, setter_to_state)
}

fn scan_stmt_for_hooks(
    stmt: &Statement<'_>,
    state_symbols: &mut HashSet<SymbolId>,
    state_names: &mut HashMap<String, String>,
    setter_to_state: &mut HashMap<String, String>,
) {
    match stmt {
        Statement::VariableDeclaration(decl) => {
            for d in &decl.declarations {
                if let BindingPattern::ArrayPattern(arr) = &d.id {
                    if let Some(Expression::CallExpression(call)) = &d.init {
                        let hook_name = callee_hook_name(&call.callee);
                        if hook_name == Some("useState") && arr.elements.len() >= 2 {
                            if let (
                                Some(BindingPattern::BindingIdentifier(first)),
                                Some(BindingPattern::BindingIdentifier(second)),
                            ) = (&arr.elements[0], &arr.elements[1])
                            {
                                if let Some(sym_id) = first.symbol_id.get() {
                                    state_symbols.insert(sym_id);
                                }
                                let g = first.name.as_str().to_string();
                                let s = second.name.as_str().to_string();
                                state_names.insert(g.clone(), s.clone());
                                setter_to_state.insert(s, g);
                            }
                        } else if (hook_name == Some("useReducer") || hook_name == Some("useControllableState"))
                            && !arr.elements.is_empty()
                        {
                            if let Some(BindingPattern::BindingIdentifier(first)) = &arr.elements[0] {
                                if let Some(sym_id) = first.symbol_id.get() {
                                    state_symbols.insert(sym_id);
                                }
                                let g = first.name.as_str().to_string();
                                state_names.entry(g).or_default();
                            }
                        }
                    }
                }
            }
        }
        Statement::FunctionDeclaration(f) => {
            if let Some(body) = &f.body {
                for s in &body.statements {
                    scan_stmt_for_hooks(s, state_symbols, state_names, setter_to_state);
                }
            }
        }
        Statement::ExportNamedDeclaration(exp) => {
            if let Some(Declaration::FunctionDeclaration(f)) = &exp.declaration {
                if let Some(body) = &f.body {
                    for s in &body.statements {
                        scan_stmt_for_hooks(s, state_symbols, state_names, setter_to_state);
                    }
                }
            } else if let Some(Declaration::VariableDeclaration(decl)) = &exp.declaration {
                for d in &decl.declarations {
                    scan_expr_for_hooks(d.init.as_ref(), state_symbols, state_names, setter_to_state);
                }
            }
        }
        Statement::ExportDefaultDeclaration(exp) => {
            if let ExportDefaultDeclarationKind::FunctionDeclaration(f) = &exp.declaration {
                if let Some(body) = &f.body {
                    for s in &body.statements {
                        scan_stmt_for_hooks(s, state_symbols, state_names, setter_to_state);
                    }
                }
            }
        }
        Statement::BlockStatement(b) => {
            for s in &b.body {
                scan_stmt_for_hooks(s, state_symbols, state_names, setter_to_state);
            }
        }
        _ => {}
    }
}

fn scan_expr_for_hooks(
    expr: Option<&Expression<'_>>,
    state_symbols: &mut HashSet<SymbolId>,
    state_names: &mut HashMap<String, String>,
    setter_to_state: &mut HashMap<String, String>,
) {
    let Some(expr) = expr else { return };
    match expr {
        Expression::ArrowFunctionExpression(arrow) => {
            for s in &arrow.body.statements {
                scan_stmt_for_hooks(s, state_symbols, state_names, setter_to_state);
            }
        }
        Expression::FunctionExpression(f) => {
            if let Some(body) = &f.body {
                for s in &body.statements {
                    scan_stmt_for_hooks(s, state_symbols, state_names, setter_to_state);
                }
            }
        }
        Expression::CallExpression(call) => {
            for arg in &call.arguments {
                if let Some(e) = arg.as_expression() {
                    scan_expr_for_hooks(Some(e), state_symbols, state_names, setter_to_state);
                }
            }
        }
        _ => {}
    }
}

struct VelaTransformer<'a, 'b> {
    allocator: &'a Allocator,
    adapter: &'b AdapterSchema,
    runtime_import: &'b str,
    plan: &'b mut RewritePlan,
    state_symbols: &'b HashSet<SymbolId>,
    state_names: &'b HashMap<String, String>,
    setter_to_state: &'b HashMap<String, String>,
    scoping: &'b oxc_semantic::Scoping,
}

impl<'a, 'b> VelaTransformer<'a, 'b> {
    fn ident(&self, name: &str) -> IdentifierReference<'a> {
        IdentifierReference {
            node_id: Cell::new(NodeId::DUMMY),
            span: SPAN,
            name: self.allocator.alloc_str(name).into(),
            reference_id: Default::default(),
        }
    }

    fn ident_expr(&self, name: &str) -> Expression<'a> {
        Expression::Identifier(OxcBox::new_in(self.ident(name), self.allocator))
    }

    fn call_expr(&self, callee: Expression<'a>, args: OxcVec<'a, Argument<'a>>) -> Expression<'a> {
        Expression::CallExpression(OxcBox::new_in(
            CallExpression {
                node_id: Cell::new(NodeId::DUMMY),
                span: SPAN,
                callee,
                type_arguments: None,
                arguments: args,
                optional: false,
                pure: false,
            },
            self.allocator,
        ))
    }

    fn type_ident(&self, name: &str) -> TSTypeName<'a> {
        TSTypeName::IdentifierReference(OxcBox::new_in(self.ident(name), self.allocator))
    }

    fn is_state_ref(&self, id: &IdentifierReference<'a>) -> bool {
        if let Some(ref_id) = id.reference_id.get() {
            if let Some(sym_id) = self.scoping.get_reference(ref_id).symbol_id() {
                return self.state_symbols.contains(&sym_id);
            }
        }
        self.state_names.contains_key(id.name.as_str())
    }

    fn map_jsx_tag(&mut self, tag: &mut JSXElementName<'a>) {
        match tag {
            JSXElementName::Identifier(id) => {
                if let Some(renamed) = self.plan.lucide_renames.get(id.name.as_str()) {
                    id.name = self.allocator.alloc_str(renamed).into();
                }
            }
            JSXElementName::IdentifierReference(id) => {
                if let Some(renamed) = self.plan.lucide_renames.get(id.name.as_str()) {
                    id.name = self.allocator.alloc_str(renamed).into();
                }
            }
            JSXElementName::MemberExpression(mem) => {
                if let JSXMemberExpressionObject::IdentifierReference(obj) = &mem.object {
                    if obj.name.as_str() == "React" && mem.property.name.as_str() == "Fragment" {
                        self.plan.runtime_imports.insert("Fragment".to_string());
                        *tag = JSXElementName::IdentifierReference(OxcBox::new_in(
                            self.ident("Fragment"),
                            self.allocator,
                        ));
                        return;
                    }
                    if let Some(spec) = self.plan.radix_aliases.get(obj.name.as_str()).cloned() {
                        let prop = mem.property.name.as_str();
                        let (sym, is_intrinsic) =
                            resolve_namespace_member(self.adapter.imports.namespace_packages.get(&spec), prop);
                        if !is_intrinsic {
                            self.plan.runtime_imports.insert(sym.clone());
                        }
                        if is_intrinsic {
                            *tag = JSXElementName::Identifier(OxcBox::new_in(
                                JSXIdentifier {
                                    node_id: Cell::new(NodeId::DUMMY),
                                    span: SPAN,
                                    name: self.allocator.alloc_str(&sym).into(),
                                },
                                self.allocator,
                            ));
                        } else {
                            *tag = JSXElementName::IdentifierReference(OxcBox::new_in(
                                self.ident(&sym),
                                self.allocator,
                            ));
                        }
                    }
                }
            }
            _ => {}
        }
    }

    fn lower_ts_type_name(&self, type_name: &TSTypeName<'a>) -> Option<String> {
        match type_name {
            TSTypeName::IdentifierReference(id) => Some(id.name.as_str().to_string()),
            TSTypeName::QualifiedName(q) => Some(q.right.name.as_str().to_string()),
            TSTypeName::ThisExpression(_) => None,
        }
    }

    fn try_lower_component_props_type(
        &mut self,
        type_name: &TSTypeName<'a>,
        type_args: Option<&OxcBox<'a, TSTypeParameterInstantiation<'a>>>,
    ) -> Option<TSType<'a>> {
        let name = self.lower_ts_type_name(type_name)?;
        if name == "ReactNode" {
            self.plan.vela_type_imports.insert(self.adapter.types.react_node_target.clone());
            return Some(TSType::TSTypeReference(OxcBox::new_in(
                TSTypeReference {
                    node_id: Cell::new(NodeId::DUMMY),
                    span: SPAN,
                    type_name: self.type_ident(&self.adapter.types.react_node_target),
                    type_arguments: None,
                },
                self.allocator,
            )));
        }
        if name == "ElementRef" {
            return Some(TSType::TSTypeReference(OxcBox::new_in(
                TSTypeReference {
                    node_id: Cell::new(NodeId::DUMMY),
                    span: SPAN,
                    type_name: self.type_ident(&self.adapter.types.element_ref_target),
                    type_arguments: None,
                },
                self.allocator,
            )));
        }
        if let Some(tag) = self.adapter.types.html_attributes.get(&name) {
            self.plan.runtime_type_imports.insert("ComponentProps".to_string());
            let mut params = OxcVec::new_in(self.allocator);
            params.push(TSType::TSLiteralType(OxcBox::new_in(
                TSLiteralType {
                    node_id: Cell::new(NodeId::DUMMY),
                    span: SPAN,
                    literal: TSLiteral::StringLiteral(OxcBox::new_in(
                        StringLiteral {
                            node_id: Cell::new(NodeId::DUMMY),
                            span: SPAN,
                            value: self.allocator.alloc_str(tag).into(),
                            raw: None,
                            lone_surrogates: false,
                        },
                        self.allocator,
                    )),
                },
                self.allocator,
            )));
            return Some(TSType::TSTypeReference(OxcBox::new_in(
                TSTypeReference {
                    node_id: Cell::new(NodeId::DUMMY),
                    span: SPAN,
                    type_name: self.type_ident("ComponentProps"),
                    type_arguments: Some(OxcBox::new_in(
                        TSTypeParameterInstantiation {
                            node_id: Cell::new(NodeId::DUMMY),
                            span: SPAN,
                            params,
                        },
                        self.allocator,
                    )),
                },
                self.allocator,
            )));
        }
        if self.adapter.types.component_props_names.iter().any(|c| c == &name) {
            if let Some(args) = type_args {
                if args.params.len() == 1 {
                    if let TSType::TSLiteralType(_) = &args.params[0] {
                        self.plan.runtime_type_imports.insert("ComponentProps".to_string());
                        let mut params = OxcVec::new_in(self.allocator);
                        params.push(args.params[0].clone_in(self.allocator));
                        return Some(TSType::TSTypeReference(OxcBox::new_in(
                            TSTypeReference {
                                node_id: Cell::new(NodeId::DUMMY),
                                span: SPAN,
                                type_name: self.type_ident("ComponentProps"),
                                type_arguments: Some(OxcBox::new_in(
                                    TSTypeParameterInstantiation {
                                        node_id: Cell::new(NodeId::DUMMY),
                                        span: SPAN,
                                        params,
                                    },
                                    self.allocator,
                                )),
                            },
                            self.allocator,
                        )));
                    }
                }
            }
            self.plan.runtime_type_imports.insert("AnyComponentProps".to_string());
            return Some(TSType::TSTypeReference(OxcBox::new_in(
                TSTypeReference {
                    node_id: Cell::new(NodeId::DUMMY),
                    span: SPAN,
                    type_name: self.type_ident("AnyComponentProps"),
                    type_arguments: None,
                },
                self.allocator,
            )));
        }
        None
    }
}

impl<'a, 'b> VisitMut<'a> for VelaTransformer<'a, 'b> {
    fn visit_program(&mut self, program: &mut Program<'a>) {
        // Drop "use client" / "use server" directives
        program.directives.retain(|d| {
            let v = d.directive.as_str();
            v != "use client" && v != "use server"
        });

        // Drop rewritten imports and directive-like string expression statements
        let mut kept: OxcVec<'a, Statement<'a>> = OxcVec::new_in(self.allocator);
        for stmt in program.body.drain(..) {
            match &stmt {
                Statement::ExpressionStatement(es) => {
                    if let Expression::StringLiteral(sl) = &es.expression {
                        if sl.value == "use client" || sl.value == "use server" {
                            continue;
                        }
                    }
                    kept.push(stmt);
                }
                Statement::ImportDeclaration(imp) => {
                    if self.plan.rewritten_specifiers.contains(imp.source.value.as_str()) {
                        continue;
                    }
                    kept.push(stmt);
                }
                _ => kept.push(stmt),
            }
        }
        program.body = kept;
        walk_mut::walk_program(self, program);
    }

    fn visit_export_named_declaration(&mut self, decl: &mut ExportNamedDeclaration<'a>) {
        if let Some(src) = &mut decl.source {
            let s = src.value.as_str();
            if is_namespace_pkg(s, self.adapter) || self.adapter.imports.icon_packages.contains_key(s) {
                self.plan.rewritten_specifiers.insert(s.to_string());
                src.value = self.allocator.alloc_str(self.runtime_import).into();
                src.raw = None;
            }
        }
        walk_mut::walk_export_named_declaration(self, decl);
    }

    fn visit_variable_declarator(&mut self, decl: &mut VariableDeclarator<'a>) {
        if let BindingPattern::ArrayPattern(arr) = &decl.id {
            if let Some(Expression::CallExpression(call)) = &mut decl.init {
                if callee_hook_name(&call.callee) == Some("useState") && arr.elements.len() >= 2 {
                    if let Some(BindingPattern::BindingIdentifier(first)) = &arr.elements[0] {
                        self.plan.converted_hooks.insert("useState->signal".to_string());
                        self.plan.vela_imports.insert(self.adapter.hooks.state.clone());
                        let mut args = OxcVec::new_in(self.allocator);
                        for a in &call.arguments {
                            args.push(a.clone_in(self.allocator));
                        }
                        for a in &mut args {
                            self.visit_argument(a);
                        }
                        let next_init = self.call_expr(self.ident_expr(&self.adapter.hooks.state), args);
                        decl.id = BindingPattern::BindingIdentifier(first.clone_in(self.allocator));
                        decl.init = Some(next_init);
                        return;
                    }
                }
            }
        }
        walk_mut::walk_variable_declarator(self, decl);
    }

    fn visit_ts_interface_heritage(&mut self, heritage: &mut TSInterfaceHeritage<'a>) {
        let name = match &heritage.expression {
            Expression::Identifier(id) => Some(id.name.as_str().to_string()),
            Expression::StaticMemberExpression(m) => Some(m.property.name.as_str().to_string()),
            _ => None,
        };
        if let Some(name) = name {
            if let Some(tag) = self.adapter.types.html_attributes.get(&name) {
                self.plan.runtime_type_imports.insert("ComponentProps".to_string());
                heritage.expression = self.ident_expr("ComponentProps");
                let mut params = OxcVec::new_in(self.allocator);
                params.push(TSType::TSLiteralType(OxcBox::new_in(
                    TSLiteralType {
                        node_id: Cell::new(NodeId::DUMMY),
                        span: SPAN,
                        literal: TSLiteral::StringLiteral(OxcBox::new_in(
                            StringLiteral {
                                node_id: Cell::new(NodeId::DUMMY),
                                span: SPAN,
                                value: self.allocator.alloc_str(tag).into(),
                                raw: None,
                                lone_surrogates: false,
                            },
                            self.allocator,
                        )),
                    },
                    self.allocator,
                )));
                heritage.type_arguments = Some(OxcBox::new_in(
                    TSTypeParameterInstantiation {
                        node_id: Cell::new(NodeId::DUMMY),
                        span: SPAN,
                        params,
                    },
                    self.allocator,
                ));
                return;
            }
            if self.adapter.types.component_props_names.iter().any(|c| c == &name) {
                if let Some(args) = &heritage.type_arguments {
                    if args.params.len() == 1 {
                        if let TSType::TSLiteralType(_) = &args.params[0] {
                            self.plan.runtime_type_imports.insert("ComponentProps".to_string());
                            heritage.expression = self.ident_expr("ComponentProps");
                            return;
                        }
                    }
                }
            }
        }
        walk_mut::walk_ts_interface_heritage(self, heritage);
    }

    fn visit_ts_type(&mut self, ty: &mut TSType<'a>) {
        if let TSType::TSTypeReference(tr) = ty {
            if let Some(lowered) = self.try_lower_component_props_type(&tr.type_name, tr.type_arguments.as_ref()) {
                *ty = lowered;
                return;
            }
        }
        walk_mut::walk_ts_type(self, ty);
    }

    fn visit_object_property(&mut self, prop: &mut ObjectProperty<'a>) {
        if prop.shorthand {
            if let Expression::Identifier(id) = &prop.value {
                if self.is_state_ref(id) {
                    prop.shorthand = false;
                    let name = id.name.as_str().to_string();
                    prop.value = self.call_expr(self.ident_expr(&name), OxcVec::new_in(self.allocator));
                    return;
                }
            }
        }
        walk_mut::walk_object_property(self, prop);
    }

    fn visit_expression(&mut self, expr: &mut Expression<'a>) {
        // 1. Lower `asChild ? Slot : "button"` -> `asChild ? Slot : Primitive.button`
        if let Expression::ConditionalExpression(cond) = expr {
            if let Expression::Identifier(wt) = &cond.consequent {
                if wt.name == self.adapter.jsx.polymorphic.slot.as_str() {
                    if let Expression::StringLiteral(wf) = &cond.alternate {
                        let tag_name = wf.value.as_str().to_string();
                        self.plan
                            .runtime_imports
                            .insert(self.adapter.jsx.polymorphic.intrinsic_wrapper.clone());
                        cond.alternate = Expression::StaticMemberExpression(OxcBox::new_in(
                            StaticMemberExpression {
                                node_id: Cell::new(NodeId::DUMMY),
                                span: SPAN,
                                object: self.ident_expr(&self.adapter.jsx.polymorphic.intrinsic_wrapper),
                                property: IdentifierName {
                                    node_id: Cell::new(NodeId::DUMMY),
                                    span: SPAN,
                                    name: self.allocator.alloc_str(&tag_name).into(),
                                },
                                optional: false,
                            },
                            self.allocator,
                        ));
                    }
                }
            }
        }

        // 2. Unwrap `React.forwardRef` / `React.memo` and lower React hooks / setters
        if let Expression::CallExpression(call) = expr {
            let hook_opt = callee_hook_name(&call.callee).map(str::to_string);
            if let Some(hook_name) = hook_opt {
                if hook_name == "forwardRef" || hook_name == "memo" {
                    let forward_ref_props_ty = if hook_name == "forwardRef" {
                        call.type_arguments
                            .as_ref()
                            .and_then(|targs| targs.params.get(1))
                            .map(|p| p.clone_in(self.allocator))
                    } else {
                        None
                    };
                    if let Some(arg0) = call.arguments.first_mut() {
                        if let Some(inner) = arg0.as_expression_mut() {
                            match inner {
                                Expression::ArrowFunctionExpression(arrow) => {
                                    if arrow.params.items.len() > 1 {
                                        arrow.params.items.truncate(1);
                                    }
                                    if let Some(mut cloned_ty) = forward_ref_props_ty {
                                        if let Some(first_param) = arrow.params.items.first_mut() {
                                            if first_param.type_annotation.is_none() {
                                                self.visit_ts_type(&mut cloned_ty);
                                                first_param.type_annotation = Some(OxcBox::new_in(
                                                    TSTypeAnnotation {
                                                        node_id: Cell::new(NodeId::DUMMY),
                                                        span: SPAN,
                                                        type_annotation: cloned_ty,
                                                    },
                                                    self.allocator,
                                                ));
                                            }
                                        }
                                    }
                                    let mut moved = inner.clone_in(self.allocator);
                                    self.visit_expression(&mut moved);
                                    *expr = moved;
                                    return;
                                }
                                Expression::FunctionExpression(func) => {
                                    if func.params.items.len() > 1 {
                                        func.params.items.truncate(1);
                                    }
                                    let mut moved = inner.clone_in(self.allocator);
                                    self.visit_expression(&mut moved);
                                    *expr = moved;
                                    return;
                                }
                                _ => {}
                            }
                        }
                    }
                }

                if let Some(state_name) = self.setter_to_state.get(&hook_name).cloned() {
                    let mut args = OxcVec::new_in(self.allocator);
                    for a in &call.arguments {
                        args.push(a.clone_in(self.allocator));
                    }
                    for a in &mut args {
                        self.visit_argument(a);
                    }
                    let set_callee = Expression::StaticMemberExpression(OxcBox::new_in(
                        StaticMemberExpression {
                            node_id: Cell::new(NodeId::DUMMY),
                            span: SPAN,
                            object: self.ident_expr(&state_name),
                            property: IdentifierName {
                                node_id: Cell::new(NodeId::DUMMY),
                                span: SPAN,
                                name: self.allocator.alloc_str("set").into(),
                            },
                            optional: false,
                        },
                        self.allocator,
                    ));
                    *expr = self.call_expr(set_callee, args);
                    return;
                }

                if hook_name == "useMemo" && !call.arguments.is_empty() {
                    self.plan.converted_hooks.insert("useMemo->computed".to_string());
                    self.plan.vela_imports.insert(self.adapter.hooks.memo.clone());
                    let mut args = OxcVec::new_in(self.allocator);
                    let mut a0 = call.arguments[0].clone_in(self.allocator);
                    self.visit_argument(&mut a0);
                    args.push(a0);
                    *expr = self.call_expr(self.ident_expr(&self.adapter.hooks.memo), args);
                    return;
                }

                if (hook_name == "useEffect" || hook_name == "useLayoutEffect") && !call.arguments.is_empty() {
                    let is_empty_deps = matches!(
                        call.arguments.get(1).and_then(|a| a.as_expression()),
                        Some(Expression::ArrayExpression(arr)) if arr.elements.is_empty()
                    );
                    let target = if is_empty_deps {
                        self.plan.converted_hooks.insert(format!("{hook_name}->onMount"));
                        &self.adapter.hooks.mount
                    } else {
                        self.plan.converted_hooks.insert(format!("{hook_name}->effect"));
                        &self.adapter.hooks.effect
                    };
                    self.plan.vela_imports.insert(target.clone());
                    let mut args = OxcVec::new_in(self.allocator);
                    let mut a0 = call.arguments[0].clone_in(self.allocator);
                    self.visit_argument(&mut a0);
                    args.push(a0);
                    *expr = self.call_expr(self.ident_expr(target), args);
                    return;
                }

                if hook_name == "useCallback" && !call.arguments.is_empty() {
                    self.plan.converted_hooks.insert("useCallback->identity".to_string());
                    if let Some(arg0) = call.arguments[0].as_expression() {
                        let mut moved = arg0.clone_in(self.allocator);
                        self.visit_expression(&mut moved);
                        *expr = moved;
                        return;
                    }
                }

                if hook_name == "useRef" {
                    self.plan.converted_hooks.insert("useRef->refObject".to_string());
                    let mut init_expr = call
                        .arguments
                        .first()
                        .and_then(|a| a.as_expression())
                        .map(|e| e.clone_in(self.allocator))
                        .unwrap_or_else(|| self.ident_expr("undefined"));
                    self.visit_expression(&mut init_expr);
                    let mut props = OxcVec::new_in(self.allocator);
                    props.push(ObjectPropertyKind::ObjectProperty(OxcBox::new_in(
                        ObjectProperty {
                            node_id: Cell::new(NodeId::DUMMY),
                            span: SPAN,
                            kind: PropertyKind::Init,
                            key: PropertyKey::StaticIdentifier(OxcBox::new_in(
                                IdentifierName {
                                    node_id: Cell::new(NodeId::DUMMY),
                                    span: SPAN,
                                    name: self.allocator.alloc_str("current").into(),
                                },
                                self.allocator,
                            )),
                            value: init_expr,
                            method: false,
                            shorthand: false,
                            computed: false,
                        },
                        self.allocator,
                    )));
                    *expr = Expression::ObjectExpression(OxcBox::new_in(
                        ObjectExpression {
                            node_id: Cell::new(NodeId::DUMMY),
                            span: SPAN,
                            properties: props,
                        },
                        self.allocator,
                    ));
                    return;
                }

                if hook_name == "useId" {
                    self.plan.converted_hooks.insert("useId->useStableId".to_string());
                    self.plan.vela_ui_imports.insert(self.adapter.hooks.stable_id.clone());
                    *expr = self.call_expr(
                        self.ident_expr(&self.adapter.hooks.stable_id),
                        OxcVec::new_in(self.allocator),
                    );
                    return;
                }

                if matches!(
                    hook_name.as_str(),
                    "useReducer" | "useTransition" | "useDeferredValue" | "useControllableState" | "cloneElement" | "createPortal"
                ) {
                    let runtime_fn = hook_name.clone();
                    self.plan.runtime_imports.insert(runtime_fn.clone());
                    self.plan
                        .converted_hooks
                        .insert(format!("{hook_name}->runtimeShim"));
                    let mut args = OxcVec::new_in(self.allocator);
                    for a in &call.arguments {
                        args.push(a.clone_in(self.allocator));
                    }
                    for a in &mut args {
                        self.visit_argument(a);
                    }
                    *expr = self.call_expr(self.ident_expr(&runtime_fn), args);
                    return;
                }
            }
        }

        // 2b. Lower `React.Children.<method>` -> `Children.<method>`
        if let Expression::StaticMemberExpression(mem) = expr {
            if let Expression::StaticMemberExpression(inner) = &mem.object {
                if let Expression::Identifier(react_id) = &inner.object {
                    if react_id.name.as_str() == "React" && inner.property.name.as_str() == "Children" {
                        self.plan.runtime_imports.insert("Children".to_string());
                        let prop_name = mem.property.name.as_str().to_string();
                        *expr = Expression::StaticMemberExpression(OxcBox::new_in(
                            StaticMemberExpression {
                                node_id: Cell::new(NodeId::DUMMY),
                                span: SPAN,
                                object: self.ident_expr("Children"),
                                property: IdentifierName {
                                    node_id: Cell::new(NodeId::DUMMY),
                                    span: SPAN,
                                    name: self.allocator.alloc_str(&prop_name).into(),
                                },
                                optional: mem.optional,
                            },
                            self.allocator,
                        ));
                        return;
                    }
                }
            }
        }

        // 3. Rewrite `<RadixAlias>.<Member>` value references
        if let Expression::StaticMemberExpression(mem) = expr {
            if let Expression::Identifier(obj) = &mem.object {
                if let Some(spec) = self.plan.radix_aliases.get(obj.name.as_str()).cloned() {
                    let (sym, is_intrinsic) = resolve_namespace_member(
                        self.adapter.imports.namespace_packages.get(&spec),
                        mem.property.name.as_str(),
                    );
                    if !is_intrinsic {
                        self.plan.runtime_imports.insert(sym.clone());
                    }
                    *expr = self.ident_expr(&sym);
                    return;
                }
            }
        }

        // 4. Rewrite state variable reads `count` -> `count()` using oxc_semantic SymbolId
        if let Expression::Identifier(id) = expr {
            if self.is_state_ref(id) {
                let name = id.name.as_str().to_string();
                *expr = self.call_expr(self.ident_expr(&name), OxcVec::new_in(self.allocator));
                return;
            }
        }

        walk_mut::walk_expression(self, expr);
    }

    fn visit_jsx_attribute(&mut self, attr: &mut JSXAttribute<'a>) {
        if let JSXAttributeName::Identifier(id) = &mut attr.name {
            if let Some(renamed) = self.adapter.jsx.attributes.get(id.name.as_str()) {
                id.name = self.allocator.alloc_str(renamed).into();
            }
        }
        walk_mut::walk_jsx_attribute(self, attr);
    }

    fn visit_jsx_opening_element(&mut self, elem: &mut JSXOpeningElement<'a>) {
        self.map_jsx_tag(&mut elem.name);
        walk_mut::walk_jsx_opening_element(self, elem);
    }

    fn visit_jsx_closing_element(&mut self, elem: &mut JSXClosingElement<'a>) {
        self.map_jsx_tag(&mut elem.name);
        walk_mut::walk_jsx_closing_element(self, elem);
    }
}

fn build_import_header(plan: &RewritePlan, runtime_import: &str) -> String {
    let mut lines = Vec::new();
    if !plan.vela_imports.is_empty() || !plan.vela_type_imports.is_empty() {
        let mut parts: Vec<String> = plan.vela_type_imports.iter().map(|t| format!("type {t}")).collect();
        parts.extend(plan.vela_imports.iter().cloned());
        lines.push(format!("import {{ {} }} from \"vela\";", parts.join(", ")));
    }
    if !plan.vela_ui_imports.is_empty() {
        let parts: Vec<String> = plan.vela_ui_imports.iter().cloned().collect();
        lines.push(format!("import {{ {} }} from \"vela/ui\";", parts.join(", ")));
    }
    if !plan.runtime_imports.is_empty() || !plan.runtime_type_imports.is_empty() {
        let mut parts: Vec<String> = plan.runtime_type_imports.iter().map(|t| format!("type {t}")).collect();
        parts.extend(plan.runtime_imports.iter().cloned());
        lines.push(format!(
            "import {{ {} }} from {};",
            parts.join(", "),
            serde_json::to_string(runtime_import).unwrap_or_else(|_| "\"@vela/shadcn-runtime\"".to_string())
        ));
    }
    lines.join("\n")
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

    let mut plan = RewritePlan::new();
    collect_imports(&program, &adapter, &mut plan);
    let (state_symbols, state_names, setter_to_state) = scan_state_hooks(&program);

    let mut transformer = VelaTransformer {
        allocator: &allocator,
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
