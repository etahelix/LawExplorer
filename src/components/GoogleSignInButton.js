import React, { useState } from "react";
import { signInWithGoogle } from "@/lib/firebase";
import { saveClientSession } from "@/utils/auth";

const GoogleSignInButton = ({ onSuccess, onError, className = "", label = "Continue with Google" }) => {
    const [loading, setLoading] = useState(false);

    const handleGoogle = async () => {
        setLoading(true);
        try {
            const session = await signInWithGoogle();
            saveClientSession(session.token, session.user);
            if (onSuccess) onSuccess(session);
        } catch (err) {
            const code = err?.code || "";
            if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
                return;
            }
            const host =
                typeof window !== "undefined" ? window.location.hostname : "";
            let msg =
                err?.message || "Could not sign in with Google. Please try again.";
            if (code === "auth/unauthorized-domain") {
                msg = `Add "${host}" to Firebase Console > Authentication > Settings > Authorized domains.`;
            } else if (code === "auth/popup-blocked") {
                msg = "Please allow popups for this site and try Google Sign-In again.";
            }
            if (onError) onError(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <button
            type="button"
            onClick={handleGoogle}
            disabled={loading}
            className={`btn-shimmer w-full flex items-center justify-center gap-3 bg-white hover:bg-gray-100 active:scale-[0.99] disabled:opacity-60 text-gray-900 font-semibold py-2.5 px-5 rounded-lg shadow-lg transition cursor-pointer ${className}`}
        >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
            </svg>
            <span>{loading ? "Signing in..." : label}</span>
        </button>
    );
};

export default GoogleSignInButton;
