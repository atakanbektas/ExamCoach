import {
  ChevronRight,
  Close,
  CreateNewFolderOutlined,
  DeleteOutline,
  DownloadOutlined,
  DriveFileMoveOutlined,
  EditOutlined,
  FolderOutlined,
  PictureAsPdfOutlined,
  OpenInNew,
  UploadFileOutlined,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  DialogContentText,
  IconButton,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { useEffect, useMemo, useState, type DragEvent } from "react";
import { useLocation } from "react-router-dom";
import { api, n } from "../api";
import { ActionDialog } from "../components/ActionDialog";
import { Empty, Load, PageTitle, useApp, useLoad } from "../components/common";

type Folder = {
  id: number;
  subjectId: number;
  subject: string;
  topicId: number | null;
  topic: string | null;
  parentFolderId: number | null;
  name: string;
  children: number;
  pdfCount: number;
};

type Material = {
  id: number;
  subjectId: number;
  subject: string;
  topicId: number | null;
  topic: string | null;
  folderId: number | null;
  folder: string | null;
  title: string;
  fileId: string;
  size: number;
};

type DraggedItem =
  | { kind: "folder"; id: number; subjectId: number }
  | { kind: "material"; id: number; subjectId: number };

export function MaterialLibrary() {
  const { catalog, notify } = useApp();
  const location = useLocation();
  const { data: folders, error: foldersError, reload: reloadFolders } =
    useLoad<Folder[]>("/materials/folders");
  const { data: materials, error: materialsError, reload: reloadMaterials } =
    useLoad<Material[]>("/materials");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [topicId, setTopicId] = useState<number | null>(null);
  const [folderId, setFolderId] = useState<number | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [folderDialog, setFolderDialog] = useState<any>(null);
  const [folderName, setFolderName] = useState("");
  const [formSubjectId, setFormSubjectId] = useState<number | "">("");
  const [formTopicId, setFormTopicId] = useState<number | "">("");
  const [moveMaterial, setMoveMaterial] = useState<Material | null>(null);
  const [previewMaterial, setPreviewMaterial] = useState<Material | null>(null);
  const [moveTo, setMoveTo] = useState<number | "">("");
  const [draggedItem, setDraggedItem] = useState<DraggedItem | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [renameMaterial, setRenameMaterial] = useState<Material | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<
    { kind: "folder" | "material"; id: number; title: string } | null
  >(null);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const requestedSubject = Number(params.get("subjectId")) || null;
    const requestedTopic = Number(params.get("topicId")) || null;
    setSubjectId(requestedSubject);
    setTopicId(requestedTopic);
    setFolderId(null);
  }, [location.search]);

  useEffect(() => {
    if (!topicId) return;
    const topic = catalog.topics.find((item) => item.id === topicId);
    if (topic) setSubjectId(topic.subjectId);
  }, [catalog.topics, topicId]);

  const selectedFolder = folders?.find((folder) => folder.id === folderId) ?? null;
  const selectedTopic = catalog.topics.find((topic) => topic.id === topicId) ?? null;
  const selectedSubject = catalog.subjects.find((subject) => subject.id === subjectId) ?? null;
  const childrenOf = (parentId: number | null, sid: number | null, tid: number | null) =>
    (folders ?? []).filter(
      (folder) =>
        folder.parentFolderId === parentId &&
        (!sid || folder.subjectId === sid) &&
        folder.topicId === tid,
    );

  const visibleFolders = useMemo(() => {
    if (!folders) return [];
    if (folderId !== null)
      return folders.filter((folder) => folder.parentFolderId === folderId);
    if (topicId !== null)
      return folders.filter(
        (folder) =>
          folder.parentFolderId === null && folder.topicId === topicId,
      );
    if (subjectId !== null)
      return folders.filter(
        (folder) =>
          folder.parentFolderId === null &&
          folder.subjectId === subjectId &&
          folder.topicId === null,
      );
    return folders.filter((folder) => folder.parentFolderId === null);
  }, [folderId, folders, subjectId, topicId]);

  const visibleMaterials = useMemo(() => {
    if (!materials) return [];
    let list = materials;
    if (folderId !== null) list = list.filter((item) => item.folderId === folderId);
    else if (topicId !== null)
      list = list.filter((item) => item.topicId === topicId && item.folderId === null);
    else if (subjectId !== null)
      list = list.filter(
        (item) =>
          item.subjectId === subjectId &&
          item.topicId === null &&
          item.folderId === null,
      );
    else list = list.filter((item) => item.folderId === null);
    if (search.trim()) {
      const needle = search.trim().toLocaleLowerCase("tr");
      list = list.filter((item) => item.title.toLocaleLowerCase("tr").includes(needle));
    }
    return list;
  }, [folderId, materials, search, subjectId, topicId]);

  if (!folders || !materials) return <Load error={foldersError || materialsError} />;

  const folderPath = (folder: Folder) => {
    const path = [folder.name];
    let parent = folders.find((item) => item.id === folder.parentFolderId);
    while (parent) {
      path.unshift(parent.name);
      parent = folders.find((item) => item.id === parent!.parentFolderId);
    }
    if (folder.topic) path.unshift(folder.topic);
    return path.join(" / ");
  };

  const openCreateFolder = () => {
    const subject = selectedFolder?.subjectId ?? selectedTopic?.subjectId ?? subjectId;
    const topic = selectedFolder?.topicId ?? selectedTopic?.id ?? null;
    setFolderName("");
    setFormSubjectId(subject ?? "");
    setFormTopicId(topic ?? "");
    setFolderDialog({
      mode: "create",
      parentFolderId: selectedFolder?.id ?? null,
      contextSubjectId: subject,
      contextTopicId: topic,
      parentName: selectedFolder ? folderPath(selectedFolder) : "",
    });
  };

  const saveFolder = async () => {
    if (!folderDialog) return;
    const name = folderName.trim();
    if (!name) return;
    setBusy(true);
    try {
      if (folderDialog.mode === "rename") {
        await api(`/materials/folders/${folderDialog.folder.id}`, { name }, "PUT");
      } else {
        const created = await api("/materials/folders", {
          subjectId: Number(formSubjectId),
          topicId: formTopicId === "" ? null : Number(formTopicId),
          parentFolderId: folderDialog.parentFolderId,
          name,
        });
        setSubjectId(Number(formSubjectId));
        setTopicId(formTopicId === "" ? null : Number(formTopicId));
        setFolderId(created.id);
      }
      await reloadFolders();
      setFolderDialog(null);
      notify(folderDialog.mode === "rename" ? "Klasör adı güncellendi." : "Klasör oluşturuldu.");
    } catch (error) {
      notify((error as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const targetFolder = selectedFolder;
    const targetTopicId = targetFolder?.topicId ?? selectedTopic?.id ?? null;
    const targetSubjectId = targetFolder?.subjectId ?? selectedTopic?.subjectId ?? subjectId;
    if (!targetSubjectId) {
      notify("PDF yüklemek için önce ders seç veya bir ders konusu aç.", "warning");
      return;
    }
    setBusy(true);
    const errors: string[] = [];
    let added = 0;
    for (const file of Array.from(files)) {
      try {
        if (file.size > 10 * 1024 * 1024) throw Error("Dosya en fazla 10 MB olabilir.");
        const form = new FormData();
        form.append("file", file);
        form.append("kind", "material");
        const stored = await api("/files", form);
        await api("/materials", {
          subjectId: targetSubjectId,
          topicId: targetTopicId,
          folderId: targetFolder?.id ?? null,
          storedFileId: stored.id,
          title: file.name.slice(0, 250),
        });
        added++;
      } catch (error) {
        errors.push(`${file.name}: ${(error as Error).message}`);
      }
    }
    await reloadMaterials();
    setBusy(false);
    if (errors.length) notify(`${added} PDF eklendi.\n${errors.join("\n")}`, "error");
    else notify(`${added} PDF klasöre eklendi.`);
  };

  const saveMaterialTitle = async (title: string) => {
    if (!renameMaterial) return;
    try {
      await api(`/materials/${renameMaterial.id}`, { title }, "PUT");
      await reloadMaterials();
      setRenameMaterial(null);
      notify("PDF adı güncellendi.");
    } catch (error) {
      notify((error as Error).message, "error");
    }
  };

  const saveMove = async () => {
    if (!moveMaterial) return;
    try {
      await api(
        `/materials/${moveMaterial.id}/folder`,
        { folderId: moveTo === "" ? null : Number(moveTo) },
        "PUT",
      );
      await reloadMaterials();
      setMoveMaterial(null);
      notify("PDF klasörü güncellendi.");
    } catch (error) {
      notify((error as Error).message, "error");
    }
  };

  const moveDraggedItem = async (
    event: DragEvent,
    target: { folderId: number | null; topicId: number | null; key: string },
  ) => {
    event.preventDefault();
    event.stopPropagation();
    setDropTarget(null);
    const item = draggedItem;
    setDraggedItem(null);
    if (!item || item.subjectId !== subjectId) return;
    try {
      setBusy(true);
      if (item.kind === "material") {
        await api(`/materials/${item.id}/folder`, {
          folderId: target.folderId,
          topicId: target.topicId,
        }, "PUT");
      } else {
        await api(`/materials/folders/${item.id}/location`, {
          parentFolderId: target.folderId,
          topicId: target.folderId === null ? target.topicId : null,
        }, "PUT");
      }
      await Promise.all([reloadFolders(), reloadMaterials()]);
      notify(item.kind === "folder" ? "Klasör ve içindekiler taşındı." : "PDF taşındı.");
    } catch (error) {
      notify((error as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const dropHandlers = (key: string) => ({
    onDragOver: (event: DragEvent) => {
      if (!draggedItem || draggedItem.subjectId !== subjectId) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      setDropTarget(key);
    },
    onDragLeave: () => setDropTarget((current) => current === key ? null : current),
  });

  const deleteTargetItem = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.kind === "folder") {
        await api(`/materials/folders/${deleteTarget.id}`, undefined, "DELETE");
        if (folderId === deleteTarget.id) setFolderId(null);
        await reloadFolders();
      } else {
        await api(`/materials/${deleteTarget.id}`, undefined, "DELETE");
        await reloadMaterials();
      }
      notify(deleteTarget.kind === "folder" ? "Klasör kaldırıldı." : "PDF kaydı kaldırıldı.");
    } catch (error) {
      notify((error as Error).message, "error");
    } finally {
      setDeleteTarget(null);
    }
  };

  const renderFolderTree = (folder: Folder, level: number): React.ReactNode => {
    const expanded = expandedFolders.has(folder.id);
    return (
      <Box key={folder.id}>
        <Button
          fullWidth
          draggable
          startIcon={<FolderOutlined />}
          endIcon={<ChevronRight sx={{ transform: expanded ? "rotate(90deg)" : "none" }} />}
          variant={folderId === folder.id ? "contained" : "text"}
          sx={{
            justifyContent: "flex-start",
            pl: 1.5 + level * 2,
            minWidth: 0,
            outline: dropTarget === `folder-${folder.id}` ? "2px dashed" : "none",
            outlineColor: "primary.main",
          }}
          {...dropHandlers(`folder-${folder.id}`)}
          onDragStart={(event) => {
            event.dataTransfer.effectAllowed = "move";
            setDraggedItem({ kind: "folder", id: folder.id, subjectId: folder.subjectId });
          }}
          onDragEnd={() => { setDraggedItem(null); setDropTarget(null); }}
          onDrop={(event) => void moveDraggedItem(event, { folderId: folder.id, topicId: null, key: `folder-${folder.id}` })}
          onClick={() => {
            setFolderId(folder.id);
            setSubjectId(folder.subjectId);
            setTopicId(folder.topicId);
            setExpandedFolders((current) => {
              const next = new Set(current);
              if (next.has(folder.id)) next.delete(folder.id);
              else next.add(folder.id);
              return next;
            });
          }}
        >
          <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {folder.name}
          </Box>
        </Button>
        {expanded && childrenOf(folder.id, folder.subjectId, folder.topicId).map((child) =>
          renderFolderTree(child, level + 1),
        )}
      </Box>
    );
  };

  const topics = catalog.topics.filter(
    (topic) => topic.subjectId === subjectId && topic.parentTopicId === null,
  );
  const uploadSubjectId = selectedFolder?.subjectId ?? selectedTopic?.subjectId ?? subjectId;
  const uploadDisabled = busy || !uploadSubjectId;
  const contextTitle = selectedFolder
    ? folderPath(selectedFolder)
    : selectedTopic
      ? `${selectedTopic.name} · Klasörsüz PDF’ler`
      : selectedSubject
        ? `${selectedSubject.name} · Ders geneli`
        : "Tüm klasörsüz PDF’ler";

  return (
    <>
      <PageTitle
        title="PDF Kütüphanesi"
        sub="Derslerine ve konularına klasörler aç; PDF’lerini tek ekrandan düzenle."
      />
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "290px minmax(0, 1fr)" }, gap: 2 }}>
        <Paper sx={{ p: 2, alignSelf: "start", maxHeight: { md: "calc(100vh - 130px)" }, overflow: "auto" }}>
          <TextField
            select
            fullWidth
            label="Ders seç"
            value={subjectId ?? ""}
            onChange={(event) => {
              setSubjectId(event.target.value ? Number(event.target.value) : null);
              setTopicId(null);
              setFolderId(null);
            }}
            sx={{ mb: 1.5 }}
          >
            <MenuItem value="">Tüm dersler</MenuItem>
            {catalog.subjects.map((subject) => (
              <MenuItem key={subject.id} value={subject.id}>{subject.name}</MenuItem>
            ))}
          </TextField>
          <Button
            fullWidth
            variant={!subjectId && !topicId && !folderId ? "contained" : "text"}
            sx={{ justifyContent: "flex-start", mb: 1 }}
            onClick={() => { setSubjectId(null); setTopicId(null); setFolderId(null); }}
          >
            Tüm klasörsüz PDF’ler
          </Button>
          {selectedSubject && (
            <>
              <Button
                fullWidth
                {...dropHandlers("subject-root")}
                variant={!topicId && !folderId ? "outlined" : "text"}
                startIcon={<FolderOutlined />}
                sx={{
                  justifyContent: "flex-start",
                  mb: 1,
                  outline: dropTarget === "subject-root" ? "2px dashed" : "none",
                  outlineColor: "primary.main",
                }}
                onDrop={(event) => void moveDraggedItem(event, { folderId: null, topicId: null, key: "subject-root" })}
                onClick={() => { setTopicId(null); setFolderId(null); }}
              >
                Ders geneli
              </Button>
              {childrenOf(null, subjectId, null).map((folder) => renderFolderTree(folder, 0))}
              <Typography variant="overline" color="text.secondary" display="block" mt={2}>
                KONULAR
              </Typography>
              {topics.map((topic) => (
                <Box key={topic.id}>
                  <Button
                    fullWidth
                    {...dropHandlers(`topic-${topic.id}`)}
                    startIcon={<FolderOutlined />}
                    variant={topicId === topic.id && !folderId ? "outlined" : "text"}
                    sx={{
                      justifyContent: "flex-start",
                      textAlign: "left",
                      outline: dropTarget === `topic-${topic.id}` ? "2px dashed" : "none",
                      outlineColor: "primary.main",
                    }}
                    onDrop={(event) => void moveDraggedItem(event, { folderId: null, topicId: topic.id, key: `topic-${topic.id}` })}
                    onClick={() => { setTopicId(topic.id); setFolderId(null); }}
                  >
                    <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {topic.name}
                    </Box>
                  </Button>
                  {topicId === topic.id && childrenOf(null, subjectId, topic.id).map((folder) => renderFolderTree(folder, 1))}
                </Box>
              ))}
            </>
          )}
          {!selectedSubject && subjectId !== null && <Alert severity="info">Ders yükleniyor…</Alert>}
          {!selectedSubject && subjectId === null && catalog.subjects.length > 0 && (
            <Typography variant="caption" color="text.secondary" display="block" mt={1}>
              Klasörleri görmek için önce bir ders seç.
            </Typography>
          )}
        </Paper>

        <Box sx={{ minWidth: 0 }}>
          <Paper sx={{ p: 2, mb: 2 }}>
            <Stack direction={{ xs: "column", sm: "row" }} gap={1.5} alignItems={{ sm: "center" }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography fontWeight={750} noWrap>{contextTitle}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {visibleMaterials.length} PDF · {visibleFolders.length} klasör
                </Typography>
              </Box>
              <TextField size="small" label="PDF ara" value={search} onChange={(e) => setSearch(e.target.value)} />
              <Button
                component="label"
                variant="contained"
                disabled={uploadDisabled}
                startIcon={<UploadFileOutlined />}
              >
                PDF yükle
                <input
                  hidden
                  type="file"
                  accept="application/pdf,.pdf"
                  multiple
                  onChange={(event) => {
                    void upload(event.target.files);
                    event.target.value = "";
                  }}
                />
              </Button>
              <Button startIcon={<CreateNewFolderOutlined />} onClick={openCreateFolder}>
                Klasör oluştur
              </Button>
            </Stack>
            {busy && <LinearProgress sx={{ mt: 1.5 }} />}
          </Paper>

          {!visibleFolders.length && !visibleMaterials.length ? (
            <Empty text="Bu konumda henüz klasör veya PDF yok. Klasör oluşturabilir ya da PDF yükleyebilirsin." />
          ) : (
            <>
            <Alert severity="info" sx={{ mb: 1.5 }}>
              PDF’yi veya klasörü tutup soldaki hedef klasöre, konuya ya da “Ders geneli”ne bırak.
            </Alert>
            <Box className="topic-grid">
              {visibleFolders.map((folder) => (
                <Paper
                  key={`folder-${folder.id}`}
                  draggable
                  {...dropHandlers(`card-folder-${folder.id}`)}
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move";
                    setDraggedItem({ kind: "folder", id: folder.id, subjectId: folder.subjectId });
                  }}
                  onDragEnd={() => { setDraggedItem(null); setDropTarget(null); }}
                  onDrop={(event) => void moveDraggedItem(event, { folderId: folder.id, topicId: null, key: `card-folder-${folder.id}` })}
                  sx={{
                    p: 2,
                    minWidth: 0,
                    cursor: "grab",
                    outline: dropTarget === `card-folder-${folder.id}` ? "2px dashed" : "none",
                    outlineColor: "primary.main",
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                    <FolderOutlined color="primary" fontSize="large" />
                    <Stack direction="row">
                      <Tooltip title="Klasörü yeniden adlandır">
                        <IconButton aria-label={`${folder.name} klasörünü yeniden adlandır`} onClick={() => { setFolderName(folder.name); setFolderDialog({ mode: "rename", folder }); }}>
                          <EditOutlined />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Boş klasörü kaldır">
                        <IconButton aria-label={`${folder.name} klasörünü kaldır`} onClick={() => setDeleteTarget({ kind: "folder", id: folder.id, title: folder.name })}>
                          <DeleteOutline />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Stack>
                  <Typography fontWeight={700} sx={{ overflowWrap: "anywhere", my: 1 }}>{folder.name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {folder.children} alt klasör · {folder.pdfCount} PDF
                  </Typography>
                  <Button fullWidth sx={{ mt: 1 }} endIcon={<ChevronRight />} onClick={() => { setFolderId(folder.id); setSubjectId(folder.subjectId); setTopicId(folder.topicId); }}>
                    Klasörü aç
                  </Button>
                </Paper>
              ))}
              {visibleMaterials.map((material) => (
                <Paper
                  key={`material-${material.id}`}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move";
                    setDraggedItem({ kind: "material", id: material.id, subjectId: material.subjectId });
                  }}
                  onDragEnd={() => { setDraggedItem(null); setDropTarget(null); }}
                  sx={{ p: 2, minWidth: 0, cursor: "grab" }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                    <PictureAsPdfOutlined color="error" fontSize="large" />
                    <Stack direction="row">
                      <Tooltip title="PDF’yi klasöre taşı">
                        <IconButton aria-label={`${material.title} dosyasını taşı`} onClick={() => { setMoveMaterial(material); setMoveTo(material.folderId ?? ""); }}>
                          <DriveFileMoveOutlined />
                        </IconButton>
                      </Tooltip>
                      <IconButton aria-label={`${material.title} adını düzenle`} onClick={() => setRenameMaterial(material)}>
                        <EditOutlined />
                      </IconButton>
                      <IconButton aria-label={`${material.title} kaydını kaldır`} onClick={() => setDeleteTarget({ kind: "material", id: material.id, title: material.title })}>
                        <DeleteOutline />
                      </IconButton>
                    </Stack>
                  </Stack>
                  <Typography fontWeight={700} sx={{ overflowWrap: "anywhere", my: 1 }}>{material.title}</Typography>
                  <Stack direction="row" gap={0.5} flexWrap="wrap">
                    <Chip size="small" label={material.subject} />
                    {material.topic && <Chip size="small" variant="outlined" label={material.topic} />}
                  </Stack>
                  <Typography variant="caption" color="text.secondary" display="block" mt={1}>
                    {n(material.size / 1024 / 1024, 2)} MB
                  </Typography>
                  <Button onClick={() => setPreviewMaterial(material)} endIcon={<OpenInNew />} sx={{ mt: 0.5 }}>
                    Önizle
                  </Button>
                </Paper>
              ))}
            </Box>
            </>
          )}
        </Box>
      </Box>

      <Dialog open={!!folderDialog} onClose={() => !busy && setFolderDialog(null)} fullWidth maxWidth="sm">
        <DialogTitle>{folderDialog?.mode === "rename" ? "Klasör adını değiştir" : "Yeni klasör oluştur"}</DialogTitle>
        <DialogContent>
          {folderDialog?.mode === "rename" ? (
            <TextField autoFocus fullWidth label="Klasör adı" value={folderName} onChange={(e) => setFolderName(e.target.value)} sx={{ mt: 1 }} />
          ) : (
            <Stack spacing={2} mt={1}>
              {folderDialog?.parentName && <Alert severity="info">Üst klasör: {folderDialog.parentName}</Alert>}
              {!folderDialog?.parentFolderId && (
                <>
                  <TextField select label="Ders" value={formSubjectId} onChange={(e) => { setFormSubjectId(Number(e.target.value)); setFormTopicId(""); }}>
                    {catalog.subjects.map((subject) => <MenuItem key={subject.id} value={subject.id}>{subject.name}</MenuItem>)}
                  </TextField>
                  <TextField select label="Konu (isteğe bağlı)" value={formTopicId} onChange={(e) => setFormTopicId(e.target.value ? Number(e.target.value) : "")}>
                    <MenuItem value="">Ders geneli</MenuItem>
                    {catalog.topics.filter((topic) => topic.subjectId === Number(formSubjectId)).map((topic) => <MenuItem key={topic.id} value={topic.id}>{topic.name}</MenuItem>)}
                  </TextField>
                </>
              )}
              <TextField autoFocus fullWidth label="Klasör adı" value={folderName} onChange={(e) => setFolderName(e.target.value)} inputProps={{ maxLength: 120 }} />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button disabled={busy} onClick={() => setFolderDialog(null)}>Vazgeç</Button>
          <Button variant="contained" disabled={busy || !folderName.trim() || folderDialog?.mode === "create" && !formSubjectId} onClick={() => void saveFolder()}>
            {folderDialog?.mode === "rename" ? "Kaydet" : "Klasör oluştur"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!moveMaterial} onClose={() => setMoveMaterial(null)} fullWidth maxWidth="sm">
        <DialogTitle>PDF’yi klasöre taşı</DialogTitle>
        <DialogContent>
          <Select fullWidth value={moveTo} onChange={(e) => setMoveTo(e.target.value as number | "")} sx={{ mt: 1 }}>
            <MenuItem value="">Klasörsüz bırak</MenuItem>
            {folders.filter((folder) => folder.subjectId === moveMaterial?.subjectId).map((folder) => (
              <MenuItem key={folder.id} value={folder.id}>{folderPath(folder)}</MenuItem>
            ))}
          </Select>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMoveMaterial(null)}>Vazgeç</Button>
          <Button variant="contained" onClick={() => void saveMove()}>Taşı</Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={!!previewMaterial}
        onClose={() => setPreviewMaterial(null)}
        fullWidth
        maxWidth="lg"
        PaperProps={{ sx: { height: "92vh" } }}
      >
        <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Box sx={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {previewMaterial?.title ?? "PDF önizleme"}
          </Box>
          {previewMaterial && (
            <Button
              component="a"
              href={`/api/files/${previewMaterial.fileId}`}
              download
              startIcon={<DownloadOutlined />}
            >
              PDF indir
            </Button>
          )}
          <IconButton aria-label="Önizlemeyi kapat" onClick={() => setPreviewMaterial(null)}>
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 0, overflow: "hidden" }}>
          {previewMaterial ? (
            <Box
              component="iframe"
              title={previewMaterial.title}
              src={`/api/files/${previewMaterial.fileId}/preview`}
              sx={{ display: "block", width: "100%", height: "100%", border: 0 }}
            />
          ) : (
            <DialogContentText>PDF seçilmedi.</DialogContentText>
          )}
        </DialogContent>
      </Dialog>

      <ActionDialog
        open={!!renameMaterial}
        title="PDF adını düzenle"
        message={renameMaterial?.title ?? ""}
        inputLabel="PDF başlığı"
        confirmLabel="Kaydet"
        onCancel={() => setRenameMaterial(null)}
        onConfirm={saveMaterialTitle}
      />
      <ActionDialog
        open={!!deleteTarget}
        title={deleteTarget?.kind === "folder" ? "Klasör kaldırılsın mı?" : "PDF kaydı kaldırılsın mı?"}
        message={deleteTarget?.kind === "folder"
          ? `${deleteTarget.title} klasörü yalnızca boşsa kaldırılabilir.`
          : `${deleteTarget?.title} listeden kaldırılacak. Dosya arşivinde korunur.`}
        confirmLabel={deleteTarget?.kind === "folder" ? "Klasörü kaldır" : "PDF kaydını kaldır"}
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={deleteTargetItem}
      />
    </>
  );
}
