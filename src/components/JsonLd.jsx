// Structured data for search engines. Every "<" is written as the JSON escape
// <, so nothing inside the data (a page title, an FAQ answer) can close
// the script tag. Search engines read the same text.
const LESS_THAN = /</g;
const ESCAPED_LESS_THAN = "\\u003c";

export default function JsonLd({ data }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(LESS_THAN, ESCAPED_LESS_THAN) }}
    />
  );
}
