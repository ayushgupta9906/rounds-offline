import {openDatabaseSync} from "expo-sqlite";
import {openLog} from "./store";
export default openLog(openDatabaseSync("rounds.db"));
