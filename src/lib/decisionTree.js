// Simple Decision Tree for Attendance Classification
// Uses ml-cart (CART algorithm)
import { DecisionTreeClassifier } from 'ml-cart';

/**
 * Trains a decision tree on attendance data and predicts class for each student.
 * @param {Array} data - Array of student objects with days_absent, classes_missed, and label (optional)
 * @returns {Array} - Array of predictions with id, name, predictedLabel
 */
export function runAttendanceDecisionTree(data) {
  if (!Array.isArray(data) || data.length < 2) return [];

  // Prepare features and labels
  const features = data.map(s => [s.days_absent, s.classes_missed]);
  // Use kmeans label if available, else fallback to riskType or default
  const labels = data.map(s => s.kmeansLabel || s.riskType || 'Unknown');

  // Train decision tree
  const dt = new DecisionTreeClassifier();
  dt.train(features, labels);

  // Predict for all students
  const predictions = data.map((s, i) => {
    const pred = dt.predict([features[i]]);
    return {
      id: s.id,
      name: s.name,
      predictedLabel: Array.isArray(pred) ? pred[0] : pred,
      days_absent: s.days_absent,
      classes_missed: s.classes_missed
    };
  });

  return predictions;
}
