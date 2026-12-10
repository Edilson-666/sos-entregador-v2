// Alcance do SOS: só entregadores até esta distância recebem o alarme.
// Precisa ser igual a SOS_RADIUS_KM do app (src/lib/geo.js).
export const SOS_RADIUS_KM = 2;
// Se ninguém estiver dentro de SOS_RADIUS_KM, o SOS procura até esta distância.
// Igual a SOS_RADIUS_EXTENDED_KM do app.
export const SOS_RADIUS_EXTENDED_KM = 5;
// Folga para o GPS, que pode errar algumas centenas de metros.
export const SOS_RADIUS_TOLERANCE_KM = 0.5;
