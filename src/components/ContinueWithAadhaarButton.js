import React, { useEffect, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { saveClientSession } from "@/utils/auth";

const ContinueWithAadhaarButton = ({
    flow = "signin",
    onSuccess,
    onError,
    label = "Continue with Aadhaar",
    className = "",
}) => {
    const [loading, setLoading] = useState(false);
    const popupRef = useRef(null);
    const pollRef = useRef(null);

    const stopPolling = () => {
        if (pollRef.current !== null) {
            window.clearInterval(pollRef.current);
            pollRef.current = null;
        }
    };

    const finalizeSession = async () => {
        try {
            const statusRes = await fetch("/api/auth/meripehchaan/status", {
                credentials: "include",
            });
            if (!statusRes.ok) return false;
            const data = await statusRes.json();
            if (data?.connected && data?.token) {
                saveClientSession(data.token, data.user);
                if (onSuccess) onSuccess(data.user);
                return true;
            }
            return false;
        } catch {
            return false;
        }
    };

    useEffect(() => {
        const handleMessage = async (event) => {
            if (event.origin !== window.location.origin) return;
            if (!popupRef.current || event.source !== popupRef.current) return;

            if (event.data?.type === "OAUTH_AUTH_SUCCESS") {
                stopPolling();
                popupRef.current = null;
                const ok = await finalizeSession();
                setLoading(false);
                if (!ok && onError) {
                    onError(
                        "Aadhaar verification finished, but the session could not be loaded. Please try again.",
                    );
                }
            } else if (event.data?.type === "OAUTH_AUTH_ERROR") {
                stopPolling();
                popupRef.current = null;
                setLoading(false);
                if (onError) {
                    onError(
                        event.data.error || "Aadhaar verification was cancelled or failed.",
                    );
                }
            }
        };

        window.addEventListener("message", handleMessage);
        return () => {
            window.removeEventListener("message", handleMessage);
            stopPolling();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleClick = async () => {
        if (onError) onError("");
        setLoading(true);
        try {
            const resp = await fetch(
                `/api/auth/meripehchaan/url?flow=${encodeURIComponent(flow)}`,
                { credentials: "include" },
            );
            const data = await resp.json().catch(() => ({}));

            if (!resp.ok || !data?.url) {
                setLoading(false);
                if (onError) {
                    onError(
                        data?.error ||
                            "Aadhaar (Meri Pehchaan) login is not configured yet. Please add MERIPEHCHAAN_CLIENT_ID and MERIPEHCHAAN_CLIENT_SECRET in Settings > Secrets.",
                    );
                }
                return;
            }

            // Open the Meri Pehchaan authorization URL directly (never an app route)
            const popup = window.open(
                data.url,
                "meripehchaan_oauth_popup",
                "width=600,height=720",
            );
            if (!popup) {
                setLoading(false);
                if (onError) {
                    onError(
                        "Please allow popups for this site to continue with Aadhaar (Meri Pehchaan).",
                    );
                }
                return;
            }

            popupRef.current = popup;
            stopPolling();
            pollRef.current = window.setInterval(async () => {
                if (!popup.closed) return;
                stopPolling();
                popupRef.current = null;
                const ok = await finalizeSession();
                setLoading(false);
                if (!ok) {
                    // User closed popup before completing verification
                }
            }, 600);
        } catch (err) {
            setLoading(false);
            if (onError) {
                onError(
                    err?.message || "Could not start Aadhaar (Meri Pehchaan) verification.",
                );
            }
        }
    };

    return (
        <button
            type="button"
            onClick={handleClick}
            disabled={loading}
            className={`w-full min-h-[52px] flex items-center justify-center gap-2.5 bg-gradient-to-r from-[#ff9933]/12 via-[#150d26] to-[#138808]/12 hover:from-[#ff9933]/22 hover:to-[#138808]/22 border border-[#E8C98A]/35 text-[#F2DFB4] font-semibold text-[15px] py-3 px-4 rounded-2xl lg:rounded-xl active:scale-[0.985] transition disabled:opacity-60 cursor-pointer ${className}`}
        >
            <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="whitespace-nowrap">{loading ? "Opening Meri Pehchaan..." : label}</span>
        </button>
    );
};

export default ContinueWithAadhaarButton;
