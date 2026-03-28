// Advanced 2D K-Means implementation for Behavioral Profiling
// items: array of objects (e.g., students)
// k: number of clusters (Defaulting to 4 for Behavioral Personas)
// valueSelector: function to extract {x, y} coordinates from each item
// Returns { centroids: {x, y}[], clusters: any[][] }

export function kmeans2D(items, k = 4, valueSelector = (item) => ({ x: 0, y: 0 }), maxIterations = 50) {
  if (!Array.isArray(items) || items.length === 0 || k <= 0) {
    return { centroids: [], clusters: [] };
  }

  // 1. Build working array extracting x, y values + original index
  const points = items
    .map((item, index) => {
      const { x, y } = valueSelector(item);
      // Ensure both x and y are valid, finite numbers
      return (Number.isFinite(x) && Number.isFinite(y)) ? { x, y, index } : null;
    })
    .filter(Boolean);

  if (points.length === 0) {
    return { centroids: [], clusters: [] };
  }

  // 2. If fewer points than requested clusters, cap the number of clusters
  const effectiveK = Math.min(k, points.length);

  // 3. Sort by combined value for deterministic centroid initialization
  points.sort((a, b) => (a.x + a.y) - (b.x + b.y));

  // 4. Initialize centroids by picking evenly spaced samples across the sorted data
  const centroids = [];
  for (let i = 0; i < effectiveK; i++) {
    const pos = Math.round((i / (effectiveK - 1 || 1)) * (points.length - 1));
    centroids.push({ x: points[pos].x, y: points[pos].y });
  }

  let assignments = new Array(points.length).fill(0);

  // 2D Euclidean Distance formula
  const distance = (p1, p2) => Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));

  for (let iter = 0; iter < maxIterations; iter++) {
    let changed = false;

    // 5. Assign points to the nearest centroid
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      let bestIdx = 0;
      let bestDist = distance(p, centroids[0]);
      
      for (let c = 1; c < effectiveK; c++) {
        const d = distance(p, centroids[c]);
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

    // 6. Recompute centroids based on the average X and Y of their assigned points
    const sumsX = new Array(effectiveK).fill(0);
    const sumsY = new Array(effectiveK).fill(0);
    const counts = new Array(effectiveK).fill(0);

    for (let i = 0; i < points.length; i++) {
      const clusterIdx = assignments[i];
      sumsX[clusterIdx] += points[i].x;
      sumsY[clusterIdx] += points[i].y;
      counts[clusterIdx] += 1;
    }

    let centroidChanged = false;
    for (let c = 0; c < effectiveK; c++) {
      if (counts[c] === 0) continue; // Keep old centroid if no points are assigned to it
      
      const newX = sumsX[c] / counts[c];
      const newY = sumsY[c] / counts[c];
      
      // Check if the centroid moved significantly
      if (Math.abs(newX - centroids[c].x) > 1e-3 || Math.abs(newY - centroids[c].y) > 1e-3) {
        centroidChanged = true;
      }
      centroids[c] = { x: newX, y: newY };
    }

    // 7. Check for convergence (if no points changed clusters and centroids didn't move)
    if (!changed && !centroidChanged) {
      break;
    }
  }

  // 8. Build the final clusters using the original items
  const clusters = Array.from({ length: effectiveK }, () => []);
  for (let i = 0; i < points.length; i++) {
    const clusterIdx = assignments[i];
    clusters[clusterIdx].push(items[points[i].index]);
  }

  return { centroids, clusters };
}