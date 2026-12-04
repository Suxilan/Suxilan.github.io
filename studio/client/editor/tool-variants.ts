import type { EditorCommandName, EditorCommandOptions } from './types';

export type ToolVariant = { label: string; options: EditorCommandOptions };

/** Options insert source syntax; the public Reader owns all rendered appearance. */
export const toolVariants: Partial<Record<EditorCommandName, ToolVariant[]>> = {
  heading2: ([0, 1, 2, 3, 4, 5, 6] as const).map((headingLevel) => ({
    label: headingLevel ? `H${headingLevel} · ${headingLevel} 级标题` : '正文 · 清除标题',
    options: { headingLevel },
  })),
  notice: (['note', 'info', 'tip', 'warning', 'danger'] as const).map((noticeType, index) => ({
    label: ['说明 · Note', '信息 · Info', '提示 · Tip', '警告 · Warning', '危险 · Danger'][index],
    options: { noticeType },
  })),
  codeBlock: [
    'text',
    'python',
    'javascript',
    'typescript',
    'bash',
    'json',
    'yaml',
    'html',
    'css',
    'cpp',
    'sql',
  ].map((language) => ({ label: language, options: { language } })),
};
