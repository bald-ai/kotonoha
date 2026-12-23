/** Plain things she can carry, as small ink drawings with one or two washes of colour. Names come from the scenes (LeafView.pic); an unknown name is a parcel. */
import { svg } from './dom';

const L = 'class="t-l"', T = 'class="t-t"'; // key line, thin line
const steam = `<path ${T} d="M38 24c-5-5 5-8 0-14M51 22c-5-5 5-9 0-15M64 24c-5-5 5-8 0-14"/>`;
const ice = '<path d="M20 66l9 22 7-18 8 24 8-22 8 18 9-26z" fill="#cfe4ec"/><path class="t-l" d="M20 66l9 22 7-18 8 24 8-22 8 18 9-26"/>';
const bowl = (soup: string) => `<path d="M14 44h72c0 24-14 38-36 38S14 68 14 44z" fill="#8f2f22"/><path d="M14 44c0-7 72-7 72 0s-72 8-72 0z" fill="${soup}"/><path ${L} d="M14 44c0-7 72-7 72 0s-72 8-72 0c0 24 14 38 36 38s36-14 36-38M38 82l-1 8h26l-1-8"/>`;
const cup = (c: string, extra = '') => `<path d="M20 40h50l-4 36c-1 8-41 8-42 0z" fill="#f3ead6"/><path d="M20 40c0-7 50-7 50 0s-50 7-50 0z" fill="${c}"/><path ${L} d="M20 40c0-7 50-7 50 0s-50 7-50 0l4 36c1 8 41 8 42 0l4-36M69 48c16-3 18 20-3 22M12 88c20 6 54 6 74 0"/>${extra}`;
const toast = (c: string) => `<path d="M24 82V46c-12-6-8-26 10-26h32c18 0 22 20 10 26v36z" fill="${c}"/><path ${L} d="M24 82V46c-12-6-8-26 10-26h32c18 0 22 20 10 26v36z"/><path ${T} d="M33 74V44c-6-5-4-15 5-15h24c9 0 11 10 5 15v30"/>`;
const ART: Record<string, string> = {
  soup: bowl('#e0a04a') + steam + `<path ${T} d="M34 45c5 2 8 1 12 0M54 43c5 3 9 2 13 1"/>`,
  'soup.ice': bowl('#b9d6e2') + ice.replace(/M20 66/g, 'M30 80') + '<path class="t-l" d="M52 44L72 14l6 4-22 28"/>',
  toast: toast('#dc9a45') + `<path d="M41 45l18-3 3 15-18 4z" fill="#f3d57c"/><path ${T} d="M41 45l18-3 3 15-18 4z"/>`,
  'toast.ice': toast('#c4d8de') + ice,
  ice: `<path d="M34 62V26c0-20 32-20 32 0v36z" fill="#e58f8a"/><path d="M34 44h32v18H34z" fill="#f4e3c4"/><path ${L} d="M34 62V26c0-20 32-20 32 0v36zM45 62v26c0 6 10 6 10 0V62"/><path ${T} d="M43 28v24"/>`,
  coffee: cup('#4a2c1c', steam), cocoa: cup('#7a4326', `<path d="M34 39c2-6 8-6 9 0s-9 5-9 0zM46 41c2-6 9-5 9 1s-9 4-9-1z" fill="#fdf6e6"/><path ${T} d="M34 39c2-6 8-6 9 0s-9 5-9 0zM46 41c2-6 9-5 9 1s-9 4-9-1z"/>` + steam),
  cake: `<path d="M12 60L52 38l36 20v22L48 90 12 78z" fill="#f7ecd4"/><path d="M12 60L52 38l36 20-40 14z" fill="#fff8ea"/><path d="M12 68l36 12 40-13v6L48 87 12 75z" fill="#d9675a"/><path ${L} d="M12 60L52 38l36 20-40 14zM12 60v18l36 12 40-10V58M48 72v18"/><path d="M44 42c-6-14 16-18 16-4 0 8-12 12-16 4z" fill="#c1301f"/><path ${L} d="M44 42c-6-14 16-18 16-4 0 8-12 12-16 4zM53 28c1-6 5-8 9-8"/>`,
  whistle: `<path d="M14 40h48c18 0 24 14 24 24S74 84 62 84 40 76 40 62H14z" fill="#c79a3e"/><path ${L} d="M14 40h48c18 0 24 14 24 24S74 84 62 84 40 76 40 62H14zM46 40v-8h12v8"/><circle cx="62" cy="63" r="8" fill="#241f26"/><path ${T} d="M20 34l-6-8M30 32l-2-10"/>`,
  ball: `<circle cx="50" cy="52" r="32" fill="#c1301f"/><path d="M20 42c20-8 40-8 60 0v20c-20 8-40 8-60 0z" fill="#f3ead6"/><circle ${L} cx="50" cy="52" r="32"/><path ${T} d="M20 42c20-8 40-8 60 0M20 62c20 8 40 8 60 0"/>`,
  scarf: `<path d="M22 30c16-14 40-14 56 0 6 14-4 22-28 24S16 44 22 30z" fill="#d6281c"/><path d="M56 50l22 34-15 6-18-36z" fill="#b51f15"/><path ${L} d="M22 30c16-14 40-14 56 0 6 14-4 22-28 24S16 44 22 30zM56 50l22 34-15 6-18-36M30 36c10 8 30 8 42-2"/><path ${T} d="M66 92l-1-8M71 90l-2-8M76 87l-3-7"/>`,
  orange: `<circle cx="50" cy="56" r="30" fill="#e58a2c"/><circle ${L} cx="50" cy="56" r="30"/><path d="M50 28c6-14 20-14 26-10-4 10-16 14-26 10z" fill="#6d7b46"/><path ${L} d="M50 28c6-14 20-14 26-10-4 10-16 14-26 10zM50 30v-6"/><path ${T} d="M38 46v.5M58 62v.5M46 70v.5M64 48v.5"/>`,
  key: `<path ${L} d="M34 50a16 16 0 1 1 .1 0zM46 44l40 24M74 60l-7 11M83 66l-6 9" /><circle cx="33" cy="34" r="6" class="t-l"/>`,
  heart: `<path d="M50 86C16 62 10 44 18 30s26-12 32 4c6-16 24-18 32-4s2 32-32 56z" fill="#c1301f"/><path ${L} d="M50 86C16 62 10 44 18 30s26-12 32 4c6-16 24-18 32-4s2 32-32 56z"/>`,
  pebble: `<path d="M16 66c0-22 18-36 38-34s32 16 30 32-20 20-36 20-32-6-32-18z" fill="#9a968c"/><path ${L} d="M16 66c0-22 18-36 38-34s32 16 30 32-20 20-36 20-32-6-32-18z"/><path ${T} d="M32 52c6-8 14-10 22-10"/>`,
  parcel: `<path d="M16 34l34-14 34 14v36L50 86 16 70z" fill="#cfae7a"/><path d="M16 34l34 14 34-14-34-14z" fill="#dcc193"/><path ${L} d="M16 34l34-14 34 14v36L50 86 16 70zM16 34l34 14 34-14M50 48v38"/><path d="M33 27l34 14v14l-6-3-6 7V45L22 32z" fill="#c1301f"/>`,
};
export function thingArt(name: string): SVGSVGElement {
  const k = name in ART ? name : (Object.keys(ART).find((x) => name.toLowerCase().includes(x)) ?? 'parcel');
  return svg('-6 -4 112 112', `<circle cx="50" cy="52" r="51" class="lf-rim"/><circle cx="50" cy="52" r="48.500" class="lf-blade"/><g transform="translate(9 11) scale(.82)">${ART[k]}</g>`, 'leaf-art thing-art');
}
