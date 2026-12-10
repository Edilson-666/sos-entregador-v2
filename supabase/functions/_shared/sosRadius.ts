// Alcance do SOS: só entregadores até esta distância recebem o alarme.
// Precisa ser igual a SOS_RADIUS_KM do app (src/lib/geo.js).
export const SOS_RADIUS_KM = 2;
// Folga para o GPS, que pode errar algumas centenas de metros.
export const SOS_RADIUS_TOLERANCE_KM = 0.5;
