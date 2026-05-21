"use client";

import React, { useEffect, useRef, useState } from "react";
import { decodeVideoId } from "../lib/obfuscate";

// Global script loading state tracker
let ytApiPromise: Promise<void> | null = null;

function loadYouTubeIframeAPI(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.YT && window.YT.Player) return Promise.resolve();

  if (!ytApiPromise) {
    ytApiPromise = new Promise((resolve) => {
      // Check if tag already exists in DOM
      const existingTag = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
      if (existingTag) {
        if (window.onYouTubeIframeAPIReady) {
          const originalCallback = window.onYouTubeIframeAPIReady;
          window.onYouTubeIframeAPIReady = () => {
            originalCallback();
            resolve();
          };
        } else {
          window.onYouTubeIframeAPIReady = () => resolve();
        }
        return;
      }

      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      const firstScriptTag = document.getElementsByTagName("script")[0];
      if (firstScriptTag && firstScriptTag.parentNode) {
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
      } else {
        document.head.appendChild(tag);
      }

      window.onYouTubeIframeAPIReady = () => {
        resolve();
      };
    });
  }

  return ytApiPromise;
}

// Declaring YT types for type safety if typescript complains
declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: (() => void) | undefined;
  }
}

interface SecureVideoPlayerProps {
  youtubeId: string;
  autoplay?: boolean;
}

export default function SecureVideoPlayer({
  youtubeId,
  autoplay = false,
}: SecureVideoPlayerProps) {
  const decodedYoutubeId = decodeVideoId(youtubeId);
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  const progressBarRef = useRef<HTMLInputElement>(null);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // UI States
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlayerReady, setIsPlayerReady] = useState(false);
  const [isIframeVisible, setIsIframeVisible] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Keyboard seek feedback overlays
  const [leftSkipActive, setLeftSkipActive] = useState(false);
  const [rightSkipActive, setRightSkipActive] = useState(false);

  // Time formatter helper
  const formatTime = (timeInSeconds: number) => {
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  // Sync range slider
  const updateProgress = () => {
    if (playerRef.current && typeof playerRef.current.getCurrentTime === "function") {
      const current = playerRef.current.getCurrentTime();
      setCurrentTime(current);
      if (progressBarRef.current) {
        progressBarRef.current.value = String(current);
      }
    }
  };

  // Safe seek relative
  const seekRelative = (seconds: number) => {
    if (!playerRef.current || typeof playerRef.current.getCurrentTime !== "function") return;
    const current = playerRef.current.getCurrentTime();
    const videoDuration = playerRef.current.getDuration() || 0;
    let target = current + seconds;

    if (target < 0) target = 0;
    if (target > videoDuration) target = videoDuration;

    playerRef.current.seekTo(target, true);
    setCurrentTime(target);
    if (progressBarRef.current) {
      progressBarRef.current.value = String(target);
    }

    // Flash UI Overlay Feedback
    if (seconds > 0) {
      setRightSkipActive(true);
      setTimeout(() => setRightSkipActive(false), 450);
    } else {
      setLeftSkipActive(true);
      setTimeout(() => setLeftSkipActive(false), 450);
    }
  };

  // Reusable Play/Pause Toggler
  const togglePlayPause = () => {
    if (!playerRef.current || !isPlayerReady) return;
    const state = playerRef.current.getPlayerState();
    if (state === window.YT.PlayerState.PLAYING) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  };

  // Reusable Fullscreen Toggler
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.() ||
        (containerRef.current as any).webkitRequestFullscreen?.() ||
        (containerRef.current as any).msRequestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.() ||
        (document as any).webkitExitFullscreen?.() ||
        (document as any).msExitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  // Track fullscreen state (including ESC exit)
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);
    document.addEventListener("mozfullscreenchange", onFullscreenChange);
    document.addEventListener("MSFullscreenChange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", onFullscreenChange);
      document.removeEventListener("mozfullscreenchange", onFullscreenChange);
      document.removeEventListener("MSFullscreenChange", onFullscreenChange);
    };
  }, []);

  // Load YouTube Player API and Initialize Player
  useEffect(() => {
    let active = true;
    setHasPlayed(false);
    const playerId = `yt-player-${youtubeId}`;

    loadYouTubeIframeAPI().then(() => {
      if (!active) return;

      playerRef.current = new window.YT.Player(playerId, {
        height: "100%",
        width: "100%",
        videoId: decodedYoutubeId,
        playerVars: {
          enablejsapi: 1,
          controls: 1, // Keep controls 1 to avoid restriction errors
          iv_load_policy: 3,
          disablekb: 1,
          modestbranding: 1,
          rel: 0,
          fs: 0,
          origin: typeof window !== "undefined" ? window.location.origin : undefined,
        },
        events: {
          onReady: (event: any) => {
            if (!active) return;
            setIsPlayerReady(true);
            setDuration(event.target.getDuration());
            event.target.setVolume(volume);

            if (autoplay) {
              event.target.playVideo();
            }
          },
          onStateChange: (event: any) => {
            if (!active) return;
            
            // Clear progress updater interval
            if (progressIntervalRef.current) {
              clearInterval(progressIntervalRef.current);
            }

            if (event.data === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              setIsIframeVisible(true);
              setHasPlayed(true);
              
              // Start tracking range progress smoothly
              progressIntervalRef.current = setInterval(updateProgress, 250);
            } else if (event.data === window.YT.PlayerState.PAUSED) {
              setIsPlaying(false);
              setIsIframeVisible(false); // Instantly hide iframe to reveal static cover thumbnail (no YT pause cards visible!)
            } else if (event.data === window.YT.PlayerState.ENDED) {
              setIsPlaying(false);
              setIsIframeVisible(false);
              setCurrentTime(0);
              if (progressBarRef.current) {
                progressBarRef.current.value = "0";
              }
            }
          },
        },
      });
    });

    // Keyboard controls handler
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore keybindings if user is focusing an input field
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA" || activeEl.getAttribute("contenteditable") === "true")) {
        return;
      }

      if (e.key === "ArrowRight") {
        e.preventDefault();
        seekRelative(5);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        seekRelative(-5);
      } else if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        togglePlayPause();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      active = false;
      window.removeEventListener("keydown", handleKeyDown);
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
      if (playerRef.current && typeof playerRef.current.destroy === "function") {
        playerRef.current.destroy();
      }
    };
  }, [youtubeId]);

  return (
    <div
      ref={containerRef}
      style={{
        backgroundImage: `url(https://img.youtube.com/vi/${decodedYoutubeId}/hqdefault.jpg)`,
      }}
      className="relative w-full aspect-video bg-black bg-cover bg-center overflow-hidden rounded-xl border border-slate-800 shadow-2xl group"
    >
      {/* 1. YouTube Iframe Container (Deep pixel offsets to completely crop headers and timeline bar) */}
      <div
        className={`absolute left-0 right-0 -top-[55px] -bottom-[95px] select-none pointer-events-none transition-opacity duration-300 ${
          isIframeVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        <div id={`yt-player-${youtubeId}`} className="w-full h-full"></div>
      </div>

      {/* 2. Absolute Transparent Overlay (Blocks native clicks, context menus, right-clicks, and drag events) */}
      <div
        onClick={togglePlayPause}
        onDoubleClick={toggleFullscreen}
        className="absolute inset-0 bg-transparent z-10 cursor-pointer"
      ></div>

      {/* 3. Sleek Keyboard Skip Feedback Overlays */}
      <div
        className={`absolute left-0 inset-y-0 w-1/4 flex flex-col items-center justify-center bg-black/40 pointer-events-none transition-all duration-200 transform z-15 rounded-l-xl ${
          leftSkipActive ? "opacity-100 scale-100" : "opacity-0 scale-90"
        }`}
      >
        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-slate-900/90 border border-slate-800 flex items-center justify-center text-white mb-1 shadow-lg">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0019 16V8a1 1 0 00-1.6-.8l-5.334 4z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0011 16V8a1 1 0 00-1.6-.8l-5.334 4z" />
          </svg>
        </div>
        <span className="text-[10px] sm:text-xs font-bold text-slate-300 font-mono">-5s</span>
      </div>

      <div
        className={`absolute right-0 inset-y-0 w-1/4 flex flex-col items-center justify-center bg-black/40 pointer-events-none transition-all duration-200 transform z-15 rounded-r-xl ${
          rightSkipActive ? "opacity-100 scale-100" : "opacity-0 scale-90"
        }`}
      >
        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-slate-900/90 border border-slate-800 flex items-center justify-center text-white mb-1 shadow-lg">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 5l7 7-7 7M5 5l7 7-7 7" />
          </svg>
        </div>
        <span className="text-[10px] sm:text-xs font-bold text-slate-300 font-mono">+5s</span>
      </div>

      {/* 4. Big Middle Play Button (Only visible on initial load before any video playback) */}
      {!hasPlayed && (
        <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none bg-black/20">
          <button
            onClick={togglePlayPause}
            className="w-16 h-16 sm:w-20 sm:h-20 bg-red-600 text-white rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 transform scale-100 opacity-100 pointer-events-auto border-2 border-white/20 hover:bg-red-500 hover:scale-110"
          >
            {/* Elegant SVG Play Arrow Icon */}
            <svg className="w-7 h-7 fill-current ml-1" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
        </div>
      )}

      {/* 5. Custom Single-line Compact Control Bar Mask (Always visible at the bottom) */}
      <div className="absolute bottom-0 left-0 right-0 z-20 bg-slate-950/95 backdrop-blur-sm border-t border-slate-800/60 px-3 py-1.5 sm:py-2 transition-all duration-300 opacity-100 flex items-center gap-2 sm:gap-3">
        {/* Play/Pause Button */}
        <button
          onClick={togglePlayPause}
          disabled={!isPlayerReady}
          className="text-slate-100 hover:text-red-500 disabled:opacity-40 transition-colors text-base sm:text-lg w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-full hover:bg-white/10"
        >
          {isPlaying ? (
            <svg className="w-[18px] h-[18px] fill-current" viewBox="0 0 24 24">
              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
            </svg>
          ) : (
            <svg className="w-[18px] h-[18px] fill-current ml-0.5" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>

        {/* Stop Button */}
        <button
          onClick={() => {
            if (playerRef.current && isPlayerReady) {
              playerRef.current.stopVideo();
              setIsPlaying(false);
              setIsIframeVisible(false);
              setCurrentTime(0);
              if (progressBarRef.current) {
                progressBarRef.current.value = "0";
              }
            }
          }}
          disabled={!isPlayerReady}
          className="text-slate-100 hover:text-red-500 disabled:opacity-40 transition-colors text-base sm:text-lg w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-full hover:bg-white/10"
        >
          <svg className="w-[18px] h-[18px] fill-current" viewBox="0 0 24 24">
            <path d="M6 6h12v12H6z" />
          </svg>
        </button>

        {/* Timestamps */}
        <span className="text-[9px] sm:text-[10px] font-mono text-slate-400 whitespace-nowrap">
          {formatTime(currentTime)}
        </span>

        {/* Custom Progress Bar Slider */}
        <input
          ref={progressBarRef}
          type="range"
          min="0"
          max={duration || 100}
          defaultValue="0"
          step="0.1"
          onChange={(e) => {
            if (playerRef.current && isPlayerReady) {
              const targetTime = parseFloat(e.target.value);
              playerRef.current.seekTo(targetTime, true);
              setCurrentTime(targetTime);
            }
          }}
          className="grow h-[2px] bg-slate-800 rounded-lg appearance-none cursor-pointer accent-red-500 focus:outline-none"
          style={{
            WebkitAppearance: "none",
          }}
        />

        <span className="text-[9px] sm:text-[10px] font-mono text-slate-400 whitespace-nowrap">
          {formatTime(duration)}
        </span>

        {/* Volume & Mute control */}
        <div className="flex items-center gap-1 group/volume">
          <button
            onClick={() => {
              if (!playerRef.current || !isPlayerReady) return;
              if (isMuted) {
                playerRef.current.unMute();
                setIsMuted(false);
                playerRef.current.setVolume(volume);
              } else {
                playerRef.current.mute();
                setIsMuted(true);
              }
            }}
            className="text-slate-100 hover:text-red-500 transition-colors text-base sm:text-lg w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-full hover:bg-white/10"
          >
            {isMuted || volume === 0 ? (
              // Mute Icon
              <svg className="w-[18px] h-[18px] fill-current" viewBox="0 0 24 24">
                <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.21.05-.42.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.03a8.99 8.99 0 003.74-1.77L19.73 21 21 19.73 4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
              </svg>
            ) : volume < 50 ? (
              // Low Volume Icon
              <svg className="w-[18px] h-[18px] fill-current" viewBox="0 0 24 24">
                <path d="M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z" />
              </svg>
            ) : (
              // High Volume Icon
              <svg className="w-[18px] h-[18px] fill-current" viewBox="0 0 24 24">
                <path d="M3 9v6h4l5 5V4L9 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
              </svg>
            )}
          </button>
          <input
            type="range"
            min="0"
            max="100"
            value={isMuted ? 0 : volume}
            onChange={(e) => {
              const vol = parseInt(e.target.value);
              setVolume(vol);
              if (playerRef.current && isPlayerReady) {
                playerRef.current.setVolume(vol);
                if (vol > 0 && isMuted) {
                  playerRef.current.unMute();
                  setIsMuted(false);
                }
              }
            }}
            className="w-0 md:group-hover/volume:w-16 opacity-0 md:group-hover/volume:opacity-100 transition-all duration-300 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-red-500 focus:outline-none"
            style={{ WebkitAppearance: "none" }}
          />
        </div>

        {/* Fullscreen Button */}
        <button
          onClick={toggleFullscreen}
          className="text-slate-100 hover:text-red-500 transition-colors text-xs sm:text-sm w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-full hover:bg-white/10"
        >
          {isFullscreen ? (
            <svg className="w-[18px] h-[18px] fill-none stroke-current" viewBox="0 0 24 24" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h4V4M20 8h-4V4M4 16h4v4M20 16h-4v4" />
            </svg>
          ) : (
            <svg className="w-[18px] h-[18px] fill-none stroke-current" viewBox="0 0 24 24" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4" />
            </svg>
          )}
        </button>
      </div>

      {/* 6. Custom React Loading Spinner Overlay */}
      {!isPlayerReady && (
        <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center gap-4 z-30 transition-opacity duration-500 text-center px-6">
          <div className="w-10 h-10 sm:w-12 sm:h-12 border-4 border-red-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs sm:text-sm font-medium text-slate-400">Loading secure video stream...</p>
        </div>
      )}
    </div>
  );
}
