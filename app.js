document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const dirtSlider = document.getElementById('dirt-slider');
    const greaseSlider = document.getElementById('grease-slider');
    const dirtValueSpan = document.getElementById('dirt-value');
    const greaseValueSpan = document.getElementById('grease-value');
    const outputTimeSpan = document.getElementById('output-time');

    // --- Fuzzy Logic Configuration ---

    // 1. Membership Functions (MF) points [a, b, c] for triangle shape
    const dirtMf = {
        SD: [-100, 0, 100],   // Small Dirt
        MD: [0, 100, 200],   // Medium Dirt
        LD: [100, 200, 300], // Large Dirt
    };

    const greaseMf = {
        NG: [-100, 0, 100],   // No Grease
        MG: [0, 100, 200],   // Medium Grease
        LG: [100, 200, 300], // Large Grease
    };

    const timeMf = {
        VS: [-10, 0, 10],     // Very Short
        S:  [0, 10, 25],      // Short
        M:  [10, 25, 40],     // Medium
        L:  [25, 40, 60],     // Long
        VL: [40, 60, 70],     // Very Long
    };

    // 2. Fuzzy Rules Matrix
    const rules = {
        SD: { NG: 'VS', MG: 'S',  LG: 'M' },
        MD: { NG: 'S',  MG: 'M',  LG: 'L' },
        LD: { NG: 'M',  MG: 'L',  LG: 'VL'},
    };

    // --- Utility Functions ---

    /**
     * Calculates membership degree for a triangular MF.
     * @param {number} x The input value.
     * @param {Array<number>} points The [a, b, c] points of the triangle.
     * @returns {number} Membership degree (0 to 1).
     */
    const triangleMf = (x, [a, b, c]) => {
        if (x <= a || x >= c) return 0;
        if (x > a && x <= b) return (x - a) / (b - a);
        if (x > b && x < c) return (c - x) / (c - b);
        return 0;
    };

    /**
     * Generates dataset points for a triangular MF.
     * @param {Array<number>} points The [a, b, c] points of the triangle.
     * @param {number} minX Minimum X value for the domain.
     * @param {number} maxX Maximum X value for the domain.
     * @returns {Array<{x: number, y: number}>}
     */
    const generateMfPoints = ([a, b, c], minX, maxX) => {
        // Collect all relevant x-coordinates to define the shape within the domain
        const xCoords = new Set([minX, maxX]);
        if (a >= minX && a <= maxX) xCoords.add(a);
        if (b >= minX && b <= maxX) xCoords.add(b);
        if (c >= minX && c <= maxX) xCoords.add(c);

        // Map the unique, sorted x-coordinates to their y-values
        return Array.from(xCoords)
            .map(x => ({ x: x, y: triangleMf(x, [a, b, c]) }))
            .sort((p1, p2) => p1.x - p2.x);
    };

    // --- Chart.js Configuration ---
    const createChart = (ctx, datasets, minX, maxX) => {
        return new Chart(ctx, {
            type: 'line',
            data: { datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        type: 'linear',
                        position: 'bottom',
                        min: minX,
                        max: maxX,
                        ticks: {
                           stepSize: (maxX - minX) / 4
                        }
                    },
                    y: {
                        min: 0,
                        max: 1.1,
                    }
                },
                plugins: {
                    legend: {
                        position: 'top',
                    },
                },
                elements: {
                    point: {
                        radius: 0
                    }
                }
            }
        });
    };
    
    // Datasets for input charts
    const dirtDatasets = [
        { label: 'SD', data: generateMfPoints(dirtMf.SD, 0, 200), borderColor: 'blue', fill: false, borderWidth: 2 },
        { label: 'MD', data: generateMfPoints(dirtMf.MD, 0, 200), borderColor: 'green', fill: false, borderWidth: 2 },
        { label: 'LD', data: generateMfPoints(dirtMf.LD, 0, 200), borderColor: 'red', fill: false, borderWidth: 2 },
        { label: 'Input', data: [], borderColor: 'black', borderWidth: 1.5, borderDash: [5, 5] }
    ];

    const greaseDatasets = [
        { label: 'NG', data: generateMfPoints(greaseMf.NG, 0, 200), borderColor: 'blue', fill: false, borderWidth: 2 },
        { label: 'MG', data: generateMfPoints(greaseMf.MG, 0, 200), borderColor: 'green', fill: false, borderWidth: 2 },
        { label: 'LG', data: generateMfPoints(greaseMf.LG, 0, 200), borderColor: 'red', fill: false, borderWidth: 2 },
        { label: 'Input', data: [], borderColor: 'black', borderWidth: 1.5, borderDash: [5, 5] }
    ];

    // Datasets for output charts
    const timeDatasets = [
        { label: 'VS', data: generateMfPoints(timeMf.VS, 0, 60), borderColor: 'cyan', fill: false, borderWidth: 2 },
        { label: 'S', data: generateMfPoints(timeMf.S, 0, 60), borderColor: 'blue', fill: false, borderWidth: 2 },
        { label: 'M', data: generateMfPoints(timeMf.M, 0, 60), borderColor: 'green', fill: false, borderWidth: 2 },
        { label: 'L', data: generateMfPoints(timeMf.L, 0, 60), borderColor: 'orange', fill: false, borderWidth: 2 },
        { label: 'VL', data: generateMfPoints(timeMf.VL, 0, 60), borderColor: 'red', fill: false, borderWidth: 2 }
    ];

    const outputDataset = {
        label: 'Aggregated Output',
        data: [],
        backgroundColor: 'rgba(0, 123, 255, 0.4)',
        borderColor: 'rgba(0, 123, 255, 1)',
        borderWidth: 1.5,
        fill: true,
    };
    
    const cogDataset = {
        label: 'Center of Gravity',
        data: [],
        borderColor: 'purple',
        borderWidth: 2,
        borderDash: [8, 4],
        fill: false,
    };

    // Chart instances
    const dirtChart = createChart(document.getElementById('dirt-chart').getContext('2d'), dirtDatasets, 0, 200);
    const greaseChart = createChart(document.getElementById('grease-chart').getContext('2d'), greaseDatasets, 0, 200);
    const timeChart = createChart(document.getElementById('time-chart').getContext('2d'), timeDatasets, 0, 60);
    const outputChart = createChart(document.getElementById('output-chart').getContext('2d'), [outputDataset, cogDataset], 0, 60);

    // --- Core Fuzzy Logic ---
    function calculateFuzzy() {
        const dirtInput = parseFloat(dirtSlider.value);
        const greaseInput = parseFloat(greaseSlider.value);

        dirtValueSpan.textContent = dirtInput.toFixed(0);
        greaseValueSpan.textContent = greaseInput.toFixed(0);

        // 1. Fuzzification
        const dirtDegrees = {
            SD: triangleMf(dirtInput, dirtMf.SD),
            MD: triangleMf(dirtInput, dirtMf.MD),
            LD: triangleMf(dirtInput, dirtMf.LD)
        };
        const greaseDegrees = {
            NG: triangleMf(greaseInput, greaseMf.NG),
            MG: triangleMf(greaseInput, greaseMf.MG),
            LG: triangleMf(greaseInput, greaseMf.LG)
        };

        // 2. Inference (Apply rules)
        const outputStrengths = {};
        for (const dirtSet in dirtDegrees) {
            if (dirtDegrees[dirtSet] > 0) {
                for (const greaseSet in greaseDegrees) {
                    if (greaseDegrees[greaseSet] > 0) {
                        const strength = Math.min(dirtDegrees[dirtSet], greaseDegrees[greaseSet]);
                        const outputSet = rules[dirtSet][greaseSet];
                        outputStrengths[outputSet] = Math.max(outputStrengths[outputSet] || 0, strength);
                    }
                }
            }
        }
        
        // 3. Composition (Create aggregated output shape)
        const resolution = 100; // number of points to sample
        const outputShape = [];
        let weightedSum = 0;
        let weightSum = 0;

        for (let i = 0; i <= resolution; i++) {
            const x = (60 / resolution) * i;
            let y = 0;

            for (const outSet in outputStrengths) {
                const strength = outputStrengths[outSet];
                const mfPoints = timeMf[outSet];
                // Clip the membership function at the calculated strength
                y = Math.max(y, Math.min(triangleMf(x, mfPoints), strength));
            }
            
            outputShape.push({ x: x, y: y });
            weightedSum += x * y;
            weightSum += y;
        }

        // 4. Defuzzification (Center of Gravity)
        const cog = (weightSum > 0) ? weightedSum / weightSum : 0;
        outputTimeSpan.textContent = cog.toFixed(2);
        
        // --- Update Charts ---
        dirtChart.data.datasets[3].data = [{x: dirtInput, y: 0}, {x: dirtInput, y: 1.1}];
        greaseChart.data.datasets[3].data = [{x: greaseInput, y: 0}, {x: greaseInput, y: 1.1}];
        outputChart.data.datasets[0].data = outputShape;
        outputChart.data.datasets[1].data = [{x: cog, y: 0}, {x: cog, y: 1.1}];

        dirtChart.update('none');
        greaseChart.update('none');
        outputChart.update('none');
    }

    // --- Event Listeners ---
    dirtSlider.addEventListener('input', calculateFuzzy);
    greaseSlider.addEventListener('input', calculateFuzzy);

    // Initial calculation
    calculateFuzzy();
});
