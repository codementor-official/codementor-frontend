"use client";

import { hasRole } from "@codementor/auth";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { EyeIcon as Eye, EyeSlashIcon as EyeOff, LockKeyIcon as LockKeyhole, ShieldCheckIcon as ShieldCheck } from "@phosphor-icons/react/ssr";
import { Button, Input } from "@codementor/ui";
import { BrandLogo } from "@/components/brand-logo";

const CLIENT_URL = (process.env.NEXT_PUBLIC_CLIENT_URL ?? "http://localhost:3000").replace(/\/+$/, "");
import { useAdminAuth } from "./auth-provider";

export function LoginPage() {
  const router = useRouter();
  const { authenticated, initialized, signInWithPassword, user } = useAdminAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!initialized) return;

    if (authenticated) {
      router.replace(hasRole(user, "admin") ? "/dashboard" : "/unauthorized");
      return;
    }

  }, [authenticated, initialized, router, user]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      await signInWithPassword(email, password);
      router.replace("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Đăng nhập thất bại.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background p-5 sm:p-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 85% 15%, color-mix(in srgb, var(--foreground) 8%, transparent), transparent 32rem), radial-gradient(circle at 15% 90%, color-mix(in srgb, var(--primary) 8%, transparent), transparent 34rem)",
        }}
      />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl border bg-card shadow-xl lg:grid-cols-[1fr_1fr]">
        <div className="hidden min-h-[570px] flex-col justify-between bg-primary/5 p-10 lg:flex">
          <BrandLogo showName size={42} />
          <div>
            <div className="mb-7 flex size-16 items-center justify-center rounded-2xl border bg-muted text-foreground"><ShieldCheck className="size-8" aria-hidden="true" /></div>
            <h2 className="max-w-sm text-3xl font-bold tracking-tight">Không gian quản trị an toàn và tập trung.</h2>
            <p className="mt-4 max-w-sm text-sm leading-7 text-muted-foreground">Kiểm duyệt nội dung, theo dõi hệ thống và hỗ trợ cộng đồng học tập từ một nơi duy nhất.</p>
          </div>
          <p className="text-xs text-muted-foreground">Chỉ dành cho tài khoản đã được cấp quyền quản trị.</p>
        </div>
        <div className="flex min-h-[570px] flex-col justify-center p-7 sm:p-12">
          <div className="mb-9 lg:hidden"><BrandLogo showName size={42} /></div>
          <span className="mb-3 inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium text-primary"><LockKeyhole className="size-3.5" /> Cổng quản trị</span>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Chào mừng trở lại</h1>
          <p className="mt-2 text-sm text-muted-foreground">Đăng nhập bằng tài khoản CodeMentor được cấp quyền Admin.</p>
          <form className="mt-8 space-y-5" onSubmit={(event) => void submit(event)}>
            <div className="space-y-2"><label className="text-sm font-medium" htmlFor="admin-email">Email</label><Input id="admin-email" type="email" inputMode="email" autoComplete="username" autoFocus placeholder="codementor@gmail.com" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={pending} /></div>
            <div className="space-y-2"><label className="text-sm font-medium" htmlFor="admin-password">Mật khẩu</label><Input id="admin-password" autoComplete="current-password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} required disabled={pending} rightSlot={<button type="button" className="text-muted-foreground hover:text-foreground" aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>} /></div>
            <a className="-mt-2 block text-right text-xs font-medium text-primary hover:underline" href={`${CLIENT_URL}/forgot-password`}>Quên mật khẩu?</a>
            {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
            <Button className="w-full" type="submit" disabled={!initialized || pending}>{pending ? "Đang đăng nhập…" : "Đăng nhập quản trị"}</Button>
          </form>
          <p className="mt-8 text-center text-xs leading-5 text-muted-foreground">Phiên đăng nhập được bảo vệ; mật khẩu không được lưu trên trình duyệt.</p>
        </div>
      </div>
    </main>
  );
}
