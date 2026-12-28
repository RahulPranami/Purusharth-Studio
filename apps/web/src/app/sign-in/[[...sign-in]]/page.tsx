import { Suspense } from "react";
import { EditorialAuth } from "@/components/editorial-auth";

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" style={{ backgroundColor: "var(--ps-canvas)" }} />}>
      <EditorialAuth mode="sign-in" />
    </Suspense>
  );
}
