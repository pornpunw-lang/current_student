/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  FACULTIES,
  DEFAULT_QUESTIONS,
  StudentResponse,
  getProgramsByFaculty,
} from "../types";

// Deterministic pseudo-random helper so sample report numbers are stable across renders
const seeded = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

const pickScore = (base: number, seed: number): number => {
  const r = seeded(seed);
  if (r < 0.14) return Math.max(1, Math.min(5, base - 1));
  if (r > 0.82) return Math.max(1, Math.min(5, base + 1));
  return Math.max(1, Math.min(5, base));
};

const SAMPLE_IMPROVE_OTHERS = [
  "อยากให้เพิ่มปลั๊กไฟและพื้นที่ Co-working Space ในอาคารเรียนรวมช่วงสอบ",
  "ต้องการให้ปรับปรุงความเสถียรของ Wi-Fi บริเวณชั้นบนของอาคารปฏิบัติการ",
  "อยากให้มีรอบรถรับส่งภายในวิทยาเขตถี่ขึ้นในช่วงเช้าและช่วงเย็น",
  "ควรเพิ่มชั่วโมงเปิดให้บริการห้องสมุดและห้องสตูดิโอในช่วงใกล้ส่งโปรเจกต์",
  "อยากให้ประกาศตารางสอบและเกรดเร็วขึ้นเพื่อวางแผนลงทะเบียนเทอมถัดไป",
];

const SAMPLE_COMPLAINTS = [
  "เครื่องปรับอากาศในห้องเรียนบางห้องเย็นไม่สม่ำเสมอและเสียงดัง",
  "ระบบลงทะเบียนเรียนมีอาการหน่วงในช่วงวันแรกของการเปิดลงทะเบียน",
  "จุดจอดรถจักรยานยนต์และทางเดินเชื่อมอาคารมีแสงสว่างไม่เพียงพอในช่วงค่ำ",
];

const SAMPLE_RECOMMEND_NO = [
  "ค่าบำรุงการศึกษาค่อนข้างสูงเมื่อเทียบกับสวัสดิการบางด้าน",
  "การจราจรและที่จอดรถช่วงเช้าค่อนข้างหนาแน่น",
];

const SAMPLE_ADHERE_NO = [
  "จำนวนคอมพิวเตอร์และอุปกรณ์เฉพาะทางบางห้องยังไม่เพียงพอต่อจำนวนนักศึกษา",
];

export const generateSampleReportResponses = (): StudentResponse[] => {
  const list: StudentResponse[] = [];
  let counter = 1;

  // Give each of the 14 faculties 3-5 responses using real programs from BU_PROGRAMS
  FACULTIES.forEach((fac, fIdx) => {
    const programs = getProgramsByFaculty(fac.id);
    const countForFac = fIdx % 3 === 0 ? 5 : fIdx % 2 === 0 ? 4 : 3;

    // Slight realistic faculty baseline variation (3.7 - 4.5)
    const facBase = fIdx % 4 === 0 ? 4 : fIdx % 3 === 0 ? 4 : 4;

    for (let i = 0; i < countForFac; i++) {
      const seed = (fIdx + 1) * 100 + i * 17;
      const prog = programs.length > 0 ? programs[i % programs.length].majorTh : "สาขาวิชาทั่วไป";

      const part1Ratings: { [qId: string]: number } = {};
      DEFAULT_QUESTIONS.forEach((q, qIdx) => {
        // Make facilities/Wi-Fi (q13) & parking/rest areas (q14) slightly lower to show realistic priority areas
        let itemBase = facBase;
        if (q.id === "q1" || q.id === "q2" || q.id === "q3_1") itemBase = 4 + (seeded(seed + qIdx) > 0.45 ? 1 : 0);
        if (q.id === "q13" || q.id === "q14") itemBase = 3 + (seeded(seed + qIdx) > 0.65 ? 1 : 0);
        part1Ratings[q.id] = pickScore(itemBase, seed + qIdx * 13);
      });

      const isRecommend = seeded(seed + 501) > 0.12 ? "Yes" : "No";
      const isAdhere = seeded(seed + 601) > 0.16 ? "Yes" : "No";
      const hasComplaint = seeded(seed + 701) > 0.78 ? "Yes" : "No";
      const isSatisfied = seeded(seed + 801) > 0.11 ? "Satisfied" : "Dissatisfied";

      list.push({
        id: `sample_${counter}`,
        studentEmail: `sample.student${counter}@bumail.net`,
        studentFacultyTh: fac.th,
        studentFacultyEn: fac.en,
        studentProgram: prog,
        part1Ratings,
        part2ReceivedInfo:
          i % 2 === 0
            ? ["info_1", "info_2", "info_3", "info_5"]
            : ["info_1", "info_3", "info_4"],
        part2Recommend: isRecommend,
        part2RecommendReasons:
          isRecommend === "Yes"
            ? i % 2 === 0
              ? ["rec_2", "rec_4", "rec_11", "rec_15"]
              : ["rec_1", "rec_5", "rec_7", "rec_12"]
            : [],
        part2RecommendNoReason:
          isRecommend === "No"
            ? SAMPLE_RECOMMEND_NO[counter % SAMPLE_RECOMMEND_NO.length]
            : "",
        part2Adhere: isAdhere,
        part2AdhereReasons:
          isAdhere === "Yes"
            ? i % 2 === 0
              ? ["adh_1", "adh_5", "adh_10", "adh_12"]
              : ["adh_2", "adh_6", "adh_15", "adh_20"]
            : [],
        part2AdhereNoReason:
          isAdhere === "No"
            ? SAMPLE_ADHERE_NO[counter % SAMPLE_ADHERE_NO.length]
            : "",
        part2ComplaintSubmitted: hasComplaint,
        part2ComplaintDetail:
          hasComplaint === "Yes"
            ? SAMPLE_COMPLAINTS[counter % SAMPLE_COMPLAINTS.length]
            : "",
        part2ComplaintSatisfaction:
          hasComplaint === "Yes" ? pickScore(4, seed + 710) : 0,
        part2ComplaintChannels:
          hasComplaint === "Yes" ? [i % 2 === 0 ? "chan_2" : "chan_3"] : [],
        part2LoveLoyaltyProud: pickScore(4, seed + 810),
        part2LoveLoyaltyCooperate: pickScore(4, seed + 820),
        part2LoveLoyaltySustain: pickScore(4, seed + 830),
        part2OverallSatisfactionStatus: isSatisfied,
        part2OverallSatisfactionLevel:
          isSatisfied === "Satisfied"
            ? seeded(seed + 850) > 0.45
              ? 5
              : 4
            : 2,
        part2ImproveSuggestions:
          i % 3 === 0
            ? ["imp_8", "imp_9", "imp_11"]
            : i % 3 === 1
            ? ["imp_2", "imp_5", "imp_12"]
            : ["imp_1", "imp_7", "imp_10"],
        part2ImproveSuggestionOther:
          i === 0 ? SAMPLE_IMPROVE_OTHERS[fIdx % SAMPLE_IMPROVE_OTHERS.length] : "",
        createdAt: new Date(2026, 10, 1 + (counter % 25)).toISOString(),
      });

      counter++;
    }
  });

  return list;
};
