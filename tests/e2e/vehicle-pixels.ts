import type {Locator} from '@playwright/test';

export function vehiclePixels(canvas:Locator){
  // Exclude HTML overlays. The actual plinth and vehicle now share one canvas.
  return canvas.screenshot({style:`
    .vehicle-views, .vehicle-webgl { background: #000 !important; }
    .vehicle-scenery, .vehicle-views::before,
    .car-roundabout :is(.car-voice, .car-heart, .viewer-mode, .model-paints, .orbit-invitation) {
      visibility: hidden !important;
    }
  `});
}
