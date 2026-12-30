import { MAP_THEME as MAP } from './map-theme.js';

// The way along the streets ({ points, color }: engine/play/navigation.js) on a dark casing
export function drawRoute(ctx, route, toX, toY, width) {
  if (!route) return;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [i, p] of route.points.entries()) ctx[i ? 'lineTo' : 'moveTo'](toX(p.x), toY(p.z));
  ctx.strokeStyle = MAP.halo;
  ctx.lineWidth = width + 3;
  ctx.stroke();
  ctx.strokeStyle = route.color ?? MAP.route;
  ctx.lineWidth = width;
  ctx.stroke();
}

// Waypoint: a target in the route's colour
export function drawWaypoint(ctx, x, y, r, color = MAP.route) {
  ctx.fillStyle = MAP.halo;
  ctx.beginPath();
  ctx.arc(x, y, r + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = MAP.halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
}
