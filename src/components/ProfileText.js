import { Box, Typography } from '@mui/material';

/**
 * Shows a profile text (the about or the mission text of an organization, a
 * planter or a wallet) in the style body2: the HTML that profileTextHtml
 * (models/profileText.js) made from the text in getStaticProps, or
 * "NO DATA YET". The elements are div elements, because the HTML has block
 * elements (paragraphs, lists, tables).
 * The text styles in `textSx` go to the inner element, so that they are not
 * replaced by the phone size of body2. The other props go to the Typography
 * element.
 * @param {{ html?: string | null, textSx?: object } & Record<string, unknown>} props
 */
export default function ProfileText({ html, textSx, ...props }) {
  return (
    <Typography variant="body2" component="div" {...props}>
      {html ? (
        <Box
          sx={textSx}
          // eslint-disable-next-line react/no-danger -- the HTML comes only from profileTextHtml, which sanitizes it on the server
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <Box sx={textSx}>
          <p>NO DATA YET</p>
        </Box>
      )}
    </Typography>
  );
}
