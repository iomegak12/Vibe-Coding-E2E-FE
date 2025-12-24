/**
 * Chart Utilities
 * Vanilla JavaScript canvas-based charts
 */

'use strict';

const ChartUtils = {
    /**
     * Draw bar chart
     */
    drawBarChart(canvasId, data, options = {}) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.error(`[ChartUtils] Canvas not found: ${canvasId}`);
            return;
        }

        const ctx = canvas.getContext('2d');
        const {
            width = canvas.width || 400,
            height = canvas.height || 300,
            padding = 40,
            barColor = '#206bc4',
            labelColor = '#64748b',
            gridColor = '#e2e8f0',
            fontFamily = 'Arial, sans-serif',
            fontSize = 12,
            showValues = true,
            maxBars = 10,
        } = options;

        // Set canvas size
        canvas.width = width;
        canvas.height = height;

        // Clear canvas
        ctx.clearRect(0, 0, width, height);

        if (!data || data.length === 0) {
            this.drawEmptyState(ctx, width, height, 'No data available');
            return;
        }

        // Limit number of bars
        const chartData = data.slice(0, maxBars);

        // Calculate dimensions
        const chartWidth = width - padding * 2;
        const chartHeight = height - padding * 2;
        const barWidth = chartWidth / chartData.length;
        const maxValue = Math.max(...chartData.map(d => d.value));

        // Draw grid lines
        ctx.strokeStyle = gridColor;
        ctx.lineWidth = 1;
        for (let i = 0; i <= 5; i++) {
            const y = padding + (chartHeight / 5) * i;
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(width - padding, y);
            ctx.stroke();
        }

        // Store bar positions for tooltip
        canvas.barData = chartData.map((item, index) => {
            const x = padding + index * barWidth + barWidth * 0.1;
            const actualBarWidth = barWidth * 0.8;
            return {
                x,
                width: actualBarWidth,
                label: item.label,
                value: item.value
            };
        });

        // Draw bars
        chartData.forEach((item, index) => {
            const barHeight = (item.value / maxValue) * chartHeight;
            const x = padding + index * barWidth + barWidth * 0.1;
            const y = height - padding - barHeight;
            const actualBarWidth = barWidth * 0.8;

            // Draw bar
            ctx.fillStyle = item.color || barColor;
            ctx.fillRect(x, y, actualBarWidth, barHeight);

            // Draw value on top of bar
            if (showValues) {
                ctx.fillStyle = labelColor;
                ctx.font = `bold ${fontSize}px ${fontFamily}`;
                ctx.textAlign = 'center';
                const valueText = Utils.formatNumber(item.value);
                ctx.fillText(valueText, x + actualBarWidth / 2, y - 5);
            }

            // Draw label with smaller font size
            ctx.fillStyle = labelColor;
            ctx.font = `${Math.max(9, fontSize - 2)}px ${fontFamily}`;
            ctx.textAlign = 'center';
            ctx.save();
            ctx.translate(x + actualBarWidth / 2, height - padding + 15);
            if (item.label.length > 12) {
                ctx.rotate(-Math.PI / 4);
            }
            ctx.fillText(this.truncateLabel(item.label, 18), 0, 0);
            ctx.restore();
        });

        // Draw Y-axis labels
        ctx.fillStyle = labelColor;
        ctx.font = `${fontSize}px ${fontFamily}`;
        ctx.textAlign = 'right';
        for (let i = 0; i <= 5; i++) {
            const value = maxValue > 0 ? (maxValue / 5) * (5 - i) : 0;
            const y = padding + (chartHeight / 5) * i;
            ctx.fillText(Utils.formatCompactNumber(value), padding - 10, y + 4);
        }
    },

    /**
     * Draw pie chart
     */
    drawPieChart(canvasId, data, options = {}) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.error(`[ChartUtils] Canvas not found: ${canvasId}`);
            return;
        }

        const ctx = canvas.getContext('2d');
        const {
            width = canvas.width || 400,
            height = canvas.height || 300,
            colors = ['#206bc4', '#2fb344', '#f59f00', '#d63939', '#4299e1', '#7c3aed', '#ec4899'],
            fontFamily = 'Arial, sans-serif',
            fontSize = 12,
            showLegend = true,
            showPercentages = true,
        } = options;

        // Set canvas size
        canvas.width = width;
        canvas.height = height;

        // Clear canvas
        ctx.clearRect(0, 0, width, height);

        if (!data || data.length === 0) {
            this.drawEmptyState(ctx, width, height, 'No data available');
            return;
        }

        // Calculate total
        const total = data.reduce((sum, item) => sum + item.value, 0);

        if (total === 0) {
            this.drawEmptyState(ctx, width, height, 'No data to display');
            return;
        }

        // Calculate center and radius
        const centerX = showLegend ? width * 0.4 : width / 2;
        const centerY = height / 2;
        const radius = Math.min(centerX, centerY) - 20;

        // Draw slices
        let currentAngle = -Math.PI / 2; // Start from top

        data.forEach((item, index) => {
            const sliceAngle = (item.value / total) * 2 * Math.PI;
            const color = item.color || colors[index % colors.length];

            // Draw slice
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
            ctx.closePath();
            ctx.fill();

            // Draw percentage label
            if (showPercentages && item.value > 0) {
                const percentage = ((item.value / total) * 100).toFixed(1);
                const labelAngle = currentAngle + sliceAngle / 2;
                const labelX = centerX + Math.cos(labelAngle) * (radius * 0.7);
                const labelY = centerY + Math.sin(labelAngle) * (radius * 0.7);

                ctx.fillStyle = '#ffffff';
                ctx.font = `bold ${fontSize}px ${fontFamily}`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                
                if (percentage >= 5) {
                    ctx.fillText(`${percentage}%`, labelX, labelY);
                }
            }

            currentAngle += sliceAngle;
        });

        // Draw legend
        if (showLegend) {
            const legendX = width * 0.65;
            let legendY = 20;
            const legendItemHeight = 25;

            data.forEach((item, index) => {
                const color = item.color || colors[index % colors.length];
                const percentage = ((item.value / total) * 100).toFixed(1);

                // Color box
                ctx.fillStyle = color;
                ctx.fillRect(legendX, legendY, 15, 15);

                // Label
                ctx.fillStyle = '#1e293b';
                ctx.font = `${fontSize}px ${fontFamily}`;
                ctx.textAlign = 'left';
                ctx.fillText(
                    `${this.truncateLabel(item.label, 15)} (${percentage}%)`,
                    legendX + 20,
                    legendY + 12
                );

                legendY += legendItemHeight;
            });
        }
    },

    /**
     * Draw empty state
     */
    drawEmptyState(ctx, width, height, message) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '14px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(message, width / 2, height / 2);
    },

    /**
     * Truncate label
     */
    truncateLabel(label, maxLength) {
        if (label.length <= maxLength) return label;
        return label.substring(0, maxLength - 3) + '...';
    },

    /**
     * Redraw all charts (for window resize)
     */
    redrawAll() {
        // This will be called by dashboard module
        console.log('[ChartUtils] Redrawing all charts');
    },
};
