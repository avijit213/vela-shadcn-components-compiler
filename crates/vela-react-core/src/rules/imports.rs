use oxc_allocator::Allocator;
use oxc_ast::ast::*;

use crate::rules::RewritePlan;
use crate::schema::AdapterSchema;
use crate::types::CompileDiagnostic;

pub fn is_namespace_pkg(spec: &str, adapter: &AdapterSchema) -> bool {
    adapter.imports.namespace_packages.contains_key(spec)
        || adapter
            .imports
            .namespace_prefixes
            .iter()
            .any(|p| spec.starts_with(p))
}

pub fn collect_imports(program: &Program<'_>, adapter: &AdapterSchema, plan: &mut RewritePlan) {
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
                        let target = plan.insert_runtime_import(&m.prefix);
                        if let Some(local) = alias {
                            if &target != local {
                                plan.lucide_renames.insert(local.clone(), target);
                            }
                        }
                    }
                } else if orig == "Slot" {
                    let target = plan.insert_runtime_import(&adapter.jsx.polymorphic.slot);
                    if let Some(local) = alias {
                        if &target != local {
                            plan.lucide_renames.insert(local.clone(), target);
                        }
                    }
                } else {
                    let target = plan.insert_runtime_import(orig);
                    if let Some(local) = alias {
                        if &target != local {
                            plan.lucide_renames.insert(local.clone(), target);
                        }
                    }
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

pub fn rewrite_export_source<'a>(
    decl: &mut ExportNamedDeclaration<'a>,
    allocator: &'a Allocator,
    adapter: &AdapterSchema,
    runtime_import: &str,
    plan: &mut RewritePlan,
) {
    if let Some(src) = &mut decl.source {
        let s = src.value.as_str();
        if is_namespace_pkg(s, adapter) || adapter.imports.icon_packages.contains_key(s) {
            plan.rewritten_specifiers.insert(s.to_string());
            src.value = allocator.alloc_str(runtime_import).into();
            src.raw = None;
        }
    }
}
