import { neuro } from './neuro';
import { cardio } from './cardio';
import { respiratorio } from './respiratorio';
import { digestivo } from './digestivo';
import { urogenital } from './urogenital';
import { musculo } from './musculo';
import { orl } from './orl';
import { piel } from './piel';
import { toxicos } from './toxicos';
import { psiquiatrico } from './psiquiatrico';
import { general } from './general';

export const MOTIVOS = [
  ...neuro,
  ...cardio,
  ...respiratorio,
  ...digestivo,
  ...urogenital,
  ...musculo,
  ...orl,
  ...piel,
  ...toxicos,
  ...psiquiatrico,
  ...general,
];
