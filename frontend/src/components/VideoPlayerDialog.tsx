import OpenInNewOutlined from "@mui/icons-material/OpenInNewOutlined";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from "@mui/material";
import { useEffect, useRef, useState } from "react";

type YouTubeApi = {
  Player: new (element: HTMLElement, options: any) => any;
  PlayerState: { PLAYING: number };
};

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let youtubeApiPromise: Promise<YouTubeApi> | undefined;

function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!youtubeApiPromise) {
    youtubeApiPromise = new Promise<YouTubeApi>((resolve, reject) => {
      let settled = false;
      const finish = (error?: Error) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeout);
        if (error) {
          youtubeApiPromise = undefined;
          reject(error);
        } else if (window.YT?.Player) {
          resolve(window.YT);
        } else {
          youtubeApiPromise = undefined;
          reject(new Error("YouTube oynatıcısı başlatılamadı."));
        }
      };
      const timeout = window.setTimeout(
        () => finish(new Error("YouTube oynatıcısı zamanında yüklenemedi.")),
        15000,
      );
      const previousReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previousReady?.();
        finish();
      };
      let script = document.querySelector<HTMLScriptElement>(
        'script[src="https://www.youtube.com/iframe_api"]',
      );
      if (!script) {
        script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        script.onerror = () => finish(new Error("YouTube oynatıcı dosyası yüklenemedi."));
        document.head.appendChild(script);
      } else {
        script.addEventListener(
          "error",
          () => finish(new Error("YouTube oynatıcı dosyası yüklenemedi.")),
          { once: true },
        );
      }
    });
  }
  return youtubeApiPromise;
}

function youtubeVideoId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (!["youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be", "youtube-nocookie.com"].includes(host))
      return null;

    const parts = url.pathname.split("/").filter(Boolean);
    const id =
      host === "youtu.be"
        ? parts[0]
        : url.pathname === "/watch"
          ? url.searchParams.get("v")
          : ["embed", "shorts", "live"].includes(parts[0] ?? "")
            ? parts[1]
            : null;
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function VideoPlayerDialog({
  video,
  onClose,
  onWatch,
}: {
  video: any | null;
  onClose: () => void;
  onWatch: (seconds: number) => Promise<void>;
}) {
  const videoId = video ? youtubeVideoId(video.url) : null;
  const playerHost = useRef<HTMLDivElement>(null);
  const onWatchRef = useRef(onWatch);
  const [playerError, setPlayerError] = useState("");
  const [playerReady, setPlayerReady] = useState(false);

  useEffect(() => {
    onWatchRef.current = onWatch;
  }, [onWatch]);

  useEffect(() => {
    if (!videoId || !video || !playerHost.current) return;
    let cancelled = false;
    let player: any;
    let timer: number | undefined;
    let lastTime: number | null = null;
    let pendingSeconds = 0;
    let saveChain = Promise.resolve();
    setPlayerReady(false);
    setPlayerError("");

    const flush = () => {
      if (pendingSeconds < 0.1) return;
      const seconds = pendingSeconds;
      pendingSeconds = 0;
      saveChain = saveChain.then(() => onWatchRef.current(seconds));
    };
    const sample = () => {
      if (!player) return;
      const current = Number(player.getCurrentTime());
      if (Number.isFinite(current)) {
        if (lastTime !== null) {
          const elapsed = current - lastTime;
          // Ignore seeks and stalls; count only elapsed playback time.
          if (elapsed > 0 && elapsed <= 15) pendingSeconds += elapsed;
        }
        lastTime = current;
      }
      if (pendingSeconds >= 15) flush();
    };
    const stopTracking = (takeFinalSample: boolean) => {
      if (timer !== undefined) window.clearInterval(timer);
      timer = undefined;
      if (takeFinalSample) sample();
      lastTime = null;
      flush();
    };

    void loadYouTubeApi()
      .then((youtube) => {
        if (cancelled || !playerHost.current) return;
        player = new youtube.Player(playerHost.current, {
          videoId,
          playerVars: {
            autoplay: 1,
            enablejsapi: 1,
            origin: window.location.origin,
            rel: 0,
          },
          events: {
            onReady: () => {
              if (!cancelled) setPlayerReady(true);
              if (player) lastTime = Number(player.getCurrentTime()) || 0;
            },
            onStateChange: (event: { data: number }) => {
              if (event.data === youtube.PlayerState.PLAYING) {
                if (timer !== undefined) window.clearInterval(timer);
                lastTime = Number(player.getCurrentTime()) || 0;
                timer = window.setInterval(sample, 5000);
              } else {
                stopTracking(true);
              }
            },
            onError: (event: { data: number }) => {
              const messages: Record<number, string> = {
                2: "YouTube video bağlantısı geçersiz.",
                5: "Video tarayıcıda oynatılamıyor.",
                100: "Video kaldırılmış, gizli veya erişime kapalı.",
                101: "Video sahibi bu videonun başka sitelerde oynatılmasına izin vermiyor.",
                150: "Video sahibi bu videonun başka sitelerde oynatılmasına izin vermiyor.",
                153: "YouTube oynatıcı isteği doğrulanamadı. Videoyu YouTube’da açabilirsin.",
              };
              if (!cancelled) {
                setPlayerReady(false);
                setPlayerError(messages[event.data] ?? `YouTube oynatıcı hatası (${event.data}).`);
              }
            },
          },
        });
      })
      .catch((error: Error) => {
        if (!cancelled) {
          setPlayerReady(false);
          setPlayerError(error.message);
        }
      });

    return () => {
      cancelled = true;
      stopTracking(true);
      player?.destroy();
    };
  }, [video?.id, videoId]);

  useEffect(() => {
    setPlayerError("");
  }, [video?.id]);

  return (
    <Dialog open={!!video} onClose={onClose} fullWidth maxWidth="md">
      {video && (
        <>
          <DialogTitle>
            {video.sequence}. {video.title}
          </DialogTitle>
          <DialogContent>
            {videoId ? (
              <>
                <Stack
                  sx={{
                    position: "relative",
                    width: "100%",
                    aspectRatio: "16 / 9",
                    bgcolor: "#000",
                    borderRadius: 1,
                    overflow: "hidden",
                  }}
                >
                  <Box
                    ref={playerHost}
                    sx={{
                      position: "absolute",
                      inset: 0,
                      width: "100%",
                      height: "100%",
                      zIndex: 1,
                      visibility: playerReady ? "visible" : "hidden",
                    }}
                  />
                  <iframe
                    title={`${video.title} YouTube oynatıcısı`}
                    src={`https://www.youtube.com/embed/${videoId}?enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}&rel=0`}
                    referrerPolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    style={{
                      position: "absolute",
                      inset: 0,
                      width: "100%",
                      height: "100%",
                      border: 0,
                      visibility: playerReady ? "hidden" : "visible",
                      zIndex: 0,
                    }}
                  />
                </Stack>
                {playerError ? (
                  <Alert severity="warning" sx={{ mt: 1 }}>
                    {playerError} <a href={video.url} target="_blank" rel="noreferrer">YouTube’da aç</a>
                  </Alert>
                ) : null}
                <Typography variant="caption" color="text.secondary" display="block" mt={1}>
                  Oynatılan süre otomatik olarak günlük hedefe ve video ilerlemene eklenir.
                </Typography>
              </>
            ) : (
              <Stack spacing={2} py={2}>
                <Typography>
                  Bu kayıt doğrudan YouTube videosu içermiyor; site dışında izlenen süreyi elle kaydedebilirsin.
                </Typography>
                <Button
                  component="a"
                  href={video.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  endIcon={<OpenInNewOutlined />}
                  sx={{ alignSelf: "flex-start" }}
                >
                  YouTube’da aç
                </Button>
              </Stack>
            )}
          </DialogContent>
        </>
      )}
    </Dialog>
  );
}
