import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";

const DECODE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789§·";

function prefersReducedMotion() {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Ambient obsidian/gold/violet constellation canvas inspired by Shaastra.
 * Renders drifting nodes joined by hairline geometric beams with subtle
 * pointer gravity on desktop, scaled down automatically on mobile devices.
 */
export function ConstellationCanvas({ className = "", density = "normal" }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        if (prefersReducedMotion()) return undefined;
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        const ctx = canvas.getContext("2d");
        if (!ctx) return undefined;

        let rafId = 0;
        let width = 0;
        let height = 0;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
        const pointer = { x: -9999, y: -9999, active: false };

        let nodes = [];
        const initNodes = () => {
            const isMobile = width < 768;
            const baseCount =
                density === "light"
                    ? isMobile
                        ? 16
                        : 28
                    : isMobile
                      ? 22
                      : 46;
            nodes = Array.from({ length: baseCount }, (_, idx) => ({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * (isMobile ? 0.24 : 0.36),
                vy: (Math.random() - 0.5) * (isMobile ? 0.24 : 0.36),
                r: Math.random() * 1.6 + 0.85,
                isGold: idx % 3 !== 0,
            }));
        };

        const resize = () => {
            const rect = canvas.parentElement?.getBoundingClientRect();
            width = Math.max(1, Math.floor(rect?.width || window.innerWidth));
            height = Math.max(1, Math.floor(rect?.height || window.innerHeight));
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            initNodes();
        };

        const handlePointerMove = (e) => {
            const rect = canvas.getBoundingClientRect();
            pointer.x = e.clientX - rect.left;
            pointer.y = e.clientY - rect.top;
            pointer.active = true;
        };

        const handlePointerLeave = () => {
            pointer.active = false;
        };

        const maxLinkDist = () => (width < 768 ? 105 : 145);

        const draw = () => {
            ctx.clearRect(0, 0, width, height);
            const linkDist = maxLinkDist();

            for (let i = 0; i < nodes.length; i += 1) {
                const n = nodes[i];
                n.x += n.vx;
                n.y += n.vy;

                if (n.x < 0 || n.x > width) n.vx *= -1;
                if (n.y < 0 || n.y > height) n.vy *= -1;
                n.x = Math.max(0, Math.min(width, n.x));
                n.y = Math.max(0, Math.min(height, n.y));

                if (pointer.active && width >= 768) {
                    const dx = pointer.x - n.x;
                    const dy = pointer.y - n.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist > 18 && dist < 170) {
                        n.x += (dx / dist) * 0.22;
                        n.y += (dy / dist) * 0.22;
                    }
                }
            }

            // Geometric beams between nearby nodes
            for (let i = 0; i < nodes.length; i += 1) {
                const a = nodes[i];
                for (let j = i + 1; j < nodes.length; j += 1) {
                    const b = nodes[j];
                    const dist = Math.hypot(a.x - b.x, a.y - b.y);
                    if (dist < linkDist) {
                        const alpha = (1 - dist / linkDist) * 0.24;
                        ctx.strokeStyle =
                            a.isGold || b.isGold
                                ? `rgba(232, 201, 138, ${alpha.toFixed(3)})`
                                : `rgba(178, 120, 232, ${alpha.toFixed(3)})`;
                        ctx.lineWidth = 0.8;
                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo(b.x, b.y);
                        ctx.stroke();
                    }
                }

                // Subtle pointer tether on desktop
                if (pointer.active && width >= 768) {
                    const pDist = Math.hypot(a.x - pointer.x, a.y - pointer.y);
                    if (pDist < 170) {
                        const pAlpha = (1 - pDist / 170) * 0.34;
                        ctx.strokeStyle = `rgba(232, 201, 138, ${pAlpha.toFixed(3)})`;
                        ctx.lineWidth = 0.9;
                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo(pointer.x, pointer.y);
                        ctx.stroke();
                    }
                }
            }

            // Glowing constellation dots
            for (let i = 0; i < nodes.length; i += 1) {
                const n = nodes[i];
                ctx.beginPath();
                ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
                ctx.fillStyle = n.isGold
                    ? "rgba(241, 212, 143, 0.78)"
                    : "rgba(196, 132, 252, 0.68)";
                ctx.fill();
            }

            rafId = window.requestAnimationFrame(draw);
        };

        resize();
        window.addEventListener("resize", resize);
        window.addEventListener("pointermove", handlePointerMove, {
            passive: true,
        });
        document.addEventListener("mouseleave", handlePointerLeave);
        rafId = window.requestAnimationFrame(draw);

        return () => {
            window.cancelAnimationFrame(rafId);
            window.removeEventListener("resize", resize);
            window.removeEventListener("pointermove", handlePointerMove);
            document.removeEventListener("mouseleave", handlePointerLeave);
        };
    }, [density]);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={`pointer-events-none select-none ${className}`}
        />
    );
}

/**
 * Soft cursor-tracking radial spotlight glow for desktop fine-pointer devices.
 */
export function CursorSpotlight() {
    const spotRef = useRef(null);

    useEffect(() => {
        if (typeof window === "undefined" || prefersReducedMotion()) {
            return undefined;
        }
        const finePointer = window.matchMedia("(pointer: fine)").matches;
        if (!finePointer) return undefined;

        const el = spotRef.current;
        if (!el) return undefined;

        let targetX = -500;
        let targetY = -500;
        let curX = -500;
        let curY = -500;
        let rafId = 0;
        let visible = false;

        const tick = () => {
            curX += (targetX - curX) * 0.14;
            curY += (targetY - curY) * 0.14;
            el.style.transform = `translate3d(${curX - 240}px, ${curY - 240}px, 0)`;
            rafId = window.requestAnimationFrame(tick);
        };

        const onMove = (e) => {
            targetX = e.clientX;
            targetY = e.clientY;
            if (!visible) {
                visible = true;
                el.style.opacity = "1";
            }
        };

        const onLeave = () => {
            visible = false;
            el.style.opacity = "0";
        };

        window.addEventListener("pointermove", onMove, { passive: true });
        document.addEventListener("mouseleave", onLeave);
        rafId = window.requestAnimationFrame(tick);

        return () => {
            window.cancelAnimationFrame(rafId);
            window.removeEventListener("pointermove", onMove);
            document.removeEventListener("mouseleave", onLeave);
        };
    }, []);

    return (
        <div
            ref={spotRef}
            aria-hidden="true"
            className="hidden lg:block pointer-events-none fixed top-0 left-0 z-10 w-[480px] h-[480px] rounded-full opacity-0 transition-opacity duration-500"
            style={{
                background:
                    "radial-gradient(circle, rgba(232,201,138,0.11) 0%, rgba(130,51,168,0.08) 40%, transparent 72%)",
                willChange: "transform, opacity",
            }}
        />
    );
}

/**
 * Slim top gold-to-violet progress laser bar during Next.js route changes.
 */
export function RouteTransitionBar() {
    const router = useRouter();
    const [active, setActive] = useState(false);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        let timer = null;

        const handleStart = () => {
            setActive(true);
            setProgress(22);
            clearInterval(timer);
            timer = setInterval(() => {
                setProgress((prev) => (prev < 86 ? prev + (90 - prev) * 0.14 : prev));
            }, 140);
        };

        const handleDone = () => {
            clearInterval(timer);
            setProgress(100);
            setTimeout(() => {
                setActive(false);
                setProgress(0);
            }, 240);
        };

        router.events.on("routeChangeStart", handleStart);
        router.events.on("routeChangeComplete", handleDone);
        router.events.on("routeChangeError", handleDone);

        return () => {
            clearInterval(timer);
            router.events.off("routeChangeStart", handleStart);
            router.events.off("routeChangeComplete", handleDone);
            router.events.off("routeChangeError", handleDone);
        };
    }, [router.events]);

    if (!active) return null;

    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed top-0 inset-x-0 z-[100] h-[2px] bg-transparent"
        >
            <div
                className="h-full bg-gradient-to-r from-[#8233A8] via-[#E8C98A] to-[#fff5db] shadow-[0_0_12px_rgba(232,201,138,0.85)] transition-all duration-200 ease-out"
                style={{ width: `${progress}%` }}
            />
        </div>
    );
}

/**
 * IntersectionObserver scroll reveal wrapper.
 */
export function ScrollReveal({
    children,
    className = "",
    delayMs = 0,
    as: Tag = "div",
}) {
    const ref = useRef(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (prefersReducedMotion()) {
            setVisible(true);
            return undefined;
        }
        const node = ref.current;
        if (!node || typeof IntersectionObserver === "undefined") {
            setVisible(true);
            return undefined;
        }
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setVisible(true);
                    observer.unobserve(node);
                }
            },
            { threshold: 0.08, rootMargin: "0px 0px -32px 0px" },
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    return (
        <Tag
            ref={ref}
            className={`reveal-on-scroll ${visible ? "is-visible" : ""} ${className}`}
            style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
        >
            {children}
        </Tag>
    );
}

/**
 * Interactive card wrapper providing subtle 3D tilt and cursor-tracking radial
 * spotlight glow on desktop, while staying flat and crisp on touch screens.
 */
export function TiltSpotlightCard({
    children,
    className = "",
    maxTilt = 5,
    as: Tag = "div",
    ...rest
}) {
    const ref = useRef(null);

    const handleMove = (e) => {
        const el = ref.current;
        if (!el || prefersReducedMotion()) return;
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;

        el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
        el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
        el.style.setProperty("--spotlight-opacity", "1");

        if (e.pointerType === "mouse") {
            const rx = (0.5 - py) * maxTilt * 2;
            const ry = (px - 0.5) * maxTilt * 2;
            el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
            el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
        }
    };

    const handleLeave = () => {
        const el = ref.current;
        if (!el) return;
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
        el.style.setProperty("--spotlight-opacity", "0");
    };

    return (
        <Tag
            ref={ref}
            onPointerMove={handleMove}
            onPointerLeave={handleLeave}
            className={`tilt-spotlight-card ${className}`}
            {...rest}
        >
            {children}
        </Tag>
    );
}

/**
 * Quiet infinite horizontal marquee ticker inspired by festival showcase ribbons.
 */
export function KineticMarquee({ items = [], className = "" }) {
    if (!items.length) return null;
    const repeated = [...items, ...items];

    return (
        <div
            aria-hidden="true"
            className={`shaastra-marquee relative w-full overflow-hidden border-y border-white/10 bg-[#080312]/72 backdrop-blur-md select-none ${className}`}
        >
            <div className="shaastra-marquee-track py-2 flex items-center gap-8">
                {repeated.map((label, idx) => (
                    <span
                        key={`${label}-${idx}`}
                        className="inline-flex items-center gap-8 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E8C98A]/80 whitespace-nowrap"
                    >
                        <span>{label}</span>
                        <span className="w-1 h-1 rounded-full bg-[#E8C98A]/50 shrink-0" />
                    </span>
                ))}
            </div>
        </div>
    );
}

/**
 * Crisp Shaastra-style decryption text reveal that settles cleanly in ~420ms.
 */
export function DecodeText({ text = "", className = "", triggerKey }) {
    const [display, setDisplay] = useState(text);

    useEffect(() => {
        if (!text || prefersReducedMotion()) {
            setDisplay(text);
            return undefined;
        }
        let frame = 0;
        const totalFrames = 14;
        const id = setInterval(() => {
            frame += 1;
            const revealedCount = Math.ceil((frame / totalFrames) * text.length);
            const next = text
                .split("")
                .map((char, idx) => {
                    if (char === " " || char === "·" || char === "&" || idx < revealedCount) {
                        return char;
                    }
                    return DECODE_GLYPHS[(idx + frame * 3) % DECODE_GLYPHS.length];
                })
                .join("");
            setDisplay(next);
            if (frame >= totalFrames) {
                clearInterval(id);
                setDisplay(text);
            }
        }, 28);

        return () => clearInterval(id);
    }, [text, triggerKey]);

    return <span className={className}>{display}</span>;
}
