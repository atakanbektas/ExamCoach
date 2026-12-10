import {
  DeleteOutline,
  OpenInNew,
  UploadFileOutlined,
} from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link, useParams } from "react-router-dom";
import { api, n } from "../api";
import { Load, PageTitle, Stat, useApp, useLoad } from "../components/common";

export function TopicPage() {
  const { id } = useParams();
  const { catalog, refresh, notify } = useApp();
  const t = catalog.topics.find((x) => x.id === Number(id));
  const { data, reload, error } = useLoad("/topics/" + id + "/notes");
  const { data: stats } = useLoad("/statistics");
  const [note, setNote] = useState(""),
    [sub, setSub] = useState("");
  if (!t || !data) return <Load error={error} />;
  const stat = stats?.topics.find((x: any) => x.id === t.id);
  return (
    <>
      <PageTitle title={t.name} sub={t.description} />
      <Stack direction="row" gap={1} flexWrap="wrap" mb={3}>
        <Button component={Link} to={"/videolar?topic=" + id}>
          Eğitim videoları
        </Button>
        <Button component={Link} to={"/sorular?topic=" + id}>
          Soru bankası
        </Button>
        <Button component={Link} to={"/testler?topic=" + id}>
          Konu testi çöz
        </Button>
        <Button component={Link} to={"/soru-ekle?topic=" + id}>
          Soru ekle
        </Button>
      </Stack>
      {stat && (
        <Box className="grid three" mb={3}>
          <Stat
            label="Video ilerlemesi"
            value={
              stat.totalMinutes
                ? `%${n((stat.watchedMinutes / stat.totalMinutes) * 100, 1)}`
                : "Video yok"
            }
          />
          <Stat label="Konu soruları" value={stat.questions.total} />
          <Stat
            label="Geçmiş cevap başarısı"
            value={
              stat.performance.success === null
                ? "Henüz ölçülmedi"
                : `%${n(stat.performance.success, 1)}`
            }
          />
        </Box>
      )}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6">Alt konular</Typography>
        <Stack direction="row" gap={1} flexWrap="wrap" my={2}>
          {catalog.topics
            .filter((x) => x.parentTopicId === t.id)
            .map((x) => (
              <Chip
                key={x.id}
                label={x.name}
                component={Link}
                to={"/dersler/" + x.id}
                clickable
              />
            ))}
        </Stack>
        <Stack direction="row" gap={1}>
          <TextField
            label="Yeni alt konu"
            value={sub}
            onChange={(e) => setSub(e.target.value)}
          />
          <Button
            onClick={async () => {
              try {
                await api("/topics", {
                  subjectId: t.subjectId,
                  parentTopicId: t.id,
                  name: sub,
                  description: "",
                  active: true,
                });
                setSub("");
                await refresh();
              } catch (e) {
                notify((e as Error).message);
              }
            }}
          >
            Ekle
          </Button>
        </Stack>
      </Paper>
      <Box className="grid two">
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" mb={2}>
            Kişisel notlar
          </Typography>
          <TextField
            fullWidth
            multiline
            minRows={4}
            label="Notun (Markdown desteklenir)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <Button
            sx={{ my: 2 }}
            variant="contained"
            disabled={!note.trim()}
            onClick={async () => {
              try {
                await api("/topics/" + id + "/notes", { text: note });
                setNote("");
                await reload();
              } catch (e) {
                notify((e as Error).message);
              }
            }}
          >
            Not ekle
          </Button>
          {data.notes.map((x: any) => (
            <Paper key={x.id} sx={{ p: 2, mb: 1 }}>
              <ReactMarkdown>{x.text}</ReactMarkdown>
              <Button
                color="error"
                onClick={async () => {
                  await api("/notes/" + x.id, undefined, "DELETE");
                  await reload();
                }}
              >
                Sil
              </Button>
            </Paper>
          ))}
        </Paper>
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" mb={2}>
            PDF ders notları
          </Typography>
          <Button
            component="label"
            variant="outlined"
            startIcon={<UploadFileOutlined />}
          >
            PDF yükle
            <input
              type="file"
              accept="application/pdf"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  const form = new FormData();
                  form.append("file", f);
                  form.append("kind", "material");
                  const saved = await api("/files", form);
                  await api("/topics/" + id + "/materials", {
                    storedFileId: saved.id,
                    title: f.name,
                  });
                  await reload();
                } catch (e) {
                  notify((e as Error).message);
                }
                e.target.value = "";
              }}
            />
          </Button>
          {data.materials.map((x: any) => (
            <Stack key={x.id} direction="row" mt={2} alignItems="center">
              <Button
                href={"/api/files/" + x.fileId}
                target="_blank"
                endIcon={<OpenInNew />}
              >
                {x.title}
              </Button>
              <IconButton
                aria-label="PDF kaydını kaldır"
                onClick={async () => {
                  await api("/materials/" + x.id, undefined, "DELETE");
                  await reload();
                }}
              >
                <DeleteOutline />
              </IconButton>
            </Stack>
          ))}
        </Paper>
      </Box>
    </>
  );
}
