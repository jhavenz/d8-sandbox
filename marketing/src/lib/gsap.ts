import { gsap } from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(MotionPathPlugin);
}

export { gsap };
export { useGSAP } from '@gsap/react';
