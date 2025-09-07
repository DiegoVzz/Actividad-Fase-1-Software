// medir_html.js

const { readdir, readFile, writeFile, stat } = require("fs").promises;
const path = require("path");
const { performance } = require("perf_hooks");

async function openFile(filePath) {
    // Cronometramos el "abrir/leer" el archivo (I/O real)
    const t0 = performance.now();
    await readFile(filePath);
    const t1 = performance.now();
    return t1 - t0; // Milisegundos (ms)
}

function isHtml(name) {
    return name.toLowerCase().endsWith(".html");
}

function pad(n, width = 3) {
    // para que "1" quede como "001" si quieres estética tipo ejemplo
    return n.toString().padStart(width, "0");
}

(async () => {
    try {
        const dir = process.argv[2] ? path.resolve(process.argv[2]) : path.join(process.cwd(), "files");
        const logName = process.argv[3] || "a1_matricula.txt";

        // Validación rápida
        await stat(dir);

        const tStart = performance.now();

        // Listamos y ordenamos los .html
        const entries = await readdir(dir);
        const htmls = entries
            .filter(isHtml)
            .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));

        if (htmls.length === 0) {
            console.error("No se encontraron .html en:", dir);
            process.exit(1);
        }

        let lines = [];
        let totalOpen = 0;

        for (const name of htmls) {
            const full = path.join(dir, name);
            const dt = await openFile(full);
            totalOpen += dt;

            // línea tipo: c:\cs13309\files\001.html    0.100000
            lines.push(`${full}\t${dt.toFixed(6)}`);
        }

        const tEnd = performance.now();
        const totalExec = tEnd - tStart;  // Total en milisegundos

        lines.push("");
        lines.push(`tiempo total en abrir los archivos: ${totalOpen.toFixed(6)} ms`);
        lines.push(`tiempo total de ejecución: ${totalExec.toFixed(6)} ms`);

        await writeFile(logName, lines.join("\n"), "utf8");

        console.log(`Listo. Log guardado en "${logName}". Archivos procesados: ${htmls.length}`);
    } catch (err) {
        console.error("Error:", err.message);
        process.exit(1);
    }
})();
