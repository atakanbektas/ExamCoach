import React, {
  useState,
  useEffect,
  useMemo,
  createContext,
  useContext,
  useCallback,
} from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  ThemeProvider,
  createTheme,
  CssBaseline,
  Box,
  Typography,
  Button,
  TextField,
  Paper,
  Stack,
  Chip,
  LinearProgress,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  IconButton,
  Alert,
  Snackbar,
  MenuItem,
  Divider,
  Switch,
  FormControlLabel,
  Checkbox,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Tooltip,
} from "@mui/material";
import {
  Menu as MenuIcon,
  DashboardOutlined,
  SchoolOutlined,
  PlayCircleOutline,
  QuizOutlined,
  LibraryBooksOutlined,
  AddCircleOutline,
  Replay,
  BarChartOutlined,
  SettingsOutlined,
  Logout,
  DarkModeOutlined,
  LightModeOutlined,
  ArrowForward,
  CheckCircleOutline,
  UploadFileOutlined,
  Close,
  Star,
  StarBorder,
  OpenInNew,
  DeleteOutline,
  EditOutlined,
  FileDownloadOutlined,
  Check,
  FlagOutlined,
} from "@mui/icons-material";
import ReactMarkdown from "react-markdown";
import {
  api,
  n,
  date,
  statusColor,
  type Catalog,
  type Question,
  type Topic,
} from "./api";
import "./style.css";
const Ctx = createContext<{
  catalog: Catalog;
  refresh: () => Promise<void>;
  notify: (s: string) => void;
}>({
  catalog: { subjects: [], topics: [], teachers: [] },
  refresh: async () => {},
  notify: () => {},
});
const useApp = () => useContext(Ctx);
function useLoad<T = any>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    try {
      setData(await api<T>(path));
      setError("");
    } catch (e) {
      setError(String((e as Error).message));
    }
  }, [path]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { data, error, reload, setData };
}
function Load({ error }: { error?: string }) {
  return error ? (
    <Alert severity="error">{error}</Alert>
  ) : (
    <Box sx={{ py: 6, textAlign: "center" }}>
      <CircularProgress size={30} />
      <Typography mt={2}>Yükleniyor…</Typography>
    </Box>
  );
}
function PageTitle({
  title,
  sub,
  action,
}: {
  title: string;
  sub?: string;
  action?: React.ReactNode;
}) {
  return (
    <Stack
      direction="row"
      justifyContent="space-between"
      alignItems="center"
      gap={2}
      mb={3}
      flexWrap="wrap"
    >
      <Box>
        <Typography variant="h4" fontWeight={750}>
          {title}
        </Typography>
        {sub && (
          <Typography color="text.secondary" mt={0.8}>
            {sub}
          </Typography>
        )}
      </Box>
      {action}
    </Stack>
  );
}
function Empty({ text, action }: { text: string; action?: React.ReactNode }) {
  return (
    <Paper className="empty">
      <LibraryBooksOutlined sx={{ fontSize: 38, color: "text.disabled" }} />
      <Typography color="text.secondary" my={2}>
        {text}
      </Typography>
      {action}
    </Paper>
  );
}
function Stat({
  label,
  value,
  sub,
}: {
  label: string;
  value: React.ReactNode;
  sub?: string;
}) {
  return (
    <Paper className="stat">
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h4" fontWeight={750} mt={1}>
        {value}
      </Typography>
      {sub && (
        <Typography variant="caption" color="text.secondary">
          {sub}
        </Typography>
      )}
    </Paper>
  );
}
function Login({ onLogin }: { onLogin: () => void }) {
  const [username, setUsername] = useState("atakan"),
    [password, setPassword] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <Box className="login">
      <Paper sx={{ p: { xs: 3, sm: 5 }, width: 420, maxWidth: "100%" }}>
        <Box className="brand-mark">
          <SchoolOutlined />
        </Box>
        <Typography variant="h4" fontWeight={800} mt={3}>
          KPSS 2028
        </Typography>
        <Typography color="text.secondary" mt={1} mb={4}>
          Hedefine her gün bir adım daha.
        </Typography>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await api("/auth/login", { username, password });
              onLogin();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Kullanıcı adı"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
            <TextField
              label="Şifre"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <Button
              size="large"
              type="submit"
              variant="contained"
              disabled={busy}
            >
              Çalışma alanıma gir <ArrowForward sx={{ ml: 1 }} />
            </Button>
          </Stack>
        </form>
        <Typography
          variant="caption"
          color="text.secondary"
          display="block"
          mt={4}
        >
          Kişisel çalışma ve soru bankası
        </Typography>
      </Paper>
    </Box>
  );
}
const nav = [
  ["/", "Ana Sayfa", DashboardOutlined],
  ["/dersler", "Derslerim", SchoolOutlined],
  ["/videolar", "Eğitim Videoları", PlayCircleOutline],
  ["/testler", "Testler", QuizOutlined],
  ["/sorular", "Soru Bankası", LibraryBooksOutlined],
  ["/soru-ekle", "Soru Ekle", AddCircleOutline],
  ["/tekrar", "Tekrar Merkezi", Replay],
  ["/istatistikler", "İstatistikler", BarChartOutlined],
  ["/ayarlar", "Ayarlar", SettingsOutlined],
] as const;
function App() {
  const [dark, setDark] = useState(localStorage.getItem("theme") === "dark");
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: dark ? "dark" : "light",
          primary: { main: dark ? "#8eafd9" : "#17365b" },
          secondary: { main: "#258575" },
          background: {
            default: dark ? "#101923" : "#f5f7fa",
            paper: dark ? "#1a2634" : "#fff",
          },
          success: { main: "#25856a" },
        },
        typography: {
          fontFamily:
            'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          button: { textTransform: "none", fontWeight: 650 },
        },
        shape: { borderRadius: 12 },
        components: {
          MuiPaper: {
            styleOverrides: {
              root: {
                backgroundImage: "none",
                boxShadow: "none",
                border: "1px solid " + (dark ? "#2c3b4b" : "#e6eaf0"),
              },
            },
          },
          MuiButton: {
            styleOverrides: { root: { boxShadow: "none", minHeight: 40 } },
          },
          MuiTextField: { defaultProps: { size: "small" } },
          MuiTableCell: {
            styleOverrides: { root: { borderColor: "#e6eaf0" } },
          },
        },
      }),
    [dark],
  );
  const [logged, setLogged] = useState<boolean | null>(null),
    [mobile, setMobile] = useState(false),
    [message, setMessage] = useState("");
  const [catalog, setCatalog] = useState<Catalog>({
    subjects: [],
    topics: [],
    teachers: [],
  });
  const location = useLocation();
  const refresh = useCallback(async () => {
    setCatalog(await api("/catalog"));
  }, []);
  useEffect(() => {
    api("/auth/me")
      .then(() => setLogged(true))
      .catch(() => setLogged(false));
    const fn = () => setLogged(false);
    window.addEventListener("unauthorized", fn);
    return () => window.removeEventListener("unauthorized", fn);
  }, []);
  useEffect(() => {
    if (logged) void refresh();
  }, [logged, refresh]);
  useEffect(() => {
    setMobile(false);
  }, [location.pathname]);
  const sidebar = (
    <Box
      sx={{ p: 2, height: "100%", display: "flex", flexDirection: "column" }}
    >
      <Stack
        direction="row"
        gap={1.5}
        alignItems="center"
        sx={{ px: 1, py: 2, mb: 3 }}
      >
        <Box className="brand-mark">
          <SchoolOutlined />
        </Box>
        <Box>
          <Typography fontWeight={800} fontSize={19}>
            KPSS <span style={{ color: "#37a389" }}>2028</span>
          </Typography>
          <Typography fontSize={10} letterSpacing={2} color="text.secondary">
            KİŞİSEL ÇALIŞMA ALANIM
          </Typography>
        </Box>
      </Stack>
      <List disablePadding>
        {nav.map(([path, label, Icon]) => (
          <ListItemButton
            key={path}
            component={Link}
            to={path}
            selected={
              path === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(path)
            }
            sx={{
              borderRadius: 2,
              mb: 0.6,
              py: 1.15,
              "&.Mui-selected": {
                bgcolor: "primary.main",
                color: "primary.contrastText",
                "& .MuiListItemIcon-root": { color: "inherit" },
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 38 }}>
              <Icon fontSize="small" />
            </ListItemIcon>
            <ListItemText
              primary={label}
              primaryTypographyProps={{ fontSize: 14, fontWeight: 550 }}
            />
          </ListItemButton>
        ))}
      </List>
      <Box sx={{ mt: "auto", pt: 4, px: 1 }}>
        <Paper sx={{ p: 2, bgcolor: "action.hover" }}>
          <Typography fontWeight={650} fontSize={13}>
            Küçük adımlar, büyük hedefler.
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Bugün öğrendiğin her şey birikiyor.
          </Typography>
        </Paper>
        <Button
          startIcon={<Logout />}
          sx={{ mt: 2 }}
          onClick={async () => {
            await api("/auth/logout", {});
            setLogged(false);
          }}
        >
          Çıkış yap
        </Button>
      </Box>
    </Box>
  );
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {logged === null ? (
        <Load />
      ) : !logged ? (
        <Login onLogin={() => setLogged(true)} />
      ) : (
        <Ctx.Provider value={{ catalog, refresh, notify: setMessage }}>
          <Box sx={{ display: "flex", minHeight: "100vh" }}>
            <Drawer
              variant="permanent"
              sx={{
                display: { xs: "none", md: "block" },
                width: 252,
                "& .MuiDrawer-paper": {
                  width: 252,
                  borderRight: "1px solid",
                  borderColor: "divider",
                },
              }}
            >
              {sidebar}
            </Drawer>
            <Drawer
              open={mobile}
              onClose={() => setMobile(false)}
              sx={{ "& .MuiDrawer-paper": { width: 270 } }}
            >
              {sidebar}
            </Drawer>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box component="header" className="topbar">
                <Stack direction="row" alignItems="center" gap={1}>
                  <IconButton
                    aria-label="Menüyü aç"
                    onClick={() => setMobile(true)}
                    sx={{ display: { md: "none" } }}
                  >
                    <MenuIcon />
                  </IconButton>
                  <Typography variant="body2" color="text.secondary">
                    Çalışma alanım{" "}
                    <span style={{ margin: "0 10px", opacity: 0.4 }}>/</span>
                    <strong>
                      {nav.find(([p]) => p === location.pathname)?.[1] ??
                        "Soru çalışması"}
                    </strong>
                  </Typography>
                </Stack>
                <Stack direction="row" alignItems="center" gap={1}>
                  <Typography
                    variant="caption"
                    sx={{ display: { xs: "none", sm: "block" } }}
                  >
                    {date(new Date().toISOString())}
                  </Typography>
                  <IconButton
                    aria-label="Temayı değiştir"
                    onClick={() => {
                      localStorage.setItem("theme", dark ? "light" : "dark");
                      setDark(!dark);
                    }}
                  >
                    {dark ? <LightModeOutlined /> : <DarkModeOutlined />}
                  </IconButton>
                  <Box className="avatar">A</Box>
                </Stack>
              </Box>
              <Box
                component="main"
                sx={{ p: { xs: 2, sm: 3, lg: 4 }, maxWidth: 1600, mx: "auto" }}
              >
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/dersler" element={<Subjects />} />
                  <Route path="/dersler/:id" element={<TopicPage />} />
                  <Route path="/videolar" element={<Videos />} />
                  <Route path="/sorular" element={<QuestionBank />} />
                  <Route path="/soru-ekle" element={<QuestionEditor />} />
                  <Route
                    path="/soru-duzenle/:id"
                    element={<QuestionEditor />}
                  />
                  <Route path="/testler" element={<Tests />} />
                  <Route path="/testler/:id" element={<TestPlayer />} />
                  <Route path="/tekrar" element={<ReviewPage />} />
                  <Route path="/istatistikler" element={<Statistics />} />
                  <Route path="/ayarlar" element={<Settings />} />
                  <Route
                    path="*"
                    element={
                      <Empty
                        text="Sayfa bulunamadı."
                        action={
                          <Button component={Link} to="/">
                            Ana sayfa
                          </Button>
                        }
                      />
                    }
                  />
                </Routes>
              </Box>
            </Box>
          </Box>
          <Snackbar
            open={!!message}
            autoHideDuration={5000}
            onClose={() => setMessage("")}
            message={message}
          />
        </Ctx.Provider>
      )}
    </ThemeProvider>
  );
}
function SubjectCard({ s }: { s: any }) {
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
function Dashboard() {
  const { data: s, error, reload } = useLoad("/statistics");
  const { notify } = useApp();
  const navigate = useNavigate();
  if (!s) return <Load error={error} />;
  return (
    <>
      <PageTitle
        title="Merhaba Atakan 👋"
        sub="Bugün hedefin için güzel bir gün. Kaldığın yerden devam et."
        action={
          <Chip label="HEDEF · KPSS 2028" color="primary" variant="outlined" />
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
              Eğitime devam et
            </Button>
          </Stack>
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
                notify((e as Error).message);
              }
            }}
          >
            Karışık test çöz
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
    </>
  );
}
function Images({
  items,
}: {
  items: { fileId: string; explanation: boolean }[];
}) {
  const [image, setImage] = useState<string | null>(null),
    [zoom, setZoom] = useState(1);
  return (
    <>
      <Box className="question-images">
        {items.map((i) => (
          <button
            className="image-button"
            key={i.fileId}
            onClick={() => {
              setImage(i.fileId);
              setZoom(1);
            }}
            aria-label="Görseli büyüt"
          >
            <img
              src={"/api/files/" + i.fileId}
              alt={i.explanation ? "Cevap açıklaması görseli" : "Soru görseli"}
            />
          </button>
        ))}
      </Box>
      <Dialog fullScreen open={!!image} onClose={() => setImage(null)}>
        <Box sx={{ p: 1, display: "flex", gap: 1 }}>
          <Button onClick={() => setZoom(Math.min(4, zoom + 0.5))}>
            Yakınlaştır +
          </Button>
          <Button onClick={() => setZoom(Math.max(0.5, zoom - 0.5))}>
            Uzaklaştır −
          </Button>
          <IconButton
            aria-label="Görseli kapat"
            sx={{ ml: "auto" }}
            onClick={() => setImage(null)}
          >
            <Close />
          </IconButton>
        </Box>
        <Box sx={{ overflow: "auto", flex: 1, textAlign: "center" }}>
          {image && (
            <img
              src={"/api/files/" + image}
              alt="Büyütülmüş soru görseli"
              style={{ width: `${zoom * 90}%`, maxWidth: "none" }}
            />
          )}
        </Box>
      </Dialog>
    </>
  );
}
function QuestionView({
  question: q,
  selected,
  onSelect,
  revealed = false,
  disabled = false,
}: {
  question: Question;
  selected: number | null;
  onSelect: (id: number) => void;
  revealed?: boolean;
  disabled?: boolean;
}) {
  return (
    <>
      <Box className="markdown">
        <ReactMarkdown>{q.text}</ReactMarkdown>
      </Box>
      <Images items={q.images.filter((x) => !x.explanation)} />
      <Stack spacing={1.2} mt={2}>
        {q.options.map((o, i) => (
          <Button
            key={o.id}
            className="answer-option"
            variant="outlined"
            color={
              revealed && o.isCorrect
                ? "success"
                : revealed && selected === o.id
                  ? "error"
                  : "primary"
            }
            onClick={() => onSelect(o.id)}
            disabled={disabled}
            sx={{
              justifyContent: "flex-start",
              textAlign: "left",
              minHeight: 54,
              borderColor:
                revealed && o.isCorrect
                  ? "success.main"
                  : selected === o.id
                    ? "primary.main"
                    : "divider",
              bgcolor: selected === o.id ? "action.selected" : "transparent",
              "&.Mui-disabled": {
                color:
                  revealed && o.isCorrect ? "success.main" : "text.primary",
                borderColor:
                  revealed && o.isCorrect
                    ? "success.main"
                    : revealed && selected === o.id
                      ? "error.main"
                      : "divider",
              },
            }}
          >
            <span className="option-letter">{"ABCDE"[i]}</span>
            <span style={{ whiteSpace: "pre-wrap" }}>{o.text}</span>
            {revealed && o.isCorrect && <Check sx={{ ml: "auto" }} />}
          </Button>
        ))}
      </Stack>
      {revealed && (
        <Alert
          severity={
            q.options.some((o) => o.id === selected && o.isCorrect)
              ? "success"
              : "error"
          }
          sx={{ mt: 2 }}
        >
          <strong>
            {q.options.some((o) => o.id === selected && o.isCorrect)
              ? "Doğru cevap!"
              : "Doğru cevap: " + q.options.find((o) => o.isCorrect)?.text}
          </strong>
          {q.explanation && <ReactMarkdown>{q.explanation}</ReactMarkdown>}
          <Images items={q.images.filter((x) => x.explanation)} />
        </Alert>
      )}
    </>
  );
}
function ReviewCard({
  kind,
  onChange,
}: {
  kind: "wrong" | "due";
  onChange?: () => void;
}) {
  const [q, setQ] = useState<Question | null>(null),
    [selected, setSelected] = useState<number | null>(null),
    [revealed, setRevealed] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const next = useCallback(
    async (exclude?: number) => {
      try {
        const d = await api(
          "/review?kind=" + kind + (exclude ? "&exclude=" + exclude : ""),
        );
        setQ(d.question);
        setSelected(null);
        setRevealed(false);
        setError("");
      } catch (e) {
        setError((e as Error).message);
      }
    },
    [kind],
  );
  useEffect(() => {
    void next();
  }, [next]);
  return (
    <Paper sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mb={1}
      >
        <Typography variant="h6" fontWeight={700}>
          {kind === "wrong" ? "Bilemediğim Sorular" : "Zamanı gelen tekrarlar"}
        </Typography>
        <Chip
          size="small"
          color={kind === "wrong" ? "error" : "primary"}
          variant="outlined"
          label={kind === "wrong" ? "TEKRAR ET" : "ARALIKLI TEKRAR"}
        />
      </Stack>
      <Typography variant="body2" color="text.secondary" mb={3}>
        {kind === "wrong"
          ? "Her yanlış, yeni bir öğrenme fırsatı."
          : "Bilgilerini doğru zamanda tazele."}
      </Typography>
      {error && <Alert severity="error">{error}</Alert>}
      {q ? (
        <>
          <QuestionView
            question={q}
            selected={selected}
            revealed={revealed}
            disabled={revealed || busy}
            onSelect={async (id) => {
              if (busy) return;
              setBusy(true);
              try {
                const ans = await api<Question>("/review/" + q.id + "/answer", {
                  optionId: id,
                });
                setQ({
                  ...ans,
                  options: q.options.map((o) =>
                    ans.options.find((a) => a.id === o.id)!,
                  ),
                });
                setSelected(id);
                setRevealed(true);
                onChange?.();
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          />
          {revealed && (
            <Button
              sx={{ mt: 2 }}
              endIcon={<ArrowForward />}
              onClick={() => next(q.id)}
            >
              Sonraki soru
            </Button>
          )}
        </>
      ) : (
        <Box sx={{ py: 3, textAlign: "center" }}>
          <CheckCircleOutline sx={{ fontSize: 36, color: "success.main" }} />
          <Typography mt={1} color="text.secondary">
            {kind === "wrong"
              ? "Şu anda tekrar edilecek başka yanlış sorun yok."
              : "Şu anda zamanı gelen başka tekrar yok."}
          </Typography>
          <Button onClick={() => next()}>Yenile</Button>
        </Box>
      )}
    </Paper>
  );
}
function ReviewPage() {
  return (
    <>
      <PageTitle
        title="Tekrar Merkezi"
        sub="Yanlışlarını öğren, bildiklerini kalıcı hale getir."
      />
      <Box className="grid two">
        <ReviewCard kind="wrong" />
        <ReviewCard kind="due" />
      </Box>
    </>
  );
}
function Subjects() {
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
function TopicPage() {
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
function Videos() {
  const { catalog, notify } = useApp();
  const { data: videos, error, reload } = useLoad<any[]>("/videos");
  const params = new URLSearchParams(useLocation().search);
  const [subject, setSubject] = useState(""),
    [topic, setTopic] = useState(params.get("topic") ?? ""),
    [teacher, setTeacher] = useState(""),
    [status, setStatus] = useState(""),
    [search, setSearch] = useState(""),
    [edit, setEdit] = useState<any>(null);
  if (!videos) return <Load error={error} />;
  const filtered = videos.filter(
    (v) =>
      (!subject || v.subjectId === +subject) &&
      (!teacher || v.teacherId === +teacher) &&
      (!topic || v.topicId === +topic) &&
      (!status || v.status === status) &&
      (!search ||
        v.title
          .toLocaleLowerCase("tr")
          .includes(search.toLocaleLowerCase("tr"))),
  );
  const total = filtered.reduce((s, v) => s + v.durationMinutes, 0),
    watched = filtered.reduce((s, v) => s + v.watchedMinutes, 0);
  const save = async (v: any) => {
    try {
      await api(
        "/videos/" + v.id,
        {
          watchedMinutes: Number(v.watchedMinutes),
          status: v.status,
          note: v.note,
          watchedAt: v.watchedAt || null,
        },
        "PUT",
      );
      setEdit(null);
      await reload();
      notify("İzleme kaydı güncellendi.");
    } catch (e) {
      notify((e as Error).message);
    }
  };
  return (
    <>
      <PageTitle
        title="Eğitim Videoları"
        sub="Altı eğitim serisi. Tek bir hedef. İlerleme, izlenen süreye göre hesaplanır."
      />
      <Paper sx={{ p: 2.5, mb: 3 }}>
        <Stack direction="row" justifyContent="space-between" mb={1}>
          <Typography>
            {filtered.length} video · {n(watched / 60, 2)} / {n(total / 60, 2)}{" "}
            saat
          </Typography>
          <Typography fontWeight={700}>
            %{n(total ? (watched / total) * 100 : 0, 2)}
          </Typography>
        </Stack>
        <LinearProgress
          variant="determinate"
          value={total ? (watched / total) * 100 : 0}
          sx={{ height: 7, borderRadius: 4 }}
        />
      </Paper>
      <Box className="filters">
        <TextField
          label="Video ara"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <TextField
          select
          label="Ders"
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value);
            setTopic("");
          }}
        >
          <MenuItem value="">Tümü</MenuItem>
          {catalog.subjects.map((s) => (
            <MenuItem key={s.id} value={s.id}>
              {s.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Hoca"
          value={teacher}
          onChange={(e) => setTeacher(e.target.value)}
        >
          <MenuItem value="">Tümü</MenuItem>
          {catalog.teachers.map((t) => (
            <MenuItem key={t.id} value={t.id}>
              {t.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Konu"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        >
          <MenuItem value="">Tümü</MenuItem>
          {catalog.topics
            .filter(
              (t) => !t.parentTopicId && (!subject || t.subjectId === +subject),
            )
            .map((t) => (
              <MenuItem key={t.id} value={t.id}>
                {t.name}
              </MenuItem>
            ))}
        </TextField>
        <TextField
          select
          label="Durum"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <MenuItem value="">Tümü</MenuItem>
          {["Bekliyor", "İzleniyor", "İzlendi", "Tekrar izlenecek"].map((s) => (
            <MenuItem value={s} key={s}>
              {s}
            </MenuItem>
          ))}
        </TextField>
      </Box>
      {filtered.length === 0 ? (
        <Empty text="Bu filtrelerde video bulunamadı." />
      ) : (
        <Paper className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Video / konu</th>
                <th>Hoca</th>
                <th>Süre</th>
                <th>Durum</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((v) => (
                <tr key={v.id}>
                  <td>
                    <Typography fontWeight={600}>
                      {v.sequence}. {v.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {v.topic}
                    </Typography>
                  </td>
                  <td>{v.teacher}</td>
                  <td>
                    {n(v.watchedMinutes, 1)} / {n(v.durationMinutes, 1)} dk.
                  </td>
                  <td>
                    <Chip
                      label={v.status}
                      size="small"
                      color={v.status === "İzlendi" ? "success" : "default"}
                    />
                    <Typography display="block" variant="caption">
                      {date(v.watchedAt)}
                    </Typography>
                  </td>
                  <td>
                    <Stack direction="row">
                      <Tooltip
                        title={
                          v.linkType === "Arama"
                            ? "YouTube’da ara (doğrulanmamış bağlantı)"
                            : "Videoyu aç"
                        }
                      >
                        <IconButton
                          href={v.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Videoyu aç"
                        >
                          <PlayCircleOutline />
                        </IconButton>
                      </Tooltip>
                      <IconButton
                        aria-label="İzleme kaydını düzenle"
                        onClick={() => setEdit(v)}
                      >
                        <EditOutlined />
                      </IconButton>
                      {v.status !== "İzlendi" && (
                        <IconButton
                          aria-label="İzlendi işaretle"
                          onClick={() =>
                            save({ ...v, status: "İzlendi", watchedAt: null })
                          }
                        >
                          <CheckCircleOutline />
                        </IconButton>
                      )}
                    </Stack>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Paper>
      )}
      <Dialog open={!!edit} onClose={() => setEdit(null)} fullWidth>
        <DialogTitle>İzleme kaydı</DialogTitle>
        <DialogContent>
          {edit && (
            <Stack spacing={2} mt={1}>
              <Typography>
                {edit.title} · {n(edit.durationMinutes, 2)} dakika
              </Typography>
              <TextField
                select
                label="Durum"
                value={edit.status}
                onChange={(e) => setEdit({ ...edit, status: e.target.value })}
              >
                {["Bekliyor", "İzleniyor", "İzlendi", "Tekrar izlenecek"].map(
                  (s) => (
                    <MenuItem key={s} value={s}>
                      {s}
                    </MenuItem>
                  ),
                )}
              </TextField>
              <TextField
                type="number"
                label="İzlenen dakika"
                value={edit.watchedMinutes}
                inputProps={{ min: 0, max: edit.durationMinutes, step: 0.01 }}
                onChange={(e) =>
                  setEdit({ ...edit, watchedMinutes: e.target.value })
                }
              />
              <TextField
                type="date"
                label="İzleme tarihi (İstanbul)"
                slotProps={{ inputLabel: { shrink: true } }}
                value={
                  edit.watchedAt
                    ? new Date(new Date(edit.watchedAt).getTime() + 10800000)
                        .toISOString()
                        .slice(0, 10)
                    : ""
                }
                onChange={(e) =>
                  setEdit({
                    ...edit,
                    watchedAt: e.target.value
                      ? e.target.value + "T12:00:00+03:00"
                      : null,
                  })
                }
              />
              <TextField
                multiline
                minRows={3}
                label="Kişisel not"
                value={edit.note}
                onChange={(e) => setEdit({ ...edit, note: e.target.value })}
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEdit(null)}>Vazgeç</Button>
          <Button variant="contained" onClick={() => save(edit)}>
            Kaydet
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
function TopicSelect({
  subject,
  setSubject,
  topic,
  setTopic,
}: {
  subject: string;
  setSubject: (s: string) => void;
  topic: string;
  setTopic: (s: string) => void;
}) {
  const { catalog } = useApp();
  const selected = catalog.topics.find((t) => t.id === +topic);
  const root = selected?.parentTopicId ?? selected?.id ?? "";
  return (
    <>
      <TextField
        select
        fullWidth
        label="Ders"
        value={subject}
        onChange={(e) => {
          setSubject(e.target.value);
          setTopic("");
        }}
        required
      >
        <MenuItem value="">Seçin</MenuItem>
        {catalog.subjects.map((s) => (
          <MenuItem key={s.id} value={s.id}>
            {s.name}
            {!s.active ? " (pasif)" : ""}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        fullWidth
        label="Konu"
        value={root}
        onChange={(e) => setTopic(e.target.value)}
        required
      >
        <MenuItem value="">Seçin</MenuItem>
        {catalog.topics
          .filter((t) => t.subjectId === +subject && !t.parentTopicId)
          .map((t) => (
            <MenuItem key={t.id} value={t.id}>
              {t.name}
            </MenuItem>
          ))}
      </TextField>
      <TextField
        select
        fullWidth
        label="Alt konu (isteğe bağlı)"
        value={selected?.parentTopicId ? topic : ""}
        onChange={(e) => setTopic(e.target.value || String(root))}
      >
        <MenuItem value="">Yok</MenuItem>
        {catalog.topics
          .filter((t) => t.parentTopicId === +root)
          .map((t) => (
            <MenuItem key={t.id} value={t.id}>
              {t.name}
            </MenuItem>
          ))}
      </TextField>
    </>
  );
}
function QuestionEditor() {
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
  const [fixedCorrectIndex,setFixedCorrectIndex]=useState(0);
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
        setFixedCorrectIndex(q.options.findIndex((o:any)=>o.isCorrect));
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
              : form.shuffle ? form.options : (()=>{const opts=[...form.options.slice(1)];opts.splice(fixedCorrectIndex,0,form.options[0]);return opts;})(),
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
                  <TextField select label="Sabit sıralamada doğru cevap konumu" value={fixedCorrectIndex} onChange={e=>setFixedCorrectIndex(+e.target.value)}>{'ABCDE'.split('').map((letter,i)=><MenuItem key={letter} value={i}>{letter}</MenuItem>)}</TextField>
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
function ImportDialog({
  open,
  onClose,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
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
              alert(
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
function QuestionBank() {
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
    [moveTo, setMoveTo] = useState("");
  const query = new URLSearchParams();
  if (subject) query.set("subjectId", subject);
  if (topic) query.set("topicId", topic);
  if (status) query.set("status", status);
  if (search) query.set("search", search);
  if (fav) query.set("favorite", "true");
  const {
    data: questions,
    error,
    reload,
  } = useLoad<Question[]>("/questions?" + query);
  const { data: stats, reload: reloadStats } = useLoad("/statistics");
  const bulk = async (action: string, value?: string, ids = selected) => {
    try {
      let reason = "";
      if (
        action === "delete" &&
        !confirm(
          "Seçili sorular bankadan kaldırılsın mı? Cevap geçmişi korunur.",
        )
      )
        return;
      if (value === "Saçma soru")
        reason = prompt("Neden? (isteğe bağlı)") ?? "";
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
      notify((e as Error).message);
    }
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
              <FormControlLabel
                label={`Tümünü seç (${questions.length})`}
                control={
                  <Checkbox
                    checked={
                      selected.length === questions.length &&
                      selected.length > 0
                    }
                    onChange={(_, v) =>
                      setSelected(v ? questions.map((q) => q.id) : [])
                    }
                  />
                }
              />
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
                            <Star color="warning" />
                          ) : (
                            <StarBorder />
                          )}
                        </IconButton>
                      </Stack>
                    </Box>
                  </Stack>
                </Paper>
              ))}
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
function Tests() {
  const { catalog, notify } = useApp();
  const { data: tests, error } = useLoad<any[]>("/tests");
  const navigate = useNavigate();
  const initial = new URLSearchParams(useLocation().search).get("topic");
  const [subject, setSubject] = useState(""),
    [topics, setTopics] = useState<number[]>(initial ? [+initial] : []),
    [count, setCount] = useState(20),
    [mode, setMode] = useState("Öğrenme"),
    [filter, setFilter] = useState("Tümü");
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
            label="Sorular"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {[
              "Tümü",
              "Yeni",
              "Bildim",
              "Bilemedim",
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
        </Box>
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
          onClick={async () => {
            try {
              const t = await api("/tests", {
                subjectId: subject ? +subject : null,
                topicIds: topics,
                count,
                filter,
                mode,
              });
              navigate("/testler/" + t.id);
            } catch (e) {
              notify((e as Error).message);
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
function TestPlayer() {
  const { id } = useParams();
  const { data: test, error, setData } = useLoad<any>("/tests/" + id);
  const { notify } = useApp();
  const [index, setIndex] = useState<number | null>(null),
    [busy, setBusy] = useState(false),
    [seconds, setSeconds] = useState(0);
  const current = index ?? test?.currentIndex ?? 0;
  const item = test?.questions[current];
  const reveal =
    !!test?.completedAt || (test?.mode === "Öğrenme" && item?.answered);
  const q: Question | undefined = item?.question;
  const navigate = useNavigate();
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
        notify((e as Error).message);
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
        notify((e as Error).message);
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
            sub={`${test.result.excluded} soru hariç tutuldu`}
          />
        </Box>
      )}
      <Box className="test-layout">
        <Paper sx={{ p: { xs: 2, sm: 4 } }}>
          <Stack direction="row" justifyContent="space-between" mb={2}>
            <Typography fontWeight={700}>
              Soru {current + 1} / {test.questions.length}
            </Typography>
            <Stack direction="row">
              <IconButton
                aria-label="Favoriye ekle"
                onClick={async () => {
                  await api("/questions/bulk", {
                    ids: [q.id],
                    action: "favorite",
                  });
                  notify("Favori durumu güncellendi.");
                }}
              >
                {q.favorite ? <Star color="warning" /> : <StarBorder />}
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
                onClick={async () => {
                  const reason = prompt(
                    "Saçma soru olarak işaretlensin mi? İsteğe bağlı neden yazın.",
                  );
                  if (reason === null) return;
                  try {
                    await api("/questions/bulk", {
                      ids: [q.id],
                      action: "status",
                      status: "Saçma soru",
                      reason,
                    });
                    setData(await api("/tests/" + id));
                  } catch (e) {
                    notify((e as Error).message);
                  }
                }}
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
                if (
                  !confirm("Testi bitir? Cevaplanmayan sorular boş sayılacak.")
                )
                  return;
                setBusy(true);
                try {
                  setData(await api("/tests/" + id + "/finish", {}));
                  setIndex(0);
                } catch (e) {
                  notify((e as Error).message);
                } finally {
                  setBusy(false);
                }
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
    </>
  );
}
type OptionLike = { id: number; isCorrect: boolean };
function Statistics() {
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
function Settings() {
  const { catalog, refresh, notify } = useApp();
  const { data: s, error, setData } = useLoad<any>("/settings");
  const { data: goals, reload: reloadGoals } = useLoad<any[]>("/goals");
  const { data: report, reload: reloadReport } = useLoad("/workbook/report");
  const [days, setDays] = useState(""),
    [password, setPassword] = useState({
      currentPassword: "",
      newPassword: "",
    });
  const [goal, setGoal] = useState({
    subjectId: "",
    period: "Günlük",
    metric: "Soru",
    target: 40,
  });
  useEffect(() => {
    if (s) setDays(s.reviewDays.join(", "));
  }, [s?.id]);
  if (!s) return <Load error={error} />;
  return (
    <>
      <PageTitle
        title="Ayarlar"
        sub="Hedeflerini, tekrar aralıklarını ve çalışma alanını kişiselleştir."
      />
      <Box className="grid two">
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" mb={3}>
            Günlük hedefler ve tekrar
          </Typography>
          <Stack spacing={2}>
            <TextField
              type="number"
              label="Günlük video hedefi (dakika)"
              value={s.dailyVideoMinutes}
              onChange={(e) =>
                setData({ ...s, dailyVideoMinutes: +e.target.value })
              }
            />
            <TextField
              type="number"
              label="Günlük toplam soru hedefi"
              value={s.dailyQuestions}
              onChange={(e) =>
                setData({ ...s, dailyQuestions: +e.target.value })
              }
            />
            <FormControlLabel
              control={
                <Switch
                  checked={s.spacedReview}
                  onChange={(_, v) => setData({ ...s, spacedReview: v })}
                />
              }
              label="Aralıklı tekrar açık"
            />
            <TextField
              type="number"
              label="Yanlış cevaptan sonra tekrar (dakika)"
              value={s.wrongMinutes}
              onChange={(e) => setData({ ...s, wrongMinutes: +e.target.value })}
            />
            <TextField
              label="Ardışık doğru cevap aralıkları (gün)"
              helperText="Virgülle ayır: 1, 3, 7, 15, 30, 90, 180"
              value={days}
              onChange={(e) => setDays(e.target.value)}
            />
            <Button
              variant="contained"
              onClick={async () => {
                try {
                  const reviewDays = days
                    .split(",")
                    .map((x) => Number(x.trim()));
                  setData(await api("/settings", { ...s, reviewDays }, "PUT"));
                  notify("Ayarlar kaydedildi.");
                } catch (e) {
                  notify((e as Error).message);
                }
              }}
            >
              Ayarları kaydet
            </Button>
          </Stack>
        </Paper>
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" mb={2}>
            Dersleri etkinleştir
          </Typography>
          {catalog.subjects.map((sub) => (
            <Stack
              direction="row"
              key={sub.id}
              justifyContent="space-between"
              alignItems="center"
            >
              <Typography>{sub.name}</Typography>
              <Switch
                checked={sub.active}
                inputProps={{ "aria-label": sub.name + " aktif" }}
                onChange={async (_, active) => {
                  try {
                    await api("/subjects/" + sub.id, { ...sub, active }, "PUT");
                    await refresh();
                  } catch (e) {
                    notify((e as Error).message);
                  }
                }}
              />
            </Stack>
          ))}
          <Divider sx={{ my: 3 }} />
          <Typography variant="h6" mb={2}>
            Şifre değiştir
          </Typography>
          <Stack spacing={2}>
            <TextField
              label="Mevcut şifre"
              type="password"
              value={password.currentPassword}
              onChange={(e) =>
                setPassword({ ...password, currentPassword: e.target.value })
              }
            />
            <TextField
              label="Yeni şifre"
              type="password"
              helperText="En az 12 karakter. Değişiklik tüm oturumları kapatır."
              value={password.newPassword}
              onChange={(e) =>
                setPassword({ ...password, newPassword: e.target.value })
              }
            />
            <Button
              variant="outlined"
              onClick={async () => {
                try {
                  await api("/auth/password", password);
                  window.dispatchEvent(new Event("unauthorized"));
                  notify("Şifre değiştirildi. Yeniden giriş yapın.");
                } catch (e) {
                  notify((e as Error).message);
                }
              }}
            >
              Şifreyi değiştir
            </Button>
          </Stack>
        </Paper>
      </Box>
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" mb={2}>
          Ders ve dönem hedefleri
        </Typography>
        <Box className="grid four">
          <TextField
            select
            label="Ders"
            value={goal.subjectId}
            onChange={(e) => setGoal({ ...goal, subjectId: e.target.value })}
          >
            <MenuItem value="">Tüm dersler</MenuItem>
            {catalog.subjects.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Dönem"
            value={goal.period}
            onChange={(e) => setGoal({ ...goal, period: e.target.value })}
          >
            {["Günlük", "Haftalık", "Aylık"].map((x) => (
              <MenuItem key={x} value={x}>
                {x}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Ölçüm"
            value={goal.metric}
            onChange={(e) => setGoal({ ...goal, metric: e.target.value })}
          >
            <MenuItem value="Soru">Soru</MenuItem>
            <MenuItem value="Dakika">Video dakikası</MenuItem>
          </TextField>
          <TextField
            label="Hedef"
            type="number"
            value={goal.target}
            onChange={(e) => setGoal({ ...goal, target: +e.target.value })}
          />
        </Box>
        <Button
          sx={{ my: 2 }}
          onClick={async () => {
            try {
              await api("/goals", {
                ...goal,
                subjectId: goal.subjectId ? +goal.subjectId : null,
              });
              await reloadGoals();
            } catch (e) {
              notify((e as Error).message);
            }
          }}
        >
          Hedef ekle
        </Button>
        {goals?.map((g) => (
          <Stack key={g.id} direction="row" alignItems="center" gap={2}>
            <Typography>
              {catalog.subjects.find((s) => s.id === g.subjectId)?.name ??
                "Tüm dersler"}{" "}
              · {g.period} {g.target} {g.metric}
            </Typography>
            <IconButton
              aria-label="Hedefi sil"
              onClick={async () => {
                await api("/goals/" + g.id, undefined, "DELETE");
                await reloadGoals();
              }}
            >
              <DeleteOutline />
            </IconButton>
          </Stack>
        ))}
      </Paper>
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" mb={2}>
          Çalışma planı Excel aktarımı
        </Typography>
        <Alert severity="info" sx={{ mb: 2 }}>
          Tekrar aktarım mevcut video ilerlemesini ve notlarını değiştirmez.
          Eksik kayıtlar eklenir. Kaynak dosyanın tüm hücreleri denetim amacıyla
          saklanır.
        </Alert>
        <Button component="label" startIcon={<UploadFileOutlined />}>
          Takip dosyasını yükle
          <input
            hidden
            type="file"
            accept=".xlsx"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const fd = new FormData();
                fd.append("file", f);
                const result = await api("/workbook/import", fd);
                notify(
                  `${result.added} video eklendi, ${result.existing} mevcut video korundu.`,
                );
                await reloadReport();
                await refresh();
              } catch (e) {
                notify((e as Error).message);
              }
              e.target.value = "";
            }}
          />
        </Button>
        {report && (
          <>
            <Typography my={2}>
              {report.videoCount} video · {n(report.totalMinutes / 60, 2)} saat
              · {n(report.watchedMinutes, 2)} dakika izlendi · %
              {n(report.progress, 2)}
            </Typography>
            <Box className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ders / hoca</th>
                    <th>Video</th>
                    <th>Saat</th>
                  </tr>
                </thead>
                <tbody>
                  {[...report.bySubject, ...report.byTeacher].map((x: any) => (
                    <tr key={x.name}>
                      <td>{x.name}</td>
                      <td>{x.count}</td>
                      <td>{n(x.hours, 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Box>
            <Button href="/api/workbook/report" target="_blank">
              Ayrıntılı doğrulama raporu
            </Button>
            <Button href="/api/workbook/records" target="_blank">
              Kaynak hücre kayıtları
            </Button>
          </>
        )}
      </Paper>
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" mb={1}>
          Yedekleme
        </Typography>
        <Typography color="text.secondary" mb={2}>
          Soru Excel/ZIP çıktısı soru bankasını içerir. Tüm cevap geçmişi, video
          ilerlemesi ve dosyalar için sunucuda scripts/backup.sh kullanılır.
          Geri yükleme adımları README dosyasındadır.
        </Typography>
        <Button
          href="/api/questions/export?zip=true"
          startIcon={<FileDownloadOutlined />}
        >
          Görselli soru ZIP yedeği
        </Button>
      </Paper>
    </>
  );
}
if ("serviceWorker" in navigator)
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
