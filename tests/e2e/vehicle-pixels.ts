import type {Locator} from '@playwright/test';

export function vehiclePixels(canvas:Locator){
  // Measure only the GPU frame. Keep the same real camera, pose and paint.
  return canvas.screenshot({style:`
    .vehicle-views, .vehicle-webgl { background: #000 !important; }
    .seafront .pier-header,.vehicle-views::after,.vehicle-views>:not(.vehicle-frame),.vehicle-profile,
    .vehicle-scenery, .vehicle-views::before,
    .car-roundabout :is(.car-voice, .car-heart, .viewer-mode, .model-paints, .orbit-invitation) {
      visibility: hidden !important;
    }
  `});
}
