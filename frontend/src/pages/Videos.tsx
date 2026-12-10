import {
  CheckCircleOutline,
  EditOutlined,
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
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { api, date, n } from "../api";
import { Empty, Load, PageTitle, useApp, useLoad } from "../components/common";

export function Videos() {
  const { catalog, notify } = useApp();
  const { data: videos, error, reload } = useLoad<any[]>("/videos");
  const params = new URLSearchParams(useLocation().search);
  const [subject, setSubject] = useState(""),
    [topic, setTopic] = useState(params.get("topic") ?? ""),
    [teacher, setTeacher] = useState(""),
    [status, setStatus] = useState(""),
    [search, setSearch] = useState(""),
    [edit, setEdit] = useState<any>(null);
  if (!videos) return <Load error={error} />;
  const filtered = videos.filter(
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
      notify((e as Error).message);
    }
  };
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
      {filtered.length === 0 ? (
        <Empty text="Bu filtrelerde video bulunamadı." />
      ) : (
        <Paper className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Video / konu</th>
                <th>Hoca</th>
                <th>Süre</th>
                <th>Durum</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((v) => (
                <tr key={v.id}>
                  <td>
                    <Typography fontWeight={600}>
                      {v.sequence}. {v.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {v.topic}
                    </Typography>
                  </td>
                  <td>{v.teacher}</td>
                  <td>
                    {n(v.watchedMinutes, 1)} / {n(v.durationMinutes, 1)} dk.
                  </td>
                  <td>
                    <Chip
                      label={v.status}
                      size="small"
                      color={v.status === "İzlendi" ? "success" : "default"}
                    />
                    <Typography display="block" variant="caption">
                      {date(v.watchedAt)}
                    </Typography>
                  </td>
                  <td>
                    <Stack direction="row">
                      <Tooltip
                        title={
                          v.linkType === "Arama"
                            ? "YouTube’da ara (doğrulanmamış bağlantı)"
                            : "Videoyu aç"
                        }
                      >
                        <IconButton
                          href={v.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Videoyu aç"
                        >
                          <PlayCircleOutline />
                        </IconButton>
                      </Tooltip>
                      <IconButton
                        aria-label="İzleme kaydını düzenle"
                        onClick={() => setEdit(v)}
                      >
                        <EditOutlined />
                      </IconButton>
                      {v.status !== "İzlendi" && (
                        <IconButton
                          aria-label="İzlendi işaretle"
                          onClick={() =>
                            save({ ...v, status: "İzlendi", watchedAt: null })
                          }
                        >
                          <CheckCircleOutline />
                        </IconButton>
                      )}
                    </Stack>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Paper>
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
    </>
  );
}
