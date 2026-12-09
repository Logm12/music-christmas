"use client";

import React, { useState } from "react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  REQUEST_STATUS_LABELS,
  apiClient,
  ApiClientError,
  formatVietnamDateTime,
  type AdminRequestDTO,
  type AdminTrackDTO,
  type RequestStatus,
} from "@/shared/contracts";

export function RequestsManager({
  initialRequests,
  initialTracks,
}: {
  initialRequests: AdminRequestDTO[];
  initialTracks: AdminTrackDTO[];
}) {
  const [statusFilter, setStatusFilter] = useState<RequestStatus>("pending");
  const [requests, setRequests] = useState<AdminRequestDTO[]>(initialRequests);
  const [tracks, setTracks] = useState<AdminTrackDTO[]>(initialTracks);
  const [selectedTargets, setSelectedTargets] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ tone: "error" | "ok"; text: string } | null>(null);

  const reloadAll = async (nextStatus = statusFilter) => {
    setBanner(null);
    try {
      const [reqPage, trackPage] = await Promise.all([
        apiClient.listAdminRequests({ status: nextStatus, page: 1, pageSize: 50 }),
        apiClient.listAdminTracks({ page: 1, pageSize: 100 }),
      ]);
      setRequests(reqPage.items);
      setTracks(trackPage.items);
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof ApiClientError ? err.message : "Không tải lại được danh sách.",
      });
    }
  };

  const handleDecision = async (
    req: AdminRequestDTO,
    action: "accept_existing" | "accept_new_draft" | "reject",
  ) => {
    setBusyId(req.id);
    setBanner(null);
    try {
      const targetTrackId = selectedTargets[req.id] ?? req.suggested_track_id ?? tracks[0]?.id;
      await apiClient.decideAdminRequest(req.id, {
        action,
        expected_revision: req.revision,
        target_track_id: action === "accept_existing" ? targetTrackId : null,
        draft_title: action === "accept_new_draft" ? req.title : undefined,
        draft_artist: action === "accept_new_draft" ? req.artist : undefined,
        internal_note: notes[req.id] ?? req.internal_note ?? null,
      });
      await reloadAll(statusFilter);
      setBanner({ tone: "ok", text: "Đã lưu quyết định và ghi audit." });
    } catch (err) {
      setBanner({
        tone: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Lỗi khi lưu quyết định. Vui lòng tải lại.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section aria-labelledby="admin-requests-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 id="admin-requests-heading" className="sp-serif text-[28px] font-normal">
            Yêu cầu từ khán giả
          </h1>
          <p className="text-[12px] text-[var(--sp-secondary)]">
            Tiếp nhận, ghép đúng bản thu hoặc tạo bản nháp mới. Cover/live/remix không tự gộp.
          </p>
        </div>

        <Button variant="soft" onClick={() => void reloadAll()}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Tải lại</span>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[var(--sp-line)] pb-3">
        {(["pending", "accepted", "rejected"] as const).map((status) => (
          <Button
            key={status}
            variant={statusFilter === status ? "primary" : "soft"}
            onClick={() => {
              setStatusFilter(status);
              void reloadAll(status);
            }}
          >
            {REQUEST_STATUS_LABELS[status]}
          </Button>
        ))}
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

      {requests.length === 0 ? (
        <p className="rounded-[10px] border border-[var(--sp-line)] bg-[var(--sp-muted)] p-5 text-[13px] text-[var(--sp-secondary)]">
          Chưa có yêu cầu nào ở trạng thái {REQUEST_STATUS_LABELS[statusFilter].toLowerCase()}.
        </p>
      ) : (
        <div className="space-y-3">
          {requests.map((req) => {
            const defaultTarget =
              selectedTargets[req.id] ?? req.suggested_track_id ?? req.track_id ?? tracks[0]?.id ?? "";
            return (
              <article
                key={req.id}
                className="rounded-[12px] border border-[var(--sp-line)] bg-[var(--sp-field)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone={req.status === "accepted" ? "accent" : "danger"}>
                    {REQUEST_STATUS_LABELS[req.status]} · rev {req.revision}
                  </Badge>
                  <span className="text-[11px] text-[var(--sp-secondary)]">
                    {formatVietnamDateTime(req.created_at)}
                  </span>
                </div>

                <h2 className="mt-2.5 break-words text-[16px] font-semibold text-[var(--sp-ink)]">
                  {req.title}
                </h2>
                <p className="text-[13px] text-[var(--sp-secondary)]">{req.artist}</p>

                <div className="mt-2 flex flex-wrap gap-3 text-[12px] text-[var(--sp-secondary)]">
                  {req.nickname ? <span>Biệt danh: {req.nickname}</span> : null}
                  {req.reference_url ? (
                    <a
                      href={req.reference_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--sp-ink)] underline"
                    >
                      <span>Mở link tham khảo</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`note-${req.id}`}
                      className="mb-1 block text-[11px] font-medium text-[var(--sp-secondary)]"
                    >
                      Ghi chú nội bộ (chỉ BTC)
                    </label>
                    <Input
                      id={`note-${req.id}`}
                      value={notes[req.id] ?? req.internal_note ?? ""}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="Ghi chú phiên bản / xử lý…"
                    />
                  </div>

                  {tracks.length > 0 ? (
                    <div>
                      <label
                        htmlFor={`target-${req.id}`}
                        className="mb-1 block text-[11px] font-medium text-[var(--sp-secondary)]"
                      >
                        Ghép vào bài hát có sẵn
                      </label>
                      <select
                        id={`target-${req.id}`}
                        value={defaultTarget}
                        onChange={(e) =>
                          setSelectedTargets((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        className="min-h-[44px] w-full rounded-[7px] border border-[var(--sp-line)] bg-[var(--sp-field)] px-3 py-2 text-[14px] text-[var(--sp-ink)]"
                      >
                        {tracks.map((track) => (
                          <option key={track.id} value={track.id}>
                            {track.title} — {track.artist} ({track.status})
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {tracks.length > 0 ? (
                    <Button
                      variant="primary"
                      disabled={busyId === req.id || !defaultTarget}
                      onClick={() => void handleDecision(req, "accept_existing")}
                    >
                      Tiếp nhận & ghép bài
                    </Button>
                  ) : null}
                  <Button
                    variant="soft"
                    disabled={busyId === req.id}
                    onClick={() => void handleDecision(req, "accept_new_draft")}
                  >
                    Tạo bản nháp mới
                  </Button>
                  <Button
                    variant="danger"
                    disabled={busyId === req.id}
                    onClick={() => void handleDecision(req, "reject")}
                  >
                    Từ chối
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
