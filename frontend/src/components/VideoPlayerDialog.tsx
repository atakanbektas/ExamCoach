import OpenInNewOutlined from "@mui/icons-material/OpenInNewOutlined";
import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from "@mui/material";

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
}: {
  video: any | null;
  onClose: () => void;
}) {
  const videoId = video ? youtubeVideoId(video.url) : null;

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
                  <iframe
                    title={video.title}
                    src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
                  />
                </Stack>
                <Typography variant="caption" color="text.secondary" display="block" mt={1}>
                  Video YouTube tarafından sağlanır. Bazı videolarda site içinde oynatma kapalı olabilir.
                </Typography>
              </>
            ) : (
              <Stack spacing={2} py={2}>
                <Typography>
                  Bu kayıt doğrudan video bağlantısı içermiyor; YouTube arama sayfasından açabilirsin.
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
