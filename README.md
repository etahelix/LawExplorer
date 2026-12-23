# LawExplorer

> **PROPRIETARY NOTICE — DO NOT COPY**  
> © 2026 **Eta Helix**. All rights reserved. Do not copy, clone, redistribute, or modify this software or its releases without explicit written permission from Eta Helix.

## Abstract
**LawExplorer** is an AI-powered Indian legal intelligence and Constitution exploration platform developed by **Eta Helix**. Designed around an **AI Advocate** persona, it enables users to search the **Constitution of India** (Parts I–XXII, Articles 1–395, and Schedules 1–12 as on 1st May, 2026), inspect Indian criminal laws (**BNS / IPC, BNSS / CrPC, BSA / Evidence Act, IT Act, Prevention of Corruption Act**), view applicable punishments, and analyze statutory exceptions, procedural safeguards, and legal defence strategies. Built with **Next.js (JavaScript)**, **Supabase**, **PHP**, **Go**, and **Rust**, LawExplorer supports web deployment as well as cross-platform release builds for **Windows (`.exe`)**, **Linux**, **Android (`.apk`)**, and **iOS (`.ipa`)**.

> **PROPRIETARY NOTICE — DO NOT COPY**  
> © 2026 **Eta Helix**. All rights reserved. Do not copy, clone, redistribute, or modify this software or its releases without explicit written permission from Eta Helix.

## Abstract
**LawExplorer** is an AI-powered Indian legal intelligence and Constitution exploration platform developed by **Eta Helix**. Designed around an **AI Advocate** persona, it enables users to search the **Constitution of India** (Parts I–XXII, Articles 1–395, and Schedules 1–12 as on 1st May, 2026), inspect Indian criminal laws (**BNS / IPC, BNSS / CrPC, BSA / Evidence Act, IT Act, Prevention of Corruption Act**), view applicable punishments, and analyze statutory exceptions, procedural safeguards, and legal defence strategies. Built with **Next.js (JavaScript)**, **Supabase**, **PHP**, **Go**, and **Rust**, LawExplorer supports web deployment as well as cross-platform release builds for **Windows (`.exe`)**, **Linux**, **Android (`.apk`)**, and **iOS (`.ipa`)**.

## About the App
**LawExplorer** is an AI-powered Indian legal assistant application built to help users explore the **Constitution of India**, search Indian laws, and understand crime details, applicable **BNS / IPC** sections, punishments, and advocate defence strategies through an AI Advocate interface.

## Developer Details
- **Company:** Eta Helix
- **Repository:** [etahelix/LawExplorer](https://github.com/etahelix/LawExplorer)

## Cross-Platform Releases (Go & Rust)
Automated builds for all platforms are configured via GitHub Actions ([release.yml](.github/workflows/release.yml)) and local release scripts ([build-release.ps1](scripts/build-release.ps1) / [build-release.sh](scripts/build-release.sh)):
- **Windows (`.exe`)**: `LawExplorer-windows-amd64.exe` & `lawexplorer-rust-windows-amd64.exe`
- **Linux (`amd64`)**: `LawExplorer-linux-amd64` & `lawexplorer-rust-linux-amd64`
- **Android (`.apk`)**: `LawExplorer-android.apk` (Go + Rust `arm64-v8a` native libs)
- **iOS (`.ipa`)**: `LawExplorer-ios.ipa` (Rust `aarch64-apple-ios` native bundle)

## Legal, Privacy Policy & Terms
- **Privacy Policy:** Available in-app at `/privacy-policy` ([privacy-policy.js](src/pages/privacy-policy.js))
- **Terms of Use:** Available in-app at `/terms` ([terms.js](src/pages/terms.js))
- **License:** Proprietary — **DO NOT COPY** ([LICENSE](LICENSE))

## Copyright
© 2026 **Eta Helix**. All rights reserved. **DO NOT COPY.**
