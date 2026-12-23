// Copyright (c) 2026 Eta Helix. All Rights Reserved.
// PROPRIETARY & CONFIDENTIAL — DO NOT COPY, REDISTRIBUTE, OR MODIFY WITHOUT WRITTEN PERMISSION.

use std::ffi::CString;
use std::os::raw::c_char;

/// Returns the LawExplorer native core version as a C string.
#[no_mangle]
pub extern "C" fn lawexplorer_version() -> *const c_char {
    static VERSION: &[u8] = b"1.0.0-etahelix\0";
    VERSION.as_ptr() as *const c_char
}

/// Returns the proprietary Do Not Copy notice as a C string.
#[no_mangle]
pub extern "C" fn lawexplorer_notice() -> *const c_char {
    static NOTICE: &[u8] = b"Copyright (c) 2026 Eta Helix. All Rights Reserved. DO NOT COPY.\0";
    NOTICE.as_ptr() as *const c_char
}

/// Builds a formatted greeting/status string for mobile (Android/iOS) or desktop wrappers.
pub fn platform_banner(platform: &str) -> String {
    let msg = format!(
        "LawExplorer Native Core v1.0.0 ({}) | Copyright (c) 2026 Eta Helix — DO NOT COPY",
        platform
    );
    let _ = CString::new(msg.clone());
    msg
}
