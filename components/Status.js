export default function Status({ s }) {
  return <span className={`st ${s[0]}`}>{s[1]}</span>;
}
