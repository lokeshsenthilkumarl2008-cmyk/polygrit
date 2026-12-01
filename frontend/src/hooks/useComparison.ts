import { useState } from "react";
import type { ComparisonResult } from "../types";

let comparisonId = 0;

export function useComparison() {
  const [results, setResults] = useState<ComparisonResult[]>([]);
  const [isComparing, setIsComparing] = useState(false);

  const addResult = (result: Omit<ComparisonResult, "id">) => {
    setResults((prev) => [...prev, { ...result, id: ++comparisonId }]);
  };

  const clearResults = () => setResults([]);

  return { results, isComparing, setIsComparing, addResult, clearResults };
}