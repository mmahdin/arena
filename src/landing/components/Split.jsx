import { Fragment } from "react";
export default function Split({
  text,
  wordClass = ""
}) {
  const words = text.split(" ");
  return <>
      {words.map((w, i) => <Fragment key={i}>
          {i > 0 && " "}
          <span className="wm">
            <span className={`w ${wordClass}`}>{w}</span>
          </span>
        </Fragment>)}
    </>;
}
