"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { MissingConfigError } from "@/lib/supabase/env";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg("Email hoặc mật khẩu không đúng, hoặc tài khoản chưa được cấp quyền.");
        return;
      }

      router.replace("/admin/yeu-cau");
      router.refresh();
    } catch (err) {
      if (err instanceof MissingConfigError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Không thể kết nối đăng nhập lúc này.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-md py-10">
      <div className="rounded-[18px] border border-[var(--sp-line)] bg-[var(--sp-paper-elevated)] p-6 shadow-sm sm:p-8">
        <p className="text-[10px] font-semibold tracking-[1.8px] text-[var(--sp-red)]">
          KHÔNG GIAN BAN TỔ CHỨC
        </p>
        <h1 className="sp-serif mt-2 text-[32px] font-normal leading-tight text-[var(--sp-ink)]">
          Đăng nhập <em className="text-[var(--sp-red)]">BTC.</em>
        </h1>
        <p className="mt-2 text-[13px] text-[var(--sp-secondary)]">
          Chỉ tài khoản quản trị được cấp trước mới có quyền tiếp nhận và đăng bài.
        </p>

        <form onSubmit={(e) => void handleLogin(e)} className="mt-6 space-y-4">
          {errorMsg ? (
            <div
              role="alert"
              className="rounded-[8px] border border-[var(--sp-red)]/40 bg-[var(--sp-muted)] px-3 py-2.5 text-[12px] text-[var(--sp-red)]"
            >
              {errorMsg}
            </div>
          ) : null}

          <Field id="admin-email" label="Email BTC" required>
            <Input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="btc@example.com"
            />
          </Field>

          <Field id="admin-password" label="Mật khẩu" required>
            <Input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>

          <Button type="submit" fullWidth disabled={submitting}>
            <LockKeyhole className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? "Đang xác thực…" : "Đăng nhập"}</span>
          </Button>
        </form>
      </div>
    </main>
  );
}
