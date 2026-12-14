import { ReactElement } from "react";

import { renderMarkdown } from "@/utils/markdown.util";

export const Markdown = ({ content, className }: Props): ReactElement => (
  <div
    className={className}
    dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
  />
);

type Props = {
  content: string;
  className?: string;
};
