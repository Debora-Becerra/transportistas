/*
 * TARIFAS POR PAQUETE — archivo central y único para editar montos.
 * ------------------------------------------------------------------
 * - Cambiar el monto de un nivel actualiza todas las localidades de ese nivel.
 * - Para mover una localidad a otro nivel, cambiar su "nivel".
 * - El contenido entre llaves es JSON válido: mantener comillas dobles y comas.
 * - Se carga como script (no con fetch) para que la página funcione también
 *   abierta directamente desde el disco.
 *
 * Fuente: Mapa2026.png (mapa de tarifas original, conservado como respaldo).
 */
window.FIXY_TARIFAS = {
  "fuente": "Mapa2026.png",
  "niveles": [
    { "id": "n1", "monto": 2255 },
    { "id": "n2", "monto": 2904 },
    { "id": "n3", "monto": 3581 },
    { "id": "n4", "monto": 4537 }
  ],

  "rango_destacado": {
    "desde": 2255,
    "hasta": 4538,
    "_pendiente": "El mapa original indica $4537 y el texto original de la página indica $4.538. Se conservan ambos valores tal como estaban hasta que Fixy confirme cuál es el correcto."
  },

  "regiones": {
    "caba":  "CABA",
    "norte": "Zona Norte",
    "oeste": "Zona Oeste",
    "sur":   "Zona Sur"
  },

  "zonas": {
    "caba":                  { "nombre": "CABA",                  "region": "caba",  "nivel": "n1" },

    "san-isidro":            { "nombre": "San Isidro",            "region": "norte", "nivel": "n2" },
    "vicente-lopez":         { "nombre": "Vicente López",         "region": "norte", "nivel": "n2" },
    "san-martin":            { "nombre": "San Martín",            "region": "norte", "nivel": "n2" },
    "san-fernando":          { "nombre": "San Fernando",          "region": "norte", "nivel": "n3" },
    "tigre":                 { "nombre": "Tigre",                 "region": "norte", "nivel": "n3" },
    "san-miguel":            { "nombre": "San Miguel",            "region": "norte", "nivel": "n3" },
    "malvinas-argentinas":   { "nombre": "Malvinas Argentinas",   "region": "norte", "nivel": "n3" },
    "jose-c-paz":            { "nombre": "José C. Paz",           "region": "norte", "nivel": "n3" },
    "pilar":                 { "nombre": "Pilar",                 "region": "norte", "nivel": "n3" },
    "escobar":               { "nombre": "Escobar",               "region": "norte", "nivel": "n3" },
    "exaltacion-de-la-cruz": { "nombre": "Exaltación de la Cruz", "region": "norte", "nivel": "n4" },
    "campana":               { "nombre": "Campana",               "region": "norte", "nivel": "n4" },
    "zarate":                { "nombre": "Zárate",                "region": "norte", "nivel": "n4" },

    "tres-de-febrero":       { "nombre": "Tres de Febrero",       "region": "oeste", "nivel": "n2" },
    "hurlingham":            { "nombre": "Hurlingham",            "region": "oeste", "nivel": "n2" },
    "ituzaingo":             { "nombre": "Ituzaingó",             "region": "oeste", "nivel": "n2" },
    "moron":                 { "nombre": "Morón",                 "region": "oeste", "nivel": "n2" },
    "la-matanza-noreste":    { "nombre": "La Matanza (sector noreste)", "region": "oeste", "nivel": "n2", "aproximado": true },
    "la-matanza-suroeste":   { "nombre": "La Matanza (sector suroeste)", "region": "oeste", "nivel": "n3", "aproximado": true },
    "moreno":                { "nombre": "Moreno",                "region": "oeste", "nivel": "n3" },
    "merlo":                 { "nombre": "Merlo",                 "region": "oeste", "nivel": "n3" },
    "general-rodriguez":     { "nombre": "General Rodríguez",     "region": "oeste", "nivel": "n4" },
    "lujan":                 { "nombre": "Luján",                 "region": "oeste", "nivel": "n4" },
    "marcos-paz":            { "nombre": "Marcos Paz",            "region": "oeste", "nivel": "n4" },
    "general-las-heras":     { "nombre": "General Las Heras",     "region": "oeste", "nivel": "n4" },

    "avellaneda":            { "nombre": "Avellaneda",            "region": "sur",   "nivel": "n2" },
    "lanus":                 { "nombre": "Lanús",                 "region": "sur",   "nivel": "n2" },
    "lomas-de-zamora":       { "nombre": "Lomas de Zamora",       "region": "sur",   "nivel": "n2" },
    "quilmes":               { "nombre": "Quilmes",               "region": "sur",   "nivel": "n2" },
    "almirante-brown":       { "nombre": "Almirante Brown",       "region": "sur",   "nivel": "n3" },
    "esteban-echeverria":    { "nombre": "Esteban Echeverría",    "region": "sur",   "nivel": "n3" },
    "ezeiza":                { "nombre": "Ezeiza",                "region": "sur",   "nivel": "n3" },
    "florencio-varela":      { "nombre": "Florencio Varela",      "region": "sur",   "nivel": "n3" },
    "berazategui":           { "nombre": "Berazategui",           "region": "sur",   "nivel": "n3" },
    "presidente-peron":      { "nombre": "Presidente Perón",      "region": "sur",   "nivel": "n4" },
    "san-vicente":           { "nombre": "San Vicente",           "region": "sur",   "nivel": "n4" },
    "canuelas":              { "nombre": "Cañuelas",              "region": "sur",   "nivel": "n4" },
    "coronel-brandsen":      { "nombre": "Coronel Brandsen",      "region": "sur",   "nivel": "n4" },
    "la-plata":              { "nombre": "La Plata",              "region": "sur",   "nivel": "n4" },
    "ensenada":              { "nombre": "Ensenada",              "region": "sur",   "nivel": "n4" },
    "berisso":               { "nombre": "Berisso",               "region": "sur",   "nivel": "n4" }
  },

  "notas": {
    "la-matanza": "En el mapa original La Matanza tiene dos tarifas. El límite entre ambos sectores se reconstruyó a partir de ese mapa y es aproximado.",
    "general": "Las tarifas pueden variar según la zona asignada y la demanda."
  }
};
