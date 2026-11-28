export interface BaseAlgorithm {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly tagline: string;
  readonly description: string;
  readonly howItWorks: readonly string[];
  readonly strengths: readonly string[];
  readonly weaknesses: readonly string[];
  readonly whenToUse: string;
  readonly tuningNotes: string;
  readonly complexity: string;
  readonly pseudocode?: string;
}
