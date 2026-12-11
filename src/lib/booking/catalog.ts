export type Service = { id: string; label: string; minHours: number };
export type Extra = { id: string; label: string; description: string; priceEur: number };

export const SERVICES: Service[] = [
  { id: "transfert-aeroport", label: "Transfert aéroport ou gare", minHours: 2 },
  { id: "soiree", label: "Soirée", minHours: 3 },
  { id: "clip", label: "Tournage de clip", minHours: 3 },
  { id: "tournee", label: "Tournée", minHours: 3 },
  { id: "mise-a-disposition", label: "Mise à disposition", minHours: 3 },
];

export const EXTRAS: Extra[] = [
  { id: "champagne", label: "Champagne", description: "Une bouteille servie frappée à bord", priceEur: 120 },
  { id: "eclairage-ambiance", label: "Éclairage d'ambiance", description: "LED aux couleurs de votre soirée", priceEur: 60 },
  { id: "photographe", label: "Photographe", description: "Une heure de shooting à l'arrivée", priceEur: 250 },
  { id: "deco-anniversaire", label: "Décoration anniversaire", description: "Ballons, message personnalisé", priceEur: 90 },
  { id: "accueil-pancarte", label: "Accueil avec pancarte", description: "Le chauffeur vous attend à l'arrivée", priceEur: 30 },
  { id: "siege-enfant", label: "Siège enfant", description: "Sur demande, offert", priceEur: 0 },
];

export const serviceById = (id: string) => SERVICES.find((s) => s.id === id);
export const extraById = (id: string) => EXTRAS.find((e) => e.id === id);
