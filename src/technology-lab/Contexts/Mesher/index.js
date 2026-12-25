import { StartMesher } from "@divinevoxel/vlox/Init/StartMesher";
StartMesher({}).catch(error => { setTimeout(() => { throw error; }); });