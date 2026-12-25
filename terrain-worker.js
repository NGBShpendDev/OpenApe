import {generateGrid} from './terrain-grid.js'
const grid=generateGrid()
self.postMessage(grid,Object.values(grid).map(array=>array.buffer))
