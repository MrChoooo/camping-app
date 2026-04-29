"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { auth } from "../../../lib/firebase";
import { signOut } from "firebase/auth";
import { ArrowLeft, Clock, CalendarDays, Hourglass, LogOut, Tent, Save } from "lucide-react";
import Link from "next/link";

interface TeacherSettings {
  workDays: string[];
  startTime: string;
  lessonDuration: number;
  totalSlots: number;
}

const DEFAULT_SETTINGS: TeacherSettings = {
  workDays: ["화", "수"],
  startTime: "17:30",
  lessonDuration: 40,
  totalSlots: 7
};

const DAYS_OF_WEEK = ["월", "화", "수", "목", "금", "토", "일"];
const DURATIONS = [30, 40, 45, 50, 60, 90];

export default function SettingsPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<TeacherSettings>(DEFAULT_SETTINGS);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    // 로컬 스토리지에서 설정 불러오기
    const saved = localStorage.getItem("teacher_settings");
    if (saved) {
      try {
        setSettings(JSON.parse(saved));
      } catch (e) {
        console.error("설정 파싱 오류", e);
      }
    }
  }, []);

  const handleSave = () => {
    localStorage.setItem("teacher_settings", JSON.stringify(settings));
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const toggleDay = (day: string) => {
    setSettings(prev => ({
      ...prev,
      workDays: prev.workDays.includes(day) 
        ? prev.workDays.filter(d => d !== day)
        : [...prev.workDays, day]
    }));
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push("/");
    } catch (error) {
      console.error("로그아웃 오류:", error);
    }
  };

  const switchApp = () => {
    localStorage.setItem("savedAppMode", "camping");
    router.push("/schedule");
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col pb-24">
      {/* Header */}
      <header className="bg-white px-4 py-4 flex items-center justify-between shadow-sm sticky top-0 z-10">
        <div className="flex items-center">
          <Link href="/music/main" className="p-2 -ml-2 rounded-full hover:bg-gray-100 transition-colors">
            <ArrowLeft className="w-6 h-6 text-gray-700" />
          </Link>
          <h1 className="text-lg font-bold text-gray-900 ml-2">강사 환경 설정</h1>
        </div>
        <button 
          onClick={handleSave}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-bold rounded-lg transition-colors shadow-sm active:scale-95"
        >
          <Save className="w-4 h-4" />
          저장
        </button>
      </header>

      <main className="flex-1 max-w-lg w-full mx-auto p-5 space-y-6 animate-in fade-in slide-in-from-bottom-4">
        
        {isSaved && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl text-sm font-bold text-center animate-in fade-in slide-in-from-top-2">
            ✅ 설정이 성공적으로 저장되었습니다!
          </div>
        )}

        {/* 출강 일정 설정 */}
        <section className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 bg-purple-100 rounded-xl">
              <CalendarDays className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">출강 스케줄 기본값</h2>
              <p className="text-xs text-gray-500 mt-0.5">자주 출강하는 요일과 시간을 설정해두세요.</p>
            </div>
          </div>

          <div className="space-y-6">
            {/* 요일 선택 */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">출강 요일</label>
              <div className="flex justify-between gap-1">
                {DAYS_OF_WEEK.map(day => (
                  <button
                    key={day}
                    onClick={() => toggleDay(day)}
                    className={`w-10 h-10 rounded-full font-bold text-sm transition-colors ${
                      settings.workDays.includes(day)
                        ? "bg-purple-600 text-white shadow-md shadow-purple-200"
                        : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            {/* 출근 시간 */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">첫 수업 시작 시간 (출근 시간)</label>
              <div className="relative">
                <Clock className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input 
                  type="time" 
                  value={settings.startTime}
                  onChange={(e) => setSettings({...settings, startTime: e.target.value})}
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none transition-all font-medium text-gray-900"
                />
              </div>
            </div>

            {/* 타임당 수업 시간 & 타임 수 */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">타임당 수업 시간</label>
                <div className="relative">
                  <Hourglass className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    value={settings.lessonDuration}
                    onChange={(e) => setSettings({...settings, lessonDuration: Number(e.target.value)})}
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none transition-all font-medium text-gray-900 appearance-none"
                  >
                    {DURATIONS.map(d => (
                      <option key={d} value={d}>{d}분</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">하루 총 레슨 타임 수</label>
                <div className="relative">
                  <input 
                    type="number"
                    min="1"
                    max="20"
                    value={settings.totalSlots}
                    onChange={(e) => setSettings({...settings, totalSlots: Number(e.target.value)})}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none transition-all font-medium text-gray-900 text-center"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gray-500 font-medium">타임</span>
                </div>
              </div>
            </div>
            
            {/* 요약 박스 */}
            <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
              <p className="text-sm text-purple-900 leading-relaxed font-medium">
                💡 강사님은 주로 <strong className="text-purple-700">{settings.workDays.join(", ")}요일</strong>에 
                <strong className="text-purple-700"> {settings.startTime}</strong>부터 출근하여, 
                타임당 <strong className="text-purple-700">{settings.lessonDuration}분씩</strong> 총 
                <strong className="text-purple-700"> {settings.totalSlots}타임</strong>을 수업하시게 됩니다!
              </p>
            </div>
          </div>
        </section>

        {/* 계정 관리 */}
        <section className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-bold text-gray-900 mb-4">계정 관리</h2>
          <div className="space-y-3">
            <button 
              onClick={switchApp}
              className="w-full flex items-center justify-between p-4 rounded-xl border border-gray-100 bg-gray-50 hover:bg-gray-100 hover:border-gray-200 transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="bg-green-100 p-2 rounded-lg group-hover:bg-green-200 transition-colors">
                  <Tent className="w-5 h-5 text-green-700" />
                </div>
                <div className="text-left">
                  <p className="font-bold text-gray-900">캠핑 앱으로 전환</p>
                  <p className="text-xs text-gray-500">개인 캠핑 일정 관리로 돌아가기</p>
                </div>
              </div>
            </button>
            
            <button 
              onClick={handleLogout}
              className="w-full flex items-center justify-between p-4 rounded-xl border border-red-50 bg-red-50 hover:bg-red-100 transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="bg-red-100 p-2 rounded-lg group-hover:bg-red-200 transition-colors">
                  <LogOut className="w-5 h-5 text-red-600" />
                </div>
                <div className="text-left">
                  <p className="font-bold text-red-600">로그아웃</p>
                  <p className="text-xs text-red-400">현재 계정에서 로그아웃 합니다</p>
                </div>
              </div>
            </button>
          </div>
        </section>

      </main>
    </div>
  );
}
