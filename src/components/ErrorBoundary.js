import React from "react";

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, errorMessage: "" };
    }

    static getDerivedStateFromError(error) {
        return {
            hasError: true,
            errorMessage: error?.message || "An unexpected application error occurred.",
        };
    }

    componentDidCatch(error, info) {
        console.error("LawExplorer ErrorBoundary caught:", error, info);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-[#060211] text-white flex items-center justify-center p-6">
                    <div className="max-w-md w-full bg-[#110822] border border-red-400/40 rounded-2xl p-6 space-y-4">
                        <h1 className="text-lg font-bold text-amber-200">
                            Something went wrong
                        </h1>
                        <p className="text-sm text-purple-100/90 leading-relaxed break-words">
                            {this.state.errorMessage}
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                this.setState({ hasError: false, errorMessage: "" });
                                if (typeof window !== "undefined") {
                                    window.location.reload();
                                }
                            }}
                            className="bg-[#8233A8] hover:bg-[#9b44c4] text-white text-sm font-semibold px-4 py-2 rounded-lg transition cursor-pointer"
                        >
                            Reload Application
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
