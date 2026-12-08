import { cn } from "@/lib/utils";

/*
 * The auth form as one see-through glass card. Inside, every field is its own
 * soft tile; everything shares one edge, a 20px radius and a 6px gap, and the
 * card's 28px radius is 20 + its 8px padding so the corners nest.
 * Design: docs/superpowers/specs/2026-12-09-auth-pages-design.md
 */

export function FormCard({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("glass-thin grid gap-1.5 rounded-[28px] p-2", className)} {...props} />;
}

export const tileClass = cn(
  "block cursor-text rounded-[20px] bg-white/5 px-4 py-2.5 shadow-[inset_0_0_0_1px_#ffffff1a]",
  "transition-[background-color,box-shadow] duration-150 hover:bg-white/8",
  "focus-within:bg-[#fff7ec1a] focus-within:shadow-[inset_0_0_0_1px_#fff7ecb3,inset_0_1px_0_#ffffff66]",
  "data-invalid:shadow-[inset_0_0_0_1px_var(--destructive)]",
);

export const tileLabelClass =
  "mb-0.5 block text-[11px] leading-[14px] font-semibold tracking-[0.04em] text-foreground/80 uppercase";

export const tileInputClass =
  "block h-[22px] w-full min-w-0 bg-transparent text-[15px] leading-[22px] text-foreground outline-none placeholder:text-muted-foreground";

export function TileError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-[13px] leading-4 text-destructive">
      {message}
    </p>
  );
}

type FieldProps = React.ComponentProps<"input"> & { label: string; name: string; error?: string };

/** One field: the whole tile is its label, so clicking anywhere on it focuses the input. */
export function FieldTile({ label, name, error, ...props }: FieldProps) {
  const id = props.id ?? name;
  const errorId = `${id}-error`;
  return (
    <label htmlFor={id} className={tileClass} data-invalid={!!error || undefined}>
      <span className={tileLabelClass}>{label}</span>
      <input
        id={id}
        name={name}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? errorId : undefined}
        className={tileInputClass}
        {...props}
      />
      <TileError id={errorId} message={error} />
    </label>
  );
}

/** The card's main button: same radius as the tiles. */
export const submitClass = "mt-0.5 h-12 rounded-[20px] text-[15px]";
