import { NextRequest, NextResponse } from "next/server";
import { getVimeoPlayback, extractVimeoId } from "@/lib/media/vimeo";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawId = searchParams.get("videoId") || searchParams.get("id") || searchParams.get("url");

  if (!rawId) {
    return NextResponse.json(
      { error: "Missing 'videoId' query parameter." },
      { status: 400 }
    );
  }

  const videoId = extractVimeoId(rawId);
  if (!videoId) {
    return NextResponse.json(
      { error: `Invalid Vimeo Video ID or URL: "${rawId}".` },
      { status: 400 }
    );
  }

  const token = process.env.VIMEO_ACCESS_TOKEN;
  if (!token) {
    return NextResponse.json(
      {
        error: "VIMEO_ACCESS_TOKEN is not configured on the server. Please add VIMEO_ACCESS_TOKEN to .env.local with 'video_files' permission.",
        isTokenMissing: true,
        videoId,
      },
      { status: 503 }
    );
  }

  try {
    const playback = await getVimeoPlayback(videoId);

    if (!playback || !playback.hlsUrl) {
      return NextResponse.json(
        {
          error: "Vimeo returned no playback stream files. Ensure your Vimeo account has video file access and the token has 'video_files' scope.",
          videoId,
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        videoId: playback.videoId,
        hlsUrl: playback.hlsUrl,
        hlsTopVariantUrl: playback.hlsTopVariantUrl,
        hlsTopWidth: playback.hlsTopWidth,
        hlsTopHeight: playback.hlsTopHeight,
        mp4Url: playback.mp4Url,
        allMp4s: playback.allMp4s,
        posterUrl: playback.posterUrl,
        title: playback.title,
        duration: playback.duration,
        expiresAt: playback.expiresAt,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=300",
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      {
        error: err?.message || "Failed to fetch Vimeo playback stream",
        videoId,
      },
      { status: 500 }
    );
  }
}
