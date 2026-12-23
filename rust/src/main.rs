// Copyright (c) 2026 Eta Helix. All Rights Reserved.
// PROPRIETARY & CONFIDENTIAL — DO NOT COPY, REDISTRIBUTE, OR MODIFY WITHOUT WRITTEN PERMISSION.

use lawexplorer_core::platform_banner;

fn main() {
    let os = std::env::consts::OS;
    let arch = std::env::consts::ARCH;
    println!("{}", platform_banner(&format!("{}-{}", os, arch)));
    println!("LawExplorer AI Advocate & Indian Constitution Explorer");
    println!("Notice: Proprietary software by Eta Helix. Do not copy or redistribute.");
}
