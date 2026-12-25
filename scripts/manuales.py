"""Inventario de los manuales de Renta y página de cada deducción. Los PDF no se suben: van en manuales/ (ignorada).

    python scripts/manuales.py

Escribe docs/manuales.json (nombre, URL oficial, SHA-256, fechas) y docs/paginas.json (capítulo y página por deducción y año).
Necesita pymupdf. No consulta internet: la fecha de última comprobación la pone --comprobado AAAA-MM-DD
tras descargar otra vez los PDF y ver que el SHA-256 es el mismo.
"""
import hashlib, json, re, subprocess, sys, unicodedata
from datetime import date
from pathlib import Path

import pymupdf

RAIZ = Path(__file__).resolve().parent.parent
PDF = RAIZ / 'manuales'
DOCS = RAIZ / 'docs'
B = 'https://sede.agenciatributaria.gob.es/static_files/Sede/Biblioteca/Manual/Practicos/IRPF/'
MANUALES = [
    (2020, 'ManualRenta2020_es_es.pdf', 'IRPF-2020', 'antecedentes'),
    (2021, 'ManualRenta2021_es_es.pdf', 'IRPF-2021', 'antecedentes'),
    (2022, 'ManualRenta2022_es_es.pdf', 'IRPF-2022', 'estatales y autonómicas'),
    (2023, 'ManualRenta2023_es_es.pdf', 'IRPF-2023', 'estatales y autonómicas'),
    (2024, 'ManualRenta2024Tomo1_es_es.pdf', 'IRPF-2024', 'estatales'),
    (2024, 'ManualRenta2024Tomo2_es_es.pdf', 'IRPF-2024-Deducciones-autonomicas', 'autonómicas'),
    (2025, 'ManualRenta2025Parte1_es_es.pdf', 'IRPF-2025', 'estatales'),
    (2025, 'ManualRenta2025Parte2_es_es.pdf', 'IRPF-2025-Deducciones-autonomicas', 'autonómicas'),
]
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()


def llano(t):
    t = unicodedata.normalize('NFD', t.lower())
    return re.sub(r'[^a-z0-9]+', ' ', ''.join(c for c in t if unicodedata.category(c) != 'Mn')).strip()


def inventario(previo, comprobado):
    huellas = {p.name: sha(p) for p in sorted(PDF.glob('*.pdf'))}
    r = []
    for anio, nombre, carpeta, uso in MANUALES:
        p = PDF / nombre
        antes = next((m for m in previo if m['nombre'] == nombre), {})
        igual = antes.get('sha256') == huellas[nombre]
        with pymupdf.open(p) as d:
            paginas = d.page_count
        r.append({
            'nombre': nombre, 'ejercicio': anio, 'uso': uso, 'url': f'{B}{carpeta}/{nombre}', 'sha256': huellas[nombre], 'paginas': paginas,
            'descargado': antes['descargado'] if igual else date.fromtimestamp(p.stat().st_mtime).isoformat(),
            'comprobado': comprobado or (antes.get('comprobado') if igual else None),
            'copias': [n for n, h in huellas.items() if h == huellas[nombre] and n != nombre],
        })
    return r


def reglas():
    """Clave, ámbito, nombre oficial y años de cada deducción, sacados de las propias fichas."""
    js = '''import { FICHAS, FICHAS_COMUNIDADES } from './scripts/ficha.mjs';
      console.log(JSON.stringify([...FICHAS.map((f) => [f.clave, f.ambito, f.url]), ...FICHAS_COMUNIDADES.map((f) => [f.clave, f.clave.split('/')[0], f.url])]));'''
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', js], cwd=RAIZ, capture_output=True, check=True, encoding='utf8').stdout)


VACIAS = set('de del la las el los por para en a y o u e con que se su sus al un una lo cantidades'.split())
# La AEAT abrevia algunas direcciones: se comparan solo los comienzos de palabra.
def parecido(pagina, titulo):
    a = [w for w in pagina.replace('_', ' ').replace('-', ' ').split() if w not in VACIAS]
    b = [w for w in titulo.split() if w not in VACIAS]
    if not a or not b:
        return 0
    casan = lambda xs, ys: sum(any(x[:4] == y[:4] for y in ys) for x in xs) / len(xs)
    return (casan(a, b) * 2 + casan(b, a)) / 3


NOMBRES = {'madrid': 'madrid', 'comunitat-valenciana': 'valenciana', 'illes-balears': 'balears', 'castilla-la-mancha': 'castilla la mancha', 'castilla-y-leon': 'castilla y leon', 'cataluna': 'cataluna', 'la-rioja': 'rioja'}

# Direcciones casi iguales entre sí: el título tiene que llevar esto.
FIJAS = {
    'galicia/inversion-adquisicion-acciones-participaciones': 'y su financiacion',
    'asturias/adq-adecuacion-vivienda-habitual-ctbytes-discapacidad': 'convivan',
}


def paginas():
    r, dudosas = {}, []
    indices = {}
    for anio, nombre, _, uso in MANUALES:
        if anio < 2022:
            continue
        with pymupdf.open(PDF / nombre) as d:
            indices.setdefault(anio, []).append((nombre, uso, [(n, t.strip(), p) for n, t, p in d.get_toc()]))
    for clave, ambito, url in reglas():
        base, anio = clave.rsplit('-', 1)
        slug = url.rsplit('/', 1)[1].removesuffix('.html')
        mejor = (0, None)
        for nombre, uso, toc in indices[int(anio)]:
            if ambito == 'estatal' and 'estatales' not in uso or ambito != 'estatal' and 'autonómicas' not in uso:
                continue
            ruta = []
            for nivel, titulo, pag in toc:
                ruta = ruta[:nivel - 1] + [titulo]
                if ambito != 'estatal' and not any(NOMBRES.get(ambito, ambito) in llano(x) for x in ruta[:-1]):
                    continue
                if FIJAS.get(base, '') not in llano(titulo):
                    continue
                s = parecido(slug if ambito != 'estatal' else url.split('/irpf-')[1].split('/', 1)[1].removesuffix('.html').split('/')[-1], llano(titulo))
                if s > mejor[0]:
                    mejor = (s, {'manual': nombre, 'pagina': pag, 'capitulo': ruta[0] if len(ruta) > 1 else titulo, 'titulo': titulo})
        if mejor[1] is None or mejor[0] < 0.55:
            dudosas.append((clave, round(mejor[0], 2), mejor[1] and mejor[1]['titulo']))
        else:
            r[clave] = mejor[1]
    return r, dudosas


if __name__ == '__main__':
    comprobado = sys.argv[sys.argv.index('--comprobado') + 1] if '--comprobado' in sys.argv else None
    DOCS.mkdir(exist_ok=True)
    f = DOCS / 'manuales.json'
    inv = inventario(json.loads(f.read_text('utf8')) if f.exists() else [], comprobado)
    f.write_text(json.dumps(inv, ensure_ascii=False, indent=1) + '\n', 'utf8')
    pags, dudosas = paginas()
    (DOCS / 'paginas.json').write_text('{\n' + ',\n'.join(f' {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}' for k, v in sorted(pags.items())) + '\n}\n', 'utf8')
    print(f'{len(inv)} manuales; {len(pags)} deducciones y año con página; {len(dudosas)} sin localizar')
    for x in dudosas:
        print('  ', *x)
