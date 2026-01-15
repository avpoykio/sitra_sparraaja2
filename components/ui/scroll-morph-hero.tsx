"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion, useTransform, useSpring, useMotionValue } from "framer-motion";

// --- Types ---
export type AnimationPhase = "scatter" | "line" | "circle" | "arc";

interface FlipCardProps {
    src: string;
    index: number;
    total: number;
    phase: AnimationPhase;
    target: { x: number; y: number; rotation: number; scale: number; opacity: number };
    isMobile: boolean;
}

// --- FlipCard Component ---
// Responsive image dimensions
const IMG_WIDTH_DESKTOP = 60;
const IMG_HEIGHT_DESKTOP = 85;
const IMG_WIDTH_MOBILE = 45;
const IMG_HEIGHT_MOBILE = 64;

const FlipCard = ({
    src,
    index,
    target,
    isMobile,
}: FlipCardProps) => {
    const imgWidth = isMobile ? IMG_WIDTH_MOBILE : IMG_WIDTH_DESKTOP;
    const imgHeight = isMobile ? IMG_HEIGHT_MOBILE : IMG_HEIGHT_DESKTOP;
    
    return (
        <motion.div
            animate={{
                x: target.x,
                y: target.y,
                rotate: target.rotation,
                scale: target.scale,
                opacity: target.opacity,
            }}
            transition={{
                type: "spring",
                stiffness: 100,
                damping: 18,
            }}
            style={{
                position: "absolute",
                width: imgWidth,
                height: imgHeight,
                transformStyle: "preserve-3d",
                perspective: "1000px",
            }}
            className="cursor-pointer group"
        >
            <motion.div
                className="relative h-full w-full"
                style={{ transformStyle: "preserve-3d" }}
                transition={{ duration: 0.6, type: "spring", stiffness: 260, damping: 20 }}
                whileHover={{ rotateY: 180 }}
            >
                {/* Front Face */}
                <div
                    className="absolute inset-0 h-full w-full overflow-hidden rounded-xl shadow-lg bg-sitra-gray-200"
                    style={{ backfaceVisibility: "hidden" }}
                >
                    <img
                        src={src}
                        alt={`hero-${index}`}
                        className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/10 transition-colors group-hover:bg-transparent" />
                </div>

                {/* Back Face */}
                <div
                    className="absolute inset-0 h-full w-full overflow-hidden rounded-xl shadow-lg bg-sitra-gray-200"
                    style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                >
                    <img
                        src={src}
                        alt={`hero-${index}-back`}
                        className="h-full w-full object-cover"
                    />
                </div>
            </motion.div>
        </motion.div>
    );
};

// --- Main Hero Component ---
const TOTAL_IMAGES = 20;
const MAX_SCROLL = 5000; // Increased for smoother, slower scrolling

// Unsplash Images
const IMAGES = [
    "https://images.unsplash.com/photo-1647887332082-36a01c09ea90?w=300&q=80",
    "https://images.unsplash.com/photo-1528155124528-06c125d81e89?w=300&q=80",
    "https://images.unsplash.com/photo-1536420124982-bd9d18fc47ed?w=300&q=80",
    "https://images.unsplash.com/photo-1656426050682-148eb5e04c24?w=300&q=80",
    "https://images.unsplash.com/photo-1589893934875-cd3bc288b275?w=300&q=80",
    "https://images.unsplash.com/photo-1695503400475-7612cd2a940a?w=300&q=80",
    "https://images.unsplash.com/photo-1564857170584-618e2724a497?w=300&q=80",
    "https://images.unsplash.com/photo-1610971441253-ab06498a0749?w=300&q=80",
    "https://images.unsplash.com/photo-1593157327221-213b1df00998?w=300&q=80",
    "https://images.unsplash.com/photo-1617213300699-f517188696ea?w=300&q=80",
    "https://images.unsplash.com/photo-1533101585792-27f81a845550?w=300&q=80",
    "https://images.unsplash.com/photo-1534180477871-5d6cc81f3920?w=300&q=80",
    "https://images.unsplash.com/photo-1598427448556-03e1e3279bd3?w=300&q=80",
    "https://images.unsplash.com/photo-1616692994673-2feb09ac5770?w=300&q=80",
    "https://images.unsplash.com/photo-1696164387079-4aa172111522?w=300&q=80",
    "https://images.unsplash.com/photo-1711645372528-cddb2c6eb565?w=300&q=80",
    "https://images.unsplash.com/photo-1590457226344-5b07fd040705?w=300&q=80",
    "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=300&q=80",
    "https://images.unsplash.com/photo-1708270272971-02463b26bddf?w=300&q=80",
    "https://images.unsplash.com/photo-1628685381913-1f355e3611b1?w=300&q=80",
];

// Helper for linear interpolation
const lerp = (start: number, end: number, t: number) => start * (1 - t) + end * t;

// Phase structure: alternating STATIC zones (content visible) and TRANSITION zones (morphing)
// 0-10%:   CIRCLE static     (above fold)    → snap at 5%
// 10-18%:  circle→scatter    (transition)
// 18-28%:  SCATTER static    (stage 1)       → snap at 23%
// 28-36%:  scatter→line      (transition)
// 36-46%:  LINE static       (stage 2)       → snap at 41%
// 46-54%:  line→circle       (transition)
// 54-64%:  CIRCLE static     (stage 3)       → snap at 59%
// 64-72%:  circle→arc        (transition)
// 72-85%:  ARC static        (stage 4)       → snap at 78%
// 85-92%:  arc→scatter       (transition)
// 92-100%: SCATTER static    (stage 5, form on top) → snap at 96%

const getPhaseInfo = (progress: number): { 
    fromPhase: AnimationPhase; 
    toPhase: AnimationPhase; 
    morphProgress: number;
    currentStage: number;
} => {
    // Static zone: Above fold (circle)
    if (progress < 0.10) {
        return { fromPhase: "circle", toPhase: "circle", morphProgress: 0, currentStage: 0 };
    }
    // Transition: circle → scatter
    if (progress < 0.18) {
        const t = (progress - 0.10) / 0.08;
        return { fromPhase: "circle", toPhase: "scatter", morphProgress: t, currentStage: 0 };
    }
    // Static zone: Stage 1 (scatter)
    if (progress < 0.28) {
        return { fromPhase: "scatter", toPhase: "scatter", morphProgress: 0, currentStage: 1 };
    }
    // Transition: scatter → line
    if (progress < 0.36) {
        const t = (progress - 0.28) / 0.08;
        return { fromPhase: "scatter", toPhase: "line", morphProgress: t, currentStage: 1 };
    }
    // Static zone: Stage 2 (line)
    if (progress < 0.46) {
        return { fromPhase: "line", toPhase: "line", morphProgress: 0, currentStage: 2 };
    }
    // Transition: line → circle
    if (progress < 0.54) {
        const t = (progress - 0.46) / 0.08;
        return { fromPhase: "line", toPhase: "circle", morphProgress: t, currentStage: 2 };
    }
    // Static zone: Stage 3 (circle)
    if (progress < 0.64) {
        return { fromPhase: "circle", toPhase: "circle", morphProgress: 0, currentStage: 3 };
    }
    // Transition: circle → arc
    if (progress < 0.72) {
        const t = (progress - 0.64) / 0.08;
        return { fromPhase: "circle", toPhase: "arc", morphProgress: t, currentStage: 3 };
    }
    // Static zone: Stage 4 (arc)
    if (progress < 0.85) {
        return { fromPhase: "arc", toPhase: "arc", morphProgress: 0, currentStage: 4 };
    }
    // Transition: arc → scatter (stage 4 → stage 5)
    if (progress < 0.92) {
        const t = (progress - 0.85) / 0.07;
        return { fromPhase: "arc", toPhase: "scatter", morphProgress: t, currentStage: 4 };
    }
    // Static zone: Stage 5 (scatter with form on top)
    return { fromPhase: "scatter", toPhase: "scatter", morphProgress: 0, currentStage: 5 };
};

export interface ScrollMorphHeroProps {
    /** Above-the-fold content (headline, subhead, credibility strip, CTA) */
    aboveFoldContent?: React.ReactNode;
    /** Stage 1 content (scattered phase) */
    stage1Content?: React.ReactNode;
    /** Stage 2 content (circle phase) */
    stage2Content?: React.ReactNode;
    /** Stage 3 content (arc phase) */
    stage3Content?: React.ReactNode;
    /** Stage 4 content (final payoff) */
    stage4Content?: React.ReactNode;
    /** Stage 5 content (form) */
    stage5Content?: React.ReactNode;
}

// Touch scroll sensitivity multiplier for mobile
const TOUCH_SENSITIVITY = 2.5;

const ScrollMorphHero = ({
    aboveFoldContent,
    stage1Content,
    stage2Content,
    stage3Content,
    stage4Content,
    stage5Content,
}: ScrollMorphHeroProps) => {
    const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
    const containerRef = useRef<HTMLDivElement>(null);
    
    // Determine if mobile based on container width (use window.innerWidth as fallback for SSR)
    const isMobile = containerSize.width > 0 
        ? containerSize.width < 768 
        : (typeof window !== 'undefined' ? window.innerWidth < 768 : false);
    
    // Don't render images until we have container dimensions
    const isContainerReady = containerSize.width > 0 && containerSize.height > 0;

    // --- Container Size ---
    useEffect(() => {
        if (!containerRef.current) return;

        const handleResize = (entries: ResizeObserverEntry[]) => {
            for (const entry of entries) {
                setContainerSize({
                    width: entry.contentRect.width,
                    height: entry.contentRect.height,
                });
            }
        };

        const observer = new ResizeObserver(handleResize);
        observer.observe(containerRef.current);

        setContainerSize({
            width: containerRef.current.offsetWidth,
            height: containerRef.current.offsetHeight,
        });

        return () => observer.disconnect();
    }, []);

    // --- Virtual Scroll Logic with Snapping ---
    const virtualScroll = useMotionValue(0);
    const scrollRef = useRef(0);
    const snapTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const isSnappingRef = useRef(false);
    
    // Momentum scrolling refs
    const velocityRef = useRef(0);
    const lastTouchTimeRef = useRef(0);
    const momentumAnimationRef = useRef<number | null>(null);

    // Snap points (as scroll values, not progress)
    // Snap to CENTER of each STATIC zone where form is complete and text visible
    const SNAP_POINTS = [
        MAX_SCROLL * 0.05,          // Above fold center (5%) - circle static
        MAX_SCROLL * 0.23,          // Stage 1 center (23%) - scatter static
        MAX_SCROLL * 0.41,          // Stage 2 center (41%) - line static
        MAX_SCROLL * 0.59,          // Stage 3 center (59%) - circle static
        MAX_SCROLL * 0.78,          // Stage 4 center (78%) - arc static
        MAX_SCROLL * 0.96,          // Stage 5 center (96%) - form static
    ];

    const snapToNearest = (currentScroll: number) => {
        // Find nearest snap point
        let nearestSnap = SNAP_POINTS[0];
        let minDistance = Math.abs(currentScroll - nearestSnap);

        for (const snap of SNAP_POINTS) {
            const distance = Math.abs(currentScroll - snap);
            if (distance < minDistance) {
                minDistance = distance;
                nearestSnap = snap;
            }
        }

        // Animate to snap point
        if (Math.abs(currentScroll - nearestSnap) > 10) {
            isSnappingRef.current = true;
            const animate = () => {
                const current = scrollRef.current;
                const diff = nearestSnap - current;
                
                if (Math.abs(diff) < 1) {
                    scrollRef.current = nearestSnap;
                    virtualScroll.set(nearestSnap);
                    isSnappingRef.current = false;
                    return;
                }

                // Faster easing toward snap point
                const step = diff * 0.25;
                scrollRef.current = current + step;
                virtualScroll.set(scrollRef.current);
                requestAnimationFrame(animate);
            };
            requestAnimationFrame(animate);
        }
    };

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const handleWheel = (e: WheelEvent) => {
            e.preventDefault();

            // Cancel any pending snap
            if (snapTimeoutRef.current) {
                clearTimeout(snapTimeoutRef.current);
            }
            isSnappingRef.current = false;

            const newScroll = Math.min(Math.max(scrollRef.current + e.deltaY, 0), MAX_SCROLL);
            scrollRef.current = newScroll;
            virtualScroll.set(newScroll);

            // Schedule snap after scroll stops (shorter delay = snappier feel)
            snapTimeoutRef.current = setTimeout(() => {
                snapToNearest(scrollRef.current);
            }, 100);
        };

        let touchStartY = 0;
        const handleTouchStart = (e: TouchEvent) => {
            touchStartY = e.touches[0].clientY;
            lastTouchTimeRef.current = performance.now();
            velocityRef.current = 0;
            
            // Cancel any pending snap or momentum animation
            if (snapTimeoutRef.current) {
                clearTimeout(snapTimeoutRef.current);
            }
            if (momentumAnimationRef.current) {
                cancelAnimationFrame(momentumAnimationRef.current);
                momentumAnimationRef.current = null;
            }
            isSnappingRef.current = false;
        };
        
        const handleTouchMove = (e: TouchEvent) => {
            const touchY = e.touches[0].clientY;
            const now = performance.now();
            const rawDelta = touchStartY - touchY;
            const deltaY = rawDelta * TOUCH_SENSITIVITY; // Apply sensitivity multiplier
            const deltaTime = now - lastTouchTimeRef.current;
            
            // Calculate velocity (pixels per ms) for momentum
            if (deltaTime > 0) {
                velocityRef.current = deltaY / deltaTime;
            }
            
            lastTouchTimeRef.current = now;
            touchStartY = touchY;

            const newScroll = Math.min(Math.max(scrollRef.current + deltaY, 0), MAX_SCROLL);
            scrollRef.current = newScroll;
            virtualScroll.set(newScroll);
        };
        
        const handleTouchEnd = () => {
            // Apply momentum with deceleration
            const applyMomentum = () => {
                // Stop momentum if velocity is too low
                if (Math.abs(velocityRef.current) < 0.1) {
                    momentumAnimationRef.current = null;
                    // Snap to nearest after momentum ends
                    snapTimeoutRef.current = setTimeout(() => {
                        snapToNearest(scrollRef.current);
                    }, 50);
                    return;
                }
                
                const delta = velocityRef.current * 16; // ~16ms per frame
                const newScroll = Math.min(Math.max(scrollRef.current + delta, 0), MAX_SCROLL);
                scrollRef.current = newScroll;
                virtualScroll.set(newScroll);
                
                // Deceleration factor (0.92 = smooth slowdown)
                velocityRef.current *= 0.92;
                
                momentumAnimationRef.current = requestAnimationFrame(applyMomentum);
            };
            
            // Only apply momentum if there's significant velocity
            if (Math.abs(velocityRef.current) > 0.3) {
                momentumAnimationRef.current = requestAnimationFrame(applyMomentum);
            } else {
                // Low velocity - just snap
                snapTimeoutRef.current = setTimeout(() => {
                    snapToNearest(scrollRef.current);
                }, 100);
            }
        };

        container.addEventListener("wheel", handleWheel, { passive: false });
        container.addEventListener("touchstart", handleTouchStart, { passive: false });
        container.addEventListener("touchmove", handleTouchMove, { passive: false });
        container.addEventListener("touchend", handleTouchEnd, { passive: false });

        return () => {
            container.removeEventListener("wheel", handleWheel);
            container.removeEventListener("touchstart", handleTouchStart);
            container.removeEventListener("touchmove", handleTouchMove);
            container.removeEventListener("touchend", handleTouchEnd);
            if (snapTimeoutRef.current) {
                clearTimeout(snapTimeoutRef.current);
            }
            if (momentumAnimationRef.current) {
                cancelAnimationFrame(momentumAnimationRef.current);
            }
        };
    }, [virtualScroll]);

    // Scroll progress: 0 to 1
    const scrollProgress = useTransform(virtualScroll, [0, MAX_SCROLL], [0, 1]);
    const smoothProgress = useSpring(scrollProgress, { stiffness: 80, damping: 25 });

    // --- Mouse Parallax ---
    const mouseX = useMotionValue(0);
    const smoothMouseX = useSpring(mouseX, { stiffness: 30, damping: 20 });

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const handleMouseMove = (e: MouseEvent) => {
            const rect = container.getBoundingClientRect();
            const relativeX = e.clientX - rect.left;

            const normalizedX = (relativeX / rect.width) * 2 - 1;
            mouseX.set(normalizedX * 100);
        };
        container.addEventListener("mousemove", handleMouseMove);
        return () => container.removeEventListener("mousemove", handleMouseMove);
    }, [mouseX]);

    // --- Random Scatter Positions (memoized) ---
    // Avoid center area where text content is displayed
    const scatterPositions = useMemo(() => {
        const minRadius = 280;  // Minimum distance from center (safe zone for text)
        const maxRadius = 500;  // Maximum scatter distance
        
        return IMAGES.map(() => {
            // Use polar coordinates to ensure minimum distance from center
            const angle = Math.random() * Math.PI * 2;
            const radius = minRadius + Math.random() * (maxRadius - minRadius);
            
            return {
                x: Math.cos(angle) * radius,
                y: Math.sin(angle) * radius * 0.7, // Slightly compressed vertically
                rotation: (Math.random() - 0.5) * 60,
                scale: 0.8 + Math.random() * 0.4,
            };
        });
    }, []);

    // --- Render Loop ---
    const [progressValue, setProgressValue] = useState(0);
    const [parallaxValue, setParallaxValue] = useState(0);

    useEffect(() => {
        const unsubscribeProgress = smoothProgress.on("change", setProgressValue);
        const unsubscribeParallax = smoothMouseX.on("change", setParallaxValue);
        return () => {
            unsubscribeProgress();
            unsubscribeParallax();
        };
    }, [smoothProgress, smoothMouseX]);

    // --- Content Opacity Transforms (aligned with static zones) ---
    // Above fold: static 0-10%, snap at 5%, fade during transition 10-18%
    const aboveFoldOpacity = useTransform(smoothProgress, [0, 0.08, 0.14], [1, 1, 0]);
    // Stage 1: static 18-28%, snap at 23%
    const stage1Opacity = useTransform(smoothProgress, [0.14, 0.20, 0.26, 0.32], [0, 1, 1, 0]);
    // Stage 2: static 36-46%, snap at 41%
    const stage2Opacity = useTransform(smoothProgress, [0.32, 0.38, 0.44, 0.50], [0, 1, 1, 0]);
    // Stage 3: static 54-64%, snap at 59%
    const stage3Opacity = useTransform(smoothProgress, [0.50, 0.56, 0.62, 0.68], [0, 1, 1, 0]);
    // Stage 4: static 72-85%, snap at 78%
    const stage4Opacity = useTransform(smoothProgress, [0.68, 0.74, 0.82, 0.88], [0, 1, 1, 0]);
    // Stage 5: static 92-100%, snap at 96% (form)
    const stage5Opacity = useTransform(smoothProgress, [0.88, 0.94, 1], [0, 1, 1]);

    // Get current phase info for card positioning
    const phaseInfo = getPhaseInfo(progressValue);

    // --- Calculate position for a card in a specific phase ---
    const getPositionForPhase = (phase: AnimationPhase, index: number) => {
        const isMobile = containerSize.width < 768;
        const minDimension = Math.min(containerSize.width, containerSize.height);

        switch (phase) {
            case "scatter": {
                const scatter = scatterPositions[index];
                return {
                    x: scatter.x,
                    y: scatter.y,
                    rotation: scatter.rotation,
                    scale: scatter.scale,
                };
            }
            case "line": {
                // Three vertical bars like a growth chart (communicating growth)
                // Bar 1: 5 images, Bar 2: 7 images, Bar 3: 8 images = 20 total
                const barSpacingX = isMobile ? 80 : 120; // Horizontal spacing between bars
                const cardSpacingY = 60; // Vertical spacing within bars
                const baseY = containerSize.height * 0.7; // Bottom of bars (center of screen)
                
                let barIndex: number;
                let posInBar: number;
                let barHeight: number;
                
                if (index < 5) {
                    // Bar 1 (left) - 5 images, shortest
                    barIndex = 0;
                    posInBar = index;
                    barHeight = 5;
                } else if (index < 12) {
                    // Bar 2 (center) - 7 images, medium
                    barIndex = 1;
                    posInBar = index - 5;
                    barHeight = 7;
                } else {
                    // Bar 3 (right) - 8 images, tallest
                    barIndex = 2;
                    posInBar = index - 12;
                    barHeight = 8;
                }
                
                // Position: bars grow upward from bottom
                const barX = (barIndex - 1) * barSpacingX; // -1, 0, 1 → left, center, right
                const barY = baseY - (posInBar * cardSpacingY); // Stack upward
                
                return { x: barX, y: barY, rotation: 90, scale: 0.9 };
            }
            case "circle": {
                // Mobile: larger radius relative to screen + minimum floor to prevent overlap
                // Desktop: keep current behavior
                const circleRadius = isMobile 
                    ? Math.max(containerSize.width * 0.52, 200)
                    : Math.min(minDimension * 0.42, 380);
                const circleAngle = (index / TOTAL_IMAGES) * 360;
                const circleRad = (circleAngle * Math.PI) / 180;
                return {
                    x: Math.cos(circleRad) * circleRadius,
                    y: Math.sin(circleRad) * circleRadius,
                    rotation: circleAngle + 90,
                    scale: isMobile ? 0.85 : 0.9,
                };
            }
            case "arc": {
                const baseRadius = Math.min(containerSize.width, containerSize.height * 1.5);
                const arcRadius = baseRadius * (isMobile ? 1.4 : 1.1);
                const arcApexY = containerSize.height * (isMobile ? 0.35 : 0.25);
                const arcCenterY = arcApexY + arcRadius;
                const spreadAngle = isMobile ? 100 : 130;
                const startAngle = -90 - (spreadAngle / 2);
                const step = spreadAngle / (TOTAL_IMAGES - 1);
                const currentArcAngle = startAngle + (index * step);
                const arcRad = (currentArcAngle * Math.PI) / 180;

                return {
                    x: Math.cos(arcRad) * arcRadius + parallaxValue,
                    y: Math.sin(arcRad) * arcRadius + arcCenterY,
                    rotation: currentArcAngle + 180, // +90 degrees from before
                    scale: isMobile ? 1.4 : 1.8,
                };
            }
            default:
                return { x: 0, y: 0, rotation: 0, scale: 1 };
        }
    };

    // Centered content class for all stages
    const centeredContentClass = "absolute z-10 flex flex-col items-center justify-center text-center pointer-events-none top-1/2 -translate-y-1/2 px-4 left-0 right-0";

    return (
        <div ref={containerRef} className="relative w-full h-full bg-sitra-gray-50 overflow-hidden">
            <div className="flex h-full w-full flex-col items-center justify-center perspective-1000">

                {/* Above-the-fold Content */}
                <motion.div
                    style={{ opacity: aboveFoldOpacity }}
                    className={`${centeredContentClass} pointer-events-auto`}
                >
                    {aboveFoldContent}
                </motion.div>

                {/* Stage 1 Content */}
                <motion.div
                    style={{ opacity: stage1Opacity }}
                    className={centeredContentClass}
                >
                    {stage1Content}
                </motion.div>

                {/* Stage 2 Content */}
                <motion.div
                    style={{ opacity: stage2Opacity }}
                    className={centeredContentClass}
                >
                    {stage2Content}
                </motion.div>

                {/* Stage 3 Content */}
                <motion.div
                    style={{ opacity: stage3Opacity }}
                    className={centeredContentClass}
                >
                    {stage3Content}
                </motion.div>

                {/* Stage 4 Content */}
                <motion.div
                    style={{ opacity: stage4Opacity }}
                    className={`${centeredContentClass} pointer-events-auto`}
                >
                    {stage4Content}
                </motion.div>

                {/* Stage 5 Content (Form) - Higher z-index to appear above scattered images */}
                <motion.div
                    style={{ opacity: stage5Opacity }}
                    className={`${centeredContentClass} pointer-events-auto z-20`}
                >
                    {stage5Content}
                </motion.div>

                {/* Main Animation Container - Only render images when container dimensions are ready */}
                <div className="relative flex items-center justify-center w-full h-full">
                    {isContainerReady && IMAGES.slice(0, TOTAL_IMAGES).map((src, i) => {
                        // Get positions for current and next phase
                        const fromPos = getPositionForPhase(phaseInfo.fromPhase, i);
                        const toPos = getPositionForPhase(phaseInfo.toPhase, i);
                        const t = phaseInfo.morphProgress;

                        // Lerp between phases
                        const target = {
                            x: lerp(fromPos.x, toPos.x, t),
                            y: lerp(fromPos.y, toPos.y, t),
                            rotation: lerp(fromPos.rotation, toPos.rotation, t),
                            scale: lerp(fromPos.scale, toPos.scale, t),
                            opacity: 1,
                        };

                        return (
                            <FlipCard
                                key={i}
                                src={src}
                                index={i}
                                total={TOTAL_IMAGES}
                                phase={phaseInfo.fromPhase}
                                target={target}
                                isMobile={isMobile}
                            />
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default ScrollMorphHero;
