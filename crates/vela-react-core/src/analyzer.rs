use std::collections::{HashMap, HashSet};

use oxc_ast::ast::*;
use oxc_semantic::SymbolId;

pub fn callee_hook_name<'a>(expr: &'a Expression<'a>) -> Option<&'a str> {
    match expr {
        Expression::Identifier(id) => Some(id.name.as_str()),
        Expression::StaticMemberExpression(mem) => Some(mem.property.name.as_str()),
        _ => None,
    }
}

pub fn collect_local_decls(program: &Program<'_>) -> HashSet<String> {
    let mut decls = HashSet::new();
    for stmt in &program.body {
        let decl = match stmt {
            Statement::FunctionDeclaration(f) => f.id.as_ref().map(|id| id.name.as_str().to_string()),
            Statement::ClassDeclaration(c) => c.id.as_ref().map(|id| id.name.as_str().to_string()),
            Statement::ExportNamedDeclaration(exp) => match &exp.declaration {
                Some(Declaration::FunctionDeclaration(f)) => f.id.as_ref().map(|id| id.name.as_str().to_string()),
                Some(Declaration::ClassDeclaration(c)) => c.id.as_ref().map(|id| id.name.as_str().to_string()),
                Some(Declaration::VariableDeclaration(v)) => {
                    for d in &v.declarations {
                        if let BindingPattern::BindingIdentifier(id) = &d.id {
                            decls.insert(id.name.as_str().to_string());
                        }
                    }
                    None
                }
                _ => None,
            },
            Statement::VariableDeclaration(v) => {
                for d in &v.declarations {
                    if let BindingPattern::BindingIdentifier(id) = &d.id {
                        decls.insert(id.name.as_str().to_string());
                    }
                }
                None
            }
            _ => None,
        };
        if let Some(name) = decl {
            decls.insert(name);
        }
    }
    decls
}

pub fn scan_state_hooks(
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
