import { cn } from "@/lib/utils";

/** Google picture, or the first letter when there is none (or it fails to load). */
export function CustomerAvatar({
  user,
  className,
}: {
  user: { avatar_url?: string | null; full_name?: string | null; email: string };
  className?: string;
}) {
  const letter = (user.full_name || user.email).trim().charAt(0).toUpperCase();
  return (
    <span
      className={cn(
        "relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-brand/10 text-xs font-semibold text-brand",
        className,
      )}
    >
      {letter}
      {user.avatar_url && (
        // eslint-disable-next-line @next/next/no-img-element -- Google-hosted avatar; hides itself if it fails
        <img
          src={user.avatar_url}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 size-full object-cover"
          onError={(e) => (e.currentTarget.style.display = "none")}
        />
      )}
    </span>
  );
}
