// Shader Pad — © 2026 Tiny Moosh Games Inc.
// The dim header at the top of the pane: the lines added above the user's code, with each
// uniform's live value shown beside its declaration, refreshed a few times a second.

import { declarationWidth, formatUniform, headerRows, type UniformValues } from "./uniformReadout";

export const REFRESH_MS = 200;

export function createHeaderView(el: HTMLElement, header: string, read: () => UniformValues): void {
  const rows = headerRows(header);
  const width = declarationWidth(rows);
  const cells: { name: NonNullable<(typeof rows)[number]["uniform"]>; value: HTMLElement }[] = [];

  el.replaceChildren(
    ...rows.map((row) => {
      const line = document.createElement("span");
      line.className = "hrow";
      if (!row.uniform) {
        line.textContent = row.text;
        return line;
      }
      const decl = document.createElement("span");
      decl.textContent = row.text.padEnd(width) + "  // ";
      const value = document.createElement("span");
      value.className = "uval";
      value.dataset.uniform = row.uniform; // lets scripts read a value by name
      line.append(decl, value);
      cells.push({ name: row.uniform, value });
      return line;
    }),
  );

  const refresh = (): void => {
    const v = read();
    for (const c of cells) {
      c.value.textContent = formatUniform(c.name, v);
      if (c.name === "uMouse") c.value.classList.toggle("pressed", v.uMouse[2] > 0);
    }
  };
  refresh();
  setInterval(refresh, REFRESH_MS);
}
