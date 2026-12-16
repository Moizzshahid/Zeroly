// Shown while a page loads, so the screen never goes blank.
export default function Loading() {
  return (
    <div className="skel" aria-busy="true" aria-label="Loading">
      <div className="skel-line big" />
      <div className="skel-line" />
      <div className="skel-grid">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="skel-card" />)}
      </div>
    </div>
  );
}
