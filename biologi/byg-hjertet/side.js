// Siden «Byg hjertet og kredsløbet»: fælles motor fra /byg-motor/, figurer herfra.
import { start } from '../../byg-motor/side.js';
import * as figurer from './figurer.js';

start(figurer);

// Hjertet i 3D; tegningen i fig-hjertet.js er reserven, hvis WebGL ikke virker.
import { tilfoejHjerte3D } from './hjerte-visning.js';
tilfoejHjerte3D();
