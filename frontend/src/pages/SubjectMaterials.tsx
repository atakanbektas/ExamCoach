import {
  DeleteOutline,
  EditOutlined,
  OpenInNew,
  PictureAsPdfOutlined,
  UploadFileOutlined,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, n } from "../api";
import { Empty, Load, PageTitle, useApp, useLoad } from "../components/common";

export function SubjectMaterials() {
  const { id } = useParams();
  const { catalog } = useApp();
  const subject = catalog.subjects.find((s) => s.id === Number(id));
  const { data, error, reload } = useLoad<any[]>(`/subjects/${id}/materials`);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [edit, setEdit] = useState<any>(null);
  const [remove, setRemove] = useState<any>(null);
  if (!data || !subject) return <Load error={error} />;
  const filtered = data.filter((m) =>
    m.title.toLocaleLowerCase("tr").includes(search.toLocaleLowerCase("tr")),
  );
  return (
    <>
      <Button component={Link} to="/dersler" sx={{ mb: 2 }}>
        Derslerime dön
      </Button>
      <PageTitle
        title={`${subject.name} · PDF notları`}
        sub="Konu anlatımlarını ve ders notlarını burada topla. Konulara yüklediğin PDF’ler de bu listede görünür."
      />
      <Paper sx={{ p: 2, mb: 3 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          gap={2}
          alignItems={{ sm: "center" }}
        >
          <Button
            component="label"
            variant="contained"
            disabled={busy}
            startIcon={<UploadFileOutlined />}
          >
            PDF yükle
            <input
              type="file"
              aria-label="Ders PDF dosyaları"
              accept="application/pdf,.pdf"
              multiple
              hidden
              onChange={async (event) => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = "";
                if (!files.length) return;
                setBusy(true);
                setMessage("");
                const errors: string[] = [];
                try {
                  for (const file of files) {
                    try {
                      if (file.size > 10 * 1024 * 1024)
                        throw Error("Dosya en fazla 10 MB olabilir.");
                      const form = new FormData();
                      form.append("file", file);
                      form.append("kind", "material");
                      const saved = await api("/files", form);
                      await api(`/subjects/${id}/materials`, {
                        storedFileId: saved.id,
                        title: file.name.slice(0, 250),
                      });
                    } catch (e) {
                      errors.push(`${file.name}: ${(e as Error).message}`);
                    }
                  }
                  await reload();
                  setMessage(errors.join("\n"));
                } finally {
                  setBusy(false);
                }
              }}
            />
          </Button>
          <TextField
            label="PDF ara"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ flex: 1 }}
          />
          <Typography variant="body2" color="text.secondary">
            {data.length} PDF · Dosya başına en fazla 10 MB
          </Typography>
        </Stack>
        {busy && <LinearProgress sx={{ mt: 2 }} />}
        {message && (
          <Alert severity="error" sx={{ mt: 2, whiteSpace: "pre-line" }}>
            {message}
          </Alert>
        )}
      </Paper>
      {!filtered.length ? (
        <Empty
          text={
            data.length
              ? "Aramana uygun PDF bulunamadı."
              : "Bu derse henüz PDF yüklemedin."
          }
        />
      ) : (
        <Box className="topic-grid">
          {filtered.map((m) => (
            <Paper key={m.id} sx={{ p: 2, minWidth: 0 }}>
              <PictureAsPdfOutlined color="error" />
              <Typography
                fontWeight={700}
                sx={{ overflowWrap: "anywhere", my: 1 }}
              >
                {m.title}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {m.topic ?? "Ders geneli"} · {n(m.size / 1024 / 1024, 2)} MB
              </Typography>
              <Stack direction="row" alignItems="center" gap={1} mt={1}>
                <Button
                  href={`/api/files/${m.fileId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  endIcon={<OpenInNew />}
                >
                  PDF aç
                </Button>
                <IconButton
                  aria-label={`${m.title} adını düzenle`}
                  onClick={() => setEdit({ ...m })}
                >
                  <EditOutlined />
                </IconButton>
                <IconButton
                  aria-label={`${m.title} kaydını kaldır`}
                  onClick={() => setRemove(m)}
                >
                  <DeleteOutline />
                </IconButton>
              </Stack>
            </Paper>
          ))}
        </Box>
      )}
      <Dialog
        open={!!edit}
        onClose={() => !busy && setEdit(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>PDF başlığını düzenle</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label="PDF başlığı"
            value={edit?.title ?? ""}
            onChange={(e) => setEdit({ ...edit, title: e.target.value })}
            sx={{ mt: 1 }}
            slotProps={{ htmlInput: { maxLength: 250 } }}
          />
        </DialogContent>
        <DialogActions>
          <Button disabled={busy} onClick={() => setEdit(null)}>
            Vazgeç
          </Button>
          <Button
            disabled={busy || !edit?.title.trim()}
            onClick={async () => {
              setBusy(true);
              try {
                await api(
                  `/materials/${edit.id}`,
                  { title: edit.title },
                  "PUT",
                );
                await reload();
                setEdit(null);
              } catch (e) {
                setMessage((e as Error).message);
                setEdit(null);
              } finally {
                setBusy(false);
              }
            }}
          >
            Kaydet
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!remove} onClose={() => !busy && setRemove(null)}>
        <DialogTitle>PDF kaydını kaldır?</DialogTitle>
        <DialogContent>
          {remove?.title} ders ve konu listesinden kaldırılacak.
        </DialogContent>
        <DialogActions>
          <Button disabled={busy} onClick={() => setRemove(null)}>
            Vazgeç
          </Button>
          <Button
            color="error"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await api(`/materials/${remove.id}`, undefined, "DELETE");
                await reload();
              } catch (e) {
                setMessage((e as Error).message);
              } finally {
                setBusy(false);
                setRemove(null);
              }
            }}
          >
            Kaldır
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
