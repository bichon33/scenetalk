import { AccessCodeForm } from "@/components/access/AccessCodeForm";

export default function AccessPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-6">
      <div className="text-center">
        <h1 className="text-[1.1rem] font-semibold text-[var(--ink)]">Scenunion</h1>
        <p className="mt-1 text-[0.85rem] text-[var(--ink-dim)]">접근 코드를 입력해주세요</p>
      </div>
      <AccessCodeForm />
    </div>
  );
}
