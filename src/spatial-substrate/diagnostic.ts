import { Color3, Matrix, MeshBuilder, Scene, StandardMaterial, Vector3 } from "@babylonjs/core";
import { SpatialSubstrate } from "./substrate";

/**
 * In-world diagnostic for the fixed spatial substrate.
 * Hidden by default; press G or use the on-screen button to inspect it.
 */
export function installSubstrateDiagnostic(scene: Scene, parent: HTMLElement = document.body) {
  const substrate = new SpatialSubstrate({
    dimensions: [8, 2, 8],
    spacing: 2.5,
    origin: [-10, 1.5, -10],
  });
  const primaryLines: Vector3[][] = [];
  const diagonalLines: Vector3[][] = [];
  for (const edge of substrate.edges.values()) {
    const a = substrate.nodes.get(edge.endpoints[0])!;
    const b = substrate.nodes.get(edge.endpoints[1])!;
    const line = [new Vector3(...a.position), new Vector3(...b.position)];
    (edge.kind === "uniform-lattice-link" ? primaryLines : diagonalLines).push(line);
  }
  const primary = MeshBuilder.CreateLineSystem("substrate-primary-links", { lines: primaryLines }, scene);
  primary.color = new Color3(0.12, 0.82, 0.96);
  primary.isPickable = false;
  const diagonals = MeshBuilder.CreateLineSystem("substrate-tetrahedral-links", { lines: diagonalLines }, scene);
  diagonals.color = new Color3(0.95, 0.55, 0.18);
  diagonals.isPickable = false;

  const marker = MeshBuilder.CreateSphere("substrate-node-prototype", { diameter: 0.13, segments: 6 }, scene);
  const markerMaterial = new StandardMaterial("substrate-node-material", scene);
  markerMaterial.emissiveColor = new Color3(0.22, 0.82, 1);
  marker.material = markerMaterial;
  const matrices: number[] = [];
  for (const node of substrate.nodes.values()) {
    const matrix = MatrixForNode(node.position);
    matrices.push(...matrix);
  }
  marker.thinInstanceSetBuffer("matrix", new Float32Array(matrices), 16, true);
  marker.isPickable = false;
  marker.setEnabled(false);

  const panel = document.createElement("section");
  panel.id = "spatial-substrate-diagnostic";
  panel.setAttribute("aria-label", "Spatial substrate diagnostic");
  Object.assign(panel.style, {
    position: "fixed", right: "14px", top: "76px", zIndex: "30", width: "min(310px, calc(100vw - 28px))",
    padding: "12px 14px", border: "1px solid rgba(89,220,255,.45)", borderRadius: "10px",
    background: "rgba(10,17,28,.9)", color: "#d8f5ff", font: "12px/1.5 ui-monospace, SFMono-Regular, Consolas, monospace",
    boxShadow: "0 8px 30px rgba(0,0,0,.35)", display: "none", pointerEvents: "none",
  });
  const heading = document.createElement("strong");
  heading.textContent = "UNIVERSAL SPATIAL SUBSTRATE // LIVE";
  heading.style.cssText = "display:block;color:#70e7ff;letter-spacing:.06em;margin-bottom:7px";
  const stats = document.createElement("div");
  const legend = document.createElement("div");
  legend.style.cssText = "margin-top:8px;color:#a9c3d1";
  legend.textContent = "● nodes   ━ primary equal links   ━ tetrahedral diagonals";
  const state = document.createElement("div");
  state.style.cssText = "margin-top:7px;color:#f3c27d";
  panel.append(heading, stats, legend, state);
  parent.append(panel);

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.textContent = "SUBSTRATE [G]";
  toggle.setAttribute("aria-controls", panel.id);
  toggle.setAttribute("aria-expanded", "false");
  Object.assign(toggle.style, {
    position: "fixed", right: "14px", top: "14px", zIndex: "31", padding: "9px 12px",
    border: "1px solid rgba(89,220,255,.55)", borderRadius: "7px", background: "rgba(10,17,28,.88)",
    color: "#bcefff", font: "600 11px ui-monospace,monospace", letterSpacing: ".04em", cursor: "pointer",
  });
  parent.append(toggle);

  let visible = false;
  let elapsed = 0;
  const hotNode: readonly [number, number, number] = [4, 1, 4];
  substrate.setTemperatureAt(hotNode, 850);
  const setVisible = (next: boolean) => {
    visible = next;
    primary.isVisible = next;
    diagonals.isVisible = next;
    marker.setEnabled(next);
    panel.style.display = next ? "block" : "none";
    toggle.setAttribute("aria-expanded", String(next));
    toggle.textContent = next ? "HIDE SUBSTRATE [G]" : "SUBSTRATE [G]";
  };
  setVisible(false);
  toggle.addEventListener("click", () => setVisible(!visible));
  const keyHandler = (event: KeyboardEvent) => {
    if (event.key.toLowerCase() === "g" && !event.repeat && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement)) {
      setVisible(!visible);
    }
  };
  window.addEventListener("keydown", keyHandler);

  const update = (dt: number) => {
    elapsed += dt;
    if (elapsed >= 0.1) {
      substrate.step(elapsed, 0.12);
      elapsed = 0;
      if (visible) {
        const s = substrate.stats;
        const check = substrate.validate();
        stats.textContent = `nodes ${s.nodes} | edges ${s.edges}\nfaces ${s.faces} | tetrahedra ${s.tetrahedra}\nvolume ${s.totalVolume.toFixed(2)} | sim t ${substrate.time.toFixed(2)}s\nspacing ${substrate.config.spacing} | primary degree ≤ 6`;
        state.textContent = `topology: ${check.valid ? "VALID" : "INVALID"} | hot node: ${substrate.nodes.get("node:4,1,4")?.state.temperature.toFixed(1)} K`;
      }
    }
  };
  return {
    substrate,
    update,
    setVisible,
    dispose() {
      window.removeEventListener("keydown", keyHandler);
      primary.dispose(); diagonals.dispose(); marker.dispose(); panel.remove(); toggle.remove();
    },
  };
}

function MatrixForNode(position: readonly [number, number, number]): number[] {
  const m = Matrix.Identity();
  m.setTranslation(new Vector3(...position));
  return Array.from(m.m);
}
