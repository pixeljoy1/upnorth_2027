/** Every internal link and public file goes through here, so the site works on a custom domain and under a GitHub project path. */
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const to = (path: string) => `${base}${path.startsWith('/') ? path : `/${path}`}`;

export const metres = (n: number) => `${n.toLocaleString('en-IN')} m`;
