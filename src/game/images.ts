const urls = import.meta.glob<string>('../assets/*.png', { eager: true, import: 'default', query: '?inline' });
export const images: Record<string, string> = Object.fromEntries(Object.entries(urls).map(([k, v]) => [k.replace(/^.*\/|\.png$/g, ''), v]));
export const FEUILLES: Record<string, [number, number]> = { piko: [48, 48], tic: [26, 30], lampadaire: [18, 56], bonhomme: [38, 48], lanterne: [26, 36], nuage: [39, 24], reveil: [30, 34], vapeur: [20, 64], luma: [35, 32] };
