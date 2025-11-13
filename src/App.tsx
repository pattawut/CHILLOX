import { useState, useMemo, useEffect } from 'react';
import {
  Battery,
  TrendingDown,
  Zap,
  Leaf,
  AlertTriangle,
  Info,
  AlertCircle,
  TrendingUp,
  Target,
  BarChart3,
  ShieldCheck,
  CalendarClock,
  Trophy,
  TreePine,
  ThermometerSnowflake,
  DoorOpen,
  GitBranch,
  ClipboardCheck
} from 'lucide-react';
import TimeSeriesChart from './components/TimeSeriesChart';

type Mode = 'connect' | 'lite';
type NavTab = 'overview' | 'operations' | 'scheduler' | 'incidents' | 'portfolio' | 'esco' | 'datadict' | 'lite-form';
type DateRangePreset = 'today' | 'weekly' | 'monthly' | 'yearly' | 'custom';
type TimeGranularity = 'hour' | 'day' | 'month' | 'year';

const DAY_MS = 24 * 60 * 60 * 1000;

const toLocalISODate = (date: Date) => {
  const tzOffsetInMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - tzOffsetInMs).toISOString().slice(0, 10);
};

const formatThDate = (date: Date) =>
  date.toLocaleDateString('th-TH-u-ca-gregory', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

const addDays = (date: Date, days: number) => {
  const clone = new Date(date);
  clone.setDate(clone.getDate() + days);
  return clone;
};

const addMonths = (date: Date, months: number) => {
  const clone = new Date(date);
  clone.setMonth(clone.getMonth() + months);
  return clone;
};

const monthDiffInclusive = (start: Date, end: Date) =>
  (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()) + 1;

const initialCustomEnd = toLocalISODate(new Date());
const initialCustomStart = toLocalISODate(addDays(new Date(), -6));
type ForecastScenario = 'base' | 'highDemand' | 'tariffRise';

export default function App() {
  const [mode, setMode] = useState<Mode>('connect');
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [soc, setSoc] = useState(72);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [companyId, setCompanyId] = useState('acme');
  const [siteId, setSiteId] = useState('S1');
  const [roomId, setRoomId] = useState('R-01');
  const [dateRangePreset, setDateRangePreset] = useState<DateRangePreset>('today');
  const [customRange, setCustomRange] = useState<{ start: string; end: string }>({
    start: initialCustomStart,
    end: initialCustomEnd
  });
  // removed: const [forecastScenario] = useState<ForecastScenario>('base');
  const [escoSharePct, setEscoSharePct] = useState(50);
  const [escoChartView, setEscoChartView] = useState<'total' | 'share'>('total');
  const [customViewMode, setCustomViewMode] = useState<'daily' | 'monthly'>('daily');

  const rangeMeta = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let endDate = new Date(today);
    let startDate = new Date(today);
    let granularity: TimeGranularity = 'hour';
    let periods = 24;
    let label = 'วันนี้ (00:00 – 24:00)';
    let timeframeLabel = 'วันนี้';
    let shortLabel = 'วัน';
    let showPeakZones = true;

    switch (dateRangePreset) {
      case 'today': {
        break;
      }
      case 'weekly': {
        startDate = addDays(endDate, -6);
        granularity = 'day';
        periods = 7;
        label = 'ย้อนหลัง 7 วัน';
        timeframeLabel = '7 วันล่าสุด';
        shortLabel = 'สัปดาห์';
        showPeakZones = false;
        break;
      }
      case 'monthly': {
        // รายเดือน (1 จุด = 1 เดือน) — 12 เดือนล่าสุด
        const currentMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        endDate = currentMonthStart;
        startDate = new Date(currentMonthStart.getFullYear(), currentMonthStart.getMonth() - 11, 1);
        granularity = 'month';
        periods = 12;
        label = 'รายเดือน';
        timeframeLabel = 'รายเดือน';
        shortLabel = 'เดือน';
        showPeakZones = false;
        break;
      }
      case 'yearly': {
        // รายปี (1 จุด = 1 ปี) — 5 ปีล่าสุด
        const thisYearStart = new Date(today.getFullYear(), 0, 1);
        endDate = thisYearStart;
        startDate = new Date(thisYearStart.getFullYear() - 4, 0, 1);
        granularity = 'year';
        periods = 5;
        label = 'รายปี';
        timeframeLabel = 'รายปี';
        shortLabel = 'ปี';
        showPeakZones = false;
        break;
      }
      case 'custom': {
        let start = customRange.start ? new Date(customRange.start) : new Date(endDate);
        let end = customRange.end ? new Date(customRange.end) : new Date(endDate);
        start.setHours(0, 0, 0, 0);
        end.setHours(0, 0, 0, 0);
        if (Number.isNaN(start.getTime())) start = new Date(endDate);
        if (Number.isNaN(end.getTime())) end = new Date(endDate);
        if (end < start) {
          const tmp = start;
          start = end;
          end = tmp;
        }
        startDate = new Date(start);
        endDate = new Date(end);
        const diffDaysCustom = Math.max(
          0,
          Math.round((endDate.getTime() - startDate.getTime()) / DAY_MS)
        );
        if (diffDaysCustom === 0) {
          granularity = 'hour';
          periods = 24;
          label = `${formatThDate(startDate)} (00:00 – 24:00)`;
          timeframeLabel = 'วันที่เลือก';
          shortLabel = 'วัน';
          showPeakZones = true;
        } else if (customViewMode === 'monthly') {
          const monthStart = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
          const monthEnd = new Date(endDate.getFullYear(), endDate.getMonth(), 1);
          const months = Math.max(1, monthDiffInclusive(monthStart, monthEnd));
          granularity = 'month';
          periods = months;
          label = `Custom รายเดือน (${months.toLocaleString('th-TH')} เดือน)`;
          timeframeLabel = `${months.toLocaleString('th-TH')} เดือน`;
          shortLabel = 'เดือน';
          showPeakZones = false;
          startDate = monthStart;
          endDate = new Date(monthStart.getFullYear(), monthStart.getMonth() + months - 1, 1);
        } else {
          granularity = 'day';
          periods = diffDaysCustom + 1;
          label = `Custom ${periods.toLocaleString('th-TH')} วัน`;
          timeframeLabel = `ช่วง ${periods.toLocaleString('th-TH')} วัน`;
          shortLabel = `${periods.toLocaleString('th-TH')} วัน`;
          showPeakZones = false;
        }
        break;
      }
      default:
        break;
    }

    const diffDays = Math.max(0, Math.round((endDate.getTime() - startDate.getTime()) / DAY_MS));
    const scaleFactor =
      granularity === 'month' ? periods * 30 : granularity === 'year' ? periods * 365 : Math.max(1, diffDays + 1);
    const description =
      granularity === 'month'
        ? `${formatThDate(startDate)} – ${formatThDate(endDate)} · ${periods.toLocaleString('th-TH')} เดือน`
        : granularity === 'year'
        ? `${formatThDate(startDate)} – ${formatThDate(endDate)} · ${periods.toLocaleString('th-TH')} ปี`
        : `${formatThDate(startDate)} – ${formatThDate(endDate)} · รวม ${scaleFactor.toLocaleString('th-TH')} วัน`;

    return {
      preset: dateRangePreset,
      startDate,
      endDate,
      granularity,
      periods,
      scaleFactor,
      label,
      timeframeLabel,
      shortLabel,
      description,
      showPeakZones,
      startISO: toLocalISODate(startDate),
      endISO: toLocalISODate(endDate)
    };
  }, [customRange, dateRangePreset, customViewMode]);

  const rangeOptions = useMemo(
    () =>
      [
        { key: 'today', label: 'Today', sub: '00:00–24:00' },
        { key: 'weekly', label: 'Weekly', sub: '7 วันล่าสุด' },
        { key: 'monthly', label: 'Monthly', sub: 'รายเดือน' },
        { key: 'yearly', label: 'Yearly', sub: 'รายปี' },
        { key: 'custom', label: 'Custom', sub: 'เลือกช่วง' }
      ] as Array<{ key: DateRangePreset; label: string; sub: string }>,
    []
  );

  // Overview-specific summary scale: Monthly = last full month, Yearly = last full year
  const summaryDays = useMemo(() => {
    if (dateRangePreset === 'monthly') {
      const now = new Date();
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const diffDays = Math.round((thisMonthStart.getTime() - lastMonthStart.getTime()) / DAY_MS);
      return Math.max(1, diffDays);
    }
    if (dateRangePreset === 'yearly') {
      const now = new Date();
      const lastYearStart = new Date(now.getFullYear() - 1, 0, 1);
      const thisYearStart = new Date(now.getFullYear(), 0, 1);
      const diffDays = Math.round((thisYearStart.getTime() - lastYearStart.getTime()) / DAY_MS);
      return Math.max(1, diffDays);
    }
    return rangeMeta.scaleFactor;
  }, [dateRangePreset, rangeMeta.scaleFactor]);
  const summaryTimeframeLabel = useMemo(() => {
    if (dateRangePreset === 'monthly') return 'เดือนล่าสุด';
    if (dateRangePreset === 'yearly') return 'ปีล่าสุด';
    return rangeMeta.timeframeLabel;
  }, [dateRangePreset, rangeMeta.timeframeLabel]);

  const DateRangeControls = () => (
    <div className="cx-panel p-4 flex flex-wrap items-center gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {rangeOptions.map(option => {
          const isActive = dateRangePreset === option.key;
          const subLabel =
            option.key === 'custom'
              ? `${customRange.start} → ${customRange.end}`
              : option.sub;
          return (
            <button
              key={option.key}
              type="button"
              onClick={() => setDateRangePreset(option.key)}
              className={`px-4 py-2 rounded-lg border text-left transition-colors ${
                isActive
                  ? 'bg-blue-500 text-slate-900 border-blue-400'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              <div className="font-bold text-sm">{option.label}</div>
              <div className="text-[11px] text-slate-400">{subLabel}</div>
            </button>
          );
        })}
      </div>
      {dateRangePreset === 'custom' && (
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="uppercase tracking-wider text-[11px]">View</span>
            <button
              type="button"
              onClick={() => setCustomViewMode('daily')}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                customViewMode === 'daily'
                  ? 'bg-blue-500 text-slate-900 border-blue-400'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              Daily
            </button>
            <button
              type="button"
              onClick={() => setCustomViewMode('monthly')}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                customViewMode === 'monthly'
                  ? 'bg-blue-500 text-slate-900 border-blue-400'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              Monthly
            </button>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={customRange.start}
              onChange={(e) =>
                setCustomRange(prev => ({ ...prev, start: e.target.value || prev.start }))
              }
              className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-blue-500"
            />
            <span>ถึง</span>
            <input
              type="date"
              value={customRange.end}
              onChange={(e) =>
                setCustomRange(prev => ({ ...prev, end: e.target.value || prev.end }))
              }
              className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      )}
      <div className="ml-auto text-xs text-slate-400 flex items-center gap-2">
        <span className="px-3 py-1 bg-slate-900 border border-slate-700 rounded-full text-slate-200 text-[11px] uppercase tracking-wider">
          {rangeMeta.timeframeLabel}
        </span>
        <span>{rangeMeta.description}</span>
      </div>
    </div>
  );

  // Use bar charts for aggregated or period-overview selections
  const isBarTimeframe = useMemo(() => {
    if (dateRangePreset === 'weekly') return true;
    if (dateRangePreset === 'monthly') return true;
    if (dateRangePreset === 'yearly') return true;
    if (dateRangePreset === 'custom' && customViewMode === 'monthly') return true;
    return false;
  }, [dateRangePreset, customViewMode]);
  const defaultChartType: 'line' | 'bar' = isBarTimeframe ? 'bar' : 'line';

  useEffect(() => {
    document.body.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (dateRangePreset !== 'custom') {
      setCustomViewMode('daily');
    }
  }, [dateRangePreset]);

  const hierarchy = {
    companies: [
      {
        id: 'acme', name: 'Acme Cold Co.',
        sites: [
          { id: 'S1', name: 'Site S1', rooms: [{ id: 'R-01', name: 'Room R-01' }, { id: 'R-02', name: 'Room R-02' }] },
          { id: 'S2', name: 'Site S2', rooms: [{ id: 'R-01', name: 'Room R-01' }] }
        ]
      },
      {
        id: 'beta', name: 'Beta Foods',
        sites: [
          { id: 'B1', name: 'Site B1', rooms: [{ id: 'R-01', name: 'Room R-01' }, { id: 'R-03', name: 'Room R-03' }] }
        ]
      }
    ]
  };

  const selectedCompany = hierarchy.companies.find(c => c.id === companyId)!;
  const selectedSite = selectedCompany.sites.find(s => s.id === siteId) || selectedCompany.sites[0];
  const selectedRoom = selectedSite.rooms.find(r => r.id === roomId) || selectedSite.rooms[0];

  useEffect(() => {
    // When company changes, ensure site/room are valid
    if (!selectedSite) {
      setSiteId(selectedCompany.sites[0].id);
      setRoomId(selectedCompany.sites[0].rooms[0].id);
    } else if (!selectedRoom) {
      setRoomId(selectedSite.rooms[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);

  useEffect(() => {
    // When site changes, ensure room is valid
    if (!selectedRoom) {
      setRoomId(selectedSite.rooms[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteId]);

  const generateTimeSeriesData = useMemo(() => {
    const powerData: { time: string; value: number }[] = [];
    const socData: { time: string; value: number }[] = [];
    const tempData: { time: string; value: number }[] = [];
    const compressorData: { time: string; value: number }[] = [];
    const doorEventsData: { time: string; value: number }[] = [];
    const doorImpactData: { time: string; value: number }[] = [];
    const compressorDutyPctData: { time: string; value: number }[] = [];
    const thermalMarginData: { time: string; value: number }[] = [];

    const formatHourLabel = (hour: number) => `${hour.toString().padStart(2, '0')}:00`;

    if (rangeMeta.granularity === 'hour') {
      const hours = rangeMeta.periods;
    for (let i = 0; i < hours; i++) {
        const label = formatHourLabel(i);
      const isChargePeriod = i >= 22 || i < 9;
      const isOnPeak = i >= 18 && i < 22;
      const isExtraOff = i >= 16 && i < 18;
      const isNormalOperation = !isChargePeriod && !isOnPeak && !isExtraOff;

      let power = 0;
        let compressor = 0; // 1=open, 0=off
        let socValue = 20;
        let doorEvents = 2 + Math.random();

        // Target compressor power ~72–77 kW when running, ~0.8–1.5 kW when off
      if (isChargePeriod) {
          power = 74.5 + (Math.random() - 0.5) * 5;
        compressor = 1;
          doorEvents = 1 + Math.random();
      } else if (isOnPeak) {
          power = 0.8 + Math.random() * 0.7;
        compressor = 0;
          doorEvents = 3 + Math.random() * 2;
      } else if (isExtraOff) {
          power = 0.8 + Math.random() * 0.7;
        compressor = 0;
          doorEvents = 4 + Math.random() * 2;
      } else if (isNormalOperation) {
          power = 74.5 + (Math.random() - 0.5) * 5;
          compressor = 1;
          doorEvents = 6 + Math.random() * 3;
        }

        if (i >= 6 && i < 9) {
          doorEvents = 9 + Math.random() * 3;
        } else if (i >= 12 && i < 14) {
          doorEvents = 8 + Math.random() * 2;
        } else if (i >= 20 && i < 22) {
          doorEvents = 4 + Math.random() * 2;
        }

        // Room temperature daily shape (base scenario reference)
        const offStartHour = 16;
        const offEndHour = 22;
        let tempTarget = -19.0;
        if (i < 4) {
          const t = i / 4;
          tempTarget = -19.0 - 1.0 * t;
        } else if (i >= 4 && i < offStartHour) {
          const osc = Math.sin(((i - 4) / Math.max(1, offStartHour - 4)) * Math.PI * 2) * 0.3;
          tempTarget = -19.5 + osc;
        } else if (i >= offStartHour && i < offEndHour) {
          const t2 = (i - offStartHour) / (offEndHour - offStartHour);
          tempTarget = -19.5 + 1.5 * t2;
        } else {
          const t3 = (i - offEndHour) / Math.max(1, 24 - offEndHour);
          tempTarget = -18.0 - 1.0 * t3;
        }
        const tempVal = parseFloat((tempTarget + (Math.random() - 0.5) * 0.1).toFixed(1));

        // SoC daily shape (base scenario reference)
        if (i <= 4) {
          const t = i / 4;
          const eased = 1 - Math.pow(1 - t, 2);
          socValue = 20 + 80 * eased;
        } else if (i > 4 && i < offStartHour) {
          socValue = 100;
        } else if (i >= offStartHour && i <= offEndHour) {
          const t = (i - offStartHour) / (offEndHour - offStartHour);
          const eased = 1 - Math.pow(1 - t, 2);
          socValue = 100 - 95 * eased;
        } else {
          const t = (i - offEndHour) / Math.max(1, 24 - offEndHour);
          const eased = t * t;
          socValue = 5 + 15 * eased;
        }

        powerData.push({ time: label, value: parseFloat(power.toFixed(1)) });
        socData.push({
          time: label,
          value: parseFloat(Math.max(0, Math.min(100, socValue)).toFixed(1))
        });
        tempData.push({ time: label, value: tempVal });
        compressorData.push({ time: label, value: compressor });
        doorEventsData.push({ time: label, value: Math.round(doorEvents) });
        doorImpactData.push({
          time: label,
          value: Math.min(100, Math.round(doorEvents * 9 + Math.max(0, (1 - compressor) * 30)))
        });
        compressorDutyPctData.push({ time: label, value: compressor * 100 });
        thermalMarginData.push({
          time: label,
          // °C margin below -18
          value: parseFloat(Math.max(0, (-18 - tempVal)).toFixed(1))
        });
      }
    } else if (rangeMeta.granularity === 'day') {
      const totalDays = rangeMeta.periods;
      for (let i = 0; i < totalDays; i++) {
        const currentDate = addDays(rangeMeta.startDate, i);
        if (currentDate > rangeMeta.endDate) break;
        const label = currentDate.toLocaleDateString('th-TH-u-ca-gregory', {
          day: 'numeric',
          month: 'short'
        });
        // Daily average compressor power ~72–77 kW with mild seasonality
        const baseKw = 74.5 + (Math.random() - 0.5) * 5;
        const seasonalAdj = Math.sin(i / Math.max(1, totalDays / 6)) * 0.2 + (Math.random() - 0.5) * 0.2;
        const avgPowerKw = Math.max(72, Math.min(77, baseKw + seasonalAdj));
        powerData.push({ time: label, value: parseFloat(avgPowerKw.toFixed(1)) });

        const socValue = Math.max(
          62,
          Math.min(
            100,
            82 + Math.sin(i / Math.max(1, totalDays / 4)) * 6 + (Math.random() - 0.5) * 8
          )
        );
        socData.push({ time: label, value: parseFloat(socValue.toFixed(1)) });

        const tempValue =
          -20 + Math.sin(i / Math.max(1, totalDays / 5)) * 0.9 + (Math.random() - 0.5) * 0.6;
        tempData.push({ time: label, value: parseFloat(tempValue.toFixed(1)) });

        const compressorDuty = Math.max(
          0.25,
          Math.min(
            1,
            0.55 + Math.sin(i / Math.max(1, totalDays / 6)) * 0.12 + (Math.random() - 0.5) * 0.1
          )
        );
        compressorData.push({ time: label, value: parseFloat(compressorDuty.toFixed(2)) });
        doorEventsData.push({
          time: label,
          value: Math.max(
            0,
            Math.round(30 + Math.sin(i / Math.max(1, totalDays / 3)) * 6 + Math.random() * 6)
          )
        });
        const doorImpact = Math.min(
          100,
          Math.round(
            (doorEventsData[doorEventsData.length - 1]?.value ?? 30) * 1.8 + (1 - compressorDuty) * 45
          )
        );
        doorImpactData.push({ time: label, value: doorImpact });
        compressorDutyPctData.push({ time: label, value: Math.round(compressorDuty * 100) });
        const thermalMarginC = Math.max(0, -18 - tempValue);
        thermalMarginData.push({ time: label, value: parseFloat(thermalMarginC.toFixed(1)) });
      }
    } else if (rangeMeta.granularity === 'month') {
      const months = rangeMeta.periods;
      const startMonth = new Date(
        rangeMeta.startDate.getFullYear(),
        rangeMeta.startDate.getMonth(),
        1
      );
      for (let i = 0; i < months; i++) {
        const current = addMonths(startMonth, i);
        if (current > addMonths(rangeMeta.endDate, 1)) break;
        const label = current.toLocaleDateString('th-TH-u-ca-gregory', {
          month: 'short',
          year: '2-digit'
        });
        // Monthly average compressor power ~72–77 kW with low seasonality
        const baseKw = 74.5 + (Math.random() - 0.5) * 5;
        const seasonalAdj =
          Math.sin(i / Math.max(1, months / 2)) * 0.15 + (Math.random() - 0.5) * 0.15;
        const avgPowerKw = Math.max(72, Math.min(77, baseKw + seasonalAdj));
        powerData.push({ time: label, value: parseFloat(avgPowerKw.toFixed(1)) });
        const socValue = Math.max(
          60,
          Math.min(
            100,
            85 + Math.sin(i / Math.max(1, months / 3)) * 5 + (Math.random() - 0.5) * 6
          )
        );
        socData.push({ time: label, value: parseFloat(socValue.toFixed(1)) });
        const tempValue =
          -20 + Math.sin(i / Math.max(1, months / 4)) * 0.7 + (Math.random() - 0.5) * 0.5;
        tempData.push({ time: label, value: parseFloat(tempValue.toFixed(1)) });
        const compressorDuty = Math.max(
          0.2,
          Math.min(
            1,
            0.5 + Math.sin(i / Math.max(1, months / 4)) * 0.15 + (Math.random() - 0.5) * 0.1
          )
        );
        compressorData.push({ time: label, value: parseFloat(compressorDuty.toFixed(2)) });
        const doorCount = Math.max(
          0,
          Math.round(720 + Math.sin(i / Math.max(1, months / 3)) * 90 + Math.random() * 80)
        );
        doorEventsData.push({ time: label, value: doorCount });
        const doorImpact = Math.min(
          100,
          Math.round(doorCount / 12 + (1 - compressorDuty) * 55)
        );
        doorImpactData.push({ time: label, value: doorImpact });
        compressorDutyPctData.push({ time: label, value: Math.round(compressorDuty * 100) });
        const thermalMarginMonthC = Math.max(0, -18 - tempValue);
        thermalMarginData.push({ time: label, value: parseFloat(thermalMarginMonthC.toFixed(1)) });
      }
    } else if (rangeMeta.granularity === 'year') {
      const years = rangeMeta.periods;
      const startYear = rangeMeta.startDate.getFullYear();
      for (let i = 0; i < years; i++) {
        const yearLabel = (startYear + i).toString();
        // Yearly average compressor power ~72–77 kW with very low seasonality
        const baseKw = 74.5 + (Math.random() - 0.5) * 5;
        const seasonalAdj =
          Math.sin(i / Math.max(1, years / 2)) * 0.1 + (Math.random() - 0.5) * 0.1;
        const avgPowerKw = Math.max(72, Math.min(77, baseKw + seasonalAdj));
        powerData.push({ time: yearLabel, value: parseFloat(avgPowerKw.toFixed(1)) });
        const socValue = Math.max(
          58,
          Math.min(
            100,
            82 + Math.sin(i / Math.max(1, years / 3)) * 4 + (Math.random() - 0.5) * 5
          )
        );
        socData.push({ time: yearLabel, value: parseFloat(socValue.toFixed(1)) });
        const tempValue =
          -20 + Math.sin(i / Math.max(1, years / 4)) * 0.5 + (Math.random() - 0.5) * 0.4;
        tempData.push({ time: yearLabel, value: parseFloat(tempValue.toFixed(1)) });
        const compressorDuty = Math.max(
          0.2,
          Math.min(
            1,
            0.52 + Math.sin(i / Math.max(1, years / 3)) * 0.12 + (Math.random() - 0.5) * 0.1
          )
        );
        compressorData.push({ time: yearLabel, value: parseFloat(compressorDuty.toFixed(2)) });
        const doorCount = Math.max(
          0,
          Math.round(9000 + Math.sin(i / Math.max(1, years / 3)) * 1200 + Math.random() * 900)
        );
        doorEventsData.push({ time: yearLabel, value: doorCount });
        const doorImpact = Math.min(
          100,
          Math.round(doorCount / 150 + (1 - compressorDuty) * 60)
        );
        doorImpactData.push({ time: yearLabel, value: doorImpact });
        compressorDutyPctData.push({ time: yearLabel, value: Math.round(compressorDuty * 100) });
        const thermalMarginYearC = Math.max(0, -18 - tempValue);
        thermalMarginData.push({ time: yearLabel, value: parseFloat(thermalMarginYearC.toFixed(1)) });
      }
    } else {
      const months = rangeMeta.periods;
      const startMonth = new Date(
        rangeMeta.startDate.getFullYear(),
        rangeMeta.startDate.getMonth(),
        1
      );
      for (let i = 0; i < months; i++) {
        const current = addMonths(startMonth, i);
        if (current > addMonths(rangeMeta.endDate, 1)) break;
        const label = current.toLocaleDateString('th-TH-u-ca-gregory', {
          month: 'short',
          year: months > 12 ? '2-digit' : undefined
        });
        const baseKw = 74.5 + (Math.random() - 0.5) * 5;
        const seasonalAdj = Math.sin(i / Math.max(1, months / 2)) * 0.15 + (Math.random() - 0.5) * 0.15;
        const avgPowerKw = Math.max(72, Math.min(77, baseKw + seasonalAdj));
        powerData.push({ time: label, value: parseFloat(avgPowerKw.toFixed(1)) });
        const socValue = Math.max(
          60,
          Math.min(
            100,
            85 + Math.sin(i / Math.max(1, months / 3)) * 5 + (Math.random() - 0.5) * 6
          )
        );
        socData.push({ time: label, value: parseFloat(socValue.toFixed(1)) });
        const tempValue =
          -20 + Math.sin(i / Math.max(1, months / 4)) * 0.7 + (Math.random() - 0.5) * 0.5;
        tempData.push({ time: label, value: parseFloat(tempValue.toFixed(1)) });
        const compressorDuty = Math.max(
          0.2,
          Math.min(
            1,
            0.5 + Math.sin(i / Math.max(1, months / 4)) * 0.15 + (Math.random() - 0.5) * 0.1
          )
        );
        compressorData.push({ time: label, value: parseFloat(compressorDuty.toFixed(2)) });
        const doorCount = Math.max(
          0,
          Math.round(720 + Math.sin(i / Math.max(1, months / 3)) * 90 + Math.random() * 80)
        );
        doorEventsData.push({ time: label, value: doorCount });
        const doorImpact = Math.min(
          100,
          Math.round(doorCount / 12 + (1 - compressorDuty) * 55)
        );
        doorImpactData.push({ time: label, value: doorImpact });
        compressorDutyPctData.push({ time: label, value: Math.round(compressorDuty * 100) });
        const thermalMarginCustomMonthC = Math.max(0, -18 - tempValue);
        thermalMarginData.push({ time: label, value: parseFloat(thermalMarginCustomMonthC.toFixed(1)) });
      }
    }

    const guardrailMinData = socData.map(point => ({ time: point.time, value: 70 }));
    const guardrailMaxData = socData.map(point => ({ time: point.time, value: 98 }));

    return {
      powerData,
      socData,
      tempData,
      compressorData,
      doorEventsData,
      doorImpactData,
      compressorDutyPctData,
      thermalMarginData,
      guardrailMinData,
      guardrailMaxData
    };
  }, [rangeMeta]);

  const baseDailyKpi = {
    savingKwh: 156,
    savingThb: 1842,
    carbon: 0.098,
    extraOff: 2
  };
  const baselineCostPerDay = 248000 / 30;
  const shiftedEnergyPerDay = 486 / 7;

  const kpi = useMemo(() => {
    const rangeDays = rangeMeta.scaleFactor;
    const savingKwh = Math.round(baseDailyKpi.savingKwh * rangeDays);
    const savingThb = Math.round(baseDailyKpi.savingThb * rangeDays);
    const carbonRaw = baseDailyKpi.carbon * rangeDays;
    const carbon = parseFloat((carbonRaw >= 10 ? carbonRaw.toFixed(1) : carbonRaw.toFixed(2)));
    const extraOffRaw = baseDailyKpi.extraOff * rangeDays;
    const extraOff =
      rangeDays > 7 ? Math.round(extraOffRaw) : parseFloat(extraOffRaw.toFixed(1));

    return {
      savingKwh,
      savingThb,
      carbon,
      extraOff
    };
  }, [rangeMeta]);

  // Overview-only KPI based on latest month/year or current selection days
  const overviewKpi = useMemo(() => {
    const rangeDays = summaryDays;
    const savingKwh = Math.round(baseDailyKpi.savingKwh * rangeDays);
    const savingThb = Math.round(baseDailyKpi.savingThb * rangeDays);
    const carbonRaw = baseDailyKpi.carbon * rangeDays;
    const carbon = parseFloat((carbonRaw >= 10 ? carbonRaw.toFixed(1) : carbonRaw.toFixed(2)));
    const extraOffRaw = baseDailyKpi.extraOff * rangeDays;
    const extraOff =
      rangeDays > 7 ? Math.round(extraOffRaw) : parseFloat(extraOffRaw.toFixed(1));
    return { savingKwh, savingThb, carbon, extraOff };
  }, [summaryDays]);
  const compressorShutdownSummary = useMemo(() => {
    const days = summaryDays;
    const onPeakHoursRaw = days * 4; // On-Peak block 18:00–22:00
    const extraOffHoursRaw = kpi.extraOff;
    const totalHoursRaw = onPeakHoursRaw + extraOffHoursRaw;

    const decimals = days > 1 ? 0 : 1;
    const formatHours = (value: number) =>
      value.toLocaleString('th-TH', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      });

    return {
      onPeakHoursRaw,
      extraOffHoursRaw,
      totalHoursRaw,
      onPeakHours: formatHours(onPeakHoursRaw),
      extraOffHours: formatHours(extraOffHoursRaw),
      totalHours: formatHours(totalHoursRaw)
    };
  }, [kpi.extraOff, summaryDays]);

  const roiMetrics = useMemo(() => {
    const rangeDays = summaryDays;
    const timeframeSavingsThb = Math.round(baseDailyKpi.savingThb * rangeDays);
    const baselineCost = Math.round(baselineCostPerDay * rangeDays);

    return {
      paybackMonths: 14,
      roiPct: 28,
      timeframeSavingsThb,
      avoidedDemandPct: 18,
      baselineCost
    };
  }, [summaryDays]);

  const roiHighlights = useMemo(() => {
    const rangeDays = summaryDays;
    const energyShiftedTotal = Math.round(shiftedEnergyPerDay * rangeDays);
    const extraOffTotal = baseDailyKpi.extraOff * rangeDays;
    const baselineCost = roiMetrics.baselineCost;
    const savingsPct =
      baselineCost > 0 ? Math.round((kpi.savingThb / baselineCost) * 100) : 0;
    const formattedExtraOff =
      rangeDays > 7
        ? Math.round(extraOffTotal).toLocaleString('th-TH')
        : extraOffTotal.toFixed(1);

    return [
      {
        label: 'ฐานค่าไฟก่อน PCM',
        display: `฿${baselineCost.toLocaleString('th-TH')}`,
        note:
          savingsPct > 0
            ? `ลดลงประมาณ ${savingsPct}% จาก baseline`
            : 'ลดลงต่อเนื่อง'
      },
      {
        label: `Energy Shifted (${summaryTimeframeLabel})`,
        display: `${energyShiftedTotal.toLocaleString('th-TH')} kWh`,
        note: 'รวม advisory ที่นำไปใช้จริง'
      },
      {
        label: 'Extra-Off สะสม',
        display: `${formattedExtraOff} ชม.`,
        note: `เฉลี่ย ${baseDailyKpi.extraOff.toFixed(1)} ชม./วัน`
      }
    ];
  }, [kpi.savingThb, summaryDays, summaryTimeframeLabel, roiMetrics.baselineCost]);

  const escoSavingsSeries = useMemo(() => {
    const baseSeries = generateTimeSeriesData.powerData;
    if (baseSeries.length === 0 || kpi.savingThb <= 0) {
      return baseSeries.map(point => ({ time: point.time, value: 0 }));
    }
    const positive = baseSeries.map(point => Math.max(0, point.value));
    const totalPositive = positive.reduce((sum, value) => sum + value, 0);
    if (totalPositive === 0) {
      const uniform = parseFloat((kpi.savingThb / baseSeries.length).toFixed(1));
      return baseSeries.map(point => ({ time: point.time, value: uniform }));
    }
    return baseSeries.map((point, idx) => ({
      time: point.time,
      value: parseFloat(((positive[idx] / totalPositive) * kpi.savingThb).toFixed(1))
    }));
  }, [generateTimeSeriesData.powerData, kpi.savingThb]);

  const escoSummary = useMemo(() => {
    const totalSavingsThb = kpi.savingThb;
    const platformShareThb = Math.round((totalSavingsThb * escoSharePct) / 100);
    const clientShareThb = totalSavingsThb - platformShareThb;
    const days = Math.max(1, rangeMeta.scaleFactor);
    const avgDailySavings = totalSavingsThb / days;
    const avgPlatformDaily = platformShareThb / days;
    const avgClientDaily = clientShareThb / days;

    return {
      totalSavingsThb,
      platformShareThb,
      clientShareThb,
      avgDailySavings,
      avgPlatformDaily,
      avgClientDaily,
      days
    };
  }, [escoSharePct, kpi.savingThb, rangeMeta.scaleFactor]);

  const escoTotalSavingsSeries = useMemo(() => {
    if (escoSavingsSeries.length === 0) {
      return [];
    }
    return [
      {
        id: 'Total Savings',
        data: escoSavingsSeries,
        color: '#34d399',
        showArea: true,
        fillColor: 'rgba(52, 211, 153, 0.18)',
        showPoints: escoSavingsSeries.length <= 40
      }
    ];
  }, [escoSavingsSeries]);

  const escoShareComparisonSeries = useMemo(() => {
    if (escoSavingsSeries.length === 0) {
      return [];
    }
    const platformSeries = escoSavingsSeries.map(point => ({
      time: point.time,
      value: parseFloat(((point.value * escoSharePct) / 100).toFixed(1)),
      color: '#f97316'
    }));
    const clientSeries = escoSavingsSeries.map((point, idx) => ({
      time: point.time,
      value: parseFloat((point.value - platformSeries[idx].value).toFixed(1)),
      color: '#34d399'
    }));
    return [
      {
        id: 'Platform Share',
        data: platformSeries,
        showArea: false,
        showPoints: false,
        type: 'bar' as const
      },
      {
        id: 'Client Share',
        data: clientSeries,
        showArea: false,
        showPoints: false,
        type: 'bar' as const
      }
    ];
  }, [escoSavingsSeries, escoSharePct]);

  const escoProjections = useMemo(() => {
    const entries = [
      { label: 'ต่อวัน', multiplier: 1 },
      { label: 'ต่อสัปดาห์', multiplier: 7 },
      { label: 'ต่อเดือน (30 วัน)', multiplier: 30 },
      { label: 'ต่อปี (365 วัน)', multiplier: 365 }
    ];
    return entries.map(entry => ({
      label: entry.label,
      total: Math.round(escoSummary.avgDailySavings * entry.multiplier),
      platform: Math.round(escoSummary.avgPlatformDaily * entry.multiplier),
      client: Math.round(escoSummary.avgClientDaily * entry.multiplier)
    }));
  }, [escoSummary]);

  // Scheduler (CHILLOX.AI) – Daily scenario comparison with mandatory-off and extra-off overlays
  const [schedulerScenarioTab, setSchedulerScenarioTab] = useState<ForecastScenario>('base');

  const schedulerDailyPowerBase = useMemo(() => {
    const hours = 24;
    const series: { time: string; value: number }[] = [];
    for (let i = 0; i < hours; i++) {
      const isChargePeriod = i >= 22 || i < 9;
      const isOnPeak = i >= 18 && i < 22;
      const isExtraOff = i >= 16 && i < 18;
      const isNormalOperation = !isChargePeriod && !isOnPeak && !isExtraOff;
      let power = 0;
      if (isChargePeriod) {
        power = 74.5 + (Math.random() - 0.5) * 5; // ~72–77
      } else if (isOnPeak) {
        power = 0.8 + Math.random() * 0.7;
      } else if (isExtraOff) {
        power = 0.8 + Math.random() * 0.7;
      } else if (isNormalOperation) {
        power = 74.5 + (Math.random() - 0.5) * 5; // ~72–77
      }
      series.push({ time: `${i.toString().padStart(2, '0')}:00`, value: parseFloat(power.toFixed(1)) });
    }
    return series;
  }, []);

  const schedulerScenarioEnergySeries = useMemo(() => {
    const base = schedulerDailyPowerBase;
    if (base.length === 0) return [];
    const energyMultiplier = schedulerScenarioTab === 'highDemand' ? 1.12 : 1.0;
    const energySeries = base.map(p => ({ time: p.time, value: parseFloat((p.value * energyMultiplier).toFixed(1)) }));
    return [
      {
        id: 'Energy',
        data: energySeries,
        color: '#60a5fa',
        showArea: true,
        fillColor: 'rgba(96, 165, 250, 0.15)',
        showPoints: true,
        lineWidth: 2
      }
    ];
  }, [schedulerDailyPowerBase, schedulerScenarioTab]);

  // Temperature profile (°C) and Battery SoC (%) following compressor on/off windows
  const schedulerTempSeries = useMemo(() => {
    // Define windows
    const offStartHour = schedulerScenarioTab === 'highDemand' ? 17 : 16; // AI extra-off starts
    const offEndHour = 22; // mandatory off ends
    const temp: { time: string; value: number }[] = [];
    if (schedulerScenarioTab === 'highDemand') {
      // Demand Surge: start ~ -19.4 and trend upward until off window,
      // then rise to ~ -18 by 22:00, finally cool back toward -19 by 24:00.
      let current = -19.4;
      for (let hour = 0; hour < 24; hour++) {
        const tLabel = `${hour.toString().padStart(2, '0')}:00`;
        let target = current;
        if (hour < offStartHour) {
          const t = hour / Math.max(1, offStartHour); // 0 → 1 by offStartHour
          // -19.4 → -18.8 gradual drift under high load
          target = -19.4 + 0.6 * t;
        } else if (hour >= offStartHour && hour < offEndHour) {
          const t2 = (hour - offStartHour) / (offEndHour - offStartHour); // 0 → 1
          const startOff = -18.8;
          const endOff = -18.0;
          target = startOff + (endOff - startOff) * t2;
        } else {
          // Cool back: -18.0 → -19.0 from 22:00 to 24:00
          const t3 = (hour - offEndHour) / Math.max(1, 24 - offEndHour);
          target = -18.0 - 1.0 * t3;
        }
        const noise = (Math.random() - 0.5) * 0.08;
        current = parseFloat(Math.max(-21, Math.min(-17, target + noise)).toFixed(2));
        temp.push({ time: tLabel, value: current });
      }
    } else {
      // Base: cool to -20 by 04:00, oscillate while on, rise during off, then cool back
      let current = -19.0; // °C at 00:00
      for (let hour = 0; hour < 24; hour++) {
        const tLabel = `${hour.toString().padStart(2, '0')}:00`;
        let target = current;
        if (hour < 4) {
          // 00:00 → 04:00 cool down to -20
          const progress = hour / 4;
          target = -19.0 - 1.0 * progress; // to -20
        } else if (hour >= 4 && hour < offStartHour) {
          // Compressor mostly on, oscillate between -20 and -19
          const oscillation = Math.sin(((hour - 4) / Math.max(1, offStartHour - 4)) * Math.PI * 2) * 0.3;
          target = -19.5 + oscillation;
        } else if (hour >= offStartHour && hour < offEndHour) {
          // Off window: temp rises gradually to about -18 by 22:00
          const progress = (hour - offStartHour) / (offEndHour - offStartHour);
          target = -19.5 + 1.5 * progress; // -19.5 → -18.0
        } else {
          // 22:00 → 24:00 cool back towards -19
          const progress = (hour - offEndHour) / Math.max(1, 24 - offEndHour);
          target = -18.0 - 1.0 * progress; // -18 → -19
        }
        const noise = (Math.random() - 0.5) * 0.1;
        current = parseFloat((target + noise).toFixed(2));
        temp.push({ time: tLabel, value: current });
      }
    }
    return [
      {
        id: 'Temp (°C)',
        data: temp,
        color: '#38bdf8',
        showArea: true,
        fillColor: 'rgba(56, 189, 248, 0.15)',
        showPoints: false,
        lineWidth: 2
      }
    ];
  }, [schedulerScenarioTab]);

  const schedulerSocSeries = useMemo(() => {
    const offStartHour = schedulerScenarioTab === 'highDemand' ? 17 : 16;
    const offEndHour = 22;
    const soc: { time: string; value: number }[] = [];
    for (let hour = 0; hour < 24; hour++) {
      const tLabel = `${hour.toString().padStart(2, '0')}:00`;
      let value = 20; // default fallback
      if (hour <= 4) {
        // 00:00 → 04:00 charge 20% → 100% (ease-out)
        const t = hour / 4;
        const eased = 1 - Math.pow(1 - t, 2);
        value = 20 + 80 * eased;
      } else if (hour > 4 && hour < offStartHour) {
        value = 100;
      } else if (hour >= offStartHour && hour <= offEndHour) {
        // Discharge 100% → 5% across [offStartHour, 22:00] (ease-out)
        const t = (hour - offStartHour) / (offEndHour - offStartHour);
        const eased = 1 - Math.pow(1 - t, 2);
        value = 100 - (95 * eased);
      } else {
        // 22:00 → 24:00 charge 5% → 20% (ease-in)
        const t = (hour - offEndHour) / Math.max(1, 24 - offEndHour);
        const eased = t * t;
        value = 5 + 15 * eased;
      }
      // add gentle jitter, clamp to [0,100]
      const noise = (Math.random() - 0.5) * 1.5;
      const v = Math.max(0, Math.min(100, value + noise));
      soc.push({ time: tLabel, value: parseFloat(v.toFixed(1)) });
    }
    return [
      {
        id: 'SoC (%)',
        data: soc,
        color: '#4df3c6',
        showArea: true,
        fillColor: 'rgba(77, 243, 198, 0.15)',
        showPoints: false,
        lineWidth: 2
      }
    ];
  }, [schedulerScenarioTab]);

  const schedulerTempStats = useMemo(() => {
    const serie = schedulerTempSeries[0]?.data ?? [];
    if (serie.length === 0) return { min: 0, max: 0, last: 0 };
    const values = serie.map(p => p.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const last = values[values.length - 1];
    return {
      min: parseFloat(min.toFixed(1)),
      max: parseFloat(max.toFixed(1)),
      last: parseFloat(last.toFixed(1))
    };
  }, [schedulerTempSeries]);

  const schedulerSocStats = useMemo(() => {
    const serie = schedulerSocSeries[0]?.data ?? [];
    if (serie.length === 0) return { min: 0, max: 0, last: 0 };
    const values = serie.map(p => p.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const last = values[values.length - 1];
    return {
      min: Math.round(min),
      max: Math.round(max),
      last: Math.round(last)
    };
  }, [schedulerSocSeries]);

  const schedulerOffSummary = useMemo(() => {
    const extraHours = schedulerScenarioTab === 'highDemand' ? [17] : [16, 17];
    const extraLabel = extraHours.map(h => `${h.toString().padStart(2, '0')}:00`).join(', ');
    return {
      mandatoryLabel: '18:00–22:00',
      mandatoryHours: 4,
      extraLabel,
      extraHours: extraHours.length
    };
  }, [schedulerScenarioTab]);

  const schedulerScenarioSummary = useMemo(() => {
    const base = schedulerDailyPowerBase;
    if (base.length === 0) {
      return { title: '', energyKwh: 0, costThb: 0, extraOffHours: 0 };
    }
    const energyMultiplier = schedulerScenarioTab === 'highDemand' ? 1.12 : 1.0;
    const energySeries = base.map(p => p.value * energyMultiplier);
    const extraHours = schedulerScenarioTab === 'highDemand' ? [17] : [16, 17];
    const energyKwh = Math.round(energySeries.reduce((sum, v) => sum + v, 0));
    const costThb = Math.round(
      energySeries.reduce((sum, v, hourIdx) => {
        const isOffPeak = hourIdx >= 22 || hourIdx < 9;
        const tariff = isOffPeak ? 2.6 : 4.3;
        return sum + v * tariff;
      }, 0)
    );
    const title =
      schedulerScenarioTab === 'highDemand'
        ? 'โหลดสูงชั่วคราว (Demand Surge)'
        : 'โหลดมาตรฐาน & TOU ปัจจุบัน';
    return { title, energyKwh, costThb, extraOffHours: extraHours.length };
  }, [schedulerDailyPowerBase, schedulerScenarioTab]);
  const schedulerScenarioOffBarsSeries = useMemo(() => {
    const base = schedulerDailyPowerBase;
    if (base.length === 0) return [];
    const energyMultiplier = schedulerScenarioTab === 'highDemand' ? 1.12 : 1.0;
    const energySeries = base.map(p => ({ time: p.time, value: parseFloat((p.value * energyMultiplier).toFixed(1)) }));
    const maxVal = Math.max(...energySeries.map(p => p.value));
    const extraHours = schedulerScenarioTab === 'highDemand' ? [17] : [16, 17];
    const mandatoryHours = [18, 19, 20, 21]; // 18:00–22:00 → 18,19,20,21
    const extraBarSeries = base.map((p, idx) => {
      const hour = idx;
      const isExtra = extraHours.includes(hour);
      return {
        time: p.time,
        value: isExtra ? parseFloat((maxVal * 0.9).toFixed(1)) : 0,
        color: '#f97316'
      };
    });
    const mandatoryBarSeries = base.map((p, idx) => {
      const hour = idx;
      const isMandatory = mandatoryHours.includes(hour);
      return {
        time: p.time,
        value: isMandatory ? parseFloat((maxVal * 0.98).toFixed(1)) : 0
      };
    });
    return [
      {
        id: 'Extra-Off',
        data: extraBarSeries,
        color: '#f97316',
        showArea: false,
        showPoints: false,
        type: 'bar' as const
      },
      {
        id: 'Mandatory-Off',
        data: mandatoryBarSeries,
        color: '#ef4444',
        showArea: false,
        showPoints: false,
        type: 'bar' as const
      }
    ];
  }, [schedulerDailyPowerBase, schedulerScenarioTab]);
  const powerStats = useMemo(() => {
    const values = generateTimeSeriesData.powerData.map(point => point.value);
    if (values.length === 0) {
      return { average: 0, min: 0, max: 0 };
    }
    const sum = values.reduce((acc, value) => acc + value, 0);
    const average = parseFloat((sum / values.length).toFixed(1));
    const min = parseFloat(Math.min(...values).toFixed(1));
    const max = parseFloat(Math.max(...values).toFixed(1));
    return { average, min, max };
  }, [generateTimeSeriesData]);

  const socStats = useMemo(() => {
    const values = generateTimeSeriesData.socData.map(point => point.value);
    if (values.length === 0) {
      return { average: 0, min: 0, max: 0 };
    }
    const sum = values.reduce((acc, value) => acc + value, 0);
    const average = parseFloat((sum / values.length).toFixed(1));
    const min = parseFloat(Math.min(...values).toFixed(1));
    const max = parseFloat(Math.max(...values).toFixed(1));
    return { average, min, max };
  }, [generateTimeSeriesData]);

  const readinessCards = [
    {
      label: 'Connectivity',
      value: '99.2%',
      status: 'Online',
      note: 'Edge gateway ตอบสนองภายใน 3 นาที'
    },
    {
      label: 'Sensor Health',
      value: 'Stable',
      status: 'OK',
      note: '24/24 จุดอัปเดตภายใน SLA'
    },
    {
      label: 'PCM Modules',
      value: 'SoH 98.6%',
      status: 'Nominal',
      note: 'ตรวจสอบล่าสุด 05:20'
    },
    {
      label: 'Data Freshness',
      value: '3 นาที',
      status: 'Live',
      note: 'Door / Compressor realtime feed'
    }
  ];

  const sustainabilitySnapshot = {
    carbonMtd: 2.8,
    targetCarbon: 3.5,
    progressPct: 80,
    energyCredits: 18,
    equivalentTrees: 320,
    nextAudit: '15 ธ.ค. 2025'
  };

  const eventTimeline = [
    {
      time: '05:40',
      title: 'AI Advisory Applied',
      detail: 'Extra-Off 16:00–18:00 ยืนยันโดย Shift A',
      impact: '-24.8 kWh',
      tone: 'positive'
    },
    {
      time: '09:15',
      title: 'Door Spike',
      detail: 'Door เปิด 12 ครั้งใน 20 นาที — แจ้งเตือนทีมปฏิบัติการ',
      impact: '+0.6°C room drift',
      tone: 'neutral'
    },
    {
      time: '13:10',
      title: 'Defrost Auto-Rebalance',
      detail: 'เลื่อน defrost 10 นาที เพื่อไม่ทับซ้อน advisory',
      impact: 'รักษา SoC 92%',
      tone: 'positive'
    },
    {
      time: '18:05',
      title: 'Incident Raised',
      detail: 'SoC ลดเร็วผิดปกติ — รอการตอบกลับ QA',
      impact: 'เปิด ticket #INC-204',
      tone: 'alert'
    }
  ];

  const decisionLog = [
    {
      date: '2025-11-12',
      owner: 'Shift A',
      action: 'Apply Extra-Off 16:00–18:00',
      outcome: 'Temp -19.4°C stable',
      delta: '-24.8 kWh'
    },
    {
      date: '2025-11-12',
      owner: 'Energy Manager',
      action: 'Reject advisory 02:00–03:00',
      outcome: 'โหลดสินค้าเข้า 4.2 ตัน',
      delta: 'รักษา SoC > 80%'
    },
    {
      date: '2025-11-11',
      owner: 'Shift B',
      action: 'Enable Auto rollback guardrail',
      outcome: 'ป้องกัน temp drift',
      delta: 'Guardrail active 2 ครั้ง'
    }
  ];

  // Forecast config removed from Operations; retained features moved to CHILLOX.AI daily view

  // const scenarioKeys: ForecastScenario[] = ['base', 'highDemand', 'tariffRise'];

  const thermalMarginStats = useMemo(() => {
    const values = generateTimeSeriesData.thermalMarginData.map(point => point.value);
    if (values.length === 0) {
      return { average: 0, minimum: 0, latest: 0 };
    }
    const average = parseFloat(
      (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)
    );
    const minimum = Math.min(...values);
    const latest = values[values.length - 1];
    return { average, minimum, latest };
  }, [generateTimeSeriesData]);

  const doorImpactStats = useMemo(() => {
    const doorEvents = generateTimeSeriesData.doorEventsData;
    const compressorDuty = generateTimeSeriesData.compressorDutyPctData;
    if (doorEvents.length === 0) {
      return { averageDoor: 0, peakDoorTime: '—', peakDoorValue: 0, lowDutyHours: 0 };
    }
    const averageDoor = parseFloat(
      (
        doorEvents.reduce((sum, point) => sum + point.value, 0) / doorEvents.length
      ).toFixed(1)
    );
    const peakDoor = doorEvents.reduce((best, current) =>
      current.value > best.value ? current : best
    );
    const lowDutyHours = compressorDuty.filter(point => point.value < 30).length;
    return {
      averageDoor,
      peakDoorTime: peakDoor.time,
      peakDoorValue: peakDoor.value,
      lowDutyHours
    };
  }, [generateTimeSeriesData]);

  const doorImpactSeries = useMemo(
    () => [
      {
        id: 'compressor-duty',
        data: generateTimeSeriesData.compressorDutyPctData,
        color: '#60a5fa',
        showArea: false,
        showPoints: false,
        lineWidth: 2
      },
      {
        id: 'door-impact',
        data: generateTimeSeriesData.doorImpactData,
        color: '#f97316',
        showArea: false,
        showPoints: false,
        lineWidth: 2,
        dash: [6, 4]
      },
      {
        id: 'door-events',
        data: generateTimeSeriesData.doorEventsData,
        color: '#f59e0b',
        showArea: false,
        showPoints: false,
        type: 'bar' as const,
        yAxis: 'right' as const
      }
    ],
    [generateTimeSeriesData]
  );

  // Forecast dataset for 7-day chart removed from Operations

  // Removed ops Forecast chart usage

  // Removed ops Forecast summary usage

  // Removed legacy scenario comparison (kept What-if 7-day at top of CHILLOX.AI)

  const advisoryComplianceHistory = useMemo(() => {
    const baseData = generateTimeSeriesData.powerData;
    if (baseData.length === 0) {
      return [];
    }

    return baseData.map((point, idx) => {
      const curve = Math.sin(idx / 3);
      const applied = Math.max(60, Math.min(100, Math.round(85 + curve * 6)));
      const rejected = Math.max(
        0,
        Math.round(10 - curve * 3 + (rangeMeta.scaleFactor > 7 ? 2 : 0))
      );
      const autoRollback = Math.max(0, Math.round(5 + Math.cos(idx / 4) * 2));
      return {
        day: point.time,
        applied,
        rejected,
        autoRollback
      };
    });
  }, [generateTimeSeriesData.powerData, rangeMeta.scaleFactor]);

  const advisoryComplianceSeries = useMemo(
    () => [
      {
        id: 'applied',
        data: advisoryComplianceHistory.map(day => ({ time: day.day, value: day.applied })),
        color: '#34d399',
        showArea: false,
        lineWidth: 2
      },
      {
        id: 'rejected',
        data: advisoryComplianceHistory.map(day => ({ time: day.day, value: day.rejected })),
        color: '#f97316',
        showArea: false,
        lineWidth: 2,
        dash: [4, 4]
      },
      {
        id: 'auto',
        data: advisoryComplianceHistory.map(day => ({
          time: day.day,
          value: day.autoRollback
        })),
        color: '#a855f7',
        showArea: false,
        lineWidth: 2,
        dash: [2, 6],
        showPoints: false
      }
    ],
    [advisoryComplianceHistory]
  );

  const advisoryComplianceSummary = useMemo(() => {
    if (advisoryComplianceHistory.length === 0) {
      return { appliedAvg: 0, rejectedAvg: 0, autoAvg: 0 };
    }
    const appliedAvg =
      advisoryComplianceHistory.reduce((sum, day) => sum + day.applied, 0) /
      advisoryComplianceHistory.length;
    const rejectedAvg =
      advisoryComplianceHistory.reduce((sum, day) => sum + day.rejected, 0) /
      advisoryComplianceHistory.length;
    const autoAvg =
      advisoryComplianceHistory.reduce((sum, day) => sum + day.autoRollback, 0) /
      advisoryComplianceHistory.length;
    return {
      appliedAvg: parseFloat(appliedAvg.toFixed(1)),
      rejectedAvg: parseFloat(rejectedAvg.toFixed(1)),
      autoAvg: parseFloat(autoAvg.toFixed(1))
    };
  }, [advisoryComplianceHistory]);

  const scheduleTemplates = useMemo(
    () => [
      {
        start: '18:00',
        end: '22:00',
        dur: '4h',
        kwhPerDay: 52.0,
        risk: 'Low',
        reason: 'on_peak_mandatory, high_tariff_avoid',
        cons: 'T≤-18°C, SoC≥70%',
        type: 'mandatory'
      },
      {
        start: '16:00',
        end: '18:00',
        dur: '2h',
        kwhPerDay: 24.8,
        risk: 'Low',
        reason: 'extra_off_advisory, high_soc (98%), low_load',
        cons: 'T≤-19°C, SoC≥90%',
        type: 'advisory'
      }
    ],
    []
  );

  const scheduleData = useMemo(() => {
    const scale = Math.max(1, rangeMeta.scaleFactor);
    const decimals = scale > 1 ? 0 : 1;

    return scheduleTemplates.map(template => {
      const kwhTotal = parseFloat((template.kwhPerDay * scale).toFixed(decimals));
      const appliedNote =
        scale > 1
          ? `${template.kwhPerDay.toLocaleString('th-TH')} kWh/วัน · รวม ${scale.toLocaleString('th-TH')} วัน`
          : `${template.kwhPerDay.toLocaleString('th-TH')} kWh/วัน`;
      const reasonBase = template.reason.replace(/_/g, ' ');
      const reasonNote =
        scale > 1
          ? `${reasonBase} · ครอบคลุม ${scale.toLocaleString('th-TH')} วัน`
          : reasonBase;

      return {
        ...template,
        kwhTotal,
        appliedNote,
        occurrences: scale,
        rangeLabel: rangeMeta.timeframeLabel,
        reasonNote
      };
    });
  }, [rangeMeta, scheduleTemplates]);

  const alerts = [
    { level: 'warning', title: 'Discharge rate สูง', msg: 'Door เปิดถี่กว่าปกติ 45% ในช่วง 12:00–13:00' },
    { level: 'info', title: 'Defrost overlap', msg: 'พบ defrost ใกล้ช่วงแนะนำ off (00:50) — เลื่อน 10 นาที' },
    { level: 'danger', title: 'SoC ไม่เพิ่ม', msg: 'คอมเพรสเซอร์ทำงาน 30 นาที แต่ SoC คงที่ — ตรวจสอบสัมผัส PCM' }
  ];

  const portfolioData = [
    { site: 'S1/R-01', saving: 18.2, savingsThbPerDay: 6200, kwhPerSqm: 12.6, kwhPerTon: 38.1, utilization: 76, soh: 98.6 },
    { site: 'S1/R-02', saving: 15.4, savingsThbPerDay: 5400, kwhPerSqm: 13.1, kwhPerTon: 41.0, utilization: 64, soh: 97.9 },
    { site: 'S2/R-01', saving: 11.8, savingsThbPerDay: 4100, kwhPerSqm: 15.9, kwhPerTon: 45.3, utilization: 52, soh: 96.5 }
  ];

  const benchmarkSummary = useMemo(() => {
    const extraOffTarget = 70;

    if (portfolioData.length === 0) {
      return {
        avgSaving: 0,
        topSaver: null as (typeof portfolioData)[number] | null,
        extraOffTarget,
        totalSavingsThb: 0,
        underUtilSites: [] as Array<(typeof portfolioData)[number]>,
        sohAlertSites: [] as Array<(typeof portfolioData)[number]>
      };
    }

    const avgSaving =
      Math.round(
        (portfolioData.reduce((sum, site) => sum + site.saving, 0) / portfolioData.length) * 10
      ) / 10;

    const topSaver = portfolioData.reduce(
      (best, site) => (site.saving > best.saving ? site : best),
      portfolioData[0]
    );

    const underUtilSites = portfolioData.filter(site => site.utilization < extraOffTarget);
    const sohAlertSites = portfolioData.filter(site => site.soh < 97);
    const totalSavingsThb = portfolioData.reduce(
      (sum, site) => sum + site.savingsThbPerDay * rangeMeta.scaleFactor,
      0
    );

    return {
      avgSaving,
      topSaver,
      extraOffTarget,
      totalSavingsThb,
      underUtilSites,
      sohAlertSites
    };
  }, [portfolioData, rangeMeta.scaleFactor]);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 cx-header">
        <div className="max-w-7xl mx-auto px-5 py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 cx-logo"></div>
              <h1 className="text-xl font-bold tracking-wide">CHILLOX.AI</h1>
              <span className="text-slate-400 font-medium">PCM Battery Platform</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs uppercase tracking-wider text-slate-400">โหมดแพลตฟอร์ม</span>
              <div className="flex rounded-lg overflow-hidden border border-slate-700">
                <button
                  onClick={() => setMode('connect')}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    mode === 'connect' ? 'bg-blue-500 text-slate-900 font-bold' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  Connect
                </button>
                <button
                  onClick={() => setMode('lite')}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    mode === 'lite' ? 'bg-blue-500 text-slate-900 font-bold' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  Lite
                </button>
              </div>
              <span className="text-xs uppercase tracking-wider text-slate-400">ธีม</span>
              <div className="flex rounded-lg overflow-hidden border border-slate-700">
                <button
                  onClick={() => setTheme('dark')}
                  className={`px-3 py-2 text-sm font-medium transition-colors ${
                    theme === 'dark' ? 'bg-blue-500 text-slate-900 font-bold' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  Dark
                </button>
                <button
                  onClick={() => setTheme('light')}
                  className={`px-3 py-2 text-sm font-medium transition-colors ${
                    theme === 'light' ? 'bg-blue-500 text-slate-900 font-bold' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  Light
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="cx-layout">
        <aside className="cx-sidebar">
          <div className="section">
            <div className="cx-section-title">Navigation</div>
            <div className="cx-nav">
              {(['overview', 'operations', 'scheduler', 'incidents', 'portfolio', 'esco', 'datadict', 'lite-form'] as NavTab[]).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`cx-nav-item ${activeTab === tab ? 'active' : ''}`}
                >
                  {tab === 'overview'
                    ? 'Overview'
                    : tab === 'operations'
                    ? 'Operations'
                    : tab === 'scheduler'
                    ? 'CHILLOX.AI'
                    : tab === 'incidents'
                    ? 'Incidents'
                    : tab === 'portfolio'
                    ? 'Portfolio'
                    : tab === 'esco'
                    ? 'ESCO Model'
                    : tab === 'datadict'
                    ? 'Data Dictionary'
                    : 'Lite Daily Form'}
                </button>
              ))}
            </div>
          </div>
          <div className="section">
            <div className="cx-section-title">Scope</div>
            <div style={{ padding: '0 14px 14px 14px', display: 'grid', gap: '8px' }}>
              <select
                className="cx-select"
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
              >
                {hierarchy.companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select
                className="cx-select"
                value={siteId}
                onChange={(e) => setSiteId(e.target.value)}
              >
                {selectedCompany.sites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select
                className="cx-select"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
              >
                {selectedSite.rooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
          </div>
        </aside>
        <main className="flex-1">
          <div className="max-w-7xl mx-auto px-5 py-8">
        {activeTab === 'overview' && (
          <section className="space-y-6">
            <div>
              <h2 className="text-3xl font-black mb-2">Overview — ภาพรวม</h2>
              <p className="text-slate-400">
                สรุป KPI, SoC (%Battery), Extra-Off และการประหยัดพลังงาน/คาร์บอนสำหรับ {rangeMeta.timeframeLabel}
              </p>
            </div>

            <DateRangeControls />

            <div className="grid lg:grid-cols-2 gap-4">
              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4">KPI ({summaryTimeframeLabel})</h3>
                <div className="grid sm:grid-cols-2 gap-3 mb-6">
                  <div className="cx-subpanel rounded-xl p-4">
                    <div className="flex items-baseline gap-2">
                      <Zap className="w-5 h-5 text-yellow-400" />
                      <span className="text-3xl font-black">
                        {overviewKpi.savingKwh.toLocaleString('th-TH')}
                      </span>
                      <span className="text-slate-400 text-sm">kWh</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">Energy Saving vs Baseline</div>
                  </div>
                  <div className="cx-subpanel rounded-xl p-4">
                    <div className="flex items-baseline gap-2">
                      <TrendingDown className="w-5 h-5 text-green-400" />
                      <span className="text-3xl font-black">
                        {overviewKpi.savingThb.toLocaleString('th-TH')}
                      </span>
                      <span className="text-slate-400 text-sm">฿</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">ค่าไฟที่ประหยัด (TOU)</div>
                  </div>
                  <div className="cx-subpanel rounded-xl p-4">
                    <div className="flex items-baseline gap-2">
                      <Leaf className="w-5 h-5 text-cyan-400" />
                      <span className="text-3xl font-black">
                        {overviewKpi.carbon.toLocaleString('th-TH', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}
                      </span>
                      <span className="text-slate-400 text-sm">tCO₂e</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">การลดคาร์บอน (EF grid)</div>
                  </div>
                  <div className="cx-subpanel rounded-xl p-4">
                    <div className="flex items-baseline gap-2">
                      <Battery className="w-5 h-5 text-blue-400" />
                      <span className="text-3xl font-black">
                        {overviewKpi.extraOff.toLocaleString('th-TH', {
                          minimumFractionDigits: rangeMeta.scaleFactor > 7 ? 0 : 1,
                          maximumFractionDigits: rangeMeta.scaleFactor > 7 ? 0 : 1
                        })}
                      </span>
                      <span className="text-slate-400 text-sm">hrs</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      Extra-Off Hours ({summaryTimeframeLabel})
                    </div>
                  </div>
                </div>
                <div className="grid sm:grid-cols-3 gap-3 mb-6 text-xs text-slate-400">
                  <div className="cx-subpanel rounded-xl p-3">
                    <div className="uppercase tracking-wider flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-red-400"></span>
                      On-Peak OFF
                    </div>
                    <div className="text-xl font-black text-red-300 mt-1">
                      {compressorShutdownSummary.onPeakHours} ชม.
                    </div>
                    <div className="text-[11px] text-slate-500">18:00–22:00 · เลี่ยงไฟแพง</div>
                  </div>
                  <div className="cx-subpanel rounded-xl p-3">
                    <div className="uppercase tracking-wider flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-orange-400"></span>
                      Extra-Off OFF
                    </div>
                    <div className="text-xl font-black text-orange-300 mt-1">
                      {compressorShutdownSummary.extraOffHours} ชม.
                    </div>
                    <div className="text-[11px] text-slate-500">16:00–18:00 · AI Advisory</div>
                  </div>
                  <div className="cx-subpanel rounded-xl p-3">
                    <div className="uppercase tracking-wider flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-green-400"></span>
                      รวมปิดคอมเพรสเซอร์
                    </div>
                    <div className="text-xl font-black text-green-300 mt-1">
                      {compressorShutdownSummary.totalHours} ชม.
                    </div>
                    <div className="text-[11px] text-slate-500">
                      คิดจากช่วง {rangeMeta.timeframeLabel}
                    </div>
                  </div>
                </div>
                <div className="border-t border-slate-700 pt-4 flex flex-wrap gap-2 text-xs">
                  <span className="cx-pill">Time-range: {rangeMeta.description}</span>
                  <span className="cx-pill">Company: {selectedCompany.name}</span>
                  <span className="cx-pill">Site: {selectedSite.name}</span>
                  <span className="cx-pill">Room: {selectedRoom.name}</span>
                  <span className="cx-pill">Tariff: TOU (Peak/Off-peak)</span>
                </div>
              </div>

              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4">PCM Battery — %SoC ({rangeMeta.timeframeLabel})</h3>
                <div className="grid lg:grid-cols-2 gap-6 items-center">
                  <div className="flex justify-center">
                    <button
                      onClick={() => setSoc(Math.floor(40 + Math.random() * 55))}
                      className="relative w-56 h-56 rounded-full cursor-pointer transition-transform hover:scale-105"
                      style={{
                        background: `radial-gradient(circle at 50% 50%, #0b1020 56%, transparent 56%), conic-gradient(#4df3c6 ${soc}%, #22314f 0)`,
                        boxShadow: 'inset 0 0 40px rgba(77,243,198,0.15)',
                        border: '1px solid #1b2238'
                      }}
                    >
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <div className="text-5xl font-black">{soc}%</div>
                        <div className="text-xs text-slate-400 mt-1">State of Charge</div>
                      </div>
                    </button>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center cx-subpanel rounded-xl p-3">
                      <div>
                        <div className="text-xs uppercase tracking-wider text-slate-400">โหมด</div>
                        <div className="text-xs text-slate-500">Charge / Float / Discharge</div>
                      </div>
                      <span className="px-3 py-1 bg-gradient-to-b from-green-200 to-green-400 text-green-900 text-xs font-bold rounded-full border border-green-400">Discharge</span>
                    </div>
                    <div className="flex justify-between items-center cx-subpanel rounded-xl p-3">
                      <div>
                        <div className="text-xs uppercase tracking-wider text-slate-400">SOH (สุขภาพแบต PCM)</div>
                        <div className="text-xs text-slate-500">แนวโน้มความจุ</div>
                      </div>
                      <span className="px-3 py-1 bg-slate-700 text-slate-300 text-xs rounded-full border border-slate-600">98.6%</span>
                    </div>
                    <div className="flex justify-between items-center cx-subpanel rounded-xl p-3">
                      <div>
                        <div className="text-xs uppercase tracking-wider text-slate-400">Guardrails</div>
                        <div className="text-xs text-slate-500">T_room ≤ -20°C · RH ≤ 65%</div>
                      </div>
                      <span className="px-3 py-1 bg-gradient-to-b from-yellow-200 to-yellow-400 text-yellow-900 text-xs font-bold rounded-full border border-yellow-400">Safe</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid xl:grid-cols-3 gap-4">
              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <Target className="w-5 h-5 text-blue-400" />
                  ROI & Payback — มูลค่าที่สร้าง
                </h3>
                <div className="grid sm:grid-cols-2 gap-3 mb-4">
                  <div className="cx-subpanel rounded-xl p-4">
                    <div className="text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                      <CalendarClock className="w-4 h-4 text-blue-300" />
                      Payback
                    </div>
                    <div className="text-3xl font-black mt-1">{roiMetrics.paybackMonths} เดือน</div>
                    <div className="text-xs text-slate-500">คาดคืนทุนภายใน Q1/26</div>
                  </div>
                  <div className="cx-subpanel rounded-xl p-4">
                    <div className="text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-cyan-300" />
                      ROI (rolling 12m)
                    </div>
                    <div className="text-3xl font-black mt-1">{roiMetrics.roiPct}%</div>
                    <div className="text-xs text-slate-500">เพิ่มขึ้น +4 pts จากเดือนก่อน</div>
                  </div>
                  <div className="cx-subpanel rounded-xl p-4">
                    <div className="text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                      <TrendingDown className="w-4 h-4 text-green-300" />
                      {`Savings / ${rangeMeta.shortLabel}`}
                    </div>
                    <div className="text-3xl font-black mt-1">
                      ฿{roiMetrics.timeframeSavingsThb.toLocaleString('th-TH')}
                    </div>
                    <div className="text-xs text-slate-500">รวม Peak shifting + Advisory</div>
                  </div>
                  <div className="cx-subpanel rounded-xl p-4">
                    <div className="text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                      <Zap className="w-4 h-4 text-yellow-300" />
                      Peak Demand ลดลง
                    </div>
                    <div className="text-3xl font-black mt-1">{roiMetrics.avoidedDemandPct}%</div>
                    <div className="text-xs text-slate-500">เทียบ baseline Pre-PCM</div>
                  </div>
                </div>
                <div className="grid sm:grid-cols-3 gap-3 text-xs text-slate-400">
                  {roiHighlights.map((item, idx) => (
                    <div key={idx} className="cx-subpanel rounded-xl p-3">
                      <div className="font-bold text-slate-200">{item.label}</div>
                      <div className="text-lg font-black text-blue-300 mt-1">{item.display}</div>
                      <div className="text-[11px] text-slate-500 mt-1">{item.note}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-green-400" />
                  System Health & Readiness
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {readinessCards.map((card, idx) => (
                    <div key={idx} className="cx-subpanel rounded-xl p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
                        <span>{card.label}</span>
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-slate-800 border border-slate-700 rounded-full text-slate-300">
                          {card.status}
                        </span>
                      </div>
                      <div className="text-2xl font-black text-green-300">{card.value}</div>
                      <div className="text-xs text-slate-500">{card.note}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 text-xs text-slate-500 flex flex-wrap gap-2">
                  <span className="cx-pill">Last incident: 18:05 — pending QA</span>
                  <span className="cx-pill">Guardrails active: 2 ครั้ง</span>
                  <span className="cx-pill">Data sync SLA: &lt; 5 นาที</span>
                </div>
              </div>

              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <TreePine className="w-5 h-5 text-cyan-300" />
                  Sustainability Snapshot
                </h3>
                <div className="space-y-4">
                  <div className="cx-subpanel rounded-xl p-4">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>Carbon (MTD)</span>
                      <span>Target {sustainabilitySnapshot.targetCarbon} tCO₂e</span>
                    </div>
                    <div className="text-3xl font-black text-cyan-300 mt-1">
                      {sustainabilitySnapshot.carbonMtd} tCO₂e
                    </div>
                    <div className="w-full h-2 bg-slate-800 rounded mt-3 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-400 to-blue-500"
                        style={{ width: `${sustainabilitySnapshot.progressPct}%` }}
                      ></div>
                    </div>
                    <div className="text-xs text-slate-500 mt-2">
                      บรรลุ {sustainabilitySnapshot.progressPct}% ของเป้าหมายการลดคาร์บอน
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="cx-subpanel rounded-xl p-4 text-center">
                      <div className="text-xs uppercase tracking-wider text-slate-400">Energy Credits</div>
                      <div className="text-2xl font-black text-cyan-200 mt-1">
                        {sustainabilitySnapshot.energyCredits}
                      </div>
                      <div className="text-xs text-slate-500">พร้อมแลก I-REC</div>
                    </div>
                    <div className="cx-subpanel rounded-xl p-4 text-center">
                      <div className="text-xs uppercase tracking-wider text-slate-400">เทียบเท่าการปลูกต้นไม้</div>
                      <div className="text-2xl font-black text-green-200 mt-1">
                        {sustainabilitySnapshot.equivalentTrees.toLocaleString()}
                      </div>
                      <div className="text-xs text-slate-500">รวมตั้งแต่เริ่มโปรแกรม</div>
                    </div>
                  </div>
                  <div className="text-xs text-slate-500">
                    📅 Next ESG audit: {sustainabilitySnapshot.nextAudit}
                  </div>
                </div>
              </div>
            </div>

            <div className="cx-panel p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold mb-1">Peak Shifting Strategy — กลยุทธ์เลื่อนโหลดไฟ</h3>
                  <p className="text-sm text-slate-400">ชาร์จ PCM ในช่วง Off-Peak (22:00-09:00) ใช้ไฟถูก · Discharge ในช่วง On-Peak (18:00-22:00) ปิดคอมเพรสเซอร์</p>
                </div>
              </div>

              <div className="flex gap-2 cx-subpanel p-4 rounded-lg mb-4 h-64">
                {Array.from({ length: 24 }).map((_, i) => {
                  const compressorKwh = 75;
                  const isChargePeriod = i >= 22 || i < 9;
                  const isOnPeak = i >= 18 && i < 22;
                  const isExtraOff = i >= 16 && i < 18;

                  // TOU: Off-peak = 2.6; Normal/Extra-off/On-peak = 4.3
                  let tariff = 4.3;
                  if (isChargePeriod) tariff = 2.6;

                  const cost = compressorKwh * tariff;
                  const maxCost = compressorKwh * 4.3;
                  const heightPercent = (cost / maxCost) * 100;

                  return (
                    <div key={i} className="flex-1 flex flex-col justify-end items-center gap-1 group relative">
                      <div
                        className={`w-full rounded transition-all ${
                          isChargePeriod ? 'bg-gradient-to-t from-cyan-400 to-blue-500' :
                          isOnPeak ? 'bg-gradient-to-t from-red-400 to-red-600' :
                          isExtraOff ? 'bg-gradient-to-t from-orange-400 to-orange-600' :
                          'bg-gradient-to-t from-slate-600 to-slate-500'
                        }`}
                        style={{
                          height: `${heightPercent}%`,
                          background: isChargePeriod
                            ? 'linear-gradient(to top, #22d3ee, #3b82f6)'
                            : isOnPeak
                            ? 'linear-gradient(to top, #f87171, #dc2626)'
                            : isExtraOff
                            ? 'linear-gradient(to top, #fb923c, #ea580c)'
                            : 'linear-gradient(to top, #94a3b8, #64748b)'
                        }}
                        title={`${i}:00`}
                      >
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block bg-slate-900 text-xs px-3 py-2 rounded whitespace-nowrap z-10 border border-slate-700 shadow-lg">
                          <div className="font-bold text-white mb-1">{i}:00</div>
                          <div className="text-slate-400">อัตรา: {tariff} ฿/kWh</div>
                          <div className="text-slate-400">75 kWh × {tariff} ฿</div>
                          <div className={`font-bold mt-1 ${
                            isOnPeak ? 'text-red-400' :
                            isExtraOff ? 'text-orange-400' :
                            isChargePeriod ? 'text-cyan-400' : 'text-slate-300'
                          }`}>= {cost.toFixed(0)} บาท/ชม.</div>
                        </div>
                      </div>
                      <span className={`text-xs ${i % 2 === 0 ? 'text-slate-400' : 'text-slate-600'}`}>{i}</span>
                    </div>
                  );
                })}
              </div>

              <div className="grid sm:grid-cols-4 gap-2 text-sm">
                <div className="flex items-center gap-2 cx-subpanel p-3 rounded-lg">
                  <span className="w-4 h-4 rounded bg-gradient-to-b from-cyan-400 to-blue-500"></span>
                  <div>
                    <div className="font-bold text-cyan-400">Off-Peak</div>
                    <div className="text-xs text-slate-400">22:00-09:00 · 2.6 ฿/kWh</div>
                    <div className="text-xs font-bold text-cyan-300">= 195 ฿/ชม.</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 cx-subpanel p-3 rounded-lg">
                  <span className="w-4 h-4 rounded bg-gradient-to-b from-slate-600 to-slate-500"></span>
                  <div>
                    <div className="font-bold text-slate-300">Normal</div>
                    <div className="text-xs text-slate-400">09:00-16:00 · 4.3 ฿/kWh</div>
                    <div className="text-xs font-bold text-slate-300">= 323 ฿/ชม.</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 cx-subpanel p-3 rounded-lg">
                  <span className="w-4 h-4 rounded bg-gradient-to-b from-orange-400 to-orange-600"></span>
                  <div>
                    <div className="font-bold text-orange-400">Extra-Off</div>
                    <div className="text-xs text-slate-400">16:00-18:00 · 4.3 ฿/kWh</div>
                    <div className="text-xs font-bold text-orange-300">= 323 ฿/ชม.</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 cx-subpanel p-3 rounded-lg">
                  <span className="w-4 h-4 rounded bg-gradient-to-b from-red-400 to-red-600"></span>
                  <div>
                    <div className="font-bold text-red-400">On-Peak</div>
                    <div className="text-xs text-slate-400">18:00-22:00 · 4.3 ฿/kWh</div>
                    <div className="text-xs font-bold text-red-300">= 323 ฿/ชม.</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Forecast & Timeline moved to Operations */}

          </section>
        )}

        {activeTab === 'operations' && (
          <section className="space-y-6">
            <div>
              <h2 className="text-3xl font-black mb-2">Operations — กระบวนการห้องเย็น</h2>
              <p className="text-slate-400">ติดตามสถานะ Charge/Float/Discharge/Defrost เทียบกับอุณหภูมิ, การเปิดประตู และโหลดสินค้า</p>
            </div>

            <DateRangeControls />

            <div className="grid lg:grid-cols-2 gap-4">
              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-yellow-400" />
                  {`Power Consumption (kW) — การใช้ไฟฟ้า (${rangeMeta.timeframeLabel})`}
                </h3>
                <TimeSeriesChart
                  data={generateTimeSeriesData.powerData}
                  height={220}
                  color="#eab308"
                  fillColor="rgba(234, 179, 8, 0.15)"
                  peakZones={rangeMeta.showPeakZones ? [{ start: 18, end: 22 }] : []}
                  label="kW"
                  unit=" kW"
                  chartType={defaultChartType}
                />
                <div className="mt-3 p-3 cx-subpanel text-xs rounded-lg">
                  <div className="font-bold text-green-400 mb-1">
                    {rangeMeta.showPeakZones ? '✓ Peak Shifting Success' : '✓ Load Overview'}
                  </div>
                  <div className="text-slate-400">
                    {rangeMeta.showPeakZones ? (
                      <>
                        On-Peak ลดเหลือเฉลี่ย{' '}
                        {powerStats.min.toLocaleString('th-TH', { maximumFractionDigits: 1 })} kW ·
                        Off-Peak สูงสุด{' '}
                        {powerStats.max.toLocaleString('th-TH', { maximumFractionDigits: 1 })} kW
                        <br />
                        Extra-Off วันนี้ {kpi.extraOff.toLocaleString('th-TH', {
                          minimumFractionDigits: 1,
                          maximumFractionDigits: 1
                        })}{' '}
                        ชม.
                      </>
                    ) : (
                      <>
                        ค่าเฉลี่ยช่วง {rangeMeta.timeframeLabel}:{' '}
                        {powerStats.average.toLocaleString('th-TH', { maximumFractionDigits: 1 })} kW
                        (ต่ำสุด {powerStats.min.toLocaleString('th-TH', { maximumFractionDigits: 1 })} ·
                        สูงสุด {powerStats.max.toLocaleString('th-TH', { maximumFractionDigits: 1 })})
                        <br />
                        Extra-Off สะสม{' '}
                        {kpi.extraOff.toLocaleString('th-TH', {
                          minimumFractionDigits: rangeMeta.scaleFactor > 7 ? 0 : 1,
                          maximumFractionDigits: rangeMeta.scaleFactor > 7 ? 0 : 1
                        })}{' '}
                        ชม.
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <Battery className="w-5 h-5 text-cyan-400" />
                  {`PCM State of Charge (%) — สถานะความเย็น (${rangeMeta.timeframeLabel})`}
                </h3>
                <TimeSeriesChart
                  data={generateTimeSeriesData.socData}
                  height={220}
                  color="#4df3c6"
                  fillColor="rgba(77, 243, 198, 0.15)"
                  peakZones={rangeMeta.showPeakZones ? [{ start: 18, end: 22 }] : []}
                  label="%"
                  unit="%"
                  chartType={defaultChartType}
                />
                <div className="mt-3 p-3 cx-subpanel text-xs rounded-lg">
                  <div className="font-bold text-cyan-400 mb-1">
                    {rangeMeta.showPeakZones ? '⚡ Charge/Discharge Cycle' : '⚡ SoC Overview'}
                  </div>
                  <div className="text-slate-400">
                    {rangeMeta.showPeakZones ? (
                      <>
                        ช่วง Off-Peak ชาร์จเต็ม · Discharge Extra-Off + On-Peak
                        <br />
                        SoC เฉลี่ย{' '}
                        {socStats.average.toLocaleString('th-TH', { maximumFractionDigits: 1 })}% (
                        สูงสุด {socStats.max.toLocaleString('th-TH', { maximumFractionDigits: 1 })}%)
                      </>
                    ) : (
                      <>
                        ช่วง {rangeMeta.timeframeLabel} รักษา SoC เฉลี่ย{' '}
                        {socStats.average.toLocaleString('th-TH', { maximumFractionDigits: 1 })}% ·
                        สูงสุด {socStats.max.toLocaleString('th-TH', { maximumFractionDigits: 1 })}% ·
                        ต่ำสุด {socStats.min.toLocaleString('th-TH', { maximumFractionDigits: 1 })}%
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-blue-400" />
                  {`Compressor Status — สถานะคอมเพรสเซอร์ (${rangeMeta.timeframeLabel})`}
                </h3>
                <TimeSeriesChart
                  data={generateTimeSeriesData.compressorData}
                  height={200}
                  color="#60a5fa"
                  fillColor="rgba(96, 165, 250, 0.2)"
                  peakZones={rangeMeta.showPeakZones ? [{ start: 18, end: 22 }] : []}
                  label="On/Off"
                  unit=""
                  chartType={defaultChartType}
                />
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div className="cx-subpanel rounded p-2">
                    <div className="text-slate-400">On-Peak Hours</div>
                    <div className="text-lg font-bold text-red-400">0%</div>
                    <div className="text-slate-500">ปิดเพื่อ Discharge</div>
                  </div>
                  <div className="cx-subpanel rounded p-2">
                    <div className="text-slate-400">Off-Peak Hours</div>
                    <div className="text-lg font-bold text-cyan-400">100%</div>
                    <div className="text-slate-500">เปิดเพื่อ Charge</div>
                  </div>
                  <div className="cx-subpanel rounded p-2">
                    <div className="text-slate-400">Daily Runtime</div>
                    <div className="text-lg font-bold text-slate-300">8 hrs</div>
                    <div className="text-slate-500">ลดลง 67%</div>
                  </div>
                </div>
              </div>

              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <span className="text-blue-400">❄️</span>
                  {`Room Temperature (°C) — อุณหภูมิห้องเย็น (${rangeMeta.timeframeLabel})`}
                </h3>
                <TimeSeriesChart
                  data={generateTimeSeriesData.tempData}
                  height={200}
                  color="#38bdf8"
                  fillColor="rgba(56, 189, 248, 0.1)"
                  peakZones={rangeMeta.showPeakZones ? [{ start: 18, end: 22 }] : []}
                  label="°C"
                  unit="°C"
                  yDomain={{ min: -21, max: -17 }}
                  chartType={defaultChartType}
                />
                <div className="mt-3 p-3 cx-subpanel rounded-lg">
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <div className="text-slate-400">Target Range</div>
                      <div className="font-bold text-slate-300">-18°C to -22°C</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Current</div>
                      <div className="font-bold text-green-400">-20.2°C ✓</div>
                    </div>
                    <div>
                      <div className="text-slate-400">Status</div>
                      <div className="font-bold text-green-400">Within Limits</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <ThermometerSnowflake className="w-5 h-5 text-cyan-300" />
                  {`Thermal Buffer Margin — ส่วนต่างความเย็น (${rangeMeta.timeframeLabel})`}
                </h3>
                <TimeSeriesChart
                  data={generateTimeSeriesData.thermalMarginData}
                  height={220}
                  color="#22d3ee"
                  fillColor="rgba(34, 211, 238, 0.18)"
                  label="Margin (°C)"
                  unit="°C"
                  yDomain={{ min: 0, max: 4 }}
                  thresholds={[
                    { value: 1, label: 'Min Safe Margin (°C)', color: '#facc15', dashed: true },
                    { value: 2, label: 'Ideal Target (°C)', color: '#38bdf8' }
                  ]}
                  chartType={defaultChartType}
                />
                <div className="mt-3 grid sm:grid-cols-3 gap-3 text-xs">
                  <div className="cx-subpanel rounded-lg p-3">
                    <div className="text-slate-400 uppercase tracking-wider">เฉลี่ย 24 ชม.</div>
                    <div className="text-xl font-black text-cyan-300 mt-1">
                      {thermalMarginStats.average.toLocaleString('th-TH', {
                        maximumFractionDigits: 1
                      })}°C
                    </div>
                    <div className="text-slate-500">เหนือ Min Safe Margin</div>
                  </div>
                  <div className="cx-subpanel rounded-lg p-3">
                    <div className="text-slate-400 uppercase tracking-wider">ค่าต่ำสุด</div>
                    <div className="text-xl font-black text-yellow-300 mt-1">
                      {thermalMarginStats.minimum.toLocaleString('th-TH', {
                        maximumFractionDigits: 1
                      })}°C
                    </div>
                    <div className="text-slate-500">ช่วง {thermalMarginStats.minimum < 1 ? '⚠ ใกล้ขีดจำกัด' : 'อยู่ในเกณฑ์'}</div>
                  </div>
                  <div className="cx-subpanel rounded-lg p-3">
                    <div className="text-slate-400 uppercase tracking-wider">ล่าสุด</div>
                    <div className="text-xl font-black text-teal-200 mt-1">
                      {thermalMarginStats.latest.toLocaleString('th-TH', {
                        maximumFractionDigits: 1
                      })}°C
                    </div>
                    <div className="text-slate-500">รองรับ Extra-Off ได้อีก ~{Math.max(0, Math.round((thermalMarginStats.latest / 2)))} ชม.</div>
                  </div>
                </div>
              </div>

              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <DoorOpen className="w-5 h-5 text-orange-300" />
                  {`Door Impact vs Compressor Duty (${rangeMeta.timeframeLabel})`}
                </h3>
                <TimeSeriesChart
                  series={doorImpactSeries}
                  height={220}
                  label="Index"
                  unit="%"
                  yDomain={{ min: 0, max: 100 }}
                  rightYDomain={{ min: 0 }}
                  rightLabel="Door Opens"
                  rightUnit=""
                  chartType={defaultChartType}
                />
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-400">
                  <span className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: '#60a5fa' }}></span>
                    Compressor Duty (% runtime)
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: '#f97316' }}></span>
                    Door Impact Index (heat ingress)
                  </span>
                </div>
                <div className="mt-3 grid sm:grid-cols-3 gap-3 text-xs">
                  <div className="cx-subpanel rounded-lg p-3">
                    <div className="text-slate-400 uppercase tracking-wider">Door/ชม.เฉลี่ย</div>
                    <div className="text-xl font-black text-orange-300 mt-1">
                      {doorImpactStats.averageDoor.toLocaleString('th-TH', {
                        maximumFractionDigits: 1
                      })}
                    </div>
                    <div className="text-slate-500">ตั้งเป้า &lt; 7/ชม.</div>
                  </div>
                  <div className="cx-subpanel rounded-lg p-3">
                    <div className="text-slate-400 uppercase tracking-wider">ช่วงเสี่ยงสูง</div>
                    <div className="text-xl font-black text-red-300 mt-1">
                      {doorImpactStats.peakDoorTime}
                    </div>
                    <div className="text-slate-500">
                      เปิด {doorImpactStats.peakDoorValue.toLocaleString('th-TH')} ครั้ง/ชม.
                    </div>
                  </div>
                  <div className="cx-subpanel rounded-lg p-3">
                    <div className="text-slate-400 uppercase tracking-wider">ชั่วโมง Duty ต่ำ</div>
                    <div className="text-xl font-black text-slate-200 mt-1">
                      {doorImpactStats.lowDutyHours.toLocaleString('th-TH')} ชม.
                    </div>
                    <div className="text-slate-500">ควรเฝ้าปริมาณ door เปิด</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="cx-panel p-6">
              <h3 className="text-lg font-bold mb-4">ผลกระทบ Door & Load — การเปิดประตูและโหลดสินค้า</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700">
                      <th className="text-left p-3 text-slate-300 font-bold">ช่วงเวลา</th>
                      <th className="text-left p-3 text-slate-300 font-bold">Compressor</th>
                      <th className="text-left p-3 text-slate-300 font-bold">PCM Mode</th>
                      <th className="text-left p-3 text-slate-300 font-bold">Door Events</th>
                      <th className="text-left p-3 text-slate-300 font-bold">Load In (ตัน)</th>
                      <th className="text-left p-3 text-slate-300 font-bold">หมายเหตุ</th>
                    </tr>
                  </thead>
                  <tbody className="text-slate-300">
                    <tr className="border-b border-slate-800 bg-cyan-950/20">
                      <td className="p-3">00:00–06:00</td>
                      <td className="p-3"><span className="px-2 py-1 bg-green-900 text-green-300 rounded text-xs font-bold">ON</span></td>
                      <td className="p-3"><span className="px-2 py-1 bg-cyan-900 text-cyan-300 rounded text-xs">Charge</span></td>
                      <td className="p-3">2</td>
                      <td className="p-3">0.0</td>
                      <td className="p-3 text-xs text-slate-400">{selectedCompany.name} / {selectedSite.name} / {selectedRoom.name} · Off-Peak Charging</td>
                    </tr>
                    <tr className="border-b border-slate-800">
                      <td className="p-3">06:00–09:00</td>
                      <td className="p-3"><span className="px-2 py-1 bg-yellow-900 text-yellow-300 rounded text-xs font-bold">AUTO</span></td>
                      <td className="p-3"><span className="px-2 py-1 bg-slate-700 text-slate-300 rounded text-xs">Float</span></td>
                      <td className="p-3">8</td>
                      <td className="p-3">2.1</td>
                      <td className="p-3 text-xs text-slate-400">เตรียมรับของเช้า</td>
                    </tr>
                    <tr className="border-b border-slate-800">
                      <td className="p-3">09:00–16:00</td>
                      <td className="p-3"><span className="px-2 py-1 bg-green-900 text-green-300 rounded text-xs font-bold">ON</span></td>
                      <td className="p-3"><span className="px-2 py-1 bg-cyan-900 text-cyan-300 rounded text-xs">Charge</span></td>
                      <td className="p-3">18</td>
                      <td className="p-3">3.2</td>
                      <td className="p-3 text-xs text-slate-400">เตรียมชาร์จก่อน Peak</td>
                    </tr>
                    <tr className="border-b border-slate-800 bg-orange-950/20">
                      <td className="p-3">16:00–18:00</td>
                      <td className="p-3"><span className="px-2 py-1 bg-orange-900 text-orange-300 rounded text-xs font-bold">OFF</span></td>
                      <td className="p-3"><span className="px-2 py-1 bg-orange-900 text-orange-300 rounded text-xs">Discharge</span></td>
                      <td className="p-3">5</td>
                      <td className="p-3">1.5</td>
                      <td className="p-3 text-xs text-slate-400">Extra-Off: AI แนะนำปิด</td>
                    </tr>
                    <tr className="border-b border-slate-800 bg-red-950/20">
                      <td className="p-3">18:00–22:00</td>
                      <td className="p-3"><span className="px-2 py-1 bg-red-900 text-red-300 rounded text-xs font-bold">OFF</span></td>
                      <td className="p-3"><span className="px-2 py-1 bg-red-900 text-red-300 rounded text-xs">Discharge</span></td>
                      <td className="p-3">8</td>
                      <td className="p-3">0.8</td>
                      <td className="p-3 text-xs text-slate-400">On-Peak: ปิดบังคับ</td>
                    </tr>
                    <tr className="bg-cyan-950/20">
                      <td className="p-3">22:00–24:00</td>
                      <td className="p-3"><span className="px-2 py-1 bg-green-900 text-green-300 rounded text-xs font-bold">ON</span></td>
                      <td className="p-3"><span className="px-2 py-1 bg-cyan-900 text-cyan-300 rounded text-xs">Charge</span></td>
                      <td className="p-3">1</td>
                      <td className="p-3">0.3</td>
                      <td className="p-3 text-xs text-slate-400">เริ่มชาร์จ Off-Peak</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="mt-4 p-4 bg-blue-950/30 border border-blue-800 rounded-lg">
                <div className="font-bold text-blue-300 mb-2">💡 Peak Shifting Strategy</div>
                <div className="text-sm text-slate-300 space-y-2">
                  <div>
                    <span className="font-bold text-red-300">On-Peak (18:00-22:00):</span> ปิดคอมเพรสเซอร์บังคับ 100%
                    → PCM Discharge รักษาความเย็น → หลีกเลี่ยงไฟแพง 5.20 ฿/kWh
                  </div>
                  <div>
                    <span className="font-bold text-orange-300">Extra-Off (16:00-18:00):</span> AI แนะนำปิดเพิ่ม
                    → เงื่อนไข: SoC ≥ 90%, โหลดต่ำ, อุณหภูมิเหมาะสม → ประหยัดเพิ่ม 24.8 kWh
                  </div>
                  <div>
                    <span className="font-bold text-cyan-300">Off-Peak (22:00-06:00):</span> ชาร์จ PCM เต็ม
                    → ใช้ไฟถูก 2.50 ฿/kWh → เตรียมพร้อม Discharge วันถัดไป
                  </div>
                  <div className="pt-2 border-t border-blue-800">
                    <span className="text-cyan-400 font-bold">💰 รวมประหยัดค่าไฟ: 1,842 บาท/วัน</span> (156 kWh × อัตราส่วนต่าง TOU)
                  </div>
                </div>
              </div>

            <div className="grid lg:grid-cols-1 gap-4">
              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <CalendarClock className="w-5 h-5 text-yellow-300" />
                  Event Timeline & Decision Log
                </h3>
                <div className="space-y-5">
                  <div className="max-h-64 overflow-y-auto pr-1 space-y-3">
                    {eventTimeline.map((event, idx) => (
                      <div
                        key={`${event.time}-${idx}`}
                        className="relative pl-4 border-l border-slate-700 pb-2"
                      >
                        <span className="absolute -left-2 top-1 w-3 h-3 rounded-full bg-blue-400 shadow-lg"></span>
                        <div className="text-xs text-slate-500">{event.time}</div>
                        <div className="font-bold text-sm text-slate-200">{event.title}</div>
                        <div className="text-xs text-slate-400 mt-1">{event.detail}</div>
                        <div
                          className={`text-xs font-bold mt-1 ${
                            event.tone === 'positive'
                              ? 'text-green-300'
                              : event.tone === 'alert'
                              ? 'text-red-300'
                              : 'text-slate-300'
                          }`}
                        >
                          Impact: {event.impact}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-slate-800 pt-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-bold text-sm text-slate-200 flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-green-300" />
                        Decision Log (3 วันล่าสุด)
                      </div>
                      <span className="text-xs text-slate-500">ติดตามผลเพื่อเรียนรู้</span>
              </div>
              <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                  <thead>
                          <tr className="border-b border-slate-800 text-slate-400">
                            <th className="text-left py-2 pr-4 font-semibold">วันที่</th>
                            <th className="text-left py-2 pr-4 font-semibold">การตัดสินใจ</th>
                            <th className="text-left py-2 pr-4 font-semibold">ผู้รับผิดชอบ</th>
                            <th className="text-left py-2 pr-4 font-semibold">ผลลัพธ์</th>
                            <th className="text-left py-2 font-semibold">Delta</th>
                    </tr>
                  </thead>
                  <tbody className="text-slate-300">
                          {decisionLog.map((item, idx) => (
                            <tr key={`${item.date}-${idx}`} className="border-b border-slate-800">
                              <td className="py-2 pr-4 whitespace-nowrap">{item.date}</td>
                              <td className="py-2 pr-4">{item.action}</td>
                              <td className="py-2 pr-4">{item.owner}</td>
                              <td className="py-2 pr-4">{item.outcome}</td>
                              <td className="py-2 text-green-300 font-bold">{item.delta}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
                  </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'scheduler' && (
          <section className="space-y-6">
            <div>
              <h2 className="text-3xl font-black mb-2">CHILLOX.AI — แนะนำช่วงเวลาปิด</h2>
              <p className="text-slate-400">ระบบ AI วางแผนการปิดคอมเพรสเซอร์อัตโนมัติ โดยเคารพขีดจำกัด Temp/RH, Defrost, และช่วงรับสินค้า</p>
            </div>
            <DateRangeControls />
            <div className="cx-panel p-6">
              <div className="flex flex-wrap gap-2 mb-6">
                <button className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm hover:border-slate-600 transition-colors">Objective: Min Cost</button>
                <button className="px-4 py-2 bg-transparent border border-slate-700 rounded-lg text-sm text-slate-400 hover:border-slate-600 transition-colors">Objective: Min Peak</button>
                <button className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm hover:border-slate-600 transition-colors">Risk: Medium</button>
                <button className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm hover:border-slate-600 transition-colors">Setpoint band: ±1.0°C</button>
                <button className="px-4 py-2 bg-blue-500 text-slate-900 font-bold rounded-lg text-sm hover:bg-blue-400 transition-colors">Apply Advisory</button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700">
                      <th className="text-left p-3 text-slate-300 font-bold">ประเภท</th>
                      <th className="text-left p-3 text-slate-300 font-bold">เริ่ม</th>
                      <th className="text-left p-3 text-slate-300 font-bold">สิ้นสุด</th>
                      <th className="text-left p-3 text-slate-300 font-bold">ระยะเวลา</th>
                      <th className="text-left p-3 text-slate-300 font-bold">คาดผลประหยัด (kWh)</th>
                      <th className="text-left p-3 text-slate-300 font-bold">ความเสี่ยง</th>
                      <th className="text-left p-3 text-slate-300 font-bold">เหตุผล</th>
                      <th className="text-left p-3 text-slate-300 font-bold">ข้อจำกัด</th>
                    </tr>
                  </thead>
                  <tbody className="text-slate-300">
                    {scheduleData.map((row, i) => (
                      <tr key={i} className={`border-b border-slate-800 ${row.type === 'mandatory' ? 'bg-red-950/20' : 'bg-orange-950/20'}`}>
                        <td className="p-3">
                          <span className={`px-2 py-1 rounded text-xs font-bold ${
                            row.type === 'mandatory' ? 'bg-red-900 text-red-300' : 'bg-orange-900 text-orange-300'
                          }`}>
                            {row.type === 'mandatory' ? 'บังคับ' : 'แนะนำ'}
                          </span>
                        </td>
                        <td className="p-3">{row.start}</td>
                        <td className="p-3">{row.end}</td>
                        <td className="p-3">{row.dur}</td>
                        <td className="p-3 font-bold">
                          <div>{row.kwhTotal.toLocaleString('th-TH')} kWh</div>
                          <div className="text-xs text-slate-500 font-normal">{row.appliedNote}</div>
                        </td>
                        <td className="p-3">{row.risk}</td>
                        <td className="p-3 text-xs text-slate-400">{row.reasonNote}</td>
                        <td className="p-3 text-xs text-slate-400">{row.cons}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 grid md:grid-cols-2 gap-4">
                <div className="p-4 bg-red-950/20 border border-red-800 rounded-lg">
                  <div className="font-bold text-red-300 mb-2">🔴 On-Peak (บังคับปิด)</div>
                  <div className="text-xs text-slate-300">
                    ช่วง 18:00-22:00 เป็นช่วงไฟแพงสุด ระบบจะปิดคอมเพรสเซอร์บังคับ 100%
                    โดยพึ่งพา PCM Discharge เพื่อรักษาอุณหภูมิห้องเย็น
                  </div>
                </div>
                <div className="p-4 bg-orange-950/20 border border-orange-800 rounded-lg">
                  <div className="font-bold text-orange-300 mb-2">🟠 Extra-Off (AI แนะนำ)</div>
                  <div className="text-xs text-slate-300">
                    ช่วง 16:00-18:00 เป็นช่วงที่ AI วิเคราะห์แล้วพบว่าสามารถปิดเพิ่มได้
                    เมื่อเงื่อนไข SoC สูง โหลดต่ำ อุณหภูมิเหมาะสม สามารถ Apply หรือ Reject ได้
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-4">*เมื่อเชื่อมต่ออุปกรณ์จริง สามารถสลับ "Advisory → Auto" และมี auto-revert หากเข้าใกล้ขีดจำกัด</p>
            </div>
            <div className="cx-panel p-6">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <GitBranch className="w-5 h-5 text-blue-300" />
                Scenario Comparison — เทียบผลลัพธ์แต่ละฉากทัศน์ (Daily)
              </h3>
              <div className="flex flex-wrap gap-2 mb-4">
                {(['base', 'highDemand'] as ForecastScenario[]).map(key => {
                  if (key === 'tariffRise') return null;
                  const active = schedulerScenarioTab === key;
                  const label = key === 'base' ? 'Base' : 'Demand Surge';
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSchedulerScenarioTab(key)}
                      className={`px-4 py-2 rounded-lg border text-left text-sm transition-colors ${
                        active
                          ? 'bg-blue-500 text-slate-900 border-blue-400'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <TimeSeriesChart
                series={schedulerScenarioEnergySeries}
                height={220}
                label="kW"
                unit=" kW"
                showGrid
              />
              <div className="mt-3 grid sm:grid-cols-3 gap-3 text-xs">
                <div className="cx-subpanel rounded-lg p-3">
                  <div className="text-slate-400 uppercase tracking-wider">{schedulerScenarioSummary.title}</div>
                  <div className="text-[11px] text-slate-500 mt-1">โปรไฟล์โหลดรายชั่วโมง & TOU</div>
                </div>
                <div className="cx-subpanel rounded-lg p-3">
                  <div className="text-slate-400 uppercase tracking-wider">พลังงาน</div>
                  <div className="text-xl font-black text-blue-300 mt-1">
                    {schedulerScenarioSummary.energyKwh.toLocaleString('th-TH')} kWh
                  </div>
                  <div className="text-slate-500 mt-1">รวมทั้งวัน</div>
                </div>
                <div className="cx-subpanel rounded-lg p-3">
                  <div className="text-slate-400 uppercase tracking-wider">ค่าไฟ</div>
                  <div className="text-xl font-black text-green-300 mt-1">
                    ฿{schedulerScenarioSummary.costThb.toLocaleString('th-TH')}
                  </div>
                  <div className="text-slate-500 mt-1">Extra-Off เฉลี่ย {schedulerScenarioSummary.extraOffHours} ชม.</div>
                </div>
              </div>
              <div className="mt-4 space-y-4">
                <TimeSeriesChart
                  series={schedulerTempSeries}
                  height={140}
                  label="°C"
                  unit=" °C"
                  yDomain={{ min: -21, max: -17 }}
                  showGrid
                />
                <div className="grid sm:grid-cols-3 gap-3 text-xs">
                  <div className="cx-subpanel rounded-lg p-3">
                    <div className="text-slate-400 uppercase tracking-wider">Room Temp</div>
                    <div className="text-slate-500 mt-1">ช่วง {schedulerScenarioTab === 'highDemand' ? 'โหลดสูง' : 'ปกติ'} · คอมเพรสเซอร์ ON/OFF</div>
                  </div>
                  <div className="cx-subpanel rounded-lg p-3">
                    <div className="text-slate-400 uppercase tracking-wider">ช่วงอุณหภูมิ</div>
                    <div className="text-xl font-black text-cyan-300 mt-1">
                      {schedulerTempStats.min}°C → {schedulerTempStats.max}°C
                    </div>
                    <div className="text-slate-500 mt-1">ปลายวัน {schedulerTempStats.last}°C</div>
                  </div>
                  <div className="cx-subpanel rounded-lg p-3">
                    <div className="text-slate-400 uppercase tracking-wider">คำอธิบาย</div>
                    <div className="text-slate-300 mt-1">ช่วง ON แกว่ง ~-20 ถึง -19°C · ช่วง OFF ค่อยๆ ขึ้นใกล้ -18°C</div>
                  </div>
                </div>
                <TimeSeriesChart
                  series={schedulerSocSeries}
                  height={140}
                  label="SoC (%)"
                  unit="%"
                  yDomain={{ min: 0, max: 100 }}
                  showGrid
                />
                <div className="grid sm:grid-cols-3 gap-3 text-xs">
                  <div className="cx-subpanel rounded-lg p-3">
                    <div className="text-slate-400 uppercase tracking-wider">%Battery SoC</div>
                    <div className="text-slate-500 mt-1">Charge 00:00–04:00 · Discharge {schedulerScenarioTab === 'highDemand' ? '17:00–22:00' : '16:00–22:00'}</div>
                  </div>
                  <div className="cx-subpanel rounded-lg p-3">
                    <div className="text-slate-400 uppercase tracking-wider">ช่วงค่า</div>
                    <div className="text-xl font-black text-teal-300 mt-1">
                      {schedulerSocStats.min}% → {schedulerSocStats.max}%
                    </div>
                    <div className="text-slate-500 mt-1">ปลายวัน {schedulerSocStats.last}%</div>
                  </div>
                  <div className="cx-subpanel rounded-lg p-3">
                    <div className="text-slate-400 uppercase tracking-wider">คำอธิบาย</div>
                    <div className="text-slate-300 mt-1">ชาร์จจนเต็มก่อนช่วงปิด · ระหว่าง OFF ค่อยๆ ปล่อยจน ~5%</div>
                  </div>
                </div>
              </div>
              <div className="mt-4">
                <TimeSeriesChart
                  series={schedulerScenarioOffBarsSeries}
                  height={140}
                  showGrid
                />
              </div>
              <div className="mt-3 grid sm:grid-cols-3 gap-3 text-xs">
                <div className="cx-subpanel rounded-lg p-3">
                  <div className="text-slate-400 uppercase tracking-wider">บังคับปิด</div>
                  <div className="text-xl font-black text-red-300 mt-1">{schedulerOffSummary.mandatoryLabel}</div>
                  <div className="text-slate-500 mt-1">{schedulerOffSummary.mandatoryHours} ชม. · TOU On-Peak</div>
                </div>
                <div className="cx-subpanel rounded-lg p-3">
                  <div className="text-slate-400 uppercase tracking-wider">Extra-Off (AI)</div>
                  <div className="text-xl font-black text-orange-300 mt-1">{schedulerOffSummary.extraLabel || '-'}</div>
                  <div className="text-slate-500 mt-1">{schedulerOffSummary.extraHours} ชม. · เงื่อนไข SoC/โหลด/Temp</div>
                </div>
                <div className="cx-subpanel rounded-lg p-3">
                  <div className="text-slate-400 uppercase tracking-wider">คำอธิบาย</div>
                  <div className="text-slate-300 mt-1">ปิดตาม TOU เพื่อลดค่าไฟ · AI แนะนำเพิ่มเมื่อปลอดภัย</div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="cx-pill bg-red-900/30 border border-red-800 text-red-300">บังคับปิด 18:00–22:00</span>
                {schedulerScenarioTab === 'highDemand' ? (
                  <span className="cx-pill bg-orange-900/30 border border-orange-800 text-orange-300">Extra-Off (AI): 17:00</span>
                ) : (
                  <>
                    <span className="cx-pill bg-orange-900/30 border border-orange-800 text-orange-300">Extra-Off (AI): 16:00</span>
                    <span className="cx-pill bg-orange-900/30 border border-orange-800 text-orange-300">Extra-Off (AI): 17:00</span>
                  </>
                )}
              </div>
            </div>

            <div className="grid lg:grid-cols-1 gap-4">
              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <ClipboardCheck className="w-5 h-5 text-green-300" />
                  Advisory Compliance Trend — ความร่วมมือกดบล็อก
                </h3>
                <TimeSeriesChart
                  series={advisoryComplianceSeries}
                  height={220}
                  label="%"
                  unit="%"
                  yDomain={{ min: 0, max: 100 }}
                  thresholds={[
                    { value: 85, label: 'Target Adoption', color: '#34d399', dashed: true }
                  ]}
                  chartType={defaultChartType}
                />
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-400">
                  <span className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: '#34d399' }}></span>
                    Applied
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: '#f97316' }}></span>
                    Rejected
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: '#a855f7' }}></span>
                    Auto-rollback
                  </span>
                </div>
                <div className="mt-3 grid sm:grid-cols-3 gap-3 text-xs">
                  <div className="cx-subpanel rounded-lg p-3">
                    <div className="text-slate-400 uppercase tracking-wider">Avg Applied</div>
                    <div className="text-xl font-black text-green-300 mt-1">
                      {advisoryComplianceSummary.appliedAvg}%
                    </div>
                    <div className="text-slate-500">7 วันล่าสุด</div>
                  </div>
                  <div className="cx-subpanel rounded-lg p-3">
                    <div className="text-slate-400 uppercase tracking-wider">Avg Rejected</div>
                    <div className="text-xl font-black text-orange-300 mt-1">
                      {advisoryComplianceSummary.rejectedAvg}%
                    </div>
                    <div className="text-slate-500">ติดตามสาเหตุ</div>
                  </div>
                  <div className="cx-subpanel rounded-lg p-3">
                    <div className="text-slate-400 uppercase tracking-wider">Auto-rollback</div>
                    <div className="text-xl font-black text-purple-300 mt-1">
                      {advisoryComplianceSummary.autoAvg}%
                    </div>
                    <div className="text-slate-500">Guardrail แทรกแซง</div>
                  </div>
                </div>
                <div className="mt-3 text-xs text-slate-500 space-y-1">
                  <div>• Highlight วัน {advisoryComplianceHistory[advisoryComplianceHistory.length - 1].day}: Applied 91% → Savings 24.8 kWh</div>
                  <div>• แนะนำทบทวน slot ที่ reject &gt; 12% (D-5)</div>
                </div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'incidents' && (
          <section className="space-y-6">
            <div>
              <h2 className="text-3xl font-black mb-2">Incidents & Anomaly</h2>
              <p className="text-slate-400">แจ้งเตือนความผิดปกติและเหตุผลที่คาด</p>
            </div>
            <DateRangeControls />
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4">Alerts (ตัวอย่าง)</h3>
                <div className="space-y-3">
                  {alerts.map((alert, i) => (
                    <div key={i} className="flex justify-between items-start gap-4 cx-subpanel rounded-xl p-4">
                      <div className="flex gap-3">
                        {alert.level === 'danger' && <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />}
                        {alert.level === 'warning' && <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />}
                        {alert.level === 'info' && <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />}
                        <div>
                          <div className={`font-bold ${alert.level === 'danger' ? 'text-red-400' : alert.level === 'warning' ? 'text-yellow-400' : 'text-blue-400'}`}>{alert.title}</div>
                          <div className="text-sm text-slate-400 mt-1">{alert.msg}</div>
                        </div>
                      </div>
                      <span className={`px-2 py-1 text-xs font-bold rounded-full whitespace-nowrap ${
                        alert.level === 'danger' ? 'bg-gradient-to-b from-red-200 to-red-400 text-red-900 border border-red-400' :
                        alert.level === 'warning' ? 'bg-gradient-to-b from-yellow-200 to-yellow-400 text-yellow-900 border border-yellow-400' :
                        'bg-slate-700 text-slate-300 border border-slate-600'
                      }`}>{alert.level.toUpperCase()}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4">Root-cause Hints</h3>
                <div className="space-y-3">
                  <details open className="cx-subpanel rounded-xl">
                    <summary className="cursor-pointer p-4 font-bold text-slate-200 hover:text-white">SoC ไม่เพิ่มแม้ compressor = ON</summary>
                    <div className="p-4 pt-0 border-l-4 border-blue-500 ml-4 pl-4 bg-slate-900/50 rounded text-sm text-slate-300">
                      ตรวจสอบ: การสัมผัส PCM, น้ำแข็งสะสม/defrost ทับซ้อน, เซ็นเซอร์ผิดตำแหน่ง
                    </div>
                  </details>
                  <details open className="cx-subpanel rounded-xl">
                    <summary className="cursor-pointer p-4 font-bold text-slate-200 hover:text-white">Discharge เร็วผิดปกติ</summary>
                    <div className="p-4 pt-0 border-l-4 border-blue-500 ml-4 pl-4 bg-slate-900/50 rounded text-sm text-slate-300">
                      ตรวจสอบ: ฉนวน/รอยรั่ว, door เปิดถี่, โหลดสินค้าเข้าเยอะกว่าปกติ
                    </div>
                  </details>
                </div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'portfolio' && (
          <section className="space-y-6">
            <div>
              <h2 className="text-3xl font-black mb-2">Portfolio — หลายห้อง/หลายอาคาร</h2>
              <p className="text-slate-400">จัดอันดับตาม %Saving, kWh/ตร.ม., kWh/ตัน, Extra-Off Utilization, SOH</p>
            </div>
            <DateRangeControls />
            <div className="cx-panel p-6">
              <div className="grid md:grid-cols-4 gap-3 mb-6 text-sm">
                <div className="cx-subpanel rounded-xl p-4">
                  <div className="text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-blue-300" />
                    Avg Saving
                  </div>
                  <div className="text-2xl font-black text-blue-200 mt-1">{benchmarkSummary.avgSaving}%</div>
                  <div className="text-xs text-slate-500">ค่าเฉลี่ยทั้งหมด {portfolioData.length} ห้อง</div>
                </div>
                <div className="cx-subpanel rounded-xl p-4">
                  <div className="text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-yellow-300" />
                    Top Performer
                  </div>
                  <div className="text-2xl font-black text-yellow-200 mt-1">
                    {benchmarkSummary.topSaver ? benchmarkSummary.topSaver.site : '-'}
                  </div>
                  <div className="text-xs text-slate-500">
                    Saving {benchmarkSummary.topSaver ? benchmarkSummary.topSaver.saving : '-'}%
                  </div>
                </div>
                <div className="cx-subpanel rounded-xl p-4">
                  <div className="text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <TrendingDown className="w-4 h-4 text-green-300" />
                    Total Savings
                  </div>
                  <div className="text-2xl font-black text-green-200 mt-1">
                    ฿{benchmarkSummary.totalSavingsThb.toLocaleString('th-TH')}
                  </div>
                  <div className="text-xs text-slate-500">ช่วง {rangeMeta.timeframeLabel}</div>
                </div>
                <div className="cx-subpanel rounded-xl p-4">
                  <div className="text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-green-300" />
                    Extra-Off SLA
                  </div>
                  <div className="text-2xl font-black text-green-200 mt-1">
                    ≥ {benchmarkSummary.extraOffTarget}%
                  </div>
                  <div className="text-xs text-slate-500">
                    {benchmarkSummary.underUtilSites.length} ห้องต่ำกว่า SLA
                  </div>
                </div>
                <div className="cx-subpanel rounded-xl p-4">
                  <div className="text-xs uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <Battery className="w-4 h-4 text-cyan-300" />
                    SOH Watchlist
                  </div>
                  <div className="text-2xl font-black text-cyan-200 mt-1">
                    {benchmarkSummary.sohAlertSites.length === 0 ? '0 ห้อง' : `${benchmarkSummary.sohAlertSites.length} ห้อง`}
                  </div>
                  <div className="text-xs text-slate-500">เป้าหมาย ≥ 97%</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs text-slate-500 mb-6">
                <span className="cx-pill">เป้าหมาย Extra-Off ≥ {benchmarkSummary.extraOffTarget}%</span>
                {benchmarkSummary.underUtilSites.map(room => (
                  <span
                    key={`under-${room.site}`}
                    className="cx-pill bg-red-900/40 border border-red-800 text-red-300"
                  >
                    เพิ่ม Extra-Off: {room.site} ({room.utilization}%)
                  </span>
                ))}
                {benchmarkSummary.sohAlertSites.length === 0 ? (
                  <span className="cx-pill bg-green-900/30 border border-green-800 text-green-300">
                    SOH ทุกห้องอยู่ในเกณฑ์
                  </span>
                ) : (
                  benchmarkSummary.sohAlertSites.map(room => (
                    <span
                      key={`soh-${room.site}`}
                      className="cx-pill bg-orange-900/30 border border-orange-800 text-orange-300"
                    >
                      ตรวจสอบ SOH: {room.site} ({room.soh}%)
                    </span>
                  ))
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700">
                      <th className="text-left p-3 text-slate-300 font-bold">Site/Room</th>
                      <th className="text-left p-3 text-slate-300 font-bold">%Saving</th>
                      <th className="text-left p-3 text-slate-300 font-bold">Savings (฿)</th>
                      <th className="text-left p-3 text-slate-300 font-bold">kWh/ตร.ม.</th>
                      <th className="text-left p-3 text-slate-300 font-bold">kWh/ตัน</th>
                      <th className="text-left p-3 text-slate-300 font-bold">Extra-Off Util.</th>
                      <th className="text-left p-3 text-slate-300 font-bold">SOH</th>
                    </tr>
                  </thead>
                  <tbody className="text-slate-300">
                    {portfolioData.map((row, i) => (
                      <tr key={i} className="border-b border-slate-800">
                        <td className="p-3 font-medium">{row.site}</td>
                        <td className="p-3">{row.saving}%</td>
                        <td className="p-3">฿{(row.savingsThbPerDay * rangeMeta.scaleFactor).toLocaleString('th-TH')}</td>
                        <td className="p-3">{row.kwhPerSqm}</td>
                        <td className="p-3">{row.kwhPerTon}</td>
                        <td className="p-3">{row.utilization}%</td>
                        <td className="p-3">{row.soh}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'esco' && (
          <section className="space-y-6">
            <div>
              <h2 className="text-3xl font-black mb-2">ESCO Model — รายได้ร่วมจากการประหยัดพลังงาน</h2>
              <p className="text-slate-400">
                คำนวณการแบ่งปันผลประหยัดระหว่างลูกค้าและแพลตฟอร์ม โดยปรับ % การแบ่งได้ตามข้อตกลง
              </p>
            </div>
            <DateRangeControls />

            <div className="cx-panel p-6">
              <div className="flex flex-col lg:flex-row gap-6">
                <div className="flex-1 space-y-4">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-slate-400 flex items-center justify-between">
                      <span>สัดส่วนแบ่งประหยัดให้แพลตฟอร์ม</span>
                      <span className="font-bold text-blue-300">{escoSharePct}%</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={80}
                      value={escoSharePct}
                      onChange={(e) => setEscoSharePct(Number(e.target.value))}
                      className="w-full accent-blue-500 mt-2"
                    />
                    <div className="flex justify-between text-xs text-slate-500 mt-1">
                      <span>ลูกค้าถือครองสูง</span>
                      <span>Platform สูง</span>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-3 text-sm">
                    <div className="cx-subpanel rounded-xl p-4">
                      <div className="text-xs uppercase tracking-wider text-slate-400">รวมผลประหยัด</div>
                      <div className="text-2xl font-black text-green-300 mt-1">
                        ฿{escoSummary.totalSavingsThb.toLocaleString('th-TH')}
                      </div>
                      <div className="text-xs text-slate-500">ช่วง {rangeMeta.timeframeLabel}</div>
                    </div>
                    <div className="cx-subpanel rounded-xl p-4">
                      <div className="text-xs uppercase tracking-wider text-slate-400">ส่วนของ Platform</div>
                      <div className="text-2xl font-black text-blue-300 mt-1">
                        ฿{escoSummary.platformShareThb.toLocaleString('th-TH')}
                      </div>
                      <div className="text-xs text-slate-500">
                        เฉลี่ย {escoSummary.avgPlatformDaily.toLocaleString('th-TH', { maximumFractionDigits: 0 })} ฿/วัน
                      </div>
                    </div>
                    <div className="cx-subpanel rounded-xl p-4">
                      <div className="text-xs uppercase tracking-wider text-slate-400">ส่วนของลูกค้า</div>
                      <div className="text-2xl font-black text-yellow-300 mt-1">
                        ฿{escoSummary.clientShareThb.toLocaleString('th-TH')}
                      </div>
                      <div className="text-xs text-slate-500">
                        เฉลี่ย {escoSummary.avgClientDaily.toLocaleString('th-TH', { maximumFractionDigits: 0 })} ฿/วัน
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex-1 cx-subpanel rounded-xl p-4 space-y-3">
                  <div className="text-sm font-bold text-slate-200">เงื่อนไข ESCO ที่นิยม</div>
                  <ul className="space-y-2 text-xs text-slate-400">
                    <li>• กำหนด contract term 3–5 ปี โดยรับประกันประหยัดขั้นต่ำ</li>
                    <li>• หากประหยัดน้อยกว่าที่คาด แพลตฟอร์มรับผิดชอบ defer payment</li>
                    <li>• สามารถปรับ % แบ่งรายได้ตามสัดส่วนการลงทุน (CAPEX vs OPEX)</li>
                    <li>• รายงานผลประหยัดส่งแบบรายเดือน พร้อม audit trace</li>
                  </ul>
                  <div className="border-t border-slate-700 pt-3 text-xs text-slate-500">
                    *เลือก % ที่เหมาะสมกับความเสี่ยงและทุนของลูกค้า เพื่อให้ทั้งสองฝ่าย win-win
                  </div>
                </div>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <TrendingDown className="w-5 h-5 text-green-300" />
                  Cashflow Projection
                </h3>
                <div className="flex flex-wrap gap-2 mb-4">
                  <button
                    type="button"
                    onClick={() => setEscoChartView('total')}
                    className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
                      escoChartView === 'total'
                        ? 'bg-blue-500 text-slate-900'
                        : 'bg-slate-800 border border-slate-700 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    Total Savings
                  </button>
                  <button
                    type="button"
                    onClick={() => setEscoChartView('share')}
                    className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                      escoChartView === 'share'
                        ? 'bg-blue-500 text-slate-900 font-bold'
                        : 'bg-slate-800 border border-slate-700 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    Share Comparison
                  </button>
                </div>
                {escoChartView === 'total' ? (
                  <TimeSeriesChart
                    series={escoTotalSavingsSeries}
                    height={220}
                    label="Savings (฿)"
                    unit=" ฿"
                    showGrid
                    chartType={defaultChartType}
                  />
                ) : (
                  <TimeSeriesChart
                    series={escoShareComparisonSeries}
                    height={220}
                    label="Savings (฿)"
                    unit=" ฿"
                    showGrid
                    chartType={defaultChartType}
                  />
                )}
                <div className="mt-3 p-3 cx-subpanel text-xs rounded-lg">
                  <div className="font-bold text-green-300 mb-1">
                    รวม {rangeMeta.timeframeLabel} — ลูกค้า ฿{escoSummary.clientShareThb.toLocaleString('th-TH')} · Platform ฿{escoSummary.platformShareThb.toLocaleString('th-TH')}
                  </div>
                  <div className="text-slate-400">ปรับ sliding เพื่อจำลองสัญญา ESCO ต่างๆ ได้ทันที</div>
                </div>
              </div>
              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-blue-300" />
                  Payout Template
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-700 text-slate-400">
                        <th className="text-left p-3 font-semibold">ช่วงเวลา</th>
                        <th className="text-right p-3 font-semibold">ประหยัดรวม</th>
                        <th className="text-right p-3 font-semibold">Platform</th>
                        <th className="text-right p-3 font-semibold">ลูกค้า</th>
                      </tr>
                    </thead>
                    <tbody className="text-slate-300">
                      {escoProjections.map((row, idx) => (
                        <tr key={`${row.label}-${idx}`} className="border-b border-slate-800">
                          <td className="p-3">{row.label}</td>
                          <td className="p-3 text-right">฿{row.total.toLocaleString('th-TH')}</td>
                          <td className="p-3 text-right text-blue-300">
                            ฿{row.platform.toLocaleString('th-TH')}
                          </td>
                          <td className="p-3 text-right text-green-300">
                            ฿{row.client.toLocaleString('th-TH')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-3 text-xs text-slate-500">
                  ตัวอย่างข้างต้นใช้อัตราแบ่ง {escoSharePct}% ให้แพลตฟอร์ม · สามารถใส่ลงใน term sheet ESCO ได้ทันที
                </div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'datadict' && (
          <section className="space-y-6">
            <div>
              <h2 className="text-3xl font-black mb-2">Data Dictionary — แบบ Connect & Lite</h2>
              <p className="text-slate-400">ฟิลด์ข้อมูลที่ต้องใช้ แบ่งกลุ่มตามการเชื่อมต่อ</p>
            </div>
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4">Connect (เชื่อมต่อข้อมูลอัตโนมัติ)</h3>
                <ul className="space-y-2 text-sm text-slate-300">
                  <li className="pl-4 border-l-2 border-blue-500"><b>timeseries_power</b>(ts, meter_id, kw, kwh_interval)</li>
                  <li className="pl-4 border-l-2 border-blue-500"><b>timeseries_env</b>(ts, room_id, t_room_c, rh_room_pct, t_amb_c, rh_amb_pct)</li>
                  <li className="pl-4 border-l-2 border-blue-500"><b>compressor_events</b>(ts_start, ts_end, room_id, state, defrost_flag)</li>
                  <li className="pl-4 border-l-2 border-blue-500"><b>door_events</b>(ts_start, ts_end, room_id, count, duration_s)</li>
                  <li className="pl-4 border-l-2 border-blue-500"><b>inventory_flows</b>(ts, room_id, mass_ton, product_type, t_in_c)</li>
                  <li className="pl-4 border-l-2 border-blue-500"><b>pcm_state</b>(ts, room_id, soc_pct, soh_pct, mode, e_stored_kwh)</li>
                  <li className="pl-4 border-l-2 border-blue-500"><b>tariffs</b>(tariff_id, tou_bucket, start_time, end_time, price_thb_per_kwh)</li>
                  <li className="pl-4 border-l-2 border-blue-500"><b>emission_factors</b>(country, period_start, period_end, ef_tco2e_per_kwh)</li>
                </ul>
              </div>
              <div className="cx-panel p-6">
                <h3 className="text-lg font-bold mb-4">Lite (Manual-base; %Battery)</h3>
                <ul className="space-y-2 text-sm text-slate-300">
                  <li className="pl-4 border-l-2 border-cyan-400"><b>lite_daily_form</b>(date, room_id, load_class, ton_in, ton_out, defrost_flag, notes)</li>
                  <li className="pl-4 border-l-2 border-cyan-400"><b>lite_step_test</b>(room_id, start_ts, end_ts, t_curve_json, e_max_kwh_est)</li>
                  <li className="pl-4 border-l-2 border-cyan-400"><b>lite_reco</b>(ts, room_id, extra_off_hours, reason_json, risk_score, applied_flag)</li>
                </ul>
                <details className="mt-6 cx-subpanel rounded-xl">
                  <summary className="cursor-pointer p-4 font-bold text-slate-200">ตรรกะสำคัญ (Lite)</summary>
                  <pre className="p-4 text-xs text-slate-300 bg-slate-900 rounded overflow-x-auto border-t border-slate-700">
• Calibrate E_max จาก Step test
• SoC(t) = (E(t) − E_min) / (E_max − E_min)
• Extra-Off: เลือกช่วงที่ ΔT ต่ำ, load ต่ำ, SoC สูง
                  </pre>
                </details>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'lite-form' && (
          <section className="space-y-6">
            <div>
              <h2 className="text-3xl font-black mb-2">Lite — แบบฟอร์มรายวัน (%Battery)</h2>
              <p className="text-slate-400">สำหรับลูกค้าที่ไม่เชื่อมต่อระบบ: บันทึกข้อมูลรายวันเพื่อคำนวณ SoC และแนะนำ Extra-Off</p>
            </div>
            <div className="cx-panel p-6">
              <div className="grid lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-slate-400 mb-2">วัน/เวลา</label>
                    <input type="date" className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-slate-200 focus:outline-none focus:border-blue-500" defaultValue="2025-11-12" />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-slate-400 mb-2">Load class</label>
                    <select className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-slate-200 focus:outline-none focus:border-blue-500">
                      <option>ต่ำ</option>
                      <option>กลาง</option>
                      <option>สูง</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-slate-400 mb-2">ปริมาณสินค้าเข้า (ตัน/วัน)</label>
                    <input type="number" placeholder="เช่น 3.5" className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-slate-200 focus:outline-none focus:border-blue-500" />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-slate-400 mb-2">Defrost</label>
                    <select className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-slate-200 focus:outline-none focus:border-blue-500">
                      <option>ไม่มี</option>
                      <option>มี</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-slate-400 mb-2">หมายเหตุ</label>
                    <textarea rows={6} placeholder="ประตูเปิดถี่, รับของมาก, เหตุการณ์พิเศษ ฯลฯ" className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-slate-200 focus:outline-none focus:border-blue-500"></textarea>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button className="px-4 py-2 bg-blue-500 text-slate-900 font-bold rounded-lg hover:bg-blue-400 transition-colors">คำนวณ %SoC & Extra-Off</button>
                    <button className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg hover:border-slate-600 transition-colors">บันทึก</button>
                    <button className="px-4 py-2 bg-transparent border border-slate-700 text-slate-400 rounded-lg hover:border-slate-600 transition-colors">รีเซ็ต</button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        <div className="mt-12 pt-6 border-t border-slate-800 text-center text-sm text-slate-500">
          © 2025 CHILLOX.AI — PCM Battery Platform for Cold Room Energy Optimization
        </div>
          </div>
        </main>
      </div>
    </div>
  );
}
