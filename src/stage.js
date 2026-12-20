import * as THREE from 'three';
export const STAGE_POS = new THREE.Vector3(0, 3000, 0);
export const STG = { home: [-90, 0, 0], panel: [0, 0, 0], cell: [90, 0, 0], inv: [180, 0, 0], trafo: [270, 0, 0] };
export function buildStage() { const group = new THREE.Group(); group.position.copy(STAGE_POS); return { group, labels: {}, update() { }, anchors: {} }; }
