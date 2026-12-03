// Capturas de revisión (1280 y 390) de los sitios de muestra: node scripts/screenshots.mjs <carpeta> [prefijo, p. ej. basalto]
import { chromium } from "@playwright/test";
const out = process.argv[2];
const b = await chromium.launch();
const pages = [['indice','/es/muestras'],['inicio','/es/muestras/tierra-alta'],['ficha','/es/muestras/tierra-alta/producto/jarron-ceniza'],['clinica','/es/muestras/clinica-alba'],['agenda','/es/muestras/clinica-alba/agenda'],['privacidad','/es/muestras/clinica-alba/privacidad'],['creditos','/es/muestras/creditos'],['carrito','/es/muestras/tierra-alta/carrito'],['basalto-inicio','/es/muestras/grupo-basalto'],['basalto-portafolio','/es/muestras/grupo-basalto/proyectos'],['basalto-ficha','/es/muestras/grupo-basalto/proyectos/torre-sauce'],['basalto-cotizacion','/es/muestras/grupo-basalto/cotizacion'],['rivera-inicio','/es/muestras/rivera-ochoa'],['rivera-calculadora','/es/muestras/rivera-ochoa/calculadora'],['rivera-blog','/es/muestras/rivera-ochoa/blog'],['rivera-articulo','/es/muestras/rivera-ochoa/blog/orden-documental-antes-de-cerrar-el-mes'],['rivera-asesoria','/es/muestras/rivera-ochoa/asesoria'],['polar-inicio','/es/muestras/academia-polar'],['polar-cursos','/es/muestras/academia-polar/cursos'],['polar-inscripcion','/es/muestras/academia-polar/inscripcion']].filter(([n]) => !process.argv[3] || n.startsWith(process.argv[3]));
for (const [w,h] of [[1280,800],[390,844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  for (const [n,u] of pages) { await p.goto((process.env.BASE_URL ?? 'http://localhost:4321')+u,{waitUntil:'networkidle'}); await p.screenshot({path:`${out}/${n}-${w}.png`, fullPage: n!=='inicio' || true}); }
  await p.close();
}
await b.close();
