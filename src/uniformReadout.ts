// Shader Pad — © 2026 Tiny Moosh Games Inc.
// Debug view of the uniforms: splits the automatic header into rows and formats the live
// value of each uniform for display beside its declaration.

/** The values sent to the shader on the most recent frame. */
export interface UniformValues {
  uTime: number;
  uResolution: [number, number];
  uMouse: [number, number, number];
}

export interface HeaderRow {
  /** The header line, e.g. "uniform float uTime;". */
  text: string;
  /** The uniform it declares, or null for other lines (#version, precision, out). */
  uniform: keyof UniformValues | null;
}

const KNOWN = new Set<string>(["uTime", "uResolution", "uMouse"]);
const UNIFORM_DECL = /^uniform\s+\w+\s+(\w+)\s*;/;

/** One row per header line, marking the lines that declare a uniform we can show. */
export function headerRows(header: string): HeaderRow[] {
  return header
    .trimEnd()
    .split("\n")
    .map((text) => {
      const name = UNIFORM_DECL.exec(text)?.[1];
      return { text, uniform: name && KNOWN.has(name) ? (name as keyof UniformValues) : null };
    });
}

/** The live value as shown in the header: seconds to 2 decimals, pixels as whole numbers. */
export function formatUniform(name: keyof UniformValues, v: UniformValues): string {
  switch (name) {
    case "uTime":
      return v.uTime.toFixed(2);
    case "uResolution":
      return `(${v.uResolution.map(Math.round).join(", ")})`;
    case "uMouse":
      return `(${v.uMouse.map(Math.round).join(", ")})`;
  }
}

/** Width to pad declarations to, so the values line up in one column. */
export function declarationWidth(rows: HeaderRow[]): number {
  return Math.max(0, ...rows.filter((r) => r.uniform).map((r) => r.text.length));
}
