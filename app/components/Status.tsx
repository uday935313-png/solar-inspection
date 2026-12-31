export type Level = "clean" | "dirty" | "repair" | "unknown";

const MARKS: Record<Level, { sign: string; colour: string }> = {
  clean: { sign: "✓", colour: "bg-clean text-black" },
  dirty: { sign: "!", colour: "bg-dirty text-black" },
  repair: { sign: "×", colour: "bg-repair text-white" },
  unknown: { sign: "?", colour: "bg-quiet text-black" },
};

/** A state is always shown as a sign and a word, never by colour alone. */
export default function Status({ level, text }: { level: Level; text: string }) {
  const mark = MARKS[level];
  return (
    <span className="inline-flex items-center gap-2 font-semibold">
      <span aria-hidden className={`grid size-5 shrink-0 place-items-center rounded-full text-xs font-bold ${mark.colour}`}>
        {mark.sign}
      </span>
      {text}
    </span>
  );
}
