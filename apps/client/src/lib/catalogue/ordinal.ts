/**
 * Authors often type their own "Chương 1:" / "Bài 1.1." in the title. The UI numbers chapters
 * and lessons itself, so skip our prefix when the title already starts with that word + number.
 */
export function hasOrdinal(title: string, word: "Chương" | "Bài"): boolean {
  return new RegExp(`^${word}\\s*\\d+([.:]\\d+)*\\s*[.:\\-–]`, "iu").test(title.trim());
}
