import {
  Box,
  Button,
  Chip,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { Link } from "react-router-dom";
import { date, n } from "../api";
import { Load, PageTitle, Stat, useLoad } from "../components/common";

export function Statistics() {
  const { data: s, error } = useLoad("/statistics");
  const [period, setPeriod] = useState(7);
  if (!s) return <Load error={error} />;
  const days = s.days.slice(-period);
  const sum = (key: string) =>
    days.reduce((a: number, d: any) => a + d[key], 0);
  const topTopics = [...s.topics]
    .filter((t: any) => t.performance.wrong > 0)
    .sort((a: any, b: any) => b.performance.wrong - a.performance.wrong)
    .slice(0, 10);
  return (
    <>
      <PageTitle
        title="İstatistikler"
        sub="Geçmiş cevapların ve bugünkü soru durumun ayrı ayrı değerlendirilir."
        action={
          <TextField
            select
            label="Dönem"
            value={period}
            onChange={(e) => setPeriod(+e.target.value)}
            sx={{ minWidth: 140 }}
          >
            <MenuItem value={1}>Bugün</MenuItem>
            <MenuItem value={7}>Son 7 gün</MenuItem>
            <MenuItem value={30}>Son 30 gün</MenuItem>
            <MenuItem value={90}>Son 90 gün</MenuItem>
          </TextField>
        }
      />
      <Box className="grid four">
        <Stat label="Çözülen soru" value={sum("questions")} />
        <Stat
          label="Doğru / yanlış"
          value={`${sum("correct")} / ${sum("wrong")}`}
        />
        <Stat
          label="İzlenen eğitim"
          value={`${n(sum("minutes") / 60, 1)} sa.`}
        />
        <Stat label="Tamamlanan test" value={s.totalTests} />
      </Box>
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6">Günlük soru ve başarı eğilimi</Typography>
        <Typography color="text.secondary" variant="caption">
          Çubuklar doğru (yeşil), yanlış / boş (kırmızı) cevapları gösterir.
        </Typography>
        <Box className="bar-chart">
          {days.map((d: any) => (
            <Tooltip
              key={d.date}
              title={`${date(d.date)}: ${d.questions} soru; ${d.correct} doğru, ${d.wrong} yanlış; ${n(d.minutes, 1)} dakika video`}
            >
              <Box className="bar-column">
                <Box
                  className="bar"
                  style={{
                    height: Math.max(
                      2,
                      ((d.correct + d.wrong) /
                        Math.max(
                          1,
                          ...days.map((v: any) => v.correct + v.wrong),
                        )) *
                        150,
                    ),
                  }}
                >
                  <Box sx={{ bgcolor: "error.main", flex: d.wrong }} />
                  <Box sx={{ bgcolor: "success.main", flex: d.correct }} />
                </Box>
                <Typography variant="caption" fontSize={9}>
                  {new Date(d.date).getDate()}
                </Typography>
              </Box>
            </Tooltip>
          ))}
        </Box>
      </Paper>
      <Box className="grid two" mt={3}>
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" mb={2}>
            Ders bazında başarı ve hedefler
          </Typography>
          {s.subjects
            .filter((x: any) => x.active)
            .map((x: any) => (
              <Box key={x.id} mb={3}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography fontWeight={600}>{x.name}</Typography>
                  <Typography>
                    {x.performance.success === null
                      ? "Henüz ölçülmedi"
                      : `%${n(x.performance.success, 1)}`}
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={x.performance.success ?? 0}
                  color="success"
                  sx={{ my: 1, height: 6, borderRadius: 3 }}
                />
                <Typography variant="caption">
                  {x.performance.total} çözüm · {x.performance.unique} benzersiz
                  soru · {n(x.questionGoal)} hedef
                </Typography>
                <Typography
                  variant="caption"
                  display="block"
                  color="text.secondary"
                >
                  Mevcut durum: {x.questions.known} Bildim / {x.questions.wrong}{" "}
                  Bilemedim
                </Typography>
              </Box>
            ))}
        </Paper>
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" mb={2}>
            Hoca bazında eğitim ilerlemesi
          </Typography>
          {s.teachers.map((x: any) => (
            <Box key={x.name} mb={2.5}>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2">{x.name}</Typography>
                <Typography variant="body2">%{n(x.progress, 1)}</Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={x.progress}
                sx={{ my: 1, height: 6, borderRadius: 3 }}
              />
              <Typography variant="caption" color="text.secondary">
                {n(x.watchedMinutes / 60, 1)} / {n(x.totalMinutes / 60, 1)} saat
                · {x.count} video
              </Typography>
            </Box>
          ))}
        </Paper>
      </Box>
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" mb={2}>
          Konu başarı haritası
        </Typography>
        <Box className="heatmap">
          {s.topics
            .filter((t: any) => !t.parentTopicId)
            .map((t: any) => (
              <Tooltip
                key={t.id}
                title={`${t.performance.total} cevap; ${t.performance.correct} doğru; ${t.performance.wrong} yanlış`}
              >
                <Box
                  component={Link}
                  to={"/dersler/" + t.id}
                  sx={{
                    p: 1.5,
                    borderRadius: 1.5,
                    bgcolor:
                      t.performance.success === null
                        ? "action.hover"
                        : t.performance.success >= 70
                          ? "#25856a22"
                          : t.performance.success >= 40
                            ? "#d3982622"
                            : "#cf454522",
                    color: "text.primary",
                    textDecoration: "none",
                    border: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <Typography fontSize={12}>{t.name}</Typography>
                  <Typography fontWeight={700} fontSize={13} mt={0.7}>
                    {t.performance.success === null
                      ? "Henüz ölçülmedi"
                      : `%${n(t.performance.success, 1)}`}
                  </Typography>
                </Box>
              </Tooltip>
            ))}
        </Box>
      </Paper>
      <Box className="grid two" mt={3}>
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6">En çok yanlış yapılan 10 konu</Typography>
          {topTopics.length === 0 ? (
            <Typography color="text.secondary" mt={2}>
              Henüz yanlış cevap kaydı yok.
            </Typography>
          ) : (
            topTopics.map((t: any) => (
              <Stack
                key={t.id}
                direction="row"
                justifyContent="space-between"
                py={1}
              >
                <Typography variant="body2">{t.name}</Typography>
                <Chip label={t.performance.wrong} size="small" color="error" />
              </Stack>
            ))
          )}
        </Paper>
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6">En çok yanlış yapılan 20 soru</Typography>
          {s.hardestQuestions.length === 0 ? (
            <Typography color="text.secondary" mt={2}>
              Henüz yanlış cevap kaydı yok.
            </Typography>
          ) : (
            s.hardestQuestions.map((q: any) => (
              <Stack
                key={q.id}
                direction="row"
                gap={1}
                alignItems="center"
                py={1}
              >
                <Button
                  component={Link}
                  to={"/soru-duzenle/" + q.id}
                  sx={{ textAlign: "left" }}
                >
                  {q.text.slice(0, 100) || "Görsel soru"}
                </Button>
                <Chip label={q.wrong} size="small" color="error" />
              </Stack>
            ))
          )}
        </Paper>
      </Box>
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" mb={2}>
          Hedef gerçekleşmeleri
        </Typography>
        <Box className="grid two">
          <Stat
            label="Bugünkü video hedefi"
            value={`%${n((s.todayMinutes / s.dailyVideoTarget) * 100)}`}
            sub={`${n(s.todayMinutes, 1)} / ${s.dailyVideoTarget} dakika`}
          />
          <Stat
            label="Bugünkü soru hedefi"
            value={`%${n((s.todayQuestions / s.dailyQuestionTarget) * 100)}`}
            sub={`${s.todayQuestions} / ${s.dailyQuestionTarget} soru`}
          />
          {s.goals.map((g: any) => (
            <Stat
              key={g.id}
              label={`${g.period} ${g.metric} · ${s.subjects.find((x: any) => x.id === g.subjectId)?.name ?? "Tüm dersler"}`}
              value={`%${n((g.achieved / g.target) * 100)}`}
              sub={`${n(g.achieved)} / ${n(g.target)}`}
            />
          ))}
        </Box>
      </Paper>
    </>
  );
}
