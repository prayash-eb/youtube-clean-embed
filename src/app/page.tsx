"use client";

import React, { useEffect, useState } from "react";
import SecureVideoPlayer from "../components/SecureVideoPlayer";
import { fetchVideoFromDB, VideoRecord } from "../services/videoService";

export default function Home() {
  const [selectedVideoId, setSelectedVideoId] = useState("video-101");
  const [videoRecord, setVideoRecord] = useState<VideoRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch video record from mock database dynamically when selected ID changes
  useEffect(() => {
    let active = true;
    setIsLoading(true);
    
    fetchVideoFromDB(selectedVideoId).then((record) => {
      if (!active) return;
      setVideoRecord(record);
      setIsLoading(false);
    });

    return () => {
      active = false;
    };
  }, [selectedVideoId]);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="max-w-4xl w-full bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden">
        
        {/* Dashboard Header */}
        <div className="p-6 border-b border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <span className="p-2 bg-red-600/10 text-red-500 rounded-lg">
                {/* Secure Shield Icon SVG */}
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </span>
              Enterprise Secure Video Hub
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Reusable white-labeled player powered by Next.js & YouTube player sandbox parameters.
            </p>
          </div>

          {/* Database Selector Buttons */}
          <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-lg border border-slate-800">
            <button
              onClick={() => setSelectedVideoId("video-101")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                selectedVideoId === "video-101"
                  ? "bg-red-600 text-white shadow"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Demo Video 1
            </button>
            <button
              onClick={() => setSelectedVideoId("video-102")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                selectedVideoId === "video-102"
                  ? "bg-red-600 text-white shadow"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Demo Video 2
            </button>
          </div>
        </div>

        {/* Video Player Display Section */}
        <div className="p-6 bg-slate-900">
          {isLoading || !videoRecord ? (
            // Shimmer Loading Skeleton
            <div className="w-full aspect-video bg-slate-950 rounded-xl border border-slate-800/80 animate-pulse flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 border-4 border-red-500 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-xs text-slate-500">Querying dynamic database record...</span>
            </div>
          ) : (
            <div>
              {/* Render the fully reusable, secure player component */}
              <SecureVideoPlayer youtubeId={videoRecord.youtubeId} key={videoRecord.youtubeId} />
              
              {/* Active Stream Metadata */}
              <div className="mt-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-200">{videoRecord.title}</h2>
                  <p className="text-[10px] text-slate-500 mt-0.5">Database ID: <span className="font-mono">{videoRecord.id}</span></p>
                </div>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-medium">
                  SECURE BUFFER ACTIVE
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Best Practice Architecture Specs */}
        <div className="p-6 bg-slate-950/40 border-t border-slate-800 text-xs text-slate-400">
          <h3 className="font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
            <svg className="w-4 h-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Component Architecture & Best Practices
          </h3>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 list-disc pl-4">
            <li>
              <strong>SSR Safety</strong>: Leverages <code>"use client"</code> and conditional global script injection to prevent hydration mismatches during server-side renders.
            </li>
            <li>
              <strong>Unmount Cleanup</strong>: Completely purges event listeners, global loops, and destroys player objects when components swap or unmount to avoid memory leaks.
            </li>
            <li>
              <strong>Strict Masking</strong>: Completely cuts off top and bottom coordinates to hide YouTube logo popups and floating progress tickers.
            </li>
            <li>
              <strong>Dynamic Database Bindings</strong>: Completely modularized; changing the parent state dynamically re-mounts the player with zero residual DOM conflicts.
            </li>
          </ul>
        </div>

      </div>
    </main>
  );
}
