import type { FormDef } from '../types';
import { ginkgo } from './ginkgo';
import { heron } from './heron';
import { koi } from './koi';

/** The hero's forms, in the order they appear. */
export const FORMS: FormDef[] = [koi, heron, ginkgo];
