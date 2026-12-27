const paths = {
  share: 'M12 15V4m0 0L8 8m4-4 4 4M5 12v7h14v-7',
  brush: 'M14 4l6 6-9 9H5v-6zM12 6l6 6',
  key: 'M14 10a5 5 0 1 0-4 5h1v3h3v2h4v-4l-4.3-4.3c.2-.5.3-1.1.3-1.7zM8 9h.01',
  gift: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C9 7 7 6 7.5 4.5S11 4 12 7c1-3 4-4 4.5-2.5S15 7 12 7z',
  mail: 'M3 6h18v12H3zM3 7l9 7 9-7',
};
export default function Icon({ name }) {
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
