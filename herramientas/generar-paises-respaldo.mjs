// Lista local de RESPALDO (no actualizada) para cuando REST Countries no responde.
import { writeFileSync } from 'node:fs';
const p = [['MX', 'México', 'MXN'], ['US', 'Estados Unidos', 'USD'], ['CA', 'Canadá', 'CAD'], ['ES', 'España', 'EUR'], ['FR', 'Francia', 'EUR'], ['DE', 'Alemania', 'EUR'],
  ['IT', 'Italia', 'EUR'], ['PT', 'Portugal', 'EUR'], ['NL', 'Países Bajos', 'EUR'], ['BE', 'Bélgica', 'EUR'], ['IE', 'Irlanda', 'EUR'], ['GB', 'Reino Unido', 'GBP'],
  ['CO', 'Colombia', 'COP'], ['AR', 'Argentina', 'ARS'], ['CL', 'Chile', 'CLP'], ['PE', 'Perú', 'PEN'], ['BR', 'Brasil', 'BRL'], ['EC', 'Ecuador', 'USD'],
  ['SV', 'El Salvador', 'USD'], ['PA', 'Panamá', 'PAB,USD'], ['GT', 'Guatemala', 'GTQ'], ['CR', 'Costa Rica', 'CRC'], ['JP', 'Japón', 'JPY'], ['CN', 'China', 'CNY'],
  ['AU', 'Australia', 'AUD'], ['CH', 'Suiza', 'CHF']];
writeFileSync('datos/paises-respaldo.json', JSON.stringify(p.map(([codigo, nombre, m]) => ({ codigo, nombre, monedas: m.split(',') })), null, 2) + '\n');
console.log(`${p.length} países de respaldo`);
