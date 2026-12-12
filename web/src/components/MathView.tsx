import { useMemo } from "react";
import katex from "katex";

interface Props {
  latex: string;
  /** plain-text reading for assistive tech */
  plain: string;
  display?: boolean;
  className?: string;
}

export function MathView({ latex, plain, display = false, className }: Props) {
  const html = useMemo(
    () => katex.renderToString(latex, { throwOnError: false, displayMode: display, output: "html", strict: "ignore" }),
    [latex, display],
  );
  return <span role="img" aria-label={plain} className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
