// A round initial in a colour picked from the name.
const colors = ['#6d4bd1', '#b8357a', '#1363d6', '#0d7a45', '#b45309', '#0e7490'];
export default function Avatar({ name }) {
  const n = [...name].reduce((sum, ch) => sum + ch.codePointAt(0), 0);
  return <span className="avatar" style={{ background: colors[n % colors.length] }} aria-hidden="true">{[...name][0]?.toUpperCase()}</span>;
}
