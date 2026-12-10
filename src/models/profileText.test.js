/** @jest-environment node */
import profileTextHtml from './profileText';

describe('profileTextHtml', () => {
  it('converts Markdown to HTML', async () => {
    expect(await profileTextHtml('Some **bold** text.')).toBe(
      '<p>Some <strong>bold</strong> text.</p>',
    );
  });

  it.each([
    [
      'paragraphs with strong text and line breaks',
      '<p>Raw <strong>HTML</strong><br>next line</p>',
    ],
    ['a link', '<p><a href="https://example.org/a">a link</a></p>'],
    ['a numbered list', '<ol><li>one</li><li>two</li></ol>'],
  ])('keeps the safe raw HTML of %s', async (_name, html) => {
    expect(await profileTextHtml(html)).toBe(html);
  });

  it.each([
    [
      'an event handler attribute',
      '<img src="x" onerror="alert(1)">',
      '<img src="x">',
    ],
    [
      'a style attribute and an event handler attribute',
      '<p style="color: red" onclick="alert(1)">text</p>',
      '<p>text</p>',
    ],
    ['a script element', '<script>alert(1)</script>', ''],
    [
      'an iframe element',
      '<iframe src="https://example.org/frame"></iframe>',
      '',
    ],
    [
      'a Markdown link with a script address',
      '[a link](javascript:alert(1))',
      '<p><a>a link</a></p>',
    ],
    [
      'a raw link with a script address',
      'Text <a href="javascript:alert(1)">a link</a>',
      '<p>Text <a>a link</a></p>',
    ],
  ])('removes %s', async (_name, markdown, html) => {
    expect(await profileTextHtml(markdown)).toBe(html);
  });

  it.each([
    [
      'an address that starts with www.',
      'Visit www.example.org today.',
      '<p>Visit <a href="http://www.example.org">www.example.org</a> today.</p>',
    ],
    [
      'a bare web address',
      'See https://example.org/page today.',
      '<p>See <a href="https://example.org/page">https://example.org/page</a> today.</p>',
    ],
    [
      'an e-mail address',
      'Write to info@example.org today.',
      '<p>Write to <a href="mailto:info@example.org">info@example.org</a> today.</p>',
    ],
    ['struck text', 'Some ~~old~~ text.', '<p>Some <del>old</del> text.</p>'],
  ])('converts %s like GitHub', async (_name, markdown, html) => {
    expect(await profileTextHtml(markdown)).toBe(html);
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['an empty text', ''],
    ['a text with only white space', ' \n\t'],
    ['a number', 123],
    ['an object', { text: 'a' }],
    ['an array', ['a']],
  ])('gives no HTML for %s', async (_name, markdown) => {
    expect(await profileTextHtml(markdown)).toBeNull();
  });

  it('converts a table like GitHub', async () => {
    const html = await profileTextHtml('| a | b |\n| --- | --- |\n| 1 | 2 |');
    // The HTML parser moves the line breaks between the table tags before
    // the table. Space between tags does not change the page.
    expect((html ?? '').replace(/>\s+</g, '><').trim()).toBe(
      '<table><thead><tr><th>a</th><th>b</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>',
    );
  });
});
