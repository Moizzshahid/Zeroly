// Shows what changed as "before → after" rows. Works as a server component.
// `compact` keeps long free-plan sentences out of small cards.
export default function ChangeLines({ lines, limit, compact = false }) {
  const shown = limit ? lines.slice(0, limit) : lines;
  if (shown.length === 0) return null;
  return (
    <ul className="dl">
      {shown.map((l, i) => (
        <li key={i}>
          {l.type === 'free' && l.long && (
            <>
              <span className="lbl">Free plan</span>
              <span className="new">{l.after ? 'details updated' : 'no longer described'}</span>
              {!compact && l.after && (
                <details className="more">
                  <summary>What it says now</summary>
                  <p>{l.after}</p>
                </details>
              )}
            </>
          )}
          {l.type === 'free' && !l.long && (
            <>
              <span className="lbl">Free plan</span>
              {l.before && <><span className="old">{l.before}</span><span className="arrow" aria-hidden="true">→</span></>}
              <span className="new">{l.after ?? 'no longer described'}</span>
            </>
          )}
          {l.type === 'price' && (
            <>
              <span className="lbl">{l.name}</span>
              <span className="old">{l.before ?? 'no price'}</span>
              <span className="arrow" aria-hidden="true">→</span>
              <span className="new">{l.after ?? 'no price'}</span>
            </>
          )}
          {l.type === 'added' && (
            <>
              <span className="pill">New plan</span>
              <span className="new">{l.name}</span>
              {l.price && <span className="lbl">{l.price}</span>}
            </>
          )}
          {l.type === 'removed' && (
            <>
              <span className="pill">Removed</span>
              <span className="lbl">{l.name}</span>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
