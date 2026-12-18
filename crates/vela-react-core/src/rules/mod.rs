pub mod components;
pub mod directives;
pub mod hooks;
pub mod imports;
pub mod jsx;
pub mod types;

use std::cell::Cell;
use std::collections::{BTreeSet, HashMap, HashSet};

use oxc_allocator::{Allocator, Box as OxcBox, Vec as OxcVec};
use oxc_ast::ast::*;
use oxc_semantic::NodeId;
use oxc_span::SPAN;

use crate::types::CompileDiagnostic;

pub struct RewritePlan {
    pub vela_imports: BTreeSet<String>,
    pub vela_type_imports: BTreeSet<String>,
    pub vela_ui_imports: BTreeSet<String>,
    pub runtime_imports: BTreeSet<String>,
    pub runtime_type_imports: BTreeSet<String>,
    pub rewritten_specifiers: HashSet<String>,
    pub diagnostics: Vec<CompileDiagnostic>,
    pub lucide_renames: HashMap<String, String>,
    pub radix_aliases: HashMap<String, String>,
    pub converted_hooks: BTreeSet<String>,
    pub local_decls: HashSet<String>,
}

impl RewritePlan {
    pub fn new(local_decls: HashSet<String>) -> Self {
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
            local_decls,
        }
    }

    pub fn insert_runtime_import(&mut self, sym: &str) -> String {
        if self.local_decls.contains(sym) {
            let alias = format!("Vela{sym}");
            self.runtime_imports.insert(format!("{sym} as {alias}"));
            alias
        } else {
            self.runtime_imports.insert(sym.to_string());
            sym.to_string()
        }
    }
}

pub struct AstHelper<'a> {
    pub allocator: &'a Allocator,
}

impl<'a> AstHelper<'a> {
    pub fn ident(&self, name: &str) -> IdentifierReference<'a> {
        IdentifierReference {
            node_id: Cell::new(NodeId::DUMMY),
            span: SPAN,
            name: self.allocator.alloc_str(name).into(),
            reference_id: Default::default(),
        }
    }

    pub fn ident_expr(&self, name: &str) -> Expression<'a> {
        Expression::Identifier(OxcBox::new_in(self.ident(name), self.allocator))
    }

    pub fn call_expr(&self, callee: Expression<'a>, args: OxcVec<'a, Argument<'a>>) -> Expression<'a> {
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

    pub fn type_ident(&self, name: &str) -> TSTypeName<'a> {
        TSTypeName::IdentifierReference(OxcBox::new_in(self.ident(name), self.allocator))
    }
}

pub fn build_import_header(plan: &RewritePlan, runtime_import: &str) -> String {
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
