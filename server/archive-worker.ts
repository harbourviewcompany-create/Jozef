import {workerData} from 'node:worker_threads';
import {rotate} from './rotation.js';

const {database,root}=workerData as {database:string;root:string};
rotate(database,root);
