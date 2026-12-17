import {
  CheckCircleOutline,
  EditOutlined,
  ExpandLess,
  ExpandMore,
  PlayCircleOutline,
} from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { api, date, n } from "../api";
import { Empty, Load, PageTitle, useApp, useLoad } from "../components/common";
import { VideoPlayerDialog } from "../components/VideoPlayerDialog";

export function Videos() {
  const { catalog, notify } = useApp();
  const { data: videos, error, reload } = useLoad<any[]>("/videos");
  const params = new URLSearchParams(useLocation().search);
  const [subject, setSubject] = useState(""),
    [topic, setTopic] = useState(params.get("topic") ?? ""),
    [teacher, setTeacher] = useState(""),
    [status, setStatus] = useState(""),
    [search, setSearch] = useState(""),
    [edit, setEdit] = useState<any>(null),
    [playing, setPlaying] = useState<any>(null),
    [open, setOpen] = useState<Set<number>>(new Set());
  useEffect(() => {
    const r = videos && resumeVideo(videos);
    if (r) setOpen(new Set([r.teacherId]));
  }, [!!videos]);
  const availableVideos = videos ?? [];
  const filtered = availableVideos.filter(
    (v) =>
      (!subject || v.subjectId === +subject) &&
      (!teacher || v.teacherId === +teacher) &&
      (!topic || v.topicId === +topic) &&
      (!status || v.status === status) &&
      (!search ||
        v.title
          .toLocaleLowerCase("tr")
          .includes(search.toLocaleLowerCase("tr"))),
  );
  const filtering = !!(topic || status || search);
  const resume = resumeVideo(availableVideos);
  const groups: {
    teacherId: number;
    teacher: string;
    subject: string;
    videos: any[];
    total: number;
    watched: number;
  }[] = [];
  for (const v of filtered) {
    let g = groups.find((x) => x.teacherId === v.teacherId);
    if (!g) {
      g = {
        teacherId: v.teacherId,
        teacher: v.teacher,
        subject: catalog.subjects.find((s) => s.id === v.subjectId)?.name ?? "",
        videos: [],
        total: 0,
        watched: 0,
      };
      groups.push(g);
    }
    g.videos.push(v);
    g.total += v.durationMinutes;
    g.watched += v.watchedMinutes;
  }
  const toggle = (id: number) =>
    setOpen((o) => {
      const c = new Set(o);
      if (c.has(id)) c.delete(id);
      else c.add(id);
      return c;
    });
  const total = filtered.reduce((s, v) => s + v.durationMinutes, 0),
    watched = filtered.reduce((s, v) => s + v.watchedMinutes, 0);
  const save = async (v: any) => {
    try {
      await api(
        "/videos/" + v.id,
        {
          watchedMinutes: Number(v.watchedMinutes),
          status: v.status,
          note: v.note,
          watchedAt: v.watchedAt || null,
        },
        "PUT",
      );
      setEdit(null);
      await reload();
      notify("İzleme kaydı güncellendi.");
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };
  const recordWatchedSeconds = useCallback(
    async (videoId: number, seconds: number) => {
      try {
        await api(`/videos/${videoId}/watch`, { seconds }, "POST");
        await reload();
      } catch (e) {
        notify((e as Error).message, "error");
      }
    },
    [notify, reload],
  );
  if (!videos) return <Load error={error} />;
  return (
    <>
      <PageTitle
        title="Eğitim Videoları"
        sub="Altı eğitim serisi. Tek bir hedef. İlerleme, izlenen süreye göre hesaplanır."
      />
      <Paper sx={{ p: 2.5, mb: 3 }}>
        <Stack direction="row" justifyContent="space-between" mb={1}>
          <Typography>
            {filtered.length} video · {n(watched / 60, 2)} / {n(total / 60, 2)}{" "}
            saat
          </Typography>
          <Typography fontWeight={700}>
            %{n(total ? (watched / total) * 100 : 0, 2)}
          </Typography>
        </Stack>
        <LinearProgress
          variant="determinate"
          value={total ? (watched / total) * 100 : 0}
          sx={{ height: 7, borderRadius: 4 }}
        />
      </Paper>
      <Box className="filters">
        <TextField
          label="Video ara"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <TextField
          select
          label="Ders"
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value);
            setTopic("");
          }}
        >
          <MenuItem value="">Tümü</MenuItem>
          {catalog.subjects.map((s) => (
            <MenuItem key={s.id} value={s.id}>
              {s.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Hoca"
          value={teacher}
          onChange={(e) => setTeacher(e.target.value)}
        >
          <MenuItem value="">Tümü</MenuItem>
          {catalog.teachers.map((t) => (
            <MenuItem key={t.id} value={t.id}>
              {t.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Konu"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        >
          <MenuItem value="">Tümü</MenuItem>
          {catalog.topics
            .filter(
              (t) => !t.parentTopicId && (!subject || t.subjectId === +subject),
            )
            .map((t) => (
              <MenuItem key={t.id} value={t.id}>
                {t.name}
              </MenuItem>
            ))}
        </TextField>
        <TextField
          select
          label="Durum"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <MenuItem value="">Tümü</MenuItem>
          {["Bekliyor", "İzleniyor", "İzlendi", "Tekrar izlenecek"].map((s) => (
            <MenuItem value={s} key={s}>
              {s}
            </MenuItem>
          ))}
        </TextField>
      </Box>
      {resume && !filtering && (
        <Paper sx={{ p: 2.5, mb: 3 }} className="resume-card">
          <Typography variant="overline" color="text.secondary">
            Kaldığın yer
          </Typography>
          <VideoRow
            v={resume}
            onEdit={setEdit}
            onPlay={setPlaying}
            onWatched={(v) =>
              save({ ...v, status: "İzlendi", watchedAt: null })
            }
          />
        </Paper>
      )}
      {filtered.length === 0 ? (
        <Empty text="Bu filtrelerde video bulunamadı." />
      ) : (
        groups.map((g) => {
          const isOpen = filtering || open.has(g.teacherId);
          return (
            <Paper key={g.teacherId} sx={{ mb: 1.5, overflow: "hidden" }}>
              <Box
                component="button"
                className="group-head"
                aria-expanded={isOpen}
                onClick={() => toggle(g.teacherId)}
              >
                {isOpen ? <ExpandLess /> : <ExpandMore />}
                <Box sx={{ flex: 1, minWidth: 0, textAlign: "left" }}>
                  <Typography fontWeight={700}>{g.teacher}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {g.subject} · {g.videos.length} video ·{" "}
                    {n(g.watched / 60, 1)} / {n(g.total / 60, 1)} saat
                  </Typography>
                  <LinearProgress
                    variant="determinate"
                    value={g.total ? (g.watched / g.total) * 100 : 0}
                    sx={{ height: 5, borderRadius: 3, mt: 0.75, maxWidth: 420 }}
                  />
                </Box>
                <Typography fontWeight={700}>
                  %{n(g.total ? (g.watched / g.total) * 100 : 0, 1)}
                </Typography>
              </Box>
              {isOpen && (
                <Box className="video-grid">
                  {g.videos.map((v) => (
                    <VideoTile
                      key={v.id}
                      v={v}
                      highlight={v.id === resume?.id}
                      onEdit={setEdit}
                      onPlay={setPlaying}
                      onWatched={(v) =>
                        save({ ...v, status: "İzlendi", watchedAt: null })
                      }
                    />
                  ))}
                </Box>
              )}
            </Paper>
          );
        })
      )}
      <Dialog open={!!edit} onClose={() => setEdit(null)} fullWidth>
        <DialogTitle>İzleme kaydı</DialogTitle>
        <DialogContent>
          {edit && (
            <Stack spacing={2} mt={1}>
              <Typography>
                {edit.title} · {n(edit.durationMinutes, 2)} dakika
              </Typography>
              <TextField
                select
                label="Durum"
                value={edit.status}
                onChange={(e) => setEdit({ ...edit, status: e.target.value })}
              >
                {["Bekliyor", "İzleniyor", "İzlendi", "Tekrar izlenecek"].map(
                  (s) => (
                    <MenuItem key={s} value={s}>
                      {s}
                    </MenuItem>
                  ),
                )}
              </TextField>
              <TextField
                type="number"
                label="İzlenen dakika"
                value={edit.watchedMinutes}
                inputProps={{ min: 0, max: edit.durationMinutes, step: 0.01 }}
                onChange={(e) =>
                  setEdit({ ...edit, watchedMinutes: e.target.value })
                }
              />
              <TextField
                type="date"
                label="İzleme tarihi (İstanbul)"
                helperText="İzlendi olarak kaydedince video süresi bu tarihin hedefine eklenir."
                slotProps={{ inputLabel: { shrink: true } }}
                value={
                  edit.watchedAt
                    ? new Date(new Date(edit.watchedAt).getTime() + 10800000)
                        .toISOString()
                        .slice(0, 10)
                    : ""
                }
                onChange={(e) =>
                  setEdit({
                    ...edit,
                    watchedAt: e.target.value
                      ? e.target.value + "T12:00:00+03:00"
                      : null,
                  })
                }
              />
              <TextField
                multiline
                minRows={3}
                label="Kişisel not"
                value={edit.note}
                onChange={(e) => setEdit({ ...edit, note: e.target.value })}
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEdit(null)}>Vazgeç</Button>
          <Button variant="contained" onClick={() => save(edit)}>
            Kaydet
          </Button>
        </DialogActions>
      </Dialog>
      <VideoPlayerDialog
        video={playing}
        onClose={() => setPlaying(null)}
        onWatch={(seconds) => recordWatchedSeconds(playing?.id, seconds)}
      />
    </>
  );
}

/** Kaldığın video: önce yarım kalan (İzleniyor) en son video; yoksa en son
 * izleme yapılan serideki bir sonraki izlenmemiş video; yoksa ilk bekleyen. */
export function resumeVideo(videos: any[]): any | null {
  const time = (v: any) => (v.watchedAt ? new Date(v.watchedAt).getTime() : 0);
  const inProgress = videos
    .filter((v) => v.status === "İzleniyor")
    .sort((a, b) => time(b) - time(a));
  if (inProgress.length) return inProgress[0];
  const last = videos
    .filter((v) => v.watchedAt && v.status === "İzlendi")
    .sort((a, b) => time(b) - time(a) || b.sequence - a.sequence)[0];
  const pending = (v: any) => v.status !== "İzlendi";
  if (last) {
    const next = videos
      .filter(
        (v) =>
          v.teacherId === last.teacherId &&
          v.sequence > last.sequence &&
          pending(v),
      )
      .sort((a, b) => a.sequence - b.sequence)[0];
    if (next) return next;
  }
  return videos.find(pending) ?? null;
}

function VideoRow({
  v,
  highlight,
  onEdit,
  onWatched,
  onPlay,
}: {
  v: any;
  highlight?: boolean;
  onEdit: (v: any) => void;
  onWatched: (v: any) => void;
  onPlay: (v: any) => void;
}) {
  return (
    <Box className={"video-row" + (highlight ? " highlight" : "")}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography fontWeight={600}>
          {v.sequence}. {v.title}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {v.topic} · {n(v.watchedMinutes, 1)} / {n(v.durationMinutes, 1)} dk.
          {v.watchedAt ? " · " + date(v.watchedAt) : ""}
        </Typography>
        {v.note && (
          <Typography variant="caption" display="block" color="text.secondary">
            Not: {v.note}
          </Typography>
        )}
      </Box>
      <Chip
        label={v.status}
        size="small"
        color={
          v.status === "İzlendi"
            ? "success"
            : v.status === "İzleniyor"
              ? "info"
              : v.status === "Tekrar izlenecek"
                ? "warning"
                : "default"
        }
      />
      <Stack direction="row">
        <Tooltip
          title={
            v.linkType === "Arama"
              ? "YouTube’da ara (doğrulanmamış bağlantı)"
              : "Videoyu aç"
          }
        >
          <IconButton
            aria-label="Videoyu aç"
            onClick={() => onPlay(v)}
          >
            <PlayCircleOutline />
          </IconButton>
        </Tooltip>
        <IconButton
          aria-label="İzleme kaydını düzenle"
          onClick={() => onEdit(v)}
        >
          <EditOutlined />
        </IconButton>
        {v.status !== "İzlendi" && (
          <IconButton
            aria-label="İzlendi işaretle"
            onClick={() => onWatched(v)}
          >
            <CheckCircleOutline />
          </IconButton>
        )}
      </Stack>
    </Box>
  );
}

function VideoTile({
  v,
  highlight,
  onEdit,
  onWatched,
  onPlay,
}: {
  v: any;
  highlight?: boolean;
  onEdit: (v: any) => void;
  onWatched: (v: any) => void;
  onPlay: (v: any) => void;
}) {
  return (
    <Paper
      className={"video-tile" + (v.status === "İzlendi" ? " video-tile-complete" : "")}
      variant="outlined"
      sx={{
        borderWidth: v.status === "İzlendi" ? 2 : 1,
        borderColor: highlight
          ? "primary.main"
          : v.status === "İzlendi"
            ? "success.main"
            : "divider",
        bgcolor:
          v.status === "İzlendi"
            ? (theme) =>
                alpha(
                  theme.palette.success.main,
                  theme.palette.mode === "dark" ? 0.23 : 0.12,
                )
            : highlight
              ? "action.selected"
              : "background.paper",
        boxShadow:
          v.status === "İzlendi"
            ? (theme) => `0 0 0 3px ${alpha(theme.palette.success.main, 0.12)}`
            : "none",
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography fontWeight={800} color="primary" variant="h6">
          {v.sequence}
        </Typography>
        <Chip
          size="small"
          label={v.status}
          color={
            v.status === "İzlendi"
              ? "success"
              : v.status === "İzleniyor"
                ? "info"
                : v.status === "Tekrar izlenecek"
                  ? "warning"
                  : "default"
          }
          sx={{ fontSize: 11 }}
        />
      </Stack>
      <Tooltip title={v.title}>
        <Typography className="video-title" fontWeight={600} variant="body2">
          {v.title}
        </Typography>
      </Tooltip>
      <Typography variant="caption" color="text.secondary">
        {n(v.watchedMinutes, 1)} / {n(v.durationMinutes, 1)} dk.
      </Typography>
      <LinearProgress
        variant="determinate"
        value={Math.min(100, (v.watchedMinutes / v.durationMinutes) * 100)}
        sx={{ borderRadius: 2 }}
      />
      <Stack direction="row" justifyContent="space-between" mt="auto">
        <Tooltip
          title={v.linkType === "Arama" ? "YouTube’da ara" : "Videoyu aç"}
        >
          <IconButton
            size="small"
            aria-label="Videoyu aç"
            onClick={() => onPlay(v)}
          >
            <PlayCircleOutline />
          </IconButton>
        </Tooltip>
        <Tooltip title="İzleme kaydı ve notlar">
          <IconButton
            size="small"
            aria-label="İzleme kaydını düzenle"
            onClick={() => onEdit(v)}
          >
            <EditOutlined />
          </IconButton>
        </Tooltip>
        <Tooltip
          title={v.status === "İzlendi" ? "Tamamlandı" : "İzlendi işaretle"}
        >
          <span>
            <IconButton
              size="small"
              color="success"
              aria-label="İzlendi işaretle"
              disabled={v.status === "İzlendi"}
              onClick={() => onWatched(v)}
            >
              <CheckCircleOutline />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>
    </Paper>
  );
}
