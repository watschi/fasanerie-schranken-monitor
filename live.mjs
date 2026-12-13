import {collect} from './api.mjs'
const data=await collect()
console.log(data.warnings,data.checked,data.rows.map(t=>[t.name,new Date(t.time).toISOString().slice(11,16),t.fraction?.toFixed(3)]))
