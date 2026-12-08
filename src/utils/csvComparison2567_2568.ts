/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface RawComparisonRow {
  year: "2567" | "2568";
  scope: "หน่วยงาน" | "หลักสูตร";
  unit_code: string;
  unit_name: string;
  program_id: string;
  program_name: string;
  degree_level: string;
  measure_group: string;
  measure_code: string;
  measure_name: string;
  comparable_across_years: string;
  value: number | null;
  value_type: string;
  respondents: number | null;
  note: string;
}

export interface MetricPair {
  v67: number | null;
  v68: number | null;
  delta: number | null;
  comparableNote?: string;
}

export interface UnitComparisonSummary {
  unitCode: string;
  unitName: string;
  respondents67: number | null;
  respondents68: number | null;
  respondentsDeltaPct: number | null;
  population67: number | null;
  responseRate67: number | null;
  // 3 Comparable Dimensions
  edu: MetricPair;
  svc: MetricPair;
  fac: MetricPair;
  avg3: MetricPair; // Derived mean of the 3 comparable dimensions
  // 2567-only dimensions
  d67_2: number | null;
  d67_4: number | null;
  d67_5: number | null;
  d67_7: number | null;
  d67_ALL: number | null;
  // Other indicators
  complaintPct: MetricPair;
  complaintResolvedPct67: number | null;
  complaintHandlingSat: MetricPair;
  engagement: MetricPair;
  recommendPct68: number | null;
  // 2568 14 Sub-items
  items68: {
    code: string;
    name: string;
    value: number | null;
  }[];
  notes: string[];
}

export interface ProgramComparisonSummary {
  programId: string;
  programName: string;
  unitCode: string;
  unitName: string;
  degreeLevel: string;
  n67: number | null;
  n68: number | null;
  edu: MetricPair;
  svc: MetricPair;
  fac: MetricPair;
  avg3: MetricPair;
  recommendPct68: number | null;
  statusTag: "both" | "only67" | "new68";
  isDuplicateWithGrad: boolean;
  notes: string[];
}

export interface UniversityComparisonSummary {
  // Deduplicated counts (excluding host-faculty graduate duplicates already counted inside GRAD)
  dedupRespondents67: number;
  dedupRespondents68: number;
  dedupDeltaPct: number;
  duplicateGradCount67: number;
  duplicateGradCount68: number;
  rawUnitSum67: number;
  rawUnitSum68: number;
  // Respondent-weighted averages across non-overlapping records (all 15 units weighted carefully)
  weightedEdu: MetricPair;
  weightedSvc: MetricPair;
  weightedFac: MetricPair;
  weightedAvg3: MetricPair;
  // Unweighted mean across all 15 units (for reference)
  simpleAvg3_67: number;
  simpleAvg3_68: number;
  // Weighted other indicators
  weightedComplaintPct: MetricPair;
  weightedEngagement: MetricPair;
  weightedComplaintHandlingSat: MetricPair;
  weightedRecommendPct68: number;
  // 2568 weighted sub-items (I68_01 - I68_14)
  items68Weighted: {
    code: string;
    name: string;
    value: number;
  }[];
  totalProgramsBoth: number;
  totalProgramsNew68: number;
  totalProgramsOnly67: number;
  totalUniquePrograms: number;
}

export interface ComparativeDataset2567_2568 {
  rawRows: RawComparisonRow[];
  university: UniversityComparisonSummary;
  units: UnitComparisonSummary[];
  programs: ProgramComparisonSummary[];
}

export const ITEM_68_ORDER: { code: string; label: string; group: "EDU" | "SVC" | "FAC" }[] = [
  { code: "I68_01", label: "คุณภาพหลักสูตร", group: "EDU" },
  { code: "I68_02", label: "การจัดการเรียนการสอน", group: "EDU" },
  { code: "I68_03", label: "การให้คำแนะนำ/คำปรึกษาทางวิชาการ", group: "EDU" },
  { code: "I68_04", label: "การให้คำปรึกษาเรื่องการปรับตัว/การใช้ชีวิต", group: "SVC" },
  { code: "I68_05", label: "ข้อมูลการให้บริการของหน่วยงาน", group: "SVC" },
  { code: "I68_06", label: "การให้บริการของเจ้าหน้าที่ (บริการนักศึกษา)", group: "SVC" },
  { code: "I68_07", label: "ห้องเรียนและอุปกรณ์ในห้องเรียน", group: "FAC" },
  { code: "I68_08", label: "ห้องปฏิบัติการเพียงพอและปลอดภัย", group: "FAC" },
  { code: "I68_09", label: "อุปกรณ์ในห้องปฏิบัติการ", group: "FAC" },
  { code: "I68_10", label: "ห้องสมุด/E-book/สื่อการเรียนรู้", group: "FAC" },
  { code: "I68_11", label: "คอมพิวเตอร์เพียงพอและทันสมัย", group: "FAC" },
  { code: "I68_12", label: "อินเทอร์เน็ต/WIFI", group: "FAC" },
  { code: "I68_13", label: "สถานที่พักผ่อนและทำกิจกรรม", group: "FAC" },
  { code: "I68_14", label: "การให้บริการของเจ้าหน้าที่ (สิ่งอำนวยความสะดวก)", group: "FAC" },
];

const parseCsvLine = (line: string): string[] => {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
};

const toNum = (val: string | undefined): number | null => {
  if (!val || val.trim() === "") return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
};

const makePair = (
  v67: number | null,
  v68: number | null,
  comparableNote?: string
): MetricPair => ({
  v67,
  v68,
  delta: v67 !== null && v68 !== null ? Number((v68 - v67).toFixed(4)) : null,
  comparableNote,
});

const meanOf = (vals: (number | null)[]): number | null => {
  const valid = vals.filter((v): v is number => v !== null);
  if (valid.length === 0) return null;
  return Number((valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(4));
};

export const parseComparativeCsv = (csvText: string): ComparativeDataset2567_2568 => {
  const cleanText = csvText.replace(/^\uFEFF/, "");
  const lines = cleanText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error("CSV file contains no data rows.");
  }

  const headers = parseCsvLine(lines[0]);
  const colIdx: Record<string, number> = {};
  headers.forEach((h, i) => {
    colIdx[h] = i;
  });

  const rawRows: RawComparisonRow[] = lines.slice(1).map((line) => {
    const cells = parseCsvLine(line);
    const get = (col: string) => cells[colIdx[col]] ?? "";
    return {
      year: get("year") as "2567" | "2568",
      scope: get("scope") as "หน่วยงาน" | "หลักสูตร",
      unit_code: get("unit_code"),
      unit_name: get("unit_name"),
      program_id: get("program_id"),
      program_name: get("program_name"),
      degree_level: get("degree_level"),
      measure_group: get("measure_group"),
      measure_code: get("measure_code"),
      measure_name: get("measure_name"),
      comparable_across_years: get("comparable_across_years"),
      value: toNum(get("value")),
      value_type: get("value_type"),
      respondents: toNum(get("respondents")),
      note: get("note"),
    };
  });

  // 1. Build 15 Units Summary
  const unitRows = rawRows.filter((r) => r.scope === "หน่วยงาน");
  const unitCodes = Array.from(new Set(unitRows.map((r) => r.unit_code)));

  const units: UnitComparisonSummary[] = unitCodes.map((code) => {
    const rowsForUnit = unitRows.filter((r) => r.unit_code === code);
    const unitName = rowsForUnit[0]?.unit_name || code;

    const findVal = (year: "2567" | "2568", measureCode: string): number | null => {
      const row = rowsForUnit.find((r) => r.year === year && r.measure_code === measureCode);
      return row ? row.value : null;
    };

    const findComp = (year: "2567" | "2568", measureCode: string): string | undefined => {
      const row = rowsForUnit.find((r) => r.year === year && r.measure_code === measureCode);
      return row?.comparable_across_years || undefined;
    };

    const respondents67 = findVal("2567", "respondents");
    const respondents68 = findVal("2568", "respondents");
    const respondentsDeltaPct =
      respondents67 !== null && respondents67 > 0 && respondents68 !== null
        ? ((respondents68 - respondents67) / respondents67) * 100
        : null;

    const edu67 = findVal("2567", "D67_1");
    const edu68 = findVal("2568", "D68_EDU");
    const svc67 = findVal("2567", "D67_3");
    const svc68 = findVal("2568", "D68_SVC");
    const fac67 = findVal("2567", "D67_6");
    const fac68 = findVal("2568", "D68_FAC");

    const avg3_67 = meanOf([edu67, svc67, fac67]);
    const avg3_68 = meanOf([edu68, svc68, fac68]);

    const items68 = ITEM_68_ORDER.map((item) => ({
      code: item.code,
      name: item.label,
      value: findVal("2568", item.code),
    }));

    const noteSet = new Set<string>();
    rowsForUnit.forEach((r) => {
      if (r.note && r.note.trim()) noteSet.add(r.note.trim());
    });

    return {
      unitCode: code,
      unitName,
      respondents67,
      respondents68,
      respondentsDeltaPct,
      population67: findVal("2567", "population"),
      responseRate67: findVal("2567", "response_rate_pct"),
      edu: makePair(edu67, edu68, findComp("2567", "D67_1")),
      svc: makePair(svc67, svc68, findComp("2567", "D67_3")),
      fac: makePair(fac67, fac68, findComp("2567", "D67_6")),
      avg3: makePair(avg3_67, avg3_68, "ค่าเฉลี่ยจาก 3 ด้านที่เทียบได้ (EDU, SVC, FAC)"),
      d67_2: findVal("2567", "D67_2"),
      d67_4: findVal("2567", "D67_4"),
      d67_5: findVal("2567", "D67_5"),
      d67_7: findVal("2567", "D67_7"),
      d67_ALL: findVal("2567", "D67_ALL"),
      complaintPct: makePair(
        findVal("2567", "complaint_pct"),
        findVal("2568", "complaint_pct"),
        findComp("2567", "complaint_pct")
      ),
      complaintResolvedPct67: findVal("2567", "complaint_resolved_pct"),
      complaintHandlingSat: makePair(
        findVal("2567", "complaint_handling_sat"),
        findVal("2568", "complaint_handling_sat"),
        findComp("2568", "complaint_handling_sat") || findComp("2567", "complaint_handling_sat")
      ),
      engagement: makePair(
        findVal("2567", "engagement"),
        findVal("2568", "engagement"),
        findComp("2568", "engagement") || findComp("2567", "engagement")
      ),
      recommendPct68: findVal("2568", "recommend_pct"),
      items68,
      notes: Array.from(noteSet),
    };
  });

  // 2. Build Programs Summary
  // Note: program_id is unique per row group (e.g. AC-01, TI-76, GRAD-47),
  // wait: let's verify if program_id + unit_code key is safest.
  const progRows = rawRows.filter((r) => r.scope === "หลักสูตร");
  const progKeys = Array.from(new Set(progRows.map((r) => `${r.unit_code}::${r.program_id}`)));

  const programs: ProgramComparisonSummary[] = progKeys.map((key) => {
    const [unitCode, programId] = key.split("::");
    const rowsForProg = progRows.filter(
      (r) => r.unit_code === unitCode && r.program_id === programId
    );
    const first = rowsForProg[0];

    const findVal = (year: "2567" | "2568", measureCode: string): number | null => {
      const row = rowsForProg.find((r) => r.year === year && r.measure_code === measureCode);
      return row ? row.value : null;
    };

    const has67 = rowsForProg.some((r) => r.year === "2567");
    const has68 = rowsForProg.some((r) => r.year === "2568");
    const statusTag: "both" | "only67" | "new68" =
      has67 && has68 ? "both" : has68 ? "new68" : "only67";

    const noteSet = new Set<string>();
    rowsForProg.forEach((r) => {
      if (r.note && r.note.trim()) {
        r.note
          .split(";")
          .map((s) => s.trim())
          .filter(Boolean)
          .forEach((part) => noteSet.add(part));
      }
    });
    const notes = Array.from(noteSet);
    const isDuplicateWithGrad = notes.some((n) => n.includes("ซ้ำกับแถวบัณฑิตศึกษา"));

    return {
      programId,
      programName: first?.program_name || programId,
      unitCode,
      unitName: first?.unit_name || unitCode,
      degreeLevel: first?.degree_level || "",
      n67: findVal("2567", "n"),
      n68: findVal("2568", "n"),
      edu: makePair(findVal("2567", "EDU"), findVal("2568", "EDU")),
      svc: makePair(findVal("2567", "SVC"), findVal("2568", "SVC")),
      fac: makePair(findVal("2567", "FAC"), findVal("2568", "FAC")),
      avg3: makePair(findVal("2567", "AVG3"), findVal("2568", "AVG3")),
      recommendPct68: findVal("2568", "recommend_pct"),
      statusTag,
      isDuplicateWithGrad,
      notes,
    };
  });

  // 3. University-Wide Computations (Avoiding double-counting duplicate host-faculty graduate programs)
  const rawUnitSum67 = units.reduce((acc, u) => acc + (u.respondents67 ?? 0), 0);
  const rawUnitSum68 = units.reduce((acc, u) => acc + (u.respondents68 ?? 0), 0);

  const duplicateGradCount67 = programs
    .filter((p) => p.isDuplicateWithGrad)
    .reduce((acc, p) => acc + (p.n67 ?? 0), 0);
  const duplicateGradCount68 = programs
    .filter((p) => p.isDuplicateWithGrad)
    .reduce((acc, p) => acc + (p.n68 ?? 0), 0);

  // Deduplicated unique respondents = sum of non-duplicate program respondents
  const dedupPrograms = programs.filter((p) => !p.isDuplicateWithGrad);
  const dedupRespondents67 = dedupPrograms.reduce((acc, p) => acc + (p.n67 ?? 0), 0);
  const dedupRespondents68 = dedupPrograms.reduce((acc, p) => acc + (p.n68 ?? 0), 0);
  const dedupDeltaPct =
    dedupRespondents67 > 0
      ? ((dedupRespondents68 - dedupRespondents67) / dedupRespondents67) * 100
      : 0;

  // Weighted mean helper from non-duplicate programs for EDU, SVC, FAC, AVG3, recommend_pct
  const weightedProgMetric = (
    extractor: (p: ProgramComparisonSummary) => { val: number | null; weight: number | null }
  ): number | null => {
    let num = 0;
    let den = 0;
    dedupPrograms.forEach((p) => {
      const { val, weight } = extractor(p);
      if (val !== null && weight !== null && weight > 0) {
        num += val * weight;
        den += weight;
      }
    });
    return den > 0 ? Number((num / den).toFixed(4)) : null;
  };

  // Weighted mean helper from units (for unit-level indicators like engagement, complaint_pct, I68_xx)
  // For unit-level only indicators, subtract duplicate grad respondents from host unit weights or weight by respondents excluding duplicate count
  const dupByUnit67: Record<string, number> = {};
  const dupByUnit68: Record<string, number> = {};
  programs
    .filter((p) => p.isDuplicateWithGrad)
    .forEach((p) => {
      dupByUnit67[p.unitCode] = (dupByUnit67[p.unitCode] || 0) + (p.n67 ?? 0);
      dupByUnit68[p.unitCode] = (dupByUnit68[p.unitCode] || 0) + (p.n68 ?? 0);
    });

  const weightedUnitMetric = (
    year: "2567" | "2568",
    extractor: (u: UnitComparisonSummary) => number | null
  ): number | null => {
    let num = 0;
    let den = 0;
    units.forEach((u) => {
      const val = extractor(u);
      const rawResp = year === "2567" ? u.respondents67 : u.respondents68;
      const dupDed = year === "2567" ? dupByUnit67[u.unitCode] || 0 : dupByUnit68[u.unitCode] || 0;
      const netWeight = rawResp !== null ? Math.max(0, rawResp - dupDed) : 0;
      if (val !== null && netWeight > 0) {
        num += val * netWeight;
        den += netWeight;
      }
    });
    return den > 0 ? Number((num / den).toFixed(4)) : null;
  };

  const wEdu67 = weightedProgMetric((p) => ({ val: p.edu.v67, weight: p.n67 }));
  const wEdu68 = weightedProgMetric((p) => ({ val: p.edu.v68, weight: p.n68 }));
  const wSvc67 = weightedProgMetric((p) => ({ val: p.svc.v67, weight: p.n67 }));
  const wSvc68 = weightedProgMetric((p) => ({ val: p.svc.v68, weight: p.n68 }));
  const wFac67 = weightedProgMetric((p) => ({ val: p.fac.v67, weight: p.n67 }));
  const wFac68 = weightedProgMetric((p) => ({ val: p.fac.v68, weight: p.n68 }));
  const wAvg67 = weightedProgMetric((p) => ({ val: p.avg3.v67, weight: p.n67 }));
  const wAvg68 = weightedProgMetric((p) => ({ val: p.avg3.v68, weight: p.n68 }));

  const simpleAvg3_67 = meanOf(units.map((u) => u.avg3.v67)) ?? 0;
  const simpleAvg3_68 = meanOf(units.map((u) => u.avg3.v68)) ?? 0;

  const wComp67 = weightedUnitMetric("2567", (u) => u.complaintPct.v67);
  const wComp68 = weightedUnitMetric("2568", (u) => u.complaintPct.v68);
  const wEng67 = weightedUnitMetric("2567", (u) => u.engagement.v67);
  const wEng68 = weightedUnitMetric("2568", (u) => u.engagement.v68);

  // Complaint handling satisfaction unweighted mean across units that have complaints (base differs)
  const wCompSat67 = meanOf(units.map((u) => u.complaintHandlingSat.v67));
  const wCompSat68 = meanOf(units.map((u) => u.complaintHandlingSat.v68));

  const wRec68 = weightedUnitMetric("2568", (u) => u.recommendPct68) ?? 0;

  const items68Weighted = ITEM_68_ORDER.map((item, idx) => ({
    code: item.code,
    name: item.label,
    value: weightedUnitMetric("2568", (u) => u.items68[idx]?.value ?? null) ?? 0,
  }));

  return {
    rawRows,
    university: {
      dedupRespondents67,
      dedupRespondents68,
      dedupDeltaPct,
      duplicateGradCount67,
      duplicateGradCount68,
      rawUnitSum67,
      rawUnitSum68,
      weightedEdu: makePair(wEdu67, wEdu68),
      weightedSvc: makePair(wSvc67, wSvc68),
      weightedFac: makePair(wFac67, wFac68),
      weightedAvg3: makePair(wAvg67, wAvg68),
      simpleAvg3_67,
      simpleAvg3_68,
      weightedComplaintPct: makePair(wComp67, wComp68),
      weightedEngagement: makePair(wEng67, wEng68),
      weightedComplaintHandlingSat: makePair(wCompSat67, wCompSat68),
      weightedRecommendPct68: wRec68,
      items68Weighted,
      totalProgramsBoth: programs.filter((p) => p.statusTag === "both").length,
      totalProgramsNew68: programs.filter((p) => p.statusTag === "new68").length,
      totalProgramsOnly67: programs.filter((p) => p.statusTag === "only67").length,
      totalUniquePrograms: dedupPrograms.length,
    },
    units,
    programs,
  };
};
