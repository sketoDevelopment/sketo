"use client";

import ActionSpinner from "../../../ActionSpinner";
import { useStaffFeedback } from "../../../StaffFeedback";
import Image from "next/image";
import { useEffect, useRef, useState, useTransition } from "react";
import type { ProductType } from "@/lib/db/schema";
import { deleteProductMedia, uploadProductMedia, updateProductMediaOrder } from "./actions";
import { type EditorActionState } from "./action-state";
import { useEditorVersion } from "./EditorVersionContext";
import { MAX_UPLOAD_FILES, validateImageFile } from "@/lib/supabase/media-validation";
import styles from "./page.module.css";
import AnimatedDetails from "./AnimatedDetails";
import MediaCleanupNotice from "./MediaCleanupNotice";

type MediaItem = {
  id: string;
  url: string;
};

type EditorMediaManagerProps = {
  kind: ProductType;
  slug: string;
  items: MediaItem[];
  title: string;
};

export default function EditorMediaManager({
  kind,
  slug,
  items,
  title,
}: EditorMediaManagerProps) {
  const singlePhoto = kind === "coffee";
  const { version, setVersion } = useEditorVersion();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [queued, setQueued] = useState<Array<{ file: File; url: string }>>([]);
  const queuedRef = useRef<Array<{ file: File; url: string }>>([]);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectionError, setSelectionError] = useState("");
  useEffect(() => () => { queuedRef.current.forEach((item) => URL.revokeObjectURL(item.url)); }, []);
  function replaceQueue(next: Array<{ file: File; url: string }>) {
    queuedRef.current.filter((item) => !next.includes(item)).forEach((item) => URL.revokeObjectURL(item.url));
    queuedRef.current = next;
    setQueued(next);
  }
  function stageFiles(files: FileList | null) {
    if (!files?.length || isPending) return;
    const selected = Array.from(files);
    if (singlePhoto) {
      if (selected.length !== 1) { setSelectionError("Для кофе выберите одно изображение."); return; }
      setSelectionError("");
      handleUpload(selected);
      return;
    }
    if (selected.length + queued.length > MAX_UPLOAD_FILES) { setSelectionError("Выберите не более 10 изображений за раз."); return; }
    for (const file of selected) {
      const error = validateImageFile(file);
      if (error) { setSelectionError(`${file.name}: ${error}`); return; }
    }
    setSelectionError("");
    replaceQueue([...queued, ...selected.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
    if (inputRef.current) inputRef.current.value = "";
  }
  const [taskLabel, setTaskLabel] = useState("");
  const [activeImageId, setActiveImageId] = useState<string | null>(null);
  const [cleanupRevision, setCleanupRevision] = useState(0);
  const [failedFiles, setFailedFiles] = useState<File[]>([]);
  const { notify, runTask } = useStaffFeedback();
  const [isPending, startTransition] = useTransition();

  function startMediaTask(label: string, work: (progress: (label: string) => void) => Promise<void>) {
    setTaskLabel(label);
    startTransition(() => runTask(label, async (progress) => {
      try { await work((value) => { setTaskLabel(value); progress(value); }); }
      finally { setActiveImageId(null); setCleanupRevision((value) => value + 1); }
    }));
  }

  function openFilePicker() {
    if (isPending) {
      return;
    }

    inputRef.current?.click();
  }

  function handleUpload(files: FileList | File[] | null) {
    if (!files?.length || isPending) return;
    const selected = Array.from(files);
    if (singlePhoto && selected.length !== 1) {
      setSelectionError("Для кофе выберите одно изображение.");
      return;
    }
    if (selected.length > MAX_UPLOAD_FILES) {
      setSelectionError("Выберите не более 10 изображений за раз.");
      return;
    }
    for (const file of selected) {
      const error = validateImageFile(file);
      if (error) { setSelectionError(`${file.name}: ${error}`); return; }
    }
    startMediaTask(singlePhoto ? "Загружаем фото…" : "Загружаем изображения…", async (reportProgress) => {
      const failed: File[] = [];
      const errors: string[] = [];
      let completed = 0;
      let currentVersion = version;
      for (const [index, file] of selected.entries()) {
        reportProgress(`Загрузка ${index + 1} из ${selected.length}: ${file.name}`);
        const payload = new FormData();
        payload.set("kind", kind);
        payload.set("slug", slug);
        payload.set("files", file);
        payload.set("version", currentVersion);
        try {
          const result = await uploadProductMedia(payload);
          if (result.status === "success") {
            completed++;
            if (result.version) { currentVersion = result.version; setVersion(result.version); }
          }
          else { failed.push(file); errors.push(`${file.name}: ${result.message}`); }
        } catch { failed.push(file); errors.push(`${file.name}: ошибка соединения`); }
      }
      setFailedFiles(failed);
      notify({ status: failed.length ? "error" : "success", message: `Загружено: ${completed}. Не удалось: ${failed.length}.${failed.length ? " Можно повторить только неудачные загрузки." : ""} ${errors.join("; ")}` });
      if (inputRef.current) inputRef.current.value = "";
    });
  }

  function handleDelete(imageId: string) {
    if (isPending) return;
    setActiveImageId(imageId);
    const payload = new FormData();
    payload.set("kind", kind);
    payload.set("slug", slug);
    payload.set("imageId", imageId);
    payload.set("version", version);

    startMediaTask("Удаляем изображение…", async () => {
      let result: EditorActionState;
      try { result = await deleteProductMedia(payload); }
      catch { result = { status: "error", message: "Не удалось удалить изображение. Повторите попытку." }; }
      notify(result);

      if (result.status === "success") {
        if (result.version) setVersion(result.version);
      }
    });
  }

  function moveImage(from: number, to: number) {
    if (isPending || to < 0 || to >= items.length || from === to) return;
    setActiveImageId(items[from].id);
    const ordered = [...items];
    const [image] = ordered.splice(from, 1);
    ordered.splice(to, 0, image);
    const payload = new FormData();
    payload.set("kind", kind); payload.set("slug", slug); payload.set("version", version);
    ordered.forEach((item) => payload.append("imageIds", item.id));
    startMediaTask("Сохраняем порядок изображений…", async () => {
      try {
        const result = await updateProductMediaOrder(payload);
        notify(result);
        if (result.status === "success") {
          if (result.version) setVersion(result.version);
        }
      } catch { notify({ status: "error", message: "Нет соединения. Повторите изменение порядка." }); }
    });
  }

  return (
    <AnimatedDetails open title="Фотографии" className={`${styles.sectionBlock} ${styles.collapsible}`}>
      <div className={styles.mediaContent} aria-busy={isPending}>
      {isPending && <p className={styles.mediaProgress} role="status"><ActionSpinner />{taskLabel}</p>}
      <div className={styles.sectionTopline}>
        <span className={styles.sectionLabel}>Медиа</span>
        <span className={styles.sidebarValue}>
          {singlePhoto ? (items.length ? "Фото загружено" : "Нет изображения") : `${items.length} ${items.length === 1 ? "изображение" : "изображений"}`}
        </span>
      </div>

      {singlePhoto
        ? <p>Загрузите одно главное фото товара. Новое изображение автоматически заменит текущее.</p>
        : <p>Перетащите фото на нужную позицию — порядок сохранится автоматически. Первое фото станет главным.</p>}
      <p>{singlePhoto ? "JPEG, PNG или WebP · до 5 МБ и 25 Мп." : "JPEG, PNG или WebP · до 5 МБ и 25 Мп на файл · до 10 файлов за выбор."}</p>
      {failedFiles.length > 0 && <button type="button" className={styles.secondaryAction} disabled={isPending} onClick={() => handleUpload(failedFiles)}>Повторить неудачные загрузки ({failedFiles.length})</button>}
      <MediaCleanupNotice revision={cleanupRevision} disabled={isPending} />
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={!singlePhoto}
        className={styles.mediaInput}
        onChange={(event) => stageFiles(event.target.files)}
      />

      {selectionError && <p className={styles.fieldError} role="alert">{selectionError}</p>}
      {!singlePhoto && queued.length > 0 && <div className={styles.pendingPhotos}>
        <p>Готовы к загрузке: {queued.length}. Фотографии ещё не сохранены.</p>
        <div className={styles.mediaManagerGrid}>{queued.map((item) => <article key={item.url} className={styles.mediaItemCard}>
          <div className={styles.mediaManagerFrame}><Image src={item.url} alt={item.file.name} fill unoptimized sizes="240px" className={styles.mediaImage} /></div>
          <div className={styles.mediaItemToolbar}><span className={styles.mediaItemMeta}>{item.file.name}</span><button type="button" className={styles.mediaRemoveButton} disabled={isPending} aria-label={`Убрать ${item.file.name}`} onClick={() => replaceQueue(queued.filter((entry) => entry !== item))}>×</button></div>
        </article>)}</div>
        <button type="button" className={styles.primaryAction} disabled={isPending} onClick={() => { handleUpload(queued.map((item) => item.file)); replaceQueue([]); }}>Загрузить ({queued.length})</button>
        <button type="button" className={styles.secondaryAction} disabled={isPending} onClick={() => replaceQueue([])}>Отменить выбор</button>
      </div>}
      <div className={`${styles.mediaManagerGrid} ${singlePhoto ? styles.singleMediaManager : ""}`}>
        <button
          type="button"
          className={`${styles.mediaAddCard} ${dragActive ? styles.dropActive : ""}`}
          onDragOver={(event) => { event.preventDefault(); if (!isPending) setDragActive(true); }}
          onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragActive(false); }}
          onDrop={(event) => { event.preventDefault(); setDragActive(false); stageFiles(event.dataTransfer.files); }}
          onClick={openFilePicker}
          disabled={isPending}
        >
          <span className={styles.mediaAddIcon}>{isPending ? <ActionSpinner /> : "+"}</span>
          <span className={styles.mediaAddTitle}>{isPending ? "Дождитесь завершения…" : singlePhoto ? <>{items.length ? "Заменить фото" : "Загрузить фото"}<br />или перетащить сюда</> : <>Перетащите файлы сюда<br />или выберите изображения</>}</span>
        </button>

        {(singlePhoto ? items.slice(0, 1) : items).map((item, index) => (
          <article key={item.id}
            className={`${styles.mediaItemCard} ${draggedId === item.id ? styles.mediaDragging : ""} ${dropTarget === item.id ? styles.mediaDropTarget : ""}`}
            draggable={!singlePhoto && !isPending && items.length > 1}
            onDragStart={(event) => {
              if (isPending) { event.preventDefault(); return; }
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("application/x-sketo-photo", item.id);
              setDraggedId(item.id);
            }}
            onDragOver={(event) => {
              if (!draggedId || isPending || draggedId === item.id) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              setDropTarget(item.id);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropTarget(null);
            }}
            onDrop={(event) => {
              event.preventDefault();
              const id = event.dataTransfer.getData("application/x-sketo-photo");
              const from = items.findIndex((entry) => entry.id === id);
              setDraggedId(null); setDropTarget(null);
              if (from >= 0 && id === draggedId) moveImage(from, index);
            }}
            onDragEnd={() => { setDraggedId(null); setDropTarget(null); }}
          >
            <div className={styles.mediaManagerFrame}>
              {isPending && activeImageId === item.id && <div className={styles.mediaBusyOverlay}><ActionSpinner /><span>{taskLabel}</span></div>}
              {index === 0 && <span className={styles.primaryBadge}>{singlePhoto ? "Фото товара" : "★ Главное фото"}</span>}
              <Image
                src={item.url}
                draggable={false}
                alt={`${title} ${index + 1}`}
                fill
                sizes="(max-width: 900px) 100vw, 16rem"
                className={styles.mediaImage}
              />
            </div>

            {!singlePhoto && <div className={styles.mediaItemToolbar}>
              <span className={styles.mediaItemMeta}>
                {index === 0 ? "Главное изображение" : `Кадр ${index + 1}`}
              </span>
              <button type="button" className={styles.mediaRemoveButton} disabled={isPending || index === 0} onClick={() => moveImage(index, 0)} aria-label="Сделать главным изображением" title="Сделать главным">★</button>
              <button type="button" className={styles.mediaRemoveButton} disabled={isPending || index === 0} onClick={() => moveImage(index, index - 1)} aria-label="Переместить изображение раньше" title="Переместить раньше">←</button>
              <button type="button" className={styles.mediaRemoveButton} disabled={isPending || index === items.length - 1} onClick={() => moveImage(index, index + 1)} aria-label="Переместить изображение позже" title="Переместить позже">→</button>
              <button
                type="button"
                className={styles.mediaRemoveButton}
                onClick={() => handleDelete(item.id)}
                disabled={isPending || items.length <= 1}
                aria-label="Удалить изображение"
                title="Удалить изображение"
              >
                ×
              </button>
            </div>}
          </article>
        ))}
      </div>
      </div>
    </AnimatedDetails>
  );
}
