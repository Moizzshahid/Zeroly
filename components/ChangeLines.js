// Shows what changed as "before → after" rows. Works as a server component.
export default function ChangeLines({ lines, limit }) {
  const shown = limit ? lines.slice(0, limit) : lines;
  if (shown.length === 0) return null;
  return (
    <ul className="dl">
      {shown.map((l, i) => (
        <li key={i}>
          {l.type === 'free' && (
            <>
              <span className="lbl">Free plan</span>
              {l.before && <><span className="old">{l.before}</span><span className="arrow" aria-hidden="true">→</span></>}
              <span className="new">{l.after ?? 'not stated any more'}</span>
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
              <span className="new">{l.name}{l.price ? `, ${l.price}` : ''}</span>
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
