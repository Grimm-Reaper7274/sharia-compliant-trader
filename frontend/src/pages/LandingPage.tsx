import {
  ArrowRight,
  BarChart3,
  BookmarkCheck,
  Calculator,
  ChevronRight,
  Landmark,
  LineChart,
  MoveUpRight,
  ScanSearch,
  ShieldCheck
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/common/Button";
import { Skeleton } from "@/components/common/Skeleton";
import { AnimatedBackdrop } from "@/components/layout/AnimatedBackdrop";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatPercent } from "@/lib/format";
import { loadLandingData } from "@/services/appService";

const features = [
  {
    icon: <ScanSearch className="h-5 w-5" />,
    title: "JSE halal screening",
    body: "Run South African issuer screens from JSE filings, SENS releases, and analyst notes."
  },
  {
    icon: <Landmark className="h-5 w-5" />,
    title: "Bank benchmark linking",
    body: "Keep South African bank references visible for funding, benchmarking, and account connectivity."
  },
  {
    icon: <MoveUpRight className="h-5 w-5" />,
    title: "Independent trading desk",
    body: "Stage self-directed JSE orders with linked cash routes or fully independent execution tickets."
  },
  {
    icon: <Calculator className="h-5 w-5" />,
    title: "Purification and watchlists",
    body: "Translate impure income into rand-denominated purification decisions and stay on top of SENS catalysts."
  }
];

const steps = [
  "Search a JSE-listed issuer or benchmark a South African bank.",
  "Attach local evidence from SENS releases, annual reports, and research notes.",
  "Review ratio thresholds, business activity flags, and purification impact in rand terms.",
  "Fund or stage a self-directed trade only after the screening result is defensible."
];

export function LandingPage() {
  const { data, loading } = useAsyncData(() => loadLandingData(), []);

  return (
    <div className="relative isolate min-h-screen bg-app-bg text-app-text">
      <AnimatedBackdrop intensity="vivid" />
      <header className="sticky top-0 z-30 border-b border-app-line/10 bg-app-bg/80 backdrop-blur-xl">
        <div className="page-frame flex items-center justify-between py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-app-brand">
              Sharia-Compliant Trader
            </p>
            <p className="mt-1 text-sm text-app-muted">
              South African halal screening, funding, and execution intelligence.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="hidden text-sm text-app-muted hover:text-app-text sm:block">
              Dashboard
            </Link>
            <Link to="/screening">
              <Button leadingIcon={<ScanSearch className="h-4 w-4" />}>Start Screening</Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden bg-hero-mesh">
          <div className="page-frame grid gap-10 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-28">
            <div>
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-app-brand/20 bg-app-brand/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-app-brand">
                <ShieldCheck className="h-4 w-4" />
                JSE-first Shariah intelligence
              </div>
              <h1 className="max-w-4xl font-display text-5xl font-semibold leading-[1.02] tracking-tight text-balance text-app-text md:text-6xl xl:text-7xl">
                Build a disciplined South African halal portfolio with a{" "}
                <span className="text-gradient">3D trading workspace built for the JSE.</span>
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-8 text-app-muted md:text-lg">
                Sharia-Compliant Trader combines JSE issuer screening, South African bank
                linking, independent trade staging, and purification analytics in one
                premium workspace built for deliberate halal investing.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/screening">
                  <Button
                    size="lg"
                    leadingIcon={<ScanSearch className="h-4 w-4" />}
                    trailingIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Start Screening
                  </Button>
                </Link>
                <Link to="/dashboard">
                  <Button
                    size="lg"
                    variant="secondary"
                    leadingIcon={<BarChart3 className="h-4 w-4" />}
                  >
                    View Dashboard
                  </Button>
                </Link>
              </div>
            </div>

            <div className="soft-panel depth-panel subtle-grid relative overflow-hidden p-6 md:p-8">
              <div className="rounded-[28px] border border-app-line/15 bg-app-bg/70 p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-app-muted">
                      South African market pulse
                    </p>
                    <p className="mt-2 font-display text-3xl font-semibold text-app-text">
                      Local, fundable, execution-ready
                    </p>
                  </div>
                  <div className="rounded-3xl border border-app-brand/20 bg-app-brand/12 px-4 py-2 text-app-brand">
                    {data?.bankLinks.filter((bankLink) => bankLink.status === "connected").length ?? 0}{" "}
                    linked banks
                  </div>
                </div>
                <div className="mt-8 grid gap-4 md:grid-cols-2">
                  {loading
                    ? Array.from({ length: 4 }).map((_, index) => (
                        <Skeleton key={index} className="h-28 rounded-3xl" />
                      ))
                    : (data?.macroIndicators ?? []).map((metric) => (
                        <div
                          key={metric.id}
                          className="rounded-3xl border border-app-line/15 bg-app-panel-alt/45 p-5"
                        >
                          <p className="text-sm text-app-muted">{metric.label}</p>
                          <p className="mt-3 font-display text-2xl font-semibold text-app-text">
                            {metric.value}
                          </p>
                          <p className="mt-2 text-xs uppercase tracking-[0.18em] text-app-muted">
                            {metric.source}
                          </p>
                        </div>
                      ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="page-frame py-8">
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {features.map((feature) => (
              <div key={feature.title} className="soft-panel p-6 transition hover:-translate-y-1">
                <div className="inline-flex rounded-2xl border border-app-brand/20 bg-app-brand/10 p-3 text-app-brand">
                  {feature.icon}
                </div>
                <h3 className="mt-5 font-display text-xl font-semibold text-app-text">
                  {feature.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-app-muted">{feature.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="page-frame py-10">
          <div className="section-shell">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-app-brand">
                How Screening Works
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold text-app-text">
                One workflow from raw issuer evidence to compliance conviction.
              </h2>
            </div>
            <div className="mt-10 grid gap-4 lg:grid-cols-4">
              {steps.map((step, index) => (
                <div
                  key={step}
                  className="rounded-[28px] border border-app-line/15 bg-app-panel-alt/40 p-5"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-app-brand text-sm font-semibold text-slate-950">
                    0{index + 1}
                  </div>
                  <p className="mt-5 text-sm leading-7 text-app-text">{step}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="page-frame py-10">
          <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
            <div className="section-shell">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-app-brand">
                Core Concepts
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold text-app-text">
                Screen local issuers without losing the South African context.
              </h2>
              <div className="mt-8 grid gap-4">
                {(data?.ruleset.notes ?? []).map((note) => (
                  <div
                    key={note}
                    className="rounded-3xl border border-app-line/15 bg-app-panel-alt/40 px-5 py-4"
                  >
                    <p className="text-sm leading-7 text-app-muted">{note}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="section-shell">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-app-brand">
                South African Access
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold text-app-text">
                Linked funding rails and deliberate execution flows.
              </h2>
              <div className="mt-8 space-y-4">
                {(data?.bankLinks ?? []).slice(0, 4).map((bankLink) => (
                  <div
                    key={bankLink.id}
                    className="rounded-3xl border border-app-line/15 bg-app-panel-alt/40 px-5 py-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-app-text">{bankLink.institution}</p>
                        <p className="mt-2 text-sm leading-6 text-app-muted">
                          {bankLink.description}
                        </p>
                      </div>
                      <span className="rounded-full border border-app-line/15 px-3 py-1 text-xs uppercase tracking-[0.18em] text-app-muted">
                        {bankLink.status.replace("_", " ")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-app-line/10">
        <div className="page-frame flex flex-col gap-6 py-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-display text-xl font-semibold text-app-text">
              Built for South Africans who want halal discipline and real trading workflow.
            </p>
            <p className="mt-2 text-sm text-app-muted">
              JSE screening, South African bank links, and clean backend integration points.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/dashboard" className="text-sm text-app-muted hover:text-app-text">
              Open dashboard
            </Link>
            <ChevronRight className="h-4 w-4 text-app-muted" />
            <Link to="/screening" className="text-sm text-app-muted hover:text-app-text">
              Run a screen
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
