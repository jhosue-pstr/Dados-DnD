import * as THREE from "three";

export function extractFaces(
  geometry: THREE.BufferGeometry,
): { centroid: THREE.Vector3; normal: THREE.Vector3 }[] {
  const pos = geometry.getAttribute("position");
  const index = geometry.getIndex();
  if (!index) return [];

  const triangles: { centroid: THREE.Vector3; normal: THREE.Vector3 }[] = [];

  for (let i = 0; i < index.count; i += 3) {
    const a = new THREE.Vector3().fromBufferAttribute(pos, index.getX(i));
    const b = new THREE.Vector3().fromBufferAttribute(pos, index.getX(i + 1));
    const c = new THREE.Vector3().fromBufferAttribute(pos, index.getX(i + 2));

    const centroid = new THREE.Vector3().add(a).add(b).add(c).divideScalar(3);
    const e1 = new THREE.Vector3().copy(b).sub(a);
    const e2 = new THREE.Vector3().copy(c).sub(a);
    const normal = new THREE.Vector3().crossVectors(e1, e2).normalize();
    const dir = centroid.clone().normalize();
    if (normal.dot(dir) < 0) normal.negate();

    triangles.push({ centroid, normal });
  }

  const faces: typeof triangles = [];
  const used = new Set<number>();

  for (let i = 0; i < triangles.length; i++) {
    if (used.has(i)) continue;
    used.add(i);

    const base = triangles[i];
    const avgCentroid = base.centroid.clone();
    let count = 1;

    for (let j = i + 1; j < triangles.length; j++) {
      if (used.has(j)) continue;
      if (triangles[j].normal.dot(base.normal) > 0.99) {
        used.add(j);
        avgCentroid.add(triangles[j].centroid);
        count++;
      }
    }

    faces.push({
      centroid: avgCentroid.divideScalar(count),
      normal: base.normal,
    });
  }

  return faces;
}

export function pairOppositeFaces(
  faces: { centroid: THREE.Vector3; normal: THREE.Vector3 }[],
): [number, number][] {
  const pairs: [number, number][] = [];
  const used = new Set<number>();

  for (let i = 0; i < faces.length; i++) {
    if (used.has(i)) continue;
    let best = -1;
    let bestDot = -Infinity;
    for (let j = i + 1; j < faces.length; j++) {
      if (used.has(j)) continue;
      const d = faces[i].normal.dot(faces[j].normal);
      if (d < bestDot) {
        bestDot = d;
        best = j;
      }
    }
    if (best !== -1) {
      used.add(i);
      used.add(best);
      pairs.push([i, best]);
    }
  }

  return pairs;
}

export function assignValues(
  faces: { centroid: THREE.Vector3; normal: THREE.Vector3 }[],
  maxValue: number,
): number[] {
  const pairs = pairOppositeFaces(faces);
  const values = new Array(faces.length).fill(0);

  pairs.forEach(([a, b], idx) => {
    const v1 = idx + 1;
    const v2 = maxValue + 1 - v1;
    values[a] = v1;
    values[b] = v2;
  });

  return values;
}

export function buildGetResult(
  faces: { centroid: THREE.Vector3; normal: THREE.Vector3 }[],
  faceValues: number[],
): (q: THREE.Quaternion) => number {
  const normals = faces.map((f) => ({
    value: 0,
    normal: f.normal.clone(),
  }));
  faceValues.forEach((v, i) => {
    normals[i].value = v;
  });

  return (q: THREE.Quaternion) => {
    const up = new THREE.Vector3(0, 1, 0);
    let best = faceValues[0] || 1;
    let maxDot = -Infinity;
    for (const n of normals) {
      const world = n.normal.clone().applyQuaternion(q);
      const d = world.dot(up);
      if (d > maxDot) {
        maxDot = d;
        best = n.value;
      }
    }
    return best;
  };
}
