import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';

/**
 * Converts a profile text (Markdown with the GitHub forms, and raw HTML)
 * into HTML that is safe to put into a page: rehype-sanitize (its default
 * schema, the one of GitHub) removes each element, attribute and link
 * address that can run a script.
 * @param {unknown} markdown the text; a value that is not a string (for
 *   example null) counts as an empty text
 * @returns {Promise<string | null>} null when the text is empty
 */
export default async function profileTextHtml(markdown) {
  if (typeof markdown !== 'string' || !markdown.trim()) {
    return null;
  }
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeSanitize)
    .use(rehypeStringify)
    .process(markdown);
  return String(file);
}
