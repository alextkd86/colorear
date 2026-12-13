// Dibujos originales incluidos en la app (carpeta drawings/), por categorías.
export const CATEGORIES = [
  { id: 'luchadores', name: 'Luchadores' },
  { id: 'princesas', name: 'Princesas' },
  { id: 'otros', name: 'Más dibujos' },
];

const LIST = [
  ['luchador_punetazo', 'Puñetazo', 'luchadores'],
  ['batalla_punos', 'Batalla', 'luchadores'],
  ['luchadora_patada', 'Patada voladora', 'luchadores'],
  ['luchador_poder', 'Máximo poder', 'luchadores'],
  ['contra_robot', 'Contra el robot', 'luchadores'],
  ['guerrero_dragon', 'Guerrero y dragón', 'luchadores'],
  ['ninja_salto', 'Ninja', 'luchadores'],
  ['entrenamiento', 'Entrenamiento', 'luchadores'],
  ['maestro', 'El maestro', 'luchadores'],
  ['amigos_luchadores', 'Compañeros', 'luchadores'],
  ['superheroe', 'Superhéroe', 'luchadores'],

  ['princesa_jardin', 'Princesa del jardín', 'princesas'],
  ['princesa_baile', 'Princesa bailarina', 'princesas'],
  ['princesa_unicornio', 'Princesa y unicornio', 'princesas'],
  ['princesa_sirena', 'Princesa sirena', 'princesas'],
  ['princesa_hada', 'Princesa hada', 'princesas'],
  ['princesa_retrato', 'Retrato de princesa', 'princesas'],
  ['princesa_gatito', 'Princesa y gatito', 'princesas'],
  ['princesa_tarta', 'Cumpleaños', 'princesas'],
  ['princesa_noche', 'Princesa de la noche', 'princesas'],
  ['princesas_amigas', 'Princesas amigas', 'princesas'],
  ['princesa', 'Princesa', 'princesas'],
  ['castillo', 'Castillo', 'princesas'],
  ['unicornio', 'Unicornio', 'princesas'],
  ['mariposa', 'Mariposa', 'princesas'],

  ['dragon', 'Dragón', 'otros'],
  ['cohete', 'Cohete', 'otros'],
  ['robot', 'Robot', 'otros'],
  ['dinosaurio', 'Dinosaurio', 'otros'],
  ['coche', 'Coche de carreras', 'otros'],
];

export const BUILTIN = LIST.map(([id, name, cat]) => ({ id, name, cat, builtin: true, src: `drawings/${id}.svg` }));
