"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import SetNewPasswordModal from "@/components/pages/login/SetNewPasswordModal";
import { authService } from "@/api/services/authService";
import { showError, showSuccess } from "@/components/ui/toast";
import { getApiError } from "@/api/errorHandler";

const isValidTokenResponse = (response) =>
  response?.success &&
  (!response?.code || (response.code >= 200 && response.code < 300));

function InvalidLink() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-white p-6">
      <h1 className="text-xl font-semibold text-[var(--color-neutral-primary)]">
        Invalid or expired link
      </h1>
      <p className="text-[var(--color-neutral-secondary)] text-center max-w-md">
        This password reset link is invalid or has expired. Please request a
        new one from the login page.
      </p>
      <a
        href="/login"
        className="text-[var(--color-brand-default)] font-medium hover:underline"
      >
        Back to login
      </a>
    </div>
  );
}

function LoadingLink() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      Checking your reset link...
    </div>
  );
}

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email");
  const token = searchParams.get("token");

  const [status, setStatus] = useState(
    email && token ? "checking" : "invalid",
  );
  const [open, setOpen] = useState(false);
  const savingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function validateLink() {
      if (!email || !token) {
        setStatus("invalid");
        return;
      }

      setStatus("checking");
      try {
        // Validate the emailed token before showing the new-password form.
        const response = await authService.forgotPasswordVerifyOtp({
          email,
          otp: token,
        });

        if (cancelled) return;

        if (isValidTokenResponse(response)) {
          setStatus("valid");
          setOpen(true);
        } else {
          setStatus("invalid");
          showError(getApiError(response));
        }
      } catch (error) {
        if (cancelled) return;
        setStatus("invalid");
        showError(getApiError(error));
      }
    }

    validateLink();
    return () => {
      cancelled = true;
    };
  }, [email, token]);

  const handleSave = async (password) => {
    if (savingRef.current || !email || !token) return;
    savingRef.current = true;

    try {
      // Revalidate before resetting so a token that expired while the form was
      // open cannot be used.
      const revalidation = await authService.forgotPasswordVerifyOtp({
        email,
        otp: token,
      });

      if (!isValidTokenResponse(revalidation)) {
        setOpen(false);
        setStatus("invalid");
        showError(getApiError(revalidation));
        return;
      }

      const response = await authService.forgotPasswordConfirm({
        email,
        otp: token,
        password,
      });

      if (response?.success) {
        showSuccess("Password reset successfully!", "", true);
        setOpen(false);
        router.replace("/login");
        return;
      }

      showError(getApiError(response));
    } catch (error) {
      showError(getApiError(error));
    } finally {
      savingRef.current = false;
    }
  };

  if (status === "checking") return <LoadingLink />;
  if (status !== "valid") return <InvalidLink />;

  return (
    <SetNewPasswordModal
      open={open}
      onClose={() => router.replace("/login")}
      onSave={handleSave}
    />
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<LoadingLink />}>
      <ResetPasswordContent />
    </Suspense>
  );
}
