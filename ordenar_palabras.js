// ordenar_palabras.js
const { readdir, readFile, writeFile, mkdir, stat } = require("fs").promises;
const path = require("path");
const { performance } = require("perf_hooks");

function isTxt(name) {
    return name.toLowerCase().endsWith(".txt");
}

// Divide en palabras, quita signos raros
function splitWords(text) {
    return text
        .split(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+/) // separa por NO-letras/números
        .filter(Boolean); // quita vacíos
}

async function procesarArchivo(srcPath, dstPath) {
    const t0 = performance.now();

    const contenido = await readFile(srcPath, "utf8");
    let palabras = splitWords(contenido);

    // ordenar alfabéticamente
    palabras.sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));

    await writeFile(dstPath, palabras.join("\n"), "utf8");

    const t1 = performance.now();
    return t1 - t0;
}

(async () => {
    try {
        const inDir = process.argv[2]
            ? path.resolve(process.argv[2])
            : path.join(process.cwd(), "salida"); // entrada = txts limpios
        const outDir = process.argv[3]
            ? path.resolve(process.argv[3])
            : path.join(process.cwd(), "ordenados");
        const logFile = process.argv[4] || "a3_matricula.txt";

        await stat(inDir);
        await mkdir(outDir, { recursive: true });

        const tStart = performance.now();

        const names = (await readdir(inDir))
            .filter(isTxt)
            .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

        if (names.length === 0) {
            console.error("No hay .txt en:", inDir);
            process.exit(1);
        }

        let lines = [];
        let totalSort = 0;

        for (const name of names) {
            const src = path.join(inDir, name);
            const base = path.basename(name, ".txt");
            const dst = path.join(outDir, `${base}_ordenado.txt`);

            const dt = await procesarArchivo(src, dst);
            totalSort += dt;
            lines.push(`${src}\t${(dt / 1000).toFixed(4)} seg`);
        }

        const tEnd = performance.now();
        const totalExec = (tEnd - tStart) / 1000;

        lines.push("");
        lines.push(
            `tiempo total en ordenar las palabras: ${(totalSort / 1000).toFixed(
                4
            )} seg`
        );
        lines.push(`tiempo total de ejecución: ${totalExec.toFixed(4)} seg`);

        await writeFile(logFile, lines.join("\n"), "utf8");

        console.log(
            `Listo. Archivos procesados: ${names.length}. Log: ${logFile}. Salida en: ${outDir}`
        );
    } catch (err) {
        console.error("Error:", err.message);
        process.exit(1);
    }
})();
