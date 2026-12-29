// Opt-in one-shot for an operator scheduler. No archive signing key is loaded.
import {acquireCloudBackup,httpsExportTransport} from '../.typed-build/server/cloud-backup.js';
const [origin,world,spool,capacity]=process.argv.slice(2);
const code=process.env.VALLEY_SETUP_CODE;
if(!origin||!world||!spool||!capacity||!code)throw Error('Supply HTTPS origin, expected world, private spool, capacity bytes and VALLEY_SETUP_CODE');
console.log(JSON.stringify(await acquireCloudBackup(spool,world,httpsExportTransport(origin,code),Number(capacity))));
