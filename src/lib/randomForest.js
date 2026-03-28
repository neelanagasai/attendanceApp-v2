import { RandomForestClassifier } from 'ml-random-forest';

/**
 * Trains an ensemble of Random Forest trees on sequential attendance data.
 * @param {Array} data - Array of student objects containing 'daily_pattern'
 * @returns {Array} - Array of predictions with id and predictedLabel
 */
export function runAttendanceRandomForest(data) {
  if (!Array.isArray(data) || data.length < 2) return [];

  // Determine the max sequence length across all students
  const maxPatternLength = Math.max(...data.map(s => (s.daily_pattern || []).length));

  // 1. Prepare features (X): Feeding the EXACT daily check sequence [0, 2, 1, 2...]
  // The trees will natively learn things like "If Feature 4 (Day 5) is 0 (Absent)..."
  const features = data.map(s => {
      let pattern = s.daily_pattern || [];
      // Pad sequences so every student has an identically sized feature array
      while (pattern.length < maxPatternLength) pattern.push(2); 
      return pattern;
  });

  // 2. Prepare labels (Y): Fallback onto the K-Means Baseline
  const labels = data.map(s => s.kmeansLabel || s.riskType || 'Regular Performer');

  const uniqueLabels = new Set(labels);
  if (uniqueLabels.size < 2) {
    return data.map(s => ({
      id: s.id,
      predictedLabel: labels[0]
    }));
  }

  // 3. Configure the Random Forest for deep sequential data
  const options = {
    seed: 42,
    maxFeatures: Math.max(1, Math.floor(Math.sqrt(maxPatternLength))), // Standard classification feature sampling
    replacement: true,
    nEstimators: 50 // Increased to 50 trees to thoroughly process the daily sequences
  };

  const rf = new RandomForestClassifier(options);
  rf.train(features, labels);

  // 4. Generate Predictions from the ensemble
  return data.map((s, i) => {
    const pred = rf.predict([features[i]]);
    return {
      id: s.id,
      predictedLabel: Array.isArray(pred) ? pred[0] : pred
    };
  });
}