/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useLanguage } from "./LanguageContext";
import { FACULTIES, Question, StudentResponse, RECEIVED_INFO_OPTIONS, RECOMMEND_REASONS, ADHERE_REASONS, COMPLAINT_CHANNELS, IMPROVE_SUGGESTIONS, getProgramsByFaculty } from "../types";
import { submitResponse } from "../dbService";
import { motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Info,
  Save,
  LogOut,
  Languages,
  Lock,
  Sparkles,
  ShieldCheck,
  GraduationCap,
  ThumbsUp,
  ThumbsDown,
  Heart,
  Check,
} from "lucide-react";

interface QuestionnaireFormProps {
  questions: Question[];
  user?: any;
  onLogout?: () => void;
  onOpenAdmin?: () => void;
  onOpenWelcome?: () => void;
}

export const QuestionnaireForm: React.FC<QuestionnaireFormProps> = ({
  questions,
  user,
  onLogout,
  onOpenAdmin,
  onOpenWelcome,
}) => {
  const { lang, setLang, t } = useLanguage();
  const [step, setStep] = useState(1);
  const totalSteps = 5;

  // Form states matching StudentResponse schema
  const [faculty, setFaculty] = useState("");
  const [program, setProgram] = useState("");
  const [part1Ratings, setPart1Ratings] = useState<{ [questionId: string]: number }>({});
  
  // Part 2 states
  const [receivedInfo, setReceivedInfo] = useState<string[]>([]);
  const [receivedInfoOther, setReceivedInfoOther] = useState("");
  
  const [recommend, setRecommend] = useState(""); // "" | "Yes" | "No"
  const [recommendReasons, setRecommendReasons] = useState<string[]>([]);
  const [recommendNoReason, setRecommendNoReason] = useState("");

  const [adhere, setAdhere] = useState(""); // "" | "Yes" | "No"
  const [adhereReasons, setAdhereReasons] = useState<string[]>([]);
  const [adhereNoReason, setAdhereNoReason] = useState("");

  const [complaintSubmitted, setComplaintSubmitted] = useState(""); // "" | "Yes" | "No"
  const [complaintDetail, setComplaintDetail] = useState("");
  const [complaintSatisfaction, setComplaintSatisfaction] = useState(0);
  const [complaintChannels, setComplaintChannels] = useState<string[]>([]);
  const [complaintChannelOther, setComplaintChannelOther] = useState("");

  const [loveLoyaltyProud, setLoveLoyaltyProud] = useState(0);
  const [loveLoyaltyCooperate, setLoveLoyaltyCooperate] = useState(0);
  const [loveLoyaltySustain, setLoveLoyaltySustain] = useState(0);

  const [overallSatisfactionStatus, setOverallSatisfactionStatus] = useState<"Satisfied" | "Dissatisfied" | "">("");
  const [overallSatisfactionLevel, setOverallSatisfactionLevel] = useState<number>(0);

  const [improveSuggestions, setImproveSuggestions] = useState<string[]>([]);
  const [improveSuggestionOther, setImproveSuggestionOther] = useState("");

  // UI Flow State
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Validation before changing steps
  const validateStep = (nextStep: number): boolean => {
    setValidationError(null);
    if (nextStep > step) {
      if (step === 1) {
        if (!faculty) {
          setValidationError(t("กรุณาเลือกคณะ/วิทยาลัยของท่าน", "Please select your Faculty/School"));
          return false;
        }
        if (!program.trim()) {
          setValidationError(t("กรุณาเลือกสาขาวิชาของท่าน", "Please select your Program / Major"));
          return false;
        }
      }
      if (step === 2) {
        // Validate Part 1 ratings on Educational Management & Support Services (orders 1 - 7)
        const step2Qs = questions.filter(q => q.order <= 7);
        for (const q of step2Qs) {
          if (!part1Ratings[q.id]) {
            setValidationError(t(`กรุณาประเมินคำถามข้อที่ ${q.orderLabel || q.order}`, `Please rate question ${q.orderLabel || q.order}`));
            return false;
          }
        }
      }
      if (step === 3) {
        // Validate Facilities and Infrastructure (orders >= 8)
        const step3Qs = questions.filter(q => q.order >= 8);
        for (const q of step3Qs) {
          if (!part1Ratings[q.id]) {
            setValidationError(t(`กรุณาประเมินคำถามข้อที่ ${q.orderLabel || q.order}`, `Please rate question ${q.orderLabel || q.order}`));
            return false;
          }
        }
      }
      if (step === 4) {
        if (!recommend) {
          setValidationError(t("กรุณาเลือกว่าจะแนะนำเพื่อน/ญาติมาเรียนหรือไม่", "Please specify if you would suggest BU to others"));
          return false;
        }
        if (recommend === "Yes" && recommendReasons.length === 0) {
          setValidationError(t("กรุณาเลือกเหตุผลอย่างน้อย 1 ข้อที่ท่านแนะนำ", "Please select at least one recommendation reason"));
          return false;
        }
        if (recommend === "No" && !recommendNoReason.trim()) {
          setValidationError(t("กรุณาระบุรายละเอียดเหตุผลที่ไม่แนะนำ", "Please specify why you would not suggest BU"));
          return false;
        }
        if (!adhere) {
          setValidationError(t("กรุณาเลือกว่ามหาวิทยาลัยปฏิบัติตามที่ได้ประชาสัมพันธ์ไว้หรือไม่", "Please specify if BU adheres to publicized information"));
          return false;
        }
        if (adhere === "Yes" && adhereReasons.length === 0) {
          setValidationError(t("กรุณาเลือกเหตุผลอย่างน้อย 1 ข้อว่าสนับสนุนในสิ่งใด", "Please select at least one aspect where BU adheres"));
          return false;
        }
        if (adhere === "No" && !adhereNoReason.trim()) {
          setValidationError(t("กรุณาระบุข้อคิดเห็นที่ไม่สนับสนุน", "Please specify why BU does not adhere"));
          return false;
        }
      }
    }
    return true;
  };

  const nextStep = () => {
    if (validateStep(step + 1)) {
      setStep(prev => Math.min(prev + 1, totalSteps));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const prevStep = () => {
    setStep(prev => Math.max(prev - 1, 1));
    setValidationError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRatingChange = (qId: string, value: number) => {
    setPart1Ratings(prev => ({
      ...prev,
      [qId]: value
    }));
  };

  const handleCheckboxToggle = (list: string[], setList: (v: string[]) => void, id: string) => {
    if (list.includes(id)) {
      setList(list.filter(x => x !== id));
    } else {
      setList([...list, id]);
    }
  };

  // Submission handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(5)) return;

    // Validate complaints and suggestions inside step 5
    if (!complaintSubmitted) {
      setValidationError(t("กรุณาตอบคำถามข้อ 19.1 (เคย หรือ ไม่เคย)", "Please answer Question 19.1 (Yes or No)"));
      return;
    }
    if (complaintSubmitted === "Yes") {
      if (!complaintDetail.trim()) {
        setValidationError(t("กรุณาระบุข้อร้องเรียนในข้อ 19.1", "Please specify your complaint in Question 19.1"));
        return;
      }
      if (!complaintSatisfaction || complaintSatisfaction < 1 || complaintSatisfaction > 5) {
        setValidationError(t("กรุณาเลือกระดับความพึงพอใจต่อการจัดการข้อร้องเรียนในข้อ 19.2", "Please select your satisfaction level in Question 19.2"));
        return;
      }
      if (complaintChannels.length === 0) {
        setValidationError(t("กรุณาเลือกช่องทางร้องเรียนอย่างน้อย 1 ข้อในข้อ 19.3", "Please select at least one complaint channel in Question 19.3"));
        return;
      }
    }
    if (!loveLoyaltyProud || !loveLoyaltyCooperate || !loveLoyaltySustain) {
      setValidationError(t("กรุณาเลือกระดับความรักและผูกพันต่อมหาวิทยาลัยให้ครบทั้ง 3 ข้อย่อยในข้อที่ 20", "Please complete all 3 items in Question 20"));
      return;
    }
    if (!overallSatisfactionStatus) {
      setValidationError(t("กรุณาเลือกคำตอบข้อที่ 21 (มีความพึงพอใจ หรือ ไม่มีความพึงพอใจ)", "Please select an option in Question 21 (Satisfied or Dissatisfied)"));
      return;
    }
    if (!overallSatisfactionLevel || overallSatisfactionLevel < 1 || overallSatisfactionLevel > 5) {
      setValidationError(t("กรุณาเลือกระดับความพึงพอใจ/ไม่พึงพอใจ (ระดับ 1-5) ในข้อที่ 21", "Please select a level (1-5) in Question 21"));
      return;
    }
    if (improveSuggestions.length === 0) {
      setValidationError(t("กรุณาเลือกข้อเสนอแนะเพื่อพัฒนาอย่างน้อย 1 ข้อในข้อที่ 22", "Please select at least one improvement suggestion in Question 22"));
      return;
    }

    setSubmitting(true);
    setValidationError(null);

    const facultyObj = FACULTIES.find(f => f.id === faculty) || FACULTIES[0];
    const emailToRecord = user?.email || "student@bu.ac.th";

    const finalResponse: StudentResponse = {
      studentEmail: emailToRecord,
      studentFacultyTh: facultyObj.th,
      studentFacultyEn: facultyObj.en,
      studentProgram: program.trim(),
      part1Ratings,
      part2ReceivedInfo: receivedInfo,
      part2ReceivedInfoOther: receivedInfo.includes("info_6") ? receivedInfoOther : "",
      part2Recommend: recommend,
      part2RecommendReasons: recommend === "Yes" ? recommendReasons : [],
      part2RecommendNoReason: recommend === "No" ? recommendNoReason : "",
      part2Adhere: adhere,
      part2AdhereReasons: adhere === "Yes" ? adhereReasons : [],
      part2AdhereNoReason: adhere === "No" ? adhereNoReason : "",
      part2ComplaintSubmitted: complaintSubmitted,
      part2ComplaintDetail: complaintSubmitted === "Yes" ? complaintDetail.trim() : "",
      part2ComplaintSatisfaction: complaintSubmitted === "Yes" ? Number(complaintSatisfaction) : 0,
      part2ComplaintChannels: complaintSubmitted === "Yes" ? complaintChannels : [],
      part2ComplaintChannelOther: complaintSubmitted === "Yes" && complaintChannels.includes("chan_6") ? complaintChannelOther.trim() : "",
      part2LoveLoyaltyProud: Number(loveLoyaltyProud),
      part2LoveLoyaltyCooperate: Number(loveLoyaltyCooperate),
      part2LoveLoyaltySustain: Number(loveLoyaltySustain),
      part2OverallSatisfactionStatus: overallSatisfactionStatus,
      part2OverallSatisfactionLevel: Number(overallSatisfactionLevel),
      part2ImproveSuggestions: improveSuggestions,
      part2ImproveSuggestionOther: improveSuggestions.includes("imp_16") ? improveSuggestionOther : "",
      createdAt: null // Set under DB service dynamically via server timestamp
    };

    try {
      await submitResponse(finalResponse);
      setSubmitted(true);
    } catch (err: any) {
      setValidationError(t("เกิดปัญหาในการบันทึกข้อมูล กรุณาลองใหม่อีกครั้ง", "An error occurred while saving your data. Please retry."));
    } finally {
      setSubmitting(false);
    }
  };

  // Helper rating labels matching Thai standard
  const ratingLabels = [
    { value: 5, th: "มากที่สุด (Strongly Agree)", en: "Strongly Agree" },
    { value: 4, th: "มาก (Agree)", en: "Agree" },
    { value: 3, th: "ปานกลาง (Neutral)", en: "Neutral" },
    { value: 2, th: "น้อย (Disagree)", en: "Disagree" },
    { value: 1, th: "น้อยที่สุด (Strongly Disagree)", en: "Strongly Disagree" }
  ];

  if (submitted) {
    return (
      <div className="min-h-screen bu-canvas-bg flex flex-col justify-center items-center p-4 sm:p-6">
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="w-full max-w-lg bg-white p-8 sm:p-10 rounded-3xl shadow-2xl shadow-slate-900/10 border border-slate-200/80 text-center space-y-6 relative overflow-hidden"
        >
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#ff5e1a] via-amber-400 to-emerald-500" />
          <div className="inline-flex items-center justify-center w-20 h-20 bg-emerald-50 text-emerald-600 rounded-2xl border-2 border-emerald-200 shadow-sm">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <div className="space-y-2.5">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              {t("บันทึกข้อมูลเรียบร้อยแล้ว", "Thank You for Your Feedback!")}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed max-w-sm mx-auto">
              {t(
                "ทางมหาวิทยาลัยกรุงเทพใคร่ขอขอบคุณในความร่วมมือในการประเมินและเสนอแนะครั้งนี้ ข้อมูลของท่านจะถูกนำไปใช้ยกระดับและพัฒนาคุณภาพการศึกษาอย่างสูงสุด",
                "Your valuable perspective has been recorded. It will greatly contribute to the elevation and assurance of education quality at Bangkok University."
              )}
            </p>
          </div>

          <div className="p-4 bg-gradient-to-br from-emerald-50/70 to-slate-50 rounded-2xl border border-emerald-200/70 flex items-center justify-center gap-2.5 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              {t(
                "ข้อมูลถูกเก็บรักษาเป็นความลับตามมาตรฐาน PDPA",
                "Recorded anonymously under institutional PDPA standards"
              )}
            </span>
          </div>

          <div className="pt-2 flex flex-col gap-2.5">
            <button
              onClick={() => {
                setStep(1);
                setSubmitted(false);
                setFaculty("");
                setProgram("");
                setPart1Ratings({});
                setReceivedInfo([]);
                setReceivedInfoOther("");
                setRecommend("");
                setRecommendReasons([]);
                setRecommendNoReason("");
                setAdhere("");
                setAdhereReasons([]);
                setAdhereNoReason("");
                setComplaintSubmitted("");
                setComplaintDetail("");
                setComplaintSatisfaction(0);
                setComplaintChannels([]);
                setComplaintChannelOther("");
                setLoveLoyaltyProud(0);
                setLoveLoyaltyCooperate(0);
                setLoveLoyaltySustain(0);
                setOverallSatisfactionStatus("");
                setOverallSatisfactionLevel(0);
                setImproveSuggestions([]);
                setImproveSuggestionOther("");
              }}
              className="w-full py-3 px-4 bu-bg-primary hover:brightness-105 text-white font-bold text-xs sm:text-sm rounded-xl cursor-pointer transition shadow-md shadow-orange-500/20"
              id="renew-survey-btn"
            >
              {t("กรอกแบบสำรวจอื่นเพิ่มเติม (Submit another response)", "Submit another response")}
            </button>
            {onLogout && (
              <button
                onClick={onLogout}
                className="w-full py-2.5 px-4 border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold text-xs rounded-xl cursor-pointer transition flex items-center justify-center gap-1.5"
                id="finish-logout-btn"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t("ออกจากระบบและสิ้นสุด (Log out)", "Logout and Exit")}
              </button>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bu-canvas-bg overflow-hidden select-none font-sans">
      
      {/* Top Navigation Bar */}
      <nav className="bu-dark text-white px-4 sm:px-6 py-3 flex justify-between items-center shrink-0 z-20 shadow-lg relative">
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-[#ff5e1a] via-amber-400 to-indigo-500" />
        <div className="flex items-center gap-3 min-w-0">
          <div className="bg-white px-2.5 py-1.5 rounded-xl shadow-sm ring-1 ring-white/20 shrink-0 flex items-center justify-center">
            <img
              src="/assets/aistudio/Logo_BU_____2.5_x_______8_9ba7c524.jpg"
              alt="Bangkok University Logo"
              className="h-7 sm:h-8 w-auto object-contain"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-white leading-snug">
              {t(
                "แบบสอบถามความคิดเห็นของนักศึกษาที่มีต่อการจัดการศึกษา มหาวิทยาลัยกรุงเทพ",
                "Student Perspectives on Education Management at Bangkok University"
              )}
            </h1>
            <p className="text-xs sm:text-[13px] font-semibold text-orange-300 mt-0.5">
              {t("ปีการศึกษา 2569", "Academic Year 2026")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 text-xs sm:text-[13px] font-medium shrink-0">
          {/* Welcome Info trigger */}
          {onOpenWelcome && (
            <button
              type="button"
              onClick={onOpenWelcome}
              id="welcome-info-btn"
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/10 text-slate-100 hover:text-white rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              title={t("คำชี้แจงและข้อมูลแบบสอบถาม", "Survey Information")}
            >
              <Info className="w-4 h-4 text-orange-300" />
              <span className="hidden md:inline">{t("คำชี้แจง", "Instructions")}</span>
            </button>
          )}

          {/* Language Toggle */}
          <button
            type="button"
            onClick={() => setLang(lang === "th" ? "en" : "th")}
            id="lang-toggle-btn"
            className="flex items-center gap-1.5 px-3 py-1.5 font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/10 rounded-lg cursor-pointer transition-colors"
          >
            <Languages className="w-4 h-4 text-orange-300" />
            <span>{lang === "th" ? "EN" : "ไทย"}</span>
          </button>

          {/* Dedicated Admin Portal Button */}
          {onOpenAdmin && (
            <button 
              type="button"
              onClick={onOpenAdmin}
              id="admin-portal-nav-btn"
              className="px-3 py-1.5 bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/35 text-amber-200 hover:text-white font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              title={t("เข้าสู่ระบบเฉพาะผู้ดูแลระบบ (Admin Only)", "Admin Portal (Admin Only)")}
            >
              <Lock className="w-4 h-4 text-amber-300" />
              <span className="hidden sm:inline">{t("สำหรับผู้ดูแลระบบ", "Admin Portal")}</span>
            </button>
          )}

          {onLogout && (
            <button 
              type="button"
              onClick={onLogout}
              id="student-nav-logout"
              className="px-3 py-1.5 border border-white/20 rounded-lg hover:bg-white/10 transition-colors cursor-pointer text-xs font-semibold text-slate-200"
            >
              {t("รีเซ็ต", "Reset")}
            </button>
          )}
        </div>
      </nav>

      {/* Main Multi-Column Content Area */}
      <main className="flex-1 flex flex-col lg:flex-row p-4 sm:p-6 gap-5 overflow-y-auto lg:overflow-hidden max-w-[1440px] w-full mx-auto">
        
        {/* Left Column: Survey Context & Progress Checklist */}
        <aside className="w-full lg:w-[270px] xl:w-[290px] flex flex-col gap-4 shrink-0 justify-start">
          <div className="glass-panel rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between border-b border-slate-200/70 pb-3 mb-3.5">
              <h2 className="text-[15px] font-bold text-slate-900 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#ff5e1a] rotate-45" />
                {t("ขั้นตอนทำแบบประเมิน", "Survey Steps")}
              </h2>
              <span className="text-xs font-bold text-orange-600 bg-orange-50 border border-orange-200/70 px-2 py-0.5 rounded-md tabular-nums">
                {Math.round((step / totalSteps) * 100)}%
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {[
                {
                  num: 1,
                  title: t("ข้อมูลทั่วไป", "Demographics"),
                  sub: t("คณะและสาขาวิชา", "Faculty and Major"),
                },
                {
                  num: 2,
                  title: t("การจัดการศึกษาและบริการ", "Education & Services"),
                  sub: t("ข้อ 1 - 7 (หลักสูตร, การสอน, อัตลักษณ์)", "Q1 - Q7 (Curriculum, Teaching)"),
                },
                {
                  num: 3,
                  title: t("สิ่งอำนวยความสะดวก", "Facilities & Support"),
                  sub: t("ข้อ 8 - 15 (ห้องเรียน, Lab, WiFi)", "Q8 - Q15 (Campus & Tech)"),
                },
                {
                  num: 4,
                  title: t("การรับทราบข้อมูลและบอกต่อ", "Information & Advocacy"),
                  sub: t("ข้อ 16 - 18 (ข่าวสาร, การแนะนำ)", "Q16 - Q18 (Publicity & Referral)"),
                },
                {
                  num: 5,
                  title: t("ข้อร้องเรียนและข้อเสนอแนะ", "Feedback & Overall"),
                  sub: t("ข้อ 19 - 22 (ความผูกพัน, ภาพรวม)", "Q19 - Q22 (Loyalty & Overall)"),
                },
              ].map((item) => {
                const isDone = step > item.num;
                const isActive = step === item.num;
                return (
                  <div
                    key={item.num}
                    onClick={() => isDone && setStep(item.num)}
                    className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all ${
                      isActive
                        ? "bg-gradient-to-r from-orange-50 to-amber-50/50 border-orange-200 shadow-xs"
                        : isDone
                        ? "bg-emerald-50/40 border-emerald-200/60 hover:bg-emerald-50/80 cursor-pointer"
                        : "bg-slate-50/60 border-transparent text-slate-400"
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${
                        isDone
                          ? "bg-emerald-500 text-white shadow-xs"
                          : isActive
                          ? "bu-bg-primary text-white shadow-sm shadow-orange-500/25"
                          : "bg-slate-200/80 text-slate-500"
                      }`}
                    >
                      {isDone ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : item.num}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-[13px] font-bold truncate ${
                          isActive ? "text-slate-900" : isDone ? "text-emerald-950" : "text-slate-600"
                        }`}
                      >
                        {item.title}
                      </p>
                      <p
                        className={`text-xs truncate ${
                          isActive ? "text-orange-700 font-medium" : isDone ? "text-emerald-700" : "text-slate-400"
                        }`}
                      >
                        {item.sub}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-4 hidden lg:block mt-auto">
            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="text-xs text-slate-600 leading-relaxed">
                <span className="block font-bold mb-0.5 text-slate-800">
                  {t("PDPA & มาตรฐานการประกันคุณภาพ", "Confidentiality Standard")}
                </span>
                {t(
                  "ข้อมูลของนักศึกษาได้รับการคุ้มครองตามกฎหมาย PDPA และประมวลผลเป็นภาพรวมเพื่อพัฒนาคุณภาพการศึกษาเท่านั้น",
                  "Responses are analyzed in aggregate under institutional PDPA standards."
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Center: Questionnaire Content Dynamic Card */}
        <section className="flex-1 flex flex-col gap-4 overflow-hidden min-w-0">
          <div className="glass-panel rounded-2xl flex-1 flex flex-col overflow-hidden bg-white">
            
            {/* Upper Stage Header panel in center */}
            <div className="px-5 sm:px-6 pt-4 pb-3 border-b border-slate-200/80 bg-white shrink-0 space-y-3">
              <div className="flex justify-between items-center gap-3">
                <h3 className="font-bold text-slate-900 text-[15px] sm:text-base flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bu-bg-primary shrink-0" />
                  <span className="leading-snug">
                    {step === 1 && t("ข้อมูลทั่วไปของผู้เข้าร่วมประเมิน", "Student Demographics Info")}
                    {step === 2 && t("ส่วนที่ 2: การจัดการศึกษาและการบริการนักศึกษา", "Part 2: Education Management & Support")}
                    {step === 3 && t("ส่วนที่ 2: สิ่งอำนวยความสะดวกและสิ่งสนับสนุนการเรียนรู้", "Part 2: Facilities & Learning Infrastructure")}
                    {step === 4 && t("ส่วนที่ 3: ความคิดเห็นของนักศึกษาต่อมหาวิทยาลัยกรุงเทพ", "Part 3: Bangkok University Students' Comments")}
                    {step === 5 && t("ส่วนที่ 3: ข้อร้องเรียน ความผูกพัน และความพึงพอใจภาพรวม", "Part 3: Complaints, Loyalty & Overall Satisfaction")}
                  </span>
                </h3>
                <span className="text-xs text-slate-700 bg-slate-100 border border-slate-200/80 px-2.5 py-1 rounded-lg font-bold tracking-wide shrink-0 tabular-nums">
                  {t(`หน้า ${step} / ${totalSteps}`, `Step ${step} / ${totalSteps}`)}
                </span>
              </div>

              {/* Sleek Campus Progress Bar */}
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{ width: `${(step / totalSteps) * 100}%` }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="h-full bg-gradient-to-r from-[#ff5e1a] via-amber-500 to-indigo-500 rounded-full"
                />
              </div>
            </div>

            {/* Validation Alert Overlay inside layout */}
            {validationError && (
              <div className="bg-rose-50 border-b border-rose-200 px-5 py-3 flex items-start gap-2.5 text-rose-800 text-sm shrink-0 select-none">
                <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 flex-none" />
                <div className="font-semibold">{validationError}</div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 custom-scrollbar space-y-5 bg-slate-50/50">
                  
                  {/* STEP 1: Student Demographics */}
                  {step === 1 && (
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-5"
                    >
                      <div className="bg-gradient-to-r from-indigo-50/70 via-white to-orange-50/70 border border-slate-200/80 rounded-2xl p-4 sm:p-5">
                        <h3 className="text-base sm:text-lg font-bold text-slate-900">
                          {t("ส่วนที่ 1: ข้อมูลทั่วไปของประชากร", "Step 1: General Demographics")}
                        </h3>
                        <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                          {t(
                            "กรุณาเลือกคณะและสาขาวิชาที่ท่านกำลังศึกษาอยู่ เพื่อใช้สำหรับการวิเคราะห์และเทียบเคียงมาตรฐานคุณภาพการศึกษา",
                            "Please select your faculty and major for educational quality benchmarking."
                          )}
                        </p>
                      </div>

                      {/* Faculty selector */}
                      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-2.5">
                        <label className="text-sm sm:text-[15px] font-bold text-slate-900 flex items-center gap-2.5">
                          <span className="w-6 h-6 rounded-md bg-orange-50 text-[#ea580c] border border-orange-200/80 flex items-center justify-center text-xs font-bold shrink-0">
                            1
                          </span>
                          <span>{t("คณะที่สังกัด / สำนักวิชา (Faculty / School)", "Specify your Faculty / School")}</span>
                        </label>
                        <select
                          value={faculty}
                          onChange={(e) => {
                            const newFac = e.target.value;
                            setFaculty(newFac);
                            setProgram("");
                          }}
                          id="faculty-select"
                          className="w-full p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 focus:border-[#ff5e1a] focus:ring-3 focus:ring-orange-500/15 bg-slate-50/50 focus:bg-white text-sm text-slate-800 font-medium outline-none transition"
                        >
                          <option value="">-- {t("กรุณาเลือกคณะของคุณ", "Choose Faculty")} --</option>
                          {FACULTIES.map((fac) => (
                            <option key={fac.id} value={fac.id}>
                              {t(`${fac.th} (${fac.en})`, `${fac.en} (${fac.th})`)}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Program selector */}
                      {(() => {
                        const availablePrograms = getProgramsByFaculty(faculty);
                        const bachelorPrograms = availablePrograms.filter((p) => p.degreeLevel === "bachelor");
                        const masterPrograms = availablePrograms.filter((p) => p.degreeLevel === "master");
                        const doctoralPrograms = availablePrograms.filter((p) => p.degreeLevel === "doctoral");

                        return (
                          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-2.5">
                            <div className="flex flex-wrap justify-between items-center gap-2">
                              <label className="text-sm sm:text-[15px] font-bold text-slate-900 flex items-center gap-2.5">
                                <span className="w-6 h-6 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200/80 flex items-center justify-center text-xs font-bold shrink-0">
                                  2
                                </span>
                                <span>{t("สาขาวิชา (Program / Major)", "Specify your Program / Major")}</span>
                              </label>
                              {faculty && availablePrograms.length > 0 && (
                                <span className="text-xs text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-md font-semibold">
                                  {t(`พบ ${availablePrograms.length} สาขาวิชา`, `${availablePrograms.length} programs available`)}
                                </span>
                              )}
                            </div>

                            {faculty ? (
                              <select
                                value={program}
                                onChange={(e) => setProgram(e.target.value)}
                                id="program-select"
                                className="w-full p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 focus:border-[#ff5e1a] focus:ring-3 focus:ring-orange-500/15 bg-slate-50/50 focus:bg-white text-sm text-slate-800 font-medium outline-none transition"
                              >
                                <option value="">-- {t("กรุณาเลือกสาขาวิชาของคุณ", "Select your Program / Major")} --</option>

                                {bachelorPrograms.length > 0 && (
                                  <optgroup label={t("ระดับปริญญาตรี (Bachelor's Degree)", "Bachelor's Degree")}>
                                    {bachelorPrograms.map((p) => (
                                      <option key={p.id} value={p.majorTh}>
                                        {t(`${p.majorTh} (${p.majorEn})`, `${p.majorEn} (${p.majorTh})`)}
                                      </option>
                                    ))}
                                  </optgroup>
                                )}

                                {masterPrograms.length > 0 && (
                                  <optgroup label={t("ระดับปริญญาโท (Master's Degree)", "Master's Degree")}>
                                    {masterPrograms.map((p) => (
                                      <option key={p.id} value={p.majorTh}>
                                        {t(`${p.majorTh} (${p.majorEn})`, `${p.majorEn} (${p.majorTh})`)}
                                      </option>
                                    ))}
                                  </optgroup>
                                )}

                                {doctoralPrograms.length > 0 && (
                                  <optgroup label={t("ระดับปริญญาเอก (Doctoral Degree)", "Doctoral Degree")}>
                                    {doctoralPrograms.map((p) => (
                                      <option key={p.id} value={p.majorTh}>
                                        {t(`${p.majorTh} (${p.majorEn})`, `${p.majorEn} (${p.majorTh})`)}
                                      </option>
                                    ))}
                                  </optgroup>
                                )}
                              </select>
                            ) : (
                              <div className="w-full p-3.5 rounded-xl border border-dashed border-slate-200 bg-slate-50 text-slate-500 text-sm cursor-not-allowed flex items-center gap-2">
                                <GraduationCap className="w-4 h-4 text-slate-400 shrink-0" />
                                <span>{t("กรุณาเลือกคณะสังกัดด้านบนก่อน เพื่อแสดงรายชื่อสาขาวิชา", "Please choose your faculty above first")}</span>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </motion.div>
                  )}

          {/* STEP 2: Evaluation Dynamic Questions Part 1 (Q1 - Q7) */}
          {step === 2 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              <div className="bg-gradient-to-r from-orange-50/70 via-white to-indigo-50/60 border border-slate-200/80 rounded-2xl p-4 sm:p-5">
                <h3 className="text-[15px] sm:text-base font-bold text-slate-900 leading-relaxed">
                  {t(
                    "ส่วนที่ 2 : การประเมินความพึงพอใจต่อการจัดการศึกษา การบริการนักศึกษา และสิ่งอำนวยความสะดวกและสิ่งสนับสนุนการเรียนรู้",
                    "Evaluation of Satisfaction with Education Management"
                  )}
                </h3>
                <p className="text-[13px] sm:text-sm text-slate-600 mt-1">
                  {t(
                    "โปรดเลือกระดับความพึงพอใจ 1–5 (5 = มากที่สุด , 1 = น้อยที่สุด)",
                    "Select your satisfaction level from 1–5 (5 = Most Satisfied, 1 = Least Satisfied)"
                  )}
                </p>
              </div>

              <div className="space-y-4">
                {(() => {
                  const step2Questions = questions.filter((q) => q.order <= 7);
                  return step2Questions.map((q, idx) => {
                    const aspectLabel = t(q.aspectTh, q.aspectEn);
                    const prevQ = idx > 0 ? step2Questions[idx - 1] : null;
                    const showGroupTitle = Boolean(
                      q.groupTitleTh && (!prevQ || prevQ.groupTitleTh !== q.groupTitleTh)
                    );
                    const numberDisplay = q.orderLabel ? q.orderLabel : `${q.order}.`;

                    return (
                      <React.Fragment key={q.id}>
                        {showGroupTitle && (
                          <div className="p-4 sm:p-5 bg-gradient-to-r from-orange-50 via-amber-50/40 to-indigo-50/60 border border-orange-200/80 rounded-2xl space-y-1.5">
                            <div className="flex items-center gap-2.5">
                              <span className="w-7 h-7 rounded-lg bu-bg-primary text-white flex items-center justify-center shrink-0 shadow-xs">
                                <Sparkles className="w-4 h-4" />
                              </span>
                              <h4 className="text-sm sm:text-[15px] font-bold text-slate-900 leading-relaxed">
                                {t(q.groupTitleTh!, q.groupTitleEn || q.groupTitleTh!)}
                              </h4>
                            </div>
                            <p className="text-[13px] text-slate-600 pl-9 leading-relaxed">
                              {t(
                                "การส่งเสริมและพัฒนานักศึกษาตามอัตลักษณ์ของมหาวิทยาลัย 4 ข้อย่อย (ข้อ 3.1 - 3.4)",
                                "4 sub-aspects according to university identity (3.1 - 3.4)"
                              )}
                            </p>
                          </div>
                        )}

                        <div className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:border-orange-200 transition-colors space-y-3.5">
                          <div className="space-y-2">
                            <span className="inline-block px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-semibold rounded-md">
                              {aspectLabel}
                            </span>
                            <h4 className="text-sm sm:text-[15px] font-bold text-slate-900 leading-relaxed">
                              {numberDisplay} {t(q.textTh, q.textEn)}
                            </h4>
                            {q.descriptionTh && (
                              <p className="text-[13px] sm:text-sm text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200/60">
                                {t(q.descriptionTh, q.descriptionEn || "")}
                              </p>
                            )}
                          </div>

                          {/* 5-Level Radio Matrix */}
                          <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5 pt-1">
                            {[5, 4, 3, 2, 1].map((val) => {
                              const active = part1Ratings[q.id] === val;
                              return (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() => handleRatingChange(q.id, val)}
                                  id={`rating-${q.id}-${val}`}
                                  className={`py-2.5 px-1 flex flex-col items-center justify-center rounded-xl border text-center cursor-pointer transition-all ${
                                    active
                                      ? "bu-bg-primary border-[#ff5e1a] text-white shadow-md shadow-orange-500/20 font-bold ring-2 ring-orange-500/20"
                                      : "bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-orange-50/70 hover:border-orange-200 hover:text-orange-800"
                                  }`}
                                >
                                  <span className="font-bold text-base tabular-nums">{val}</span>
                                  <span
                                    className={`text-[11px] sm:text-xs font-medium mt-0.5 leading-tight ${
                                      active ? "text-orange-50" : "text-slate-600"
                                    }`}
                                  >
                                    {t(
                                      val === 5 ? "มากที่สุด" : val === 4 ? "มาก" : val === 3 ? "ปานกลาง" : val === 2 ? "น้อย" : "น้อยที่สุด",
                                      val === 5 ? "Strongly" : val === 4 ? "Agree" : val === 3 ? "Neutral" : val === 2 ? "Disagree" : "Weak"
                                    )}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  });
                })()}
              </div>
            </motion.div>
          )}

          {/* STEP 3: Evaluation Dynamic Questions Part 1 (Q8 - Q15) */}
          {step === 3 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div className="bg-gradient-to-r from-sky-50/70 via-white to-orange-50/60 border border-slate-200/80 rounded-2xl p-4 sm:p-5">
                <h3 className="text-[15px] sm:text-base font-bold text-slate-900">
                  {t(
                    "ด้านสิ่งอำนวยความสะดวกและสิ่งสนับสนุนการเรียนรู้ (ข้อ 8 - 15)",
                    "Facilities & Learning Infrastructure (Questions 8 - 15)"
                  )}
                </h3>
                <p className="text-[13px] sm:text-sm text-slate-600 mt-1">
                  {t(
                    "โปรดเลือกระดับความพึงพอใจ 1–5 (5 = มากที่สุด , 1 = น้อยที่สุด)",
                    "Select your satisfaction level from 1–5 (5 = Most Satisfied, 1 = Least Satisfied)"
                  )}
                </p>
              </div>

              <div className="space-y-4">
                {questions
                  .filter((q) => q.order >= 8)
                  .map((q) => {
                    const aspectLabel = t(q.aspectTh, q.aspectEn);
                    const numberDisplay = q.orderLabel ? q.orderLabel : `${q.order}.`;
                    return (
                      <div key={q.id} className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:border-orange-200 transition-colors space-y-3.5">
                        <div className="space-y-2">
                          <span className="inline-block px-2.5 py-1 bg-sky-50 text-sky-700 border border-sky-100 text-xs font-semibold rounded-md">
                            {aspectLabel}
                          </span>
                          <h4 className="text-sm sm:text-[15px] font-bold text-slate-900 leading-relaxed">
                            {numberDisplay} {t(q.textTh, q.textEn)}
                          </h4>
                          {q.descriptionTh && (
                            <p className="text-[13px] sm:text-sm text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200/60">
                              {t(q.descriptionTh, q.descriptionEn || "")}
                            </p>
                          )}
                        </div>

                        {/* Radio Grid */}
                        <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5 pt-1">
                          {[5, 4, 3, 2, 1].map((val) => {
                            const active = part1Ratings[q.id] === val;
                            return (
                              <button
                                key={val}
                                type="button"
                                onClick={() => handleRatingChange(q.id, val)}
                                id={`rating-${q.id}-${val}`}
                                className={`py-2.5 px-1 flex flex-col items-center justify-center rounded-xl border text-center cursor-pointer transition-all ${
                                  active
                                    ? "bu-bg-primary border-[#ff5e1a] text-white shadow-md shadow-orange-500/20 font-bold ring-2 ring-orange-500/20"
                                    : "bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-orange-50/70 hover:border-orange-200 hover:text-orange-800"
                                }`}
                              >
                                <span className="font-bold text-base tabular-nums">{val}</span>
                                <span
                                  className={`text-[11px] sm:text-xs font-medium mt-0.5 leading-tight ${
                                    active ? "text-orange-50" : "text-slate-600"
                                  }`}
                                >
                                  {t(
                                    val === 5 ? "มากที่สุด" : val === 4 ? "มาก" : val === 3 ? "ปานกลาง" : val === 2 ? "น้อย" : "น้อยที่สุด",
                                    val === 5 ? "Strongly" : val === 4 ? "Agree" : val === 3 ? "Neutral" : val === 2 ? "Disagree" : "Weak"
                                  )}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </motion.div>
          )}

          {/* STEP 4: Publicity & Recommendation (Q16, Q17, Q18) */}
          {step === 4 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              <div className="bg-gradient-to-r from-amber-50/70 via-white to-orange-50/60 border border-slate-200/80 rounded-2xl p-4 sm:p-5">
                <h3 className="text-[15px] sm:text-base font-bold text-slate-900">
                  {t("ส่วนที่ 3 : ความคิดเห็นของนักศึกษาต่อมหาวิทยาลัยกรุงเทพ", "Bangkok University Students' Comments")}
                </h3>
                <p className="text-[13px] sm:text-sm text-slate-600 mt-1">
                  {t("การรับทราบข้อมูลหลักสูตร การแนะนำต่อ และความสอดคล้องกับการประชาสัมพันธ์", "Curriculum communication, referral, and publicity adherence")}
                </p>
              </div>

              {/* Q16: Received Info multi-select */}
              <div className="p-4 sm:p-5 bg-white rounded-2xl space-y-3.5 border border-slate-200/80 shadow-xs">
                <label className="text-sm sm:text-[15px] font-bold text-slate-900 block leading-relaxed">
                  16. {t("นักศึกษารับทราบข้อมูลใดบ้างเมื่อเข้าศึกษาในหลักสูตร/สาขาวิชา (เลือกตอบได้มากกว่า 1 ข้อ)", "Which of the following information when enrolling did you receive? (Multi-select)")}
                </label>
                <div className="space-y-2.5 pt-1 text-[13px] sm:text-sm text-slate-700">
                  {RECEIVED_INFO_OPTIONS.map((opt) => {
                    const checked = receivedInfo.includes(opt.id);
                    return (
                      <label
                        key={opt.id}
                        className={`flex gap-3 items-start cursor-pointer p-3 rounded-xl border transition-colors select-none ${
                          checked
                            ? "bg-orange-50/70 border-orange-200 text-slate-900 font-medium"
                            : "bg-slate-50/60 border-slate-200/60 hover:bg-slate-50 hover:border-slate-300"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleCheckboxToggle(receivedInfo, setReceivedInfo, opt.id)}
                          id={`chk-${opt.id}`}
                          className="w-4 h-4 mt-1 cursor-pointer accent-[#ff5e1a]"
                        />
                        <span className="leading-relaxed">{t(opt.th, opt.en)}</span>
                      </label>
                    );
                  })}
                  
                  {/* Q16 - Others checkbox */}
                  <label
                    className={`flex gap-3 items-start cursor-pointer p-3 rounded-xl border transition-colors select-none ${
                      receivedInfo.includes("info_6")
                        ? "bg-orange-50/70 border-orange-200 text-slate-900 font-medium"
                        : "bg-slate-50/60 border-slate-200/60 hover:bg-slate-50 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={receivedInfo.includes("info_6")}
                      onChange={() => handleCheckboxToggle(receivedInfo, setReceivedInfo, "info_6")}
                      id="chk-info-other"
                      className="w-4 h-4 mt-1 cursor-pointer accent-[#ff5e1a]"
                    />
                    <span className="leading-relaxed">{t("อื่น ๆ (ระบุ / Specify)", "Others (Please Specify)")}</span>
                  </label>

                  {receivedInfo.includes("info_6") && (
                    <motion.input
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      type="text"
                      placeholder={t("โปรดระบุ...", "Please specify details...")}
                      value={receivedInfoOther}
                      onChange={(e) => setReceivedInfoOther(e.target.value)}
                      id="received-info-other-input"
                      className="w-full mt-2 p-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-[#ff5e1a] focus:ring-3 focus:ring-orange-500/15"
                    />
                  )}
                </div>
              </div>

              {/* Q17: Suggest To Friends */}
              <div className="p-4 sm:p-5 bg-white rounded-2xl space-y-4 border border-slate-200/80 shadow-xs">
                <label className="text-sm sm:text-[15px] font-bold text-slate-900 block leading-relaxed">
                  17. {t("ถ้านักศึกษามีญาติ/เพื่อน/น้อง ที่กำลังจะศึกษาต่อระดับปริญญาตรี นักศึกษาจะแนะนำให้มาสมัครเรียนที่มหาวิทยาลัยกรุงเทพหรือไม่", "Would you suggest relatives/siblings to enroll at Bangkok University?")}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => { setRecommend("Yes"); setRecommendNoReason(""); }}
                    id="recommend-yes-btn"
                    className={`p-3.5 text-sm font-bold border rounded-xl cursor-pointer flex items-center justify-center gap-2 transition-all ${
                      recommend === "Yes"
                        ? "bg-emerald-600 border-emerald-600 text-white shadow-md shadow-emerald-500/20"
                        : "bg-slate-50/70 border-slate-200 hover:bg-emerald-50/60 hover:border-emerald-200 text-slate-700"
                    }`}
                  >
                    <ThumbsUp className="w-4 h-4 shrink-0" />
                    <span>{t("แนะนำ (Yes, I would suggest)", "Yes, I would suggest")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setRecommend("No"); setRecommendReasons([]); }}
                    id="recommend-no-btn"
                    className={`p-3.5 text-sm font-bold border rounded-xl cursor-pointer flex items-center justify-center gap-2 transition-all ${
                      recommend === "No"
                        ? "bg-rose-600 border-rose-600 text-white shadow-md shadow-rose-500/20"
                        : "bg-slate-50/70 border-slate-200 hover:bg-rose-50/60 hover:border-rose-200 text-slate-700"
                    }`}
                  >
                    <ThumbsDown className="w-4 h-4 shrink-0" />
                    <span>{t("ไม่แนะนำ (No, I would not suggest)", "No, I would not suggest")}</span>
                  </button>
                </div>

                {/* Sub-fields for Q17 Yes */}
                {recommend === "Yes" && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-4 bg-emerald-50/40 border border-emerald-200/70 rounded-xl space-y-2.5"
                  >
                    <span className="text-[13px] font-bold text-emerald-800 block select-none">
                      {t("โปรดเลือกเหตุผล (เลือกได้มากกว่า 1 ข้อ):", "Choose reasons (You may select more than one option):")}
                    </span>
                    <div className="space-y-2 pt-1 text-[13px] sm:text-sm text-slate-700">
                      {RECOMMEND_REASONS.map((rec) => (
                        <label key={rec.id} className="flex gap-2.5 items-start cursor-pointer select-none p-2.5 rounded-lg bg-white/85 border border-emerald-100 hover:border-emerald-300 transition-colors">
                          <input
                            type="checkbox"
                            checked={recommendReasons.includes(rec.id)}
                            onChange={() => handleCheckboxToggle(recommendReasons, setRecommendReasons, rec.id)}
                            id={`chk-${rec.id}`}
                            className="w-4 h-4 mt-1 accent-emerald-600"
                          />
                          <span className="leading-relaxed">{t(rec.th, rec.en)}</span>
                        </label>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* Sub-fields for Q17 No */}
                {recommend === "No" && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="space-y-1.5 p-4 bg-rose-50/40 border border-rose-200/70 rounded-xl"
                  >
                    <label className="text-[13px] font-bold text-rose-800 block select-none">
                      {t("โปรดระบุรายละเอียด / เหตุผลที่ไม่แนะนำ:", "Please write reasons for non-recommendation:")}
                    </label>
                    <textarea
                      placeholder={t("กรอกเหตุผลที่ไม่แนะนำ...", "Describe non-recommend reasons...")}
                      rows={3}
                      value={recommendNoReason}
                      onChange={(e) => setRecommendNoReason(e.target.value)}
                      id="rec-no-reason-textarea"
                      className="w-full mt-1 p-3 bg-white border border-rose-200 text-sm rounded-xl focus:outline-none focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15"
                    />
                  </motion.div>
                )}
              </div>

              {/* Q18: University Publicity Adherence */}
              <div className="p-4 sm:p-5 bg-white rounded-2xl space-y-4 border border-slate-200/80 shadow-xs">
                <label className="text-sm sm:text-[15px] font-bold text-slate-900 block leading-relaxed">
                  18. {t("มหาวิทยาลัยปฏิบัติต่อนักศึกษาตามสิ่งที่เคยประชาสัมพันธ์/แจ้งไว้ก่อนเข้าเรียนหรือไม่ (เช่น หลักสูตร สิ่งอำนวยความสะดวก การบริการทางด้านการศึกษา ฯลฯ)", "Does the university adhere to what was previously publicized before enrollment (e.g. curriculum, amenities)?")}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => { setAdhere("Yes"); setAdhereNoReason(""); }}
                    id="adhere-yes-btn"
                    className={`p-3.5 text-sm font-bold border rounded-xl cursor-pointer flex items-center justify-center gap-2 transition-all ${
                      adhere === "Yes"
                        ? "bg-emerald-600 border-emerald-600 text-white shadow-md shadow-emerald-500/20"
                        : "bg-slate-50/70 border-slate-200 hover:bg-emerald-50/60 hover:border-emerald-200 text-slate-700"
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{t("ปฏิบัติ (Yes, completely)", "Yes, completely")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAdhere("No"); setAdhereReasons([]); }}
                    id="adhere-no-btn"
                    className={`p-3.5 text-sm font-bold border rounded-xl cursor-pointer flex items-center justify-center gap-2 transition-all ${
                      adhere === "No"
                        ? "bg-rose-600 border-rose-600 text-white shadow-md shadow-rose-500/20"
                        : "bg-slate-50/70 border-slate-200 hover:bg-rose-50/60 hover:border-rose-200 text-slate-700"
                    }`}
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{t("ไม่ปฏิบัติ (No, it does not)", "No, it does not")}</span>
                  </button>
                </div>

                {adhere === "Yes" && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-4 bg-emerald-50/40 border border-emerald-200/70 rounded-xl space-y-2.5 font-medium"
                  >
                    <span className="text-[13px] font-bold text-emerald-800 block select-none">
                      {t("โปรดเลือกด้านที่ท่านประทับใจ (เลือกได้มากกว่า 1 ข้อ):", "Select aspects met (select more than 1 option):")}
                    </span>
                    <div className="space-y-2 pt-1 text-[13px] sm:text-sm text-slate-700 select-none">
                      {ADHERE_REASONS.map((adh) => (
                        <label key={adh.id} className="flex gap-2.5 items-start cursor-pointer select-none p-2.5 rounded-lg bg-white/85 border border-emerald-100 hover:border-emerald-300 transition-colors">
                          <input
                            type="checkbox"
                            checked={adhereReasons.includes(adh.id)}
                            onChange={() => handleCheckboxToggle(adhereReasons, setAdhereReasons, adh.id)}
                            id={`chk-${adh.id}`}
                            className="w-4 h-4 mt-1 accent-emerald-600"
                          />
                          <span className="leading-relaxed">{t(adh.th, adh.en)}</span>
                        </label>
                      ))}
                    </div>
                  </motion.div>
                )}

                {adhere === "No" && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="space-y-1.5 p-4 bg-rose-50/40 border border-rose-200/70 rounded-xl"
                  >
                    <label className="text-[13px] font-bold text-rose-800 block select-none">
                      {t("โปรดระบุรายละเอียดสิ่งที่ไม่ตรงตามโฆษณา (Please specify gaps):", "Please specify details or mismatches with pre-publicity:")}
                    </label>
                    <textarea
                      placeholder={t("พิมพ์สิ่งที่ไม่ตรงตามประชาสัมพันธ์...", "Enter details on which publicity was not met...")}
                      rows={3}
                      value={adhereNoReason}
                      onChange={(e) => setAdhereNoReason(e.target.value)}
                      id="adh-no-reason-textarea"
                      className="w-full mt-1 p-3 bg-white border border-rose-200 text-sm rounded-xl focus:outline-none focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15"
                    />
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}

          {/* STEP 5: Complaints, Loyalty, Overall Satisfaction & Suggestions (Q19 - Q22) */}
          {step === 5 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              {/* Q19: Complaints System */}
              <div className="p-4 sm:p-5 bg-white rounded-2xl space-y-4 border border-slate-200/80 shadow-xs">
                <span className="text-sm sm:text-[15px] font-bold text-slate-900 block">
                  19. {t("ข้อเสนอแนะด้านข้อร้องเรียนต่าง ๆ (Suggestions Regarding Complaints)", "Feedback and Complaint channels")}
                </span>

                {/* 19.1 */}
                <div className="space-y-2.5">
                  <label className="text-[13px] sm:text-sm font-semibold text-slate-800 block leading-relaxed">
                    19.1 {t("นักศึกษาเคยแจ้งข้อร้องเรียนเพื่อแก้ไข/ปรับปรุงพัฒนามหาวิทยาลัยหรือไม่", "Have you ever submitted complaints to improve the university in any way?")}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setComplaintSubmitted("Yes")}
                      id="complaint-yes-btn"
                      className={`p-3.5 text-sm font-bold border rounded-xl cursor-pointer transition-all text-left sm:text-center ${
                        complaintSubmitted === "Yes"
                          ? "bu-bg-primary border-[#ff5e1a] text-white shadow-md shadow-orange-500/20"
                          : "bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-orange-50/60 hover:border-orange-200"
                      }`}
                    >
                      1. {t("เคย", "Yes")}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setComplaintSubmitted("No");
                        setComplaintDetail("");
                        setComplaintChannels([]);
                        setComplaintChannelOther("");
                      }}
                      id="complaint-no-btn"
                      className={`p-3.5 text-sm font-bold border rounded-xl cursor-pointer transition-all text-left sm:text-center ${
                        complaintSubmitted === "No"
                          ? "bg-slate-800 border-slate-800 text-white shadow-md shadow-slate-900/15"
                          : "bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      2. {t("ไม่เคย", "No")}
                    </button>
                  </div>

                  {complaintSubmitted === "Yes" && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="pt-2 space-y-1.5"
                    >
                      <label className="text-[13px] font-semibold text-slate-700 block">
                        {t("โปรดระบุข้อร้องเรียน ........................", "Please specify complaint details ........................")}
                      </label>
                      <textarea
                        rows={3}
                        placeholder={t("โปรดระบุข้อร้องเรียน...", "Please specify complaint details...")}
                        value={complaintDetail}
                        onChange={(e) => setComplaintDetail(e.target.value)}
                        id="complaint-detail-input"
                        className="w-full p-3 bg-slate-50/50 focus:bg-white border border-slate-200 text-sm rounded-xl focus:outline-none focus:border-[#ff5e1a] focus:ring-3 focus:ring-orange-500/15"
                      />
                    </motion.div>
                  )}
                </div>

                {/* 19.2 and 19.3 ONLY display if complaintSubmitted === "Yes" */}
                {complaintSubmitted === "Yes" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="space-y-4 pt-4 border-t border-slate-200/70"
                  >
                    {/* 19.2: Sat range */}
                    <div className="space-y-2">
                      <label className="text-[13px] sm:text-sm font-semibold text-slate-800 block leading-relaxed">
                        19.2 {t("นักศึกษามีความพึงพอใจต่อการจัดการข้อร้องเรียนของมหาวิทยาลัยอยู่ที่ระดับใด", "Your satisfaction level with university complaint handling:")}
                      </label>
                      <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5 select-none pt-1">
                        {[5, 4, 3, 2, 1].map((num) => {
                          const active = complaintSatisfaction === num;
                          return (
                            <button
                              key={num}
                              type="button"
                              onClick={() => setComplaintSatisfaction(num)}
                              id={`complaint-sat-${num}`}
                              className={`py-2.5 px-1 flex flex-col items-center justify-center rounded-xl border text-center cursor-pointer transition-all ${
                                active
                                  ? "bu-bg-primary border-[#ff5e1a] text-white shadow-md shadow-orange-500/20 font-bold"
                                  : "bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-orange-50/60 hover:border-orange-200"
                              }`}
                            >
                              <span className="font-bold text-base tabular-nums">{num}</span>
                              <span
                                className={`text-[11px] sm:text-xs font-medium mt-0.5 whitespace-nowrap ${
                                  active ? "text-orange-50" : "text-slate-600"
                                }`}
                              >
                                {t(
                                  num === 5 ? "มากที่สุด" : num === 4 ? "มาก" : num === 3 ? "ปานกลาง" : num === 2 ? "น้อย" : "น้อยที่สุด",
                                  num === 5 ? "Strongly" : num === 4 ? "Agree" : num === 3 ? "Neutral" : num === 2 ? "Disagree" : "Weak"
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {complaintSatisfaction > 0 && (
                        <div className="text-xs text-slate-600 font-medium">
                          ({complaintSatisfaction} / 5) — {t(
                            complaintSatisfaction === 5 ? "มากที่สุด" : complaintSatisfaction === 4 ? "มาก" : complaintSatisfaction === 3 ? "ปานกลาง" : complaintSatisfaction === 2 ? "น้อย" : "น้อยที่สุด",
                            complaintSatisfaction === 5 ? "Most Satisfied" : complaintSatisfaction === 4 ? "Very" : complaintSatisfaction === 3 ? "Moderate" : complaintSatisfaction === 2 ? "Low" : "Least"
                          )}
                        </div>
                      )}
                    </div>

                    {/* 19.3: Channels Checklist */}
                    <div className="space-y-2.5 select-none">
                      <label className="text-[13px] sm:text-sm font-semibold text-slate-800 block leading-relaxed">
                        19.3 {t("ช่องทางในการร้องเรียน (ระบุได้มากกว่า 1 ข้อ)", "Channels for submitting your complaints (You may select more than 1 options):")}
                      </label>
                      <div className="space-y-2 text-[13px] sm:text-sm pt-1 select-none text-slate-700">
                        {COMPLAINT_CHANNELS.map((ch) => {
                          const checked = complaintChannels.includes(ch.id);
                          return (
                            <label
                              key={ch.id}
                              className={`flex gap-2.5 items-start cursor-pointer select-none p-2.5 rounded-xl border transition-colors ${
                                checked
                                  ? "bg-orange-50/70 border-orange-200 text-slate-900 font-medium"
                                  : "bg-slate-50/60 border-slate-200/70 hover:bg-slate-50"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleCheckboxToggle(complaintChannels, setComplaintChannels, ch.id)}
                                id={`chk-${ch.id}`}
                                className="w-4 h-4 mt-1 accent-[#ff5e1a]"
                              />
                              <span className="leading-relaxed">{t(ch.th, ch.en)}</span>
                            </label>
                          );
                        })}

                        <label
                          className={`flex gap-2.5 items-start cursor-pointer select-none p-2.5 rounded-xl border transition-colors ${
                            complaintChannels.includes("chan_6")
                              ? "bg-orange-50/70 border-orange-200 text-slate-900 font-medium"
                              : "bg-slate-50/60 border-slate-200/70 hover:bg-slate-50"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={complaintChannels.includes("chan_6")}
                            onChange={() => handleCheckboxToggle(complaintChannels, setComplaintChannels, "chan_6")}
                            id="chk-chan-other"
                            className="w-4 h-4 mt-1 accent-[#ff5e1a]"
                          />
                          <span className="leading-relaxed">{t("อื่น ๆ (ระบุ)", "Others (Please Specify)")}</span>
                        </label>

                        {complaintChannels.includes("chan_6") && (
                          <motion.input
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            type="text"
                            placeholder={t("โปรดระบุช่องทางอื่น...", "Please specify other channels...")}
                            value={complaintChannelOther}
                            onChange={(e) => setComplaintChannelOther(e.target.value)}
                            id="complaint-channel-other-input"
                            className="w-full mt-1.5 p-3 bg-white border border-slate-200 text-sm rounded-xl focus:outline-none focus:border-[#ff5e1a] focus:ring-3 focus:ring-orange-500/15"
                          />
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Q20: Love & Loyalty block */}
              <div className="p-4 sm:p-5 bg-white rounded-2xl space-y-4 border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-rose-50 border border-rose-200/80 text-rose-500 flex items-center justify-center shrink-0">
                    <Heart className="w-4 h-4" />
                  </span>
                  <span className="text-sm sm:text-[15px] font-bold text-slate-900 block leading-relaxed">
                    20. {t("นักศึกษามีความรักและผูกพันต่อมหาวิทยาลัยกรุงเทพอยู่ที่ระดับใด", "To what extent do you have love and loyalty towards BU?")}
                  </span>
                </div>

                <div className="space-y-3.5">
                  {[
                    {
                      num: 1,
                      th: "ท่านภูมิใจที่เป็นนักศึกษาของมหาวิทยาลัยกรุงเทพ",
                      en: "I am proud to be a Bangkok University student.",
                      value: loveLoyaltyProud,
                      setter: setLoveLoyaltyProud,
                      idPrefix: "love-proud",
                    },
                    {
                      num: 2,
                      th: "ท่านยินดีให้ความร่วมมือกับมหาวิทยาลัยเมื่อมีกิจกรรม",
                      en: "I am willing to cooperate with the university in activities.",
                      value: loveLoyaltyCooperate,
                      setter: setLoveLoyaltyCooperate,
                      idPrefix: "love-coop",
                    },
                    {
                      num: 3,
                      th: "ท่านจะรักษาและสร้างชื่อเสียงให้กับมหาวิทยาลัย",
                      en: "I will help maintain and enhance the university's reputation.",
                      value: loveLoyaltySustain,
                      setter: setLoveLoyaltySustain,
                      idPrefix: "love-sustain",
                    },
                  ].map((loyalty) => (
                    <div key={loyalty.num} className="space-y-2.5 bg-slate-50/70 p-3.5 sm:p-4 rounded-xl border border-slate-200/70">
                      <p className="text-[13px] sm:text-sm font-bold text-slate-800 leading-relaxed">
                        {loyalty.num}. {t(loyalty.th, loyalty.en)}
                      </p>
                      <div className="grid grid-cols-5 gap-1.5 sm:gap-2 select-none">
                        {[5, 4, 3, 2, 1].map((val) => {
                          const active = loyalty.value === val;
                          return (
                            <button
                              key={val}
                              type="button"
                              onClick={() => loyalty.setter(val)}
                              id={`${loyalty.idPrefix}-${val}`}
                              className={`py-2.5 px-1 flex flex-col items-center justify-center rounded-xl border text-center cursor-pointer transition-all ${
                                active
                                  ? "bu-bg-primary border-[#ff5e1a] text-white shadow-md shadow-orange-500/20 font-bold"
                                  : "bg-white border-slate-200 text-slate-700 hover:bg-orange-50/70 hover:border-orange-200"
                              }`}
                            >
                              <span className="font-bold text-base tabular-nums">{val}</span>
                              <span
                                className={`text-[11px] sm:text-xs font-medium mt-0.5 whitespace-nowrap ${
                                  active ? "text-orange-50" : "text-slate-600"
                                }`}
                              >
                                {t(
                                  val === 5 ? "มากที่สุด" : val === 4 ? "มาก" : val === 3 ? "ปานกลาง" : val === 2 ? "น้อย" : "น้อยที่สุด",
                                  val === 5 ? "Strongly" : val === 4 ? "Agree" : val === 3 ? "Neutral" : val === 2 ? "Disagree" : "Weak"
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Q21: Overall Satisfaction with BU Educational Management */}
              <div className="p-4 sm:p-5 bg-white rounded-2xl space-y-4 border border-slate-200/80 shadow-xs">
                <span className="text-sm sm:text-[15px] font-bold text-slate-900 block leading-relaxed">
                  21. {t(
                    "นักศึกษามีความพึงพอใจต่อการจัดการศึกษาในภาพรวมของมหาวิทยาลัยกรุงเทพอยู่ในระดับใด (ให้เลือกตอบอย่างใดอย่างหนึ่ง)",
                    "Overall, how satisfied are you with the quality of education at Bangkok University? (Please select only one)"
                  )}
                </span>

                <div className="space-y-3.5">
                  {/* Option 1: Satisfied */}
                  <div
                    className={`p-4 rounded-2xl border transition-all ${
                      overallSatisfactionStatus === "Satisfied"
                        ? "bg-emerald-50/55 border-emerald-400 shadow-xs"
                        : "bg-slate-50/60 border-slate-200 hover:border-emerald-200"
                    }`}
                  >
                    <button
                      type="button"
                      id="overall-sat-option-1"
                      onClick={() => {
                        if (overallSatisfactionStatus !== "Satisfied") {
                          setOverallSatisfactionStatus("Satisfied");
                          setOverallSatisfactionLevel(0);
                        }
                      }}
                      className="w-full flex items-center gap-2.5 text-left cursor-pointer"
                    >
                      <span
                        className={`w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          overallSatisfactionStatus === "Satisfied"
                            ? "border-emerald-600 bg-emerald-600"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {overallSatisfactionStatus === "Satisfied" && (
                          <span className="w-1.5 h-1.5 rounded-full bg-white" />
                        )}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        1. {t("มีความพึงพอใจ", "Satisfied")}
                      </span>
                    </button>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-3 select-none">
                      {[
                        { num: 1, val: 5, th: "มากที่สุด", en: "Most satisfied" },
                        { num: 2, val: 4, th: "มาก", en: "Very Satisfied" },
                        { num: 3, val: 3, th: "ปานกลาง", en: "Moderately Satisfied" },
                        { num: 4, val: 2, th: "น้อย", en: "Satisfied" },
                        { num: 5, val: 1, th: "น้อยที่สุด", en: "Least Satisfied" },
                      ].map((item) => {
                        const isSelected =
                          overallSatisfactionStatus === "Satisfied" &&
                          overallSatisfactionLevel === item.val;
                        return (
                          <button
                            key={item.val}
                            type="button"
                            id={`overall-sat-yes-${item.val}`}
                            onClick={() => {
                              setOverallSatisfactionStatus("Satisfied");
                              setOverallSatisfactionLevel(item.val);
                            }}
                            className={`py-2.5 px-2 flex flex-col items-center justify-center rounded-xl border text-center cursor-pointer transition-all ${
                              isSelected
                                ? "bg-emerald-600 border-emerald-600 text-white shadow-md shadow-emerald-500/20 font-bold"
                                : overallSatisfactionStatus === "Dissatisfied"
                                ? "bg-white/60 border-slate-200 text-slate-400 hover:bg-white hover:text-slate-700"
                                : "bg-white border-slate-200 text-slate-800 hover:bg-emerald-50 hover:border-emerald-200"
                            }`}
                          >
                            <span className="text-xs font-bold leading-snug">
                              {item.num}. {t(item.th, item.en)}
                            </span>
                            <span
                              className={`text-[11px] mt-0.5 ${
                                isSelected ? "text-emerald-100" : "text-slate-500"
                              }`}
                            >
                              {t(`(ระดับ ${item.val})`, `(level ${item.val})`)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Option 2: Dissatisfied */}
                  <div
                    className={`p-4 rounded-2xl border transition-all ${
                      overallSatisfactionStatus === "Dissatisfied"
                        ? "bg-rose-50/55 border-rose-400 shadow-xs"
                        : "bg-slate-50/60 border-slate-200 hover:border-rose-200"
                    }`}
                  >
                    <button
                      type="button"
                      id="overall-sat-option-2"
                      onClick={() => {
                        if (overallSatisfactionStatus !== "Dissatisfied") {
                          setOverallSatisfactionStatus("Dissatisfied");
                          setOverallSatisfactionLevel(0);
                        }
                      }}
                      className="w-full flex items-center gap-2.5 text-left cursor-pointer"
                    >
                      <span
                        className={`w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          overallSatisfactionStatus === "Dissatisfied"
                            ? "border-rose-600 bg-rose-600"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {overallSatisfactionStatus === "Dissatisfied" && (
                          <span className="w-1.5 h-1.5 rounded-full bg-white" />
                        )}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        2. {t("ไม่มีความพึงพอใจ", "Dissatisfied")}
                      </span>
                    </button>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-3 select-none">
                      {[
                        { num: 1, val: 5, th: "มากที่สุด", en: "Extremely dissatisfied" },
                        { num: 2, val: 4, th: "มาก", en: "Very dissatisfied" },
                        { num: 3, val: 3, th: "ปานกลาง", en: "Moderately dissatisfied" },
                        { num: 4, val: 2, th: "น้อย", en: "Slightly dissatisfied" },
                        { num: 5, val: 1, th: "น้อยที่สุด", en: "Not at all dissatisfied" },
                      ].map((item) => {
                        const isSelected =
                          overallSatisfactionStatus === "Dissatisfied" &&
                          overallSatisfactionLevel === item.val;
                        return (
                          <button
                            key={item.val}
                            type="button"
                            id={`overall-sat-no-${item.val}`}
                            onClick={() => {
                              setOverallSatisfactionStatus("Dissatisfied");
                              setOverallSatisfactionLevel(item.val);
                            }}
                            className={`py-2.5 px-2 flex flex-col items-center justify-center rounded-xl border text-center cursor-pointer transition-all ${
                              isSelected
                                ? "bg-rose-600 border-rose-600 text-white shadow-md shadow-rose-500/20 font-bold"
                                : overallSatisfactionStatus === "Satisfied"
                                ? "bg-white/60 border-slate-200 text-slate-400 hover:bg-white hover:text-slate-700"
                                : "bg-white border-slate-200 text-slate-800 hover:bg-rose-50 hover:border-rose-200"
                            }`}
                          >
                            <span className="text-xs font-bold leading-snug">
                              {item.num}. {t(item.th, item.en)}
                            </span>
                            <span
                              className={`text-[11px] mt-0.5 ${
                                isSelected ? "text-rose-100" : "text-slate-500"
                              }`}
                            >
                              {t(`(ระดับ ${item.val})`, `(level ${item.val})`)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Q22: Suggestions for university improvement */}
              <div className="p-4 sm:p-5 bg-white rounded-2xl space-y-3.5 border border-slate-200/80 shadow-xs">
                <label className="text-sm sm:text-[15px] font-bold text-slate-900 block leading-relaxed">
                  22. {t("ข้อเสนอแนะเพื่อการพัฒนามหาวิทยาลัยให้ดีขึ้น (เลือกตอบได้มากกว่า 1 ข้อ)", "Suggestions for University Improvement (You may select more than one option):")}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[13px] sm:text-sm pt-1 select-none text-slate-700">
                  {IMPROVE_SUGGESTIONS.map((imp) => {
                    const checked = improveSuggestions.includes(imp.id);
                    return (
                      <label
                        key={imp.id}
                        className={`flex gap-2.5 items-start cursor-pointer select-none p-3 rounded-xl border transition-colors ${
                          checked
                            ? "bg-orange-50/70 border-orange-200 text-slate-900 font-medium"
                            : "bg-slate-50/60 border-slate-200/70 hover:bg-slate-50 hover:border-slate-300"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleCheckboxToggle(improveSuggestions, setImproveSuggestions, imp.id)}
                          id={`chk-${imp.id}`}
                          className="w-4 h-4 mt-1 accent-[#ff5e1a]"
                        />
                        <span className="leading-relaxed">{t(imp.th, imp.en)}</span>
                      </label>
                    );
                  })}

                  <label
                    className={`flex gap-2.5 items-start cursor-pointer select-none p-3 rounded-xl border transition-colors sm:col-span-2 ${
                      improveSuggestions.includes("imp_16")
                        ? "bg-orange-50/70 border-orange-200 text-slate-900 font-medium"
                        : "bg-slate-50/60 border-slate-200/70 hover:bg-slate-50 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={improveSuggestions.includes("imp_16")}
                      onChange={() => handleCheckboxToggle(improveSuggestions, setImproveSuggestions, "imp_16")}
                      id="chk-imp-other"
                      className="w-4 h-4 mt-1 accent-[#ff5e1a]"
                    />
                    <span className="leading-relaxed">{t("อื่น ๆ (ระบุ / Specify)", "Others (Please Specify)")}</span>
                  </label>

                  {improveSuggestions.includes("imp_16") && (
                    <motion.input
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      type="text"
                      placeholder={t("โปรดระบุข้อเสนอแนะเพิ่มเติม...", "Please state specify suggestions...")}
                      value={improveSuggestionOther}
                      onChange={(e) => setImproveSuggestionOther(e.target.value)}
                      id="improve-suggestion-other-input"
                      className="w-full sm:col-span-2 mt-1 p-3 bg-white border border-slate-200 text-sm rounded-xl focus:outline-none focus:border-[#ff5e1a] focus:ring-3 focus:ring-orange-500/15"
                    />
                  )}
                </div>
              </div>
            </motion.div>
          )}

              </div>

              {/* Bottom Dynamic Wizard Navigation Panel */}
              <div className="px-5 py-4 border-t border-slate-200/80 flex items-center justify-between bg-white shrink-0 select-none">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={prevStep}
                    id="wizard-prev-btn"
                    className="flex items-center gap-1.5 py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-sm cursor-pointer transition select-none"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    {t("ย้อนกลับ", "Back")}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onLogout}
                    id="student-exit-btn"
                    className="flex items-center gap-1.5 py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-slate-600 font-semibold text-sm cursor-pointer transition select-none"
                  >
                    <LogOut className="w-4 h-4" />
                    {t("ออกจากระบบ", "Exit")}
                  </button>
                )}

                {step < totalSteps ? (
                  <button
                    type="button"
                    onClick={nextStep}
                    id="wizard-next-btn"
                    className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bu-dark hover:brightness-110 text-white font-bold text-sm cursor-pointer transition shadow-md shadow-slate-900/15 select-none"
                  >
                    {t("ขั้นตอนถัดไป", "Next")}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    id="wizard-submit-btn"
                    className="flex items-center gap-2 py-2.5 px-6 rounded-xl bu-bg-primary hover:brightness-105 disabled:opacity-60 text-white font-bold text-sm cursor-pointer transition shadow-md shadow-orange-500/25 select-none"
                  >
                    {submitting ? (
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        {t("ส่งแบบสอบถาม (Submit Form)", "Submit responses")}
                      </>
                    )}
                  </button>
                )}
              </div>
            </form>

          </div>
        </section>

        {/* Right Column: Selected Faculty & Info */}
        <aside className="w-full lg:w-[260px] xl:w-[280px] flex flex-col gap-4 shrink-0 justify-start">
          <div className="glass-panel bg-white rounded-2xl p-4 sm:p-5 text-xs">
            <h3 className="text-xs font-bold text-slate-600 uppercase mb-3 tracking-wider">
              {t("ข้อมูลผู้ประเมิน", "Student Profile Info")}
            </h3>
            <div className="space-y-3">
              <div className="p-3 bg-gradient-to-br from-orange-50 to-amber-50/40 border border-orange-200/80 text-slate-900 rounded-xl leading-relaxed">
                <span className="text-[11px] uppercase block tracking-wider text-[#ea580c] font-bold mb-0.5">
                  {t("คณะสังกัด (FACULTY)", "FACULTY")}
                </span>
                <div className="font-semibold text-[13px]">
                  {faculty ? (
                    FACULTIES.find(f => f.id === faculty)?.[lang === "th" ? "th" : "en"] || faculty
                  ) : (
                    <span className="text-slate-400 font-normal">{t("กรุณาเลือกคณะ...", "Choose Faculty...")}</span>
                  )}
                </div>
              </div>
              
              <div className="p-3 bg-indigo-50/45 border border-indigo-200/70 text-slate-800 rounded-xl leading-relaxed">
                <span className="text-[11px] uppercase block tracking-wider text-indigo-600 font-bold mb-0.5">
                  {t("สาขาวิชา (PROGRAM)", "PROGRAM / MAJOR")}
                </span>
                {program ? (
                  <span className="font-semibold text-[13px] text-slate-900">{program}</span>
                ) : (
                  <span className="text-slate-400 text-[13px]">{t("กรุณาเลือกสาขา...", "Choose Program...")}</span>
                )}
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200/80 text-slate-700 rounded-xl leading-relaxed space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-slate-500 font-bold">
                    {t("ความคืบหน้า", "PROGRESS")}
                  </span>
                  <span className="text-xs font-bold text-slate-800 tabular-nums">
                    {t(`${step} / ${totalSteps}`, `${step} / ${totalSteps}`)}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                  <div
                    className="h-full bu-bg-primary rounded-full transition-all duration-300"
                    style={{ width: `${(step / totalSteps) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-auto glass-panel rounded-2xl p-4 bg-gradient-to-br from-white to-slate-50/90">
            <div className="text-center space-y-1.5 select-none">
              <div className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-orange-50 text-[#ff5e1a] border border-orange-200/70 mb-1">
                <GraduationCap className="w-4 h-4" />
              </div>
              <p className="text-xs font-bold text-slate-700">
                {t("สำนักมาตรฐานคุณภาพการศึกษา", "Office of Educational Quality Standards")}
              </p>
              <p className="text-[11px] text-slate-500">
                {t("มหาวิทยาลัยกรุงเทพ • ปีการศึกษา 2569", "Bangkok University • Academic Year 2026")}
              </p>
            </div>
          </div>
        </aside>

      </main>
    </div>
  );
};
