use napi_derive::napi;
use vela_react_core::compile_react_to_vela;

#[napi]
pub fn compile_react_to_vela_json(
    source_text: String,
    filename: String,
    adapter_json: String,
    runtime_import: Option<String>,
) -> napi::Result<String> {
    let output = compile_react_to_vela(
        &source_text,
        &filename,
        &adapter_json,
        runtime_import.as_deref(),
    )
    .map_err(napi::Error::from_reason)?;
    serde_json::to_string(&output).map_err(|e| napi::Error::from_reason(e.to_string()))
}
