/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { useLanguage } from "./LanguageContext";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  ShieldCheck,
  Lock,
  ArrowRight,
  BookOpen,
  X,
  Languages,
} from "lucide-react";

interface StudentWelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentEmail?: string;
  onEmailChange?: (email: string) => void;
  onOpenAdmin: () => void;
}

export const StudentWelcomeModal: React.FC<StudentWelcomeModalProps> = ({
  isOpen,
  onClose,
  onOpenAdmin,
}) => {
  const { lang, setLang, t } = useLanguage();

  if (!isOpen) return null;

  const handleStartSurvey = () => {
    onClose();
  };

  const partCards = [
    {
      num: 1,
      titleTh: "ข้อมูลทั่วไป",
      titleEn: "Demographics",
      descTh: "คณะและสาขาวิชาของนักศึกษา",
      descEn: "Faculty and Major",
      badgeClass: "bg-orange-100 text-orange-700 border-orange-200/80",
      cardClass: "bg-orange-50/40 border-orange-200/60 hover:border-orange-300",
    },
    {
      num: 2,
      titleTh: "การจัดการศึกษา & บริการนักศึกษา",
      titleEn: "Educational Management & Services",
      descTh: "ข้อที่ 1 - 7 (หลักสูตร, การสอน, อัตลักษณ์ ม.กรุงเทพ 3.1-3.4, การบริการ)",
      descEn: "Questions 1 - 7 (Curriculum, Teaching, Identity, Services)",
      badgeClass: "bg-indigo-100 text-indigo-700 border-indigo-200/80",
      cardClass: "bg-indigo-50/35 border-indigo-200/60 hover:border-indigo-300",
    },
    {
      num: 3,
      titleTh: "สิ่งอำนวยความสะดวก & สนับสนุน",
      titleEn: "Facilities & Infrastructure",
      descTh: "ข้อที่ 8 - 15 (ห้องเรียน, Lab, คอมพิวเตอร์, WiFi, บรรยากาศ)",
      descEn: "Questions 8 - 15 (Classrooms, Labs, WiFi, Facilities)",
      badgeClass: "bg-sky-100 text-sky-700 border-sky-200/80",
      cardClass: "bg-sky-50/35 border-sky-200/60 hover:border-sky-300",
    },
    {
      num: 4,
      titleTh: "การรับทราบข้อมูลข่าวสาร",
      titleEn: "Information & Communication",
      descTh: "ข้อที่ 16 - 18 (ช่องทางข่าวสาร, การบอกต่อ, สิ่งที่ประชาสัมพันธ์)",
      descEn: "Questions 16 - 18 (Info Channels, Recommend, Publicity)",
      badgeClass: "bg-amber-100 text-amber-800 border-amber-200/80",
      cardClass: "bg-amber-50/35 border-amber-200/60 hover:border-amber-300",
    },
    {
      num: 5,
      titleTh: "ความคิดเห็น ข้อร้องเรียน & ข้อเสนอแนะ",
      titleEn: "Complaints & Suggestions",
      descTh: "ข้อที่ 19 - 22 (ข้อร้องเรียน, ความผูกพัน, ความพึงพอใจภาพรวม, ข้อเสนอแนะพัฒนา)",
      descEn: "Questions 19 - 22 (Complaints, Loyalty, Overall Satisfaction, Improvement)",
      badgeClass: "bg-emerald-100 text-emerald-700 border-emerald-200/80",
      cardClass: "bg-emerald-50/35 border-emerald-200/60 hover:border-emerald-300 sm:col-span-2",
    },
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto bg-slate-950/65 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 16 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl shadow-slate-950/30 border border-slate-200/90 overflow-hidden my-auto"
        >
          {/* Header decorative banner */}
          <div className="relative bu-dark px-6 pt-6 pb-5 text-white overflow-hidden">
            {/* Ambient campus glow */}
            <div className="absolute -top-12 -right-8 w-52 h-52 bg-orange-500/25 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-12 -left-10 w-52 h-52 bg-indigo-500/25 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#ff5e1a] via-amber-400 to-indigo-500" />

            <div className="flex justify-between items-start relative z-10 gap-3">
              <div className="flex items-center gap-3.5">
                <div className="bg-white px-2.5 py-2 rounded-xl shadow-lg ring-2 ring-white/20 shrink-0 flex items-center justify-center">
                  <img
                    src="/assets/aistudio/Logo_BU_____2.5_x_______8_9ba7c524.jpg"
                    alt="Bangkok University Logo"
                    className="h-8 sm:h-9 w-auto object-contain"
                  />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white/10 text-orange-200 text-xs font-semibold tracking-wide border border-white/15">
                    <Sparkles className="w-3.5 h-3.5 text-orange-400" />
                    {t("ยินดีต้อนรับนักศึกษา มหาวิทยาลัยกรุงเทพ", "Welcome Bangkok University Students")}
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-white tracking-tight mt-1.5 leading-relaxed">
                    {t(
                      "แบบสอบถามความคิดเห็นของนักศึกษาที่มีต่อการจัดการศึกษา มหาวิทยาลัยกรุงเทพ",
                      "Student Perspectives on Education Management at Bangkok University"
                    )}
                  </h2>
                  <p className="text-xs sm:text-sm text-orange-300 font-semibold mt-0.5">
                    {t("ปีการศึกษา 2569 (Academic Year 2026)", "Academic Year 2026")}
                  </p>
                </div>
              </div>

              {/* Close & Language toggle */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setLang(lang === "th" ? "en" : "th")}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/12 hover:bg-white/20 border border-white/15 rounded-lg cursor-pointer transition-colors"
                >
                  <Languages className="w-3.5 h-3.5 text-orange-300" />
                  {lang === "th" ? "EN" : "TH"}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-lg bg-white/12 hover:bg-white/20 border border-white/15 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Modal Body */}
          <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto custom-scrollbar bg-white">
            {/* Welcome statement */}
            <div className="bg-gradient-to-br from-orange-50 via-amber-50/50 to-white border border-orange-200/80 rounded-2xl p-4 sm:p-5 space-y-2 shadow-xs">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm sm:text-base">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#ff5e1a] rotate-45 shrink-0" />
                {t(
                  "สวัสดีนักศึกษามหาวิทยาลัยกรุงเทพทุกท่าน",
                  "Warm Welcome to all Bangkok University Students"
                )}
              </div>
              <p className="text-[13px] sm:text-sm text-slate-700 leading-relaxed">
                {t(
                  "มหาวิทยาลัยกรุงเทพขอขอบพระคุณในความร่วมมือในการตอบแบบประเมินชุดนี้ ความคิดเห็นและข้อเสนอแนะอันมีค่าของท่านจะถูกนำไปใช้โดยตรงในการยกระดับและพัฒนาคุณภาพการเรียนการสอน การให้บริการ สิ่งสนับสนุนการเรียนรู้ และสิ่งอำนวยความสะดวกในทุกมิติ",
                  "Bangkok University appreciates your participation. Your constructive feedback will be used to continually elevate educational management, student support, facilities, and academic infrastructure."
                )}
              </p>
            </div>

            {/* 5 Parts Summary */}
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#ff5e1a]" />
                {t("โครงสร้างแบบประเมิน (ครอบคลุม 5 ส่วน)", "Survey Structure (5 Parts)")}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                {partCards.map((part) => (
                  <div
                    key={part.num}
                    className={`p-3.5 rounded-xl border flex items-start gap-3 transition-colors ${part.cardClass}`}
                  >
                    <span
                      className={`w-6 h-6 rounded-lg border font-bold flex items-center justify-center text-xs shrink-0 mt-0.5 ${part.badgeClass}`}
                    >
                      {part.num}
                    </span>
                    <div>
                      <p className="font-bold text-slate-900 text-[13px] sm:text-sm">
                        {t(part.titleTh, part.titleEn)}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {t(part.descTh, part.descEn)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Privacy & PDPA Guarantee */}
            <div className="p-4 bg-emerald-50/75 border border-emerald-200/80 rounded-2xl flex items-start gap-3 text-emerald-950 text-xs sm:text-[13px]">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4.5 h-4.5" />
              </div>
              <div>
                <p className="font-bold text-emerald-900">
                  {t("การรักษาความลับและความเป็นส่วนตัว (Confidentiality Guaranteed)", "Confidentiality Guaranteed")}
                </p>
                <p className="text-xs text-emerald-800 mt-0.5 leading-relaxed">
                  {t(
                    "การตอบแบบประเมินนี้ไม่มีผลกระทบต่อผลการเรียน ข้อมูลจะได้รับการประมวลผลเป็นภาพรวมเชิงสถิติเพื่อการประกันคุณภาพการศึกษาและการวิจัยสถาบันเท่านั้น",
                    "Responses will be analyzed anonymously in aggregate for institutional research and quality assurance without affecting academic records."
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Modal Footer / CTAs */}
          <div className="p-5 bg-slate-50 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
            {/* Dedicated Admin Portal Link */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAdmin();
              }}
              className="text-xs text-slate-600 hover:text-slate-900 font-semibold flex items-center gap-1.5 cursor-pointer transition-colors py-1.5 px-3 rounded-lg hover:bg-slate-200/70"
            >
              <Lock className="w-3.5 h-3.5 text-slate-500" />
              <span>{t("สำหรับผู้ดูแลระบบ (Admin Only)", "Admin Portal (Admin Only)")}</span>
            </button>

            {/* Start Survey CTA */}
            <button
              type="button"
              onClick={handleStartSurvey}
              className="w-full sm:w-auto px-6 py-3 bu-bg-primary hover:brightness-105 active:scale-98 text-white font-bold text-sm rounded-xl cursor-pointer transition-all shadow-md shadow-orange-500/25 hover:shadow-lg hover:shadow-orange-500/30 flex items-center justify-center gap-2"
            >
              <span>{t("เริ่มตอบแบบสอบถาม", "Start Survey Now")}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
