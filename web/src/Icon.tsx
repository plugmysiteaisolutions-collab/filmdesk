/** The small drawings in the menu, all on the same 20 by 20 grid with the same line. */
const DRAWN: Record<string, string> = {
  dashboard: 'M16.5 10h-13M8.500 5l-5 5 5 5',
  home: 'M3.5 9 10 3.5 16.5 9v7.5h-4.8v-4.7H8.3v4.7H3.5z', video: 'M10 2.8l1.7 4.4 4.5 1.7-4.5 1.7L10 15l-1.7-4.4-4.5-1.7 4.5-1.7zM15.6 13.6v3.6M13.8 15.4h3.6',
  'films/site': 'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM3 10h14M10 3c2.4 2 3.2 4.4 3.2 7s-.8 5-3.2 7c-2.4-2-3.2-4.4-3.2-7S7.600 5 10 3z', 'films/real': 'M3 5.500h14v9.500H3zM8.500 8v4.500l3.700-2.250z', ads: 'M3.500 8.200v3.600h2.700l6.800 3.700v-11L6.200 8.200zM15.300 8a2.800 2.800 0 0 1 0 4',
  'films/mine': 'M10 3.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM4 16.500c.6-3 2.900-4.600 6-4.600s5.400 1.600 6 4.600', films: 'M3.500 4h13v12h-13zM6.800 4v12M13.200 4v12M3.500 8h3.300M3.500 12h3.300M13.200 8h3.300M13.200 12h3.300', cards: 'M3.500 4h13v9.500H9.500L6 16.500v-3H3.500zM7 8.700h6',
};
export const Icon = ({ of }: { of: string }) => <svg className="ico" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={DRAWN[of] ?? ''} /></svg>;
