import { useEffect, useRef } from 'react';

interface DataPoint {
  time: string;
  value: number;
  label?: string;
  color?: string;
}

interface SeriesConfig {
  id: string;
  data: DataPoint[];
  color?: string;
  fillColor?: string;
  lineWidth?: number;
  showPoints?: boolean;
  showArea?: boolean;
  dash?: number[];
  type?: 'line' | 'bar';
  yAxis?: 'left' | 'right';
}

interface ThresholdConfig {
  value: number;
  label: string;
  color?: string;
  dashed?: boolean;
}

interface TimeSeriesChartProps {
  data?: DataPoint[];
  series?: SeriesConfig[];
  height?: number;
  color?: string;
  fillColor?: string;
  showGrid?: boolean;
  peakZones?: { start: number; end: number }[];
  label?: string;
  unit?: string;
  thresholds?: ThresholdConfig[];
  yDomain?: {
    min?: number;
    max?: number;
  };
  chartType?: 'line' | 'bar';
  rightYDomain?: {
    min?: number;
    max?: number;
  };
  rightLabel?: string;
  rightUnit?: string;
}

export default function TimeSeriesChart({
  data = [],
  series,
  height = 200,
  color = '#4df3c6',
  fillColor = 'rgba(77, 243, 198, 0.1)',
  showGrid = true,
  peakZones = [],
  label = '',
  unit = '',
  thresholds = [],
  yDomain,
  chartType = 'line',
  rightYDomain,
  rightLabel = '',
  rightUnit = ''
}: TimeSeriesChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    ctx.scale(dpr, dpr);

    const width = rect.width || canvas.width / dpr;
    const padding = { top: 20, right: 56, bottom: 30, left: 50 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    ctx.clearRect(0, 0, width, height);

    const seriesList =
      series && series.length > 0
        ? series.map(serie => ({
            id: serie.id,
            data: serie.data,
            color: serie.color ?? color,
            fillColor: serie.fillColor,
            lineWidth: serie.lineWidth ?? 2,
            showPoints: serie.showPoints ?? true,
            showArea: serie.showArea ?? Boolean(serie.fillColor),
            dash: serie.dash ?? [],
            type: serie.type ?? chartType,
            yAxis: serie.yAxis ?? 'left'
          }))
        : [
            {
              id: 'default',
              data,
              color,
              fillColor,
              lineWidth: 2,
              showPoints: true,
              showArea: true,
              dash: [],
              type: chartType,
              yAxis: 'left' as const
            }
          ];

    const allValues = seriesList.flatMap(serie => serie.data.map(d => d.value));

    if (allValues.length === 0) {
      return;
    }

    const leftSeries = seriesList.filter(s => s.yAxis !== 'right');
    const rightSeries = seriesList.filter(s => s.yAxis === 'right');

    const leftValues = (leftSeries.length ? leftSeries : seriesList).flatMap(s =>
      s.data.map(d => d.value)
    );
    const rightValues = rightSeries.flatMap(s => s.data.map(d => d.value));

    const autoLeftMax = Math.max(...leftValues);
    const autoLeftMin = Math.min(...leftValues);

    const leftMaxValue =
      yDomain?.max !== undefined ? yDomain.max : autoLeftMax === 0 ? 1 : autoLeftMax * 1.1;
    const leftMinValue =
      yDomain?.min !== undefined
        ? yDomain.min
        : autoLeftMin === 0
        ? 0
        : autoLeftMin > 0
        ? autoLeftMin * 0.9
        : autoLeftMin * 1.1;

    const rightAutoMax = rightValues.length ? Math.max(...rightValues) : 1;
    const rightAutoMin = rightValues.length ? Math.min(...rightValues) : 0;
    const rightMaxValue =
      rightValues.length === 0
        ? 1
        : rightYDomain?.max !== undefined
        ? rightYDomain.max
        : rightAutoMax === 0
        ? 1
        : rightAutoMax * 1.1;
    const rightMinValue =
      rightValues.length === 0
        ? 0
        : rightYDomain?.min !== undefined
        ? rightYDomain.min
        : rightAutoMin <= 0
        ? 0
        : rightAutoMin * 0.9;

    const leftValueRange = leftMaxValue - leftMinValue || 1;
    const rightValueRange = rightMaxValue - rightMinValue || 1;

    const baseSeries = seriesList[0];
    const baseLength = baseSeries.data.length;

    if (showGrid) {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 5; i++) {
        const y = padding.top + (chartHeight / 5) * i;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(padding.left + chartWidth, y);
        ctx.stroke();
      }
    }

    peakZones.forEach(zone => {
      const x1 = padding.left + (zone.start / 24) * chartWidth;
      const x2 = padding.left + (zone.end / 24) * chartWidth;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.1)';
      ctx.fillRect(x1, padding.top, x2 - x1, chartHeight);

      ctx.fillStyle = '#ef4444';
      ctx.font = '10px sans-serif';
      ctx.fillText('On-Peak', x1 + 5, padding.top + 15);
    });

    const getX = (index: number, length: number) => {
      if (length <= 1) {
        return padding.left + chartWidth / 2;
      }
      return padding.left + (index / (length - 1)) * chartWidth;
    };

    const barSeriesList = seriesList.filter(serie => serie.type === 'bar');

    seriesList.forEach(serie => {
      const points: { x: number; y: number }[] = [];
      serie.data.forEach((point, i) => {
        const x = getX(i, serie.data.length);
        const useRight = serie.yAxis === 'right';
        const y =
          padding.top +
          chartHeight -
          (((point.value - (useRight ? rightMinValue : leftMinValue)) /
            (useRight ? rightValueRange : leftValueRange)) *
            chartHeight);
        points.push({ x, y });
      });

      if (points.length === 0) {
        return;
      }

      const isBar = serie.type === 'bar';
      const barGroupWidth =
        serie.type === 'bar'
          ? Math.min(60, chartWidth / Math.max(serie.data.length, 1) / 1.1)
          : 0;
      const barWidth =
        barSeriesList.length > 0 ? barGroupWidth / Math.max(barSeriesList.length, 1) : barGroupWidth;
      const barSeriesIndex =
        serie.type === 'bar' ? barSeriesList.findIndex(s => s.id === serie.id) : -1;

      if (!isBar && serie.showArea && serie.fillColor) {
        ctx.fillStyle = serie.fillColor;
        ctx.beginPath();
        ctx.moveTo(points[0].x, padding.top + chartHeight);
        points.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.lineTo(points[points.length - 1].x, padding.top + chartHeight);
        ctx.closePath();
        ctx.fill();
      }

      if (isBar) {
        const effectiveBarWidth = Math.max(8, barWidth || Math.min(60, chartWidth / Math.max(serie.data.length * 1.8, 1)));
        serie.data.forEach((point, idx) => {
          const baseX = getX(idx, serie.data.length);
          const offset =
            barSeriesIndex >= 0
              ? -barGroupWidth / 2 + barSeriesIndex * effectiveBarWidth + effectiveBarWidth / 2
              : 0;
          const xCenter = baseX + offset;
          const useRight = serie.yAxis === 'right';
          const y =
            padding.top +
            chartHeight -
            (((point.value - (useRight ? rightMinValue : leftMinValue)) /
              (useRight ? rightValueRange : leftValueRange)) *
              chartHeight);
          const pointColor = point.color ?? serie.color ?? color;
          ctx.fillStyle = pointColor;
          const rectHeight = padding.top + chartHeight - y;
          ctx.beginPath();
          ctx.roundRect(
            xCenter - effectiveBarWidth / 2,
            y,
            effectiveBarWidth,
            rectHeight,
            Math.min(6, effectiveBarWidth / 3)
          );
          ctx.fill();
        });
      } else {
        ctx.strokeStyle = serie.color ?? color;
        ctx.lineWidth = serie.lineWidth;
        ctx.setLineDash(serie.dash ?? []);
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        points.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.stroke();
        ctx.setLineDash([]);

        if (serie.showPoints) {
          points.forEach(p => {
            ctx.fillStyle = serie.color ?? color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
            ctx.fill();
          });
        }
      }
    });

    thresholds.forEach(threshold => {
      const y =
        padding.top +
        chartHeight -
        ((threshold.value - leftMinValue) / leftValueRange) * chartHeight;
      ctx.strokeStyle = threshold.color ?? '#facc15';
      ctx.lineWidth = 1;
      if (threshold.dashed) {
        ctx.setLineDash([4, 4]);
      }
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(padding.left + chartWidth, y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = threshold.color ?? '#facc15';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(threshold.label, padding.left + 4, y - 4);
    });

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    if (baseLength > 0) {
      const tickCount = Math.min(5, baseLength);
      const step = baseLength === 1 ? 1 : Math.max(1, Math.floor((baseLength - 1) / (tickCount - 1)));
      for (let i = 0; i < baseLength; i += step) {
        const point = baseSeries.data[i];
        const x = getX(i, baseLength);
        ctx.fillText(point.time, x, height - 8);
      }
      if ((baseLength - 1) % step !== 0) {
        const lastPoint = baseSeries.data[baseLength - 1];
        const x = getX(baseLength - 1, baseLength);
        ctx.fillText(lastPoint.time, x, height - 8);
      }
    }

    ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
      const value = leftMaxValue - (leftValueRange / 5) * i;
      const y = padding.top + (chartHeight / 5) * i + 4;
      ctx.fillText(value.toFixed(1) + unit, padding.left - 10, y);
    }

    // Right axis (secondary) if any right series present
    if (rightSeries.length > 0) {
      ctx.textAlign = 'left';
      for (let i = 0; i <= 5; i++) {
        const value = rightMaxValue - (rightValueRange / 5) * i;
        const y = padding.top + (chartHeight / 5) * i + 4;
        ctx.fillText(value.toFixed(0) + rightUnit, padding.left + chartWidth + 10, y);
      }
    }

    if (label) {
      ctx.save();
      ctx.translate(15, height / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }
    if (rightSeries.length > 0 && rightLabel) {
      ctx.save();
      ctx.translate(width - 15, height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(rightLabel, 0, 0);
      ctx.restore();
    }
  }, [
    data,
    series,
    height,
    color,
    fillColor,
    showGrid,
    peakZones,
    label,
    unit,
    thresholds,
    yDomain,
    rightYDomain,
    rightLabel,
    rightUnit
  ]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: `${height}px` }}
      className="rounded-lg"
    />
  );
}
