export type Noise2D = (x: number, y: number) => number;
export type Noise3D = (x: number, y: number, z: number) => number;
export type Noise4D = (x: number, y: number, z: number, w: number) => number;

export function buildPermutation(seed: number): Uint8Array {
	const p = new Uint8Array(256);
	for (let i = 0; i < 256; i++) p[i] = i;

	let s = seed >>> 0;
	const random = () => {
		s ^= s << 13;
		s ^= s >>> 17;
		s ^= s << 5;
		s >>>= 0;
		return s / 4294967296;
	};

	for (let i = 255; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		const tmp = p[i];
		p[i] = p[j];
		p[j] = tmp;
	}

	const perm = new Uint8Array(512);
	for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
	return perm;
}

export function fade(t: number): number {
	return t * t * t * (t * (t * 6 - 15) + 10);
}

export function lerp(t: number, a: number, b: number): number {
	return a + t * (b - a);
}

export function grad2(hash: number, x: number, y: number): number {
	const h = hash & 7;
	const u = h < 4 ? x : y;
	const v = h < 4 ? y : x;
	return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? 2 * v : -2 * v);
}

export function grad3(hash: number, x: number, y: number, z: number): number {
	const h = hash & 15;
	const u = h < 8 ? x : y;
	const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
	return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
}

export function grad4(hash: number, x: number, y: number, z: number, w: number): number {
	const h = hash & 31;
	const u = h < 24 ? x : y;
	const v = h < 16 ? y : z;
	const t = h < 8 ? z : w;
	return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v) + ((h & 4) === 0 ? t : -t);
}

export const F2 = 0.5 * (Math.sqrt(3) - 1);
export const G2 = (3 - Math.sqrt(3)) / 6;
export const F3 = 1 / 3;
export const G3 = 1 / 6;
export const F4 = (Math.sqrt(5) - 1) / 4;
export const G4 = (5 - Math.sqrt(5)) / 20;

export const grad3Table = [
	[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0],
	[1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
	[0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1]
];

export const grad4Table = [
	[0, 1, 1, 1], [0, 1, 1, -1], [0, 1, -1, 1], [0, 1, -1, -1],
	[0, -1, 1, 1], [0, -1, 1, -1], [0, -1, -1, 1], [0, -1, -1, -1],
	[1, 0, 1, 1], [1, 0, 1, -1], [1, 0, -1, 1], [1, 0, -1, -1],
	[-1, 0, 1, 1], [-1, 0, 1, -1], [-1, 0, -1, 1], [-1, 0, -1, -1],
	[1, 1, 0, 1], [1, 1, 0, -1], [1, -1, 0, 1], [1, -1, 0, -1],
	[-1, 1, 0, 1], [-1, 1, 0, -1], [-1, -1, 0, 1], [-1, -1, 0, -1],
	[1, 1, 1, 0], [1, 1, -1, 0], [1, -1, 1, 0], [1, -1, -1, 0],
	[-1, 1, 1, 0], [-1, 1, -1, 0], [-1, -1, 1, 0], [-1, -1, -1, 0]
];
