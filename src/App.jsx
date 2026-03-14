/**
 * ============================================================================
 * 📊 MIS FINANZAS - DASHBOARD INTELIGENTE
 * * 👨‍💻 Desarrollado por: Kevin Fernando Daza Amaya
 * ©️ Todos los derechos reservados - 2026.
 * * ⚠️ ADVERTENCIA LEGAL: 
 * El código fuente, diseño y lógica de esta aplicación son propiedad 
 * intelectual exclusiva de su creador. Queda estrictamente prohibida su 
 * copia, reproducción, clonación, distribución o uso comercial sin 
 * la autorización previa y por escrito del autor.
 * ============================================================================
 */
import { useState, useRef, useCallback } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid,
} from "recharts";

// ─── CATEGORÍAS ─────────────────────────────────────────────────────────────
const CATS = [
  { key:"alimentacion",    label:"Alimentación",   color:"#f59e0b", icon:"🍔",
    kw:["rappi","domicilio","restaurante","comida","mcdonald","kfc","subway","pizza","burger","starbucks","cafe","mercado","fruver","panaderia","heladeria","d1","ara","jeronimo","pasteur","market","delicias","dollarcity","alejandro","papale","batifresh","glampi","botanico","perritos","sabor a peru","listo","tienda","exito","carulla","jumbo","la 14","olimpica","tu super","crepes","hakuna","helado","volar cafe","cocin"] },
  { key:"transporte",      label:"Transporte",     color:"#3b82f6", icon:"🚌",
    kw:["uber","didi","taxi","transmilenio","sitp","rides","civica","recarga civica","dlo didi","dlo uber","cabify","dl didi","didi rides","recarga de tarjeta civica","tarjeta civica"] },
  { key:"servicios",       label:"Servicios",      color:"#8b5cf6", icon:"💡",
    kw:["epm","codensa","acueducto","gas natural","internet","claro","tigo","movistar","etb","wom","netflix","spotify","disney","amazon","youtube","apple com","google","microsoft","suscripcion","tecnipagos","colombiana de","compania","pse en","compra pse","pago pse","pago suc virt tc","pago autom tc","swissjust","aportes en linea","acrecer","energetica","comision retiro","impto gobierno","gou payments","partners telecom","pago emi","fondo de emplead","prov fondo"] },
  { key:"salud",           label:"Salud",          color:"#ec4899", icon:"🏥",
    kw:["farmacia","drogueria","clinica","hospital","medico","laboratorio","cruz verde","cafam","eps","emi antioquia","drog ","drogueria"] },
  { key:"educacion",       label:"Educación",      color:"#06b6d4", icon:"📚",
    kw:["universidad","colegio","matricula","curso","libro","sena","eafit","icetex","notaria","corporacion interact"] },
  { key:"entretenimiento", label:"Entretenim.",    color:"#10b981", icon:"🎬",
    kw:["cine","teatro","concierto","bar","discoteca","steam","playstation","xbox","estadio","bold","miniso","aventurate","artesentid"] },
  { key:"ropa",            label:"Ropa",           color:"#f43f5e", icon:"👗",
    kw:["zara","studio f","tennis","adidas","nike","falabella","alkosto","zapatos","moda","offcorss","arturo calle","calzatodo","variedades","yanbal"] },
  { key:"hogar",           label:"Hogar",          color:"#84cc16", icon:"🏠",
    kw:["homecenter","easy","ikea","muebles","ferreteria","arriendo","administracion","ferremagicos","pin brother"] },
  { key:"transferencias",  label:"Transferencias", color:"#94a3b8", icon:"💸",
    kw:["envio con bre","recibi por bre","remesa","retiro en corres","recarga desde","transferencia a nequi","transferencias a nequi","transf qr","transf a ","transferencia cta","transferencia tc","transf de ","retiro cajero","retiro corresponsal","consignacion","pago de nomi","nequi cristian","obdin","transf qr nequi"] },
  { key:"otros",           label:"Otros",          color:"#64748b", icon:"📦", kw:[] },
];

function categorizar(desc) {
  const d = (desc || "").toLowerCase();
  for (const c of CATS) {
    if (c.key === "otros") continue;
    if (c.kw.some(k => d.includes(k))) return c.key;
  }
  return "otros";
}

const IGNORAR_RE = [
  /gravamen al movimiento/i,
  /gravamen financiero/i,
  /reverso gravamen/i,
  /reverso compra en uber/i,
  /reverso compra en/i,
  /pago de intereses/i,
  /dev dlo microsoft/i,
  /^fecha del movimiento/i,
  /^descripci/i,
  /^saldo anterior/i,
  /^total (abonos|cargos)/i,
  /^saldo promedio/i,
  /^valor de intereses/i,
  /^retefuente/i,
  /^cuentas por cobrar/i,
  /^resumen$/i,
  // Bancolombia específicos
  /^abono intereses ahorros/i,
  /^fin estado de cuenta/i,
  /^estado de cuenta/i,
];
const esRuido = d => IGNORAR_RE.some(r => r.test((d || "").trim()));

function parseNum(s) {
  if (!s) return NaN;
  s = String(s).replace(/\s/g, "");
  const neg = s.includes("-") || (s.startsWith("(") && s.endsWith(")"));
  s = s.replace(/[$()]/g, "").replace(/-/g, "");
  if (!s || !/\d/.test(s)) return NaN;
  let n;
  if (/,\d{1,2}$/.test(s))       n = parseFloat(s.replace(/\./g, "").replace(",", "."));
  else if (/\.\d{1,2}$/.test(s)) n = parseFloat(s.replace(/,/g, ""));
  else                           n = parseFloat(s.replace(/[,.]/g, ""));
  return isNaN(n) ? NaN : (neg ? -Math.abs(n) : n);
}

const RE_FECHA        = /(\d{2}[\/\-\.]\d{2}[\/\-\.]\d{4})/;
const RE_FECHA_YYYY   = /\d{4}[\/\-\.]\d{2}[\/\-\.]\d{2}/;
// Fecha Bancolombia: D/MM o DD/MM (sin año)
const RE_FECHA_BANCO  = /^(\d{1,2})\/(\d{2})$/;
// Monto Bancolombia: número con comas y punto decimal, puede ser negativo, sin $
const RE_MONTO_BANCO  = /^-?\d{1,3}(?:,\d{3})*\.\d{2}$/;
const RE_MONTO        = /\$?\s*-?\s*\d{1,3}(?:[,\.]\d{3})*[,\.]\d{2}/g;
const RE_MONTO_INT    = /\$?\s*-?\s*\d{1,3}(?:[,\.]\d{3})+/g;

function preprocess(items) {
  if (!items.length) return items;
  const sorted = [...items].sort((a, b) => {
    if (a.page !== b.page) return a.page - b.page;
    if (Math.abs(a.y - b.y) > 3) return b.y - a.y;
    return a.x - b.x;
  });
  const out = [];
  let i = 0;
  while (i < sorted.length) {
    const cur  = sorted[i];
    const next = i + 1 < sorted.length ? sorted[i + 1] : null;
    const frag = next &&
      cur.page === next.page &&
      Math.abs(cur.y - next.y) <= 5 &&
      /^\$?-?$/.test(cur.str.trim()) &&
      /^\d/.test(next.str.trim());
    if (frag) {
      out.push({ ...cur, str: cur.str.trim() + next.str.trim() });
      i += 2;
    } else { out.push(cur); i++; }
  }
  return out;
}

function buildTx(rawFecha, desc, montoStr) {
  if (!rawFecha) return null;
  const fechaStr = rawFecha.replace(/\./g, "/");
  const parts = fechaStr.split("/");
  if (parts.length !== 3) return null;
  const [dd, mm, yyyy] = parts;
  if (+yyyy < 2000 || +yyyy > 2040) return null;
  const fecha = new Date(`${yyyy}-${mm}-${dd}`);
  if (isNaN(fecha.getTime())) return null;
  const monto = parseNum(montoStr);
  if (isNaN(monto) || Math.abs(monto) < 1) return null;
  let d = (desc || "").replace(/\s+/g, " ").trim() || "Transacción";
  if (esRuido(d)) return null;
  const tipo = monto < 0 ? "debito" : "credito";
  return {
    id: `${fechaStr}_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
    fecha, fechaStr, mes: `${yyyy}-${mm}`,
    desc: d, monto: Math.abs(monto), tipo,
    cat: tipo === "debito" ? categorizar(d) : "ingreso",
  };
}

function dedup(txs) {
  const seen = new Set();
  return txs.filter(t => {
    const k = `${t.fechaStr}|${t.desc.slice(0,30)}|${t.monto}`;
    if (seen.has(k)) return false;
    seen.add(k); return true;
  });
}

function extraerTx(lines) {
  const txs = [];
  for (const line of lines) {
    if (!line || line.length < 8) continue;
    if (RE_FECHA_YYYY.test(line)) continue;
    const mFecha = line.match(RE_FECHA);
    if (!mFecha) continue;
    const norm = line.replace(/\$\s*-\s*/g, "$-").replace(/\$\s+/g, "$");
    let montos = [...norm.matchAll(RE_MONTO)].map(m => m[0].replace(/\s/g, ""));
    if (!montos.length) montos = [...norm.matchAll(RE_MONTO_INT)].map(m => m[0].replace(/\s/g, ""));
    if (!montos.length) continue;
    let desc = norm.replace(mFecha[0], "");
    montos.forEach(m => { desc = desc.replace(m, ""); });
    desc = desc.replace(/\s+/g, " ").trim();
    const tx = buildTx(mFecha[1], desc, montos[0]);
    if (tx) txs.push(tx);
  }
  return dedup(txs);
}

function groupByY(items, tol) {
  const rows = [];
  for (const it of items) {
    let row = rows.find(r => Math.abs(r.y - it.y) <= tol);
    if (!row) { row = { y: it.y, its: [] }; rows.push(row); }
    row.its.push(it);
  }
  return rows.sort((a, b) => b.y - a.y);
}

function estrategiaY(items, tol) {
  const rows = groupByY(items, tol);
  return extraerTx(rows.map(r => {
    r.its.sort((a, b) => a.x - b.x);
    return r.its.map(i => i.str).join(" ").trim();
  }));
}

function estrategiaSecuencial(items) {
  const sorted = [...items].sort((a, b) => {
    if (a.page !== b.page) return a.page - b.page;
    if (Math.abs(a.y - b.y) > 5) return b.y - a.y;
    return a.x - b.x;
  });
  const lines = [];
  let cur = "", lastY = null, lastPage = null;
  for (const it of sorted) {
    const ng = lastY === null || lastPage !== it.page || Math.abs(it.y - lastY) > 5;
    if (ng) { if (cur.trim()) lines.push(cur.trim()); cur = it.str; }
    else cur += " " + it.str;
    lastY = it.y; lastPage = it.page;
  }
  if (cur.trim()) lines.push(cur.trim());
  return extraerTx(lines);
}

function flushCur(cur, txs) {
  const norm = cur.parts.join(" ").replace(/\$\s*-\s*/g, "$-");
  let montos = [...norm.matchAll(RE_MONTO)].map(m => m[0].replace(/\s/g, ""));
  if (!montos.length) montos = [...norm.matchAll(RE_MONTO_INT)].map(m => m[0].replace(/\s/g, ""));
  if (!montos.length) return;
  let desc = norm;
  montos.forEach(m => { desc = desc.replace(m, ""); });
  const tx = buildTx(cur.fechaStr, desc.replace(/\s+/g, " ").trim(), montos[0]);
  if (tx) txs.push(tx);
}

function estrategiaTokens(items) {
  const tokens = [...items].sort((a, b) => {
    if (a.page !== b.page) return a.page - b.page;
    if (Math.abs(a.y - b.y) > 8) return b.y - a.y;
    return a.x - b.x;
  }).map(i => i.str);
  const txs = [];
  let cur = null;
  for (const tok of tokens) {
    if (RE_FECHA.test(tok) && /^\d{2}/.test(tok)) {
      if (cur) flushCur(cur, txs);
      cur = { fechaStr: tok.match(RE_FECHA)[1].replace(/\./g, "/"), parts: [] };
    } else if (cur) cur.parts.push(tok);
  }
  if (cur) flushCur(cur, txs);
  return dedup(txs);
}

function estrategiaColumnas(items) {
  if (!items.length) return [];
  const pages = {};
  for (const it of items) {
    if (!pages[it.page]) pages[it.page] = [];
    pages[it.page].push(it);
  }
  const allTxs = [];
  for (const pgItems of Object.values(pages)) {
    const maxX = Math.max(...pgItems.map(i => i.x)) || 500;
    const rows  = groupByY(pgItems, 8);
    let valorX  = maxX * 0.60;
    let saldoX  = maxX * 0.78;
    for (const row of rows) {
      const texts = row.its.map(i => i.str.toLowerCase().trim());
      if (texts.filter(t => ["fecha","descripci","valor","saldo"].some(k => t.includes(k))).length >= 2) {
        const vi = row.its.find(i => /^valor$/i.test(i.str.trim()));
        const si = row.its.find(i => /^saldo$/i.test(i.str.trim()));
        if (vi) valorX = vi.x;
        if (si) saldoX = si.x;
        break;
      }
    }
    for (const row of rows) {
      const sorted = [...row.its].sort((a, b) => a.x - b.x);
      const dateItem = sorted.find(i => RE_FECHA.test(i.str) && i.x < valorX * 0.5);
      if (!dateItem) continue;
      const rawFecha = dateItem.str.match(RE_FECHA)[1];
      if (RE_FECHA_YYYY.test(rawFecha)) continue;
      const descItems  = sorted.filter(i => i !== dateItem && i.x < valorX * 0.95);
      const valorItems = sorted.filter(i => i.x >= valorX * 0.95 && i.x < saldoX * 0.97);
      if (!valorItems.length) continue;
      const valorStr = valorItems.map(i => i.str).join("").replace(/\$\s*-\s*/g, "$-");
      let montos = [...valorStr.matchAll(RE_MONTO)].map(m => m[0]);
      if (!montos.length) montos = [...valorStr.matchAll(RE_MONTO_INT)].map(m => m[0]);
      if (!montos.length) continue;
      const desc = descItems.map(i => i.str).join(" ").replace(/\s+/g, " ").trim()
        || sorted.filter(i => i !== dateItem && !valorItems.includes(i)).map(i => i.str).join(" ").trim();
      const tx = buildTx(rawFecha, desc, montos[0]);
      if (tx) allTxs.push(tx);
    }
  }
  return dedup(allTxs);
}

function estrategiaFullText(items) {
  const sorted = [...items].sort((a, b) => {
    if (a.page !== b.page) return a.page - b.page;
    if (Math.abs(a.y - b.y) > 4) return b.y - a.y;
    return a.x - b.x;
  });
  let full = "";
  let lastY = null, lastPage = null;
  for (const it of sorted) {
    const nl = lastY === null || lastPage !== it.page || Math.abs(it.y - lastY) > 4;
    full += (nl ? "\n" : " ") + it.str;
    lastY = it.y; lastPage = it.page;
  }
  const pat = /(\d{2}[\/\-\.]\d{2}[\/\-\.]\d{4})\s+([^\n$]{2,80})\s*(\$-?\s*[\d,\.]{4,})/g;
  const txs = [];
  let m;
  while ((m = pat.exec(full)) !== null) {
    if (RE_FECHA_YYYY.test(m[1])) continue;
    const tx = buildTx(m[1], m[2], m[3].replace(/\$\s*-\s*/g, "$-").replace(/\s/g, ""));
    if (tx) txs.push(tx);
  }
  return dedup(txs);
}

// ─── PARSER BANCOLOMBIA ───────────────────────────────────────────────────────
// Detecta si el texto es de Bancolombia y extrae el rango de años del header
function detectarBancolombia(texto) {
  return /ESTADO DE CUENTA/i.test(texto) &&
    /DESDE[:\s]+\d{4}\/\d{2}\/\d{2}/i.test(texto) &&
    /CUENTA DE AHORROS/i.test(texto);
}

function extraerRangoFechas(texto) {
  // "DESDE: 2025/09/30 HASTA: 2025/12/31"
  const m = texto.match(/DESDE[:\s]+(\d{4})\/(\d{2})\/\d{2}.*?HASTA[:\s]+(\d{4})\/(\d{2})\/\d{2}/is);
  if (!m) return null;
  return {
    startYear:  parseInt(m[1], 10),
    startMonth: parseInt(m[2], 10),
    endYear:    parseInt(m[3], 10),
    endMonth:   parseInt(m[4], 10),
  };
}

function resolverAnioBanco(month, rango) {
  if (!rango) return new Date().getFullYear();
  if (rango.startYear === rango.endYear) return rango.startYear;
  // Si el mes está dentro del rango inicial → año inicio; si está en el bloque final → año fin
  return month >= rango.startMonth ? rango.startYear : rango.endYear;
}

function estrategiaBancolombia(items, rango) {
  if (!items.length) return [];

  const pages = {};
  for (const it of items) {
    if (!pages[it.page]) pages[it.page] = [];
    pages[it.page].push(it);
  }
  const allTxs = [];

  for (const pgItems of Object.values(pages)) {
    const maxX = Math.max(...pgItems.map(i => i.x)) || 500;
    const rows  = groupByY(pgItems, 6);

    // Detectar posición X de columnas VALOR y SALDO
    let valorX = maxX * 0.68;
    let saldoX = maxX * 0.84;

    for (const row of rows) {
      const txts = row.its.map(i => i.str.trim().toLowerCase());
      if (txts.includes("valor") && txts.includes("saldo")) {
        const vi = row.its.find(i => i.str.trim().toLowerCase() === "valor");
        const si = row.its.find(i => i.str.trim().toLowerCase() === "saldo");
        if (vi) valorX = vi.x;
        if (si) saldoX = si.x;
        break;
      }
    }

    for (const row of rows) {
      const sorted = [...row.its].sort((a, b) => a.x - b.x);

      // Fecha Bancolombia: "D/MM" en el extremo izquierdo
      const dateItem = sorted.find(i =>
        RE_FECHA_BANCO.test(i.str.trim()) && i.x < valorX * 0.40
      );
      if (!dateItem) continue;

      const mf     = dateItem.str.trim().match(RE_FECHA_BANCO);
      const day    = parseInt(mf[1], 10);
      const month  = parseInt(mf[2], 10);
      if (day < 1 || day > 31 || month < 1 || month > 12) continue;

      const year    = resolverAnioBanco(month, rango);
      const dd      = String(day).padStart(2, "0");
      const mm      = String(month).padStart(2, "0");
      const fechaStr = `${dd}/${mm}/${year}`;
      const fecha    = new Date(`${year}-${mm}-${dd}`);
      if (isNaN(fecha.getTime())) continue;

      // Tokens numéricos con formato Bancolombia: -1,000,000.00 o 3,410,975.07
      const numTokens = sorted.filter(i => RE_MONTO_BANCO.test(i.str.trim()));

      // La tabla tiene: VALOR (penúltimo) | SALDO (último)
      let valorStr;
      if (numTokens.length >= 2) {
        valorStr = numTokens[numTokens.length - 2].str.trim();
      } else if (numTokens.length === 1) {
        // Un solo número → solo si está antes del área de SALDO
        if (numTokens[0].x < saldoX * 0.92) valorStr = numTokens[0].str.trim();
        else continue;
      } else continue;

      const monto = parseNum(valorStr);
      if (isNaN(monto) || Math.abs(monto) < 1) continue;

      // Descripción: todo entre la fecha y el área de montos
      const inicioMontos = numTokens.length >= 2
        ? numTokens[numTokens.length - 2].x - 8
        : valorX * 0.88;

      const descItems = sorted.filter(i => {
        if (i === dateItem) return false;
        if (RE_MONTO_BANCO.test(i.str.trim())) return false;
        if (RE_FECHA_BANCO.test(i.str.trim())) return false;
        if (i.x >= inicioMontos) return false;
        return true;
      });

      const desc = descItems.map(i => i.str).join(" ").replace(/\s+/g, " ").trim();
      if (!desc || desc.length < 2) continue;
      if (esRuido(desc)) continue;

      const tipo = monto < 0 ? "debito" : "credito";
      allTxs.push({
        id: `${fechaStr}_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
        fecha, fechaStr, mes: `${year}-${mm}`,
        desc, monto: Math.abs(monto), tipo,
        cat: tipo === "debito" ? categorizar(desc) : "ingreso",
      });
    }
  }
  return dedup(allTxs);
}

// ─── EXTRACCIÓN DEFENSIVA DE ITEMS ───────────────────────────────────────────
// Fix Safari iOS: ct.items puede ser undefined o no-iterable.
// "undefined is not a function (near '...e of t...')" viene de for...of sobre
// un valor no iterable. Array.from() garantiza Array real en todos los casos.
async function safeExtractItems(page, opts) {
  try {
    const ct = await page.getTextContent(opts);
    if (!ct) return [];
    const raw = ct.items !== undefined ? ct.items
              : ct.Items !== undefined ? ct.Items
              : ct.content !== undefined ? ct.content
              : null;
    if (!raw) return [];
    try { return Array.from(raw); } catch { return []; }
  } catch {
    return [];
  }
}

// ─── PARSER PRINCIPAL ────────────────────────────────────────────────────────
async function parsearPDF(pdfjsLib, file) {
  const buf = await file.arrayBuffer();

  let pdf;
  try {
    pdf = await pdfjsLib.getDocument({
      data: buf, useSystemFonts: true, disableFontFace: true, verbosity: 0,
    }).promise;
  } catch (loadErr) {
    throw new Error(
      `No se pudo abrir el PDF: ${loadErr?.message || loadErr}\n` +
      "Asegúrate de que no esté protegido con contraseña ni corrupto."
    );
  }

  // Extracción con manejo defensivo — fix del crash en móvil
  async function extractItems(disableCombine) {
    const all = [];
    for (let pn = 1; pn <= pdf.numPages; pn++) {
      try {
        const page  = await pdf.getPage(pn);
        const rawItems = await safeExtractItems(page, { disableCombineTextItems: disableCombine });
        // Array.from() garantiza iteración segura en Safari iOS — evita el crash
        // "undefined is not a function (near '...e of t...')"
        const safeItems = Array.isArray(rawItems) ? rawItems : Array.from(rawItems || []);
        for (let ri = 0; ri < safeItems.length; ri++) {
          const item = safeItems[ri];
          if (!item) continue;
          const s = (item.str || "").trim();
          if (!s) continue;
          all.push({
            str: s,
            x: item.transform ? item.transform[4] : 0,
            y: item.transform ? item.transform[5] : 0,
            page: pn,
          });
        }
      } catch {
        // Si una página falla, continuar con las demás
        continue;
      }
    }
    return all;
  }

  const rawAtomos   = await extractItems(true);
  const rawAll      = rawAtomos.length > 0 ? rawAtomos : await extractItems(false);

  if (rawAll.length === 0) {
    throw new Error(
      "El PDF parece ser una imagen escaneada o estar vacío.\n" +
      "Necesitas un PDF con texto seleccionable.\n" +
      "Solución: Abrir en Chrome → Ctrl+P → Guardar como PDF → volver a subir."
    );
  }

  const texto = rawAll.map(i => i.str).join(" ");

  // ── DETECCIÓN DE BANCO ────────────────────────────────────────────────────

  // 1. ¿Es Bancolombia? (tiene "ESTADO DE CUENTA" + fechas YYYY/MM/DD en header + D/MM en filas)
  const esBancolombia = detectarBancolombia(texto);

  if (esBancolombia) {
    const rango = extraerRangoFechas(texto);
    const items = preprocess(rawAll);

    let res = estrategiaBancolombia(items, rango);
    if (res.length > 0) return res;

    // Fallback: intentar con distintas tolerancias Y
    res = estrategiaBancolombia(rawAll, rango);
    if (res.length > 0) return res;

    // Si el parser Bancolombia no dio resultados, reportar con muestra útil
    const muestra = rawAll.slice(0, 30).map(i => `"${i.str}"`).join(", ");
    throw new Error(
      `PDF detectado como Bancolombia pero no se pudieron extraer transacciones.\n` +
      `Rango detectado: ${rango ? `${rango.startYear}/${rango.startMonth} – ${rango.endYear}/${rango.endMonth}` : "no detectado"}\n\n` +
      `Tokens extraídos (primeros 30): ${muestra}\n\n` +
      `Intenta: Chrome → Ctrl+P → "Guardar como PDF" → subir ese archivo.`
    );
  }

  // 2. ¿Es Nequi u otro banco con fechas DD/MM/YYYY?
  const tieneFechasNequi = RE_FECHA.test(texto);
  if (!tieneFechasNequi) {
    // Antes de rendirse: revisar si hay fechas D/MM sin ser Bancolombia
    const tieneFechasDM = /\b\d{1,2}\/\d{2}\b/.test(texto);
    throw new Error(
      `El PDF tiene texto pero sin fechas en formato reconocible.\n` +
      `Texto extraído (primeros 120 chars): "${texto.slice(0, 120)}"\n\n` +
      `${tieneFechasDM ? "Se encontraron fechas D/MM pero sin encabezado de Bancolombia.\n" : ""}` +
      `Causa probable: fuentes especiales que pdfjs no puede decodificar.\n` +
      `Solución: Abrir en Chrome → Ctrl+P → Guardar como PDF → volver a subir.`
    );
  }

  // ── CASCADE DE 8 ESTRATEGIAS (Nequi y otros) ─────────────────────────────
  const items = preprocess(rawAll);
  const debug = rawAll.slice(0, 20)
    .map(i => `"${i.str}"[x${i.x.toFixed(0)},y${i.y.toFixed(0)},p${i.page}]`)
    .join(" ");

  let res;

  res = estrategiaColumnas(items);
  if (res.length > 0) return res;

  for (const tol of [4, 8, 15, 25]) {
    res = estrategiaY(items, tol);
    if (res.length > 0) return res;
  }

  res = estrategiaSecuencial(items);
  if (res.length > 0) return res;

  res = estrategiaTokens(items);
  if (res.length > 0) return res;

  res = estrategiaFullText(items);
  if (res.length > 0) return res;

  // Reintentar sin pre-proceso
  res = estrategiaColumnas(rawAll);
  if (res.length > 0) return res;

  for (const tol of [8, 20]) {
    res = estrategiaY(rawAll, tol);
    if (res.length > 0) return res;
  }

  throw new Error(
    `${rawAll.length} tokens encontrados con fechas, pero ninguna estrategia identificó transacciones.\n\n` +
    `Tokens extraídos (primeros 20):\n${debug}\n\n` +
    `Solución: Abre en Chrome → Ctrl+P → "Guardar como PDF" → sube ese archivo.`
  );
}

// ─── UTILIDADES ─────────────────────────────────────────────────────────────
const COP = n => new Intl.NumberFormat("es-CO", {
  style: "currency", currency: "COP", maximumFractionDigits: 0,
}).format(n);

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:"#fff", border:"1px solid #e2e8f0", borderRadius:10, padding:"10px 16px", boxShadow:"0 4px 20px rgba(0,0,0,.1)" }}>
      {label && <p style={{ color:"#94a3b8", fontSize:".68rem", marginBottom:4, fontWeight:500 }}>{label}</p>}
      {payload.map((p, i) => <p key={i} style={{ color:p.color||"#1e293b", fontSize:".85rem", fontWeight:700 }}>{COP(p.value)}</p>)}
    </div>
  );
};

function generarConsejos(porCat, totalE) {
  const tips = [];
  const top = [...porCat].sort((a, b) => b.total - a.total).slice(0, 3);
  top.forEach(c => {
    const p = totalE > 0 ? ((c.total / totalE) * 100).toFixed(0) : 0;
    if (c.key === "alimentacion")    tips.push({ icon:"🍔", t:`Alimentación: ${p}% de tus gastos`, d:"Cocinar en casa 3 veces por semana puede reducir este rubro hasta un 40%. Planifica el mercado semanal y evita los pedidos impulsivos de Rappi." });
    if (c.key === "transporte")      tips.push({ icon:"🚌", t:`Transporte: ${p}% de tus gastos`, d:"Uber y Didi son cómodos pero costosos. Una Cívica mensual puede reducir considerablemente tu gasto en movilidad." });
    if (c.key === "entretenimiento") tips.push({ icon:"🎬", t:`Entretenim.: ${p}% de tus egresos`, d:"Revisa cuántas suscripciones digitales tienes activas. Cancelar 2-3 puede ahorrarte entre $50.000 y $150.000 al mes." });
    if (c.key === "servicios")       tips.push({ icon:"💡", t:`Servicios: ${p}% de tus gastos`, d:"Revisa tu plan de datos y suscripciones. Muchas personas pagan planes que no aprovechan al 100%." });
    if (c.key === "ropa")            tips.push({ icon:"👗", t:`Ropa: ${p}% de tus gastos`, d:"Las temporadas de descuentos (Diciembre, Junio) son ideales. Una lista previa evita compras impulsivas." });
    if (c.key === "transferencias")  tips.push({ icon:"💸", t:`Transferencias: ${p}% del total`, d:"Consolida transferencias frecuentes y planifica mejor tu flujo de caja para mayor control." });
  });
  tips.push({ icon:"💰", t:"Regla del 50/30/20", d:"50% a necesidades, 30% a gustos, 20% al ahorro. Si ganas $3.000.000, ahorra mínimo $600.000 al mes." });
  tips.push({ icon:"🛡️", t:"Fondo de emergencia", d:"Tener 3-6 meses de gastos guardados te protege de imprevistos sin endeudarte. Empieza con una transferencia automática mensual." });
  return tips.slice(0, 5);
}

// ─── APP ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [fase, setFase]   = useState("idle");
  const [txs, setTxs]     = useState([]);
  const [err, setErr]     = useState("");
  const [tab, setTab]     = useState("resumen");
  const [mes, setMes]     = useState("todos");
  const fileRef           = useRef(null);

  const cargarPDF = useCallback(async (file) => {
    setFase("cargando"); setErr("");
    try {
      const pdfjsLib = await import("pdfjs-dist");

      // ── Worker setup cross-platform ──────────────────────────────────────────
      // Vite resuelve "new URL(..., import.meta.url)" en build time y genera
      // una URL absoluta del worker copiada al dist → funciona en Vercel.
      // Para Safari iOS: si el worker falla, pdfjs cae a fake-worker automáticamente.
      // El try/catch triple garantiza que siempre hay un valor válido.
      try {
        pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.mjs",
          import.meta.url
        ).toString();
      } catch {
        try {
          pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
            "pdfjs-dist/build/pdf.worker.min.mjs",
            import.meta.url
          ).toString();
        } catch {
          // Fallback final: CDN público con versión exacta
          const ver = pdfjsLib.version || "5.5.207";
          pdfjsLib.GlobalWorkerOptions.workerSrc =
            `https://unpkg.com/pdfjs-dist@${ver}/build/pdf.worker.mjs`;
        }
      }
      const res = await parsearPDF(pdfjsLib, file);
      setTxs(res); setFase("listo");
    } catch (e) {
      setFase("error");
      setErr(e?.message || String(e));
    }
  }, []);

  const meses  = [...new Set(txs.map(t => t.mes))].sort();
  const txsF   = mes === "todos" ? txs : txs.filter(t => t.mes === mes);
  const deb    = txsF.filter(t => t.tipo === "debito");
  const cred   = txsF.filter(t => t.tipo === "credito");
  const totalE = deb.reduce((s, t) => s + t.monto, 0);
  const totalI = cred.reduce((s, t) => s + t.monto, 0);
  const bal    = totalI - totalE;

  const porCat = CATS.map(c => {
    const sub = deb.filter(t => t.cat === c.key);
    return { ...c, total: sub.reduce((s, t) => s + t.monto, 0), count: sub.length };
  }).filter(c => c.total > 0);

  const porDia = Object.entries(
    deb.reduce((acc, t) => { acc[t.fechaStr] = (acc[t.fechaStr] || 0) + t.monto; return acc; }, {})
  ).sort(([a], [b]) => {
    const p = s => { const [d,m,y] = s.split(/[\/\-]/); return new Date(`${y}-${m}-${d}`); };
    return p(a) - p(b);
  }).slice(-15).map(([f, v]) => ({ f: f.slice(0,5), v }));

  const tips = generarConsejos(porCat, totalE);

  const CSS = `
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
    html, body, #root {
      max-width: 100% !important;
      width: 100%;
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
    }
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
    ::-webkit-scrollbar{width:6px;height:6px}
    ::-webkit-scrollbar-track{background:#f1f5f9}
    ::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:3px}
    @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
    @keyframes spin{to{transform:rotate(360deg)}}
    .fade{animation:fadeUp .35s ease both}
    .card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:24px;transition:box-shadow .2s}
    .card:hover{box-shadow:0 4px 24px rgba(0,0,0,.07)}
    input[type=file]{display:none}
    .tb{background:transparent;border:none;padding:9px 18px;border-radius:8px;font-size:.8rem;font-weight:600;cursor:pointer;font-family:inherit;color:#64748b;transition:all .15s}
    .tb.on{background:#fff;color:#1e293b;box-shadow:0 1px 6px rgba(0,0,0,.1)}
    .tb:hover:not(.on){color:#1e293b;background:rgba(255,255,255,.6)}
    .kpi{background:#fff;border-radius:16px;padding:22px 24px;border:1px solid #e2e8f0;display:flex;flex-direction:column;gap:10px;transition:all .2s}
    .kpi:hover{box-shadow:0 4px 20px rgba(0,0,0,.08);transform:translateY(-2px)}
    .txr:hover{background:#f8fafc!important}
    .dz:hover{border-color:#6366f1!important;background:#fafbff!important}

    /* ── RESPONSIVE MOBILE ─────────────────────────────────────────────────── */
    @media (max-width: 640px) {
      /* Header compacto */
      .hdr { padding: 12px 16px !important; }
      .hdr-sub { display: none !important; }
      .hdr-lock span { display: none !important; }
      .hdr-lock { padding: 6px 8px !important; }
      .hdr-back { padding: 7px 12px !important; font-size: .73rem !important; }

      /* Main con padding lateral reducido */
      .main-wrap { padding: 0 16px 40px !important; }

      /* KPIs: 2 columnas en mobile */
      .kpi-grid { grid-template-columns: 1fr 1fr !important; gap: 10px !important; }
      .kpi { padding: 14px 16px !important; }
      .kpi .kpi-val { font-size: 1.05rem !important; }

      /* Tabs: scroll horizontal */
      .tabs-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; padding-bottom: 4px; }
      .tabs-wrap > div { width: max-content; }
      .tb { padding: 8px 12px !important; font-size: .74rem !important; }

      /* Charts: 1 columna */
      .charts-grid { grid-template-columns: 1fr !important; }

      /* Pantalla idle */
      .idle-wrap { margin: 24px auto !important; }
      .idle-h1 { font-size: 1.6rem !important; }
      .idle-features { grid-template-columns: 1fr !important; }
      .dz { padding: 32px 20px !important; }

      /* Tabla de transacciones: simplificada en mobile */
      .tx-header { display: none !important; }
      .tx-row {
        grid-template-columns: 1fr auto !important;
        grid-template-rows: auto auto !important;
        gap: 4px !important;
        padding: 12px !important;
      }
      .tx-fecha { font-size: .68rem !important; }
      .tx-desc { font-size: .78rem !important; grid-column: 1 !important; }
      .tx-cat { display: none !important; }
      .tx-tipo { display: none !important; }
      .tx-monto { font-size: .82rem !important; grid-column: 2 !important; grid-row: 1 / 3 !important; align-self: center !important; }

      /* Top gastos: simplificado */
      .top-row { gap: 8px !important; padding: 10px !important; }
      .top-pct { display: none !important; }
      .top-date { display: none !important; }

      /* Consejos */
      .tips-wrap { max-width: 100% !important; }
      .tips-meta { flex-direction: column !important; gap: 12px !important; }

      /* Filtro período */
      .period-wrap { padding: 16px 0 12px !important; }
    }

    @media (max-width: 380px) {
      .kpi-grid { grid-template-columns: 1fr 1fr !important; }
      .kpi { padding: 12px !important; }
      .kpi .kpi-val { font-size: .95rem !important; }
      .idle-h1 { font-size: 1.35rem !important; }
    }
  `;

  return (
    <div style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", background:"#ffffff", minHeight:"100vh", color:"#1e293b" }}>
      <style>{CSS}</style>

      <header className="hdr" style={{ background:"#fff", borderBottom:"1px solid #e2e8f0", padding:"16px 40px", display:"flex", justifyContent:"space-between", alignItems:"center", position:"sticky", top:0, zIndex:50, boxShadow:"0 1px 8px rgba(0,0,0,.04)" }}>
        <div style={{ display:"flex", alignItems:"center", gap:14 }}>
          <div style={{ width:40, height:40, background:"linear-gradient(135deg,#6366f1,#8b5cf6)", borderRadius:12, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"1.2rem", boxShadow:"0 2px 8px rgba(99,102,241,.35)" }}>💹</div>
          <div>
            <div style={{ fontWeight:800, fontSize:"1.1rem", letterSpacing:"-.5px" }}>mis<span style={{ color:"#6366f1" }}>finanzas</span></div>
            <div className="hdr-sub" style={{ fontSize:".62rem", color:"#94a3b8", fontWeight:500, letterSpacing:".5px", textTransform:"uppercase" }}>Bancolombia · Nequi · más bancos próximamente</div>
          </div>
        </div>
        <div style={{ display:"flex", gap:12, alignItems:"center" }}>
          {fase === "listo" && (
            <button className="hdr-back" onClick={() => { setTxs([]); setFase("idle"); setTab("resumen"); setMes("todos"); }}
              style={{ background:"#f1f5f9", color:"#475569", border:"none", padding:"8px 16px", borderRadius:8, fontWeight:600, fontSize:".78rem", cursor:"pointer", fontFamily:"inherit" }}>
              ↩ Analizar otro PDF
            </button>
          )}
          <div className="hdr-lock" style={{ display:"flex", alignItems:"center", gap:6, background:"#f0fdf4", padding:"6px 12px", borderRadius:8, border:"1px solid #bbf7d0" }}>
            🔒 <span style={{ fontSize:".68rem", color:"#16a34a", fontWeight:600 }}>100% privado — sin servidor</span>
          </div>
        </div>
      </header>

      <main className="main-wrap" style={{ padding:"0 40px 60px" }}>

        {fase === "idle" && (
          <div className="fade idle-wrap" style={{ maxWidth:620, margin:"60px auto" }}>
            <div style={{ textAlign:"center", marginBottom:40 }}>
              <div style={{ display:"inline-flex", alignItems:"center", gap:6, background:"#ede9fe", padding:"5px 14px", borderRadius:20, marginBottom:20, border:"1px solid #c4b5fd" }}>
                <span style={{ fontSize:".72rem", color:"#7c3aed", fontWeight:700 }}>✨ GRATIS · SIN REGISTRO · SIN SERVIDOR</span>
              </div>
              <h1 className="idle-h1" style={{ fontSize:"2.4rem", fontWeight:800, letterSpacing:"-1.5px", lineHeight:1.15, color:"#0f172a", marginBottom:16 }}>
                Hola Soy Kevin Daza, creé esta app para ti, Conoce en que<br/>
                <span style={{ background:"linear-gradient(135deg,#6366f1,#8b5cf6)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>gastas tu plata</span>
              </h1>
              <p style={{ color:"#64748b", fontSize:"1rem", lineHeight:1.7, maxWidth:480, margin:"0 auto" }}>
                Sube tu extracto de cuenta de Bancolombia o Nequi (PDF) y obtenés un dashboard completo al instante. Sin crear cuenta, sin compartir tus datos.
              </p>
            </div>

            <div style={{ display:"flex", justifyContent:"center", gap:10, marginBottom:28, flexWrap:"wrap" }}>
              {[["🏦","Bancolombia","#fbbf24"],["📱","Nequi","#a855f7"]].map(([ic,nm,cl]) => (
                <div key={nm} style={{ display:"flex", alignItems:"center", gap:6, background:"#fff", border:"1px solid #e2e8f0", padding:"6px 14px", borderRadius:20, fontSize:".75rem", fontWeight:600, color:"#475569" }}>
                  {ic} {nm} <span style={{ background:cl, width:6, height:6, borderRadius:"50%", display:"inline-block" }}/>
                </div>
              ))}
              <div style={{ display:"flex", alignItems:"center", background:"#f8fafc", border:"1px dashed #cbd5e1", padding:"6px 14px", borderRadius:20, fontSize:".75rem", color:"#94a3b8" }}>+ más próximamente</div>
            </div>

            <div className="dz" onClick={() => fileRef.current?.click()}
              onDragOver={e => e.preventDefault()}
              onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f?.type === "application/pdf") cargarPDF(f); }}
              style={{ border:"2px dashed #cbd5e1", borderRadius:20, padding:"52px 32px", cursor:"pointer", transition:"all .2s", background:"#fff", textAlign:"center" }}>
              <div style={{ width:64, height:64, background:"linear-gradient(135deg,#ede9fe,#ddd6fe)", borderRadius:16, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"1.8rem", margin:"0 auto 16px" }}>📄</div>
              <div style={{ fontWeight:700, fontSize:"1.1rem", marginBottom:6 }}>Arrastra tu extracto PDF aquí</div>
              <div style={{ color:"#94a3b8", fontSize:".85rem", marginBottom:20 }}>o haz clic para buscar el archivo</div>
              <div style={{ display:"inline-block", background:"linear-gradient(135deg,#6366f1,#8b5cf6)", color:"#fff", padding:"11px 28px", borderRadius:10, fontWeight:700, fontSize:".85rem", boxShadow:"0 4px 14px rgba(99,102,241,.35)" }}>
                Seleccionar archivo PDF
              </div>
              <input ref={fileRef} type="file" accept="application/pdf" onChange={e => { const f = e.target.files[0]; if (f) cargarPDF(f); e.target.value = ""; }} />
            </div>

            <div className="idle-features" style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:14, marginTop:28 }}>
              {[
                { icon:"📊", title:"Categorización automática", desc:"Alimentación, transporte, servicios y más - detectado sin que hagas nada." },
                { icon:"📈", title:"Gráficas de tendencia",     desc:"Visualiza cómo evolucionan tus gastos día a día y mes a mes." },
                { icon:"💡", title:"Consejos personalizados",   desc:"Recomendaciones basadas en tus propios hábitos de gasto." },
              ].map(f => (
                <div key={f.title} className="card" style={{ padding:18, textAlign:"center" }}>
                  <div style={{ fontSize:"1.6rem", marginBottom:10 }}>{f.icon}</div>
                  <div style={{ fontWeight:700, fontSize:".82rem", marginBottom:6 }}>{f.title}</div>
                  <div style={{ color:"#94a3b8", fontSize:".73rem", lineHeight:1.55 }}>{f.desc}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {fase === "cargando" && (
          <div className="fade" style={{ maxWidth:400, margin:"100px auto", textAlign:"center" }}>
            <div style={{ width:52, height:52, border:"4px solid #e2e8f0", borderTop:"4px solid #6366f1", borderRadius:"50%", animation:"spin .75s linear infinite", margin:"0 auto 24px" }}/>
            <div style={{ fontWeight:700, fontSize:"1.1rem", marginBottom:8 }}>Analizando tu extracto...</div>
            <div style={{ color:"#94a3b8", fontSize:".82rem" }}>Analizando transacciones... (en iPhone puede tomar unos segundos)</div>
          </div>
        )}

        {fase === "error" && (
          <div className="fade" style={{ maxWidth:620, margin:"80px auto", textAlign:"center" }}>
            <div style={{ fontSize:"2.8rem", marginBottom:16 }}>😕</div>
            <div style={{ fontWeight:700, fontSize:"1.1rem", color:"#dc2626", marginBottom:12 }}>No pudimos leer el PDF</div>
            <div className="card" style={{ textAlign:"left", marginBottom:16, background:"#fff5f5", borderColor:"#fecaca" }}>
              <p style={{ color:"#64748b", fontSize:".75rem", lineHeight:1.7, whiteSpace:"pre-wrap", fontFamily:"monospace" }}>{err}</p>
            </div>
            <div className="card" style={{ textAlign:"left", marginBottom:24, background:"#f0fdf4", borderColor:"#bbf7d0" }}>
              <p style={{ color:"#166534", fontSize:".78rem", fontWeight:600, marginBottom:6 }}>💡 Solución recomendada:</p>
              <ol style={{ color:"#374151", fontSize:".76rem", lineHeight:1.9, paddingLeft:16 }}>
                <li>Abre el PDF en <strong>Google Chrome</strong></li>
                <li>Presiona <strong>Ctrl+P</strong> (o Cmd+P en Mac)</li>
                <li>En destino, elige <strong>"Guardar como PDF"</strong></li>
                <li>Guardalo y sube ese nuevo archivo aquí</li>
              </ol>
            </div>
            <button onClick={() => setFase("idle")}
              style={{ background:"linear-gradient(135deg,#6366f1,#8b5cf6)", color:"#fff", border:"none", padding:"11px 28px", borderRadius:10, fontWeight:700, fontSize:".85rem", cursor:"pointer", fontFamily:"inherit" }}>
              Intentar de nuevo
            </button>
          </div>
        )}

        {fase === "listo" && (
          <div className="fade">
            <div className="period-wrap" style={{ display:"flex", gap:6, padding:"24px 0 20px", alignItems:"center", flexWrap:"wrap" }}>
              <span style={{ fontSize:".72rem", color:"#94a3b8", fontWeight:600, marginRight:6, textTransform:"uppercase", letterSpacing:".5px" }}>Período:</span>
              <div style={{ background:"#f1f5f9", borderRadius:10, padding:4, display:"flex", gap:2, flexWrap:"wrap" }}>
                <button className={`tb ${mes==="todos"?"on":""}`} onClick={() => setMes("todos")}>Todos</button>
                {meses.map(m => {
                  const [y,mo] = m.split("-");
                  const lbl = new Date(+y, +mo-1).toLocaleString("es-CO", { month:"long", year:"numeric" });
                  return <button key={m} className={`tb ${mes===m?"on":""}`} onClick={() => setMes(m)} style={{ textTransform:"capitalize" }}>{lbl}</button>;
                })}
              </div>
            </div>

            <div className="kpi-grid" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:16, marginBottom:24 }}>
              {[
                { label:"Total Egresos",  val:COP(totalE), sub:`${deb.length} transacciones`,  color:"#dc2626", bg:"#fff5f5", icon:"💸", ib:"#fee2e2" },
                { label:"Total Ingresos", val:COP(totalI), sub:`${cred.length} créditos`,      color:"#16a34a", bg:"#f0fdf4", icon:"💰", ib:"#dcfce7" },
                { label:"Balance",        val:COP(bal),    sub:bal>=0?"Superávit ✨":"Déficit ⚠️", color:bal>=0?"#16a34a":"#dc2626", bg:bal>=0?"#f0fdf4":"#fff5f5", icon:bal>=0?"📈":"📉", ib:bal>=0?"#dcfce7":"#fee2e2" },
                { label:"Movimientos",    val:txsF.length, sub:"En el período",                color:"#7c3aed", bg:"#faf5ff", icon:"🧾", ib:"#ede9fe" },
              ].map(k => (
                <div key={k.label} className="kpi" style={{ background:k.bg, borderColor:"transparent" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                    <span style={{ fontSize:".72rem", color:"#64748b", fontWeight:600, textTransform:"uppercase", letterSpacing:".3px" }}>{k.label}</span>
                    <div style={{ width:32, height:32, background:k.ib, borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", fontSize:".9rem" }}>{k.icon}</div>
                  </div>
                  <div className="kpi-val" style={{ fontWeight:800, fontSize:"1.4rem", letterSpacing:"-1px", color:k.color }}>{k.val}</div>
                  <div style={{ fontSize:".68rem", color:"#94a3b8", fontWeight:500 }}>{k.sub}</div>
                </div>
              ))}
            </div>

            <div className="tabs-wrap" style={{ width:"100%", marginBottom:24 }}><div style={{ background:"#f1f5f9", borderRadius:12, padding:4, display:"inline-flex", gap:2 }}>
              {[["resumen","📊 Resumen"],["tendencia","📈 Tendencia"],["transacciones","🧾 Detalle"],["consejos","💡 Consejos"]].map(([k,l]) => (
                <button key={k} className={`tb ${tab===k?"on":""}`} onClick={() => setTab(k)}>{l}</button>
              ))}
            </div></div>

            {tab === "resumen" && (
              <div className="charts-grid" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
                <div className="card">
                  <div style={{ fontWeight:700, fontSize:".9rem", marginBottom:4 }}>Distribución de gastos</div>
                  <div style={{ fontSize:".75rem", color:"#94a3b8", marginBottom:20 }}>Por categoría en el período</div>
                  {porCat.length === 0 ? <p style={{ color:"#94a3b8" }}>Sin datos de egresos.</p> : (
                    <ResponsiveContainer width="100%" height={260}>
                      <PieChart>
                        <Pie data={porCat} dataKey="total" nameKey="label" cx="50%" cy="50%" outerRadius={90} innerRadius={50} paddingAngle={3}>
                          {porCat.map(c => <Cell key={c.key} fill={c.color}/>)}
                        </Pie>
                        <Tooltip content={<Tip/>}/>
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
                <div className="card">
                  <div style={{ fontWeight:700, fontSize:".9rem", marginBottom:4 }}>Gasto por categoría</div>
                  <div style={{ fontSize:".75rem", color:"#94a3b8", marginBottom:20 }}>Total por categoría</div>
                  {porCat.length === 0 ? <p style={{ color:"#94a3b8" }}>Sin datos.</p> : (
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={[...porCat].sort((a,b)=>b.total-a.total)} layout="vertical" margin={{ left:10, right:20 }}>
                        <XAxis type="number" hide/>
                        <YAxis type="category" dataKey="label" tick={{ fill:"#64748b", fontSize:11 }} width={95} axisLine={false} tickLine={false}/>
                        <Tooltip content={<Tip/>}/>
                        <Bar dataKey="total" radius={[0,6,6,0]}>
                          {porCat.map(c => <Cell key={c.key} fill={c.color}/>)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
                <div className="card" style={{ gridColumn:"1/-1" }}>
                  <div style={{ fontWeight:700, fontSize:".9rem", marginBottom:4 }}>Top 10 gastos del período</div>
                  <div style={{ fontSize:".75rem", color:"#94a3b8", marginBottom:16 }}>Los movimientos de mayor monto</div>
                  <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
                    {[...deb].sort((a,b)=>b.monto-a.monto).slice(0,10).map((t,i) => {
                      const cat = CATS.find(c => c.key === t.cat);
                      const pct = totalE > 0 ? (t.monto/totalE*100).toFixed(1) : 0;
                      return (
                        <div key={t.id} className="txr top-row" style={{ display:"flex", alignItems:"center", gap:14, padding:"10px 14px", background:"#f8fafc", borderRadius:10 }}>
                          <span style={{ fontWeight:800, fontSize:".7rem", color:"#cbd5e1", width:18 }}>#{i+1}</span>
                          <div style={{ width:32, height:32, borderRadius:8, background:`${cat?.color}18`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:".9rem" }}>{cat?.icon||"📦"}</div>
                          <span style={{ flex:1, fontSize:".78rem", color:"#475569", fontWeight:500, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{t.desc}</span>
                          <span className="top-date" style={{ fontSize:".68rem", color:"#94a3b8", flexShrink:0 }}>{t.fechaStr}</span>
                          <span className="top-pct" style={{ fontSize:".68rem", color:cat?.color, background:`${cat?.color}14`, padding:"2px 8px", borderRadius:6, fontWeight:600, flexShrink:0 }}>{pct}%</span>
                          <span style={{ fontWeight:800, fontSize:".85rem", color:"#dc2626", flexShrink:0, minWidth:120, textAlign:"right" }}>{COP(t.monto)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {tab === "tendencia" && (
              <div style={{ display:"flex", flexDirection:"column", gap:20 }}>
                <div className="card">
                  <div style={{ fontWeight:700, fontSize:".9rem", marginBottom:4 }}>Evolución de gastos diarios</div>
                  <div style={{ fontSize:".75rem", color:"#94a3b8", marginBottom:20 }}>Últimas 15 fechas con egresos</div>
                  {porDia.length === 0 ? <p style={{ color:"#94a3b8" }}>Sin datos.</p> : (
                    <ResponsiveContainer width="100%" height={260}>
                      <LineChart data={porDia} margin={{ top:10, right:20, left:10, bottom:10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                        <XAxis dataKey="f" tick={{ fill:"#94a3b8", fontSize:11 }} axisLine={false} tickLine={false}/>
                        <YAxis tick={{ fill:"#94a3b8", fontSize:10 }} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} axisLine={false} tickLine={false}/>
                        <Tooltip content={<Tip/>}/>
                        <Line type="monotone" dataKey="v" stroke="#6366f1" strokeWidth={2.5} dot={{ fill:"#6366f1", r:4, strokeWidth:2, stroke:"#fff" }} activeDot={{ r:6 }}/>
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
                {meses.length > 1 && (
                  <div className="card">
                    <div style={{ fontWeight:700, fontSize:".9rem", marginBottom:4 }}>Comparativa mensual</div>
                    <div style={{ fontSize:".75rem", color:"#94a3b8", marginBottom:20 }}>Total egresos por mes</div>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={meses.map(m => {
                        const [y,mo] = m.split("-");
                        return {
                          mes: new Date(+y,+mo-1).toLocaleString("es-CO",{month:"short",year:"2-digit"}),
                          total: txs.filter(t=>t.mes===m&&t.tipo==="debito").reduce((s,t)=>s+t.monto,0),
                        };
                      })} margin={{ top:10, right:20, left:10, bottom:10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                        <XAxis dataKey="mes" tick={{ fill:"#94a3b8", fontSize:12 }} axisLine={false} tickLine={false}/>
                        <YAxis hide/>
                        <Tooltip content={<Tip/>} cursor={{ fill:"rgba(99,102,241,.05)" }}/>
                        <Bar dataKey="total" fill="#6366f1" radius={[6,6,0,0]}/>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            )}

            {tab === "transacciones" && (
              <div className="card">
                <div style={{ marginBottom:20 }}>
                  <div style={{ fontWeight:700, fontSize:".9rem", marginBottom:4 }}>Todas las transacciones</div>
                  <div style={{ fontSize:".75rem", color:"#94a3b8" }}>{txsF.length} movimientos · ordenados por fecha</div>
                </div>
                <div className="tx-header" style={{ display:"grid", gridTemplateColumns:"90px 1fr 130px 70px 130px", gap:8, padding:"8px 14px", background:"#f8fafc", borderRadius:8, marginBottom:8 }}>
                  {["Fecha","Descripción","Categoría","Tipo","Monto"].map(h => (
                    <span key={h} style={{ fontSize:".65rem", color:"#94a3b8", fontWeight:700, textTransform:"uppercase", letterSpacing:".5px" }}>{h}</span>
                  ))}
                </div>
                <div style={{ maxHeight:520, overflowY:"auto", display:"flex", flexDirection:"column", gap:3 }}>
                  {[...txsF].sort((a,b)=>b.fecha-a.fecha).map(t => {
                    const cat = CATS.find(c => c.key === t.cat);
                    return (
                      <div key={t.id} className="txr tx-row" style={{ display:"grid", gridTemplateColumns:"90px 1fr 130px 70px 130px", gap:8, padding:"10px 14px", borderRadius:8, background:"#fff", alignItems:"center", border:"1px solid #f1f5f9" }}>
                        <span className="tx-fecha" style={{ fontSize:".72rem", color:"#94a3b8", fontWeight:500 }}>{t.fechaStr}</span>
                        <span className="tx-desc" style={{ fontSize:".78rem", color:"#475569", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", fontWeight:500 }}>{t.desc}</span>
                        <div className="tx-cat" style={{ display:"flex", alignItems:"center", gap:5 }}>
                          <span>{cat?.icon||"📦"}</span>
                          <span style={{ fontSize:".7rem", color:cat?.color||"#94a3b8", fontWeight:600 }}>{cat?.label}</span>
                        </div>
                        <span className="tx-tipo" style={{ fontSize:".68rem", padding:"3px 8px", borderRadius:6, background:t.tipo==="credito"?"#dcfce7":"#fee2e2", color:t.tipo==="credito"?"#16a34a":"#dc2626", fontWeight:700, textAlign:"center" }}>
                          {t.tipo === "credito" ? "CR" : "DB"}
                        </span>
                        <span className="tx-monto" style={{ fontWeight:700, fontSize:".82rem", color:t.tipo==="credito"?"#16a34a":"#1e293b", textAlign:"right" }}>
                          {t.tipo === "credito" ? "+" : "-"}{COP(t.monto)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === "consejos" && (
              <div className="tips-wrap" style={{ maxWidth:720 }}>
                <div style={{ marginBottom:20 }}>
                  <div style={{ fontWeight:700, fontSize:"1rem", marginBottom:4 }}>Consejos personalizados para ti</div>
                  <div style={{ fontSize:".8rem", color:"#94a3b8" }}>Basados en el análisis de tus gastos del período</div>
                </div>
                <div className="tips-meta" style={{ background:"linear-gradient(135deg,#6366f1,#8b5cf6)", borderRadius:16, padding:"24px 28px", marginBottom:20, color:"#fff", display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:16 }}>
                  <div>
                    <div style={{ fontSize:".78rem", fontWeight:600, opacity:.8, marginBottom:6, textTransform:"uppercase", letterSpacing:".5px" }}>🎯 Meta de ahorro sugerida</div>
                    <div style={{ fontWeight:800, fontSize:"2rem", letterSpacing:"-1px", marginBottom:4 }}>{COP(totalE*.15)}<span style={{ fontSize:".9rem", fontWeight:500, opacity:.7 }}> / mes</span></div>
                    <div style={{ fontSize:".78rem", opacity:.75 }}>Reduciendo un 15% tus egresos actuales</div>
                  </div>
                  <div style={{ textAlign:"center", background:"rgba(255,255,255,.15)", borderRadius:12, padding:"16px 24px" }}>
                    <div style={{ fontWeight:800, fontSize:"1.5rem" }}>{COP(totalE*.15*12)}</div>
                    <div style={{ fontSize:".72rem", opacity:.75, marginTop:4 }}>Ahorro potencial anual 🚀</div>
                  </div>
                </div>
                <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                  {tips.map((tip,i) => (
                    <div key={i} className="card" style={{ display:"flex", gap:16, alignItems:"flex-start", animation:`fadeUp .3s ease ${i*.06}s both` }}>
                      <div style={{ width:44, height:44, background:"#f8fafc", borderRadius:12, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"1.4rem", flexShrink:0, border:"1px solid #e2e8f0" }}>{tip.icon}</div>
                      <div>
                        <div style={{ fontWeight:700, fontSize:".88rem", marginBottom:6 }}>{tip.t}</div>
                        <div style={{ fontSize:".78rem", color:"#64748b", lineHeight:1.7 }}>{tip.d}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <footer style={{ borderTop:"1px solid #e2e8f0", padding:"18px 40px", display:"flex", justifyContent:"space-between", alignItems:"center", background:"#fff" }}>
        <div style={{ fontSize:".72rem", color:"#94a3b8" }}>Hecho por Kevin Daza usando Claude + React</div>
        <div style={{ fontSize:".72rem", color:"#94a3b8" }}>🔒 Sin backend · Sin base de datos · 100% en tu navegador</div>
      </footer>
    </div>
  );
}