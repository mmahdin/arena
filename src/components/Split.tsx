import { Fragment } from "react";

/**
 * Splits Persian text into masked words so scroll timelines can lift them
 * into view. Words are split on spaces only — never inside a word — so
 * Arabic-script letter joining is never broken.
 */
export default function Split({
  text,
  wordClass = "",
}: {
  text: string;
  wordClass?: string;
}) {
  const words = text.split(" ");
  return (
    <>
      {words.map((w, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <span className="wm">
            <span className={`w ${wordClass}`}>{w}</span>
          </span>
        </Fragment>
      ))}
    </>
  );
}
