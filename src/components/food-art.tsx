const BUN = '#D9902B';
const SHINE = '#F0BC6A';
const MEAT = '#7A3E1D';
const LEAF = '#4E9B47';
const GOLD = '#F2B705';
const CHILI = '#C4511C';
const GREEN = '#0F5C43';
const CREAM = '#FFF3D6';

/** Six shapes for each menu item, drawn in this order on a 120 by 90 canvas. */
const ART: Record<string, [path: string, colour: string][]> = {
  crispy: [['M18 42C18 12 102 12 102 42ZM18 70h84v5c0 6-4 9-9 9H27c-5 0-9-3-9-9z', BUN], ['M17 57h86c3 0 4 3 4 6s-1 6-4 6H17c-3 0-4-3-4-6s1-6 4-6z', MEAT], ['M20 52h80l-16 5-9 8-9-8H20z', GOLD], ['M13 45c5-4 9 3 14 0s9 3 14 0 9 3 14 0 9 3 14 0 9 3 14 0 9 3 14 0 8 3 10 0v7H13z', LEAF], ['M40 28l5-2 1 2-5 2zM58 23h5v2h-5zM76 27l5 2-1 2-5-2zM50 34h5v2h-5zM68 34h5v2h-5z', CREAM], ['M25 38c2-10 11-15 21-17-8 4-14 9-16 17z', SHINE]],
  double: [['M20 31C20 4 100 4 100 31ZM20 77h80v3c0 5-4 8-9 8H29c-5 0-9-3-9-8z', BUN], ['M18 42h84c5 0 5 12 0 12H18c-5 0-5-12 0-12zM18 64h84c5 0 5 12 0 12H18c-5 0-5-12 0-12z', MEAT], ['M20 38h80l-14 4-9 8-9-8H20zM20 60h80l-46 4-9 8-9-8H20z', GOLD], ['M14 33c5-4 9 3 14 0s9 3 14 0 9 3 14 0 9 3 14 0 9 3 14 0 9 3 14 0 6 3 8 0v5H14zM15 55h90v5H15z', LEAF], ['M42 18l5-2 1 2-5 2zM58 13h5v2h-5zM75 17l5 2-1 2-5-2zM50 24h5v2h-5zM67 24h5v2h-5z', CREAM], ['M27 28c2-9 10-13 19-15-7 4-12 8-14 15z', SHINE]],
  chicken: [['M56 34c0-20 30-28 44-12 11 14 3 32-14 34-15 2-30-6-30-22z', '#B5661A'], ['M66 54l25 17a7 7 0 1 1-2 10 7 7 0 1 1-11-1L56 64z', '#F3E6CB'], ['M16 44C14 18 48 8 67 24c16 14 12 36-7 43-21 8-43-1-44-23z', '#CF7F24'], ['M26 40c2-12 13-18 24-17l-2 6c-8 0-15 4-16 12zM74 20c8-3 15 0 19 6l-5 3c-3-4-7-6-12-4z', SHINE], ['M44 48h5v4h-5zM35 52h4v3h-4zM57 34h5v4h-5zM52 57h4v3h-4zM80 38h4v4h-4zM89 34h3v3h-3z', '#8F4A10']],
  wings: [['M50 32l13 6a5 5 0 1 1 1 8a5 5 0 1 1-7-3l-9-4zM100 28l13 6a5 5 0 1 1 1 8a5 5 0 1 1-7-3l-9-4zM76 68l13 6a5 5 0 1 1 1 8a5 5 0 1 1-7-3l-9-4z', '#F3E6CB'], ['M8 30c0-18 24-22 34-10c5 7 10 10 16 14l-6 9c-8 0-14 4-24 4c-12 0-20-7-20-17zM58 26c0-18 24-22 34-10c5 7 10 10 16 14l-6 9c-8 0-14 4-24 4c-12 0-20-7-20-17z', CHILI], ['M34 66c0-18 24-22 34-10c5 7 10 10 16 14l-6 9c-8 0-14 4-24 4c-12 0-20-7-20-17z', '#A63F12'], ['M14 27c2-7 8-10 15-9l-2 4c-5 0-8 2-9 6zM64 23c2-7 8-10 15-9l-2 4c-5 0-8 2-9 6zM40 63c2-7 8-10 15-9l-2 4c-5 0-8 2-9 6z', '#F0A06A'], ['M24 34l5-2 1 2-5 2zM36 28l4 2-1 2-4-2zM34 39l5-1 0 2-5 1zM74 30l5-2 1 2-5 2zM86 24l4 2-1 2-4-2zM84 35l5-1 0 2-5 1zM50 70l5-2 1 2-5 2zM62 64l4 2-1 2-4-2zM60 75l5-1 0 2-5 1z', LEAF]],
  fries: [['M31 20h10v38H31zM57 12h10v46H57zM84 22h9v34h-9z', GOLD], ['M44 8h10v50H44zM70 16h10v42H70z', '#FFD552'], ['M22 42c18 13 58 13 76 0l-10 46H32z', GREEN], ['M29 76h62l-3 12H32z', GOLD], ['M60 54a9 9 0 1 1 0 18 9 9 0 1 1 0-18z', '#FFFFFF'], ['M60 58a5 5 0 1 1 0 10 5 5 0 1 1 0-10z', CHILI]],
  slaw: [['M24 48C20 14 100 14 96 48Z', '#BFD48A'], ['M22 46h76l-9 40H31z', '#9DB0A6'], ['M36 38l14-8 2 3-14 8zM62 26l14 6-1 3-14-6zM78 40l8-8 2 2-8 8z', '#E58A2E']],
  soft: [['M64 0h6v24h-6z', CHILI], ['M36 32h48l-6 56H42z', GREEN], ['M32 22h56v10H32z', '#E3EAE5'], ['M38 48h44l-2 20H40z', GOLD], ['M60 50a8 8 0 1 1 0 16 8 8 0 1 1 0-16z', '#FFFFFF'], ['M44 36h5l4 48h-4z', '#3C8268']],
  water: [['M52 2h16v10H52z', '#1D5FBF'], ['M50 14h20c2 9 10 11 10 22v44c0 5-3 8-8 8H48c-5 0-8-3-8-8V36c0-11 8-13 10-22z', '#B5D7E8'], ['M40 44h40v22H40z', '#1D5FBF'], ['M60 47c5 6 7 8 7 11a7 7 0 1 1-14 0c0-3 2-5 7-11z', '#FFFFFF'], ['M46 34c0-7 4-9 7-14l3 1c-3 6-5 7-5 13z', '#FFFFFF']],
  solo: [['M44 12h8v34h-8zM56 6h8v40h-8zM68 14h7v30h-7z', GOLD], ['M4 50C4 24 72 24 72 50ZM4 74h68v5c0 5-4 8-8 8H12c-4 0-8-3-8-8z', BUN], ['M2 63h72v10H2z', MEAT], ['M0 52c5-4 9 3 14 0s9 3 14 0 9 3 14 0 9 3 14 0 9 3 14 0 4 1 6 0v11H0z', LEAF], ['M80 32h40v8H80zM83 42h34l-5 45H88zM101 8h5v24h-5z', CHILI], ['M22 38l5-2 1 2-5 2zM38 34h5v2h-5zM52 38l5 2-1 2-5-2zM85 54h30l-1 14H86z', CREAM]],
  family: [['M24 38c-6-18 12-28 26-20 6-16 32-14 34 2 16-6 26 6 18 20z', '#CF7F24'], ['M34 28c2-6 8-8 14-6l-2 4c-4 0-7 1-8 5zM58 16c4-5 11-5 16-1l-4 3c-3-2-6-1-9 1zM86 26c4-3 8-2 11 1l-4 3c-2-2-4-2-5 0z', SHINE], ['M20 36h80l-10 52H30z', GREEN], ['M23 50h74l-4 22H27z', GOLD], ['M60 51a10 10 0 1 1 0 20 10 10 0 1 1 0-20z', '#FFFFFF'], ['M60 55a6 6 0 1 1 0 12 6 6 0 1 1 0-12z', CHILI]]
};

/** Decoration only: the item's name is always written next to it. */
export function FoodArt({ id, className }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 120 90" aria-hidden="true" className={className}>
      {ART[id]?.map(([path, colour]) => <path key={path} d={path} fill={colour} />)}
    </svg>
  );
}
