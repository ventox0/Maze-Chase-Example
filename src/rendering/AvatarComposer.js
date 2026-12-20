// Şapkaların arka kısmı karakterin arkasında kalır; yalnızca alın ve dış kenarlar
// öne gelir. Maskeler ve vizörler ise bilinçli olarak yüzün önünde kullanılır.
import { AVATAR_SIZE } from "./AvatarLayout.js";

export const FACE_ACCESSORIES = new Set([
  "astronaut", "gas_mask", "cyber_visor", "spartan_helm", "fire_helmet", "snorkel_mask",
]);

export function drawAvatar(context, body, hat, layout, head) {
  const b = layout.body, h = layout.hat;
  const drawBody = () => context.drawImage(body, b.x, b.y, b.width, b.height);
  const drawHat = () => context.drawImage(hat, h.x, h.y, h.width, h.height);
  if (!h || !hat) { drawBody(); return; }
  if (FACE_ACCESSORIES.has(head)) { drawBody(); drawHat(); return; }

  drawHat();
  drawBody();
  // Alın üstündeki kumaş önde, göz ve ağız bölgesi arkada kalır.
  const face = layout.face, ry = face.radiusY || face.radius;
  context.save();
  context.beginPath();
  context.rect(0, 0, AVATAR_SIZE, Math.max(0, face.y - ry * 0.66));
  context.clip();
  drawHat();
  context.restore();
}
