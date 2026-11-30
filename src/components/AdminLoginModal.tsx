/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useLanguage } from "./LanguageContext";
import { checkIsAdmin } from "../dbService";
import { motion, AnimatePresence } from "motion/react";
import {
  ShieldAlert,
  Lock,
  AlertCircle,
  X,
} from "lucide-react";

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: any, isAdmin: boolean) => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
}) => {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [customEmail, setCustomEmail] = useState("");

  if (!isOpen) return null;

  // Direct / Simulation Admin Sign In
  const handleDirectSignIn = async (email: string) => {
    const cleanedEmail = email.trim().toLowerCase();
    if (!cleanedEmail) {
      setErrorMessage(t("กรุณาระบุอีเมลผู้ดูแลระบบ", "Please enter admin email"));
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const mockUid = "admin_uid_" + Math.random().toString(36).substring(3, 9);
      const isAllowed = await checkIsAdmin(cleanedEmail, mockUid);

      if (!isAllowed) {
        setErrorMessage(
          t(
            "อีเมลนี้ไม่ได้รับสิทธิ์ผู้ดูแลระบบ กรุณาตรวจสอบอีเมลหรือติดต่อผู้ดูแลระบบ",
            "This email is not authorized as an administrator."
          )
        );
        setLoading(false);
        return;
      }

      const adminUser = {
        uid: mockUid,
        email: cleanedEmail,
        displayName: cleanedEmail.split("@")[0].toUpperCase() + " (ADMIN)",
        photoURL: null,
        emailVerified: true,
      };

      onAuthSuccess(adminUser, true);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || "Admin authorization check failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-slate-950/75 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="relative w-full max-w-lg bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto"
        >
          {/* Header */}
          <div className="bg-[#1e293b] px-6 py-5 text-white flex justify-between items-start border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold tracking-wider uppercase border border-amber-400/20">
                  <ShieldAlert className="w-3 h-3 text-amber-400" />
                  {t("ส่วนเฉพาะผู้ดูแลระบบ", "Admin Portal Only")}
                </div>
                <h3 className="text-base sm:text-lg font-bold text-white tracking-tight mt-1">
                  {t("เข้าสู่ระบบบริหารแบบวิจัยสถาบัน", "Institutional Research Admin Login")}
                </h3>
                <p className="text-xs text-slate-400">
                  {t("มหาวิทยาลัยกรุงเทพ (Bangkok University)", "Bangkok University")}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 space-y-4">
            {/* Warning info */}
            <div className="p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-xl flex items-start gap-2.5 text-xs text-amber-900">
              <ShieldAlert className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
              <div className="leading-relaxed">
                <p className="font-bold">
                  {t("พื้นที่เฉพาะสำหรับเจ้าหน้าที่และผู้บริหาร", "Restricted Area for Staff & Admins")}
                </p>
                <p className="text-amber-800 text-[11px] mt-0.5">
                  {t(
                    "หน้านี้ใช้สำหรับเข้าดูแดชบอร์ดสถิติ 5 ส่วน, จัดการคำถาม และ Export ข้อมูล สำหรับนักศึกษาทั่วไปกรุณากลับไปทำแบบสอบถามในหน้าหลัก",
                    "For Quality Assurance officers and Institutional Research teams to inspect dashboards, configure questions, and export reports."
                  )}
                </p>
              </div>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-rose-700 text-xs"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
                <div>
                  <p className="font-bold">{t("การเข้าสู่ระบบไม่สำเร็จ", "Access Denied")}</p>
                  <p className="text-[11px] mt-0.5">{errorMessage}</p>
                </div>
              </motion.div>
            )}

            {/* Manual Admin Email Entry */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (customEmail.trim()) {
                  handleDirectSignIn(customEmail);
                }
              }}
              className="space-y-2 pt-1"
            >
              <label className="block text-xs font-semibold text-slate-700">
                {t("อีเมลผู้ดูแลระบบ (Admin Email):", "Admin Email:")}
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={customEmail}
                  onChange={(e) => setCustomEmail(e.target.value)}
                  placeholder={t("กรอกอีเมลผู้ดูแลระบบ (@bu.ac.th)...", "Enter admin email (@bu.ac.th)...")}
                  id="admin-email-verify-input"
                  className="flex-1 px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-800 text-slate-800 placeholder-slate-400"
                />
                <button
                  type="submit"
                  disabled={loading || !customEmail.trim()}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-300 text-white text-xs font-semibold rounded-xl cursor-pointer transition-colors flex items-center gap-1.5"
                >
                  {loading && <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                  {t("ยืนยัน", "Verify")}
                </button>
              </div>
            </form>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
            <span className="text-[11px] text-slate-400">
              {t("สำนักวิจัยสถาบัน มหาวิทยาลัยกรุงเทพ", "Institutional Research, BU")}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="text-xs text-slate-600 hover:text-slate-900 font-semibold cursor-pointer px-3 py-1.5 rounded-lg hover:bg-slate-200/60 transition"
            >
              {t("กลับสู่หน้าแบบสอบถามนักศึกษา", "Back to Student Survey")}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
