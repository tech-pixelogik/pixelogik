"use client";

import React, { useRef, useEffect, useState } from "react";
import { resolveVideoSource, VideoSourceInfo } from "@/lib/media/video";
import HlsVideoPlayer from "@/components/media/HlsVideoPlayer";
import VideoLoadingShell from "@/components/media/VideoLoadingShell";

export interface UniversalVideoPlayerProps {
  src?: string;
  poster?: string;
  /** Alt text describing the poster image (SEO + accessibility) */
  posterAlt?: string;
  hlsUrl?: string;
  fallbackMp4?: string;
  variant?: "background" | "lightbox" | "card" | "fill";
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  controls?: boolean;
  playsInline?: boolean;
  preload?: "auto" | "metadata" | "none";
  className?: string;
  style?: React.CSSProperties;
  iframeClassName?: string;
  videoClassName?: string;
  videoRef?: React.Ref<HTMLVideoElement>;
  onLoadedData?: () => void;
  onLoadedMetadata?: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => void;
  onTimeUpdate?: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => void;
  onPlay?: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => void;
  onPause?: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => void;
  onEnded?: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => void;
  onVolumeChange?: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => void;
  onProgress?: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => void;
  onWaiting?: () => void;
  onPlaying?: () => void;
  onClick?: (e: React.MouseEvent) => void;
  /** Always play the highest-quality HLS level (admin previews) */
  maxQuality?: boolean;
}

const IMAGE_SOURCE = /^data:image\/|\.(jpg|jpeg|png|webp|gif|svg|avif|bmp|tiff)(\?.*)?$/i;

/** Pop-up (lightbox) videos get a loading animation until the picture is on screen */
export default function UniversalVideoPlayer(props: UniversalVideoPlayerProps) {
  const src = props.src?.trim();
  if (props.variant !== "lightbox" || !src || IMAGE_SOURCE.test(src)) {
    return <VideoPlayer {...props} />;
  }
  const poster = props.poster || resolveVideoSource(src).thumbnailUrl;
  return (
    <VideoLoadingShell key={src} poster={poster}>
      {() => <VideoPlayer {...props} />}
    </VideoLoadingShell>
  );
}

function VideoPlayer({
  src,
  poster,
  posterAlt,
  hlsUrl,
  fallbackMp4,
  variant = "fill",
  autoPlay,
  muted,
  loop,
  controls,
  playsInline = true,
  preload = "metadata",
  className = "",
  style,
  iframeClassName = "",
  videoClassName = "",
  videoRef: externalVideoRef,
  onLoadedData,
  onLoadedMetadata,
  onTimeUpdate,
  onPlay,
  onPause,
  onEnded,
  onVolumeChange,
  onProgress,
  onWaiting,
  onPlaying,
  onClick,
  maxQuality = false,
}: UniversalVideoPlayerProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const actualVideoRef = (externalVideoRef as React.RefObject<HTMLVideoElement>) || localVideoRef;

  // Defaults depending on variant
  const isBackground = variant === "background" || variant === "card";
  const isLightbox = variant === "lightbox";
  const isPriority = variant === "background" || variant === "lightbox";

  const [isVisible, setIsVisible] = useState(isPriority);

  useEffect(() => {
    if (isPriority) {
      setIsVisible(true);
      return;
    }
    const el = containerRef.current;
    if (!el) return;

    if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isPriority]);

  const shouldAutoPlay = autoPlay !== undefined ? autoPlay : isBackground || isLightbox;
  const shouldMute = muted !== undefined ? muted : isBackground;
  const shouldLoop = loop !== undefined ? loop : isBackground;
  const shouldControls = controls !== undefined ? controls : isLightbox;

  const [videoInfo, setVideoInfo] = useState<VideoSourceInfo>(() => resolveVideoSource(src));
  const [hasVideoError, setHasVideoError] = useState(false);

  // Autoplaying ambient videos stay hidden behind the poster until the first frame is actually playing,
  // so the user never sees the black, empty <video> / iframe surface while the stream loads.
  const fadeInOnPlay = shouldAutoPlay && !shouldControls && !isLightbox;
  const [isVideoReady, setIsVideoReady] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    setVideoInfo(resolveVideoSource(src));
    setHasVideoError(false);
    setIsVideoReady(false);
  }, [src]);

  const handlePlaying = () => {
    setIsVideoReady(true);
    onPlaying?.();
  };

  const handleTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement, Event>) => {
    if (e.currentTarget.currentTime > 0) setIsVideoReady(true);
    onTimeUpdate?.(e);
  };

  // If the video was already buffered (e.g. cached from a previous visit) and is playing, show it at once
  useEffect(() => {
    const vid = actualVideoRef.current;
    if (vid && !vid.paused && vid.readyState >= 3) setIsVideoReady(true);
  });

  const videoVisibilityClass = fadeInOnPlay
    ? `transition-opacity duration-500 ${isVideoReady ? "opacity-100" : "opacity-0"}`
    : "";

  // Vimeo iframe fallback: subscribe to the player's postMessage API and reveal the iframe once it plays
  useEffect(() => {
    if (!fadeInOnPlay || videoInfo.type !== "vimeo") return;

    const subscribe = () => {
      const target = iframeRef.current?.contentWindow;
      if (!target) return;
      ["playing", "timeupdate"].forEach((value) => {
        target.postMessage(JSON.stringify({ method: "addEventListener", value }), "*");
      });
    };

    const onMessage = (e: MessageEvent) => {
      if (!/vimeo\.com$/.test(new URL(e.origin || "http://x").hostname)) return;
      if (iframeRef.current && e.source !== iframeRef.current.contentWindow) return;
      let payload: any = e.data;
      if (typeof payload === "string") {
        try { payload = JSON.parse(payload); } catch { return; }
      }
      if (payload?.event === "ready") subscribe();
      if (payload?.event === "playing" || (payload?.event === "timeupdate" && payload?.data?.seconds > 0)) {
        setIsVideoReady(true);
      }
    };

    window.addEventListener("message", onMessage);
    // Safety net: never keep the video hidden forever if the player API is silent
    const safety = setTimeout(() => {
      if (iframeRef.current) setIsVideoReady(true);
    }, 8000);
    return () => {
      window.removeEventListener("message", onMessage);
      clearTimeout(safety);
    };
  }, [fadeInOnPlay, videoInfo.type, videoInfo.normalizedUrl]);

  // Autoplay handler for HTML5 <video> elements
  useEffect(() => {
    if (videoInfo.type === "project" || videoInfo.type === "direct") {
      const vid = actualVideoRef.current;
      if (vid) {
        if (shouldAutoPlay) {
          vid.defaultMuted = shouldMute;
          vid.muted = shouldMute;
          vid.playsInline = true;
          if (shouldMute) vid.setAttribute("muted", "");
          else vid.removeAttribute("muted");
          vid.setAttribute("playsinline", "");
          
          const attemptPlay = () => {
            vid.play().catch((err) => {
              // Other errors (e.g. the stream is not attached yet) must not silence the video
              if (!shouldMute && err?.name === "NotAllowedError") {
                vid.muted = true;
                vid.play().catch(() => {});
              }
            });
          };

          attemptPlay();

          vid.addEventListener("canplay", attemptPlay, { once: true });
          vid.addEventListener("loadeddata", attemptPlay, { once: true });
          return () => {
            vid.removeEventListener("canplay", attemptPlay);
            vid.removeEventListener("loadeddata", attemptPlay);
          };
        } else {
          vid.pause();
        }
      }
    }
  }, [videoInfo.normalizedUrl, videoInfo.type, shouldAutoPlay, shouldMute, actualVideoRef]);

  // Optimization: If it's a static card preview and not set to autoplay, display the crisp poster image with zero video network overhead
  if (variant === "card" && !shouldAutoPlay && (poster || videoInfo.thumbnailUrl)) {
    const effectivePoster = poster || videoInfo.thumbnailUrl;
    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-neutral-900 ${className}`}
        style={style}
        onClick={onClick}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={effectivePoster}
          alt={posterAlt || "Media poster"}
          className={`w-full h-full object-cover ${videoClassName || ""}`}
          loading="lazy"
        />
      </div>
    );
  }

  // If source is actually an image or unknown type with image
  const isDirectImage = Boolean(
    src && (src.startsWith("data:image/") || /\.(jpg|jpeg|png|webp|gif|svg|avif|bmp|tiff)(\?.*)?$/i.test(src.trim().toLowerCase()))
  );

  if (isDirectImage || (videoInfo.type === "unknown" && (src || poster))) {
    const activeImageSrc = isDirectImage ? src : (poster || src);
    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-neutral-900 ${className}`}
        style={style}
        onClick={onClick}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={activeImageSrc}
          alt="Media content"
          className={
            variant === "background" || variant === "card"
              ? `w-full h-full object-cover ${videoClassName || className}`
              : variant === "lightbox"
              ? `max-w-[90vw] max-h-[85vh] w-auto h-auto object-contain block rounded-lg ${videoClassName || className}`
              : `w-full h-full object-cover ${videoClassName || className}`
          }
        />
      </div>
    );
  }

  // If no valid video source
  if (!src && !videoInfo.normalizedUrl) {
    if (poster) {
      return (
        <div
          className={`relative w-full h-full overflow-hidden bg-neutral-900 ${className}`}
          style={style}
          onClick={onClick}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={poster}
            alt={posterAlt || "Media poster"}
            className={`w-full h-full object-cover ${videoClassName || className}`}
          />
        </div>
      );
    }
    return (
      <div
        className={`w-full h-full bg-neutral-900 flex items-center justify-center text-neutral-500 text-[13px] sm:text-xs ${className}`}
        style={style}
        onClick={onClick}
      >
        No video source
      </div>
    );
  }

  // 0. Instagram Reel / Video Rendering
  if (videoInfo.type === "instagram") {
    const embedUrl = videoInfo.embedUrl;
    const effectivePoster = poster || videoInfo.thumbnailUrl;

    if (isBackground) {
      return (
        <div
          ref={containerRef}
          className={`relative w-full h-full overflow-hidden bg-black flex items-center justify-center pointer-events-none select-none ${className}`}
          style={style}
          onClick={onClick}
        >
          {effectivePoster && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={effectivePoster}
              alt={posterAlt || ""}
              className={`absolute inset-0 w-full h-full object-cover pointer-events-none z-0 ${videoClassName || ""}`}
            />
          )}
          <iframe
            key={embedUrl}
            src={`${embedUrl}?autoplay=1&muted=1`}
            className={`absolute top-1/2 left-1/2 border-0 pointer-events-none z-[1] ${iframeClassName}`}
            style={{
              width: "140%",
              height: "175%",
              minWidth: "140%",
              minHeight: "175%",
              transform: "translate(-50%, -50%) scale(1.15)",
            }}
            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
            tabIndex={-1}
            scrolling="no"
          />
        </div>
      );
    }

    if (isLightbox) {
      return (
        <div
          ref={containerRef}
          className={`relative w-full h-full max-w-[420px] aspect-[9/16] max-h-[85vh] rounded-2xl overflow-hidden bg-black flex items-center justify-center shadow-2xl ${className}`}
          style={style}
        >
          <iframe
            key={embedUrl}
            src={`${embedUrl}?autoplay=1`}
            className="w-full h-full border-0 rounded-2xl"
            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
            allowFullScreen
            scrolling="no"
          />
        </div>
      );
    }

    return (
      <div
        ref={containerRef}
        className={`relative w-full h-full overflow-hidden bg-black flex items-center justify-center ${className}`}
        style={style}
        onClick={onClick}
      >
        <iframe
          key={embedUrl}
          src={`${embedUrl}?autoplay=1`}
          className={`w-full h-full border-0 ${iframeClassName}`}
          allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
          allowFullScreen
          scrolling="no"
        />
      </div>
    );
  }

  // 1. YouTube Rendering
  if (videoInfo.type === "youtube") {
    let embedUrl = videoInfo.embedUrl;
    const params = new URLSearchParams();

    if (isBackground) {
      if (shouldAutoPlay) {
        params.set("autoplay", "1");
        params.set("mute", "1");
        params.set("loop", "1");
        if (videoInfo.videoId) {
          params.set("playlist", videoInfo.videoId);
        }
        params.set("controls", "0");
        params.set("showinfo", "0");
        params.set("rel", "0");
        params.set("iv_load_policy", "3");
        params.set("modestbranding", "1");
        params.set("disablekb", "1");
        params.set("playsinline", "1");
        params.set("enablejsapi", "1");
      } else {
        params.set("autoplay", "0");
        if (shouldMute) params.set("mute", "1");
        params.set("controls", shouldControls ? "1" : "0");
        params.set("showinfo", "0");
        params.set("rel", "0");
        params.set("modestbranding", "1");
        params.set("playsinline", "1");
      }
    } else {
      // Interactive / Lightbox mode
      params.set("autoplay", shouldAutoPlay ? "1" : "0");
      if (shouldMute) params.set("mute", "1");
      params.set("controls", shouldControls ? "1" : "0");
      params.set("showinfo", "0");
      params.set("rel", "0");
      params.set("modestbranding", "1");
      params.set("iv_load_policy", "3");
      params.set("playsinline", "1");
      if (shouldLoop && videoInfo.videoId) {
        params.set("loop", "1");
        params.set("playlist", videoInfo.videoId);
      }
    }

    const finalUrl = `${embedUrl}?${params.toString()}`;
    const effectivePoster = poster || videoInfo.thumbnailUrl;

    if (isBackground && !shouldAutoPlay && effectivePoster) {
      return (
        <div
          ref={containerRef}
          className={`relative w-full h-full overflow-hidden bg-neutral-950 pointer-events-none ${className}`}
          style={style}
          onClick={onClick}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={effectivePoster}
            alt={posterAlt || ""}
            className={`absolute inset-0 w-full h-full object-cover pointer-events-none z-0 ${videoClassName || ""}`}
            loading="lazy"
          />
        </div>
      );
    }

    // Off-screen lazy rendering with instant poster
    if (!isVisible && poster) {
      return (
        <div
          ref={containerRef}
          className={`relative w-full h-full overflow-hidden bg-neutral-950 ${className}`}
          style={style}
          onClick={onClick}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={poster}
            alt={posterAlt || ""}
            className={`absolute inset-0 w-full h-full object-cover ${videoClassName || className}`}
            loading="lazy"
          />
        </div>
      );
    }

    if (isBackground) {
      return (
        <div
          ref={containerRef}
          className={`relative w-full h-full overflow-hidden bg-neutral-950 pointer-events-none ${className}`}
          style={style}
          onClick={onClick}
        >
          {poster && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={poster}
              alt={posterAlt || ""}
              className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0"
            />
          )}
          <iframe
            key={finalUrl}
            src={finalUrl}
            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 border-0 pointer-events-none z-[1] ${iframeClassName}`}
            style={{
              width: "max(100%, 177.78vh, 100vw)",
              height: "max(100%, 100vh, 56.25vw)",
              minWidth: "100%",
              minHeight: "100%",
            }}
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            referrerPolicy="strict-origin-when-cross-origin"
            tabIndex={-1}
          />
        </div>
      );
    }

    if (isLightbox) {
      return (
        <div
          ref={containerRef}
          className={`relative w-full h-full aspect-video rounded-xl overflow-hidden bg-black flex items-center justify-center ${className}`}
          style={style}
        >
          <iframe
            key={finalUrl}
            src={finalUrl}
            className="w-full h-full border-0"
            allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; gyroscope; accelerometer"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      );
    }

    // Default fill iframe
    return (
      <div className={`relative w-full h-full overflow-hidden ${className}`} style={style} onClick={onClick}>
        {poster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={poster}
            alt={posterAlt || ""}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0"
          />
        )}
        <iframe
          key={finalUrl}
          src={finalUrl}
          className={`relative z-[1] w-full h-full border-0 ${iframeClassName}`}
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    );
  }

  // 2. Vimeo Rendering
  if (videoInfo.type === "vimeo") {
    let embedUrl = videoInfo.embedUrl;
    const params = new URLSearchParams();

    if (isBackground) {
      if (shouldAutoPlay) {
        params.set("background", "1");
        params.set("autoplay", "1");
        params.set("muted", "1");
        params.set("loop", "1");
        params.set("autopause", "0");
        params.set("controls", "0");
        params.set("byline", "0");
        params.set("title", "0");
        params.set("portrait", "0");
        params.set("sidedock", "0");
        params.set("vimeo_logo", "0");
        params.set("pip", "0");
        params.set("dnt", "1");
        params.set("playsinline", "1");
        params.set("transparent", "0");
        params.set("quality", "1080p");
        if (videoInfo.vimeoHash) {
          params.set("h", videoInfo.vimeoHash);
        }
      } else {
        params.set("autoplay", "0");
        if (shouldMute) params.set("muted", "1");
        params.set("controls", shouldControls ? "1" : "0");
        params.set("byline", "0");
        params.set("title", "0");
        params.set("portrait", "0");
        params.set("dnt", "1");
        params.set("playsinline", "1");
        if (videoInfo.vimeoHash) {
          params.set("h", videoInfo.vimeoHash);
        }
      }
    } else {
      params.set("autoplay", shouldAutoPlay ? "1" : "0");
      params.set("muted", shouldMute ? "1" : "0");
      params.set("loop", shouldLoop ? "1" : "0");
      params.set("autopause", "0");
      params.set("controls", shouldControls ? "1" : "0");
      params.set("byline", "0");
      params.set("title", "0");
      params.set("portrait", "0");
      params.set("sidedock", "0");
      params.set("vimeo_logo", "0");
      params.set("pip", "0");
      params.set("dnt", "1");
      params.set("playsinline", "1");
      params.set("quality", "1080p");
      if (!shouldControls) {
        params.set("background", "1");
      }
      if (videoInfo.vimeoHash) {
        params.set("h", videoInfo.vimeoHash);
      }
    }

    const finalUrl = `${embedUrl.split("?")[0]}?${params.toString()}`;
    const effectivePoster = poster || videoInfo.thumbnailUrl;

    if (isBackground && !shouldAutoPlay && effectivePoster) {
      return (
        <div
          ref={containerRef}
          className={`relative w-full h-full overflow-hidden bg-neutral-950 pointer-events-none ${className}`}
          style={style}
          onClick={onClick}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={effectivePoster}
            alt={posterAlt || ""}
            className={`absolute inset-0 w-full h-full object-cover pointer-events-none z-0 ${videoClassName || ""}`}
            loading="lazy"
          />
        </div>
      );
    }

    // Off-screen lazy rendering with instant poster
    if (!isVisible && poster) {
      return (
        <div
          ref={containerRef}
          className={`relative w-full h-full overflow-hidden bg-neutral-950 ${className}`}
          style={style}
          onClick={onClick}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={poster}
            alt={posterAlt || ""}
            className={`absolute inset-0 w-full h-full object-cover ${videoClassName || className}`}
            loading="lazy"
          />
        </div>
      );
    }

    // Fallback iframe in case Vimeo API token is missing or HLS stream cannot be fetched
    const iframeFallback = isBackground ? (
      <div
        className={`relative w-full h-full overflow-hidden bg-neutral-950 pointer-events-none transform-gpu ${className}`}
        style={style}
      >
        {effectivePoster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={effectivePoster}
            alt={posterAlt || ""}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0"
            loading="eager"
            fetchPriority={isPriority ? "high" : "auto"}
          />
        )}
        <iframe
          ref={iframeRef}
          key={finalUrl}
          src={finalUrl}
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 border-0 pointer-events-none z-[1] will-change-transform ${videoVisibilityClass} ${iframeClassName}`}
          style={{
            width: "max(100%, 177.78vh, 100vw)",
            height: "max(100%, 100vh, 56.25vw)",
            minWidth: "100%",
            minHeight: "100%",
            transform: "translate3d(-50%, -50%, 0)",
          }}
          allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          tabIndex={-1}
        />
      </div>
    ) : isLightbox ? (
      <div
        className={`relative w-full h-full aspect-video rounded-xl overflow-hidden bg-black flex items-center justify-center ${className}`}
        style={style}
      >
        <iframe
          key={finalUrl}
          src={finalUrl}
          className="w-full h-full border-0"
          allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; gyroscope; accelerometer"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    ) : (
      <div className={`relative w-full h-full overflow-hidden ${className}`} style={style}>
        {poster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={poster}
            alt={posterAlt || ""}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0"
          />
        )}
        <iframe
          key={finalUrl}
          src={finalUrl}
          className={`relative z-[1] w-full h-full border-0 ${iframeClassName}`}
          allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    );

    // Primary: Native HTML5 video player with adaptive HLS.js streaming
    return (
      <div
        ref={containerRef}
        className={`relative w-full h-full overflow-hidden bg-neutral-950 ${isBackground ? "pointer-events-none" : ""} ${className}`}
        style={style}
        onClick={onClick}
      >
        {/* Instant poster layer under the stream, so there is never a black frame while HLS attaches or buffers */}
        {!isLightbox && effectivePoster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={effectivePoster}
            alt={posterAlt || ""}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0"
            loading="eager"
            fetchPriority={isPriority ? "high" : "auto"}
          />
        )}
        <HlsVideoPlayer
          videoId={videoInfo.videoId}
          hlsUrl={hlsUrl}
          fallbackMp4={fallbackMp4}
          poster={effectivePoster}
          nativePoster={!fadeInOnPlay && !isLightbox}
          autoPlay={shouldAutoPlay}
          muted={shouldMute}
          loop={shouldLoop}
          controls={shouldControls}
          playsInline={playsInline}
          preload={preload}
          className={className}
          style={style}
          videoClassName={
            isLightbox
              ? `w-full h-full max-w-[90vw] max-h-[85vh] object-contain block rounded-lg ${videoClassName || ""}`
              : `relative z-[1] w-full h-full object-cover ${videoVisibilityClass} ${videoClassName || ""}`
          }
          videoRef={actualVideoRef}
          onLoadedData={onLoadedData}
          onLoadedMetadata={onLoadedMetadata}
          onTimeUpdate={handleTimeUpdate}
          onPlay={onPlay}
          onPause={onPause}
          onEnded={onEnded}
          onWaiting={onWaiting}
          onPlaying={handlePlaying}
          maxQuality={maxQuality}
          fallbackRender={iframeFallback}
        />
      </div>
    );
  }

  // 2.5 Direct HLS Stream (.m3u8)
  if (videoInfo.type === "direct" && videoInfo.normalizedUrl.includes(".m3u8")) {
    const effectivePoster = poster || videoInfo.thumbnailUrl;
    return (
      <div
        ref={containerRef}
        className={`relative w-full h-full overflow-hidden bg-neutral-950 ${isBackground ? "pointer-events-none" : ""} ${className}`}
        style={style}
        onClick={onClick}
      >
        {/* Instant poster layer under the stream, so there is never a black frame while HLS attaches or buffers */}
        {!isLightbox && effectivePoster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={effectivePoster}
            alt={posterAlt || ""}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0"
            loading="eager"
            fetchPriority={isPriority ? "high" : "auto"}
          />
        )}
        <HlsVideoPlayer
          hlsUrl={videoInfo.normalizedUrl}
          poster={effectivePoster}
          nativePoster={!fadeInOnPlay && !isLightbox}
          autoPlay={shouldAutoPlay}
          muted={shouldMute}
          loop={shouldLoop}
          controls={shouldControls}
          playsInline={playsInline}
          preload={preload}
          className={className}
          style={style}
          videoClassName={`relative z-[1] w-full h-full object-cover ${videoVisibilityClass} ${videoClassName || ""}`}
          videoRef={actualVideoRef}
          onLoadedData={onLoadedData}
          onLoadedMetadata={onLoadedMetadata}
          onTimeUpdate={handleTimeUpdate}
          onPlay={onPlay}
          onPause={onPause}
          onEnded={onEnded}
          onWaiting={onWaiting}
          onPlaying={handlePlaying}
          maxQuality={maxQuality}
        />
      </div>
    );
  }

  // 3. Project / Direct HTML5 Video
  if (hasVideoError && poster) {
    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-neutral-900 ${className}`}
        style={style}
        onClick={onClick}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={poster}
          alt="Media fallback"
          className={
            variant === "background" || variant === "card"
              ? `w-full h-full object-cover ${videoClassName || className}`
              : variant === "lightbox"
              ? `max-w-[90vw] max-h-[85vh] w-auto h-auto object-contain block rounded-lg ${videoClassName || className}`
              : `w-full h-full object-cover ${videoClassName || className}`
          }
        />
      </div>
    );
  }

  if (variant === "background" || variant === "card") {
    const effectivePoster = poster || videoInfo.thumbnailUrl;
    return (
      <div
        ref={containerRef}
        className={`relative w-full h-full overflow-hidden bg-neutral-950 ${className}`}
        style={style}
        onClick={onClick}
      >
        {effectivePoster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={effectivePoster}
            alt={posterAlt || ""}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none z-0"
            loading="eager"
            fetchPriority={isPriority ? "high" : "auto"}
          />
        )}
        <video
          ref={actualVideoRef}
          key={videoInfo.normalizedUrl}
          src={videoInfo.normalizedUrl}
          poster={fadeInOnPlay ? undefined : effectivePoster}
          autoPlay={shouldAutoPlay}
          muted={shouldMute}
          loop={shouldLoop}
          controls={shouldControls}
          playsInline={playsInline}
          preload={preload}
          onLoadedData={onLoadedData}
          onLoadedMetadata={onLoadedMetadata}
          onTimeUpdate={handleTimeUpdate}
          onPlay={onPlay}
          onPause={onPause}
          onEnded={onEnded}
          onVolumeChange={onVolumeChange}
          onProgress={onProgress}
          onWaiting={onWaiting}
          onPlaying={handlePlaying}
          onError={() => setHasVideoError(true)}
          className={`relative z-[1] w-full h-full object-cover ${videoVisibilityClass} ${videoClassName || ""}`}
        />
      </div>
    );
  }

  return (
    <video
      ref={actualVideoRef}
      key={videoInfo.normalizedUrl}
      src={videoInfo.normalizedUrl}
      poster={poster}
      autoPlay={shouldAutoPlay}
      muted={shouldMute}
      loop={shouldLoop}
      controls={shouldControls}
      playsInline={playsInline}
      preload={preload}
      onLoadedData={onLoadedData}
      onLoadedMetadata={onLoadedMetadata}
      onTimeUpdate={onTimeUpdate}
      onPlay={onPlay}
      onPause={onPause}
      onEnded={onEnded}
      onVolumeChange={onVolumeChange}
      onProgress={onProgress}
      onWaiting={onWaiting}
      onPlaying={onPlaying}
      onError={() => setHasVideoError(true)}
      onClick={onClick}
      className={
        variant === "lightbox"
          ? `w-full h-full object-contain block ${videoClassName ? videoClassName : "max-w-[90vw] max-h-[85vh] rounded-lg"} ${className}`
          : `w-full h-full object-cover ${videoClassName || className}`
      }
      style={style}
    />
  );
}

