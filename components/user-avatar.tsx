import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { avatarTone, cn, initials } from "@/lib/utils";

export function UserAvatar({
  name,
  src,
  className,
  fallbackClassName,
}: {
  name: string;
  src?: string | null;
  className?: string;
  fallbackClassName?: string;
}) {
  return (
    <Avatar className={cn("h-8 w-8", className)}>
      {src ? <AvatarImage src={src} alt={name} /> : null}
      <AvatarFallback
        className={cn(
          "text-[10px] font-extrabold uppercase tracking-wide",
          avatarTone(name),
          fallbackClassName,
        )}
      >
        {initials(name) || "?"}
      </AvatarFallback>
    </Avatar>
  );
}

export function MemberStack({
  members,
  max = 4,
  className,
}: {
  members: { id: string; name: string; avatarUrl?: string | null }[];
  max?: number;
  className?: string;
}) {
  const visible = members.slice(0, max);
  const remaining = Math.max(members.length - visible.length, 0);
  return (
    <div className={cn("flex -space-x-2", className)}>
      {visible.map((member) => (
        <UserAvatar
          key={member.id}
          name={member.name}
          src={member.avatarUrl}
          className="h-7 w-7 ring-2 ring-card"
        />
      ))}
      {remaining > 0 && (
        <span className="grid h-7 w-7 place-items-center rounded-full bg-cream-200 text-[10px] font-bold text-forest-700 ring-2 ring-card">
          +{remaining}
        </span>
      )}
    </div>
  );
}
