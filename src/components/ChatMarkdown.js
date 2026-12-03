import { createElement, memo } from 'react';
import Markdown from 'react-markdown';

const allowedElements = ['p', 'strong', 'em', 'ul', 'ol', 'li', 'blockquote', 'code', 'pre',
  'a', 'img', 'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
const components = {
  img({ alt }) { return createElement('span', null, alt || ''); },
  a({ href, children }) {
    // A chat link must not replace the app, navigate a hash route or execute code.
    return /^https?:\/\//i.test(href || '')
      ? createElement('a', { href, target: '_blank', rel: 'noopener noreferrer',
        onClick: event => event.stopPropagation() }, children)
      : createElement('span', null, children);
  },
};

function ChatMarkdown({ text }) {
  return createElement('div', { className: 'chat-markdown' },
    createElement(Markdown, { skipHtml: true, allowedElements, unwrapDisallowed: true, components }, text));
}

// Editing a draft should not reparse the unchanged conversation history.
export default memo(ChatMarkdown);
