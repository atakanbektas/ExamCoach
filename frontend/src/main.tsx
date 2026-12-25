import {
  AddCircleOutline,
  BarChartOutlined,
  Close,
  DarkModeOutlined,
  DashboardOutlined,
  FolderOpenOutlined,
  LibraryBooksOutlined,
  LightModeOutlined,
  Logout,
  Menu as MenuIcon,
  PlayCircleOutline,
  QuizOutlined,
  Replay,
  SchoolOutlined,
  SettingsOutlined,
  VolumeOffOutlined,
  VolumeUpOutlined,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Chip,
  createTheme,
  CssBaseline,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Snackbar,
  Stack,
  ThemeProvider,
  Typography,
} from "@mui/material";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useParams,
  useLocation,
} from "react-router-dom";
import { api, date, type Catalog } from "./api";
import { Ctx, Empty, Load, type NoticeSeverity } from "./components/common";
import { Dashboard } from "./pages/Dashboard";
import { Login } from "./pages/Login";
import { QuestionBank } from "./pages/QuestionBank";
import { QuestionEditor } from "./pages/QuestionEditor";
import { ReviewPage } from "./pages/Review";
import { Settings } from "./pages/Settings";
import { Statistics } from "./pages/Statistics";
import { Subjects } from "./pages/Subjects";
import { TestPlayer } from "./pages/TestPlayer";
import { Tests } from "./pages/Tests";
import { MaterialLibrary } from "./pages/MaterialLibrary";
import { TopicPage } from "./pages/TopicPage";
import { Videos } from "./pages/Videos";
import "./style.css";

const nav = [
  ["/", "Ana Sayfa", DashboardOutlined],
  ["/dersler", "Derslerim", SchoolOutlined],
  ["/materyaller", "PDF Kütüphanesi", FolderOpenOutlined],
  ["/videolar", "Eğitim Videoları", PlayCircleOutline],
  ["/testler", "Testler", QuizOutlined],
  ["/sorular", "Soru Bankası", LibraryBooksOutlined],
  ["/soru-ekle", "Soru Ekle", AddCircleOutline],
  ["/tekrar", "Tekrar Merkezi", Replay],
  ["/istatistikler", "İstatistikler", BarChartOutlined],
  ["/ayarlar", "Ayarlar", SettingsOutlined],
] as const;

const appVersion = import.meta.env.VITE_APP_VERSION || "local";
const appBuildTime = import.meta.env.VITE_APP_BUILD_TIME || "unknown";

function LegacySubjectMaterialsRedirect() {
  const { id } = useParams();
  return <Navigate to={`/materyaller?subjectId=${id}`} replace />;
}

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
    [soundEnabled, setSoundEnabled] = useState(
      localStorage.getItem("sound") !== "off",
    ),
    [message, setMessage] = useState<{
      text: string;
      severity: NoticeSeverity;
    } | null>(null);
  const audioContext = React.useRef<AudioContext | null>(null);
  const lastRouteKey = React.useRef<string | null>(null);
  const soundVariant = React.useRef(0);
  const [catalog, setCatalog] = useState<Catalog>({
    subjects: [],
    topics: [],
    teachers: [],
  });
  const location = useLocation();
  const playSound = useCallback(
    (cue: NoticeSeverity | "action" | "navigation") => {
      if (!soundEnabled || typeof window.AudioContext === "undefined") return;
      try {
        const context =
          audioContext.current ?? (audioContext.current = new AudioContext());
        if (context.state === "suspended") void context.resume();
        const melodies: Record<typeof cue, number[][]> = {
          action: [[440], [523], [587], [659, 784], [392, 523], [784, 659]],
          navigation: [
            [392, 523, 659],
            [440, 587, 784],
            [523, 659, 880],
            [587, 784, 988],
            [349, 523, 698],
          ],
          success: [[523, 659], [587, 784], [659, 784, 988], [784, 988]],
          error: [[330, 247], [370, 277], [294, 220], [392, 294]],
          warning: [[440], [392, 523], [494]],
          info: [[523, 659], [587, 698], [440, 587]],
        };
        const variants = melodies[cue];
        const notes = variants[soundVariant.current++ % variants.length];
        const volume =
          cue === "action" ? 0.045 : cue === "navigation" ? 0.065 : 0.06;
        const noteLength = cue === "action" ? 0.11 : 0.19;
        const spacing = cue === "navigation" ? 0.12 : 0.075;
        notes.forEach((frequency, index) => {
          const start = context.currentTime + index * spacing;
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          oscillator.type = cue === "action" ? "triangle" : "sine";
          oscillator.frequency.setValueAtTime(frequency, start);
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.linearRampToValueAtTime(volume, start + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + noteLength);
          oscillator.connect(gain);
          gain.connect(context.destination);
          oscillator.start(start);
          oscillator.stop(start + noteLength + 0.01);
        });
      } catch {
        // Audio is optional; notification display must work when unavailable.
      }
    },
    [soundEnabled],
  );
  const notify = useCallback(
    (text: string, severity: NoticeSeverity = "success") => {
      setMessage({ text, severity });
      playSound(severity);
    },
    [playSound],
  );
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
  useEffect(() => {
    if (lastRouteKey.current !== null && lastRouteKey.current !== location.key) {
      playSound("navigation");
    }
    lastRouteKey.current = location.key;
  }, [location.key, playSound]);
  useEffect(() => {
    if (!soundEnabled) return;
    const primeAudio = () => {
      try {
        audioContext.current ??= new AudioContext();
        if (audioContext.current.state === "suspended")
          void audioContext.current.resume();
      } catch {}
    };
    window.addEventListener("pointerdown", primeAudio, { once: true });
    return () => window.removeEventListener("pointerdown", primeAudio);
  }, [soundEnabled]);
  const playActionFromClick = (event: React.MouseEvent<HTMLElement>) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const control = target.closest<HTMLElement>(
      "button, a[href], input, select, textarea, summary, [role='button'], [role='tab']",
    );
    if (!control || control.getAttribute("aria-disabled") === "true") return;
    if (
      "disabled" in control &&
      Boolean((control as HTMLButtonElement | HTMLInputElement).disabled)
    )
      return;
    const href = control.getAttribute("href");
    if (control.tagName === "A" && href?.startsWith("/") && !href.startsWith("//"))
      return;
    playSound("action");
  };
  const playActionFromKey = (event: React.KeyboardEvent<HTMLElement>) => {
    const target = event.target;
    if (event.key === "Escape") {
      playSound("action");
      return;
    }
    if (
      location.pathname.startsWith("/testler/") &&
      /^[1-5a-e]$/i.test(event.key) &&
      !(target instanceof HTMLInputElement) &&
      !(target instanceof HTMLTextAreaElement) &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      playSound("action");
    }
  };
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
      <Box
        className="app-shell"
        onClickCapture={playActionFromClick}
        onKeyDownCapture={playActionFromKey}
      >
      {logged === null ? (
        <Load />
      ) : !logged ? (
        <Login onLogin={() => setLogged(true)} />
      ) : (
        <Ctx.Provider value={{ catalog, refresh, notify }}>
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
                  <Chip
                    size="small"
                    variant="outlined"
                    label={appVersion === "local" ? "Yerel sürüm" : `Canlı · ${appVersion}`}
                    title={`Derleme zamanı (UTC): ${appBuildTime}`}
                    sx={{ fontWeight: 650, maxWidth: { xs: 135, sm: "none" } }}
                  />
                  <Typography
                    variant="caption"
                    sx={{ display: { xs: "none", sm: "block" } }}
                  >
                    {date(new Date().toISOString())}
                  </Typography>
                  <IconButton
                    aria-label={
                      soundEnabled
                        ? "Ses efektlerini kapat"
                        : "Ses efektlerini aç"
                    }
                    title={
                      soundEnabled
                        ? "Ses efektlerini kapat"
                        : "Ses efektlerini aç"
                    }
                    onClick={() => {
                      const enabled = !soundEnabled;
                      localStorage.setItem("sound", enabled ? "on" : "off");
                      setSoundEnabled(enabled);
                    }}
                  >
                    {soundEnabled ? <VolumeUpOutlined /> : <VolumeOffOutlined />}
                  </IconButton>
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
                key={location.pathname}
                className="page-enter"
                sx={{ p: { xs: 2, sm: 3, lg: 4 }, maxWidth: 1600, mx: "auto" }}
              >
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/dersler" element={<Subjects />} />
                  <Route path="/materyaller" element={<MaterialLibrary />} />
                  <Route
                    path="/dersler/:id/pdfler"
                    element={<LegacySubjectMaterialsRedirect />}
                  />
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
            autoHideDuration={4200}
            onClose={() => setMessage(null)}
            anchorOrigin={{ vertical: "top", horizontal: "right" }}
            sx={{ mt: { xs: 1, sm: 2 }, mr: { xs: 1, sm: 2 } }}
          >
            {message ? (
              <Alert
                severity={message.severity}
                variant="filled"
                onClose={() => setMessage(null)}
                action={
                  <IconButton
                    size="small"
                    aria-label="Bildirimi kapat"
                    color="inherit"
                    onClick={() => setMessage(null)}
                  >
                    <Close fontSize="small" />
                  </IconButton>
                }
                sx={{
                  minWidth: { sm: 320 },
                  maxWidth: 460,
                  borderRadius: 3,
                  alignItems: "center",
                  boxShadow: "0 12px 36px #10263b30",
                }}
              >
                {message.text}
              </Alert>
            ) : undefined}
          </Snackbar>
        </Ctx.Provider>
      )}
      </Box>
    </ThemeProvider>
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
