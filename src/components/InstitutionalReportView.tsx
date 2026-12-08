/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from "react";
import { useLanguage } from "./LanguageContext";
import {
  Question,
  StudentResponse,
  FACULTIES,
  RECEIVED_INFO_OPTIONS,
  RECOMMEND_REASONS,
  ADHERE_REASONS,
  COMPLAINT_CHANNELS,
  IMPROVE_SUGGESTIONS,
  getProgramsByFaculty,
} from "../types";
import {
  Printer,
  FileDown,
  FileSpreadsheet,
  Building2,
  GraduationCap,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Award,
  MessageSquareText,
  SlidersHorizontal,
  Sparkles,
  FileText,
  Users,
  HeartHandshake,
  Eye,
  Database,
  GitCompareArrows,
} from "lucide-react";
import { generateSampleReportResponses } from "../utils/sampleReportData";
import { ComparativeReport2567_2568 } from "./ComparativeReport2567_2568";

interface InstitutionalReportViewProps {
  questions: Question[];
  responses: StudentResponse[];
  loading: boolean;
}

interface StatSummary {
  n: number;
  mean: number;
  sd: number;
}

const calcStats = (values: number[]): StatSummary => {
  const valid = values.filter((v) => typeof v === "number" && !Number.isNaN(v) && v >= 1 && v <= 5);
  const n = valid.length;
  if (n === 0) return { n: 0, mean: 0, sd: 0 };
  const mean = valid.reduce((sum, v) => sum + v, 0) / n;
  if (n === 1) return { n: 1, mean, sd: 0 };
  const variance = valid.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / (n - 1);
  return {
    n,
    mean,
    sd: Math.sqrt(variance),
  };
};

const getInterpretation = (mean: number, n: number, t: (th: string, en: string) => string) => {
  if (n === 0 || mean === 0) {
    return {
      label: t("ไม่มีข้อมูล", "No Data"),
      badgeClass: "bg-slate-100 text-slate-500 border-slate-200",
      barClass: "bg-slate-300",
    };
  }
  if (mean >= 4.5) {
    return {
      label: t("มากที่สุด", "Very High"),
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      barClass: "bg-emerald-500",
    };
  }
  if (mean >= 3.5) {
    return {
      label: t("มาก", "High"),
      badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
      barClass: "bg-teal-500",
    };
  }
  if (mean >= 2.5) {
    return {
      label: t("ปานกลาง", "Moderate"),
      badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
      barClass: "bg-amber-500",
    };
  }
  if (mean >= 1.5) {
    return {
      label: t("น้อย", "Low"),
      badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
      barClass: "bg-orange-500",
    };
  }
  return {
    label: t("น้อยที่สุด", "Very Low"),
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    barClass: "bg-rose-500",
  };
};

const escapeHtml = (input: string | undefined | null): string => {
  const str = String(input ?? "");
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

const ASPECT_GROUPS = [
  {
    key: "edu",
    th: "ด้านที่ 1 ด้านการจัดการศึกษา",
    en: "Aspect 1: Educational Management",
    match: (q: Question) => q.aspectTh.includes("การจัดการศึกษา") || q.aspectEn.toLowerCase().includes("education"),
  },
  {
    key: "support",
    th: "ด้านที่ 2 ด้านการบริการนักศึกษา",
    en: "Aspect 2: Student Support Services",
    match: (q: Question) => q.aspectTh.includes("บริการนักศึกษา") || q.aspectEn.toLowerCase().includes("support"),
  },
  {
    key: "facility",
    th: "ด้านที่ 3 ด้านสิ่งอำนวยความสะดวกและสิ่งสนับสนุนการเรียนรู้",
    en: "Aspect 3: Facilities and Learning Infrastructure",
    match: (q: Question) =>
      !q.aspectTh.includes("การจัดการศึกษา") &&
      !q.aspectEn.toLowerCase().includes("education") &&
      !q.aspectTh.includes("บริการนักศึกษา") &&
      !q.aspectEn.toLowerCase().includes("support"),
  },
];

export const InstitutionalReportView: React.FC<InstitutionalReportViewProps> = ({
  questions,
  responses,
  loading,
}) => {
  const { lang, t } = useLanguage();

  const [reportSeries, setReportSeries] = useState<"compare_67_68" | "live_69">("compare_67_68");
  const [reportScope, setReportScope] = useState<"executive" | "faculty">("executive");
  const [selectedFaculty, setSelectedFaculty] = useState<string>(FACULTIES[0].th);
  const [selectedProgram, setSelectedProgram] = useState<string>("all");
  const [showConfigPanel, setShowConfigPanel] = useState<boolean>(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [sampleOverride, setSampleOverride] = useState<boolean | null>(null);

  const sampleResponses = useMemo(() => generateSampleReportResponses(), []);
  const isSampleMode = sampleOverride !== null ? sampleOverride : responses.length === 0;
  const activeDataset = isSampleMode ? sampleResponses : responses;

  const todayFormatted = useMemo(() => {
    const now = new Date();
    return lang === "th"
      ? now.toLocaleDateString("th-TH", { year: "numeric", month: "long", day: "numeric" })
      : now.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  }, [lang]);

  const [academicYear, setAcademicYear] = useState<string>("2569");
  const [preparingUnit, setPreparingUnit] = useState<string>(
    "สำนักมาตรฐานคุณภาพการศึกษา มหาวิทยาลัยกรุงเทพ"
  );
  const [reportDateText, setReportDateText] = useState<string>(todayFormatted);
  const [executiveRemarks, setExecutiveRemarks] = useState<string>("");

  const selectedFacultyObj = useMemo(
    () => FACULTIES.find((f) => f.th === selectedFaculty || f.en === selectedFaculty) || FACULTIES[0],
    [selectedFaculty]
  );

  // Available programs for chosen faculty
  const availablePrograms = useMemo(() => {
    const list = new Set<string>();
    getProgramsByFaculty(selectedFaculty).forEach((p) => list.add(p.majorTh));
    activeDataset.forEach((r) => {
      if (r.studentFacultyTh === selectedFacultyObj.th || r.studentFacultyEn === selectedFacultyObj.en) {
        if (r.studentProgram) list.add(r.studentProgram);
      }
    });
    return Array.from(list).sort();
  }, [selectedFaculty, selectedFacultyObj, activeDataset]);

  // Scoped responses
  const scopedResponses = useMemo(() => {
    if (reportScope === "executive") return activeDataset;
    return activeDataset.filter((r) => {
      const facMatch =
        r.studentFacultyTh === selectedFacultyObj.th || r.studentFacultyEn === selectedFacultyObj.en;
      const progMatch = selectedProgram === "all" || r.studentProgram === selectedProgram;
      return facMatch && progMatch;
    });
  }, [reportScope, activeDataset, selectedFacultyObj, selectedProgram]);

  const computeDomainStats = (targetResponses: StudentResponse[]) => {
    const questionStats = questions.map((q) => {
      const vals = targetResponses.map((r) => Number(r.part1Ratings?.[q.id] || 0));
      return {
        question: q,
        ...calcStats(vals),
      };
    });

    const aspectStats = ASPECT_GROUPS.map((grp) => {
      const grpQuestions = questionStats.filter((qs) => grp.match(qs.question));
      const allVals: number[] = [];
      targetResponses.forEach((r) => {
        grpQuestions.forEach((qs) => {
          const val = Number(r.part1Ratings?.[qs.question.id] || 0);
          if (val >= 1 && val <= 5) allVals.push(val);
        });
      });
      return {
        ...grp,
        items: grpQuestions,
        ...calcStats(allVals),
      };
    });

    const allPart1Vals: number[] = [];
    targetResponses.forEach((r) => {
      questions.forEach((q) => {
        const val = Number(r.part1Ratings?.[q.id] || 0);
        if (val >= 1 && val <= 5) allPart1Vals.push(val);
      });
    });
    const overallPart1 = calcStats(allPart1Vals);

    // Q16 Received Info
    const infoCounts = RECEIVED_INFO_OPTIONS.map((opt) => ({
      id: opt.id,
      th: opt.th,
      en: opt.en,
      count: targetResponses.filter((r) => r.part2ReceivedInfo?.includes(opt.id)).length,
    })).sort((a, b) => b.count - a.count);

    // Q17 Recommend
    const recYes = targetResponses.filter((r) => r.part2Recommend === "Yes").length;
    const recNo = targetResponses.filter((r) => r.part2Recommend === "No").length;
    const recTotal = recYes + recNo;
    const recRate = recTotal > 0 ? (recYes / recTotal) * 100 : 0;
    const recReasonsTop = RECOMMEND_REASONS.map((opt) => ({
      ...opt,
      count: targetResponses.filter((r) => r.part2RecommendReasons?.includes(opt.id)).length,
    }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count);

    // Q18 Adhere
    const adhYes = targetResponses.filter((r) => r.part2Adhere === "Yes").length;
    const adhNo = targetResponses.filter((r) => r.part2Adhere === "No").length;
    const adhTotal = adhYes + adhNo;
    const adhRate = adhTotal > 0 ? (adhYes / adhTotal) * 100 : 0;
    const adhReasonsTop = ADHERE_REASONS.map((opt) => ({
      ...opt,
      count: targetResponses.filter((r) => r.part2AdhereReasons?.includes(opt.id)).length,
    }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count);

    // Q19 Complaints
    const compYes = targetResponses.filter((r) => r.part2ComplaintSubmitted === "Yes").length;
    const compNo = targetResponses.filter((r) => r.part2ComplaintSubmitted === "No").length;
    const compSatStats = calcStats(
      targetResponses
        .filter((r) => r.part2ComplaintSubmitted === "Yes")
        .map((r) => Number(r.part2ComplaintSatisfaction || 0))
    );
    const compChannelsTop = COMPLAINT_CHANNELS.map((opt) => ({
      ...opt,
      count: targetResponses.filter((r) => r.part2ComplaintChannels?.includes(opt.id)).length,
    }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count);

    // Q20 Loyalty
    const loyaltyProud = calcStats(targetResponses.map((r) => Number(r.part2LoveLoyaltyProud || 0)));
    const loyaltyCooperate = calcStats(targetResponses.map((r) => Number(r.part2LoveLoyaltyCooperate || 0)));
    const loyaltySustain = calcStats(targetResponses.map((r) => Number(r.part2LoveLoyaltySustain || 0)));
    const loyaltyOverall = calcStats(
      targetResponses.flatMap((r) => [
        Number(r.part2LoveLoyaltyProud || 0),
        Number(r.part2LoveLoyaltyCooperate || 0),
        Number(r.part2LoveLoyaltySustain || 0),
      ])
    );

    // Q21 Overall Satisfaction
    const satLevels: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    const disLevels: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let satCount = 0;
    let disCount = 0;
    const satVals: number[] = [];
    const disVals: number[] = [];

    targetResponses.forEach((r) => {
      const lvl = Number(r.part2OverallSatisfactionLevel || 0);
      if (r.part2OverallSatisfactionStatus === "Satisfied") {
        satCount++;
        if (lvl >= 1 && lvl <= 5) {
          satLevels[lvl]++;
          satVals.push(lvl);
        }
      } else if (r.part2OverallSatisfactionStatus === "Dissatisfied") {
        disCount++;
        if (lvl >= 1 && lvl <= 5) {
          disLevels[lvl]++;
          disVals.push(lvl);
        }
      }
    });
    const q21Total = satCount + disCount;
    const q21SatRate = q21Total > 0 ? (satCount / q21Total) * 100 : 0;
    const q21SatStats = calcStats(satVals);
    const q21DisStats = calcStats(disVals);

    // Q22 Improvement Suggestions
    const improveRanked = IMPROVE_SUGGESTIONS.map((opt) => ({
      ...opt,
      count: targetResponses.filter((r) => r.part2ImproveSuggestions?.includes(opt.id)).length,
    }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count);

    // Qualitative comments
    const qualitative = {
      recommendNo: targetResponses
        .filter((r) => r.part2RecommendNoReason && r.part2RecommendNoReason.trim().length > 0)
        .map((r) => ({
          faculty: t(r.studentFacultyTh, r.studentFacultyEn),
          program: r.studentProgram || "-",
          text: r.part2RecommendNoReason!.trim(),
        })),
      adhereNo: targetResponses
        .filter((r) => r.part2AdhereNoReason && r.part2AdhereNoReason.trim().length > 0)
        .map((r) => ({
          faculty: t(r.studentFacultyTh, r.studentFacultyEn),
          program: r.studentProgram || "-",
          text: r.part2AdhereNoReason!.trim(),
        })),
      complaints: targetResponses
        .filter((r) => r.part2ComplaintDetail && r.part2ComplaintDetail.trim().length > 0)
        .map((r) => ({
          faculty: t(r.studentFacultyTh, r.studentFacultyEn),
          program: r.studentProgram || "-",
          text: r.part2ComplaintDetail!.trim(),
        })),
      improveOther: targetResponses
        .filter((r) => r.part2ImproveSuggestionOther && r.part2ImproveSuggestionOther.trim().length > 0)
        .map((r) => ({
          faculty: t(r.studentFacultyTh, r.studentFacultyEn),
          program: r.studentProgram || "-",
          text: r.part2ImproveSuggestionOther!.trim(),
        })),
    };

    // Top 3 strengths & Bottom 3 priorities from answered questions
    const answeredQuestions = questionStats.filter((q) => q.n > 0);
    const topStrengths = [...answeredQuestions].sort((a, b) => b.mean - a.mean).slice(0, 3);
    const topPriorities = [...answeredQuestions].sort((a, b) => a.mean - b.mean).slice(0, 3);

    return {
      questionStats,
      aspectStats,
      overallPart1,
      infoCounts,
      recYes,
      recNo,
      recTotal,
      recRate,
      recReasonsTop,
      adhYes,
      adhNo,
      adhTotal,
      adhRate,
      adhReasonsTop,
      compYes,
      compNo,
      compSatStats,
      compChannelsTop,
      loyaltyProud,
      loyaltyCooperate,
      loyaltySustain,
      loyaltyOverall,
      satCount,
      disCount,
      q21Total,
      q21SatRate,
      q21SatStats,
      q21DisStats,
      satLevels,
      disLevels,
      improveRanked,
      qualitative,
      topStrengths,
      topPriorities,
    };
  };

  const universityStats = useMemo(() => computeDomainStats(activeDataset), [activeDataset, questions, lang]);
  const currentStats = useMemo(
    () => (reportScope === "executive" ? universityStats : computeDomainStats(scopedResponses)),
    [reportScope, universityStats, scopedResponses, questions, lang]
  );

  // Faculty Comparison Table (for Executive Mode)
  const facultyComparisonRows = useMemo(() => {
    return FACULTIES.map((fac) => {
      const facRes = activeDataset.filter(
        (r) => r.studentFacultyTh === fac.th || r.studentFacultyEn === fac.en
      );
      const count = facRes.length;
      const pct = activeDataset.length > 0 ? (count / activeDataset.length) * 100 : 0;

      const aspectMeans = ASPECT_GROUPS.map((grp) => {
        const grpQs = questions.filter((q) => grp.match(q));
        const vals: number[] = [];
        facRes.forEach((r) => {
          grpQs.forEach((q) => {
            const v = Number(r.part1Ratings?.[q.id] || 0);
            if (v >= 1 && v <= 5) vals.push(v);
          });
        });
        return calcStats(vals).mean;
      });

      const allVals: number[] = [];
      facRes.forEach((r) => {
        questions.forEach((q) => {
          const v = Number(r.part1Ratings?.[q.id] || 0);
          if (v >= 1 && v <= 5) allVals.push(v);
        });
      });
      const overall = calcStats(allVals);

      const recYes = facRes.filter((r) => r.part2Recommend === "Yes").length;
      const recTotal = facRes.filter((r) => r.part2Recommend === "Yes" || r.part2Recommend === "No").length;
      const recPct = recTotal > 0 ? (recYes / recTotal) * 100 : 0;

      const satYes = facRes.filter((r) => r.part2OverallSatisfactionStatus === "Satisfied").length;
      const satTotal = facRes.filter(
        (r) => r.part2OverallSatisfactionStatus === "Satisfied" || r.part2OverallSatisfactionStatus === "Dissatisfied"
      ).length;
      const satPct = satTotal > 0 ? (satYes / satTotal) * 100 : 0;

      return {
        faculty: fac,
        count,
        pct,
        eduMean: aspectMeans[0],
        supportMean: aspectMeans[1],
        facilityMean: aspectMeans[2],
        overallMean: overall.mean,
        overallSd: overall.sd,
        recPct,
        satPct,
      };
    });
  }, [activeDataset, questions]);

  // Program Breakdown Table (for Faculty Mode)
  const programBreakdownRows = useMemo(() => {
    if (reportScope !== "faculty") return [];
    const map = new Map<string, StudentResponse[]>();
    scopedResponses.forEach((r) => {
      const prog = r.studentProgram?.trim() || t("ไม่ระบุสาขาวิชา", "Unspecified Program");
      if (!map.has(prog)) map.set(prog, []);
      map.get(prog)!.push(r);
    });

    return Array.from(map.entries())
      .map(([programName, progRes]) => {
        const allVals: number[] = [];
        progRes.forEach((r) => {
          questions.forEach((q) => {
            const v = Number(r.part1Ratings?.[q.id] || 0);
            if (v >= 1 && v <= 5) allVals.push(v);
          });
        });
        const overall = calcStats(allVals);
        const recYes = progRes.filter((r) => r.part2Recommend === "Yes").length;
        const recTotal = progRes.filter((r) => r.part2Recommend === "Yes" || r.part2Recommend === "No").length;
        const satYes = progRes.filter((r) => r.part2OverallSatisfactionStatus === "Satisfied").length;
        const satTotal = progRes.filter(
          (r) =>
            r.part2OverallSatisfactionStatus === "Satisfied" ||
            r.part2OverallSatisfactionStatus === "Dissatisfied"
        ).length;

        return {
          programName,
          count: progRes.length,
          pct: scopedResponses.length > 0 ? (progRes.length / scopedResponses.length) * 100 : 0,
          overallMean: overall.mean,
          overallSd: overall.sd,
          recPct: recTotal > 0 ? (recYes / recTotal) * 100 : 0,
          satPct: satTotal > 0 ? (satYes / satTotal) * 100 : 0,
        };
      })
      .sort((a, b) => b.count - a.count);
  }, [reportScope, scopedResponses, questions, lang]);

  const showToast = (msg: string) => {
    setExportStatus(msg);
    setTimeout(() => setExportStatus(null), 3500);
  };

  // Print / Save PDF
  const handlePrintPDF = () => {
    window.print();
  };

  // Export Statistical Summary CSV
  const handleExportSummaryCSV = () => {
    if (scopedResponses.length === 0) {
      showToast(t("ยังไม่มีข้อมูลสำหรับส่งออกรายงาน", "No responses available to export."));
      return;
    }

    const scopeName =
      reportScope === "executive"
        ? "University_Executive_Summary"
        : `${selectedFacultyObj.en.replace(/\s+/g, "_")}`;

    const csvEscape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

    const lines: string[] = [];
    lines.push(
      [
        csvEscape("Bangkok University Institutional Research Report"),
        csvEscape(`Academic Year ${academicYear}`),
        csvEscape(reportScope === "executive" ? "Executive / University-wide" : selectedFacultyObj.th),
        csvEscape(`N = ${scopedResponses.length}`),
      ].join(",")
    );
    lines.push("");
    lines.push(
      [
        "Item No",
        "Dimension (TH)",
        "Question (TH)",
        "Question (EN)",
        "N",
        "Mean (X-bar)",
        "S.D.",
        ...(reportScope === "faculty" ? ["BU Benchmark Mean", "Variance"] : []),
        "Interpretation",
      ]
        .map(csvEscape)
        .join(",")
    );

    currentStats.questionStats.forEach((item, idx) => {
      const interp = getInterpretation(item.mean, item.n, t).label;
      const bench = universityStats.questionStats[idx]?.mean || 0;
      const row = [
        item.question.orderLabel || item.question.order,
        item.question.aspectTh,
        item.question.textTh,
        item.question.textEn,
        item.n,
        item.n > 0 ? item.mean.toFixed(2) : "-",
        item.n > 1 ? item.sd.toFixed(2) : "-",
      ];
      if (reportScope === "faculty") {
        row.push(bench > 0 ? bench.toFixed(2) : "-");
        row.push(item.n > 0 && bench > 0 ? (item.mean - bench).toFixed(2) : "-");
      }
      row.push(interp);
      lines.push(row.map(csvEscape).join(","));
    });

    lines.push("");
    lines.push(
      [
        "Overall Part 1 Average",
        "",
        "ภาพรวมความพึงพอใจทุกด้าน (Part 1)",
        "Overall Satisfaction (Part 1)",
        currentStats.overallPart1.n,
        currentStats.overallPart1.mean.toFixed(2),
        currentStats.overallPart1.sd.toFixed(2),
        ...(reportScope === "faculty"
          ? [
              universityStats.overallPart1.mean.toFixed(2),
              (currentStats.overallPart1.mean - universityStats.overallPart1.mean).toFixed(2),
            ]
          : []),
        getInterpretation(currentStats.overallPart1.mean, currentStats.overallPart1.n, t).label,
      ]
        .map(csvEscape)
        .join(",")
    );

    const csvContent = "\uFEFF" + lines.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `BU_IR_Report_${scopeName}_${academicYear}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(t("ส่งออกไฟล์สรุปสถิติ (.csv) เรียบร้อยแล้ว", "Statistical summary CSV exported."));
  };

  // Export Word (.doc) Report with clean academic tables
  const handleExportWordDoc = () => {
    if (scopedResponses.length === 0) {
      showToast(t("ยังไม่มีข้อมูลสำหรับส่งออกรายงาน", "No responses available to export."));
      return;
    }

    const reportHeading =
      reportScope === "executive"
        ? "รายงานผลการวิจัยสถาบัน: ความคิดเห็นของนักศึกษาที่มีต่อการจัดการศึกษา มหาวิทยาลัยกรุงเทพ (ภาพรวมระดับมหาวิทยาลัย)"
        : `รายงานผลการวิจัยสถาบัน: ความคิดเห็นของนักศึกษาที่มีต่อการจัดการศึกษา — ${selectedFacultyObj.th}`;

    const aspectRowsHtml = currentStats.aspectStats
      .map((asp, i) => {
        const benchMean = universityStats.aspectStats[i]?.mean || 0;
        const diff = asp.mean - benchMean;
        return `
        <tr>
          <td>${escapeHtml(t(asp.th, asp.en))}</td>
          <td style="text-align:center;">${asp.n}</td>
          <td style="text-align:center;font-weight:bold;">${asp.n > 0 ? asp.mean.toFixed(2) : "-"}</td>
          <td style="text-align:center;">${asp.n > 1 ? asp.sd.toFixed(2) : "-"}</td>
          ${
            reportScope === "faculty"
              ? `<td style="text-align:center;">${benchMean > 0 ? benchMean.toFixed(2) : "-"}</td>
                 <td style="text-align:center;">${asp.n > 0 && benchMean > 0 ? (diff >= 0 ? "+" : "") + diff.toFixed(2) : "-"}</td>`
              : ""
          }
          <td style="text-align:center;">${escapeHtml(getInterpretation(asp.mean, asp.n, t).label)}</td>
        </tr>`;
      })
      .join("");

    const itemRowsHtml = currentStats.questionStats
      .map((item, idx) => {
        const bench = universityStats.questionStats[idx]?.mean || 0;
        const diff = item.mean - bench;
        return `
        <tr>
          <td style="text-align:center;">${escapeHtml(item.question.orderLabel || String(item.question.order))}</td>
          <td>${escapeHtml(item.question.textTh)}<br/><span style="color:#64748b;font-size:10pt;">${escapeHtml(item.question.textEn)}</span></td>
          <td style="text-align:center;">${item.n}</td>
          <td style="text-align:center;font-weight:bold;">${item.n > 0 ? item.mean.toFixed(2) : "-"}</td>
          <td style="text-align:center;">${item.n > 1 ? item.sd.toFixed(2) : "-"}</td>
          ${
            reportScope === "faculty"
              ? `<td style="text-align:center;">${bench > 0 ? bench.toFixed(2) : "-"}</td>
                 <td style="text-align:center;">${item.n > 0 && bench > 0 ? (diff >= 0 ? "+" : "") + diff.toFixed(2) : "-"}</td>`
              : ""
          }
          <td style="text-align:center;">${escapeHtml(getInterpretation(item.mean, item.n, t).label)}</td>
        </tr>`;
      })
      .join("");

    const facultyTableHtml =
      reportScope === "executive"
        ? `
      <h2>ส่วนที่ 2 ตารางเปรียบเทียบผลการประเมินจำแนกรายคณะวิชา</h2>
      <table>
        <thead>
          <tr>
            <th>คณะวิชา / วิทยาลัย</th>
            <th>จำนวน (คน)</th>
            <th>ร้อยละ</th>
            <th>การจัดการศึกษา</th>
            <th>การบริการฯ</th>
            <th>สิ่งสนับสนุนฯ</th>
            <th>ภาพรวม (Mean)</th>
            <th>แนะนำต่อ (%)</th>
            <th>พึงพอใจภาพรวม (%)</th>
          </tr>
        </thead>
        <tbody>
          ${facultyComparisonRows
            .filter((r) => r.count > 0)
            .map(
              (r) => `
            <tr>
              <td>${escapeHtml(r.faculty.th)}</td>
              <td style="text-align:center;">${r.count}</td>
              <td style="text-align:center;">${r.pct.toFixed(1)}%</td>
              <td style="text-align:center;">${r.eduMean > 0 ? r.eduMean.toFixed(2) : "-"}</td>
              <td style="text-align:center;">${r.supportMean > 0 ? r.supportMean.toFixed(2) : "-"}</td>
              <td style="text-align:center;">${r.facilityMean > 0 ? r.facilityMean.toFixed(2) : "-"}</td>
              <td style="text-align:center;font-weight:bold;">${r.overallMean > 0 ? r.overallMean.toFixed(2) : "-"}</td>
              <td style="text-align:center;">${r.recPct.toFixed(1)}%</td>
              <td style="text-align:center;">${r.satPct.toFixed(1)}%</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>`
        : `
      <h2>ส่วนที่ 2 ข้อมูลจำแนกรายสาขาวิชาในสังกัด (${escapeHtml(selectedFacultyObj.th)})</h2>
      <table>
        <thead>
          <tr>
            <th>สาขาวิชา / หลักสูตร</th>
            <th>จำนวน (คน)</th>
            <th>ร้อยละ</th>
            <th>ค่าเฉลี่ยรวม (Mean)</th>
            <th>S.D.</th>
            <th>แนะนำต่อ (%)</th>
            <th>พึงพอใจภาพรวม (%)</th>
          </tr>
        </thead>
        <tbody>
          ${programBreakdownRows
            .map(
              (r) => `
            <tr>
              <td>${escapeHtml(r.programName)}</td>
              <td style="text-align:center;">${r.count}</td>
              <td style="text-align:center;">${r.pct.toFixed(1)}%</td>
              <td style="text-align:center;font-weight:bold;">${r.overallMean > 0 ? r.overallMean.toFixed(2) : "-"}</td>
              <td style="text-align:center;">${r.overallSd > 0 ? r.overallSd.toFixed(2) : "-"}</td>
              <td style="text-align:center;">${r.recPct.toFixed(1)}%</td>
              <td style="text-align:center;">${r.satPct.toFixed(1)}%</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>`;

    const improveRowsHtml = currentStats.improveRanked
      .slice(0, 10)
      .map((item, idx) => {
        const pct = scopedResponses.length > 0 ? (item.count / scopedResponses.length) * 100 : 0;
        return `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td>${escapeHtml(item.th)}</td>
          <td style="text-align:center;">${item.count}</td>
          <td style="text-align:center;">${pct.toFixed(1)}%</td>
        </tr>`;
      })
      .join("");

    const docHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(reportHeading)}</title>
        <style>
          body { font-family: "TH Sarabun New", "Noto Sans Thai", Arial, sans-serif; font-size: 13pt; color: #0f172a; line-height: 1.5; }
          h1 { font-size: 18pt; color: #0f172a; margin-bottom: 4pt; }
          h2 { font-size: 15pt; color: #c2410c; border-bottom: 1.5pt solid #f97316; padding-bottom: 4pt; margin-top: 18pt; }
          .meta { color: #475569; font-size: 11pt; margin-bottom: 14pt; }
          .kpi-box { background: #f8fafc; border: 1pt solid #cbd5e1; padding: 10pt; margin-bottom: 12pt; }
          table { width: 100%; border-collapse: collapse; margin-top: 8pt; margin-bottom: 12pt; font-size: 11pt; }
          th, td { border: 1pt solid #cbd5e1; padding: 6pt 8pt; vertical-align: top; }
          th { background-color: #f1f5f9; font-weight: bold; text-align: center; }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(reportHeading)}</h1>
        <div class="meta">
          <strong>ปีการศึกษา:</strong> ${escapeHtml(academicYear)} &nbsp;|&nbsp;
          <strong>หน่วยงานจัดทำ:</strong> ${escapeHtml(preparingUnit)} &nbsp;|&nbsp;
          <strong>วันที่จัดทำรายงาน:</strong> ${escapeHtml(reportDateText)} &nbsp;|&nbsp;
          <strong>ขนาดกลุ่มตัวอย่าง:</strong> N = ${scopedResponses.length} คน
        </div>

        <h2>ส่วนที่ 1 บทสรุปผู้บริหาร (Executive Summary)</h2>
        <div class="kpi-box">
          <ul>
            <li><strong>จำนวนผู้ตอบแบบสอบถาม:</strong> ${scopedResponses.length} คน</li>
            <li><strong>ค่าเฉลี่ยความพึงพอใจรวมทุกด้าน (Part 1):</strong> ${currentStats.overallPart1.mean.toFixed(2)} (S.D. = ${currentStats.overallPart1.sd.toFixed(2)}) — ระดับ <strong>${escapeHtml(getInterpretation(currentStats.overallPart1.mean, currentStats.overallPart1.n, t).label)}</strong></li>
            <li><strong>ความพึงพอใจต่อการจัดการศึกษาในภาพรวม (ข้อ 21):</strong> พึงพอใจร้อยละ ${currentStats.q21SatRate.toFixed(1)}% (${currentStats.satCount}/${currentStats.q21Total} คน)</li>
            <li><strong>อัตราการแนะนำมหาวิทยาลัยกรุงเทพต่อผู้อื่น (ข้อ 17):</strong> ร้อยละ ${currentStats.recRate.toFixed(1)}%</li>
            <li><strong>ความสอดคล้องตามสื่อประชาสัมพันธ์ (ข้อ 18):</strong> ร้อยละ ${currentStats.adhRate.toFixed(1)}%</li>
            <li><strong>ความรักและความผูกพันต่อสถาบัน (ข้อ 20):</strong> เฉลี่ย ${currentStats.loyaltyOverall.mean.toFixed(2)} / 5.00</li>
          </ul>
          ${executiveRemarks.trim() ? `<p><strong>ข้อสังเกตและข้อเสนอแนะเชิงนโยบาย:</strong> ${escapeHtml(executiveRemarks)}</p>` : ""}
        </div>

        ${facultyTableHtml}

        <h2>ส่วนที่ 3 ผลการประเมินความพึงพอใจรายด้านและรายข้อ (Mean &amp; S.D.)</h2>
        <table>
          <thead>
            <tr>
              <th>ด้านการประเมิน</th>
              <th>N</th>
              <th>Mean</th>
              <th>S.D.</th>
              ${reportScope === "faculty" ? "<th>ค่าเฉลี่ย ม.กรุงเทพ</th><th>ผลต่าง</th>" : ""}
              <th>ระดับความพึงพอใจ</th>
            </tr>
          </thead>
          <tbody>${aspectRowsHtml}</tbody>
        </table>

        <table>
          <thead>
            <tr>
              <th>ข้อ</th>
              <th>ประเด็นการประเมิน</th>
              <th>N</th>
              <th>Mean</th>
              <th>S.D.</th>
              ${reportScope === "faculty" ? "<th>ค่าเฉลี่ย ม.กรุงเทพ</th><th>ผลต่าง</th>" : ""}
              <th>ระดับความพึงพอใจ</th>
            </tr>
          </thead>
          <tbody>${itemRowsHtml}</tbody>
        </table>

        <h2>ส่วนที่ 4 ประเด็นข้อเสนอแนะเพื่อการพัฒนาสูงสุด (ข้อ 22)</h2>
        <table>
          <thead>
            <tr>
              <th>อันดับ</th>
              <th>ข้อเสนอแนะเพื่อการพัฒนา</th>
              <th>จำนวน (คน)</th>
              <th>ร้อยละ</th>
            </tr>
          </thead>
          <tbody>${improveRowsHtml || '<tr><td colspan="4" style="text-align:center;">ไม่มีข้อมูลข้อเสนอแนะ</td></tr>'}</tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(["\uFEFF", docHtml], { type: "application/msword;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const fileTag = reportScope === "executive" ? "Executive" : selectedFacultyObj.id;
    link.download = `BU_Institutional_Report_${fileTag}_${academicYear}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(t("ส่งออกรายงานฉบับ Word (.doc) เรียบร้อยแล้ว", "Word (.doc) report downloaded."));
  };

  const seriesSwitcher = (
    <div className="print:hidden bg-white rounded-2xl border border-slate-200 p-2 flex flex-wrap items-center justify-between gap-2 shadow-sm">
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setReportSeries("compare_67_68")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition ${
            reportSeries === "compare_67_68"
              ? "bg-slate-900 text-white shadow-sm"
              : "bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <GitCompareArrows className="w-4 h-4 text-[#f97316]" />
          {t(
            "รายงานเปรียบเทียบ 2567–2568 (ข้อมูลจริง CSV)",
            "2567–2568 Comparative Report (Verified CSV)"
          )}
        </button>
        <button
          type="button"
          onClick={() => setReportSeries("live_69")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition ${
            reportSeries === "live_69"
              ? "bg-slate-900 text-white shadow-sm"
              : "bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <FileText className="w-4 h-4 text-indigo-400" />
          {t(
            "รายงานปีการศึกษา 2569 (แบบสอบถามออนไลน์ / ตัวอย่าง)",
            "AY 2569 Live & Sample Survey Report"
          )}
        </button>
      </div>
      <div className="text-[11px] text-slate-500 px-2 font-medium">
        {preparingUnit}
      </div>
    </div>
  );

  if (reportSeries === "compare_67_68") {
    return (
      <div className="space-y-5">
        {seriesSwitcher}
        <ComparativeReport2567_2568 />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-5">
        {seriesSwitcher}
        <div className="bg-white rounded-2xl border border-slate-100 p-16 text-center space-y-3 shadow-sm">
          <div className="w-8 h-8 border-2 border-[#f97316] border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-sm text-slate-500 font-medium">
            {t("กำลังประมวลผลข้อมูลเพื่อสร้างรายงานวิจัยสถาบัน...", "Compiling institutional research report data...")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {seriesSwitcher}
      {/* Inline notification banner */}
      {exportStatus && (
        <div className="print:hidden bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{exportStatus}</span>
        </div>
      )}

      {/* Sample Preview Info Banner */}
      {isSampleMode && (
        <div className="print:hidden bg-indigo-50 border border-indigo-200 text-indigo-950 px-4 py-3.5 rounded-2xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-start sm:items-center gap-2.5">
            <Eye className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-extrabold">
                {t("กำลังแสดงตัวอย่างรายงาน (ข้อมูลจำลองสำหรับพรีวิว)", "Showing Sample Preview Report (Simulated Data)")}
              </span>
              <span className="text-indigo-800 ml-1.5">
                {responses.length === 0
                  ? t(
                      `ระบบจำลองข้อมูล ${sampleResponses.length} รายการครบทั้ง 14 คณะเพื่อให้ท่านเห็นรูปแบบรายงานผู้บริหารและรายคณะได้ทันที`,
                      `Displaying ${sampleResponses.length} simulated responses across all 14 schools so you can preview Executive and Faculty reports.`
                    )
                  : t(
                      `ท่านกำลังดูโหมดข้อมูลจำลอง (${sampleResponses.length} รายการ) สามารถสลับกลับไปใช้ข้อมูลจริง (${responses.length} รายการ) ได้ตลอดเวลา`,
                      `Viewing simulated data (${sampleResponses.length} records). Switch back to live data (${responses.length} records) anytime.`
                    )}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSampleOverride(false)}
            className="px-3 py-1.5 rounded-lg bg-white border border-indigo-200 hover:bg-indigo-100 text-indigo-800 font-bold text-xs cursor-pointer transition shrink-0 self-start sm:self-center"
          >
            {t(`สลับใช้ข้อมูลจริง (${responses.length} รายการ)`, `Use Live Data (${responses.length})`)}
          </button>
        </div>
      )}

      {/* Report Builder Control Toolbar (Hidden on Print) */}
      <div className="print:hidden bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#f97316]">
              <FileText className="w-3.5 h-3.5" />
              {t("ระบบออกรายงานวิจัยสถาบันอัตโนมัติ", "Institutional Research Report Generator")}
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {t(
                "จัดทำรายงานเสนอผู้บริหารมหาวิทยาลัยและคณะวิชา",
                "Executive & Faculty Presentation Report Builder"
              )}
            </h2>
          </div>

          {/* Export / Print Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSampleOverride(!isSampleMode)}
              className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                isSampleMode
                  ? "border-indigo-300 bg-indigo-50 text-indigo-800 hover:bg-indigo-100"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {isSampleMode ? <Database className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {isSampleMode
                ? t("ใช้ข้อมูลจริง", "Live Data")
                : t("ดูตัวอย่างรายงาน (ข้อมูลจำลอง)", "Preview Sample")}
            </button>

            <button
              type="button"
              onClick={() => setShowConfigPanel((prev) => !prev)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {t("ตั้งค่าหัวรายงาน / หมายเหตุ", "Report Settings")}
            </button>

            <button
              type="button"
              onClick={handleExportSummaryCSV}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              {t("ตารางสถิติ (.csv)", "Stats CSV")}
            </button>

            <button
              type="button"
              onClick={handleExportWordDoc}
              className="px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <FileDown className="w-3.5 h-3.5" />
              {t("ส่งออก Word (.doc)", "Export Word")}
            </button>

            <button
              type="button"
              onClick={handlePrintPDF}
              className="px-4 py-2.5 rounded-xl bu-bg-primary hover:opacity-95 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              {t("พิมพ์ / บันทึก PDF", "Print / Save PDF")}
            </button>
          </div>
        </div>

        {/* Scope Mode & Faculty Filter Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-3 border-t border-slate-100">
          <div className="md:col-span-5 space-y-1.5">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              {t("รูปแบบรายงาน (Target Audience)", "Report Scope")}
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setReportScope("executive")}
                className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  reportScope === "executive"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Building2 className="w-3.5 h-3.5 text-[#f97316]" />
                {t("สำหรับผู้บริหาร (ภาพรวม)", "Executive (All BU)")}
              </button>
              <button
                type="button"
                onClick={() => setReportScope("faculty")}
                className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  reportScope === "faculty"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
                {t("สำหรับคณะวิชา (รายคณะ)", "Faculty Report")}
              </button>
            </div>
          </div>

          {reportScope === "faculty" ? (
            <>
              <div className="md:col-span-4 space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  {t("เลือกคณะวิชา / วิทยาลัย", "Select Faculty / School")}
                </label>
                <select
                  value={selectedFaculty}
                  onChange={(e) => {
                    setSelectedFaculty(e.target.value);
                    setSelectedProgram("all");
                  }}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-[#f97316]"
                >
                  {FACULTIES.map((fac) => {
                    const count = activeDataset.filter(
                      (r) => r.studentFacultyTh === fac.th || r.studentFacultyEn === fac.en
                    ).length;
                    return (
                      <option key={fac.id} value={fac.th}>
                        {t(fac.th, fac.en)} ({count} {t("คน", "resp.")})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  {t("เจาะจงสาขาวิชา (ถ้าต้องการ)", "Filter Program (Optional)")}
                </label>
                <select
                  value={selectedProgram}
                  onChange={(e) => setSelectedProgram(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-[#f97316]"
                >
                  <option value="all">{t("ทุกสาขาวิชาในคณะ", "All Programs in Faculty")}</option>
                  {availablePrograms.map((prog) => (
                    <option key={prog} value={prog}>
                      {prog}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <div className="md:col-span-7 flex items-center">
              <div className="w-full bg-orange-50/70 border border-orange-100 rounded-xl px-4 py-2.5 text-xs text-slate-700 flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-[#f97316] shrink-0" />
                <span>
                  {t(
                    "โหมดผู้บริหารจะสรุปภาพรวมทั้งมหาวิทยาลัย เปรียบเทียบผลทั้ง 14 คณะวิชา พร้อมจุดแข็ง-จุดที่ควรพัฒนาและข้อเสนอแนะเชิงนโยบาย",
                    "Executive mode summarizes university-wide KPIs, compares all 14 schools side-by-side, and highlights key strengths and action priorities."
                  )}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Optional Metadata Customization Drawer */}
        {showConfigPanel && (
          <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-slate-600 block">{t("ปีการศึกษา", "Academic Year")}</label>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium outline-none focus:border-[#f97316]"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-slate-600 block">{t("หน่วยงานผู้จัดทำรายงาน", "Prepared By Unit")}</label>
              <input
                type="text"
                value={preparingUnit}
                onChange={(e) => setPreparingUnit(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium outline-none focus:border-[#f97316]"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-slate-600 block">{t("วันที่นำเสนอรายงาน", "Presentation Date")}</label>
              <input
                type="text"
                value={reportDateText}
                onChange={(e) => setReportDateText(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium outline-none focus:border-[#f97316]"
              />
            </div>
            <div className="md:col-span-3 space-y-1">
              <label className="font-bold text-slate-600 block">
                {t(
                  "บทวิเคราะห์เพิ่มเติม / ข้อเสนอแนะจากผู้วิจัยสถาบัน (จะปรากฏในบทสรุปผู้บริหาร)",
                  "Executive Commentary / Institutional Researcher Notes (Optional)"
                )}
              </label>
              <textarea
                rows={2}
                value={executiveRemarks}
                onChange={(e) => setExecutiveRemarks(e.target.value)}
                placeholder={t(
                  "ระบุข้อสังเกตเชิงนโยบาย มติที่ประชุม หรือแนวทางติดตามผลสำหรับผู้บริหาร/คณะวิชา...",
                  "Add optional strategic commentary or policy recommendations for executives or faculty committees..."
                )}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-medium outline-none focus:border-[#f97316]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Empty State */}
      {scopedResponses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-14 text-center space-y-4 shadow-sm">
          <AlertCircle className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">
            {t("ยังไม่มีข้อมูลผู้ตอบแบบสอบถามในขอบเขตที่เลือก", "No survey responses found for this scope")}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {reportScope === "faculty"
              ? t(
                  `ยังไม่มีนักศึกษาใน "${selectedFacultyObj.th}" ส่งแบบประเมินเข้ามาในระบบ ลองเลือกคณะอื่น หรือดูตัวอย่างรายงานด้วยข้อมูลจำลอง`,
                  `No responses recorded yet for ${selectedFacultyObj.en}. Select another school or preview with sample data.`
                )
              : t(
                  "ยังไม่มีข้อมูลการตอบแบบสอบถามในฐานข้อมูล ระบบจะสร้างรายงานวิจัยสถาบันให้อัตโนมัติทันทีที่มีนักศึกษาส่งข้อมูลเข้ามา",
                  "No responses exist in the database yet. Reports will populate automatically once students submit responses."
                )}
          </p>
          <div>
            <button
              type="button"
              onClick={() => setSampleOverride(true)}
              className="px-4 py-2.5 rounded-xl bu-bg-primary text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm hover:opacity-95 transition"
            >
              <Eye className="w-4 h-4" />
              {t("ดูตัวอย่างรายงานด้วยข้อมูลจำลอง", "Preview Sample Report")}
            </button>
          </div>
        </div>
      ) : (
        /* ======================== FORMAL PRINTABLE A4 REPORT DOCUMENT ======================== */
        <article className="bg-white rounded-2xl border border-slate-200/90 shadow-md print:shadow-none print:border-none print:rounded-none overflow-hidden text-slate-900">
          {/* Formal Masthead */}
          <div className="border-b-4 border-[#f97316] bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 text-white p-7 sm:p-9 print:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="bg-white rounded-xl p-2 shadow-sm shrink-0">
                  <img
                    src="/assets/aistudio/Logo_BU_____2.5_x_______8_9ba7c524.jpg"
                    alt="Bangkok University Logo"
                    className="h-11 w-auto object-contain"
                  />
                </div>
                <div className="space-y-1">
                  <div className="inline-flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-orange-300">
                    <span>
                      {reportScope === "executive"
                        ? t("เอกสารนำเสนอผู้บริหารมหาวิทยาลัย", "UNIVERSITY EXECUTIVE BRIEFING REPORT")
                        : t("เอกสารนำเสนอคณะกรรมการประจำคณะวิชา", "FACULTY & SCHOOL QUALITY REPORT")}
                    </span>
                    <span>•</span>
                    <span>
                      {t(`ปีการศึกษา ${academicYear}`, `Academic Year ${academicYear}`)}
                    </span>
                    {isSampleMode && (
                      <span className="px-2 py-0.5 rounded bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px]">
                        {t("ตัวอย่างข้อมูลจำลอง", "SAMPLE PREVIEW")}
                      </span>
                    )}
                  </div>
                  <h1 className="text-xl sm:text-2xl font-extrabold leading-snug text-white">
                    {t(
                      "รายงานผลการวิจัยสถาบัน: ความคิดเห็นของนักศึกษาที่มีต่อการจัดการศึกษา มหาวิทยาลัยกรุงเทพ",
                      "Institutional Research Report: Student Perspectives on Educational Management at Bangkok University"
                    )}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 font-medium">
                    {reportScope === "executive"
                      ? t("ขอบเขตข้อมูล: ภาพรวมทั้งมหาวิทยาลัย (14 คณะวิชา/วิทยาลัย)", "Scope: University-Wide Executive Summary (All Schools)")
                      : `${t("คณะวิชา:", "School:")} ${t(selectedFacultyObj.th, selectedFacultyObj.en)}${
                          selectedProgram !== "all" ? ` — ${selectedProgram}` : ""
                        }`}
                  </p>
                </div>
              </div>

              <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-3 text-right shrink-0">
                <div className="text-[10px] uppercase tracking-wider text-slate-300 font-bold">
                  {t("ขนาดกลุ่มตัวอย่าง (Sample Size)", "Sample Size")}
                </div>
                <div className="text-2xl font-black text-white font-mono">
                  N = {scopedResponses.length.toLocaleString()}
                </div>
                <div className="text-[11px] text-orange-200">
                  {reportScope === "faculty" && activeDataset.length > 0
                    ? `${((scopedResponses.length / activeDataset.length) * 100).toFixed(1)}% ${t("ของทั้งมหาวิทยาลัย", "of BU total")}`
                    : t("ผู้ตอบแบบสอบถามทั้งหมด", "Total Respondents")}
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

          {/* Report Body */}
          <div className="p-6 sm:p-9 print:p-4 space-y-9">
            {/* ==================== SECTION 1: EXECUTIVE SUMMARY & KPIs ==================== */}
            <section className="space-y-5 report-break-inside-avoid">
              <div className="flex items-center gap-2.5 border-b border-slate-200 pb-2.5">
                <span className="w-7 h-7 rounded-lg bu-bg-primary text-white text-xs font-black flex items-center justify-center">
                  1
                </span>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                    {t("บทสรุปผู้บริหารและตัวชี้วัดหลัก (Executive Summary & KPIs)", "Section 1: Executive Summary & Key Performance Indicators")}
                  </h2>
                </div>
              </div>

              {/* 4 KPI Summary Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                    <span>{t("คะแนนเฉลี่ยรวม (Part 1)", "Overall Mean (Part 1)")}</span>
                    <TrendingUp className="w-4 h-4 text-[#f97316]" />
                  </div>
                  <div className="text-2xl font-black text-slate-900 font-mono">
                    {currentStats.overallPart1.mean.toFixed(2)}{" "}
                    <span className="text-xs font-semibold text-slate-500">/ 5.00</span>
                  </div>
                  <div className="text-[11px] text-slate-600 flex items-center justify-between">
                    <span>S.D. = {currentStats.overallPart1.sd.toFixed(2)}</span>
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                        getInterpretation(currentStats.overallPart1.mean, currentStats.overallPart1.n, t).badgeClass
                      }`}
                    >
                      {getInterpretation(currentStats.overallPart1.mean, currentStats.overallPart1.n, t).label}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-emerald-50/40 p-4 space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                    <span>{t("พึงพอใจภาพรวม (ข้อ 21)", "Overall Satisfied (Q21)")}</span>
                    <Award className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-black text-emerald-700 font-mono">
                    {currentStats.q21SatRate.toFixed(1)}%
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {currentStats.satCount} {t("จาก", "of")} {currentStats.q21Total} {t("คน", "resp.")} •{" "}
                    {t("ระดับเฉลี่ย", "Avg")} {currentStats.q21SatStats.mean.toFixed(2)}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-orange-50/40 p-4 space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                    <span>{t("แนะนำบอกต่อ (ข้อ 17)", "Recommend Rate (Q17)")}</span>
                    <Users className="w-4 h-4 text-[#f97316]" />
                  </div>
                  <div className="text-2xl font-black text-[#ea580c] font-mono">
                    {currentStats.recRate.toFixed(1)}%
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {t("แนะนำ", "Yes")} {currentStats.recYes} • {t("ไม่แนะนำ", "No")} {currentStats.recNo}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-indigo-50/40 p-4 space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                    <span>{t("ความผูกพันสถาบัน (ข้อ 20)", "Loyalty Mean (Q20)")}</span>
                    <HeartHandshake className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="text-2xl font-black text-indigo-700 font-mono">
                    {currentStats.loyaltyOverall.mean.toFixed(2)}{" "}
                    <span className="text-xs font-semibold text-slate-500">/ 5.00</span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {t("ตรงตามโฆษณา", "Adherence")}: {currentStats.adhRate.toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* Automated Key Findings: Strengths & Priorities */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {t("จุดเด่น 3 อันดับแรก (Top 3 Strengths)", "Top 3 Strengths")}
                  </h3>
                  {currentStats.topStrengths.length === 0 ? (
                    <p className="text-xs text-slate-500">{t("ยังไม่มีข้อมูลคะแนนประเมิน", "No rated items yet.")}</p>
                  ) : (
                    <ol className="space-y-1.5 text-xs text-slate-700">
                      {currentStats.topStrengths.map((item, i) => (
                        <li key={item.question.id} className="flex items-start justify-between gap-3">
                          <span>
                            <strong className="text-emerald-800">{i + 1}.</strong>{" "}
                            {t(item.question.textTh, item.question.textEn)}
                          </span>
                          <span className="font-mono font-bold text-emerald-700 shrink-0">
                            {item.mean.toFixed(2)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    {t("ประเด็นที่ควรติดตามพัฒนา 3 อันดับแรก (Priority Areas)", "Top 3 Priority Areas for Improvement")}
                  </h3>
                  {currentStats.topPriorities.length === 0 ? (
                    <p className="text-xs text-slate-500">{t("ยังไม่มีข้อมูลคะแนนประเมิน", "No rated items yet.")}</p>
                  ) : (
                    <ol className="space-y-1.5 text-xs text-slate-700">
                      {currentStats.topPriorities.map((item, i) => (
                        <li key={item.question.id} className="flex items-start justify-between gap-3">
                          <span>
                            <strong className="text-amber-800">{i + 1}.</strong>{" "}
                            {t(item.question.textTh, item.question.textEn)}
                          </span>
                          <span className="font-mono font-bold text-amber-800 shrink-0">
                            {item.mean.toFixed(2)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </div>

              {/* Optional Researcher / Executive Commentary */}
              {executiveRemarks.trim() && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-1">
                  <div className="font-extrabold text-slate-900">
                    {t("ข้อสังเกตและข้อเสนอแนะเชิงนโยบายจากผู้จัดทำรายงาน", "Institutional Researcher & Policy Commentary")}
                  </div>
                  <p className="whitespace-pre-line leading-relaxed">{executiveRemarks}</p>
                </div>
              )}
            </section>

            {/* ==================== SECTION 2: FACULTY / PROGRAM BREAKDOWN ==================== */}
            <section className="space-y-4 report-break-inside-avoid">
              <div className="flex items-center gap-2.5 border-b border-slate-200 pb-2.5">
                <span className="w-7 h-7 rounded-lg bu-bg-primary text-white text-xs font-black flex items-center justify-center">
                  2
                </span>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {reportScope === "executive"
                    ? t(
                        "การเปรียบเทียบผลการประเมินจำแนกรายคณะวิชา/วิทยาลัย (14 คณะ)",
                        "Section 2: Cross-Faculty Performance Comparison"
                      )
                    : t(
                        `ข้อมูลผู้ตอบแบบสอบถามจำแนกรายสาขาวิชาใน${selectedFacultyObj.th}`,
                        `Section 2: Program Breakdown (${selectedFacultyObj.en})`
                      )}
                </h2>
              </div>

              {reportScope === "executive" ? (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-bold">
                        <th className="p-2.5">{t("คณะวิชา / วิทยาลัย", "Faculty / School")}</th>
                        <th className="p-2.5 text-center w-16">n</th>
                        <th className="p-2.5 text-center w-16">%</th>
                        <th className="p-2.5 text-center w-24">{t("การจัดการศึกษา", "Education")}</th>
                        <th className="p-2.5 text-center w-24">{t("การบริการฯ", "Support")}</th>
                        <th className="p-2.5 text-center w-24">{t("สิ่งสนับสนุนฯ", "Facilities")}</th>
                        <th className="p-2.5 text-center w-24">{t("เฉลี่ยรวม", "Overall")}</th>
                        <th className="p-2.5 text-center w-24">{t("แนะนำต่อ", "Rec %")}</th>
                        <th className="p-2.5 text-center w-24">{t("พึงพอใจ Q21", "Sat Q21 %")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {facultyComparisonRows.map((row) => (
                        <tr
                          key={row.faculty.id}
                          className={row.count === 0 ? "text-slate-400 bg-slate-50/40" : "hover:bg-slate-50"}
                        >
                          <td className="p-2.5 font-semibold text-slate-800">{t(row.faculty.th, row.faculty.en)}</td>
                          <td className="p-2.5 text-center font-mono">{row.count}</td>
                          <td className="p-2.5 text-center font-mono">{row.pct.toFixed(1)}%</td>
                          <td className="p-2.5 text-center font-mono">
                            {row.eduMean > 0 ? row.eduMean.toFixed(2) : "-"}
                          </td>
                          <td className="p-2.5 text-center font-mono">
                            {row.supportMean > 0 ? row.supportMean.toFixed(2) : "-"}
                          </td>
                          <td className="p-2.5 text-center font-mono">
                            {row.facilityMean > 0 ? row.facilityMean.toFixed(2) : "-"}
                          </td>
                          <td className="p-2.5 text-center font-mono font-extrabold text-[#ea580c]">
                            {row.overallMean > 0 ? row.overallMean.toFixed(2) : "-"}
                          </td>
                          <td className="p-2.5 text-center font-mono">
                            {row.count > 0 ? `${row.recPct.toFixed(1)}%` : "-"}
                          </td>
                          <td className="p-2.5 text-center font-mono">
                            {row.count > 0 ? `${row.satPct.toFixed(1)}%` : "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-900 text-white font-bold">
                        <td className="p-2.5">{t("รวมภาพรวมทั้งมหาวิทยาลัย", "University Total / Overall")}</td>
                        <td className="p-2.5 text-center font-mono">{activeDataset.length}</td>
                        <td className="p-2.5 text-center font-mono">100.0%</td>
                        <td className="p-2.5 text-center font-mono">
                          {universityStats.aspectStats[0].mean.toFixed(2)}
                        </td>
                        <td className="p-2.5 text-center font-mono">
                          {universityStats.aspectStats[1].mean.toFixed(2)}
                        </td>
                        <td className="p-2.5 text-center font-mono">
                          {universityStats.aspectStats[2].mean.toFixed(2)}
                        </td>
                        <td className="p-2.5 text-center font-mono text-orange-300">
                          {universityStats.overallPart1.mean.toFixed(2)}
                        </td>
                        <td className="p-2.5 text-center font-mono">{universityStats.recRate.toFixed(1)}%</td>
                        <td className="p-2.5 text-center font-mono">{universityStats.q21SatRate.toFixed(1)}%</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-bold">
                        <th className="p-2.5">{t("สาขาวิชา / หลักสูตร", "Program / Major")}</th>
                        <th className="p-2.5 text-center w-20">n</th>
                        <th className="p-2.5 text-center w-20">%</th>
                        <th className="p-2.5 text-center w-24">{t("เฉลี่ยรวม (X̄)", "Mean")}</th>
                        <th className="p-2.5 text-center w-20">S.D.</th>
                        <th className="p-2.5 text-center w-28">{t("แนะนำต่อ (%)", "Recommend %")}</th>
                        <th className="p-2.5 text-center w-28">{t("พึงพอใจ Q21 (%)", "Satisfied Q21 %")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {programBreakdownRows.map((row) => (
                        <tr key={row.programName} className="hover:bg-slate-50">
                          <td className="p-2.5 font-semibold text-slate-800">{row.programName}</td>
                          <td className="p-2.5 text-center font-mono">{row.count}</td>
                          <td className="p-2.5 text-center font-mono">{row.pct.toFixed(1)}%</td>
                          <td className="p-2.5 text-center font-mono font-extrabold text-[#ea580c]">
                            {row.overallMean > 0 ? row.overallMean.toFixed(2) : "-"}
                          </td>
                          <td className="p-2.5 text-center font-mono">
                            {row.overallSd > 0 ? row.overallSd.toFixed(2) : "-"}
                          </td>
                          <td className="p-2.5 text-center font-mono">{row.recPct.toFixed(1)}%</td>
                          <td className="p-2.5 text-center font-mono">{row.satPct.toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* ==================== SECTION 3: DIMENSION & ITEM ANALYSIS (MEAN + SD) ==================== */}
            <section className="space-y-5">
              <div className="flex items-center gap-2.5 border-b border-slate-200 pb-2.5">
                <span className="w-7 h-7 rounded-lg bu-bg-primary text-white text-xs font-black flex items-center justify-center">
                  3
                </span>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {t(
                    "ผลการวิเคราะห์ระดับความพึงพอใจรายด้านและรายข้อ (Mean & S.D.)",
                    "Section 3: Satisfaction Analysis by Dimension & Item (Mean & S.D.)"
                  )}
                </h2>
              </div>

              {/* Aspect Summary Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200 report-break-inside-avoid">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-bold">
                      <th className="p-3">{t("องค์ประกอบด้านการประเมิน", "Evaluation Dimension")}</th>
                      <th className="p-3 w-40 hidden sm:table-cell">{t("สัดส่วนคะแนน", "Visual Score")}</th>
                      <th className="p-3 text-center w-20">X̄</th>
                      <th className="p-3 text-center w-20">S.D.</th>
                      {reportScope === "faculty" && (
                        <th className="p-3 text-center w-28">{t("เทียบ ม.กรุงเทพ", "vs BU Avg")}</th>
                      )}
                      <th className="p-3 text-center w-28">{t("ระดับความพึงพอใจ", "Level")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {currentStats.aspectStats.map((asp, idx) => {
                      const interp = getInterpretation(asp.mean, asp.n, t);
                      const benchMean = universityStats.aspectStats[idx]?.mean || 0;
                      const diff = asp.mean - benchMean;
                      return (
                        <tr key={asp.key} className="hover:bg-slate-50">
                          <td className="p-3 font-bold text-slate-800">{t(asp.th, asp.en)}</td>
                          <td className="p-3 hidden sm:table-cell">
                            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${interp.barClass}`}
                                style={{ width: `${Math.min(100, (asp.mean / 5) * 100)}%` }}
                              />
                            </div>
                          </td>
                          <td className="p-3 text-center font-mono font-extrabold text-slate-900">
                            {asp.n > 0 ? asp.mean.toFixed(2) : "-"}
                          </td>
                          <td className="p-3 text-center font-mono text-slate-600">
                            {asp.n > 1 ? asp.sd.toFixed(2) : "-"}
                          </td>
                          {reportScope === "faculty" && (
                            <td className="p-3 text-center font-mono">
                              {asp.n > 0 && benchMean > 0 ? (
                                <span
                                  className={`font-bold ${
                                    diff >= 0 ? "text-emerald-700" : "text-rose-600"
                                  }`}
                                >
                                  {benchMean.toFixed(2)} ({diff >= 0 ? "+" : ""}
                                  {diff.toFixed(2)})
                                </span>
                              ) : (
                                "-"
                              )}
                            </td>
                          )}
                          <td className="p-3 text-center">
                            <span className={`inline-block px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${interp.badgeClass}`}>
                              {interp.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="bg-orange-50/70 font-extrabold text-slate-900">
                      <td className="p-3">{t("รวมภาพรวมทั้ง 3 ด้าน", "Overall Combined Mean")}</td>
                      <td className="p-3 hidden sm:table-cell">
                        <div className="w-full bg-orange-100 h-2.5 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#f97316]"
                            style={{ width: `${Math.min(100, (currentStats.overallPart1.mean / 5) * 100)}%` }}
                          />
                        </div>
                      </td>
                      <td className="p-3 text-center font-mono text-[#ea580c]">
                        {currentStats.overallPart1.mean.toFixed(2)}
                      </td>
                      <td className="p-3 text-center font-mono">
                        {currentStats.overallPart1.sd.toFixed(2)}
                      </td>
                      {reportScope === "faculty" && (
                        <td className="p-3 text-center font-mono">
                          {universityStats.overallPart1.mean.toFixed(2)} (
                          {currentStats.overallPart1.mean - universityStats.overallPart1.mean >= 0 ? "+" : ""}
                          {(currentStats.overallPart1.mean - universityStats.overallPart1.mean).toFixed(2)})
                        </td>
                      )}
                      <td className="p-3 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${
                            getInterpretation(currentStats.overallPart1.mean, currentStats.overallPart1.n, t).badgeClass
                          }`}
                        >
                          {getInterpretation(currentStats.overallPart1.mean, currentStats.overallPart1.n, t).label}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Detailed Itemized Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-bold">
                      <th className="p-2.5 text-center w-14">{t("ข้อ", "No.")}</th>
                      <th className="p-2.5">{t("ประเด็นการประเมินรายข้อ (ตอนที่ 1)", "Evaluation Item (Part 1)")}</th>
                      <th className="p-2.5 text-center w-16">n</th>
                      <th className="p-2.5 text-center w-20">X̄</th>
                      <th className="p-2.5 text-center w-20">S.D.</th>
                      {reportScope === "faculty" && (
                        <th className="p-2.5 text-center w-28">{t("ม.กรุงเทพ (Δ)", "BU Avg (Δ)")}</th>
                      )}
                      <th className="p-2.5 text-center w-28">{t("การแปลผล", "Level")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {currentStats.aspectStats.map((asp) => (
                      <React.Fragment key={asp.key}>
                        <tr className="bg-slate-50/90 font-bold text-slate-800">
                          <td colSpan={reportScope === "faculty" ? 7 : 6} className="px-3 py-2 text-xs text-[#c2410c]">
                            {t(asp.th, asp.en)}
                          </td>
                        </tr>
                        {asp.items.map((item) => {
                          const uniItem = universityStats.questionStats.find(
                            (u) => u.question.id === item.question.id
                          );
                          const bench = uniItem?.mean || 0;
                          const diff = item.mean - bench;
                          const interp = getInterpretation(item.mean, item.n, t);
                          return (
                            <tr key={item.question.id} className="hover:bg-slate-50/80">
                              <td className="p-2.5 text-center font-mono font-bold text-slate-700">
                                {item.question.orderLabel || item.question.order}
                              </td>
                              <td className="p-2.5 text-slate-800">
                                <div className="font-semibold">
                                  {item.question.groupTitleTh && item.question.orderLabel === "3.1" && (
                                    <span className="block text-[11px] text-slate-500 font-bold mb-0.5">
                                      {t(item.question.groupTitleTh, item.question.groupTitleEn || item.question.groupTitleTh)}
                                    </span>
                                  )}
                                  {t(item.question.textTh, item.question.textEn)}
                                </div>
                              </td>
                              <td className="p-2.5 text-center font-mono text-slate-600">{item.n}</td>
                              <td className="p-2.5 text-center font-mono font-extrabold text-slate-900">
                                {item.n > 0 ? item.mean.toFixed(2) : "-"}
                              </td>
                              <td className="p-2.5 text-center font-mono text-slate-600">
                                {item.n > 1 ? item.sd.toFixed(2) : "-"}
                              </td>
                              {reportScope === "faculty" && (
                                <td className="p-2.5 text-center font-mono">
                                  {item.n > 0 && bench > 0 ? (
                                    <span className={diff >= 0 ? "text-emerald-700 font-semibold" : "text-rose-600 font-semibold"}>
                                      {bench.toFixed(2)} ({diff >= 0 ? "+" : ""}
                                      {diff.toFixed(2)})
                                    </span>
                                  ) : (
                                    "-"
                                  )}
                                </td>
                              )}
                              <td className="p-2.5 text-center">
                                <span className={`inline-block px-2 py-0.5 rounded border text-[10px] font-bold ${interp.badgeClass}`}>
                                  {interp.label}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-slate-500">
                {t(
                  "เกณฑ์การแปลผลค่าเฉลี่ย (Mean): 4.50–5.00 = มากที่สุด | 3.50–4.49 = มาก | 2.50–3.49 = ปานกลาง | 1.50–2.49 = น้อย | 1.00–1.49 = น้อยที่สุด",
                  "Mean Interpretation Scale: 4.50–5.00 = Very High | 3.50–4.49 = High | 2.50–3.49 = Moderate | 1.50–2.49 = Low | 1.00–1.49 = Very Low"
                )}
              </p>
            </section>

            {/* ==================== SECTION 4: PART 2 PERCEPTIONS, LOYALTY & Q21 ==================== */}
            <section className="space-y-5 report-break-inside-avoid">
              <div className="flex items-center gap-2.5 border-b border-slate-200 pb-2.5">
                <span className="w-7 h-7 rounded-lg bu-bg-primary text-white text-xs font-black flex items-center justify-center">
                  4
                </span>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {t(
                    "การรับรู้ข้อมูล การแนะนำต่อ ความผูกพัน ข้อร้องเรียน และความพึงพอใจภาพรวม (ตอนที่ 2)",
                    "Section 4: Information Awareness, Advocacy, Complaints, Loyalty & Overall Satisfaction (Part 2)"
                  )}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                {/* Q16 Received Info */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <h3 className="font-extrabold text-slate-900 border-b border-slate-100 pb-2">
                    {t("ข้อ 16. การได้รับข้อมูลหลักสูตรก่อนเข้าศึกษา", "Q16. Pre-Enrollment Information Received")}
                  </h3>
                  <div className="space-y-2">
                    {currentStats.infoCounts.map((info) => {
                      const pct = scopedResponses.length > 0 ? (info.count / scopedResponses.length) * 100 : 0;
                      return (
                        <div key={info.id} className="space-y-1">
                          <div className="flex justify-between gap-2 text-slate-700 font-medium">
                            <span>{t(info.th, info.en)}</span>
                            <span className="font-mono font-bold shrink-0">
                              {info.count} ({pct.toFixed(1)}%)
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Q20 Loyalty */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <h3 className="font-extrabold text-slate-900 border-b border-slate-100 pb-2">
                    {t("ข้อ 20. ความรักและความผูกพันต่อมหาวิทยาลัย (Loyalty Index)", "Q20. Institutional Love & Loyalty Index")}
                  </h3>
                  <div className="space-y-2.5">
                    {[
                      {
                        label: t("20.1 ภูมิใจที่ได้เป็นนักศึกษามหาวิทยาลัยกรุงเทพ", "20.1 Proud to be a BU student"),
                        stat: currentStats.loyaltyProud,
                      },
                      {
                        label: t("20.2 ยินดีให้ความร่วมมือในกิจกรรมของมหาวิทยาลัย", "20.2 Willing to cooperate in university activities"),
                        stat: currentStats.loyaltyCooperate,
                      },
                      {
                        label: t("20.3 พร้อมร่วมสร้างและรักษาชื่อเสียงของมหาวิทยาลัย", "20.3 Ready to build & sustain BU reputation"),
                        stat: currentStats.loyaltySustain,
                      },
                    ].map((row, idx) => (
                      <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between gap-3">
                        <span className="font-semibold text-slate-700">{row.label}</span>
                        <span className="font-mono font-extrabold text-slate-900 shrink-0">
                          {row.stat.n > 0 ? `${row.stat.mean.toFixed(2)} (S.D. ${row.stat.sd.toFixed(2)})` : "-"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Q17 & Q18 Advocacy & Publicity Adherence */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <h3 className="font-extrabold text-slate-900 border-b border-slate-100 pb-2">
                    {t("ข้อ 17–18. การแนะนำต่อและความตรงตามสื่อประชาสัมพันธ์", "Q17–18. Recommendation & Publicity Adherence")}
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-orange-50/70 border border-orange-100">
                      <div className="text-[11px] font-bold text-slate-500">{t("ข้อ 17 แนะนำต่อ", "Q17 Recommend")}</div>
                      <div className="text-lg font-black text-[#ea580c] font-mono">
                        {currentStats.recRate.toFixed(1)}%
                      </div>
                      <div className="text-[11px] text-slate-600">
                        {t("แนะนำ", "Yes")} {currentStats.recYes} / {t("ไม่แนะนำ", "No")} {currentStats.recNo}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-100">
                      <div className="text-[11px] font-bold text-slate-500">{t("ข้อ 18 ตรงตามโฆษณา", "Q18 As Advertised")}</div>
                      <div className="text-lg font-black text-emerald-700 font-mono">
                        {currentStats.adhRate.toFixed(1)}%
                      </div>
                      <div className="text-[11px] text-slate-600">
                        {t("ตรงตามจริง", "Yes")} {currentStats.adhYes} / {t("ไม่ตรง", "No")} {currentStats.adhNo}
                      </div>
                    </div>
                  </div>
                  {currentStats.recReasonsTop.length > 0 && (
                    <div className="pt-1">
                      <div className="text-[11px] font-bold text-slate-500 mb-1">
                        {t("เหตุผลหลักที่แนะนำต่อ (Top 3):", "Top Reasons to Recommend:")}
                      </div>
                      <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                        {currentStats.recReasonsTop.slice(0, 3).map((r) => (
                          <li key={r.id}>
                            {t(r.th, r.en)} <span className="font-mono font-bold">({r.count})</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Q19 Complaints */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <h3 className="font-extrabold text-slate-900 border-b border-slate-100 pb-2">
                    {t("ข้อ 19. การยื่นข้อร้องเรียนและการแก้ไขปัญหา", "Q19. Complaint Submission & Resolution")}
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <div className="text-[11px] font-bold text-slate-500">{t("เคยยื่นข้อร้องเรียน", "Submitted Complaint")}</div>
                      <div className="text-lg font-black text-slate-900 font-mono">
                        {currentStats.compYes} <span className="text-xs font-semibold text-slate-500">{t("คน", "resp.")}</span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {t("ไม่เคย", "Never")}: {currentStats.compNo} {t("คน", "resp.")}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <div className="text-[11px] font-bold text-slate-500">{t("ความพึงพอใจการแก้ไข (19.2)", "Resolution Mean (19.2)")}</div>
                      <div className="text-lg font-black text-[#ea580c] font-mono">
                        {currentStats.compSatStats.n > 0 ? currentStats.compSatStats.mean.toFixed(2) : "-"}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {currentStats.compSatStats.n > 1 ? `S.D. = ${currentStats.compSatStats.sd.toFixed(2)}` : t("จากผู้ร้องเรียน", "Among complainants")}
                      </div>
                    </div>
                  </div>
                  {currentStats.compChannelsTop.length > 0 && (
                    <div className="pt-1">
                      <div className="text-[11px] font-bold text-slate-500 mb-1">
                        {t("ช่องทางที่ใช้ยื่นเรื่องร้องเรียน:", "Complaint Channels Used:")}
                      </div>
                      <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                        {currentStats.compChannelsTop.slice(0, 3).map((c) => (
                          <li key={c.id}>
                            {t(c.th, c.en)} <span className="font-mono font-bold">({c.count})</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Q21 Overall Satisfaction Breakdown */}
                <div className="md:col-span-2 rounded-xl border border-slate-200 p-4 space-y-3">
                  <h3 className="font-extrabold text-slate-900 border-b border-slate-100 pb-2">
                    {t(
                      "ข้อ 21. ความพึงพอใจต่อการจัดการศึกษาในภาพรวมของมหาวิทยาลัยกรุงเทพ",
                      "Q21. Overall Satisfaction with Quality of Education at Bangkok University"
                    )}
                  </h3>
                  {currentStats.q21Total === 0 ? (
                    <p className="text-slate-400 text-center py-3">
                      {t("ยังไม่มีข้อมูลคำตอบสำหรับข้อ 21", "No data recorded for Question 21 yet.")}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-2">
                        <div className="flex justify-between items-center font-bold text-emerald-900">
                          <span>1. {t("มีความพึงพอใจ", "Satisfied")}</span>
                          <span className="font-mono">
                            {currentStats.satCount} {t("คน", "resp.")} ({currentStats.q21SatRate.toFixed(1)}%) • X̄{" "}
                            {currentStats.q21SatStats.mean.toFixed(2)}
                          </span>
                        </div>
                        <div className="grid grid-cols-5 gap-1.5 text-center">
                          {[5, 4, 3, 2, 1].map((lvl) => (
                            <div key={lvl} className="bg-white rounded-lg border border-emerald-100 py-1.5">
                              <div className="text-[10px] text-slate-500">{t(`ระดับ ${lvl}`, `Lvl ${lvl}`)}</div>
                              <div className="font-mono font-bold text-emerald-700">{currentStats.satLevels[lvl]}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200 space-y-2">
                        <div className="flex justify-between items-center font-bold text-rose-900">
                          <span>2. {t("ไม่มีความพึงพอใจ", "Dissatisfied")}</span>
                          <span className="font-mono">
                            {currentStats.disCount} {t("คน", "resp.")} (
                            {(100 - currentStats.q21SatRate).toFixed(1)}%) • X̄{" "}
                            {currentStats.q21DisStats.mean.toFixed(2)}
                          </span>
                        </div>
                        <div className="grid grid-cols-5 gap-1.5 text-center">
                          {[5, 4, 3, 2, 1].map((lvl) => (
                            <div key={lvl} className="bg-white rounded-lg border border-rose-100 py-1.5">
                              <div className="text-[10px] text-slate-500">{t(`ระดับ ${lvl}`, `Lvl ${lvl}`)}</div>
                              <div className="font-mono font-bold text-rose-700">{currentStats.disLevels[lvl]}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* ==================== SECTION 5: IMPROVEMENT SUGGESTIONS & QUALITATIVE FEEDBACK ==================== */}
            <section className="space-y-5 report-break-inside-avoid">
              <div className="flex items-center gap-2.5 border-b border-slate-200 pb-2.5">
                <span className="w-7 h-7 rounded-lg bu-bg-primary text-white text-xs font-black flex items-center justify-center">
                  5
                </span>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {t(
                    "ข้อเสนอแนะเพื่อการพัฒนาและเสียงสะท้อนเชิงคุณภาพจากนักศึกษา (ข้อ 22 และข้อคิดเห็นเพิ่มเติม)",
                    "Section 5: Priority Improvement Suggestions (Q22) & Qualitative Student Feedback"
                  )}
                </h2>
              </div>

              {/* Ranked Q22 Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-bold">
                      <th className="p-2.5 text-center w-16">{t("อันดับ", "Rank")}</th>
                      <th className="p-2.5">{t("ประเด็นข้อเสนอแนะเพื่อการพัฒนา (ข้อ 22)", "Improvement Suggestion (Q22)")}</th>
                      <th className="p-2.5 text-center w-24">{t("จำนวน (คน)", "Count")}</th>
                      <th className="p-2.5 text-center w-24">{t("ร้อยละ", "% of Resp.")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {currentStats.improveRanked.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="p-4 text-center text-slate-400">
                          {t("ไม่มีข้อมูลข้อเสนอแนะในกลุ่มตัวอย่างนี้", "No improvement suggestions submitted.")}
                        </td>
                      </tr>
                    ) : (
                      currentStats.improveRanked.map((item, idx) => {
                        const pct = scopedResponses.length > 0 ? (item.count / scopedResponses.length) * 100 : 0;
                        return (
                          <tr key={item.id} className="hover:bg-slate-50">
                            <td className="p-2.5 text-center font-mono font-bold text-slate-700">{idx + 1}</td>
                            <td className="p-2.5 font-medium text-slate-800">{t(item.th, item.en)}</td>
                            <td className="p-2.5 text-center font-mono font-bold text-slate-900">{item.count}</td>
                            <td className="p-2.5 text-center font-mono text-rose-700 font-bold">{pct.toFixed(1)}%</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Compiled Qualitative Feedback */}
              {(currentStats.qualitative.improveOther.length > 0 ||
                currentStats.qualitative.complaints.length > 0 ||
                currentStats.qualitative.recommendNo.length > 0 ||
                currentStats.qualitative.adhereNo.length > 0) && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4 text-xs">
                  <div className="flex items-center gap-2 font-extrabold text-slate-900">
                    <MessageSquareText className="w-4 h-4 text-[#f97316]" />
                    <span>{t("สรุปข้อคิดเห็นปลายเปิดจากนักศึกษา (Qualitative Verbatim)", "Compiled Student Qualitative Feedback")}</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {currentStats.qualitative.improveOther.length > 0 && (
                      <div className="bg-white rounded-lg border border-slate-200 p-3 space-y-1.5">
                        <div className="font-bold text-slate-800">
                          {t("ข้อเสนอแนะเพิ่มเติม (ข้อ 22 อื่นๆ)", "Additional Improvement Suggestions (Q22 Other)")}
                        </div>
                        <ul className="space-y-1.5 text-slate-600 list-disc pl-4">
                          {currentStats.qualitative.improveOther.slice(0, 12).map((item, idx) => (
                            <li key={idx}>
                              <span>“{item.text}”</span>{" "}
                              <span className="text-[10px] text-slate-400">({item.faculty})</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {currentStats.qualitative.complaints.length > 0 && (
                      <div className="bg-white rounded-lg border border-slate-200 p-3 space-y-1.5">
                        <div className="font-bold text-rose-800">
                          {t("รายละเอียดเรื่องร้องเรียน (ข้อ 19.1)", "Complaint Details (Q19.1)")}
                        </div>
                        <ul className="space-y-1.5 text-slate-600 list-disc pl-4">
                          {currentStats.qualitative.complaints.slice(0, 12).map((item, idx) => (
                            <li key={idx}>
                              <span>“{item.text}”</span>{" "}
                              <span className="text-[10px] text-slate-400">({item.faculty})</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {currentStats.qualitative.recommendNo.length > 0 && (
                      <div className="bg-white rounded-lg border border-slate-200 p-3 space-y-1.5">
                        <div className="font-bold text-amber-800">
                          {t("เหตุผลที่ไม่แนะนำต่อ (ข้อ 17)", "Reasons for Not Recommending (Q17)")}
                        </div>
                        <ul className="space-y-1.5 text-slate-600 list-disc pl-4">
                          {currentStats.qualitative.recommendNo.slice(0, 12).map((item, idx) => (
                            <li key={idx}>
                              <span>“{item.text}”</span>{" "}
                              <span className="text-[10px] text-slate-400">({item.faculty})</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {currentStats.qualitative.adhereNo.length > 0 && (
                      <div className="bg-white rounded-lg border border-slate-200 p-3 space-y-1.5">
                        <div className="font-bold text-amber-800">
                          {t("ประเด็นที่ไม่ตรงตามโฆษณาประชาสัมพันธ์ (ข้อ 18)", "Publicity Gaps Reported (Q18)")}
                        </div>
                        <ul className="space-y-1.5 text-slate-600 list-disc pl-4">
                          {currentStats.qualitative.adhereNo.slice(0, 12).map((item, idx) => (
                            <li key={idx}>
                              <span>“{item.text}”</span>{" "}
                              <span className="text-[10px] text-slate-400">({item.faculty})</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Formal Sign-Off Footer */}
            <footer className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>
                {preparingUnit} • {t(`ปีการศึกษา ${academicYear}`, `Academic Year ${academicYear}`)}
              </span>
              <span>
                {t("เอกสารสรุปผลวิจัยสถาบันสำหรับใช้ในการบริหารและประกันคุณภาพการศึกษา", "Official Institutional Research Summary for Executive & Academic Quality Review")}
              </span>
            </footer>
          </div>
        </article>
      )}
    </div>
  );
};
