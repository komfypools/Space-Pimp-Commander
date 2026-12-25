import { StartMesher } from "@divinevoxel/vlox/Init/StartMesher";

async function startMesherWorker() {
  await StartMesher({});
}
startMesherWorker().catch((error) => setTimeout(() => { throw error; }));
