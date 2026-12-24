import { AlertTriangle } from "lucide-react";

export function LoadError({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div
      role="alert"
      className="p-8 border border-destructive/30 bg-destructive/5 rounded-xl flex flex-col items-center gap-2 text-center"
    >
      <AlertTriangle size={20} className="text-destructive" />
      <p className="text-sm font-semibold text-destructive">{title}</p>
      <p className="text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed">
        {message}
      </p>
    </div>
  );
}
