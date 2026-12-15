import {
  Box,
  Button,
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
  const { catalog, notify } = useApp();
  const t = catalog.topics.find((x) => x.id === Number(id));
  const { data, reload, error } = useLoad("/topics/" + id + "/notes");
  const { data: stats } = useLoad("/statistics");
  const [note, setNote] = useState("");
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
                notify((e as Error).message, "error");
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
          <Typography color="text.secondary" mb={2}>
            Bu konunun PDF’lerini klasörleriyle birlikte PDF Kütüphanesi’nden yönetebilirsin.
          </Typography>
          <Button component={Link} to={`/materyaller?topicId=${id}`} variant="contained">
            Bu konunun PDF’lerini aç
          </Button>
        </Paper>
      </Box>
    </>
  );
}
