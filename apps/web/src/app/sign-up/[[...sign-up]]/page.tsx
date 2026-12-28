import { Suspense } from "react";
import { EditorialAuth } from "@/components/editorial-auth";

export default function SignUpPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" style={{ backgroundColor: "var(--ps-canvas)" }} />}>
      <EditorialAuth mode="sign-up" />
    </Suspense>
  );
}
