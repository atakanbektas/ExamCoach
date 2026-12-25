import {
  ArrowForward,
  EditOutlined,
  FlagOutlined,
  Star,
  StarBorder,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, n, type Question } from "../api";
import { ActionDialog } from "../components/ActionDialog";
import { Load, PageTitle, Stat, useApp, useLoad } from "../components/common";
import { OptionLike, QuestionView } from "../components/QuestionView";

export function TestPlayer() {
  const { id } = useParams();
  const { data: test, error, setData } = useLoad<any>("/tests/" + id);
  const { notify } = useApp();
  const [index, setIndex] = useState<number | null>(null),
    [busy, setBusy] = useState(false),
    [seconds, setSeconds] = useState(0),
    [actionDialog, setActionDialog] = useState<
      "favorite" | "flag" | "finish" | null
    >(null);
  const current = index ?? test?.currentIndex ?? 0;
  const item = test?.questions[current];
  const reveal =
    !!test?.completedAt || (test?.mode === "Öğrenme" && item?.answered);
  const q: Question | undefined = item?.question;
  const navigate = useNavigate();
  const addFavorite = async () => {
    try {
      await api("/questions/bulk", { ids: [q!.id], action: "favorite" });
      setData(await api("/tests/" + id));
      notify("Favori durumu güncellendi.");
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };
  const confirmAction = async (value: string) => {
    const action = actionDialog;
    setActionDialog(null);
    if (!action) return;
    try {
      if (action === "favorite") {
        await api("/questions/bulk", {
          ids: [q!.id],
          action: "favorite",
        });
        setData(await api("/tests/" + id));
        notify("Favori durumu güncellendi.");
      } else if (action === "flag") {
        await api("/questions/bulk", {
          ids: [q!.id],
          action: "status",
          status: "Saçma soru",
          reason: value,
        });
        setData(await api("/tests/" + id));
        notify("Soru inceleme için işaretlendi.");
      } else {
        setBusy(true);
        setData(await api("/tests/" + id + "/finish", {}));
        setIndex(0);
      }
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      if (action === "finish") setBusy(false);
    }
  };
  useEffect(() => {
    const timer = setInterval(() => {
      if (test)
        setSeconds(
          Math.max(
            0,
            Math.floor(
              (new Date(test.completedAt ?? new Date()).getTime() -
                new Date(test.startedAt).getTime()) /
                1000,
            ),
          ),
        );
    }, 1000);
    return () => clearInterval(timer);
  }, [test]);
  const answer = useCallback(
    async (optionId: number | null) => {
      if (
        busy ||
        !test ||
        test.completedAt ||
        (test.mode === "Öğrenme" && item?.answered) ||
        item?.excluded
      )
        return;
      setBusy(true);
      try {
        setData(
          await api(
            "/tests/" + id + "/questions/" + item.questionId + "/answer",
            { optionId },
          ),
        );
      } catch (e) {
        notify((e as Error).message, "error");
      } finally {
        setBusy(false);
      }
    },
    [busy, test, item, id, notify, setData],
  );
  const go = useCallback(
    async (i: number) => {
      if (!test || i < 0 || i >= test.questions.length) return;
      setIndex(i);
      try {
        await api("/tests/" + id + "/position/" + i, {}, "PUT");
      } catch (e) {
        notify((e as Error).message, "error");
      }
    },
    [test, id, notify],
  );
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      const key = e.key.toUpperCase();
      const pos =
        "12345".indexOf(key) >= 0 ? "12345".indexOf(key) : "ABCDE".indexOf(key);
      if (pos >= 0 && q) {
        e.preventDefault();
        void answer(q.options[pos].id);
      }
      if (key === "ENTER" && reveal) {
        e.preventDefault();
        void go(current + 1);
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [q, answer, reveal, current, go]);
  if (!test || !q) return <Load error={error} />;
  return (
    <>
      <PageTitle
        title={test.completedAt ? "Test sonuçları" : `${test.mode} modu`}
        sub={`Test #${test.id} · ${Math.floor(seconds / 60)} dk. ${seconds % 60} sn.`}
        action={
          <Button onClick={() => navigate("/testler")}>
            {test.completedAt ? "Testlere dön" : "Kaydet ve ara ver"}
          </Button>
        }
      />
      {test.result && (
        <Box className="grid four" mb={3}>
          <Stat label="Doğru" value={test.result.correct} />
          <Stat label="Yanlış" value={test.result.wrong} />
          <Stat label="Boş" value={test.result.blank} />
          <Stat
            label="Net"
            value={n(test.result.net, 2)}
            sub={`%${n(test.result.success, 1)} başarı · ${test.result.excluded} soru hariç`}
          />
        </Box>
      )}
      {test.result?.topics?.length > 0 && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" mb={2}>
            Konu bazında test sonuçları
          </Typography>
          <Stack spacing={2.5}>
            {test.result.topics.map((topic: any) => (
              <Box key={topic.topicId}>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  justifyContent="space-between"
                  gap={0.5}
                >
                  <Typography fontWeight={650}>{topic.topic}</Typography>
                  <Typography fontWeight={700}>
                    %{n(topic.success, 1)} · {topic.correct}/{topic.total} doğru
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={topic.success}
                  color={topic.success >= 70 ? "success" : topic.success >= 40 ? "warning" : "error"}
                  sx={{ my: 0.8, height: 7, borderRadius: 4 }}
                />
                <Typography variant="caption" color="text.secondary">
                  {topic.correct} doğru · {topic.wrong} yanlış · {topic.blank} boş
                </Typography>
              </Box>
            ))}
          </Stack>
        </Paper>
      )}
      <Box className="test-layout">
        <Paper key={q.id} className="question-slide" sx={{ p: { xs: 2, sm: 4 } }}>
          <Stack direction="row" justifyContent="space-between" mb={2}>
            <Typography fontWeight={700}>
              Soru {current + 1} / {test.questions.length}
            </Typography>
            <Stack direction="row">
              <IconButton
                aria-label={q.favorite ? "Favorilerden çıkar" : "Favoriye ekle"}
                onClick={() =>
                  q.favorite
                    ? setActionDialog("favorite")
                    : void addFavorite()
                }
              >
                {q.favorite ? <Star sx={{ color: "#111" }} /> : <StarBorder />}
              </IconButton>
              <IconButton
                aria-label="Soruyu düzenle"
                component={Link}
                to={"/soru-duzenle/" + q.id}
              >
                <EditOutlined />
              </IconButton>
              <IconButton
                aria-label="Saçma soru olarak işaretle"
                onClick={() => setActionDialog("flag")}
              >
                <FlagOutlined />
              </IconButton>
            </Stack>
          </Stack>
          <LinearProgress
            sx={{ mb: 3, height: 5, borderRadius: 4 }}
            variant="determinate"
            value={((current + 1) / test.questions.length) * 100}
          />
          {item.excluded ? (
            <Alert severity="info">
              Bu soru devre dışı bırakıldı; teste ve sonuca dahil edilmeyecek.
            </Alert>
          ) : (
            <QuestionView
              question={q}
              selected={item.selectedOptionId}
              onSelect={answer}
              revealed={reveal}
              disabled={
                busy ||
                !!test.completedAt ||
                (test.mode === "Öğrenme" && item.answered)
              }
            />
          )}
          <Stack
            direction="row"
            justifyContent="space-between"
            gap={1}
            mt={3}
            flexWrap="wrap"
          >
            <Button disabled={current === 0} onClick={() => go(current - 1)}>
              Önceki
            </Button>
            {!test.completedAt && !reveal && (
              <Button onClick={() => answer(null)} disabled={busy}>
                Boş bırak
              </Button>
            )}
            <Button
              variant="contained"
              endIcon={<ArrowForward />}
              disabled={current === test.questions.length - 1}
              onClick={() => go(current + 1)}
            >
              Sonraki
            </Button>
          </Stack>
        </Paper>
        <Paper sx={{ p: 2, alignSelf: "start" }}>
          <Typography fontWeight={650} mb={2}>
            Soru haritası
          </Typography>
          <Box className="question-map">
            {test.questions.map((x: any, i: number) => (
              <Button
                key={x.questionId}
                variant={current === i ? "contained" : "outlined"}
                color={
                  test.completedAt &&
                  x.question.options.some(
                    (o: OptionLike) =>
                      o.isCorrect && o.id === x.selectedOptionId,
                  )
                    ? "success"
                    : test.completedAt && !x.excluded
                      ? "error"
                      : "primary"
                }
                sx={{
                  minWidth: 40,
                  p: 0,
                  bgcolor:
                    !test.completedAt && x.answered && current !== i
                      ? "action.selected"
                      : undefined,
                }}
                onClick={() => go(i)}
              >
                {i + 1}
              </Button>
            ))}
          </Box>
          {!test.completedAt && (
            <Button
              fullWidth
              color="secondary"
              variant="contained"
              sx={{ mt: 3 }}
              disabled={busy}
              onClick={async () => {
                setActionDialog("finish");
              }}
            >
              Testi bitir
            </Button>
          )}
          <Typography
            variant="caption"
            color="text.secondary"
            display="block"
            mt={2}
          >
            1–5 veya A–E: şık seç
            <br />
            Enter: sonraki soru (öğrenme)
          </Typography>
        </Paper>
      </Box>
      <ActionDialog
        open={!!actionDialog}
        title={
          actionDialog === "favorite"
            ? "Favorilerden çıkar?"
            : actionDialog === "flag"
              ? "Soruyu incelemeye gönder?"
              : "Testi bitir?"
        }
        message={
          actionDialog === "favorite"
            ? "Bu soru favorilerinden çıkarılacak."
            : actionDialog === "flag"
              ? "Bu soru çalışma alanında saçma soru olarak işaretlenecek. İstersen bir neden ekle."
              : "Cevaplanmayan sorular boş sayılacak ve test tamamlanacak."
        }
        inputLabel={actionDialog === "flag" ? "Neden? (isteğe bağlı)" : undefined}
        confirmLabel={
          actionDialog === "favorite"
            ? "Favoriden çıkar"
            : actionDialog === "flag"
              ? "İşaretle"
              : "Testi bitir"
        }
        destructive={actionDialog === "finish"}
        onCancel={() => setActionDialog(null)}
        onConfirm={confirmAction}
      />
    </>
  );
}
