"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import {
  EVENT_DEFAULTS,
  FIELD_LIMITS,
  PUBLIC_COPY,
  apiClient,
  ApiClientError,
  normalizeSearchText,
  submitRequestSchema,
  type PublicTrackDTO,
  type RequestReceiptDTO,
} from "@/shared/contracts";

const PENDING_STORAGE_KEY = "sp_pending_submission_v1";

interface PendingSubmission {
  idempotency_key: string;
  title: string;
  artist: string;
  reference_url: string;
  nickname: string;
  selected_track_id: string | null;
  unconfirmed: boolean;
}

function createEmptyPending(): PendingSubmission {
  const key =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : "00000000-0000-4000-8000-000000000000";
  return {
    idempotency_key: key,
    title: "",
    artist: "",
    reference_url: "",
    nickname: "",
    selected_track_id: null,
    unconfirmed: false,
  };
}

export function SubmitRequestForm({
  publishedTracks,
  acceptingRequests,
}: {
  publishedTracks: PublicTrackDTO[];
  acceptingRequests: boolean;
}) {
  const [draft, setDraft] = useState<PendingSubmission>(() => createEmptyPending());
  const [hydrated, setHydrated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formBannerError, setFormBannerError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    data: RequestReceiptDTO;
    title: string;
    artist: string;
  } | null>(null);

  // Restore any unconfirmed submission across reload (B3.3)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PENDING_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PendingSubmission;
        if (parsed && parsed.idempotency_key) {
          setDraft(parsed);
          if (parsed.unconfirmed) {
            setFormBannerError(PUBLIC_COPY.SUBMIT_NETWORK_ERROR);
          }
        }
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated || receipt) return;
    try {
      window.localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  }, [draft, hydrated, receipt]);

  const suggestions = useMemo(() => {
    const q = normalizeSearchText(draft.title);
    if (q.length < 2 || draft.selected_track_id) return [];
    return publishedTracks
      .filter((track) => normalizeSearchText(track.title).includes(q))
      .slice(0, 5);
  }, [draft.title, draft.selected_track_id, publishedTracks]);

  const startFreshChoice = () => {
    const fresh = createEmptyPending();
    setDraft(fresh);
    setFieldErrors({});
    setFormBannerError(null);
    setReceipt(null);
    try {
      window.localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore
    }
  };

  const executeSubmit = async (current: PendingSubmission) => {
    setFieldErrors({});
    setFormBannerError(null);

    const parsed = submitRequestSchema.safeParse({
      idempotency_key: current.idempotency_key,
      title: current.title,
      artist: current.artist,
      reference_url: current.reference_url || null,
      nickname: current.nickname || null,
      selected_track_id: current.selected_track_id,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "_root");
        if (!nextErrors[field]) nextErrors[field] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    // Lock pending state before network call so reload/retry uses identical key + payload
    const locked: PendingSubmission = { ...current, unconfirmed: true };
    setDraft(locked);
    try {
      window.localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(locked));
    } catch {
      // Ignore
    }

    setSubmitting(true);
    try {
      const confirmed = await apiClient.submitRequest(parsed.data);
      try {
        window.localStorage.removeItem(PENDING_STORAGE_KEY);
      } catch {
        // Ignore
      }
      setReceipt({
        data: confirmed,
        title: parsed.data.title,
        artist: parsed.data.artist,
      });
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.fieldErrors) {
          const nextErrors: Record<string, string> = {};
          for (const [key, messages] of Object.entries(err.fieldErrors)) {
            if (messages[0]) nextErrors[key] = messages[0];
          }
          setFieldErrors(nextErrors);
        }
        if (err.code === "IDEMPOTENCY_CONFLICT") {
          setFormBannerError(err.message);
        } else {
          setFormBannerError(err.message);
        }
      } else {
        setFormBannerError(PUBLIC_COPY.SUBMIT_NETWORK_ERROR);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <section aria-labelledby="sp-success-heading" className="px-6 py-8 text-center">
        <div
          aria-hidden="true"
          className="mx-auto mb-5 grid h-[70px] w-[70px] place-items-center rounded-full border border-[var(--sp-line)] bg-[var(--sp-muted)] text-[var(--sp-action)]"
        >
          <Check className="h-8 w-8" />
        </div>
        <p className="text-[10px] font-semibold tracking-[1.8px] text-[var(--sp-red)]">
          LỰA CHỌN CỦA BẠN
        </p>
        <h1
          id="sp-success-heading"
          className="sp-serif mt-2.5 text-[32px] font-normal leading-tight tracking-[-1px] text-[var(--sp-ink)] sm:text-[35px]"
        >
          Đã gửi
          <br />
          <em className="text-[var(--sp-red)]">một phần năm mình.</em>
        </h1>

        <div className="my-6 rounded-[8px] bg-[var(--sp-muted)] p-4">
          <span className="block text-[15px] font-semibold text-[var(--sp-ink)]">
            {receipt.title}
          </span>
          <small className="mt-1.5 block text-[12px] text-[var(--sp-secondary)]">
            {receipt.artist}
          </small>
        </div>

        <p className="mb-6 text-[13px] leading-relaxed text-[var(--sp-secondary)]">
          {PUBLIC_COPY.SUBMIT_SUCCESS}
        </p>

        <div className="space-y-2.5">
          <Link
            href="/"
            className="sp-touch-target inline-flex min-h-[45px] w-full items-center justify-center gap-2 rounded-[8px] bg-[var(--sp-action)] px-4 py-2.5 text-[13px] font-semibold text-[var(--sp-action-ink)]"
          >
            <span>Trở lại playlist</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Button variant="soft" fullWidth onClick={startFreshChoice}>
            Gửi thêm một lựa chọn khác
          </Button>
        </div>
      </section>
    );
  }

  const showClosedNotice = !acceptingRequests && !draft.unconfirmed;

  return (
    <section aria-labelledby="sp-form-heading" className="px-5 pb-6 sm:px-6">
      <Link
        href="/"
        className="sp-touch-target mb-4 inline-flex min-h-[40px] items-center gap-1.5 py-2 text-[12px] text-[var(--sp-secondary)] hover:text-[var(--sp-ink)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Về playlist</span>
      </Link>

      <p className="text-[10px] font-semibold tracking-[1.8px] text-[var(--sp-red)]">
        GÓP MỘT BÀI HÁT
      </p>
      <h1
        id="sp-form-heading"
        className="sp-serif mt-2.5 text-[32px] font-normal leading-tight tracking-[-1px] text-[var(--sp-ink)] sm:text-[35px]"
      >
        Năm của bạn,
        <br />
        <em className="text-[var(--sp-red)]">qua một bài hát.</em>
      </h1>
      <p className="mb-6 mt-3 text-[13px] leading-relaxed text-[var(--sp-secondary)]">
        {EVENT_DEFAULTS.QUESTION}
      </p>

      {showClosedNotice ? (
        <div
          role="status"
          className="rounded-[10px] border border-[var(--sp-line)] bg-[var(--sp-muted)] p-4 text-[13px] leading-relaxed text-[var(--sp-ink)]"
        >
          <p className="font-semibold">Cổng gửi bài hiện đang tạm đóng.</p>
          <p className="mt-1 text-[12px] text-[var(--sp-secondary)]">
            {PUBLIC_COPY.SUBMISSIONS_CLOSED}
          </p>
          <Link
            href="/"
            className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[var(--sp-action)] px-4 py-2 text-[12px] font-semibold text-[var(--sp-action-ink)]"
          >
            Nghe playlist
          </Link>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void executeSubmit(draft);
          }}
          className="space-y-4"
        >
          {formBannerError ? (
            <div
              role="alert"
              className="rounded-[8px] border border-[var(--sp-red)]/40 bg-[var(--sp-muted)] p-3 text-[12px] text-[var(--sp-red)]"
            >
              <p className="font-medium">{formBannerError}</p>
              {draft.unconfirmed ? (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <Button
                    variant="soft"
                    onClick={() => void executeSubmit(draft)}
                    disabled={submitting}
                    className="min-h-[40px] px-3 py-1.5 text-[12px]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Thử gửi lại</span>
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={startFreshChoice}
                    disabled={submitting}
                    className="min-h-[40px] px-2 py-1.5 text-[12px]"
                  >
                    Sửa thành lựa chọn mới
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}

          <Field
            id="sp-song-title"
            label="Tên bài hát"
            required
            error={fieldErrors.title}
          >
            <Input
              id="sp-song-title"
              name="title"
              maxLength={FIELD_LIMITS.TITLE_MAX}
              required
              autoComplete="off"
              placeholder="Bài hát bạn muốn góp"
              value={draft.title}
              readOnly={draft.unconfirmed}
              hasError={Boolean(fieldErrors.title)}
              aria-describedby={fieldErrors.title ? "sp-song-title-error" : undefined}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  title: event.target.value,
                  selected_track_id: null,
                }))
              }
            />
          </Field>

          {suggestions.length > 0 ? (
            <div className="rounded-[7px] bg-[var(--sp-muted)] p-2.5">
              <p className="mb-1.5 text-[11px] text-[var(--sp-secondary)]">
                Bài đã có trong playlist — đúng bài bạn muốn gửi?
              </p>
              <div className="space-y-1">
                {suggestions.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        title: track.title,
                        artist: track.artist,
                        selected_track_id: track.id,
                      }))
                    }
                    className="flex min-h-[40px] w-full items-center rounded px-2 py-1.5 text-left text-[12px] text-[var(--sp-ink)] hover:bg-[var(--sp-paper)]"
                  >
                    {track.title} · {track.artist}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <Field
            id="sp-song-artist"
            label="Nghệ sĩ / ca sĩ"
            required
            error={fieldErrors.artist}
          >
            <Input
              id="sp-song-artist"
              name="artist"
              maxLength={FIELD_LIMITS.ARTIST_MAX}
              required
              autoComplete="off"
              placeholder="Để BTC tìm đúng bài"
              value={draft.artist}
              readOnly={draft.unconfirmed}
              hasError={Boolean(fieldErrors.artist)}
              aria-describedby={fieldErrors.artist ? "sp-song-artist-error" : undefined}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  artist: event.target.value,
                  selected_track_id: null,
                }))
              }
            />
          </Field>

          <Field
            id="sp-song-link"
            label="Link tham khảo"
            optionalLabel="Không bắt buộc"
            error={fieldErrors.reference_url}
          >
            <Input
              id="sp-song-link"
              name="reference_url"
              type="url"
              inputMode="url"
              maxLength={FIELD_LIMITS.REFERENCE_URL_MAX}
              placeholder="https://…"
              value={draft.reference_url}
              readOnly={draft.unconfirmed}
              hasError={Boolean(fieldErrors.reference_url)}
              aria-describedby={
                fieldErrors.reference_url ? "sp-song-link-error" : undefined
              }
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  reference_url: event.target.value,
                }))
              }
            />
          </Field>

          <Field
            id="sp-song-nickname"
            label="Biệt danh"
            optionalLabel="Không bắt buộc"
            error={fieldErrors.nickname}
          >
            <Input
              id="sp-song-nickname"
              name="nickname"
              maxLength={FIELD_LIMITS.NICKNAME_MAX}
              autoComplete="off"
              placeholder="Bạn muốn được gọi là gì?"
              value={draft.nickname}
              readOnly={draft.unconfirmed}
              hasError={Boolean(fieldErrors.nickname)}
              aria-describedby={
                fieldErrors.nickname ? "sp-song-nickname-error" : undefined
              }
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  nickname: event.target.value,
                }))
              }
            />
          </Field>

          <p className="text-[11px] leading-relaxed text-[var(--sp-secondary)]">
            BTC sẽ kiểm tra và chuẩn bị âm thanh trước khi đưa bài lên playlist.
          </p>

          <Button type="submit" fullWidth disabled={submitting}>
            <span>{submitting ? "Đang gửi…" : "Gửi lựa chọn của tôi"}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>
      )}
    </section>
  );
}
