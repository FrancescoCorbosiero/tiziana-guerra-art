/**
 * Markdown "in linea" minimo per testi brevi presi dal frontmatter (es. voci degli eventi):
 * **grassetto**, *corsivo* e [link](/pagina/) verso pagine del sito. Tutto il resto viene mostrato come testo (HTML sempre escapato).
 */
const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function inlineMarkdown(testo: string): string {
  return escapeHtml(testo)
    .replace(/\[([^\]]+)\]\((\/(?!\/)[^\s)]*)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>');
}
