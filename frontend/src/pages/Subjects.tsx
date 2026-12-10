import { EditOutlined } from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api, n } from "../api";
import { Load, PageTitle, useApp, useLoad } from "../components/common";

export function Subjects() {
  const { catalog, refresh, notify } = useApp();
  const { data: s, error } = useLoad("/statistics");
  const [edit, setEdit] = useState<any>(null);
  const [topic, setTopic] = useState<any>(null);
  if (!s) return <Load error={error} />;
  const save = async () => {
    try {
      if (edit) {
        await api(
          "/subjects" + (edit.id ? "/" + edit.id : ""),
          edit,
          edit.id ? "PUT" : "POST",
        );
        setEdit(null);
      } else {
        await api(
          "/topics" + (topic.id ? "/" + topic.id : ""),
          topic,
          topic.id ? "PUT" : "POST",
        );
        setTopic(null);
      }
      await refresh();
      notify("Kaydedildi.");
    } catch (e) {
      notify((e as Error).message);
    }
  };
  return (
    <>
      <PageTitle
        title="Derslerim"
        sub="Ders, konu ve alt konuların; tek bir düzen içinde."
        action={
          <Button
            variant="contained"
            onClick={() => setEdit({ name: "", active: true, questionGoal: 0 })}
          >
            Ders ekle
          </Button>
        }
      />
      {catalog.subjects.map((sub) => (
        <Paper key={sub.id} sx={{ p: 3, mb: 2 }}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
          >
            <Box>
              <Typography variant="h6" fontWeight={700}>
                {sub.name} {!sub.active && <Chip size="small" label="Pasif" />}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Hedef: {n(sub.questionGoal)} soru
              </Typography>
            </Box>
            <Stack direction="row">
              <IconButton
                aria-label={sub.name + " düzenle"}
                onClick={() => setEdit(sub)}
              >
                <EditOutlined />
              </IconButton>
              <Button
                onClick={() =>
                  setTopic({
                    subjectId: sub.id,
                    parentTopicId: null,
                    name: "",
                    description: "",
                    active: true,
                  })
                }
              >
                Konu ekle
              </Button>
            </Stack>
          </Stack>
          <Box className="topic-grid" mt={2}>
            {catalog.topics
              .filter((t) => t.subjectId === sub.id && t.parentTopicId === null)
              .map((t) => (
                <Box
                  key={t.id}
                  sx={{
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: 2,
                    p: 2,
                  }}
                >
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                  >
                    <Button
                      component={Link}
                      to={"/dersler/" + t.id}
                      sx={{ textAlign: "left" }}
                    >
                      {t.name}
                    </Button>
                    <IconButton
                      size="small"
                      aria-label={t.name + " düzenle"}
                      onClick={() => setTopic(t)}
                    >
                      <EditOutlined fontSize="small" />
                    </IconButton>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {t.description}
                  </Typography>
                  <Typography variant="caption" display="block" mt={1}>
                    {n(
                      s.topics.find((x: any) => x.id === t.id)?.questions.total,
                    )}{" "}
                    soru · {t.active ? "Aktif" : "Pasif"}
                  </Typography>
                </Box>
              ))}
          </Box>
        </Paper>
      ))}
      <Dialog
        open={!!edit || !!topic}
        onClose={() => {
          setEdit(null);
          setTopic(null);
        }}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>{edit ? "Ders bilgileri" : "Konu bilgileri"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            {edit ? (
              <>
                <TextField
                  label="Ders adı"
                  value={edit.name}
                  onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                />
                <TextField
                  label="Toplam soru hedefi"
                  type="number"
                  value={edit.questionGoal}
                  onChange={(e) =>
                    setEdit({ ...edit, questionGoal: Number(e.target.value) })
                  }
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={edit.active}
                      onChange={(_, v) => setEdit({ ...edit, active: v })}
                    />
                  }
                  label="Aktif"
                />
              </>
            ) : (
              topic && (
                <>
                  <TextField
                    label="Konu adı"
                    value={topic.name}
                    onChange={(e) =>
                      setTopic({ ...topic, name: e.target.value })
                    }
                  />
                  <TextField
                    label="Açıklama / alt başlıklar"
                    multiline
                    value={topic.description}
                    onChange={(e) =>
                      setTopic({ ...topic, description: e.target.value })
                    }
                  />
                  <TextField
                    select
                    label="Üst konu"
                    value={topic.parentTopicId ?? ""}
                    onChange={(e) =>
                      setTopic({
                        ...topic,
                        parentTopicId: e.target.value
                          ? Number(e.target.value)
                          : null,
                      })
                    }
                  >
                    <MenuItem value="">Ana konu</MenuItem>
                    {catalog.topics
                      .filter(
                        (t) =>
                          t.subjectId === topic.subjectId && t.id !== topic.id,
                      )
                      .map((t) => (
                        <MenuItem key={t.id} value={t.id}>
                          {t.name}
                        </MenuItem>
                      ))}
                  </TextField>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={topic.active}
                        onChange={(_, v) => setTopic({ ...topic, active: v })}
                      />
                    }
                    label="Aktif"
                  />
                </>
              )
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setEdit(null);
              setTopic(null);
            }}
          >
            Vazgeç
          </Button>
          <Button variant="contained" onClick={save}>
            Kaydet
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
