"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Check,
  Share2,
  Link2,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Volume2,
  Volume1,
  VolumeX,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import UniversalVideoPlayer from "@/components/media/UniversalVideoPlayer";
import { resolveItemMedia, resolveVideoSource } from "@/lib/media/video";
import { stripHtmlAndEntities } from "@/lib/text/richText";
import { copyTextToClipboard } from "@/lib/links/lightboxShare";
import { buildShortLink } from "@/lib/links/shortLinks";

export interface LightboxImageItem {
  id?: string | number;
  title?: string;
  alt?: string;
  client?: string;
  category?: string;
  image: string;
  videoUrl?: string;
  description?: string;
}

export interface SourceRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface ImageLightboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  images: LightboxImageItem[];
  currentIndex: number;
  onNavigate?: (newIndex: number) => void;
  sourceRect?: SourceRect | DOMRect | null;
  /** Shows a "Copy link" button; the page must call useLightboxDeepLink to honour the link. */
  shareable?: boolean;
  /** Names this gallery in the copied link so only it reopens the item (use the same value in useLightboxDeepLink). */
  shareScope?: string;
}

function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "0:00";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function ImageLightboxModal({
  isOpen,
  onClose,
  images,
  currentIndex,
  onNavigate,
  sourceRect,
  shareable = false,
  shareScope,
}: ImageLightboxModalProps) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Video State
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoCardContainerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isControlsVisible, setIsControlsVisible] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [hoverProgress, setHoverProgress] = useState<number | null>(null);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [centerSplashIcon, setCenterSplashIcon] = useState<"play" | "pause" | null>(null);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);

  // Orientation and device viewport tracking
  const [videoOrientation, setVideoOrientation] = useState<"landscape" | "portrait">("landscape");
  const [isPortraitViewport, setIsPortraitViewport] = useState(false);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  // Decided once when expanding (landscape video on a portrait screen) and kept until exit, so
  // viewport resizes caused by entering fullscreen cannot switch it off. Cleared if the device
  // genuinely turns to landscape (orientation lock succeeded).
  const [rotateOnExpand, setRotateOnExpand] = useState(false);
  const isRotatedLandscape = isFullscreen && rotateOnExpand;

  const autoHideTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const splashTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const controlsShownAtRef = useRef<number>(0);

  const currentItem = images[currentIndex] || images[0];
  const { isVideo: isVideoItem, videoUrl: resolvedVideoUrl, imageUrl: resolvedImageUrl } = resolveItemMedia(currentItem);
  const activeMediaUrl = isVideoItem ? resolvedVideoUrl : resolvedImageUrl || currentItem?.image || currentItem?.videoUrl;

  const videoInfo = useMemo(() => {
    return isVideoItem ? resolveVideoSource(resolvedVideoUrl) : null;
  }, [isVideoItem, resolvedVideoUrl]);

  const isHtml5Video = isVideoItem && videoInfo && !videoInfo.isIframe;

  // Unified overlay visibility for video popups:
  // Hidden by default when playing; visible on click/tap, hover, when paused, during scrubbing, or speed menu.
  const isOverlayVisible = isVideoItem
    ? (isControlsVisible || !isPlaying || isScrubbing || showSpeedMenu)
    : true;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  };

  const canShare = shareable && currentItem?.id !== undefined && currentItem?.id !== null;

  const handleShare = useCallback(async () => {
    if (!canShare) return;
    const url = buildShortLink({ pathname: window.location.pathname, itemId: currentItem.id as string | number, scope: shareScope });
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: currentItem.title ? stripHtmlAndEntities(currentItem.title) : undefined,
          url,
        });
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
      }
    }
    const ok = await copyTextToClipboard(url);
    showToast(ok ? "Link copied" : "Couldn't copy link");
  }, [canShare, currentItem, shareScope]);

  // Always copies the link (no share sheet)
  const handleCopyLink = useCallback(async () => {
    if (!canShare) return;
    const url = buildShortLink({ pathname: window.location.pathname, itemId: currentItem.id as string | number, scope: shareScope });
    const ok = await copyTextToClipboard(url);
    showToast(ok ? "Link copied" : "Couldn't copy link");
  }, [canShare, currentItem, shareScope]);

  // Monitor viewport size and orientation
  useEffect(() => {
    const handleResize = () => {
      if (typeof window === "undefined") return;
      const width = window.innerWidth;
      const height = window.innerHeight;
      const isPortrait = height > width;
      setIsPortraitViewport(isPortrait);
      setViewportSize({ width, height });
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
    };
  }, []);

  // Reset video state on slide change
  useEffect(() => {
    setCurrentTime(0);
    setDuration(0);
    setBufferedPercent(0);
    setIsPlaying(true);
    setIsControlsVisible(false);
    setShowSpeedMenu(false);
    setCenterSplashIcon(null);
    if (autoHideTimeoutRef.current) clearTimeout(autoHideTimeoutRef.current);
    if (videoInfo?.type === "instagram") {
      setVideoOrientation("portrait");
    } else {
      setVideoOrientation("landscape");
    }
  }, [currentIndex, resolvedVideoUrl, videoInfo?.type]);

  // Auto-hide controls logic
  const triggerUserActivity = useCallback((durationMs = 3500) => {
    setIsControlsVisible(true);
    controlsShownAtRef.current = Date.now();
    if (autoHideTimeoutRef.current) {
      clearTimeout(autoHideTimeoutRef.current);
    }
    if (isPlaying && !isScrubbing && !showSpeedMenu) {
      autoHideTimeoutRef.current = setTimeout(() => {
        setIsControlsVisible(false);
      }, durationMs);
    }
  }, [isPlaying, isScrubbing, showSpeedMenu]);

  // Auto-hide controls after user resumes playback or when controls are made visible
  useEffect(() => {
    if (isPlaying && isControlsVisible && !isScrubbing && !showSpeedMenu) {
      if (autoHideTimeoutRef.current) clearTimeout(autoHideTimeoutRef.current);
      autoHideTimeoutRef.current = setTimeout(() => {
        setIsControlsVisible(false);
      }, 3500);
    }
  }, [isPlaying, isControlsVisible, isScrubbing, showSpeedMenu]);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (autoHideTimeoutRef.current) clearTimeout(autoHideTimeoutRef.current);
    };
  }, []);

  // Desktop hover interactions
  const handleMouseEnter = useCallback(() => {
    if (!isVideoItem) return;
    if (typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches) {
      triggerUserActivity(3500);
    }
  }, [isVideoItem, triggerUserActivity]);

  const handleMouseMove = useCallback(() => {
    if (!isVideoItem) return;
    if (typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches) {
      triggerUserActivity(3500);
    }
  }, [isVideoItem, triggerUserActivity]);

  const handleMouseLeave = useCallback(() => {
    if (!isVideoItem) return;
    if (typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches) {
      if (isPlaying && !isScrubbing && !showSpeedMenu) {
        if (autoHideTimeoutRef.current) clearTimeout(autoHideTimeoutRef.current);
        setIsControlsVisible(false);
      }
    }
  }, [isVideoItem, isPlaying, isScrubbing, showSpeedMenu]);

  // Fullscreen change listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isFs = !!document.fullscreenElement;
      setIsFullscreen(isFs);
      if (!isFs) {
        setRotateOnExpand(false);
        if (screen.orientation && typeof (screen.orientation as any).unlock === "function") {
          try {
            (screen.orientation as any).unlock();
          } catch {}
        }
      }
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
    };
  }, []);

  const triggerSplash = (icon: "play" | "pause") => {
    setCenterSplashIcon(icon);
    if (splashTimeoutRef.current) clearTimeout(splashTimeoutRef.current);
    splashTimeoutRef.current = setTimeout(() => {
      setCenterSplashIcon(null);
    }, 600);
  };

  // Play / Pause toggle
  const togglePlayPause = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;

    if (vid.paused || vid.ended) {
      vid.play().then(() => {
        setIsPlaying(true);
        triggerSplash("play");
      }).catch(() => {});
    } else {
      vid.pause();
      setIsPlaying(false);
      triggerSplash("pause");
      setIsControlsVisible(true);
    }
  }, []);

  // Handle tap / click on video display area
  const handleVideoClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isVideoItem) return;

    // 1. If controls are hidden: reveal controls & title without pausing
    if (!isControlsVisible) {
      triggerUserActivity(3500);
      return;
    }

    // 2. Prevent instant toggle-back from rapid touch event bursts (< 400ms)
    if (Date.now() - controlsShownAtRef.current < 400) {
      return;
    }

    // 3. If video is paused, tapping/clicking anywhere resumes playback
    if (!isPlaying) {
      if (isHtml5Video) togglePlayPause();
      triggerUserActivity(3500);
      return;
    }

    // 4. Video is playing AND controls are already visible:
    // On touch devices / mobile & tablet view: tapping video screen hides controls & title
    const isTouch =
      typeof window !== "undefined" &&
      ("ontouchstart" in window || navigator.maxTouchPoints > 0 || window.innerWidth < 1024);

    if (isTouch) {
      setIsControlsVisible(false);
      if (autoHideTimeoutRef.current) clearTimeout(autoHideTimeoutRef.current);
    } else {
      // On desktop with mouse: clicking video toggles play/pause
      if (isHtml5Video) {
        togglePlayPause();
      }
    }
  }, [isVideoItem, isControlsVisible, isPlaying, isHtml5Video, triggerUserActivity, togglePlayPause]);

  // Mute / Unmute toggle
  const toggleMute = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    const newMuted = !vid.muted;
    vid.muted = newMuted;
    setIsMuted(newMuted);
    if (newMuted) {
      setVolume(0);
    } else {
      vid.volume = vid.volume || 1;
      setVolume(vid.volume);
    }
  }, []);

  // Volume slider change
  const handleVolumeChange = useCallback((newVol: number) => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.volume = newVol;
    setVolume(newVol);
    if (newVol === 0) {
      vid.muted = true;
      setIsMuted(true);
    } else if (vid.muted) {
      vid.muted = false;
      setIsMuted(false);
    }
  }, []);

  // Skip relative seconds (+/-)
  const handleSkipSeconds = useCallback((delta: number) => {
    const vid = videoRef.current;
    if (!vid) return;
    const target = Math.max(0, Math.min(vid.duration || 0, vid.currentTime + delta));
    vid.currentTime = target;
    setCurrentTime(target);
    triggerUserActivity();
  }, [triggerUserActivity]);

  // Speed change
  const handleSpeedChange = useCallback((speed: number) => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.playbackRate = speed;
    setPlaybackRate(speed);
    setShowSpeedMenu(false);
    showToast(`${speed}x Speed`);
  }, []);

  // Fullscreen & Orientation toggle
  const toggleFullscreen = useCallback(async () => {
    const container = videoCardContainerRef.current;
    if (!container) return;

    const isCurrentlyFs = isFullscreen || isRotatedLandscape || !!document.fullscreenElement;

    if (!isCurrentlyFs) {
      const isPortrait = window.innerHeight > window.innerWidth;
      const shouldRotate = videoOrientation === "landscape" && isPortrait;
      setRotateOnExpand(shouldRotate);

      // On touch devices the browser's native fullscreen shows an unremovable system toast
      // ("Drag from top and swipe ... to exit full screen"), so use the CSS-only fullscreen
      // layout there. Native fullscreen is kept for desktop.
      const isTouchDevice =
        typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;

      // 2. Try native / DOM fullscreen (desktop only)
      if (!isTouchDevice) {
        try {
          if (container.requestFullscreen) {
            await container.requestFullscreen();
          } else if ((container as any).webkitRequestFullscreen) {
            (container as any).webkitRequestFullscreen();
          }
        } catch (err) {
          // Fallback to CSS layout
        }
      }

      // 3. Try Screen Orientation API lock to landscape (needs native fullscreen, so desktop only)
      if (!isTouchDevice && shouldRotate && screen.orientation && typeof (screen.orientation as any).lock === "function") {
        try {
          await (screen.orientation as any).lock("landscape");
          // Device really turned to landscape; no CSS rotation needed.
          setRotateOnExpand(false);
        } catch {
          // Handled gracefully by CSS rotation
        }
      }

      setIsFullscreen(true);
    } else {
      // Exit fullscreen & revert rotation
      setRotateOnExpand(false);
      setIsFullscreen(false);

      if (screen.orientation && typeof (screen.orientation as any).unlock === "function") {
        try {
          (screen.orientation as any).unlock();
        } catch {}
      }

      try {
        if (document.fullscreenElement) {
          if (document.exitFullscreen) {
            await document.exitFullscreen();
          } else if ((document as any).webkitExitFullscreen) {
            (document as any).webkitExitFullscreen();
          }
        }
      } catch (err) {}
    }
  }, [isFullscreen, isRotatedLandscape, videoOrientation]);

  // Clean close handler
  const handleClose = useCallback(() => {
    setRotateOnExpand(false);
    setIsFullscreen(false);
    if (screen.orientation && typeof (screen.orientation as any).unlock === "function") {
      try {
        (screen.orientation as any).unlock();
      } catch {}
    }
    if (document.fullscreenElement) {
      try {
        document.exitFullscreen?.().catch(() => {});
      } catch {}
    }
    onClose();
  }, [onClose]);

  // Browser Back closes the popup instead of leaving the page: opening pushes a history entry,
  // and Back (popstate) pops it and closes. Closing by other means (X, Esc, backdrop) removes
  // the entry again so history stays clean.
  const handleCloseRef = useRef(handleClose);
  handleCloseRef.current = handleClose;
  const unmountedRef = useRef(false);

  // Declared before the history effect so its cleanup runs first on unmount.
  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    let pushed = false;
    let poppedByUser = false;

    const onPopState = () => {
      poppedByUser = true;
      handleCloseRef.current();
    };

    // Deferred so React StrictMode's fake mount/unmount never touches history.
    const pushTimer = setTimeout(() => {
      window.history.pushState({ ...window.history.state, __lightbox: true }, "");
      pushed = true;
      window.addEventListener("popstate", onPopState);
    }, 0);

    return () => {
      clearTimeout(pushTimer);
      window.removeEventListener("popstate", onPopState);
      // Don't rewind when the component unmounted because of a real navigation.
      if (pushed && !poppedByUser && !unmountedRef.current && window.history.state?.__lightbox) {
        window.history.back();
      }
    };
  }, [isOpen]);

  // Progress Bar Scrubbing Calculations with 90-degree rotation support
  const calculateScrubPosition = useCallback((clientX: number, clientY?: number) => {
    if (!progressBarRef.current) return 0;
    const rect = progressBarRef.current.getBoundingClientRect();
    if (isRotatedLandscape && clientY !== undefined) {
      const clampedY = Math.max(0, Math.min(rect.height, clientY - rect.top));
      return rect.height > 0 ? clampedY / rect.height : 0;
    }
    const clampedX = Math.max(0, Math.min(rect.width, clientX - rect.left));
    return rect.width > 0 ? clampedX / rect.width : 0;
  }, [isRotatedLandscape]);

  const handleProgressBarMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const vid = videoRef.current;
    if (!vid || !duration) return;

    setIsScrubbing(true);
    setIsControlsVisible(true);
    const fraction = calculateScrubPosition(e.clientX, e.clientY);
    const targetTime = fraction * duration;
    vid.currentTime = targetTime;
    setCurrentTime(targetTime);

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const moveFraction = calculateScrubPosition(moveEvent.clientX, moveEvent.clientY);
      const moveTime = moveFraction * duration;
      vid.currentTime = moveTime;
      setCurrentTime(moveTime);
    };

    const handleMouseUp = () => {
      setIsScrubbing(false);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      triggerUserActivity();
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  const handleProgressBarMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!duration) return;
    const fraction = calculateScrubPosition(e.clientX, e.clientY);
    setHoverProgress(fraction * 100);
    setHoverTime(fraction * duration);
  };

  const handleProgressBarMouseLeave = () => {
    setHoverProgress(null);
    setHoverTime(null);
  };

  const handleProgressBarTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const vid = videoRef.current;
    if (!vid || !duration || e.touches.length === 0) return;

    setIsScrubbing(true);
    setIsControlsVisible(true);
    const touch = e.touches[0];
    const fraction = calculateScrubPosition(touch.clientX, touch.clientY);
    const targetTime = fraction * duration;
    vid.currentTime = targetTime;
    setCurrentTime(targetTime);

    const handleTouchMove = (moveEvent: TouchEvent) => {
      if (moveEvent.touches.length === 0) return;
      const moveTouch = moveEvent.touches[0];
      const moveFraction = calculateScrubPosition(moveTouch.clientX, moveTouch.clientY);
      const moveTime = moveFraction * duration;
      vid.currentTime = moveTime;
      setCurrentTime(moveTime);
    };

    const handleTouchEnd = () => {
      setIsScrubbing(false);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      triggerUserActivity();
    };

    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
  };

  // Video Native Event Handlers
  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid || isScrubbing) return;
    setCurrentTime(vid.currentTime);

    // Calculate buffer
    if (vid.buffered.length > 0 && vid.duration > 0) {
      try {
        const bufferedEnd = vid.buffered.end(vid.buffered.length - 1);
        setBufferedPercent(Math.min(100, (bufferedEnd / vid.duration) * 100));
      } catch {
        // ignore buffer errors
      }
    }
  };

  const handleLoadedMetadata = (e?: React.SyntheticEvent<HTMLVideoElement, Event>) => {
    const vid = videoRef.current || (e?.currentTarget as HTMLVideoElement | null);
    if (vid) {
      setDuration(vid.duration || 0);
      setIsMuted(vid.muted);
      setVolume(vid.volume);
      setPlaybackRate(vid.playbackRate || 1);
      if (vid.videoWidth && vid.videoHeight) {
        setVideoOrientation(vid.videoWidth >= vid.videoHeight ? "landscape" : "portrait");
      }
    }
  };

  const handlePrev = useCallback(() => {
    if (images.length <= 1) return;
    const newIdx = currentIndex === 0 ? images.length - 1 : currentIndex - 1;
    onNavigate?.(newIdx);
  }, [currentIndex, images.length, onNavigate]);

  const handleNext = useCallback(() => {
    if (images.length <= 1) return;
    const newIdx = currentIndex === images.length - 1 ? 0 : currentIndex + 1;
    onNavigate?.(newIdx);
  }, [currentIndex, images.length, onNavigate]);

  // Keyboard controls
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || "").toLowerCase();
      if (activeTag === "input" || activeTag === "textarea") return;

      if (e.key === "Escape") {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else {
          handleClose();
        }
      } else if (e.key === " " || e.key === "k" || e.key === "K") {
        if (isHtml5Video) {
          e.preventDefault();
          togglePlayPause();
        }
      } else if (e.key === "m" || e.key === "M") {
        if (isHtml5Video) {
          e.preventDefault();
          toggleMute();
        }
      } else if (e.key === "f" || e.key === "F") {
        if (isHtml5Video) {
          e.preventDefault();
          toggleFullscreen();
        }
      } else if (e.key === "ArrowLeft") {
        if (isHtml5Video && duration > 0 && !e.shiftKey) {
          e.preventDefault();
          handleSkipSeconds(-5);
        } else {
          handlePrev();
        }
      } else if (e.key === "ArrowRight") {
        if (isHtml5Video && duration > 0 && !e.shiftKey) {
          e.preventDefault();
          handleSkipSeconds(5);
        } else {
          handleNext();
        }
      } else if (e.key === "ArrowUp") {
        if (isHtml5Video) {
          e.preventDefault();
          handleVolumeChange(Math.min(1, volume + 0.1));
        }
      } else if (e.key === "ArrowDown") {
        if (isHtml5Video) {
          e.preventDefault();
          handleVolumeChange(Math.max(0, volume - 0.1));
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleClose, handlePrev, handleNext, isHtml5Video, duration, volume, togglePlayPause, toggleMute, toggleFullscreen, handleSkipSeconds, handleVolumeChange, isRotatedLandscape]);

  // Morph animation setup: map source thumbnail rect into modal center
  const initialMotion = useMemo(() => {
    if (!sourceRect || typeof window === "undefined") {
      return { opacity: 0, scale: 0.88, borderRadius: "16px" };
    }

    const windowW = window.innerWidth;
    const windowH = window.innerHeight;

    const sourceCenterX = sourceRect.left + sourceRect.width / 2;
    const sourceCenterY = sourceRect.top + sourceRect.height / 2;

    const targetCenterX = windowW / 2;
    const targetCenterY = windowH / 2;

    const deltaX = sourceCenterX - targetCenterX;
    const deltaY = sourceCenterY - targetCenterY;

    const estimatedTargetW = Math.min(windowW * 0.88, 1100);
    const scale = Math.max(0.12, Math.min(1, sourceRect.width / estimatedTargetW));

    return {
      x: deltaX,
      y: deltaY,
      scale: scale,
      opacity: 0.95,
      borderRadius: "6px",
    };
  }, [sourceRect]);

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  // Custom rotated dimensions for landscape mode on portrait screens
  const containerStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (isRotatedLandscape && viewportSize.width > 0 && viewportSize.height > 0) {
      return {
        width: `${viewportSize.height}px`,
        height: `${viewportSize.width}px`,
        maxWidth: `${viewportSize.height}px`,
        maxHeight: `${viewportSize.width}px`,
      };
    }
    return undefined;
  }, [isRotatedLandscape, viewportSize]);

  return (
    <AnimatePresence>
      {isOpen && currentItem && (
        <motion.div
          key="lightbox-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className={`fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-md select-none ${
            isFullscreen || isRotatedLandscape ? "!p-0" : "p-4 sm:p-6 md:p-10"
          }`}
          onClick={handleClose}
        >
          {/* ── Toast Notification ── */}
          {toastMessage && (
            <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50 bg-black/85 text-white px-4 py-2 rounded-full shadow-2xl font-dm-sans text-[13px] sm:text-sm font-medium border border-white/20 animate-in fade-in slide-in-from-top-3 duration-200 flex items-center gap-2 pointer-events-none backdrop-blur-lg">
              <Check className="w-4 h-4 text-emerald-400" />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* ── Centered Card Container ── */}
          <motion.div
            ref={videoCardContainerRef}
            key="lightbox-card-container"
            initial={initialMotion}
            animate={{
              x: 0,
              y: 0,
              scale: 1,
              rotate: isRotatedLandscape ? 90 : 0,
              opacity: 1,
              borderRadius: isFullscreen || isRotatedLandscape ? "0px" : "16px",
            }}
            style={containerStyle}
            exit={{
              opacity: 0,
              scale: 0.85,
              transition: { duration: 0.25, ease: "easeIn" },
            }}
            transition={{
              duration: 0.35,
              ease: [0.16, 1, 0.3, 1],
            }}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            className={`group relative ${
              isFullscreen || isRotatedLandscape
                ? "w-full h-full max-w-none max-h-none rounded-none border-0"
                : "max-w-[92vw] max-h-[86vh] rounded-2xl border border-white/15 shadow-[0_25px_70px_rgba(0,0,0,0.95)]"
            } overflow-hidden flex items-center justify-center cursor-default shrink-0 origin-center bg-black`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Intrinsic Video or Image */}
            {isVideoItem ? (
              <div
                className={`relative ${
                  videoInfo?.type === "instagram" || videoOrientation === "portrait"
                    ? "w-[380px] sm:w-[420px] max-w-[90vw] aspect-[9/16] max-h-[85vh]"
                    : "w-[90vw] sm:w-[85vw] md:w-[80vw] max-w-[1100px] aspect-video max-h-[82vh]"
                } ${
                  isFullscreen || isRotatedLandscape ? "!w-full !h-full !max-w-none !max-h-none !aspect-auto" : ""
                } bg-black rounded-xl overflow-hidden flex items-center justify-center group/player`}
                onClick={handleVideoClick}
              >
                <UniversalVideoPlayer
                  key={resolvedVideoUrl}
                  videoRef={videoRef}
                  src={resolvedVideoUrl}
                  poster={resolvedImageUrl}
                  variant="lightbox"
                  controls={videoInfo?.isIframe ? true : false}
                  autoPlay={true}
                  loop={false}
                  playsInline={true}
                  onTimeUpdate={handleTimeUpdate}
                  onLoadedMetadata={handleLoadedMetadata}
                  onPlay={(e) => {
                    setIsPlaying(true);
                    setIsMuted(e.currentTarget.muted);
                    setVolume(e.currentTarget.muted ? 0 : e.currentTarget.volume);
                  }}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => {
                    setIsPlaying(false);
                    setIsControlsVisible(true);
                  }}
                  className="w-full h-full"
                  videoClassName="w-full h-full object-contain !max-w-none !max-h-none"
                />

                {/* Center Splash Play/Pause Animation for HTML5 video */}
                {isHtml5Video && centerSplashIcon && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30 animate-in fade-in zoom-in-75 duration-200">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-black/60 backdrop-blur-md border border-white/30 flex items-center justify-center text-white shadow-2xl">
                      {centerSplashIcon === "play" ? (
                        <Play className="w-8 h-8 sm:w-10 sm:h-10 fill-current ml-1 text-white" />
                      ) : (
                        <Pause className="w-8 h-8 sm:w-10 sm:h-10 fill-current text-white" />
                      )}
                    </div>
                  </div>
                )}

                {/* ════════════════════════════════════════════════════════════════
                    CUSTOM VIDEO CONTROLS BAR (For HTML5 / Direct Video Streams)
                   ════════════════════════════════════════════════════════════════ */}
                {isHtml5Video && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    onPointerDown={() => {
                      if (isOverlayVisible) triggerUserActivity(3500);
                    }}
                    aria-hidden={!isOverlayVisible}
                    className={`absolute bottom-0 inset-x-0 z-40 px-3 sm:px-5 py-3 sm:py-4 flex flex-col gap-2 bg-gradient-to-t from-black/95 via-black/75 to-transparent transition-opacity duration-300 ${
                      isOverlayVisible ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                    }`}
                  >
                    {/* 1. Progress Bar / Timeline Scrubber */}
                    <div
                      ref={progressBarRef}
                      onMouseDown={handleProgressBarMouseDown}
                      onMouseMove={handleProgressBarMouseMove}
                      onMouseLeave={handleProgressBarMouseLeave}
                      onTouchStart={handleProgressBarTouchStart}
                      className="group/progress relative w-full h-6 flex items-center cursor-pointer select-none py-1"
                      title="Seek"
                    >
                      {/* Background Bar Track */}
                      <div className="relative w-full h-1.5 group-hover/progress:h-2.5 bg-white/25 rounded-full overflow-hidden transition-all duration-150 backdrop-blur-sm">
                        {/* Buffer Loaded Bar */}
                        <div
                          className="absolute top-0 left-0 h-full bg-white/35 rounded-full transition-all duration-300"
                          style={{ width: `${bufferedPercent}%` }}
                        />
                        {/* Played Progress Bar */}
                        <div
                          className="absolute top-0 left-0 h-full bg-gradient-to-r from-[#267298] via-[#3D7D9E] to-white rounded-full transition-all"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>

                      {/* Hover Position & Tooltip */}
                      {hoverProgress !== null && hoverTime !== null && (
                        <>
                          <div
                            className="absolute top-1/2 -translate-y-1/2 w-0.5 h-3 bg-white pointer-events-none"
                            style={{ left: `${hoverProgress}%` }}
                          />
                          <div
                            className="absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded bg-black/90 text-white font-mono text-[11px] border border-white/20 pointer-events-none shadow-lg backdrop-blur-md"
                            style={{ left: `${hoverProgress}%` }}
                          >
                            {formatTime(hoverTime)}
                          </div>
                        </>
                      )}

                      {/* Scrub Handle (glowing dot) */}
                      <div
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)] opacity-0 group-hover/progress:opacity-100 transition-opacity pointer-events-none"
                        style={{ left: `${progressPercent}%` }}
                      />
                    </div>

                    {/* 2. Controls Toolbar Bottom Row */}
                    <div className="flex items-center justify-between text-white text-xs sm:text-sm select-none gap-2">
                      {/* Left Group: Play, Skips, Mute, Time */}
                      <div className="flex items-center gap-1 sm:gap-2">
                        {/* Play / Pause Button */}
                        <button
                          type="button"
                          onClick={togglePlayPause}
                          aria-label={isPlaying ? "Pause" : "Play"}
                          className="w-8 h-8 rounded-full hover:bg-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
                          title={isPlaying ? "Pause (Space/K)" : "Play (Space/K)"}
                        >
                          {isPlaying ? (
                            <Pause className="w-4 h-4 fill-current" />
                          ) : (
                            <Play className="w-4 h-4 fill-current ml-0.5" />
                          )}
                        </button>

                        {/* Rewind 10s */}
                        <button
                          type="button"
                          onClick={() => handleSkipSeconds(-10)}
                          aria-label="Rewind 10 seconds"
                          className="w-8 h-8 rounded-full hover:bg-white/15 text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer relative"
                          title="Rewind 10s"
                        >
                          <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </button>

                        {/* Forward 10s */}
                        <button
                          type="button"
                          onClick={() => handleSkipSeconds(10)}
                          aria-label="Forward 10 seconds"
                          className="w-8 h-8 rounded-full hover:bg-white/15 text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer relative"
                          title="Forward 10s"
                        >
                          <RotateCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </button>

                        {/* Volume / Mute Controls */}
                        <div className="flex items-center group/vol">
                          <button
                            type="button"
                            onClick={toggleMute}
                            aria-label={isMuted ? "Unmute" : "Mute"}
                            className="w-8 h-8 rounded-full hover:bg-white/15 text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                            title={isMuted ? "Unmute (M)" : "Mute (M)"}
                          >
                            {isMuted || volume === 0 ? (
                              <VolumeX className="w-4 h-4" />
                            ) : volume < 0.5 ? (
                              <Volume1 className="w-4 h-4" />
                            ) : (
                              <Volume2 className="w-4 h-4" />
                            )}
                          </button>

                          {/* Desktop volume slider revealed on hover */}
                          <div className="w-0 group-hover/vol:w-16 overflow-hidden transition-all duration-200 hidden sm:flex items-center pl-1">
                            <input
                              type="range"
                              min="0"
                              max="1"
                              step="0.05"
                              value={isMuted ? 0 : volume}
                              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                              className="w-14 h-1 accent-[#4DB2E0] bg-white/30 rounded-lg cursor-pointer"
                              title="Volume"
                            />
                          </div>
                        </div>

                        {/* Time Counter */}
                        <div className="font-mono text-[11px] sm:text-xs text-white/80 ml-1">
                          <span>{formatTime(currentTime)}</span>
                          <span className="text-white/40 mx-1">/</span>
                          <span>{formatTime(duration)}</span>
                        </div>
                      </div>

                      {/* Right Group: Playback Speed, Rotate, & Fullscreen */}
                      <div className="flex items-center gap-1 sm:gap-2">
                        {/* Playback Speed Menu */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                            aria-label="Playback Speed"
                            className="px-2 py-1 rounded-md hover:bg-white/15 text-white/85 hover:text-white font-mono text-xs font-semibold flex items-center transition-colors cursor-pointer"
                            title="Playback Speed"
                          >
                            {playbackRate === 1 ? "1x" : `${playbackRate}x`}
                          </button>

                          {/* Speed Selection Popover */}
                          {showSpeedMenu && (
                            <div className="absolute bottom-full right-0 mb-2 py-1.5 w-24 bg-black/95 border border-white/20 rounded-xl shadow-2xl backdrop-blur-xl flex flex-col z-50 animate-in fade-in zoom-in-95 duration-150">
                              <div className="px-3 py-1 text-[10px] uppercase font-semibold text-white/40 tracking-wider">
                                Speed
                              </div>
                              {[0.5, 0.75, 1, 1.25, 1.5, 2].map((speed) => (
                                <button
                                  key={speed}
                                  type="button"
                                  onClick={() => handleSpeedChange(speed)}
                                  className={`px-3 py-1 text-[13px] sm:text-xs font-medium text-left hover:bg-white/20 transition-colors cursor-pointer ${
                                    playbackRate === speed
                                      ? "text-[#4DB2E0] font-bold bg-white/10"
                                      : "text-white/80"
                                  }`}
                                >
                                  {speed}x
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Fullscreen Button */}
                        <button
                          type="button"
                          onClick={toggleFullscreen}
                          aria-label={isFullscreen || isRotatedLandscape ? "Exit Fullscreen" : "Fullscreen"}
                          className="w-8 h-8 rounded-full hover:bg-white/15 text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                          title={isFullscreen || isRotatedLandscape ? "Exit Fullscreen (F)" : "Fullscreen (F)"}
                        >
                          {isFullscreen || isRotatedLandscape ? (
                            <Minimize2 className="w-4 h-4" />
                          ) : (
                            <Maximize2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <motion.img
                key={activeMediaUrl}
                initial={{ opacity: 0.7 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.25 }}
                src={activeMediaUrl}
                alt={currentItem?.alt || currentItem?.title || "Image preview"}
                className="max-w-[90vw] max-h-[85vh] w-auto h-auto object-contain block select-none pointer-events-none"
              />
            )}

            {/* Top Vignette Gradient Overlay */}
            <div
              className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/90 via-black/40 to-transparent transition-opacity duration-300 ${
                isOverlayVisible ? "opacity-100" : "opacity-0"
              }`}
            />

            {/* Bottom Vignette Gradient Overlay for Image items */}
            {!isVideoItem && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/90 via-black/40 to-transparent opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300" />
            )}

            {/* ── Top-Right Close Button Inside Card ── */}
            <div
              className={`absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-50 flex items-center gap-2 transition-opacity duration-300 ${
                isOverlayVisible ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
              }`}
            >
              {canShare && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCopyLink();
                  }}
                  aria-label="Copy link"
                  title="Copy link"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/60 hover:bg-black/85 border border-white/25 hover:border-white/50 text-white flex items-center justify-center backdrop-blur-md transition-all duration-300 cursor-pointer shadow-lg active:scale-95 shrink-0"
                >
                  <Link2 className="w-[18px] h-[18px]" />
                </button>
              )}
              {canShare && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleShare();
                  }}
                  aria-label="Share"
                  title="Share"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/60 hover:bg-black/85 border border-white/25 hover:border-white/50 text-white flex items-center justify-center backdrop-blur-md transition-all duration-300 cursor-pointer shadow-lg active:scale-95 shrink-0"
                >
                  <Share2 className="w-[18px] h-[18px]" />
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleClose();
                }}
                aria-label="Close"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/60 hover:bg-black/85 border border-white/25 hover:border-white/50 text-white flex items-center justify-center backdrop-blur-md transition-all duration-300 cursor-pointer shadow-lg active:scale-95 shrink-0"
              >
                <X className="w-5 h-5 transition-transform duration-200 hover:rotate-90" />
              </button>
            </div>

            {/* ── Optional Title/Client at Top-Left Inside Card ── */}
            {(currentItem.title || currentItem.client) && (
              <div
                className={`absolute top-3.5 left-3.5 sm:top-4 sm:left-5 z-40 flex flex-col transition-opacity duration-300 pointer-events-none max-w-[calc(100%-55px)] sm:max-w-[70%] ${
                  isOverlayVisible ? "opacity-100" : "opacity-0"
                }`}
              >
                {currentItem.title && (
                  <h3 className="font-schibsted-grotesk font-semibold text-[14px] sm:text-[15px] md:text-base text-white drop-shadow-md line-clamp-2 break-words !text-white">
                    {stripHtmlAndEntities(currentItem.title)}
                  </h3>
                )}
                {currentItem.client && (
                  <p className="font-schibsted-grotesk font-medium text-[11px] sm:text-[12px] md:text-xs uppercase tracking-wider text-white/90 drop-shadow-sm mt-0.5 line-clamp-2 break-words !text-white">
                    {stripHtmlAndEntities(currentItem.client)}
                  </p>
                )}
              </div>
            )}

            {/* ── Previous Navigation Arrow Inside Image (Hidden for Video) ── */}
            {!isVideoItem && images.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrev();
                }}
                aria-label="Previous"
                className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-40 w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 border border-white/20 text-white flex items-center justify-center backdrop-blur-md opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all duration-300 cursor-pointer shadow-lg active:scale-95"
              >
                <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            )}

            {/* ── Next Navigation Arrow Inside Image (Hidden for Video) ── */}
            {!isVideoItem && images.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNext();
                }}
                aria-label="Next"
                className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-40 w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 border border-white/20 text-white flex items-center justify-center backdrop-blur-md opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all duration-300 cursor-pointer shadow-lg active:scale-95"
              >
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
