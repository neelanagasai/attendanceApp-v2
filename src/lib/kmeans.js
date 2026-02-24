// Simple 1D K-Means implementation for attendance/bunk percentages
// items: array of any
// k: number of clusters
// valueSelector: function to extract numeric value (e.g. attendance%) from each item
// Returns { centroids: number[], clusters: any[][] }

export function kmeans1D(items, k = 3, valueSelector = (x) => x, maxIterations = 50) {
  if (!Array.isArray(items) || items.length === 0 || k <= 0) {
    return { centroids: [], clusters: [] };
  }

  // Build working array with value + original index
  const points = items
    .map((item, index) => {
      const v = Number(valueSelector(item));
      return Number.isFinite(v) ? { value: v, index } : null;
    })
    .filter(Boolean);

  if (points.length === 0) {
    return { centroids: [], clusters: [] };
  }

  // If fewer points than clusters, just create one cluster per point
  const effectiveK = Math.min(k, points.length);

  // Sort by value for deterministic centroid init
  points.sort((a, b) => a.value - b.value);

  // Initialize centroids by picking evenly spaced samples
  const centroids = [];
  for (let i = 0; i < effectiveK; i++) {
    const pos = Math.round((i / (effectiveK - 1 || 1)) * (points.length - 1));
    centroids.push(points[pos].value);
  }

  let assignments = new Array(points.length).fill(0);

  const distance = (a, b) => Math.abs(a - b);

  for (let iter = 0; iter < maxIterations; iter++) {
    let changed = false;

    // Assign points to nearest centroid
    for (let i = 0; i < points.length; i++) {
      const v = points[i].value;
      let bestIdx = 0;
      let bestDist = distance(v, centroids[0]);
      for (let c = 1; c < effectiveK; c++) {
        const d = distance(v, centroids[c]);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = c;
        }
      }
      if (assignments[i] !== bestIdx) {
        assignments[i] = bestIdx;
        changed = true;
      }
    }

    // Recompute centroids
    const sums = new Array(effectiveK).fill(0);
    const counts = new Array(effectiveK).fill(0);

    for (let i = 0; i < points.length; i++) {
      const clusterIdx = assignments[i];
      sums[clusterIdx] += points[i].value;
      counts[clusterIdx] += 1;
    }

    let centroidChanged = false;
    for (let c = 0; c < effectiveK; c++) {
      if (counts[c] === 0) continue; // keep old centroid if empty
      const newCentroid = sums[c] / counts[c];
      if (Math.abs(newCentroid - centroids[c]) > 1e-3) {
        centroidChanged = true;
      }
      centroids[c] = newCentroid;
    }

    if (!changed && !centroidChanged) {
      break;
    }
  }

  // Build clusters using original items
  const clusters = Array.from({ length: effectiveK }, () => []);
  for (let i = 0; i < points.length; i++) {
    const clusterIdx = assignments[i];
    clusters[clusterIdx].push(items[points[i].index]);
  }

  return { centroids, clusters };
}