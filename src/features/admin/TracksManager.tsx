"use client";

import React, { useRef, useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, Headphones, Plus, RefreshCw, Upload } from "lucide-react";
import * as tus from "tus-js-client";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import {
  AUDIO_ASSET_STATUS_LABELS,
  AUDIO_LIMITS,
  TRACK_STATUS_LABELS,
  apiClient,
  ApiClientError,
  formatDuration,
  type AdminTrackDTO,
  type PreviewPlaybackDTO,
} from "@/shared/contracts";

export function TracksManager({
  initialTracks,
}: {
  initialTracks: AdminTrackDTO[];
}) {
  const [tracks, setTracks] = useState<AdminTrackDTO[]>(initialTracks);
  const [newTitle, setNewTitle] = useState("");
  const [newArtist, setNewArtist] = useState("");
  const [newVersion, setNewVersion] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [previewInfo, setPreviewInfo] = useState<PreviewPlaybackDTO | null>(null);
  const [banner, setBanner] = useState<{ tone: "error" | "ok"; text: string } | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const reloadTracks = async () => {
    try {
      const res = await apiClient.listAdminTracks({ page: 1, pageSize: 100 });
      setTracks(res.items);
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof ApiClientError ? err.message : "Không tải được danh sách bài hát.",
      });
    }
  };

  const handleCreateDraft = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!newTitle.trim() || !newArtist.trim()) return;
    setBusyId("create");
    setBanner(null);
    try {
      await apiClient.createAdminTrack({
        title: newTitle.trim(),
        artist: newArtist.trim(),
        version_label: newVersion.trim() || null,
        sort_order: (tracks.length + 1) * 10,
      });
      setNewTitle("");
      setNewArtist("");
      setNewVersion("");
      await reloadTracks();
      setBanner({ tone: "ok", text: "Đã tạo bản nháp bài hát mới." });
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof ApiClientError ? err.message : "Không tạo được bản nháp.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveOrder = async (track: AdminTrackDTO, delta: number) => {
    setBusyId(track.id);
    setBanner(null);
    try {
      await apiClient.updateAdminTrack(track.id, {
        expected_revision: track.revision,
        sort_order: Math.max(0, track.sort_order + delta),
      });
      await reloadTracks();
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof ApiClientError ? err.message : "Lỗi cập nhật thứ tự.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleUploadMp3 = async (track: AdminTrackDTO, file: File) => {
    if (file.size === 0 || file.size > AUDIO_LIMITS.MAX_BYTES) {
      setBanner({
        tone: "error",
        text: "Tệp MP3 phải lớn hơn 0 byte và không vượt quá 20 MiB.",
      });
      return;
    }

    setBusyId(track.id);
    setBanner(null);
    setUploadProgress((prev) => ({ ...prev, [track.id]: 0 }));

    try {
      const intent = await apiClient.createUploadIntent(track.id, {
        file_name: file.name,
        declared_bytes: file.size,
        declared_mime: file.type || "audio/mpeg",
      });

      const supabase = createBrowserSupabaseClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
      }

      await new Promise<void>((resolve, reject) => {
        const upload = new tus.Upload(file, {
          endpoint: intent.tus_endpoint,
          retryDelays: [0, 1500, 3000],
          headers: {
            authorization: `Bearer ${session.access_token}`,
            "x-upsert": "false",
          },
          uploadDataDuringCreation: true,
          removeFingerprintOnSuccess: true,
          metadata: {
            bucketName: intent.bucket,
            objectName: intent.object_path,
            contentType: "audio/mpeg",
          },
          chunkSize: 6 * 1024 * 1024,
          onProgress(bytesUploaded, bytesTotal) {
            const pct = Math.round((bytesUploaded / Math.max(1, bytesTotal)) * 100);
            setUploadProgress((prev) => ({ ...prev, [track.id]: pct }));
          },
          onError(err) {
            reject(err);
          },
          onSuccess() {
            resolve();
          },
        });
        upload.start();
      });

      const checked = await apiClient.completeAssetCheck(intent.asset_id);
      await reloadTracks();
      if (checked.status === "awaiting_review") {
        setBanner({
          tone: "ok",
          text: `Đã kiểm tra kỹ thuật đạt (${formatDuration(checked.duration_seconds)}). Hãy nghe thử và xác nhận.`,
        });
      } else if (checked.status === "error") {
        setBanner({
          tone: "error",
          text: checked.error_reason ?? "Tệp MP3 không hợp lệ.",
        });
      }
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Tải tệp MP3 thất bại.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handlePreview = async (assetId: string) => {
    setBusyId(assetId);
    setBanner(null);
    try {
      const preview = await apiClient.getAdminAssetPreview(assetId);
      setPreviewInfo(preview);
      if (previewAudioRef.current) {
        previewAudioRef.current.src = preview.url;
        previewAudioRef.current.load();
      }
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof ApiClientError ? err.message : "Không tải được URL nghe thử.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmListen = async (assetId: string, contentHash: string) => {
    setBusyId(assetId);
    setBanner(null);
    try {
      await apiClient.confirmAssetListen(assetId, contentHash);
      await reloadTracks();
      setBanner({ tone: "ok", text: "Đã ghi nhận xác nhận nghe thử. Có thể chọn dùng tệp này." });
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof ApiClientError ? err.message : "Không xác nhận được nghe thử.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleActivateAsset = async (track: AdminTrackDTO, assetId: string) => {
    setBusyId(track.id);
    setBanner(null);
    try {
      await apiClient.activateTrackAsset(track.id, {
        asset_id: assetId,
        expected_revision: track.revision,
      });
      await reloadTracks();
      setBanner({ tone: "ok", text: "Đã chuyển tệp âm thanh đang dùng cho bài hát." });
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof ApiClientError ? err.message : "Không kích hoạt được tệp.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handlePublishToggle = async (track: AdminTrackDTO) => {
    setBusyId(track.id);
    setBanner(null);
    try {
      if (track.status === "published") {
        await apiClient.unpublishTrack(track.id, track.revision);
        setBanner({ tone: "ok", text: "Đã gỡ bài hát khỏi playlist công khai." });
      } else {
        await apiClient.publishTrack(track.id, track.revision);
        setBanner({ tone: "ok", text: "Đã đăng bài hát lên playlist công khai." });
      }
      await reloadTracks();
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof ApiClientError ? err.message : "Không thể thay đổi trạng thái đăng.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section aria-labelledby="admin-tracks-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 id="admin-tracks-heading" className="sp-serif text-[28px] font-normal">
            Bài hát & tệp âm thanh
          </h1>
          <p className="text-[12px] text-[var(--sp-secondary)]">
            Tải MP3 trực tiếp lên Storage riêng tư, nghe thử xác nhận, chọn dùng asset rồi đăng bài.
          </p>
        </div>

        <Button variant="soft" onClick={() => void reloadTracks()}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Tải lại</span>
        </Button>
      </div>

      {banner ? (
        <div
          role="status"
          className={`rounded-[8px] border px-3.5 py-2.5 text-[12px] ${
            banner.tone === "error"
              ? "border-[var(--sp-red)]/40 bg-[var(--sp-muted)] text-[var(--sp-red)]"
              : "border-[var(--sp-line)] bg-[var(--sp-muted)] text-[var(--sp-ink)]"
          }`}
        >
          {banner.text}
        </div>
      ) : null}

      {previewInfo ? (
        <div className="rounded-[12px] border border-[var(--sp-line)] bg-[var(--sp-muted)] p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-[var(--sp-ink)]">
              Trình nghe thử nội bộ BTC ({formatDuration(previewInfo.duration_seconds)})
            </span>
            <Button
              variant="primary"
              onClick={() =>
                void handleConfirmListen(previewInfo.asset_id, previewInfo.content_hash)
              }
              className="min-h-[38px] px-3 py-1.5 text-[12px]"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Xác nhận đã nghe đúng bản thu</span>
            </Button>
          </div>
          <audio ref={previewAudioRef} controls src={previewInfo.url} className="w-full" />
        </div>
      ) : null}

      <form
        onSubmit={(e) => void handleCreateDraft(e)}
        className="rounded-[12px] border border-[var(--sp-line)] bg-[var(--sp-field)] p-4"
      >
        <h2 className="mb-3 text-[14px] font-semibold">Tạo bản nháp bài hát mới</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field id="new-track-title" label="Tên bài hát" required>
            <Input
              id="new-track-title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              required
              placeholder="Tên bài chuẩn"
            />
          </Field>
          <Field id="new-track-artist" label="Nghệ sĩ" required>
            <Input
              id="new-track-artist"
              value={newArtist}
              onChange={(e) => setNewArtist(e.target.value)}
              required
              placeholder="Tên nghệ sĩ"
            />
          </Field>
          <Field id="new-track-version" label="Phiên bản" optionalLabel="Tùy chọn">
            <Input
              id="new-track-version"
              value={newVersion}
              onChange={(e) => setNewVersion(e.target.value)}
              placeholder="Acoustic / Live…"
            />
          </Field>
        </div>
        <div className="mt-3">
          <Button type="submit" disabled={busyId === "create"}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tạo bản nháp</span>
          </Button>
        </div>
      </form>

      <div className="space-y-3">
        {tracks.map((track) => {
          const active = track.active_asset;
          const latest = track.latest_asset;
          const hasPendingReplacement = Boolean(latest && latest.id !== track.active_asset_id);
          const pct = uploadProgress[track.id];

          const publishReady = Boolean(
            active && active.status === "ready" && track.active_asset_id === active.id,
          );

          return (
            <article
              key={track.id}
              className="rounded-[12px] border border-[var(--sp-line)] bg-[var(--sp-field)] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={track.status === "published" ? "accent" : "neutral"}>
                      {TRACK_STATUS_LABELS[track.status]}
                    </Badge>
                    <span className="text-[11px] text-[var(--sp-secondary)]">
                      {track.selection_count} lượt chọn · thứ tự {track.sort_order} · rev{" "}
                      {track.revision}
                    </span>
                  </div>
                  <h3 className="mt-2 text-[16px] font-semibold text-[var(--sp-ink)]">
                    {track.title}
                  </h3>
                  <p className="text-[13px] text-[var(--sp-secondary)]">
                    {track.artist}
                    {track.version_label ? ` · ${track.version_label}` : ""}
                  </p>
                </div>

                <div className="flex gap-1.5">
                  <Button
                    variant="soft"
                    aria-label={`Đưa ${track.title} lên trên`}
                    disabled={busyId === track.id}
                    onClick={() => void handleMoveOrder(track, -10)}
                    className="min-h-[40px] px-2.5"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="soft"
                    aria-label={`Đưa ${track.title} xuống dưới`}
                    disabled={busyId === track.id}
                    onClick={() => void handleMoveOrder(track, 10)}
                    className="min-h-[40px] px-2.5"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="mt-3 space-y-2 border-t border-[var(--sp-line)] pt-3 text-[12px]">
                <div>
                  <span className="font-semibold">Tệp đang phát: </span>
                  {active ? (
                    <span>
                      v{active.version_number} · {AUDIO_ASSET_STATUS_LABELS[active.status]} ·{" "}
                      {formatDuration(active.duration_seconds)}
                    </span>
                  ) : (
                    <span className="text-[var(--sp-secondary)]">Chưa chọn tệp</span>
                  )}
                </div>

                {hasPendingReplacement && latest ? (
                  <div className="rounded-[8px] bg-[var(--sp-muted)] p-2.5">
                    <div>
                      <span className="font-semibold">Bản mới v{latest.version_number}: </span>
                      <span>{AUDIO_ASSET_STATUS_LABELS[latest.status]}</span>
                      {latest.error_reason ? (
                        <span className="ml-2 text-[var(--sp-red)]">({latest.error_reason})</span>
                      ) : null}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(latest.status === "awaiting_review" || latest.status === "ready") && (
                        <Button
                          variant="soft"
                          onClick={() => void handlePreview(latest.id)}
                          className="min-h-[38px] px-3 py-1.5 text-[12px]"
                        >
                          <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Nghe thử v{latest.version_number}</span>
                        </Button>
                      )}
                      {latest.status === "ready" && (
                        <Button
                          variant="primary"
                          onClick={() => void handleActivateAsset(track, latest.id)}
                          className="min-h-[38px] px-3 py-1.5 text-[12px]"
                        >
                          Chọn dùng v{latest.version_number}
                        </Button>
                      )}
                    </div>
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <label className="sp-touch-target inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[8px] border border-[var(--sp-line)] bg-[var(--sp-muted)] px-3.5 py-2 text-[12px] font-semibold text-[var(--sp-ink)]">
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {pct !== undefined && busyId === track.id
                        ? `Đang tải ${pct}%…`
                        : "Tải tệp MP3"}
                    </span>
                    <input
                      type="file"
                      accept="audio/mpeg,.mp3"
                      className="sr-only"
                      disabled={busyId === track.id}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (file) void handleUploadMp3(track, file);
                      }}
                    />
                  </label>

                  <Button
                    variant={track.status === "published" ? "danger" : "primary"}
                    disabled={
                      busyId === track.id ||
                      (track.status === "draft" && !publishReady)
                    }
                    onClick={() => void handlePublishToggle(track)}
                  >
                    {track.status === "published" ? "Gỡ khỏi playlist" : "Đăng bài"}
                  </Button>

                  {track.status === "draft" && !publishReady ? (
                    <span className="text-[11px] text-[var(--sp-secondary)]">
                      Cần tải MP3 hợp lệ, nghe thử xác nhận và chọn dùng tệp trước khi đăng.
                    </span>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
