import { ArrowForward } from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api, date } from "../api";
import { Empty, Load, PageTitle, useApp, useLoad } from "../components/common";

export function Tests() {
  const { catalog, notify } = useApp();
  const { data: tests, error } = useLoad<any[]>("/tests");
  const { data: sources } = useLoad<string[]>("/questions/sources");
  const navigate = useNavigate();
  const initial = new URLSearchParams(useLocation().search).get("topic");
  const [subject, setSubject] = useState(""),
    [topics, setTopics] = useState<number[]>(initial ? [+initial] : []),
    [count, setCount] = useState(20),
    [mode, setMode] = useState("Öğrenme"),
    [filter, setFilter] = useState("Tümü"),
    [selectedSources, setSelectedSources] = useState<string[]>([]);
  const [availableQuestionCount, setAvailableQuestionCount] = useState<number | null>(null);
  const [countLoading, setCountLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setCountLoading(true);
    void api<{ count: number }>("/tests/count", {
      subjectId: subject ? +subject : null,
      topicIds: topics,
      filter,
      sources: selectedSources,
    })
      .then((result) => {
        if (active) setAvailableQuestionCount(result.count);
      })
      .catch(() => {
        if (active) setAvailableQuestionCount(null);
      })
      .finally(() => {
        if (active) setCountLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter, selectedSources, subject, topics]);
  return (
    <>
      <PageTitle
        title="Testler"
        sub="Çalışmak istediğin konuları seç, bilgini ölç."
      />
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" mb={3}>
          Yeni test oluştur
        </Typography>
        <Box className="grid three">
          <TextField
            select
            label="Ders"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setTopics([]);
            }}
          >
            <MenuItem value="">Tüm dersler</MenuItem>
            {catalog.subjects
              .filter((s) => s.active)
              .map((s) => (
                <MenuItem value={s.id} key={s.id}>
                  {s.name}
                </MenuItem>
              ))}
          </TextField>
          <TextField
            select
            label="Soru filtresi"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            helperText="Hepsi tüm soruları, Favoriler yıldızladığın soruları kullanır."
          >
            {[
              "Hepsi",
              "Yeni",
              "Bildim",
              "Bilemedim",
              "Favoriler",
              "Yeni ve bilemediğim",
              "Karışık",
            ].map((s) => (
              <MenuItem value={s} key={s}>
                {s}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Test modu"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
          >
            <MenuItem value="Öğrenme">Öğrenme · anında geri bildirim</MenuItem>
            <MenuItem value="Sınav">Sınav · sonuçlar test sonunda</MenuItem>
          </TextField>
        <TextField
          select
          label="Kaynaklar (isteğe bağlı)"
          value={selectedSources}
          SelectProps={{
            multiple: true,
            renderValue: (selected) => (selected as string[]).join(", "),
          }}
          onChange={(event) =>
            setSelectedSources(event.target.value as unknown as string[])
          }
          helperText="Örneğin Celal Hoca veya ChatGPT. Seçmezsen tüm kaynaklar kullanılır."
        >
          {(sources ?? []).map((source) => (
            <MenuItem value={source} key={source}>
              {source}
            </MenuItem>
          ))}
        </TextField>
        </Box>
        <Alert
          severity={availableQuestionCount === 0 ? "warning" : "info"}
          sx={{ mt: 2 }}
        >
          {countLoading
            ? "Uygun soru sayısı hesaplanıyor…"
            : availableQuestionCount === null
              ? "Uygun soru sayısı alınamadı. Testi yine de başlatabilirsin."
              : `Bu filtreye uygun ${availableQuestionCount} soru var. İstediğin test sayısını buna göre seçebilirsin.`}
        </Alert>
        <TextField
          select
          fullWidth
          label="Konular (birden fazla seçilebilir)"
          value={topics}
          SelectProps={{ multiple: true }}
          onChange={(e) => setTopics(e.target.value as unknown as number[])}
          sx={{ mt: 3 }}
        >
          {catalog.topics
            .filter(
              (t) => !t.parentTopicId && (!subject || t.subjectId === +subject),
            )
            .map((t) => (
              <MenuItem value={t.id} key={t.id}>
                {t.name}
              </MenuItem>
            ))}
        </TextField>
        <Stack
          direction="row"
          gap={1}
          alignItems="center"
          flexWrap="wrap"
          mt={3}
        >
          {[10, 20, 30, 50, 100].map((c) => (
            <Button
              variant={count === c ? "contained" : "outlined"}
              key={c}
              onClick={() => setCount(c)}
            >
              {c}
            </Button>
          ))}
          <TextField
            label="Özel sayı"
            type="number"
            value={count}
            inputProps={{ min: 1, max: 500 }}
            onChange={(e) => setCount(+e.target.value)}
            sx={{ width: 120 }}
          />
        </Stack>
        <Typography
          variant="caption"
          color="text.secondary"
          display="block"
          my={2}
        >
          Seçimde daha az soru varsa mevcut sorular kullanılır. Saçma sorular ve
          pasif ders/konular dahil edilmez.
        </Typography>
        <Button
          variant="contained"
          size="large"
          endIcon={<ArrowForward />}
          disabled={countLoading || availableQuestionCount === 0}
          onClick={async () => {
            try {
              const t = await api("/tests", {
                subjectId: subject ? +subject : null,
                topicIds: topics,
                count,
                filter,
                mode,
                sources: selectedSources,
              });
              navigate("/testler/" + t.id);
            } catch (e) {
              notify((e as Error).message, "error");
            }
          }}
        >
          Teste başla
        </Button>
      </Paper>
      <Typography variant="h6" mb={2}>
        Test geçmişi
      </Typography>
      {!tests ? (
        <Load error={error} />
      ) : tests.length === 0 ? (
        <Empty text="Henüz test çözmedin." />
      ) : (
        <Paper className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Test</th>
                <th>Tarih</th>
                <th>Soru</th>
                <th>Durum</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {tests.map((t) => (
                <tr key={t.id}>
                  <td>
                    #{t.id} · {t.mode}
                  </td>
                  <td>{date(t.startedAt)}</td>
                  <td>{t.count}</td>
                  <td>{t.completedAt ? "Tamamlandı" : "Devam ediyor"}</td>
                  <td>
                    <Button component={Link} to={"/testler/" + t.id}>
                      {t.completedAt ? "Sonuçları gör" : "Devam et"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Paper>
      )}
    </>
  );
}
