import { login } from "@/app/actions/auth";
import { btnGold } from "@/components/ui";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { ROLE_LABEL } from "@/lib/domain";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/sample-data";

export function DemoSignIn({ next, compact = false }: { next?: string; compact?: boolean }) {
  if (!isDemoModeEnabled()) return null;
  const accounts = compact ? DEMO_ACCOUNTS.filter((account) => account.role !== "ADMIN") : DEMO_ACCOUNTS;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {accounts.map((account) => (
        <form key={account.email} action={login} className="rounded-2xl border border-forest-900/10 bg-cream/70 p-4">
          <input type="hidden" name="email" value={account.email} />
          <input type="hidden" name="password" value={DEMO_PASSWORD} />
          {next ? <input type="hidden" name="next" value={next} /> : null}
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">{ROLE_LABEL[account.role]}</p>
          <p className="mt-1 font-semibold text-forest-950">{account.name}</p>
          <p className="mt-1 text-sm text-muted">{account.blurb}</p>
          <button className={`${btnGold} mt-3`} type="submit">
            Continue
          </button>
        </form>
      ))}
    </div>
  );
}
