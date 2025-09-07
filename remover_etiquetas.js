// remover_etiquetas.js

const { readdir, readFile, writeFile, mkdir, stat } = require("fs").promises;
const path = require("path");
const { performance } = require("perf_hooks");

function isHtml(name) { return name.toLowerCase().endsWith(".html"); }

// Quita <script>, <style>, comentarios y el resto de etiquetas.
// Después normaliza espacios y decodifica entidades básicas.
function removeHtmlTags(html) {
    let s = html;

    // comentarios <!-- ... -->
    s = s.replace(/<!--[\s\S]*?-->/g, "");
    // <script>...</script>
    s = s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
    // <style>...</style>
    s = s.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
    // cualquier etiqueta <...>
    s = s.replace(/<[^>]+>/g, "");

    // entidades comunes
    const entities = {
        "&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": "\"", "&#39;": "'"
    };
    s = s.replace(/(&nbsp;|&amp;|&lt;|&gt;|&quot;|&#39;)/g, m => entities[m] || m);

    // colapsar espacios en blanco
    s = s.replace(/\r\n|\r/g, "\n");
    s = s.replace(/[ \t]+\n/g, "\n");    // quitar espacios al final de línea
    s = s.replace(/\n{3,}/g, "\n\n");    // no más de 2 saltos seguidos
    s = s.replace(/[ \t]{2,}/g, " ");    // colapsar espacios
    return s.trim();
}

async function limpiarArchivo(srcPath, dstPath) {
    const t0 = performance.now();
    const html = await readFile(srcPath, "utf8");
    const limpio = removeHtmlTags(html);
    await writeFile(dstPath, limpio, "utf8");
    const t1 = performance.now();
    return t1 - t0; // tiempo en milisegundos (ms)
}

(async () => {
    try {
        const inDir = process.argv[2] ? path.resolve(process.argv[2]) : path.join(process.cwd(), "files");
        const outDir = process.argv[3] ? path.resolve(process.argv[3]) : path.join(process.cwd(), "salida");
        const logFile = process.argv[4] || "a2_matricula.txt";

        await stat(inDir);                 // valida que existe entrada
        await mkdir(outDir, { recursive: true }); // crea salida si no existe

        const tStart = performance.now();

        const names = (await readdir(inDir))
            .filter(isHtml)
            .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));

        if (names.length === 0) {
            console.error("No hay .html en:", inDir);
            process.exit(1);
        }

        let lines = [];
        let totalClean = 0;

        for (const name of names) {
            const src = path.join(inDir, name);
            const base = path.basename(name, path.extname(name));
            const dst = path.join(outDir, `${base}.txt`); // guarda como .txt

            const dt = await limpiarArchivo(src, dst);
            totalClean += dt;
            lines.push(`${src}\t${dt.toFixed(4)}`);  // Muestra con 4 decimales
        }

        const tEnd = performance.now();
        const totalExec = tEnd - tStart;  // tiempo total en ms

        lines.push("");
        lines.push(`tiempo total en eliminar las etiquetas HTML: ${totalClean.toFixed(4)} ms`);
        lines.push(`tiempo total de ejecución: ${totalExec.toFixed(4)} ms`);

        await writeFile(logFile, lines.join("\n"), "utf8");
        console.log(`Listo. Archivos procesados: ${names.length}`);
        console.log(`Salida de texto en: ${outDir}`);
        console.log(`Log en: ${logFile}`);
    } catch (e) {
        console.error("Error:", e.message);
        process.exit(1);
    }
})();
