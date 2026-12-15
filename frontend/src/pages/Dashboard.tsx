import {
  AddCircleOutline,
  ArrowForward,
  Replay,
  SchoolOutlined,
  UploadFileOutlined,
} from "@mui/icons-material";
import {
  Box,
  Button,
  Chip,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, date, n } from "../api";
import { Load, PageTitle, Stat, useApp, useLoad } from "../components/common";
import { VideoPlayerDialog } from "../components/VideoPlayerDialog";
import { ReviewCard } from "./Review";
import { resumeVideo } from "./Videos";

export function SubjectCard({ s }: { s: any }) {
  return (
    <Paper sx={{ p: 2.5 }}>
      <Stack direction="row" justifyContent="space-between">
        <Typography fontWeight={700}>{s.name}</Typography>
        <SchoolOutlined color="action" />
      </Stack>
      <Typography variant="h4" fontWeight={750} mt={3}>
        {s.progress === null ? "—" : `%${n(s.progress, 1)}`}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {s.progress === null
          ? "Video eğitimi bulunmuyor"
          : `${n(s.watchedMinutes / 60, 1)} / ${n(s.totalMinutes / 60, 1)} saat`}
      </Typography>
      <LinearProgress
        variant="determinate"
        value={s.progress ?? 0}
        sx={{ my: 2, height: 6, borderRadius: 5 }}
      />
      <Stack direction="row" justifyContent="space-between">
        <Typography variant="caption">{n(s.questions.total)} soru</Typography>
        <Typography variant="caption" color="error">
          {n(s.questions.wrong)} bilemedim
        </Typography>
      </Stack>
      <Typography variant="caption" color="text.secondary">
        Başarı:{" "}
        {s.performance.success === null
          ? "Henüz ölçülmedi"
          : `%${n(s.performance.success, 1)}`}{" "}
        · Kalan {n((s.totalMinutes - s.watchedMinutes) / 60, 1)} sa.
      </Typography>
    </Paper>
  );
}

export function Dashboard() {
  const { data: s, error, reload } = useLoad("/statistics");
  const { data: videos, reload: reloadVideos } = useLoad<any[]>("/videos");
  const [playing, setPlaying] = useState<any>(null);
  const resume = videos ? resumeVideo(videos) : null;
  const { notify } = useApp();
  const navigate = useNavigate();
  const recordWatchedSeconds = useCallback(
    async (videoId: number, seconds: number) => {
      try {
        await api(`/videos/${videoId}/watch`, { seconds }, "POST");
        await Promise.all([reload(), reloadVideos()]);
      } catch (e) {
        notify((e as Error).message, "error");
      }
    },
    [notify, reload, reloadVideos],
  );
  if (!s) return <Load error={error} />;
  return (
    <>
      <PageTitle
        title="Merhaba Atakan 👋"
        sub="Bugün hedefin için güzel bir gün. Kaldığın yerden devam et."
        action={
          <Stack direction="row" gap={1} flexWrap="wrap">
            <Chip label="ATAKAN BEKTAŞ" color="primary" />
            <Chip label="HEDEF · KPSS 2028" color="primary" variant="outlined" />
          </Stack>
        }
      />
      <Paper className="hero">
        <Box>
          <Chip
            label="ÇALIŞMA YOLCULUĞUN"
            size="small"
            sx={{ color: "#b9ddd8", bgcolor: "#ffffff12", mb: 2 }}
          />
          <Typography variant="h5" fontWeight={700}>
            Her gün biraz daha ileri.
          </Typography>
          <Typography sx={{ color: "#c1ccd9", mt: 1, maxWidth: 440 }}>
            Tüm eğitimlerin, soruların ve ilerlemen tek bir yerde.
          </Typography>
          <Stack direction="row" gap={1.5} mt={3} flexWrap="wrap">
            <Button
              variant="contained"
              color="secondary"
              startIcon={<AddCircleOutline />}
              component={Link}
              to="/soru-ekle"
            >
              Soru ekle
            </Button>
            <Button
              variant="outlined"
              sx={{ color: "white", borderColor: "#ffffff55" }}
              component={Link}
              to="/videolar"
              endIcon={<ArrowForward />}
            >
              Kaldığım videoya devam et
            </Button>
          </Stack>
          {resume && (
            <Typography fontSize={13} sx={{ color: "#c1ccd9", mt: 1.5 }}>
              Sıradaki: {resume.teacher} · {resume.sequence}. {resume.title} ·{" "}
              <Button
                size="small"
                color="secondary"
                onClick={() => setPlaying(resume)}
                style={{ color: "#b9ddd8" }}
              >
                Sitede oynat
              </Button>
            </Typography>
          )}
        </Box>
        <Box sx={{ minWidth: 210, mt: { xs: 3, sm: 0 } }}>
          <Typography sx={{ color: "#c1ccd9" }} fontSize={13}>
            GENEL EĞİTİM İLERLEMESİ
          </Typography>
          <Typography fontSize={50} fontWeight={750}>
            %{n(s.progress, 2)}
          </Typography>
          <LinearProgress
            variant="determinate"
            value={s.progress}
            color="secondary"
            sx={{ height: 7, borderRadius: 5, bgcolor: "#ffffff20", mb: 1 }}
          />
          <Typography fontSize={12} sx={{ color: "#c1ccd9" }}>
            {n(s.watchedMinutes / 60, 2)} / {n(s.totalMinutes / 60, 2)} saat
            tamamlandı
          </Typography>
        </Box>
      </Paper>
      <Box className="grid four" mt={3}>
        <Stat
          label="İzlenen eğitim"
          value={`${n(s.watchedMinutes / 60, 2)} sa.`}
          sub={`${n(s.remainingMinutes / 60, 2)} saat kaldı`}
        />
        <Stat
          label="Bugünkü çalışma"
          value={`${n(s.todayMinutes, 1)} dk.`}
          sub={`Günlük hedef: ${s.dailyVideoTarget} dakika`}
        />
        <Stat
          label="Bugün çözülen"
          value={n(s.todayQuestions)}
          sub={`Günlük hedef: ${s.dailyQuestionTarget} soru`}
        />
        <Stat
          label="Tahmini bitiş"
          value={
            <span style={{ fontSize: 22 }}>{date(s.estimatedFinish)}</span>
          }
          sub="Günlük video hedefinle hesaplanır"
        />
      </Box>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mt={4}
        mb={2}
      >
        <Typography variant="h6" fontWeight={700}>
          Derslerim
        </Typography>
        <Button component={Link} to="/dersler" endIcon={<ArrowForward />}>
          Tüm konular
        </Button>
      </Stack>
      <Box className="grid subjects">
        {s.subjects
          .filter((x: any) => x.active)
          .map((x: any) => (
            <SubjectCard key={x.id} s={x} />
          ))}
      </Box>
      <Box className="grid review-grid" mt={3}>
        <ReviewCard kind="wrong" onChange={reload} />
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" fontWeight={700}>
            Soru bankam
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            Bilgini kalıcı hale getir.
          </Typography>
          {[
            ["Toplam soru", s.questionCounts.total],
            ["Yeni", s.questionCounts.new],
            ["Bildim", s.questionCounts.known],
            ["Bilemedim", s.questionCounts.wrong],
            ["Saçma soru", s.questionCounts.rejected],
          ].map(([label, value]) => (
            <Stack
              key={label}
              direction="row"
              justifyContent="space-between"
              sx={{
                py: 1.2,
                borderBottom: "1px solid",
                borderColor: "divider",
              }}
            >
              <Typography color="text.secondary">{label}</Typography>
              <Typography fontWeight={700}>{n(value)}</Typography>
            </Stack>
          ))}
          <Button
            fullWidth
            variant="contained"
            sx={{ mt: 3 }}
            onClick={async () => {
              try {
                const t = await api("/tests", {
                  subjectId: null,
                  topicIds: [],
                  count: 20,
                  filter: "Tümü",
                  mode: "Öğrenme",
                });
                navigate("/testler/" + t.id);
              } catch (e) {
                notify((e as Error).message, "error");
              }
            }}
          >
            Karışık test çöz
          </Button>
          <Button
            fullWidth
            component={Link}
            to="/tekrar"
            startIcon={<Replay />}
          >
            Yanlışları tekrar et
          </Button>
          <Button
            fullWidth
            component={Link}
            to="/sorular?import=1"
            startIcon={<UploadFileOutlined />}
          >
            Excel'den soru yükle
          </Button>
        </Paper>
      </Box>
      <Box mt={3}>
        <ReviewCard kind="due" onChange={reload} />
      </Box>
      <VideoPlayerDialog
        video={playing}
        onClose={() => setPlaying(null)}
        onWatch={(seconds) => recordWatchedSeconds(playing?.id, seconds)}
      />
    </>
  );
}
