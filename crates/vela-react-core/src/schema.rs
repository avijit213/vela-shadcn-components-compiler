use serde::Deserialize;
use std::collections::HashMap;

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NamespacePackageMapping {
    pub prefix: String,
    pub exports: Vec<String>,
    #[serde(default)]
    pub intrinsic_subparts: Vec<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IconPackageMapping {
    pub map: HashMap<String, String>,
    pub fallback: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HookLoweringConfig {
    pub state: String,
    pub memo: String,
    pub mount: String,
    pub effect: String,
    pub stable_id: String,
    pub context_create: String,
    pub context_read: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PolymorphicConfig {
    pub prop: String,
    pub slot: String,
    pub intrinsic_wrapper: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct JsxLoweringConfig {
    pub attributes: HashMap<String, String>,
    pub polymorphic: PolymorphicConfig,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TypeLoweringConfig {
    pub html_attributes: HashMap<String, String>,
    pub component_props_names: Vec<String>,
    pub react_node_target: String,
    pub element_ref_target: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportsConfig {
    pub react_package: String,
    pub namespace_packages: HashMap<String, NamespacePackageMapping>,
    pub namespace_prefixes: Vec<String>,
    pub icon_packages: HashMap<String, IconPackageMapping>,
    pub utils_specifiers: Vec<String>,
    pub utils_suffix: String,
    pub unsupported_packages: Vec<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AdapterSchema {
    pub name: String,
    pub version: String,
    pub runtime_package: String,
    pub imports: ImportsConfig,
    pub hooks: HookLoweringConfig,
    pub jsx: JsxLoweringConfig,
    pub types: TypeLoweringConfig,
}

pub fn resolve_namespace_member(
    mapping: Option<&NamespacePackageMapping>,
    prop: &str,
) -> (String, bool) {
    if let Some(m) = mapping {
        if prop == "Root" {
            return (m.prefix.clone(), false);
        }
        if prop == "Provider" && m.prefix == "Tooltip" {
            return ("TooltipProvider".to_string(), false);
        }
        let prefixed = format!("{}{}", m.prefix, prop);
        if m.exports.iter().any(|e| e == &prefixed) {
            return (prefixed, false);
        }
        if m.exports.iter().any(|e| e == prop) {
            return (prop.to_string(), false);
        }
        if m.intrinsic_subparts.iter().any(|s| s == prop) {
            return ("span".to_string(), true);
        }
    }
    if matches!(prop, "Indicator" | "Thumb" | "Track" | "Range") {
        return ("span".to_string(), true);
    }
    ("div".to_string(), true)
}
