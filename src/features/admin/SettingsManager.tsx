"use client";

import React, { useState } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import {
  apiClient,
  ApiClientError,
  type AdminEventSettingsDTO,
} from "@/shared/contracts";

export function SettingsManager({
  initialSettings,
}: {
  initialSettings: AdminEventSettingsDTO;
}) {
  const [settings, setSettings] = useState<AdminEventSettingsDTO>(initialSettings);
  const [title, setTitle] = useState(initialSettings.title);
  const [introText, setIntroText] = useState(initialSettings.intro_text);
  const [acceptingRequests, setAcceptingRequests] = useState(initialSettings.accepting_requests);
  const [playlistEnabled, setPlaylistEnabled] = useState(initialSettings.playlist_enabled);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ tone: "error" | "ok"; text: string } | null>(null);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setBanner(null);

    try {
      const updated = await apiClient.updateAdminEventSettings({
        expected_revision: settings.revision,
        title: title.trim(),
        intro_text: introText.trim(),
        accepting_requests: acceptingRequests,
        playlist_enabled: playlistEnabled,
      });
      setSettings(updated);
      setTitle(updated.title);
      setIntroText(updated.intro_text);
      setAcceptingRequests(updated.accepting_requests);
      setPlaylistEnabled(updated.playlist_enabled);
      setBanner({ tone: "ok", text: "Đã lưu cài đặt sự kiện." });
    } catch (err) {
      setBanner({
        tone: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Không lưu được cài đặt. Nội dung đang sửa vẫn được giữ nguyên.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="admin-settings-heading" className="max-w-xl space-y-5">
      <div>
        <h1 id="admin-settings-heading" className="sp-serif text-[28px] font-normal">
          Cài đặt sự kiện
        </h1>
        <p className="text-[12px] text-[var(--sp-secondary)]">
          Cờ nhận bài và bật playlist là hai công tắc độc lập (rev {settings.revision}).
        </p>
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

      <form
        onSubmit={(e) => void handleSave(e)}
        className="space-y-4 rounded-[12px] border border-[var(--sp-line)] bg-[var(--sp-field)] p-5"
      >
        <Field id="event-title" label="Tên chương trình" required>
          <Input
            id="event-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </Field>

        <Field id="event-intro" label="Lời giới thiệu" required>
          <textarea
            id="event-intro"
            rows={3}
            value={introText}
            onChange={(e) => setIntroText(e.target.value)}
            required
            className="w-full rounded-[7px] border border-[var(--sp-line)] bg-[var(--sp-field)] px-3 py-2.5 text-[15px] text-[var(--sp-ink)]"
          />
        </Field>

        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-[8px] bg-[var(--sp-muted)] px-3.5 py-2.5 text-[13px] font-medium">
          <input
            type="checkbox"
            checked={acceptingRequests}
            onChange={(e) => setAcceptingRequests(e.target.checked)}
            className="h-4 w-4 accent-[var(--sp-action)]"
          />
          <span>Mở cổng nhận bài hát mới (/gui-bai)</span>
        </label>

        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-[8px] bg-[var(--sp-muted)] px-3.5 py-2.5 text-[13px] font-medium">
          <input
            type="checkbox"
            checked={playlistEnabled}
            onChange={(e) => setPlaylistEnabled(e.target.checked)}
            className="h-4 w-4 accent-[var(--sp-action)]"
          />
          <span>Bật playlist công khai & cấp URL phát (/)</span>
        </label>

        <Button type="submit" disabled={saving}>
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? "Đang lưu…" : "Lưu cài đặt"}</span>
        </Button>
      </form>
    </section>
  );
}
