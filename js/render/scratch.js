import * as THREE from 'three';

/* Reusable objects for per-frame maths. Never keep a value in them across calls. */
export const tmpColor = new THREE.Color();
export const tmpMatrix = new THREE.Matrix4(),
  tmpQuat = new THREE.Quaternion(),
  tmpEuler = new THREE.Euler(),
  tmpVec = new THREE.Vector3(),
  tmpScale = new THREE.Vector3();
