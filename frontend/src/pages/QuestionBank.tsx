import {
  AddCircleOutline,
  FileDownloadOutlined,
  Star,
  StarBorder,
  UploadFileOutlined,
} from "@mui/icons-material";
import {
  Pagination,
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api, date, n, statusColor, type Question, type Topic } from "../api";
import {
  Empty,
  Load,
  PageTitle,
  Stat,
  useApp,
  useLoad,
} from "../components/common";
import { QuestionView } from "../components/QuestionView";
import { ActionDialog } from "../components/ActionDialog";

export function ImportDialog({
  open,
  onClose,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const { notify } = useApp();
  const [preview, setPreview] = useState<any>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>Excel'den soru yükle</DialogTitle>
      <DialogContent>
        <Typography mb={2}>
          Şablonu doldur; görseller varsa Excel ve görselleri aynı ZIP dosyasına
          ekle. Ön izlemeyi onaylamadan soru kaydedilmez.
        </Typography>
        <Stack direction="row" gap={2} mb={2}>
          <Button
            href="/api/questions/template"
            startIcon={<FileDownloadOutlined />}
          >
            Örnek şablonu indir
          </Button>
          <Button variant="outlined" component="label" disabled={busy}>
            Excel / ZIP seç
            <input
              hidden
              type="file"
              accept=".xlsx,.zip"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setBusy(true);
                setError("");
                try {
                  const fd = new FormData();
                  fd.append("file", f);
                  setPreview(await api("/questions/import/preview", fd));
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
                e.target.value = "";
              }}
            />
          </Button>
        </Stack>
        {error && <Alert severity="error">{error}</Alert>}
        {busy && <LinearProgress />}
        {preview && (
          <>
            <Box className="grid four" my={2}>
              <Stat label="Toplam" value={preview.total} />
              <Stat label="Geçerli" value={preview.valid} />
              <Stat label="Hatalı" value={preview.invalid} />
              <Stat label="Tekrar" value={preview.duplicates} />
            </Box>
            <Box className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Satır</th>
                    <th>Soru</th>
                    <th>Doğrulama</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.map((r: any) => (
                    <tr key={r.row}>
                      <td>{r.row}</td>
                      <td>{r.text || "Görsel soru"}</td>
                      <td>
                        {r.error ??
                          (r.duplicate ? "Tekrarlanan soru" : "Geçerli")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Box>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Kapat</Button>
        <Button
          variant="contained"
          disabled={!preview?.valid || busy}
          onClick={async () => {
            setBusy(true);
            try {
              const r = await api(
                "/questions/import/" + preview.token + "/confirm",
                {},
              );
              setPreview(null);
              onDone();
              onClose();
              notify(
                `${r.added} soru aktarıldı; ${r.skipped} mevcut soru atlandı.`,
              );
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          Geçerli soruları aktar
        </Button>
      </DialogActions>
    </Dialog>
  );
}

const PAGE_SIZE = 50;

export function QuestionBank() {
  const { catalog, notify } = useApp();
  const params = new URLSearchParams(useLocation().search);
  const [subject, setSubject] = useState(""),
    [topic, setTopic] = useState(params.get("topic") ?? ""),
    [status, setStatus] = useState(""),
    [search, setSearch] = useState(""),
    [fav, setFav] = useState(false),
    [selected, setSelected] = useState<number[]>([]),
    [importOpen, setImportOpen] = useState(params.has("import")),
    [detail, setDetail] = useState<Question | null>(null),
    [history, setHistory] = useState<any>(null),
    [move, setMove] = useState(false),
    [moveTo, setMoveTo] = useState(""),
    [bulkDialog, setBulkDialog] = useState<"delete" | "reason" | null>(null),
    [pendingBulk, setPendingBulk] = useState<{
      action: string;
      value?: string;
      ids: number[];
    } | null>(null),
    [debounced, setDebounced] = useState(""),
    [page, setPage] = useState(1);
  const query = new URLSearchParams();
  if (subject) query.set("subjectId", subject);
  if (topic) query.set("topicId", topic);
  if (status) query.set("status", status);
  if (debounced) query.set("search", debounced);
  if (fav) query.set("favorite", "true");
  query.set("page", String(page));
  query.set("pageSize", String(PAGE_SIZE));
  const {
    data: result,
    error,
    reload,
  } = useLoad<{ items: Question[]; total: number; ids: number[] }>(
    "/questions?" + query,
  );
  const questions = result?.items;
  const pageCount = result
    ? Math.max(1, Math.ceil(result.total / PAGE_SIZE))
    : 1;
  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);
  // Filtre değişince ilk sayfaya dön ve seçimi temizle.
  useEffect(() => {
    setPage(1);
    setSelected([]);
  }, [subject, topic, status, debounced, fav]);
  const { data: stats, reload: reloadStats } = useLoad("/statistics");
  const executeBulk = async (
    action: string,
    value?: string,
    ids = selected,
    reason = "",
  ) => {
    try {
      await api("/questions/bulk", {
        ids,
        action,
        status: value ?? null,
        topicId: action === "move" ? Number(value) : null,
        reason,
      });
      setSelected([]);
      await reload();
      await reloadStats();
      notify("Güncellendi.");
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };
  const bulk = async (action: string, value?: string, ids = selected) => {
    if (action === "delete" || value === "Saçma soru") {
      setPendingBulk({ action, value, ids });
      setBulkDialog(action === "delete" ? "delete" : "reason");
      return;
    }
    await executeBulk(action, value, ids);
  };
  const completeBulkDialog = async (reason: string) => {
    const request = pendingBulk;
    setBulkDialog(null);
    setPendingBulk(null);
    if (request)
      await executeBulk(request.action, request.value, request.ids, reason);
  };
  function folder(t: Topic, depth = 0): React.ReactNode {
    const count = stats?.topics.find((x: any) => x.id === t.id)?.questions;
    return (
      <React.Fragment key={t.id}>
        <Button
          fullWidth
          sx={{
            justifyContent: "flex-start",
            textAlign: "left",
            pl: 1 + depth * 2,
            fontSize: 12,
          }}
          variant={topic === String(t.id) ? "contained" : "text"}
          onClick={() => {
            setTopic(String(t.id));
            setSubject(String(t.subjectId));
            setSelected([]);
          }}
        >
          {t.name}{" "}
          <span
            style={{ marginLeft: "auto", paddingLeft: 5, whiteSpace: "nowrap" }}
          >
            {count?.total ?? 0} / {count?.known ?? 0} / {count?.wrong ?? 0}
          </span>
        </Button>
        {catalog.topics
          .filter((x) => x.parentTopicId === t.id)
          .map((x) => folder(x, depth + 1))}
      </React.Fragment>
    );
  }
  return (
    <>
      <PageTitle
        title="Soru Bankası"
        sub="Kendi soruların, kendi öğrenme yolculuğun."
        action={
          <Button
            component={Link}
            to="/soru-ekle"
            variant="contained"
            startIcon={<AddCircleOutline />}
          >
            Soru ekle
          </Button>
        }
      />
      <Stack direction="row" gap={1} flexWrap="wrap" mb={3}>
        <Button
          startIcon={<UploadFileOutlined />}
          onClick={() => setImportOpen(true)}
        >
          Excel'den yükle
        </Button>
        <Button
          href="/api/questions/export"
          startIcon={<FileDownloadOutlined />}
        >
          Excel dışa aktar
        </Button>
        <Button href="/api/questions/export?zip=true">
          Görsellerle ZIP indir
        </Button>
      </Stack>
      <Box className="bank-grid">
        <Paper
          sx={{ p: 2, alignSelf: "start", maxHeight: 650, overflow: "auto" }}
        >
          <Typography fontWeight={700} mb={1}>
            Konu klasörleri
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Toplam / Bildim / Bilemedim
          </Typography>
          <Button
            fullWidth
            onClick={() => {
              setSubject("");
              setTopic("");
            }}
          >
            Tüm dersler
          </Button>
          {catalog.subjects.map((s) => (
            <details key={s.id} open={subject === String(s.id)}>
              <summary>{s.name}</summary>
              {catalog.topics
                .filter((t) => t.subjectId === s.id && !t.parentTopicId)
                .map((t) => folder(t))}
            </details>
          ))}
        </Paper>
        <Box minWidth={0}>
          <Box className="filters">
            <TextField
              label="Soru, kaynak veya etiket ara"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <TextField
              select
              label="Durum"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <MenuItem value="">Tüm durumlar</MenuItem>
              {["Yeni", "Bildim", "Bilemedim", "Saçma soru"].map((x) => (
                <MenuItem key={x} value={x}>
                  {x}
                </MenuItem>
              ))}
            </TextField>
            <FormControlLabel
              control={
                <Checkbox checked={fav} onChange={(_, v) => setFav(v)} />
              }
              label="Favoriler"
            />
          </Box>
          {selected.length > 0 && (
            <Paper sx={{ p: 1.5, mb: 2 }}>
              <Stack
                direction="row"
                gap={1}
                flexWrap="wrap"
                alignItems="center"
              >
                <Typography>{selected.length} seçili</Typography>
                {["Yeni", "Bildim", "Bilemedim", "Saçma soru"].map((x) => (
                  <Button
                    key={x}
                    size="small"
                    onClick={() => bulk("status", x)}
                  >
                    {x}
                  </Button>
                ))}
                <Button onClick={() => setMove(true)}>Taşı</Button>
                <Button color="error" onClick={() => bulk("delete")}>
                  Sil
                </Button>
              </Stack>
            </Paper>
          )}
          {!questions ? (
            <Load error={error} />
          ) : questions.length === 0 ? (
            <Empty
              text="Henüz bu klasörde soru yok. İlk sorunu ekleyerek başlayabilirsin."
              action={
                <Button component={Link} to="/soru-ekle">
                  Soru ekle
                </Button>
              }
            />
          ) : (
            <>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                flexWrap="wrap"
                gap={1}
              >
                <FormControlLabel
                  label={`Bu sayfayı seç (${questions.length})`}
                  control={
                    <Checkbox
                      checked={
                        questions.length > 0 &&
                        questions.every((q) => selected.includes(q.id))
                      }
                      onChange={(_, v) => {
                        const pageIds = questions.map((q) => q.id);
                        setSelected(
                          v
                            ? [...new Set([...selected, ...pageIds])]
                            : selected.filter((x) => !pageIds.includes(x)),
                        );
                      }}
                    />
                  }
                />
                {result!.total > questions.length && (
                  <Button size="small" onClick={() => setSelected(result!.ids)}>
                    Filtredeki tüm {n(result!.total)} soruyu seç
                  </Button>
                )}
                <Typography variant="body2" color="text.secondary">
                  {n(result!.total)} soru
                </Typography>
              </Stack>
              {questions.map((q) => (
                <Paper key={q.id} sx={{ p: 2, mb: 1.5 }}>
                  <Stack direction="row" gap={1} alignItems="flex-start">
                    <Checkbox
                      checked={selected.includes(q.id)}
                      inputProps={{ "aria-label": "Soru " + q.id + " seç" }}
                      onChange={(_, v) =>
                        setSelected(
                          v
                            ? [...selected, q.id]
                            : selected.filter((x) => x !== q.id),
                        )
                      }
                    />
                    <Box flex={1} minWidth={0}>
                      <Stack direction="row" gap={1} flexWrap="wrap" mb={1}>
                        <Chip
                          size="small"
                          label={q.status}
                          color={statusColor(q.status)}
                        />
                        <Typography variant="caption" color="text.secondary">
                          {catalog.topics.find((t) => t.id === q.topicId)?.name}
                        </Typography>
                        {q.difficulty && (
                          <Chip size="small" label={q.difficulty} />
                        )}
                      </Stack>
                      <Typography
                        className="question-summary"
                        onClick={() => setDetail(q)}
                        sx={{ cursor: "pointer", whiteSpace: "pre-wrap" }}
                      >
                        {q.text || "Görsel soru"}
                      </Typography>
                      <Stack direction="row" gap={0.5} mt={1} flexWrap="wrap">
                        <Button size="small" onClick={() => setDetail(q)}>
                          İncele
                        </Button>
                        <Button
                          size="small"
                          component={Link}
                          to={"/soru-duzenle/" + q.id}
                        >
                          Düzenle
                        </Button>
                        <Button
                          size="small"
                          onClick={async () =>
                            setHistory(
                              await api("/questions/" + q.id + "/history"),
                            )
                          }
                        >
                          Geçmiş
                        </Button>
                        <IconButton
                          aria-label="Favori durumunu değiştir"
                          size="small"
                          onClick={() => bulk("favorite", undefined, [q.id])}
                        >
                          {q.favorite ? (
                            <Star sx={{ color: "#111" }} />
                          ) : (
                            <StarBorder />
                          )}
                        </IconButton>
                      </Stack>
                    </Box>
                  </Stack>
                </Paper>
              ))}
              {pageCount > 1 && (
                <Stack alignItems="center" mt={2}>
                  <Pagination
                    count={pageCount}
                    page={page}
                    onChange={(_, p) => {
                      setPage(p);
                      window.scrollTo({ top: 0 });
                    }}
                    color="primary"
                  />
                </Stack>
              )}
            </>
          )}
        </Box>
      </Box>
      <ImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onDone={() => {
          void reload();
          void reloadStats();
        }}
      />
      <ActionDialog
        open={!!bulkDialog}
        title={bulkDialog === "delete" ? "Soruları bankadan kaldır?" : "Neden bilemedin?"}
        message={
          bulkDialog === "delete"
            ? "Seçili sorular bankadan kaldırılacak. Cevap geçmişi korunur."
            : "İstersen bu sorular için kısa bir not ekleyebilirsin."
        }
        inputLabel={bulkDialog === "reason" ? "İsteğe bağlı not" : undefined}
        confirmLabel={bulkDialog === "delete" ? "Soruları kaldır" : "Kaydet"}
        destructive={bulkDialog === "delete"}
        onCancel={() => {
          setBulkDialog(null);
          setPendingBulk(null);
        }}
        onConfirm={completeBulkDialog}
      />
      <Dialog
        open={!!detail}
        onClose={() => setDetail(null)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>Soru ayrıntısı</DialogTitle>
        <DialogContent>
          {detail && (
            <QuestionView
              question={detail}
              selected={null}
              onSelect={() => {}}
              revealed
              disabled
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetail(null)}>Kapat</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!history} onClose={() => setHistory(null)} fullWidth>
        <DialogTitle>Cevap geçmişi</DialogTitle>
        <DialogContent>
          {history && (
            <>
              <Typography>
                {history.total} cevap · {history.correct} doğru ·{" "}
                {history.wrong} yanlış / boş
              </Typography>
              <Typography>
                Ardışık doğru: {history.streak} · Sonraki tekrar:{" "}
                {date(history.due)}
              </Typography>
              <Typography>
                İlk: {date(history.first)} · Son: {date(history.last)}
              </Typography>
              {history.attempts.map((a: any) => (
                <Box key={a.id} py={1}>
                  <Chip
                    size="small"
                    label={a.correct ? "Doğru" : "Yanlış / boş"}
                    color={a.correct ? "success" : "error"}
                  />{" "}
                  {date(a.at)} · {a.source}
                </Box>
              ))}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setHistory(null)}>Kapat</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={move} onClose={() => setMove(false)} fullWidth>
        <DialogTitle>Seçili soruları taşı</DialogTitle>
        <DialogContent>
          <TextField
            select
            fullWidth
            label="Hedef konu"
            value={moveTo}
            onChange={(e) => setMoveTo(e.target.value)}
            sx={{ mt: 1 }}
          >
            {catalog.topics.map((t) => (
              <MenuItem key={t.id} value={t.id}>
                {catalog.subjects.find((s) => s.id === t.subjectId)?.name} /{" "}
                {t.name}
              </MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button
            disabled={!moveTo}
            onClick={async () => {
              await bulk("move", moveTo);
              setMove(false);
            }}
          >
            Taşı
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
