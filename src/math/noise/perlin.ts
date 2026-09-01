import { buildPermutation, fade, lerp, grad2, grad3, grad4, type Noise2D, type Noise3D, type Noise4D } from './utils.js';

export class Perlin {
	static create2D(seed: number = Math.random() * 0xffffffff): Noise2D {
		const perm = buildPermutation(seed);

		return (x: number, y: number): number => {
			const X = Math.floor(x) & 255;
			const Y = Math.floor(y) & 255;
			x -= Math.floor(x);
			y -= Math.floor(y);

			const u = fade(x);
			const v = fade(y);

			const a = perm[X] + Y;
			const aa = perm[a];
			const ab = perm[a + 1];
			const b = perm[X + 1] + Y;
			const ba = perm[b];
			const bb = perm[b + 1];

			return lerp(
				v,
				lerp(u, grad2(perm[aa], x, y), grad2(perm[ba], x - 1, y)),
				lerp(u, grad2(perm[ab], x, y - 1), grad2(perm[bb], x - 1, y - 1))
			);
		};
	}

	static create3D(seed: number = Math.random() * 0xffffffff): Noise3D {
		const perm = buildPermutation(seed);

		return (x: number, y: number, z: number): number => {
			const X = Math.floor(x) & 255;
			const Y = Math.floor(y) & 255;
			const Z = Math.floor(z) & 255;
			x -= Math.floor(x);
			y -= Math.floor(y);
			z -= Math.floor(z);

			const u = fade(x);
			const v = fade(y);
			const w = fade(z);

			const a = perm[X] + Y;
			const aa = perm[a] + Z;
			const ab = perm[a + 1] + Z;
			const b = perm[X + 1] + Y;
			const ba = perm[b] + Z;
			const bb = perm[b + 1] + Z;

			return lerp(
				w,
				lerp(
					v,
					lerp(u, grad3(perm[aa], x, y, z), grad3(perm[ba], x - 1, y, z)),
					lerp(u, grad3(perm[ab], x, y - 1, z), grad3(perm[bb], x - 1, y - 1, z))
				),
				lerp(
					v,
					lerp(u, grad3(perm[aa + 1], x, y, z - 1), grad3(perm[ba + 1], x - 1, y, z - 1)),
					lerp(u, grad3(perm[ab + 1], x, y - 1, z - 1), grad3(perm[bb + 1], x - 1, y - 1, z - 1))
				)
			);
		};
	}

	static create4D(seed: number = Math.random() * 0xffffffff): Noise4D {
		const perm = buildPermutation(seed);

		return (x: number, y: number, z: number, w: number): number => {
			const X = Math.floor(x) & 255;
			const Y = Math.floor(y) & 255;
			const Z = Math.floor(z) & 255;
			const W = Math.floor(w) & 255;
			x -= Math.floor(x);
			y -= Math.floor(y);
			z -= Math.floor(z);
			w -= Math.floor(w);

			const u = fade(x);
			const v = fade(y);
			const t = fade(z);
			const s = fade(w);

			const a = perm[X] + Y;
			const aa = perm[a] + Z;
			const ab = perm[a + 1] + Z;
			const b = perm[X + 1] + Y;
			const ba = perm[b] + Z;
			const bb = perm[b + 1] + Z;

			const aaa = perm[aa] + W;
			const aab = perm[aa] + W + 1;
			const aba = perm[ab] + W;
			const abb = perm[ab] + W + 1;
			const baa = perm[ba] + W;
			const bab = perm[ba] + W + 1;
			const bba = perm[bb] + W;
			const bbb = perm[bb] + W + 1;

			return lerp(
				s,
				lerp(
					t,
					lerp(
						v,
						lerp(u, grad4(perm[aaa], x, y, z, w), grad4(perm[baa], x - 1, y, z, w)),
						lerp(u, grad4(perm[aba], x, y - 1, z, w), grad4(perm[bba], x - 1, y - 1, z, w))
					),
					lerp(
						v,
						lerp(u, grad4(perm[aab], x, y, z - 1, w), grad4(perm[bab], x - 1, y, z - 1, w)),
						lerp(u, grad4(perm[abb], x, y - 1, z - 1, w), grad4(perm[bbb], x - 1, y - 1, z - 1, w))
					)
				),
				lerp(
					t,
					lerp(
						v,
						lerp(u, grad4(perm[aaa + 1], x, y, z, w - 1), grad4(perm[baa + 1], x - 1, y, z, w - 1)),
						lerp(u, grad4(perm[aba + 1], x, y - 1, z, w - 1), grad4(perm[bba + 1], x - 1, y - 1, z, w - 1))
					),
					lerp(
						v,
						lerp(u, grad4(perm[aab + 1], x, y, z - 1, w - 1), grad4(perm[bab + 1], x - 1, y, z - 1, w - 1)),
						lerp(u, grad4(perm[abb + 1], x, y - 1, z - 1, w - 1), grad4(perm[bbb + 1], x - 1, y - 1, z - 1, w - 1))
					)
				)
			);
		};
	}
}
