"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Hls from "hls.js";
import { AlertCircle, RefreshCw, Play } from "lucide-react";
import { pickStartLevel } from "@/lib/media/hlsStartQuality";
import { dropPrewarmedUrl, getPrewarmedUrl } from "@/lib/media/videoPrewarm";

type HlsEngine = "native" | "hls.js";

/**
 * iPhone/iPad (every iOS browser is WebKit) and desktop Safari. Since iOS 17.1 hls.js also runs there through
 * ManagedMediaSource, but that pipeline fails to decode some Vimeo streams (notably video-only ones with no
 * audio track), while Apple's own native HLS player plays them. So on Apple devices native HLS goes first.
 */
function isAppleWebKit(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const isIOS = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const isMacSafari = /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox/.test(ua);
  return isIOS || isMacSafari;
}

export interface HlsVideoPlayerProps {
  /** Direct HLS stream URL (.m3u8) */
  hlsUrl?: string;
  /** Progressive MP4 fallback URL (e.g. 1080p MP4) */
  fallbackMp4?: string;
  /** Vimeo Video ID: if provided without hlsUrl, fetches playback stream from backend API */
  videoId?: string;
  /** Poster thumbnail image */
  poster?: string;
  /** Set the poster on the <video> element itself (disable when a thumbnail layer is rendered underneath) */
  nativePoster?: boolean;
  /** Autoplay setting */
  autoPlay?: boolean;
  /** Mute audio (required for autoplay in most browsers) */
  muted?: boolean;
  /** Loop playback */
  loop?: boolean;
  /** Native video controls */
  controls?: boolean;
  /** Plays inline on mobile devices */
  playsInline?: boolean;
  /** Preload attribute: "auto" | "metadata" | "none" */
  preload?: "auto" | "metadata" | "none";
  /** CSS class for wrapper container */
  className?: string;
  /** CSS styles for wrapper container */
  style?: React.CSSProperties;
  /** CSS class for <video> element */
  videoClassName?: string;
  /** External ref for video element */
  videoRef?: React.Ref<HTMLVideoElement>;
  /** Callback when playback mode is established ("native-hls" | "hls.js" | "mp4-fallback") */
  onStreamMode?: (mode: "native-hls" | "hls.js" | "mp4-fallback") => void;
  /** Callbacks matching standard HTML5 video */
  onLoadedData?: () => void;
  onLoadedMetadata?: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => void;
  onTimeUpdate?: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => void;
  onPlay?: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => void;
  onPause?: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => void;
  onEnded?: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => void;
  onWaiting?: () => void;
  onPlaying?: () => void;
  onClick?: (e: React.MouseEvent) => void;
  /** Fallback component or iframe to render if API token missing or HLS unavailable */
  fallbackRender?: React.ReactNode;
  /** Always play the highest-quality level (skips the low-quality start, size cap and ABR). Used by admin previews. */
  maxQuality?: boolean;
}

export default function HlsVideoPlayer({
  hlsUrl: initialHlsUrl,
  fallbackMp4: initialFallbackMp4,
  videoId,
  poster: initialPoster,
  nativePoster = true,
  autoPlay = false,
  muted = false,
  loop = false,
  controls = true,
  playsInline = true,
  preload = "metadata",
  className = "",
  style,
  videoClassName = "",
  videoRef: externalVideoRef,
  onStreamMode,
  onLoadedData,
  onLoadedMetadata,
  onTimeUpdate,
  onPlay,
  onPause,
  onEnded,
  onWaiting,
  onPlaying,
  onClick,
  fallbackRender,
  maxQuality = false,
}: HlsVideoPlayerProps) {
  const internalVideoRef = useRef<HTMLVideoElement>(null);
  const videoRef = (externalVideoRef as React.RefObject<HTMLVideoElement>) || internalVideoRef;

  const [hlsUrl, setHlsUrl] = useState<string | undefined>(initialHlsUrl);
  const [fallbackMp4, setFallbackMp4] = useState<string | undefined>(initialFallbackMp4);
  const [poster, setPoster] = useState<string | undefined>(initialPoster);
  
  const [isLoadingMetadata, setIsLoadingMetadata] = useState<boolean>(Boolean(videoId && !initialHlsUrl));
  const [streamError, setStreamError] = useState<string | null>(null);
  const [usingMp4Fallback, setUsingMp4Fallback] = useState<boolean>(false);
  const [apiUnavailable, setApiUnavailable] = useState<boolean>(false);
  const [retryKey, setRetryKey] = useState<number>(0);
  // maxQuality only: false while waiting for the first top-quality fragment (picture hidden meanwhile)
  const [topReady, setTopReady] = useState<boolean>(true);
  // Engine forced after the preferred one failed (null = pick the preferred engine for this device)
  const [engineOverride, setEngineOverride] = useState<HlsEngine | null>(null);

  // Keep track of active Hls instance for teardown
  const hlsInstanceRef = useRef<Hls | null>(null);
  // Engine currently attached to the <video>, and engines already tried for this stream
  const activeEngineRef = useRef<HlsEngine | null>(null);
  const triedEnginesRef = useRef<Set<HlsEngine>>(new Set());

  // A new stream (or a manual retry) starts over with the preferred engine
  useEffect(() => {
    triedEnginesRef.current = new Set();
    setEngineOverride(null);
  }, [hlsUrl, retryKey]);

  /**
   * The current HLS engine could not play the stream: try the other engine (native HLS <-> hls.js) if this
   * device has it and it hasn't been tried yet, then the MP4 fallback, then the error state.
   */
  const handleEngineFailure = useCallback(() => {
    const video = videoRef.current;
    const failed = activeEngineRef.current;
    // hls.js and the <video> element can both report the same failure: only handle it once per engine
    if (!failed && !usingMp4Fallback) return;
    activeEngineRef.current = null;

    if (failed && video && !usingMp4Fallback) {
      const other: HlsEngine = failed === "native" ? "hls.js" : "native";
      const otherSupported =
        other === "hls.js" ? Hls.isSupported() : Boolean(video.canPlayType("application/vnd.apple.mpegurl"));
      if (otherSupported && !triedEnginesRef.current.has(other)) {
        setEngineOverride(other);
        return;
      }
    }

    if (!usingMp4Fallback && fallbackMp4) {
      setUsingMp4Fallback(true);
      onStreamMode?.("mp4-fallback");
    } else {
      // Renders fallbackRender (e.g. the Vimeo iframe) when one is given, otherwise the poster / error state
      setStreamError("Unable to decode video format.");
    }
  }, [videoRef, usingMp4Fallback, fallbackMp4, onStreamMode]);

  // 1. Fetch playback info from server-side Vimeo API if videoId is provided and no hlsUrl is set
  useEffect(() => {
    if (!videoId || initialHlsUrl) {
      if (initialHlsUrl) setHlsUrl(initialHlsUrl);
      if (initialFallbackMp4) setFallbackMp4(initialFallbackMp4);
      if (initialPoster) setPoster(initialPoster);
      return;
    }

    let isMounted = true;
    setIsLoadingMetadata(true);
    setStreamError(null);
    setApiUnavailable(false);

    async function fetchVimeoPlayback() {
      try {
        const res = await fetch(`/api/vimeo/playback?videoId=${encodeURIComponent(videoId!)}`);
        const json = await res.json();

        if (!isMounted) return;

        if (!res.ok || !json.hlsUrl) {
          // If token is missing or API failed, flag for fallback
          if (json.isTokenMissing || res.status === 503 || res.status === 401) {
            setApiUnavailable(true);
          }
          if (json.mp4Url) {
            // If HLS not available but MP4 is
            setFallbackMp4(json.mp4Url);
            setUsingMp4Fallback(true);
          } else {
            setStreamError(json.error || "Unable to retrieve video playback info");
          }
          if (json.posterUrl && !initialPoster) {
            setPoster(json.posterUrl);
          }
          setIsLoadingMetadata(false);
          return;
        }

        setHlsUrl(json.hlsUrl);
        setFallbackMp4(json.mp4Url || undefined);
        if (json.posterUrl && !initialPoster) {
          setPoster(json.posterUrl);
        }
        setIsLoadingMetadata(false);
      } catch (err: any) {
        if (!isMounted) return;
        setStreamError(err?.message || "Failed to reach playback service");
        setApiUnavailable(true);
        setIsLoadingMetadata(false);
      }
    }

    fetchVimeoPlayback();

    return () => {
      isMounted = false;
    };
  }, [videoId, initialHlsUrl, initialFallbackMp4, initialPoster, retryKey]);

  // Handle Autoplay safely
  const attemptPlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (autoPlay) {
      if (muted) {
        video.muted = true;
        video.defaultMuted = true;
      }
      video.play().catch((err) => {
        // Retry muted if browser policy blocked audio autoplay
        if (!muted && err?.name === "NotAllowedError") {
          video.muted = true;
          video.play().catch(() => {});
        }
      });
    }
  }, [autoPlay, muted, videoRef]);

  // 2. Setup video playback with HLS.js or Native HLS
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !hlsUrl || usingMp4Fallback) return;

    // Clean up previous HLS instance if any
    if (hlsInstanceRef.current) {
      hlsInstanceRef.current.destroy();
      hlsInstanceRef.current = null;
    }

    let hls: Hls | null = null;
    let topRevealTimer: number | undefined;

    const nativeSupported = Boolean(video.canPlayType("application/vnd.apple.mpegurl"));
    const hlsJsSupported = Hls.isSupported();
    // Apple devices prefer native HLS; everything else prefers hls.js. A failed engine switches via engineOverride.
    const engine: HlsEngine | null =
      engineOverride ??
      (nativeSupported && (isAppleWebKit() || !hlsJsSupported) ? "native" : hlsJsSupported ? "hls.js" : null);

    if (engine) {
      activeEngineRef.current = engine;
      triedEnginesRef.current.add(engine);
    }

    // A. hls.js over MediaSource (Chrome, Firefox, Edge, Android Chrome, etc.)
    if (engine === "hls.js") {
      let mediaErrorRecoveries = 0;
      let manifestRetries = 0;
      let networkRecoveries = 0;
      const sourceUrl = getPrewarmedUrl(hlsUrl);
      hls = new Hls({
        // Adaptive quality: cap ABR levels to player container size
        capLevelToPlayerSize: !maxQuality,
        // Hold off loading until MANIFEST_PARSED has chosen the start level, so no 240p chunk sneaks in first
        autoStartLoad: false,
        // No throwaway lowest-quality bandwidth-test chunk: the start level comes from pickStartLevel()
        testBandwidth: false,
        maxBufferLength: 20,
        maxMaxBufferLength: 40,
        backBufferLength: 10,
        enableWorker: true,
        progressive: true,
        lowLatencyMode: false,
      });

      hlsInstanceRef.current = hls;

      hls.loadSource(sourceUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        if (!hls) return;
        // First chunk quality: 240p on slow connections, 720p on fast ones, 480p otherwise, capped to on-screen size.
        // startLevel only applies to the first fragment; ABR (auto) stays enabled and picks every chunk after that.
        // Do not set nextLoadLevel = -1 here: hls.js rejects it with a fatal "invalid level idx" error.
        if (data?.levels && data.levels.length > 0) {
          if (maxQuality) {
            // Admin previews: lock to the tallest level from the first chunk onwards (no ABR, no size cap)
            let topIndex = -1;
            data.levels.forEach((lvl, i) => {
              if (topIndex === -1 || (lvl.height || 0) > (data.levels[topIndex].height || 0)) topIndex = i;
            });
            if (topIndex !== -1) {
              hls.startLevel = topIndex;
              hls.currentLevel = topIndex;
              // Safety net: re-force the top level (flushing lower-quality data) if a lower fragment is requested
              let corrections = 0;
              hls.on(Hls.Events.FRAG_LOADING, (_e, d) => {
                if (d.frag.type === "main" && d.frag.level !== topIndex && corrections < 10) {
                  corrections += 1;
                  if (hls) hls.currentLevel = topIndex;
                }
              });
              // Keep the picture hidden until a top-quality fragment is buffered
              setTopReady(false);
              hls.on(Hls.Events.FRAG_BUFFERED, (_e, d) => {
                if (d.frag.type === "main" && d.frag.level === topIndex) setTopReady(true);
              });
              topRevealTimer = window.setTimeout(() => setTopReady(true), 10000);
            }
          } else {
            const startIndex = pickStartLevel(data.levels, video);
            if (startIndex !== -1) {
              hls.startLevel = startIndex;
            }
          }
        }
        // autoStartLoad is off, so nothing has downloaded yet: start now that the level is chosen
        hls.startLoad();
        onStreamMode?.("hls.js");
        attemptPlay();
      });

      hls.on(Hls.Events.FRAG_BUFFERED, () => {
        networkRecoveries = 0;
      });

      // Handle stream errors gracefully
      const giveUp = () => {
        if (hls) {
          hls.destroy();
          hlsInstanceRef.current = null;
        }
        handleEngineFailure();
      };
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              if (!hls?.levels?.length) {
                // The playlist itself never loaded: startLoad() has nothing to resume, so request it again
                dropPrewarmedUrl(hlsUrl);
                if (manifestRetries < 2) {
                  manifestRetries += 1;
                  hls?.loadSource(hlsUrl);
                  break;
                }
              } else if (networkRecoveries < 4) {
                // Try recovering network connection
                networkRecoveries += 1;
                hls.startLoad();
                break;
              }
              giveUp();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              // Try recovering codec / media decode error once, then give up on hls.js for this stream
              if (mediaErrorRecoveries < 1) {
                mediaErrorRecoveries += 1;
                hls?.recoverMediaError();
                break;
              }
            // falls through
            default:
              // Unrecoverable fatal error: try native HLS, then MP4 fallback
              giveUp();
              break;
          }
        }
      });
    }
    // B. Native HLS (Safari on iOS/iPadOS/macOS); a failure is handled by the <video> onError below
    else if (engine === "native") {
      video.src = hlsUrl;
      onStreamMode?.("native-hls");

      const handleCanPlay = () => attemptPlay();
      video.addEventListener("canplay", handleCanPlay, { once: true });

      return () => {
        video.removeEventListener("canplay", handleCanPlay);
        // Release the native stream so hls.js (or the MP4 fallback) can attach cleanly
        video.removeAttribute("src");
        video.load();
      };
    }
    // C. Neither HLS.js nor native HLS is supported: fallback to MP4 immediately
    else if (fallbackMp4) {
      setUsingMp4Fallback(true);
      onStreamMode?.("mp4-fallback");
    } else {
      setStreamError("HLS playback is not supported on this browser.");
    }

    return () => {
      if (topRevealTimer) window.clearTimeout(topRevealTimer);
      setTopReady(true);
      if (hlsInstanceRef.current) {
        hlsInstanceRef.current.destroy();
        hlsInstanceRef.current = null;
      }
    };
  }, [hlsUrl, retryKey, fallbackMp4, usingMp4Fallback, engineOverride, maxQuality, attemptPlay, handleEngineFailure, onStreamMode, videoRef]);

  // 3. Fallback to MP4 progressive source if HLS fails or is triggered
  useEffect(() => {
    if (usingMp4Fallback && fallbackMp4 && videoRef.current) {
      const video = videoRef.current;
      video.src = fallbackMp4;
      attemptPlay();
    }
  }, [usingMp4Fallback, fallbackMp4, attemptPlay, videoRef]);

  // If API token is missing or endpoint failed and caller provided fallbackRender (e.g. iframe)
  if (apiUnavailable && fallbackRender) {
    return <>{fallbackRender}</>;
  }

  // Loading state (fetching playback links from server) - clean poster display without loading spinner.
  // Transparent background so any poster layer rendered underneath stays visible (no black flash).
  if (isLoadingMetadata) {
    return (
      <div
        className={`relative w-full h-full flex items-center justify-center bg-transparent overflow-hidden ${className}`}
        style={style}
        onClick={onClick}
      >
        {/* maxQuality (admin): never show the low-resolution thumbnail while the stream loads */}
        {poster && !maxQuality && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={poster}
            alt=""
            className="w-full h-full object-cover"
          />
        )}
      </div>
    );
  }

  // Stream error state with retry
  if (streamError) {
    if (fallbackRender) {
      return <>{fallbackRender}</>;
    }

    // Ambient videos (cards / backgrounds without controls) quietly keep their poster instead of an error box
    if (!controls && poster) {
      return (
        <div className={`relative w-full h-full overflow-hidden ${className}`} style={style} onClick={onClick}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poster} alt="" className="w-full h-full object-cover" />
        </div>
      );
    }

    return (
      <div
        data-video-error
        className={`relative w-full h-full min-h-[220px] flex flex-col items-center justify-center bg-neutral-950 text-white p-6 rounded-xl border border-neutral-800 ${className}`}
        style={style}
      >
        {poster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={poster}
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
          />
        )}
        <div className="relative z-10 flex flex-col items-center text-center max-w-sm">
          <div className="w-10 h-10 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 mb-3">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h4 className="text-sm font-semibold text-neutral-200 mb-1">Playback Unavailable</h4>
          <p className="text-xs text-neutral-400 mb-4">{streamError}</p>
          <button
            type="button"
            onClick={() => {
              setStreamError(null);
              setUsingMp4Fallback(false);
              setRetryKey((prev) => prev + 1);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-white transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Playback</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <video
      ref={videoRef}
      id="pixelogik-video"
      crossOrigin="anonymous"
      poster={nativePoster && !maxQuality ? poster : undefined}
      autoPlay={autoPlay}
      muted={muted}
      loop={loop}
      controls={controls}
      playsInline={playsInline}
      preload={preload}
      onLoadedData={onLoadedData}
      onLoadedMetadata={onLoadedMetadata}
      onTimeUpdate={onTimeUpdate}
      onPlay={onPlay}
      onPause={onPause}
      onEnded={onEnded}
      onWaiting={onWaiting}
      onPlaying={onPlaying}
      onError={handleEngineFailure}
      onClick={onClick}
      className={`w-full h-full object-cover ${videoClassName || className} ${maxQuality && !topReady ? "opacity-0" : ""}`}
      style={style}
    >
      {/* If progressive MP4 is available, supply as HTML5 source element for browsers with direct support */}
      {usingMp4Fallback && fallbackMp4 && (
        <source src={fallbackMp4} type="video/mp4" />
      )}
      Your browser does not support HTML5 video playback.
    </video>
  );
}
