import { StartMesher } from "@divinevoxel/vlox/Init/StartMesher";
StartMesher({}).then(() => console.log("SPC Vlox mesher started")).catch(error => { setTimeout(() => { throw error; }); });