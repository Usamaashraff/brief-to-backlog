/**
 * Minimal Atlassian Document Format (ADF) builders.
 * Jira REST v3 requires ADF for description and comment bodies.
 */
export const text = (value, marks) => ({ type: 'text', text: value, ...(marks ? { marks } : {}) });
export const strong = (value) => text(value, [{ type: 'strong' }]);
export const em = (value) => text(value, [{ type: 'em' }]);

export const paragraph = (...content) => ({ type: 'paragraph', content: content.filter(Boolean) });
export const heading = (level, value) => ({ type: 'heading', attrs: { level }, content: [text(value)] });
export const rule = () => ({ type: 'rule' });

const listItem = (value) => ({ type: 'listItem', content: [paragraph(text(value))] });
export const bulletList = (items) => ({ type: 'bulletList', content: items.map(listItem) });
export const orderedList = (items) => ({ type: 'orderedList', attrs: { order: 1 }, content: items.map(listItem) });

export const panel = (panelType, ...content) => ({ type: 'panel', attrs: { panelType }, content });

let taskIds = 0;
const localId = (prefix) => `${prefix}-${Date.now().toString(36)}-${(taskIds++).toString(36)}`;
export const taskList = (items) => ({
  type: 'taskList',
  attrs: { localId: localId('tl') },
  content: items.map((value) => ({
    type: 'taskItem',
    attrs: { localId: localId('ti'), state: 'TODO' },
    content: [text(value)],
  })),
});

export const doc = (...content) => ({ type: 'doc', version: 1, content: content.filter(Boolean) });

/**
 * Turns lightly formatted plain text into ADF blocks:
 *   "## Heading"   -> heading (level 3)
 *   "- item"/"* "  -> bullet list
 *   "1. item"      -> ordered list
 *   blank line     -> paragraph break
 */
export const fromPlainText = (input) => {
  const blocks = [];
  let para = [];
  let list = null;

  const flushPara = () => {
    if (para.length) blocks.push(paragraph(text(para.join(' '))));
    para = [];
  };
  const flushList = () => {
    if (list) blocks.push(list.ordered ? orderedList(list.items) : bulletList(list.items));
    list = null;
  };

  for (const raw of String(input ?? '').replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    const h = line.match(/^#{1,6}\s+(.*)$/);
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);

    if (!line) {
      flushPara();
      flushList();
    } else if (h) {
      flushPara();
      flushList();
      blocks.push(heading(3, h[1]));
    } else if (bullet || numbered) {
      flushPara();
      const ordered = Boolean(numbered);
      if (list && list.ordered !== ordered) flushList();
      if (!list) list = { ordered, items: [] };
      list.items.push((bullet ?? numbered)[1]);
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();
  return blocks;
};
