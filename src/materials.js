import * as THREE from 'three';
import { concreteTexture, gravelTexture, pcbTexture } from './textures.js';
const P = (o) => new THREE.MeshPhysicalMaterial(o);
const Sd = (o) => new THREE.MeshStandardMaterial(o);
/** One material set. envMap = null uses scene.environment (outdoor sky); stage sets get the studio env. */
export function makeMats(envMap) {
  const conc = concreteTexture(), grav = gravelTexture(), pcb = pcbTexture();
  const m = {
    alu: Sd({ color: 0xd2d7de, metalness: 1, roughness: .33 }),
    steel: Sd({ color: 0x8f979f, metalness: .85, roughness: .45 }),
    galv: Sd({ color: 0xa7adb3, metalness: .9, roughness: .5 }),
    darkSteel: Sd({ color: 0x2c3238, metalness: .8, roughness: .5 }),
    copper: Sd({ color: 0xc27a3e, metalness: 1, roughness: .26 }),
    copperThin: Sd({ color: 0xd88a44, metalness: 1, roughness: .22 }),
    glass: P({ color: 0xbfe0ff, transparent: true, opacity: .2, roughness: .03, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, depthWrite: false }),
    eva: P({ color: 0xfff1b8, transparent: true, opacity: .32, roughness: .3, depthWrite: false }),
    backsheet: P({ color: 0xeceff2, roughness: .55, clearcoat: .2 }),
    cell: P({ color: 0x0c1c52, metalness: .35, roughness: .3, clearcoat: .6 }),
    ribbon: Sd({ color: 0xc8d0dc, metalness: 1, roughness: .25 }),
    plastic: P({ color: 0x15181c, roughness: .6, clearcoat: .15 }),
    rubber: Sd({ color: 0x0c0d0f, roughness: .8 }),
    white: P({ color: 0xf1f2f0, roughness: .5, clearcoat: .45 }),
    paintGrey: P({ color: 0xc9cdd1, roughness: .45, clearcoat: .5 }),
    paintGreen: P({ color: 0x5c7a63, roughness: .5, clearcoat: .5 }),
    paintRed: P({ color: 0xb4261c, roughness: .45, clearcoat: .5 }),
    paintBlue: P({ color: 0x2e5aa8, roughness: .45, clearcoat: .5 }),
    paintYellow: P({ color: 0xe8b82a, roughness: .5, clearcoat: .3 }),
    concrete: Sd({ color: 0xffffff, map: conc, roughness: .95 }),
    gravel: Sd({ color: 0xffffff, map: grav, roughness: 1 }),
    porcelain: P({ color: 0x8c5a3a, roughness: .25, clearcoat: .9 }),
    porcelainGrey: P({ color: 0xb9bcbf, roughness: .25, clearcoat: .9 }),
    pcb: Sd({ color: 0xffffff, map: pcb, roughness: .55, metalness: .2 }),
    chip: Sd({ color: 0x0b0b0d, roughness: .5, metalness: .2 }),
    heatsink: Sd({ color: 0x777d84, metalness: 1, roughness: .38 }),
    capBlue: P({ color: 0x1b2a5b, roughness: .35, clearcoat: .6 }),
    coreSteel: Sd({ color: 0x8e949b, metalness: .95, roughness: .35 }),
    siN: P({ color: 0x25b9cf, transparent: true, opacity: .5, roughness: .25, depthWrite: false }),
    siP: P({ color: 0xe58a2b, transparent: true, opacity: .42, roughness: .25, depthWrite: false }),
    depl: new THREE.MeshBasicMaterial({ color: 0xd43bff, transparent: true, opacity: .26, depthWrite: false }),
    emYellow: new THREE.MeshBasicMaterial({ color: 0xffe27a }),
    wood: Sd({ color: 0x7a5636, roughness: .8 }),
    wall: Sd({ color: 0xd9cbb0, roughness: .9 }),
    wallB: Sd({ color: 0x9b6b52, roughness: .9 }),
  };
  if (envMap) for (const k in m) if (m[k].isMeshStandardMaterial) { m[k].envMap = envMap; m[k].envMapIntensity = 1; }
  return m;
}
export const glowMat = (color, op = 1) => new THREE.MeshBasicMaterial({ color, transparent: op < 1, opacity: op, toneMapped: false, depthWrite: false });
