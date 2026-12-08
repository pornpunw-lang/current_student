/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from "react";
import { useLanguage } from "./LanguageContext";
import {
  ComparativeDataset2567_2568,
  ProgramComparisonSummary,
  UnitComparisonSummary,
  parseComparativeCsv,
} from "../utils/csvComparison2567_2568";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  Building2,
  GraduationCap,
  Printer,
  FileDown,
  FileSpreadsheet,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Info,
  Search,
  CheckCircle2,
  ArrowUpDown,
  SlidersHorizontal,
} from "lucide-react";

const CSV_ASSET_PATH = "/assets/aistudio/BU_satisfaction_2567_2568_long_5d8890be.csv";

const fmtScore = (val: number | null | undefined, digits = 2): string =>
  val !== null && val !== undefined && Number.isFinite(val) ? val.toFixed(digits) : "-";

const fmtDelta = (val: number | null | undefined, digits = 2, suffix = ""): string => {
  if (val === null || val === undefined || !Number.isFinite(val)) return "-";
  const sign = val > 0.0001 ? "+" : val < -0.0001 ? "" : "";
  return `${sign}${val.toFixed(digits)}${suffix}`;
};

const deltaColorClass = (val: number | null | undefined, invert = false): string => {
  if (val === null || val === undefined || !Number.isFinite(val)) return "text-slate-400";
  const threshold = 0.005;
  if (Math.abs(val) < threshold) return "text-slate-500";
  const positiveIsGood = !invert;
  const isGood = positiveIsGood ? val > 0 : val < 0;
  return isGood ? "text-emerald-700 font-bold" : "text-rose-600 font-bold";
};

const escapeHtml = (input: string | undefined | null): string =>
  String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const ComparativeReport2567_2568: React.FC = () => {
  const { lang, t } = useLanguage();

  const [dataset, setDataset] = useState<ComparativeDataset2567_2568 | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [scope, setScope] = useState<"executive" | "unit">("executive");
  const [selectedUnitCode, setSelectedUnitCode] = useState<string>("BA");
  const [degreeFilter, setDegreeFilter] = useState<string>("all");
  const [programSearch, setProgramSearch] = useState<string>("");
  const [sortField, setSortField] = useState<"code" | "avg68" | "delta" | "n68">("delta");
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [exportToast, setExportToast] = useState<string | null>(null);

  const [preparingUnit, setPreparingUnit] = useState<string>(
    "สำนักมาตรฐานคุณภาพการศึกษา มหาวิทยาลัยกรุงเทพ"
  );
  const [reportDateText, setReportDateText] = useState<string>(() =>
    new Date().toLocaleDateString("th-TH", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  );
  const [executiveRemarks, setExecutiveRemarks] = useState<string>("");

  const loadCsv = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(CSV_ASSET_PATH);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const text = await res.text();
      const parsed = parseComparativeCsv(text);
      setDataset(parsed);
      if (parsed.units.length > 0 && !parsed.units.some((u) => u.unitCode === selectedUnitCode)) {
        setSelectedUnitCode(parsed.units[0].unitCode);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to load CSV data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCsv();
  }, []);

  const selectedUnit: UnitComparisonSummary | null = useMemo(() => {
    if (!dataset) return null;
    return dataset.units.find((u) => u.unitCode === selectedUnitCode) || dataset.units[0] || null;
  }, [dataset, selectedUnitCode]);

  const sortedUnits = useMemo(() => {
    if (!dataset) return [];
    const list = [...dataset.units];
    list.sort((a, b) => {
      let va: number | string = 0;
      let vb: number | string = 0;
      if (sortField === "code") {
        va = a.unitCode;
        vb = b.unitCode;
        return sortAsc ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
      } else if (sortField === "avg68") {
        va = a.avg3.v68 ?? -1;
        vb = b.avg3.v68 ?? -1;
      } else if (sortField === "delta") {
        va = a.avg3.delta ?? -99;
        vb = b.avg3.delta ?? -99;
      } else {
        va = a.respondents68 ?? -1;
        vb = b.respondents68 ?? -1;
      }
      return sortAsc ? Number(va) - Number(vb) : Number(vb) - Number(va);
    });
    return list;
  }, [dataset, sortField, sortAsc]);

  const filteredPrograms: ProgramComparisonSummary[] = useMemo(() => {
    if (!dataset) return [];
    return dataset.programs.filter((p) => {
      if (p.isDuplicateWithGrad) return false;
      if (scope === "unit" && p.unitCode !== selectedUnitCode) return false;
      if (degreeFilter !== "all" && p.degreeLevel !== degreeFilter) return false;
      if (programSearch.trim()) {
        const q = programSearch.toLowerCase();
        return (
          p.programId.toLowerCase().includes(q) ||
          p.programName.toLowerCase().includes(q) ||
          p.unitCode.toLowerCase().includes(q) ||
          p.unitName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [dataset, scope, selectedUnitCode, degreeFilter, programSearch]);

  const topUnitGainers = useMemo(() => {
    if (!dataset) return [];
    return [...dataset.units]
      .filter((u) => u.avg3.delta !== null)
      .sort((a, b) => (b.avg3.delta ?? 0) - (a.avg3.delta ?? 0))
      .slice(0, 3);
  }, [dataset]);

  const unitWatchlist = useMemo(() => {
    if (!dataset) return [];
    return [...dataset.units]
      .filter((u) => (u.avg3.delta ?? 0) < 0)
      .sort((a, b) => (a.avg3.delta ?? 0) - (b.avg3.delta ?? 0))
      .slice(0, 4);
  }, [dataset]);

  const dimensionChartData = useMemo(() => {
    if (!dataset) return [];
    if (scope === "unit" && selectedUnit) {
      return [
        {
          name: t("ด้านการจัดการศึกษา", "Educational Mgmt"),
          "ปี 2567": selectedUnit.edu.v67 !== null ? Number(selectedUnit.edu.v67.toFixed(2)) : 0,
          "ปี 2568": selectedUnit.edu.v68 !== null ? Number(selectedUnit.edu.v68.toFixed(2)) : 0,
        },
        {
          name: t("ด้านการบริการนักศึกษา", "Student Services"),
          "ปี 2567": selectedUnit.svc.v67 !== null ? Number(selectedUnit.svc.v67.toFixed(2)) : 0,
          "ปี 2568": selectedUnit.svc.v68 !== null ? Number(selectedUnit.svc.v68.toFixed(2)) : 0,
        },
        {
          name: t("ด้านสิ่งสนับสนุนฯ", "Learning Facilities"),
          "ปี 2567": selectedUnit.fac.v67 !== null ? Number(selectedUnit.fac.v67.toFixed(2)) : 0,
          "ปี 2568": selectedUnit.fac.v68 !== null ? Number(selectedUnit.fac.v68.toFixed(2)) : 0,
        },
        {
          name: t("เฉลี่ย 3 ด้านที่เทียบได้", "3-Aspect Mean"),
          "ปี 2567": selectedUnit.avg3.v67 !== null ? Number(selectedUnit.avg3.v67.toFixed(2)) : 0,
          "ปี 2568": selectedUnit.avg3.v68 !== null ? Number(selectedUnit.avg3.v68.toFixed(2)) : 0,
        },
      ];
    }
    const u = dataset.university;
    return [
      {
        name: t("ด้านการจัดการศึกษา", "Educational Mgmt"),
        "ปี 2567": Number((u.weightedEdu.v67 ?? 0).toFixed(2)),
        "ปี 2568": Number((u.weightedEdu.v68 ?? 0).toFixed(2)),
      },
      {
        name: t("ด้านการบริการนักศึกษา", "Student Services"),
        "ปี 2567": Number((u.weightedSvc.v67 ?? 0).toFixed(2)),
        "ปี 2568": Number((u.weightedSvc.v68 ?? 0).toFixed(2)),
      },
      {
        name: t("ด้านสิ่งสนับสนุนฯ", "Learning Facilities"),
        "ปี 2567": Number((u.weightedFac.v67 ?? 0).toFixed(2)),
        "ปี 2568": Number((u.weightedFac.v68 ?? 0).toFixed(2)),
      },
      {
        name: t("เฉลี่ย 3 ด้านที่เทียบได้", "3-Aspect Mean"),
        "ปี 2567": Number((u.weightedAvg3.v67 ?? 0).toFixed(2)),
        "ปี 2568": Number((u.weightedAvg3.v68 ?? 0).toFixed(2)),
      },
    ];
  }, [dataset, scope, selectedUnit, lang]);

  const unitComparisonChartData = useMemo(() => {
    if (!dataset) return [];
    return dataset.units.map((u) => ({
      code: u.unitCode,
      fullName: u.unitName,
      "ปี 2567": u.avg3.v67 !== null ? Number(u.avg3.v67.toFixed(2)) : 0,
      "ปี 2568": u.avg3.v68 !== null ? Number(u.avg3.v68.toFixed(2)) : 0,
    }));
  }, [dataset]);

  const items68ChartData = useMemo(() => {
    if (!dataset) return [];
    const source =
      scope === "unit" && selectedUnit
        ? selectedUnit.items68.map((it) => ({
            code: it.code,
            name: it.name,
            score: it.value !== null ? Number(it.value.toFixed(2)) : 0,
          }))
        : dataset.university.items68Weighted.map((it) => ({
            code: it.code,
            name: it.name,
            score: Number(it.value.toFixed(2)),
          }));
    return [...source].sort((a, b) => b.score - a.score);
  }, [dataset, scope, selectedUnit]);

  const showToast = (msg: string) => {
    setExportToast(msg);
    setTimeout(() => setExportToast(null), 3500);
  };

  const handleSortClick = (field: "code" | "avg68" | "delta" | "n68") => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(field === "code");
    }
  };

  const handleExportCsv = () => {
    if (!dataset) return;
    const esc = (v: string | number | null | undefined) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines: string[] = [];

    lines.push(
      [
        esc("รายงานเปรียบเทียบผลความพึงพอใจ ปีการศึกษา 2567-2568 (มหาวิทยาลัยกรุงเทพ)"),
        esc(scope === "executive" ? "ภาพรวมระดับมหาวิทยาลัย" : selectedUnit?.unitName),
        esc(`จัดทำโดย ${preparingUnit}`),
      ].join(",")
    );
    lines.push("");
    lines.push(
      [
        "รหัสหน่วยงาน",
        "หน่วยงาน/คณะวิชา",
        "ผู้ตอบ 2567",
        "ผู้ตอบ 2568",
        "การจัดการศึกษา 2567",
        "การจัดการศึกษา 2568",
        "ผลต่าง EDU",
        "การบริการ 2567",
        "การบริการ 2568",
        "ผลต่าง SVC",
        "สิ่งสนับสนุน 2567",
        "สิ่งสนับสนุน 2568",
        "ผลต่าง FAC",
        "เฉลี่ย 3 ด้าน 2567",
        "เฉลี่ย 3 ด้าน 2568",
        "ผลต่าง AVG3",
        "เคยร้องเรียน 2567 (%)",
        "เคยร้องเรียน 2568 (%)",
        "แนะนำต่อ 2568 (%)",
      ]
        .map(esc)
        .join(",")
    );

    const targetUnits = scope === "unit" && selectedUnit ? [selectedUnit] : dataset.units;
    targetUnits.forEach((u) => {
      lines.push(
        [
          u.unitCode,
          u.unitName,
          u.respondents67 ?? "",
          u.respondents68 ?? "",
          fmtScore(u.edu.v67),
          fmtScore(u.edu.v68),
          fmtDelta(u.edu.delta),
          fmtScore(u.svc.v67),
          fmtScore(u.svc.v68),
          fmtDelta(u.svc.delta),
          fmtScore(u.fac.v67),
          fmtScore(u.fac.v68),
          fmtDelta(u.fac.delta),
          fmtScore(u.avg3.v67),
          fmtScore(u.avg3.v68),
          fmtDelta(u.avg3.delta),
          fmtScore(u.complaintPct.v67, 1),
          fmtScore(u.complaintPct.v68, 1),
          fmtScore(u.recommendPct68, 1),
        ]
          .map(esc)
          .join(",")
      );
    });

    lines.push("");
    lines.push(
      [
        "ชื่อหลักสูตร",
        "หน่วยงาน",
        "ระดับ",
        "ผู้ตอบ 2567",
        "ผู้ตอบ 2568",
        "EDU 2567",
        "EDU 2568",
        "SVC 2567",
        "SVC 2568",
        "FAC 2567",
        "FAC 2568",
        "AVG3 2567",
        "AVG3 2568",
        "ผลต่าง AVG3",
        "แนะนำต่อ 2568 (%)",
        "หมายเหตุ",
      ]
        .map(esc)
        .join(",")
    );

    filteredPrograms.forEach((p) => {
      lines.push(
        [
          p.programName,
          p.unitName,
          p.degreeLevel,
          p.n67 ?? "",
          p.n68 ?? "",
          fmtScore(p.edu.v67),
          fmtScore(p.edu.v68),
          fmtScore(p.svc.v67),
          fmtScore(p.svc.v68),
          fmtScore(p.fac.v67),
          fmtScore(p.fac.v68),
          fmtScore(p.avg3.v67),
          fmtScore(p.avg3.v68),
          fmtDelta(p.avg3.delta),
          fmtScore(p.recommendPct68, 1),
          p.notes.join("; "),
        ]
          .map(esc)
          .join(",")
      );
    });

    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `BU_Comparison_2567_2568_${scope === "unit" ? selectedUnitCode : "Executive"}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(t("ส่งออกตารางเปรียบเทียบ 2567–2568 (.csv) เรียบร้อยแล้ว", "2567–2568 Comparison CSV exported."));
  };

  const handleExportWord = () => {
    if (!dataset) return;
    const u = dataset.university;
    const isUnit = scope === "unit" && selectedUnit;
    const title = isUnit
      ? `รายงานเปรียบเทียบผลความพึงพอใจ ปีการศึกษา 2567–2568 — ${selectedUnit!.unitName}`
      : "รายงานวิจัยสถาบันเชิงเปรียบเทียบ: ผลความพึงพอใจของนักศึกษา ปีการศึกษา 2567–2568 (ภาพรวมมหาวิทยาลัยกรุงเทพ)";

    const unitRowsHtml = (isUnit ? [selectedUnit!] : dataset.units)
      .map(
        (row) => `
      <tr>
        <td><strong>${escapeHtml(row.unitCode)}</strong> - ${escapeHtml(row.unitName)}</td>
        <td style="text-align:center;">${row.respondents67 ?? "-"}</td>
        <td style="text-align:center;">${row.respondents68 ?? "-"}</td>
        <td style="text-align:center;">${fmtScore(row.edu.v67)} → ${fmtScore(row.edu.v68)} (${fmtDelta(row.edu.delta)})</td>
        <td style="text-align:center;">${fmtScore(row.svc.v67)} → ${fmtScore(row.svc.v68)} (${fmtDelta(row.svc.delta)})</td>
        <td style="text-align:center;">${fmtScore(row.fac.v67)} → ${fmtScore(row.fac.v68)} (${fmtDelta(row.fac.delta)})</td>
        <td style="text-align:center;font-weight:bold;">${fmtScore(row.avg3.v67)} → ${fmtScore(row.avg3.v68)} (${fmtDelta(row.avg3.delta)})</td>
        <td style="text-align:center;">${fmtScore(row.recommendPct68, 1)}%</td>
      </tr>`
      )
      .join("");

    const progRowsHtml = filteredPrograms
      .map(
        (p) => `
      <tr>
        <td>${escapeHtml(p.programName)}</td>
        <td style="text-align:center;">${escapeHtml(p.degreeLevel)}</td>
        <td style="text-align:center;">${p.n67 ?? "-"} / ${p.n68 ?? "-"}</td>
        <td style="text-align:center;">${fmtScore(p.avg3.v67)}</td>
        <td style="text-align:center;font-weight:bold;">${fmtScore(p.avg3.v68)}</td>
        <td style="text-align:center;">${fmtDelta(p.avg3.delta)}</td>
        <td style="text-align:center;">${fmtScore(p.recommendPct68, 1)}%</td>
        <td>${escapeHtml(p.notes.join("; ") || "-")}</td>
      </tr>`
      )
      .join("");

    const itemRowsHtml = items68ChartData
      .map(
        (it, i) => `
      <tr>
        <td style="text-align:center;">${i + 1}</td>
        <td>${escapeHtml(it.code)}</td>
        <td>${escapeHtml(it.name)}</td>
        <td style="text-align:center;font-weight:bold;">${it.score.toFixed(2)}</td>
      </tr>`
      )
      .join("");

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(title)}</title>
        <style>
          body { font-family: "TH Sarabun New", "Noto Sans Thai", Arial, sans-serif; font-size: 13pt; color: #0f172a; line-height: 1.5; }
          h1 { font-size: 18pt; color: #0f172a; margin-bottom: 4pt; }
          h2 { font-size: 15pt; color: #c2410c; border-bottom: 1.5pt solid #f97316; padding-bottom: 4pt; margin-top: 16pt; }
          table { width: 100%; border-collapse: collapse; margin-top: 8pt; margin-bottom: 12pt; font-size: 10.5pt; }
          th, td { border: 1pt solid #cbd5e1; padding: 5pt 6pt; vertical-align: top; }
          th { background-color: #f1f5f9; font-weight: bold; text-align: center; }
          .box { background: #f8fafc; border: 1pt solid #cbd5e1; padding: 10pt; margin-bottom: 12pt; }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(title)}</h1>
        <p><strong>หน่วยงานจัดทำ:</strong> ${escapeHtml(preparingUnit)} | <strong>วันที่รายงาน:</strong> ${escapeHtml(reportDateText)}</p>

        <h2>1. บทสรุปเปรียบเทียบหลัก (Executive Comparison 2567–2568)</h2>
        <div class="box">
          <ul>
            <li><strong>ผู้ตอบแบบสอบถาม (ระดับมหาวิทยาลัย ไม่นับซ้ำบัณฑิตศึกษา):</strong> ปี 2567 จำนวน ${u.dedupRespondents67.toLocaleString()} คน → ปี 2568 จำนวน ${u.dedupRespondents68.toLocaleString()} คน (${fmtDelta(u.dedupDeltaPct, 1, "%")})</li>
            <li><strong>คะแนนเฉลี่ย 3 ด้านที่เทียบได้ (Weighted Mean):</strong> ปี 2567 = ${fmtScore(u.weightedAvg3.v67)} → ปี 2568 = ${fmtScore(u.weightedAvg3.v68)} (${fmtDelta(u.weightedAvg3.delta)})</li>
            <li><strong>ด้านการจัดการศึกษา (EDU):</strong> ${fmtScore(u.weightedEdu.v67)} → ${fmtScore(u.weightedEdu.v68)} (${fmtDelta(u.weightedEdu.delta)})</li>
            <li><strong>ด้านการบริการนักศึกษา (SVC):</strong> ${fmtScore(u.weightedSvc.v67)} → ${fmtScore(u.weightedSvc.v68)} (${fmtDelta(u.weightedSvc.delta)})</li>
            <li><strong>ด้านสิ่งสนับสนุนการเรียนรู้ (FAC):</strong> ${fmtScore(u.weightedFac.v67)} → ${fmtScore(u.weightedFac.v68)} (${fmtDelta(u.weightedFac.delta)})</li>
            <li><strong>อัตราการเคยร้องเรียน:</strong> ${fmtScore(u.weightedComplaintPct.v67, 1)}% → ${fmtScore(u.weightedComplaintPct.v68, 1)}% (${fmtDelta(u.weightedComplaintPct.delta, 1, " pp")})</li>
            <li><strong>อัตราการแนะนำมหาวิทยาลัยต่อ (ปี 2568):</strong> ${u.weightedRecommendPct68.toFixed(1)}%</li>
          </ul>
          ${executiveRemarks.trim() ? `<p><strong>หมายเหตุผู้วิจัยสถาบัน:</strong> ${escapeHtml(executiveRemarks)}</p>` : ""}
        </div>

        <h2>2. ตารางเปรียบเทียบรายคณะ / หน่วยงาน (2567 vs 2568)</h2>
        <table>
          <thead>
            <tr>
              <th>คณะวิชา / หน่วยงาน</th>
              <th>n (2567)</th>
              <th>n (2568)</th>
              <th>การจัดการศึกษา</th>
              <th>การบริการฯ</th>
              <th>สิ่งสนับสนุนฯ</th>
              <th>เฉลี่ย 3 ด้าน</th>
              <th>แนะนำต่อ 2568</th>
            </tr>
          </thead>
          <tbody>${unitRowsHtml}</tbody>
        </table>

        <h2>3. ผลรายข้อย่อยปี 2568 เรียงลำดับคะแนนสูงสุด–ต่ำสุด (14 ข้อ)</h2>
        <table>
          <thead>
            <tr>
              <th>อันดับ</th>
              <th>รหัส</th>
              <th>ประเด็นการประเมิน (ปี 2568)</th>
              <th>คะแนนเฉลี่ย</th>
            </tr>
          </thead>
          <tbody>${itemRowsHtml}</tbody>
        </table>

        <h2>4. ตารางเปรียบเทียบรายหลักสูตร (2567 vs 2568)</h2>
        <table>
          <thead>
            <tr>
              <th>ชื่อหลักสูตร</th>
              <th>ระดับ</th>
              <th>ผู้ตอบ (67/68)</th>
              <th>เฉลี่ย 2567</th>
              <th>เฉลี่ย 2568</th>
              <th>ผลต่าง</th>
              <th>แนะนำต่อ 2568</th>
              <th>หมายเหตุ</th>
            </tr>
          </thead>
          <tbody>${progRowsHtml}</tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(["\uFEFF", html], { type: "application/msword;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `BU_Comparative_Report_2567_2568_${isUnit ? selectedUnitCode : "Executive"}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(t("ส่งออกรายงานเปรียบเทียบฉบับ Word (.doc) เรียบร้อยแล้ว", "Comparative Word (.doc) report downloaded."));
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center space-y-3 shadow-sm">
        <div className="w-8 h-8 border-2 border-[#f97316] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm text-slate-600 font-semibold">
          {t("กำลังประมวลผลข้อมูลเปรียบเทียบ ปีการศึกษา 2567–2568...", "Processing 2567–2568 comparative dataset...")}
        </p>
      </div>
    );
  }

  if (error || !dataset) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-10 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-rose-500 mx-auto" />
        <h3 className="text-base font-bold text-slate-900">
          {t("ไม่สามารถโหลดไฟล์ข้อมูลเปรียบเทียบ 2567–2568 ได้", "Failed to load 2567–2568 comparison CSV")}
        </h3>
        <p className="text-xs text-slate-500">{error}</p>
        <button
          type="button"
          onClick={loadCsv}
          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
        >
          {t("ลองโหลดใหม่อีกครั้ง", "Retry")}
        </button>
      </div>
    );
  }

  const uSum = dataset.university;
  const activeMetrics =
    scope === "unit" && selectedUnit
      ? {
          n67: selectedUnit.respondents67 ?? 0,
          n68: selectedUnit.respondents68 ?? 0,
          nDeltaPct: selectedUnit.respondentsDeltaPct ?? 0,
          avg3: selectedUnit.avg3,
          edu: selectedUnit.edu,
          svc: selectedUnit.svc,
          fac: selectedUnit.fac,
          complaintPct: selectedUnit.complaintPct,
          recommendPct68: selectedUnit.recommendPct68 ?? 0,
          engagement: selectedUnit.engagement,
          complaintHandlingSat: selectedUnit.complaintHandlingSat,
        }
      : {
          n67: uSum.dedupRespondents67,
          n68: uSum.dedupRespondents68,
          nDeltaPct: uSum.dedupDeltaPct,
          avg3: uSum.weightedAvg3,
          edu: uSum.weightedEdu,
          svc: uSum.weightedSvc,
          fac: uSum.weightedFac,
          complaintPct: uSum.weightedComplaintPct,
          recommendPct68: uSum.weightedRecommendPct68,
          engagement: uSum.weightedEngagement,
          complaintHandlingSat: uSum.weightedComplaintHandlingSat,
        };

  return (
    <div className="space-y-6">
      {exportToast && (
        <div className="print:hidden bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{exportToast}</span>
        </div>
      )}

      {/* Control Toolbar (Hidden on Print) */}
      <div className="print:hidden bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#c2410c]">
              {t(
                "ชุดข้อมูลจริง ปีการศึกษา 2567–2568 • 15 หน่วยงาน • 64 หลักสูตรไม่นับซ้ำ",
                "VERIFIED INSTITUTIONAL DATASET 2567–2568 • 15 UNITS • 64 UNIQUE PROGRAMS"
              )}
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {t(
                "รายงานวิจัยสถาบันเชิงเปรียบเทียบ ปีการศึกษา 2567–2568",
                "Comparative Institutional Research Report (AY 2567 vs 2568)"
              )}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSettings((p) => !p)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {t("ตั้งค่าหัวรายงาน / หมายเหตุ", "Report Settings")}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              {t("ตารางเปรียบเทียบ (.csv)", "Export CSV")}
            </button>
            <button
              type="button"
              onClick={handleExportWord}
              className="px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <FileDown className="w-3.5 h-3.5" />
              {t("ส่งออก Word (.doc)", "Export Word")}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bu-bg-primary hover:opacity-95 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <Printer className="w-3.5 h-3.5" />
              {t("พิมพ์ / บันทึก PDF", "Print / Save PDF")}
            </button>
          </div>
        </div>

        {/* Scope Selector Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-3 border-t border-slate-100">
          <div className="md:col-span-5 space-y-1.5">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              {t("ขอบเขตการนำเสนอ", "Report Scope")}
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setScope("executive")}
                className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  scope === "executive" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Building2 className="w-3.5 h-3.5 text-[#f97316]" />
                {t("ระดับมหาวิทยาลัย", "Executive (All BU)")}
              </button>
              <button
                type="button"
                onClick={() => setScope("unit")}
                className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  scope === "unit" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
                {t("รายคณะ / บัณฑิตศึกษา", "School / Unit")}
              </button>
            </div>
          </div>

          {scope === "unit" ? (
            <div className="md:col-span-7 space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                {t("เลือกคณะวิชา / หน่วยงาน (15 หน่วยงาน)", "Select Faculty / Academic Unit")}
              </label>
              <select
                value={selectedUnitCode}
                onChange={(e) => setSelectedUnitCode(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-[#f97316]"
              >
                {dataset.units.map((u) => (
                  <option key={u.unitCode} value={u.unitCode}>
                    {u.unitCode} — {u.unitName} (2567: {u.respondents67 ?? 0} คน → 2568: {u.respondents68 ?? 0} คน)
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="md:col-span-7 flex items-end">
              <div className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-700 flex items-center gap-2.5">
                <Info className="w-4 h-4 text-slate-500 shrink-0" />
                <span>
                  {t(
                    "เปรียบเทียบ 3 มิติที่มีความสอดคล้องเชิงเครื่องมือระหว่างปี 2567 และ 2568 พร้อมตัวเลขฐานข้อมูลไม่นับซ้ำระดับบัณฑิตศึกษา",
                    "Compares the 3 instrument-aligned satisfaction dimensions across 2567 & 2568 with deduplicated university totals."
                  )}
                </span>
              </div>
            </div>
          )}
        </div>

        {showSettings && (
          <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-slate-600 block">{t("หน่วยงานผู้จัดทำรายงาน", "Preparing Unit")}</label>
              <input
                type="text"
                value={preparingUnit}
                onChange={(e) => setPreparingUnit(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium outline-none focus:border-[#f97316]"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-slate-600 block">{t("วันที่นำเสนอรายงาน", "Report Date")}</label>
              <input
                type="text"
                value={reportDateText}
                onChange={(e) => setReportDateText(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium outline-none focus:border-[#f97316]"
              />
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="font-bold text-slate-600 block">
                {t("ข้อสังเกตและมติเชิงนโยบายเพิ่มเติม (แสดงในบทสรุปผู้บริหาร)", "Executive Notes (Optional)")}
              </label>
              <textarea
                rows={2}
                value={executiveRemarks}
                onChange={(e) => setExecutiveRemarks(e.target.value)}
                placeholder={t(
                  "ระบุข้อเสนอแนะสำหรับที่ประชุมผู้บริหาร หรือคณะกรรมการประจำคณะ...",
                  "Add strategic policy remarks for executive or school review..."
                )}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium outline-none focus:border-[#f97316]"
              />
            </div>
          </div>
        )}
      </div>

      {/* ==================== FORMAL PRINTABLE A4 REPORT DOCUMENT ==================== */}
      <article className="bg-white rounded-2xl border border-slate-200 shadow-sm print:shadow-none print:border-none print:rounded-none overflow-hidden text-slate-900">
        {/* Formal Masthead */}
        <div className="border-b border-slate-200 bg-slate-900 text-white p-7 sm:p-9 print:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="bg-white rounded-xl p-2 shrink-0">
                <img
                  src="/assets/aistudio/Logo_BU_____2.5_x_______8_9ba7c524.jpg"
                  alt="Bangkok University Logo"
                  className="h-11 w-auto object-contain"
                />
              </div>
              <div className="space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-widest text-orange-300">
                  {scope === "executive"
                    ? t(
                        "รายงานวิจัยสถาบันเชิงเปรียบเทียบ • นำเสนอผู้บริหารมหาวิทยาลัย",
                        "COMPARATIVE INSTITUTIONAL RESEARCH • EXECUTIVE BRIEFING"
                      )
                    : t(
                        "รายงานวิจัยสถาบันเชิงเปรียบเทียบ • ระดับคณะวิชา / หน่วยงาน",
                        "COMPARATIVE INSTITUTIONAL RESEARCH • SCHOOL / UNIT REPORT"
                      )}
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold leading-snug text-white">
                  {t(
                    "รายงานเปรียบเทียบผลความพึงพอใจของนักศึกษา ปีการศึกษา 2567–2568",
                    "Bangkok University Student Satisfaction Comparative Report (AY 2567–2568)"
                  )}
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 font-medium">
                  {scope === "executive"
                    ? t(
                        "ขอบเขต: ภาพรวมทั้งมหาวิทยาลัย (15 หน่วยงาน / 64 หลักสูตรไม่นับซ้ำ)",
                        "Scope: University-Wide Overview (15 Academic Units / 64 Unique Programs)"
                      )
                    : `${selectedUnit?.unitCode} — ${selectedUnit?.unitName}`}
                </p>
              </div>
            </div>

            <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-3 text-right shrink-0">
              <div className="text-[10px] uppercase tracking-wider text-slate-300 font-bold">
                {t("จำนวนผู้ตอบแบบสอบถาม", "Respondents (2567 → 2568)")}
              </div>
              <div className="text-xl font-black text-white font-mono tabular-nums">
                {activeMetrics.n67.toLocaleString()} → {activeMetrics.n68.toLocaleString()}
              </div>
              <div className="text-[11px] text-orange-200 font-mono tabular-nums">
                {fmtDelta(activeMetrics.nDeltaPct, 1, "%")} {t("จากปี 2567", "vs 2567")}
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
            <span>
              <strong className="text-white">{t("จัดทำโดย:", "Prepared by:")}</strong> {preparingUnit}
            </span>
            <span>
              <strong className="text-white">{t("วันที่รายงาน:", "Report Date:")}</strong> {reportDateText}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-9 print:p-4 space-y-9">
          {/* ==================== SECTION 1: EXECUTIVE KPI SNAPSHOT ==================== */}
          <section className="space-y-5 report-break-inside-avoid">
            <div className="flex items-center gap-2.5 border-b border-slate-200 pb-2.5">
              <span className="w-7 h-7 rounded-lg bu-bg-primary text-white text-xs font-black flex items-center justify-center">
                1
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                {t(
                  "บทสรุปเปรียบเทียบตัวชี้วัดหลัก (ปีการศึกษา 2567 เทียบกับ 2568)",
                  "Section 1: Core Comparative KPIs (AY 2567 vs AY 2568)"
                )}
              </h2>
            </div>

            {/* 4 Headline KPI Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
                <div className="text-xs font-bold text-slate-500">
                  {t("เฉลี่ย 3 ด้านที่เทียบได้", "Comparable 3-Aspect Mean")}
                </div>
                <div className="text-2xl font-black text-slate-900 font-mono tabular-nums">
                  {fmtScore(activeMetrics.avg3.v68)}
                </div>
                <div className="text-[11px] text-slate-600 flex items-center justify-between font-mono tabular-nums">
                  <span>2567: {fmtScore(activeMetrics.avg3.v67)}</span>
                  <span className={deltaColorClass(activeMetrics.avg3.delta)}>
                    Δ {fmtDelta(activeMetrics.avg3.delta)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
                <div className="text-xs font-bold text-slate-500">
                  {t("จำนวนผู้ตอบแบบสอบถาม", "Total Respondents")}
                </div>
                <div className="text-2xl font-black text-slate-900 font-mono tabular-nums">
                  {activeMetrics.n68.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-600 flex items-center justify-between font-mono tabular-nums">
                  <span>2567: {activeMetrics.n67.toLocaleString()}</span>
                  <span className={deltaColorClass(activeMetrics.nDeltaPct)}>
                    {fmtDelta(activeMetrics.nDeltaPct, 1, "%")}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
                <div className="text-xs font-bold text-slate-500">
                  {t("ผู้ตอบที่เคยร้องเรียน", "Complaint Incidence Rate")}
                </div>
                <div className="text-2xl font-black text-slate-900 font-mono tabular-nums">
                  {fmtScore(activeMetrics.complaintPct.v68, 1)}%
                </div>
                <div className="text-[11px] text-slate-600 flex items-center justify-between font-mono tabular-nums">
                  <span>2567: {fmtScore(activeMetrics.complaintPct.v67, 1)}%</span>
                  <span className={deltaColorClass(activeMetrics.complaintPct.delta, true)}>
                    {fmtDelta(activeMetrics.complaintPct.delta, 1, " pp")}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
                <div className="text-xs font-bold text-slate-500">
                  {t("แนะนำให้ญาติ/เพื่อนมาเรียน (2568)", "Advocacy / Recommend (2568)")}
                </div>
                <div className="text-2xl font-black text-[#c2410c] font-mono tabular-nums">
                  {activeMetrics.recommendPct68.toFixed(1)}%
                </div>
                <div className="text-[11px] text-slate-500">
                  {t("ตัวชี้วัดใหม่ในปีการศึกษา 2568", "Introduced in AY 2568 survey")}
                </div>
              </div>
            </div>

            {/* 3 Comparable Dimensions Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  title: t("1. ด้านการจัดการศึกษา (EDU)", "1. Educational Management (EDU)"),
                  pair: activeMetrics.edu,
                  desc: t(
                    "เทียบจาก D67_1 (คุณภาพหลักสูตร/การเรียนการสอน) กับ D68_EDU",
                    "Compares 2567 D67_1 with 2568 D68_EDU"
                  ),
                },
                {
                  title: t("2. ด้านการบริการนักศึกษา (SVC)", "2. Student Services (SVC)"),
                  pair: activeMetrics.svc,
                  desc: t(
                    "เทียบจาก D67_3 (การบริการนักศึกษา) กับ D68_SVC",
                    "Compares 2567 D67_3 with 2568 D68_SVC"
                  ),
                },
                {
                  title: t("3. ด้านสิ่งสนับสนุนการเรียนรู้ (FAC)", "3. Learning Facilities (FAC)"),
                  pair: activeMetrics.fac,
                  desc: t(
                    "เทียบจาก D67_6 (สิ่งสนับสนุนการเรียนรู้) กับ D68_FAC",
                    "Compares 2567 D67_6 with 2568 D68_FAC"
                  ),
                },
              ].map((dim, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 p-4 space-y-2 bg-white">
                  <div className="text-xs font-extrabold text-slate-800">{dim.title}</div>
                  <div className="flex items-baseline justify-between gap-2 font-mono tabular-nums">
                    <div>
                      <span className="text-xs text-slate-500 mr-1.5">2567:</span>
                      <span className="text-base font-bold text-slate-700">{fmtScore(dim.pair.v67)}</span>
                      <span className="mx-2 text-slate-300">→</span>
                      <span className="text-xs text-slate-500 mr-1.5">2568:</span>
                      <span className="text-xl font-black text-slate-900">{fmtScore(dim.pair.v68)}</span>
                    </div>
                    <span className={`text-sm font-mono tabular-nums ${deltaColorClass(dim.pair.delta)}`}>
                      {fmtDelta(dim.pair.delta)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">{dim.desc}</div>
                </div>
              ))}
            </div>

            {/* Key Findings & Highlights Box */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5 text-xs leading-relaxed">
              <div className="font-extrabold text-slate-900">
                {t("ประเด็นสำคัญสำหรับผู้บริหาร (Executive Takeaways)", "Executive Takeaways")}
              </div>
              {scope === "executive" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="font-bold text-emerald-800 flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5" />
                      {t("พัฒนาการเชิงบวกและหน่วยงานที่ปรับตัวสูงขึ้น", "Key Gains & Top Improving Units")}
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700">
                      <li>
                        {t(
                          `ผู้ตอบแบบสอบถามเพิ่มขึ้นจาก ${uSum.dedupRespondents67.toLocaleString()} เป็น ${uSum.dedupRespondents68.toLocaleString()} คน (+${uSum.dedupDeltaPct.toFixed(1)}%) และอัตราการร้องเรียนลดลงจาก ${fmtScore(uSum.weightedComplaintPct.v67, 1)}% เหลือ ${fmtScore(uSum.weightedComplaintPct.v68, 1)}%`,
                          `Unique respondents grew +${uSum.dedupDeltaPct.toFixed(1)}% (${uSum.dedupRespondents67.toLocaleString()} → ${uSum.dedupRespondents68.toLocaleString()}), while complaint incidence dropped from ${fmtScore(uSum.weightedComplaintPct.v67, 1)}% to ${fmtScore(uSum.weightedComplaintPct.v68, 1)}%.`
                        )}
                      </li>
                      <li>
                        {t(
                          `ด้านการจัดการศึกษา (+0.04) และด้านการบริการนักศึกษา (+0.04) ปรับตัวดีขึ้นทั้งระดับมหาวิทยาลัย`,
                          `Educational Management (+0.04) and Student Services (+0.04) both improved university-wide.`
                        )}
                      </li>
                      <li>
                        {t("หน่วยงานที่มีค่าเฉลี่ย 3 ด้านเพิ่มขึ้นสูงสุด: ", "Top gaining units (Δ 3-aspect mean): ")}
                        {topUnitGainers
                          .map((g) => `${g.unitCode} (${fmtDelta(g.avg3.delta)})`)
                          .join(" · ")}
                      </li>
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-bold text-rose-700 flex items-center gap-1.5">
                      <TrendingDown className="w-3.5 h-3.5" />
                      {t("ประเด็นเฝ้าระวังและจุดที่ควรเร่งพัฒนา", "Strategic Watchlist & Improvement Priorities")}
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700">
                      <li>
                        {t(
                          `ด้านสิ่งสนับสนุนการเรียนรู้ (FAC) ลดลงจาก ${fmtScore(uSum.weightedFac.v67)} เป็น ${fmtScore(uSum.weightedFac.v68)} (-0.07) โดยเฉพาะข้อย่อย I68_12 อินเทอร์เน็ต/WIFI (${uSum.items68Weighted.find((i) => i.code === "I68_12")?.value.toFixed(2)}) และ I68_13 สถานที่พักผ่อนฯ (${uSum.items68Weighted.find((i) => i.code === "I68_13")?.value.toFixed(2)})`,
                          `Learning Facilities dipped -0.07 (${fmtScore(uSum.weightedFac.v67)} → ${fmtScore(uSum.weightedFac.v68)}), driven primarily by I68_12 Wi-Fi/Internet (${uSum.items68Weighted.find((i) => i.code === "I68_12")?.value.toFixed(2)}) and I68_13 Common Spaces (${uSum.items68Weighted.find((i) => i.code === "I68_13")?.value.toFixed(2)}).`
                        )}
                      </li>
                      <li>
                        {t("หน่วยงานที่ค่าเฉลี่ย 3 ด้านลดลง: ", "Units with negative Δ (watch): ")}
                        {unitWatchlist.map((w) => `${w.unitCode} (${fmtDelta(w.avg3.delta)})`).join(" · ")}
                      </li>
                    </ul>
                  </div>
                </div>
              ) : (
                selectedUnit && (
                  <div className="space-y-1 text-slate-700">
                    <p>
                      <strong>{selectedUnit.unitName}</strong>{" "}
                      {t(
                        `มีค่าเฉลี่ย 3 ด้านในปี 2568 อยู่ที่ ${fmtScore(selectedUnit.avg3.v68)} (เทียบปี 2567: ${fmtScore(selectedUnit.avg3.v67)}, ผลต่าง ${fmtDelta(selectedUnit.avg3.delta)}) ซึ่ง${
                          (selectedUnit.avg3.v68 ?? 0) >= (uSum.weightedAvg3.v68 ?? 0) ? "สูงกว่า" : "ต่ำกว่า"
                        }ค่าเฉลี่ยรวมมหาวิทยาลัย (${fmtScore(uSum.weightedAvg3.v68)})`,
                        `posted a 3-aspect mean of ${fmtScore(selectedUnit.avg3.v68)} in 2568 (vs 2567: ${fmtScore(selectedUnit.avg3.v67)}, Δ ${fmtDelta(selectedUnit.avg3.delta)}), compared against the BU average of ${fmtScore(uSum.weightedAvg3.v68)}.`
                      )}
                    </p>
                    {selectedUnit.notes.length > 0 && (
                      <p className="text-amber-800 font-medium">
                        {t("หมายเหตุจากชุดข้อมูล:", "Dataset note:")} {selectedUnit.notes.join(" · ")}
                      </p>
                    )}
                  </div>
                )
              )}

              {executiveRemarks.trim() && (
                <div className="pt-2 border-t border-slate-200 text-slate-800">
                  <strong>{t("บันทึกข้อเสนอแนะเพิ่มเติม:", "Executive Notes:")}</strong> {executiveRemarks}
                </div>
              )}
            </div>
          </section>

          {/* ==================== SECTION 2: VISUAL COMPARISONS ==================== */}
          <section className="space-y-5 report-break-inside-avoid">
            <div className="flex items-center gap-2.5 border-b border-slate-200 pb-2.5">
              <span className="w-7 h-7 rounded-lg bu-bg-primary text-white text-xs font-black flex items-center justify-center">
                2
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                {t(
                  "แผนภูมิเปรียบเทียบผลความพึงพอใจ (2567 vs 2568)",
                  "Section 2: Comparative Satisfaction Charts (2567 vs 2568)"
                )}
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* 3 Comparable Dimensions Grouped Chart */}
              <div className="lg:col-span-5 rounded-xl border border-slate-200 p-4 space-y-3">
                <h3 className="text-xs font-extrabold text-slate-800">
                  {scope === "executive"
                    ? t("เปรียบเทียบ 3 ด้านที่เทียบได้ (ภาพรวมมหาวิทยาลัย)", "3 Comparable Dimensions (University-Wide)")
                    : t(`เปรียบเทียบ 3 ด้าน (${selectedUnit?.unitCode})`, `3 Comparable Dimensions (${selectedUnit?.unitCode})`)}
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dimensionChartData} margin={{ top: 10, right: 10, left: -15, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#475569" }} />
                      <YAxis domain={[3.5, 4.7]} tick={{ fontSize: 10, fill: "#475569" }} />
                      <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="ปี 2567" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="ปี 2568" fill="#f97316" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Unit Comparison Bar Chart */}
              <div className="lg:col-span-7 rounded-xl border border-slate-200 p-4 space-y-3">
                <h3 className="text-xs font-extrabold text-slate-800">
                  {t(
                    "เปรียบเทียบค่าเฉลี่ย 3 ด้านจำแนกตามหน่วยงาน (15 หน่วยงาน)",
                    "3-Aspect Comparable Mean Across All 15 Units (2567 vs 2568)"
                  )}
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={unitComparisonChartData} margin={{ top: 10, right: 10, left: -15, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="code" tick={{ fontSize: 10, fill: "#334155", fontWeight: 700 }} />
                      <YAxis domain={[3.7, 4.65]} tick={{ fontSize: 10, fill: "#475569" }} />
                      <Tooltip
                        contentStyle={{ fontSize: 11, borderRadius: 8 }}
                        labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ""}
                      />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="ปี 2567" fill="#cbd5e1" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="ปี 2568" fill="#1e293b" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </section>

          {/* ==================== SECTION 3: 15-UNIT COMPARISON MATRIX ==================== */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bu-bg-primary text-white text-xs font-black flex items-center justify-center">
                  3
                </span>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {t(
                    "ตารางเปรียบเทียบผลความพึงพอใจรายคณะวิชา / หน่วยงาน (ปี 2567 เทียบ 2568)",
                    "Section 3: Cross-Unit Satisfaction Matrix (AY 2567 vs AY 2568)"
                  )}
                </h2>
              </div>
              <span className="print:hidden text-[11px] text-slate-500">
                {t("คลิกหัวตารางเพื่อเรียงลำดับ หรือคลิกแถวเพื่อเจาะลึกรายคณะ", "Click headers to sort or click any row to inspect unit details")}
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-bold">
                    <th className="p-2.5">
                      <button
                        type="button"
                        onClick={() => handleSortClick("code")}
                        className="inline-flex items-center gap-1 cursor-pointer hover:text-slate-900"
                      >
                        {t("หน่วยงาน / คณะวิชา", "Unit / School")}
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="p-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSortClick("n68")}
                        className="inline-flex items-center gap-1 cursor-pointer hover:text-slate-900"
                      >
                        {t("ผู้ตอบ (67→68)", "n (67→68)")}
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="p-2.5 text-right">{t("การศึกษา (67→68)", "EDU (67→68)")}</th>
                    <th className="p-2.5 text-right">{t("บริการฯ (67→68)", "SVC (67→68)")}</th>
                    <th className="p-2.5 text-right">{t("สิ่งสนับสนุนฯ (67→68)", "FAC (67→68)")}</th>
                    <th className="p-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSortClick("avg68")}
                        className="inline-flex items-center gap-1 cursor-pointer hover:text-slate-900"
                      >
                        {t("เฉลี่ย 3 ด้าน 68", "3-Aspect 68")}
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="p-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSortClick("delta")}
                        className="inline-flex items-center gap-1 cursor-pointer hover:text-slate-900"
                      >
                        {t("ผลต่าง (Δ)", "Δ (68-67)")}
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="p-2.5 text-right">{t("ร้องเรียน (67→68)", "Complaint %")}</th>
                    <th className="p-2.5 text-right">{t("แนะนำต่อ 68", "Recommend 68")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedUnits.map((row) => {
                    const isSelected = scope === "unit" && row.unitCode === selectedUnitCode;
                    return (
                      <tr
                        key={row.unitCode}
                        onClick={() => {
                          setSelectedUnitCode(row.unitCode);
                          setScope("unit");
                        }}
                        className={`cursor-pointer transition ${
                          isSelected ? "bg-orange-50/70" : "hover:bg-slate-50"
                        }`}
                      >
                        <td className="p-2.5 font-semibold text-slate-900">
                          <span className="font-mono text-[11px] font-bold text-[#c2410c] mr-1.5">
                            {row.unitCode}
                          </span>
                          <span>{row.unitName}</span>
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {row.respondents67 ?? "-"} → <strong className="text-slate-900">{row.respondents68 ?? "-"}</strong>
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                          <span className="text-slate-500">{fmtScore(row.edu.v67)}</span>
                          <span className="mx-1 text-slate-300">→</span>
                          <span className="font-bold text-slate-900">{fmtScore(row.edu.v68)}</span>
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                          <span className="text-slate-500">{fmtScore(row.svc.v67)}</span>
                          <span className="mx-1 text-slate-300">→</span>
                          <span className="font-bold text-slate-900">{fmtScore(row.svc.v68)}</span>
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                          <span className="text-slate-500">{fmtScore(row.fac.v67)}</span>
                          <span className="mx-1 text-slate-300">→</span>
                          <span className="font-bold text-slate-900">{fmtScore(row.fac.v68)}</span>
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums font-extrabold text-slate-900 whitespace-nowrap">
                          <span className="text-slate-400 font-normal mr-1 text-[11px]">({fmtScore(row.avg3.v67)})</span>
                          {fmtScore(row.avg3.v68)}
                        </td>
                        <td className={`p-2.5 text-right font-mono tabular-nums whitespace-nowrap ${deltaColorClass(row.avg3.delta)}`}>
                          {fmtDelta(row.avg3.delta)}
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {fmtScore(row.complaintPct.v67, 1)}% → {fmtScore(row.complaintPct.v68, 1)}%
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums font-bold text-emerald-700 whitespace-nowrap">
                          {fmtScore(row.recommendPct68, 1)}%
                        </td>
                      </tr>
                    );
                  })}
                  {/* University Deduplicated Footer Row */}
                  <tr className="bg-slate-900 text-white font-bold">
                    <td className="p-2.5">
                      {t(
                        "รวมระดับมหาวิทยาลัย (ไม่นับซ้ำบัณฑิตศึกษา)",
                        "University Total (Deduplicated)"
                      )}
                    </td>
                    <td className="p-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                      {uSum.dedupRespondents67.toLocaleString()} → {uSum.dedupRespondents68.toLocaleString()}
                    </td>
                    <td className="p-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                      {fmtScore(uSum.weightedEdu.v67)} → {fmtScore(uSum.weightedEdu.v68)}
                    </td>
                    <td className="p-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                      {fmtScore(uSum.weightedSvc.v67)} → {fmtScore(uSum.weightedSvc.v68)}
                    </td>
                    <td className="p-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                      {fmtScore(uSum.weightedFac.v67)} → {fmtScore(uSum.weightedFac.v68)}
                    </td>
                    <td className="p-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                      ({fmtScore(uSum.weightedAvg3.v67)}) {fmtScore(uSum.weightedAvg3.v68)}
                    </td>
                    <td className="p-2.5 text-right font-mono tabular-nums text-orange-300 whitespace-nowrap">
                      {fmtDelta(uSum.weightedAvg3.delta)}
                    </td>
                    <td className="p-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                      {fmtScore(uSum.weightedComplaintPct.v67, 1)}% → {fmtScore(uSum.weightedComplaintPct.v68, 1)}%
                    </td>
                    <td className="p-2.5 text-right font-mono tabular-nums text-emerald-300 whitespace-nowrap">
                      {uSum.weightedRecommendPct68.toFixed(1)}%
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {t(
                `* หมายเหตุการคำนวณระดับมหาวิทยาลัย: ผลรวมผู้ตอบราย 15 หน่วยงานแบบไม่หักซ้ำเท่ากับ ${uSum.rawUnitSum67.toLocaleString()} คน (2567) และ ${uSum.rawUnitSum68.toLocaleString()} คน (2568) แต่เนื่องจากหลักสูตรระดับบัณฑิตศึกษาในคณะสังกัด (รวม ${uSum.duplicateGradCount67} คนในปี 2567 และ ${uSum.duplicateGradCount68} คนในปี 2568) ถูกรายงานซ้ำในบัณฑิตศึกษา (GRAD) ยอดสุทธิไม่นับซ้ำจึงเท่ากับ ${uSum.dedupRespondents67.toLocaleString()} และ ${uSum.dedupRespondents68.toLocaleString()} คน ตามลำดับ`,
                `* Deduplication Note: Raw sum across all 15 unit rows equals ${uSum.rawUnitSum67.toLocaleString()} (2567) and ${uSum.rawUnitSum68.toLocaleString()} (2568). Subtracting graduate records duplicated between host faculties and GRAD (${uSum.duplicateGradCount67} in 2567; ${uSum.duplicateGradCount68} in 2568) yields ${uSum.dedupRespondents67.toLocaleString()} and ${uSum.dedupRespondents68.toLocaleString()} unique respondents.`
              )}
            </p>
          </section>

          {/* ==================== SECTION 4: 2568 14-ITEM BREAKDOWN & 2567 7-ASPECT CONTEXT ==================== */}
          <section className="space-y-5 report-break-inside-avoid">
            <div className="flex items-center gap-2.5 border-b border-slate-200 pb-2.5">
              <span className="w-7 h-7 rounded-lg bu-bg-primary text-white text-xs font-black flex items-center justify-center">
                4
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                {t(
                  "เจาะลึก 14 ประเด็นย่อย (ปี 2568) และข้อมูลฐาน 7 ด้าน (ปี 2567)",
                  "Section 4: 2568 14-Item Ranking & 2567 7-Aspect Baseline"
                )}
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* 2568 14-Item Horizontal Chart */}
              <div className="lg:col-span-7 rounded-xl border border-slate-200 p-4 space-y-3">
                <h3 className="text-xs font-extrabold text-slate-800">
                  {scope === "unit" && selectedUnit
                    ? t(`คะแนนเฉลี่ย 14 ข้อย่อย ปี 2568 (${selectedUnit.unitCode})`, `2568 14-Item Scores (${selectedUnit.unitCode})`)
                    : t("คะแนนเฉลี่ย 14 ข้อย่อย ปี 2568 เรียงตามคะแนน (ถ่วงน้ำหนักระดับมหาวิทยาลัย)", "2568 14-Item Weighted University Ranking")}
                </h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      layout="vertical"
                      data={items68ChartData}
                      margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                      <XAxis type="number" domain={[3.5, 4.65]} tick={{ fontSize: 10, fill: "#475569" }} />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={175}
                        tick={{ fontSize: 10, fill: "#1e293b" }}
                      />
                      <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                      <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={14}>
                        {items68ChartData.map((entry) => (
                          <Cell
                            key={entry.code}
                            fill={
                              entry.score < 4.16
                                ? "#dc2626"
                                : entry.score >= 4.32
                                ? "#0f766e"
                                : "#f97316"
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Comparability & Other Indicators Panel */}
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-xl border border-slate-200 p-4 space-y-3 text-xs">
                  <h3 className="font-extrabold text-slate-900 border-b border-slate-100 pb-2">
                    {t("ตัวชี้วัดประกอบและข้อสังเกตเชิงระเบียบวิธีวิจัย", "Supplementary Indicators & Methodological Caveats")}
                  </h3>

                  <div className="space-y-2.5">
                    <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 space-y-1">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>{t("ความรักและผูกพันต่อมหาวิทยาลัย (Engagement)", "Institutional Engagement")}</span>
                        <span className="font-mono tabular-nums">
                          {fmtScore(activeMetrics.engagement.v67)} → {fmtScore(activeMetrics.engagement.v68)}
                        </span>
                      </div>
                      <p className="text-[11px] text-amber-900">
                        {t(
                          "ข้อควรระวัง: คำถามต่างกัน (ปี 2567 วัดจากข้อเดียว, ปี 2568 เฉลี่ยจาก 3 ข้อคำถาม) จึงไม่ควรตีความผลต่างแบบ 1:1",
                          "Caveat: Instrument changed (single item in 2567 vs 3-item mean in 2568); do not interpret delta as 1:1."
                        )}
                      </p>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>{t("ความพึงพอใจการจัดการข้อร้องเรียน", "Complaint Handling Satisfaction")}</span>
                        <span className="font-mono tabular-nums">
                          {fmtScore(activeMetrics.complaintHandlingSat.v67)} → {fmtScore(activeMetrics.complaintHandlingSat.v68)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        {t(
                          "หมายเหตุ: เทียบได้แต่ฐานผู้ตอบต่างกัน (ขึ้นอยู่กับจำนวนผู้ยื่นเรื่องร้องเรียนในแต่ละปี)",
                          "Note: Comparable with shifting respondent base (depends on yearly complainant counts)."
                        )}
                      </p>
                    </div>

                    {scope === "unit" && selectedUnit && (
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                        <div className="font-bold text-slate-900">
                          {t(`ฐานข้อมูลปี 2567 (7 ด้าน) — ${selectedUnit.unitCode}`, `2567 7-Aspect Baseline — ${selectedUnit.unitCode}`)}
                        </div>
                        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-slate-700 font-mono tabular-nums">
                          <span>D67_2 ผลการเรียนรู้: {fmtScore(selectedUnit.d67_2)}</span>
                          <span>D67_4 สุนทรียภาพ: {fmtScore(selectedUnit.d67_4)}</span>
                          <span>D67_5 อัตลักษณ์ฯ: {fmtScore(selectedUnit.d67_5)}</span>
                          <span>D67_7 BU 5 DNAs: {fmtScore(selectedUnit.d67_7)}</span>
                          <span className="col-span-2 font-bold text-slate-900 pt-1 border-t border-slate-200">
                            D67_ALL รวม 7 ด้าน (ไม่เทียบ 2568): {fmtScore(selectedUnit.d67_ALL)} · ตอบ {fmtScore(selectedUnit.responseRate67, 2)}% ({selectedUnit.respondents67}/{selectedUnit.population67})
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ==================== SECTION 5: PROGRAM-LEVEL COMPARISON TABLE ==================== */}
          <section className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bu-bg-primary text-white text-xs font-black flex items-center justify-center">
                  5
                </span>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                    {t(
                      `ผลการเปรียบเทียบระดับหลักสูตร (${filteredPrograms.length} รายการ)`,
                      `Section 5: Program-Level Comparison (${filteredPrograms.length} Programs)`
                    )}
                  </h2>
                </div>
              </div>

              {/* Filters (Hidden on Print) */}
              <div className="print:hidden flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={programSearch}
                    onChange={(e) => setProgramSearch(e.target.value)}
                    placeholder={t("ค้นหาชื่อหลักสูตร...", "Search program...")}
                    className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs outline-none focus:border-[#f97316]"
                  />
                </div>
                <select
                  value={degreeFilter}
                  onChange={(e) => setDegreeFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 outline-none"
                >
                  <option value="all">{t("ทุกระดับการศึกษา", "All Degrees")}</option>
                  <option value="ปริญญาตรี">{t("ปริญญาตรี", "Bachelor's")}</option>
                  <option value="ปริญญาโท">{t("ปริญญาโท", "Master's")}</option>
                  <option value="ปริญญาเอก">{t("ปริญญาเอก", "Doctoral")}</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-bold">
                    <th className="p-2.5">{t("ชื่อหลักสูตร", "Program Name")}</th>
                    <th className="p-2.5 w-20">{t("ระดับ", "Level")}</th>
                    <th className="p-2.5 text-right">{t("ผู้ตอบ (67→68)", "n (67→68)")}</th>
                    <th className="p-2.5 text-right">{t("การศึกษา", "EDU")}</th>
                    <th className="p-2.5 text-right">{t("บริการฯ", "SVC")}</th>
                    <th className="p-2.5 text-right">{t("สิ่งสนับสนุนฯ", "FAC")}</th>
                    <th className="p-2.5 text-right">{t("เฉลี่ย 3 ด้าน", "AVG3 (67→68)")}</th>
                    <th className="p-2.5 text-right">{t("Δ", "Δ")}</th>
                    <th className="p-2.5 text-right">{t("แนะนำ 68", "Rec 68")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPrograms.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-6 text-center text-slate-400">
                        {t("ไม่พบข้อมูลหลักสูตรตามเงื่อนไขที่กรอง", "No matching programs found.")}
                      </td>
                    </tr>
                  ) : (
                    filteredPrograms.map((p) => (
                      <tr key={`${p.unitCode}-${p.programId}`} className="hover:bg-slate-50">
                        <td className="p-2.5 text-slate-900">
                          <div className="font-medium">{p.programName}</div>
                          {(p.notes.length > 0 || scope === "executive") && (
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              {scope === "executive" && <span className="font-semibold text-slate-600">{p.unitName}</span>}
                              {p.notes.length > 0 && (
                                <span className="text-amber-700 ml-1">
                                  {scope === "executive" ? "· " : ""}
                                  {p.notes.join(" · ")}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="p-2.5 text-slate-600 whitespace-nowrap">{p.degreeLevel}</td>
                        <td className="p-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                          {p.n67 ?? "-"} → {p.n68 ?? "-"}
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums whitespace-nowrap text-slate-700">
                          {fmtScore(p.edu.v67)} → {fmtScore(p.edu.v68)}
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums whitespace-nowrap text-slate-700">
                          {fmtScore(p.svc.v67)} → {fmtScore(p.svc.v68)}
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums whitespace-nowrap text-slate-700">
                          {fmtScore(p.fac.v67)} → {fmtScore(p.fac.v68)}
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                          {fmtScore(p.avg3.v67)} → {fmtScore(p.avg3.v68)}
                        </td>
                        <td className={`p-2.5 text-right font-mono tabular-nums whitespace-nowrap ${deltaColorClass(p.avg3.delta)}`}>
                          {fmtDelta(p.avg3.delta)}
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums text-emerald-700 font-semibold whitespace-nowrap">
                          {fmtScore(p.recommendPct68, 1)}%
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Sign-off Footer */}
          <footer className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>{preparingUnit} • ข้อมูลเปรียบเทียบปีการศึกษา 2567–2568</span>
            <span>
              {t(
                "เอกสารรายงานวิจัยสถาบันสำหรับใช้ในการบริหารและประกันคุณภาพการศึกษา",
                "Official Comparative Institutional Research Summary"
              )}
            </span>
          </footer>
        </div>
      </article>
    </div>
  );
};
