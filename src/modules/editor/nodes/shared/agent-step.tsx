export function AgentStep({ text }: { text: string }) {
  return (
    <span aria-live="polite">
      {text && (
        <span
          key={text}
          className="ml-3 shimmer font-medium shimmer-color-primary"
        >
          {text}…
        </span>
      )}
    </span>
  );
}
