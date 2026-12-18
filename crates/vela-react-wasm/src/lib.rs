use serde::Deserialize;
use std::alloc::{Layout, alloc, dealloc};
use std::slice;
use vela_react_core::compile_react_to_vela;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct WasmInput {
    source_text: String,
    filename: String,
    adapter_json: String,
    runtime_import: Option<String>,
}

/// Allocates `len` bytes in WASM linear memory for host writes.
#[unsafe(no_mangle)]
pub extern "C" fn vela_alloc(len: usize) -> *mut u8 {
    let Ok(layout) = Layout::from_size_align(len.max(1), 1) else {
        return std::ptr::null_mut();
    };
    unsafe { alloc(layout) }
}

/// Frees `len` bytes previously allocated via `vela_alloc`.
#[unsafe(no_mangle)]
pub extern "C" fn vela_dealloc(ptr: *mut u8, len: usize) {
    if ptr.is_null() {
        return;
    }
    if let Ok(layout) = Layout::from_size_align(len.max(1), 1) {
        unsafe { dealloc(ptr, layout) };
    }
}

/// Compiles a JSON-encoded `WasmInput` at `(ptr, len)` and returns a packed `u64`
/// `(out_ptr << 32) | out_len` pointing to a UTF-8 JSON result in linear memory.
#[unsafe(no_mangle)]
pub extern "C" fn vela_compile(ptr: *const u8, len: usize) -> u64 {
    let input_bytes = unsafe { slice::from_raw_parts(ptr, len) };
    let json_out = match serde_json::from_slice::<WasmInput>(input_bytes) {
        Ok(req) => match compile_react_to_vela(
            &req.source_text,
            &req.filename,
            &req.adapter_json,
            req.runtime_import.as_deref(),
        ) {
            Ok(res) => serde_json::to_string(&res).unwrap_or_else(|e| format!("{{\"error\":\"{e}\"}}")),
            Err(err) => serde_json::json!({ "error": err }).to_string(),
        },
        Err(err) => serde_json::json!({ "error": format!("Invalid WASM input JSON: {err}") }).to_string(),
    };

    let bytes = json_out.as_bytes();
    let out_ptr = vela_alloc(bytes.len());
    if out_ptr.is_null() {
        return 0;
    }
    unsafe {
        std::ptr::copy_nonoverlapping(bytes.as_ptr(), out_ptr, bytes.len());
    }
    ((out_ptr as u64) << 32) | (bytes.len() as u64)
}
