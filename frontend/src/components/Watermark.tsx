/** The site icon as a quiet watermark in the bottom-right corner. It never blocks clicks. */
export function Watermark() {
  return <img className="watermark" src="/icons/icon-128.png" width="44" height="44" alt="" aria-hidden="true" draggable={false} />;
}
