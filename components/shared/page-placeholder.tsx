type PagePlaceholderProps = {
  title: string;
  description?: string;
};

export function PagePlaceholder({
  title,
  description = "This screen is scaffolded and will be wired next.",
}: PagePlaceholderProps) {
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
      <p className="max-w-xl text-sm text-ink-muted">{description}</p>
    </div>
  );
}
