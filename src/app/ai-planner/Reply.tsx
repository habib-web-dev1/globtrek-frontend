import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";

function inline(text: string) {
  return text
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={i}>{part.slice(2, -2)}</strong>
      ) : (
        part
      ),
    );
}

export default function Reply({ text }: { text: string }) {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied");
      setTimeout(() => setStatus(""), 2200);
    } catch {
      setStatus("Select the text to copy it.");
    }
  }
  return (
    <div className="min-w-0">
      <div className="space-y-2 text-slate-700 leading-relaxed">
        {text.split(/\r?\n/).map((line, i) => {
          const value = line.trim();
          if (!value) return null;
          if (/^#{1,6}\s|^Day \d+\b/i.test(value))
            return (
              <h3 key={i} className="font-bold text-base text-slate-950 pt-2">
                {inline(value.replace(/^#+\s*/, ""))}
              </h3>
            );
          if (/^[-*•]\s/.test(value))
            return (
              <div key={i} className="flex gap-2">
                <span className="text-blue-600">•</span>
                <span>{inline(value.slice(2))}</span>
              </div>
            );
          return <p key={i}>{inline(value)}</p>;
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 text-xs font-bold text-slate-600">
        <button
          className="flex items-center gap-1.5 hover:text-blue-700 py-2"
          onClick={copy}
        >
          {status === "Copied" ? <Check size={15} /> : <Copy size={15} />}
          <span aria-live="polite">{status || "Copy"}</span>
        </button>
        <a
          className="flex items-center gap-1.5 hover:text-blue-700 py-2"
          href={"data:text/plain;charset=utf-8," + encodeURIComponent(text)}
          download="GlobeTrek-plan.txt"
        >
          <Download size={15} />
          Save as text
        </a>
      </div>
    </div>
  );
}
