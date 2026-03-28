import { cn } from "@/lib/cn";

interface AnimatedBackdropProps {
  className?: string;
  intensity?: "subtle" | "vivid";
}

export function AnimatedBackdrop({
  className,
  intensity = "subtle"
}: AnimatedBackdropProps) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none fixed inset-0 -z-10 overflow-hidden",
        intensity === "vivid" ? "opacity-100" : "opacity-80",
        className
      )}
    >
      <div className="aurora-grid" />
      <div className="scene-orb scene-orb-a" />
      <div className="scene-orb scene-orb-b" />
      <div className="scene-orb scene-orb-c" />
      <div className="scene-beam scene-beam-a" />
      <div className="scene-beam scene-beam-b" />
    </div>
  );
}
