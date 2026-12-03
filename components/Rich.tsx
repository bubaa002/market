/** Simple text the owner writes: blank line = paragraph, "## " = heading, "- " = list. Never raw HTML. */
export default function Rich({ text }: { text: string }) {
  return (
    <div className="space-y-5 text-lg leading-relaxed text-black/75">
      {text.replace(/\r/g, "").split(/\n{2,}/).map((block, i) => {
        const lines = block.split("\n").filter((l) => l.trim());
        const head = lines[0]?.startsWith("## ") ? lines.shift()!.slice(3) : null;
        const list = lines.length > 0 && lines.every((l) => l.startsWith("- "));
        return (
          <div key={i} className="space-y-2">
            {head && <h2 className="pt-4 font-display text-3xl uppercase text-ink">{head}</h2>}
            {list ? <ul className="list-disc space-y-1 pl-6">{lines.map((l, n) => <li key={n}>{l.slice(2)}</li>)}</ul> : lines.length > 0 && <p className="whitespace-pre-line">{lines.join("\n")}</p>}
          </div>
        );
      })}
    </div>
  );
}
