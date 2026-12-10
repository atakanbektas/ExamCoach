import {
  AddCircleOutline,
  Close,
  UploadFileOutlined,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { PageTitle, useApp } from "../components/common";
import { TopicSelect } from "../components/TopicSelect";

export function QuestionEditor() {
  const { id } = useParams();
  const { catalog, notify } = useApp();
  const navigate = useNavigate();
  const initial = new URLSearchParams(useLocation().search).get("topic") ?? "";
  const [subject, setSubject] = useState(""),
    [topic, setTopic] = useState(initial);
  const blank = {
    text: "",
    explanation: "",
    type: "Metin",
    shuffle: true,
    source: "",
    difficulty: "",
    tags: "",
    options: Array.from({ length: 5 }, (_, i) => ({
      text: "",
      isCorrect: i === 0,
    })),
    images: [] as { fileId: string; explanation: boolean }[],
  };
  const [fixedCorrectIndex, setFixedCorrectIndex] = useState(0);
  const [form, setForm] = useState(blank),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [imageExplanation, setImageExplanation] = useState(false);
  useEffect(() => {
    if (initial && catalog.topics.length)
      setSubject(
        String(catalog.topics.find((t) => t.id === +initial)?.subjectId ?? ""),
      );
  }, [initial, catalog]);
  useEffect(() => {
    if (id)
      api<any>("/questions/" + id)
        .then((q) => {
          setTopic(String(q.topicId));
          setSubject(
            String(
              catalog.topics.find((t) => t.id === q.topicId)?.subjectId ?? "",
            ),
          );
          const correct = q.options.find((o: any) => o.isCorrect);
          setFixedCorrectIndex(q.options.findIndex((o: any) => o.isCorrect));
          setForm({
            ...q,
            shuffle: q.shuffle ?? true,
            explanation: q.explanation ?? "",
            options:
              q.type === "Gorsel"
                ? q.options
                : [correct, ...q.options.filter((o: any) => !o.isCorrect)],
          });
        })
        .catch((e) => setError(e.message));
  }, [id, catalog]);
  const upload = async (files: File[]) => {
    setBusy(true);
    try {
      const added: { fileId: string; explanation: boolean }[] = [];
      for (const f of files) {
        if (f.size > 10 * 1024 * 1024)
          throw new Error("Görsel en fazla 10 MB olabilir.");
        const data = new FormData();
        data.append("file", f);
        const result = await api("/files", data);
        added.push({ fileId: result.id, explanation: imageExplanation });
      }
      setForm((prev) => ({ ...prev, images: [...prev.images, ...added] }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const save = async (next: boolean) => {
    setBusy(true);
    setError("");
    try {
      await api(
        "/questions" + (id ? "/" + id : ""),
        {
          ...form,
          topicId: +topic,
          options:
            form.type === "Gorsel"
              ? form.options.map((o, i) => ({ ...o, text: "ABCDE"[i] }))
              : form.shuffle
                ? form.options
                : (() => {
                    const opts = [...form.options.slice(1)];
                    opts.splice(fixedCorrectIndex, 0, form.options[0]);
                    return opts;
                  })(),
        },
        id ? "PUT" : "POST",
      );
      notify("Soru kaydedildi.");
      if (next) setForm(blank);
      else navigate("/sorular");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageTitle
        title={id ? "Soruyu düzenle" : "Soru Ekle"}
        sub="Bilgini kendi soru bankana dönüştür. Konu seçimin bir sonraki soruda korunur."
      />
      <Paper
        sx={{ p: { xs: 2, sm: 3 } }}
        onPaste={(e) => {
          const files = Array.from(e.clipboardData.files).filter((f) =>
            f.type.startsWith("image/"),
          );
          if (files.length) {
            e.preventDefault();
            void upload(files);
          }
        }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save(true);
          }}
        >
          <Stack spacing={3}>
            {error && <Alert severity="error">{error}</Alert>}
            <Box className="grid three">
              <TopicSelect
                subject={subject}
                setSubject={setSubject}
                topic={topic}
                setTopic={setTopic}
              />
            </Box>
            <TextField
              select
              label="Soru biçimi"
              value={form.type}
              onChange={(e) =>
                setForm({
                  ...form,
                  type: e.target.value,
                  shuffle: e.target.value === "Metin",
                  options: blank.options,
                })
              }
            >
              <MenuItem value="Metin">
                Yazılı soru + isteğe bağlı görsel
              </MenuItem>
              <MenuItem value="Gorsel">
                Soru ve seçenekler tamamen görselde
              </MenuItem>
            </TextField>
            <TextField
              multiline
              minRows={4}
              label="Soru metni"
              helperText="Satır sonları, I–II–III öncülleri ve temel Markdown biçimlendirmesi korunur."
              value={form.text}
              onChange={(e) => setForm({ ...form, text: e.target.value })}
              required={form.type === "Metin"}
            />
            {form.type === "Metin" ? (
              <>
                <TextField
                  label="Doğru cevap"
                  color="success"
                  required
                  value={form.options[0].text}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      options: form.options.map((o, i) =>
                        i === 0 ? { ...o, text: e.target.value } : o,
                      ),
                    })
                  }
                />
                <Box className="grid two">
                  {form.options.slice(1).map((o, i) => (
                    <TextField
                      key={i}
                      required
                      label={"Yanlış cevap " + (i + 1)}
                      value={o.text}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          options: form.options.map((o, j) =>
                            j === i + 1 ? { ...o, text: e.target.value } : o,
                          ),
                        })
                      }
                    />
                  ))}
                </Box>
                <FormControlLabel
                  label="Testlerde şıkları karıştır"
                  control={
                    <Switch
                      checked={form.shuffle}
                      onChange={(_, v) => setForm({ ...form, shuffle: v })}
                    />
                  }
                />
                {!form.shuffle && (
                  <TextField
                    select
                    label="Sabit sıralamada doğru cevap konumu"
                    value={fixedCorrectIndex}
                    onChange={(e) => setFixedCorrectIndex(+e.target.value)}
                  >
                    {"ABCDE".split("").map((letter, i) => (
                      <MenuItem key={letter} value={i}>
                        {letter}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              </>
            ) : (
              <TextField
                select
                label="Görseldeki doğru şık"
                value={form.options.findIndex((o) => o.isCorrect)}
                onChange={(e) =>
                  setForm({
                    ...form,
                    options: form.options.map((o, i) => ({
                      ...o,
                      isCorrect: i === +e.target.value,
                    })),
                  })
                }
              >
                {"ABCDE".split("").map((l, i) => (
                  <MenuItem key={l} value={i}>
                    {l}
                  </MenuItem>
                ))}
              </TextField>
            )}
            <TextField
              multiline
              minRows={3}
              label="Cevap açıklaması (isteğe bağlı)"
              value={form.explanation}
              onChange={(e) =>
                setForm({ ...form, explanation: e.target.value })
              }
            />
            <Box
              className="upload-zone"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void upload(Array.from(e.dataTransfer.files));
              }}
            >
              <UploadFileOutlined
                sx={{ fontSize: 32, color: "text.secondary" }}
              />
              <Typography mt={1}>
                Görselleri buraya bırak veya Ctrl+V ile yapıştır
              </Typography>
              <Typography variant="caption" color="text.secondary">
                PNG, JPEG, WebP · En fazla 10 MB / görsel
              </Typography>
              <Box>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={imageExplanation}
                      onChange={(_, v) => setImageExplanation(v)}
                    />
                  }
                  label="Cevap açıklamasına ekle"
                />
                <Button component="label" disabled={busy}>
                  Dosya seç
                  <input
                    hidden
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    onChange={(e) => {
                      void upload(Array.from(e.target.files ?? []));
                      e.target.value = "";
                    }}
                  />
                </Button>
              </Box>
            </Box>
            <Box className="image-previews">
              {form.images.map((im, i) => (
                <Box key={im.fileId}>
                  <img src={"/api/files/" + im.fileId} alt="Yüklenen görsel" />
                  <Typography variant="caption">
                    {im.explanation ? "Açıklama" : "Soru"}
                  </Typography>
                  <IconButton
                    aria-label="Görseli kaldır"
                    onClick={() =>
                      setForm({
                        ...form,
                        images: form.images.filter((_, j) => j !== i),
                      })
                    }
                  >
                    <Close />
                  </IconButton>
                </Box>
              ))}
            </Box>
            <Box className="grid three">
              <TextField
                label="Kaynak"
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
              />
              <TextField
                select
                label="Zorluk"
                value={form.difficulty}
                onChange={(e) =>
                  setForm({ ...form, difficulty: e.target.value })
                }
              >
                <MenuItem value="">Belirtilmedi</MenuItem>
                {["Kolay", "Orta", "Zor"].map((x) => (
                  <MenuItem key={x} value={x}>
                    {x}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Etiketler (virgülle ayır)"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
              />
            </Box>
            <Stack direction="row" gap={2} flexWrap="wrap">
              <Button
                type="submit"
                variant="contained"
                disabled={busy || !topic}
                startIcon={<AddCircleOutline />}
              >
                Kaydet ve Yeni Soru Ekle
              </Button>
              <Button
                variant="outlined"
                disabled={busy || !topic}
                onClick={() => save(false)}
              >
                Kaydet ve listeye dön
              </Button>
            </Stack>
          </Stack>
        </form>
      </Paper>
    </>
  );
}
