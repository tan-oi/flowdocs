export function AgentStep({ text }: { text: string }) {
  return (
    <p aria-live="polite" className="mt-1 min-h-5 text-sm text-quiet">
      {text && (
        <span
          key={text}
          className="inline-block animate-in duration-300 ease-out fade-in slide-in-from-bottom-1"
        >
          {text}…
        </span>
      )}
    </p>
  );
}
