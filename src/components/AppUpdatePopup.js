import React, { useEffect, useState } from "react";
import Image from "next/image";
import { Download, Smartphone, X } from "lucide-react";
import logo from "../assets/logo_white.svg";

const CURRENT_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || "1.0.0";
const DISMISS_STORAGE_KEY = "lawexplorer_dismissed_apk_version";

const AppUpdatePopup = () => {
    const [updateInfo, setUpdateInfo] = useState(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        let cancelled = false;

        const checkUpdate = async () => {
            try {
                const res = await fetch(
                    `/api/app-update?current=${encodeURIComponent(CURRENT_VERSION)}`,
                    { cache: "no-store" },
                );
                if (!res.ok) return;
                const data = await res.json();
                if (cancelled || !data?.updateAvailable || !data?.apkUrl) return;

                if (!data.forceUpdate && typeof window !== "undefined") {
                    const dismissed = window.localStorage.getItem(DISMISS_STORAGE_KEY);
                    if (dismissed === data.latestVersion) return;
                }

                setUpdateInfo(data);
                setVisible(true);
            } catch {
                // Silent when Go update server is offline
            }
        };

        const timer = setTimeout(checkUpdate, 1500);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, []);

    if (!visible || !updateInfo) return null;

    const handleDismiss = () => {
        if (updateInfo.forceUpdate) return;
        if (typeof window !== "undefined") {
            window.localStorage.setItem(
                DISMISS_STORAGE_KEY,
                updateInfo.latestVersion,
            );
        }
        setVisible(false);
    };

    return (
        <div
            className="fixed inset-0 z-[75] bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 print:hidden"
            role="dialog"
            aria-modal="true"
            aria-labelledby="app-update-title"
        >
            <div className="animate-sheet-up w-full max-w-md rounded-t-[28px] sm:rounded-2xl border-t sm:border border-amber-200/35 bg-[#100622] text-white shadow-2xl overflow-hidden pb-safe sm:pb-0">
                <div className="sm:hidden pt-3 flex justify-center">
                    <span className="w-10 h-1 rounded-full bg-white/25" aria-hidden="true" />
                </div>
                <div className="flex items-start justify-between gap-3 px-5 pt-4 sm:pt-5 pb-4 border-b border-white/10">
                    <div className="flex items-center gap-3">
                        <Image
                            src={logo}
                            alt="LawExplorer logo"
                            className="w-9 h-9 shrink-0"
                        />
                        <div>
                            <h2
                                id="app-update-title"
                                className="font-editorial text-xl font-bold text-white leading-tight"
                            >
                                App Update Available
                            </h2>
                            <p className="text-xs text-amber-200/90 tabular-nums mt-0.5">
                                v{updateInfo.currentVersion} → v{updateInfo.latestVersion}
                                {updateInfo.apkSizeLabel
                                    ? ` · ${updateInfo.apkSizeLabel}`
                                    : ""}
                            </p>
                        </div>
                    </div>

                    {!updateInfo.forceUpdate && (
                        <button
                            type="button"
                            onClick={handleDismiss}
                            aria-label="Dismiss update popup"
                            className="inline-flex items-center justify-center w-10 h-10 rounded-xl text-purple-200 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>

                <div className="px-5 py-4 space-y-3">
                    <p className="text-sm text-purple-100/90 leading-relaxed flex items-start gap-2">
                        <Smartphone className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                        <span>
                            A newer Android APK release is ready from the
                            LawExplorer update server.
                        </span>
                    </p>

                    {updateInfo.releaseNotes?.length > 0 && (
                        <ul className="space-y-1.5 text-xs text-purple-100/85 bg-white/5 border border-white/10 rounded-xl p-3.5 list-disc list-inside">
                            {updateInfo.releaseNotes.map((note, idx) => (
                                <li key={idx}>{note}</li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="px-5 pb-5 pt-1 flex items-center gap-2.5">
                    <a
                        href={updateInfo.apkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        download="LawExplorer.apk"
                        className="btn-shimmer flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 bg-gradient-to-r from-purple-700 to-fuchsia-600 hover:from-purple-600 hover:to-fuchsia-500 text-sm text-white font-bold py-3 px-5 rounded-xl transition whitespace-nowrap"
                    >
                        <Download className="w-4 h-4 shrink-0" />
                        <span>Download APK</span>
                    </a>

                    {!updateInfo.forceUpdate && (
                        <button
                            type="button"
                            onClick={handleDismiss}
                            className="min-h-[48px] px-4 py-3 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-sm text-purple-100 font-medium transition cursor-pointer whitespace-nowrap"
                        >
                            Later
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AppUpdatePopup;
