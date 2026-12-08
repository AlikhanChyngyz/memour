import { Alert, AlertDescription } from "@/components/ui/alert";

export function AuthHeading({ title }: { title: string }) {
  return <h1 className="font-heading mb-5 text-[30px] leading-tight font-bold tracking-[-0.04em]">{title}</h1>;
}

/** Errors that aren't about one field, announced when they appear. */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <Alert variant="destructive" className="mb-3">
      <AlertDescription className="text-destructive">{message}</AlertDescription>
    </Alert>
  );
}
