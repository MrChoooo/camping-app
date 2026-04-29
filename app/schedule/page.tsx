"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { collection, query, orderBy, getDocs, addDoc, updateDoc, doc, getDoc, arrayUnion, arrayRemove, deleteDoc, onSnapshot } from "firebase/firestore";
import { auth, db } from "../../lib/firebase";
import { ArrowLeft, Plus, Calendar as CalendarIcon, MapPin, Users, X, Trash2 } from "lucide-react";
import UserAvatar from "../../components/UserAvatar";
import WeatherWidget from "../../components/WeatherWidget";
import Link from "next/link";

interface Participant {
  uid: string;
  avatarName: string;
}

interface Schedule {
  id: string;
  title: string;
  date: string;
  location: string;
  siteName?: string;
  description: string;
  tripType?: string;
  checkInTime?: string;
  expenseRule?: string;
  expenseDetail?: string;
  createdBy: string;
  createdAt: string;
  participants: Participant[];
}

export default function SchedulePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [currentUser, setCurrentUser] = useState<{ uid: string; avatarName: string } | null>(null);
  
  // 모달 상태
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // 삭제 모달 상태
  const [scheduleToDelete, setScheduleToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  
  // 폼 상태
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [location, setLocation] = useState("");
  const [siteName, setSiteName] = useState("");
  const [description, setDescription] = useState("");
  const [tripType, setTripType] = useState("당일치기");
  const [checkInTime, setCheckInTime] = useState("오후 2시");
  const [expenseRule, setExpenseRule] = useState("엔빵");
  const [expenseDetail, setExpenseDetail] = useState("");

  // 실시간 데이터 동기화 (새로고침 없이 즉시 업데이트)
  useEffect(() => {
    const q = query(collection(db, "schedules"), orderBy("date", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Schedule));
      setSchedules(data);
    }, (error) => {
      console.error("실시간 일정 불러오기 실패:", error);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.push("/");
        return;
      }
      try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setCurrentUser({
            uid: user.uid,
            avatarName: data.avatarName || data.name.substring(0, 2)
          });
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [router]);

  const handleCreateSchedule = async () => {
    if (!title || !date || !location || !currentUser) return;
    setSaving(true);
    
    try {
      await addDoc(collection(db, "schedules"), {
        title,
        date,
        location,
        siteName,
        description,
        tripType,
        checkInTime,
        expenseRule,
        expenseDetail: expenseRule !== "엔빵" ? expenseDetail : "",
        createdBy: currentUser.uid,
        createdAt: new Date().toISOString(),
        participants: [currentUser] // 생성자는 자동으로 첫 번째 참여자로 등록
      });
      
      // 모달 초기화
      setShowModal(false);
      setTitle("");
      setDate("");
      setLocation("");
      setSiteName("");
      setDescription("");
      setTripType("당일치기");
      setCheckInTime("오후 2시");
      setExpenseRule("엔빵");
      setExpenseDetail("");
    } catch (e) {
      console.error("일정 생성 실패:", e);
      alert("일정 생성에 실패했습니다.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleParticipation = async (schedule: Schedule) => {
    if (!currentUser) return;
    
    const isParticipating = schedule.participants.some(p => p.uid === currentUser.uid);
    const scheduleRef = doc(db, "schedules", schedule.id);
    
    try {
      if (isParticipating) {
        // 호스트가 참여 취소를 누른 경우 -> 일정 삭제 확인 모달 띄우기
        if (schedule.createdBy === currentUser.uid) {
          setScheduleToDelete(schedule.id);
          return;
        }

        // 일반 참여자 참여 취소 (데이터베이스 정리 포함)
        const participantToRemove = schedule.participants.find(p => p.uid === currentUser.uid);
        
        // 최신 문서를 가져와서 이 사용자가 등록한 항목들(음식, 장비, 비용)을 모두 제거
        const scheduleSnap = await getDoc(scheduleRef);
        if (scheduleSnap.exists()) {
          const data = scheduleSnap.data();
          const updatedFoods = (data.foods || []).filter((f: any) => f.broughtBy?.uid !== currentUser.uid);
          const updatedEquipments = (data.equipments || []).filter((e: any) => e.broughtBy?.uid !== currentUser.uid);
          const updatedExpenses = (data.expenses || []).filter((e: any) => e.paidBy?.uid !== currentUser.uid);

          await updateDoc(scheduleRef, {
            participants: arrayRemove(participantToRemove),
            foods: updatedFoods,
            equipments: updatedEquipments,
            expenses: updatedExpenses
          });
        } else {
          // 예외 상황
          await updateDoc(scheduleRef, {
            participants: arrayRemove(participantToRemove)
          });
        }
      } else {
        // 참여하기
        await updateDoc(scheduleRef, {
          participants: arrayUnion(currentUser)
        });
      }
      
      // 로컬 상태 즉시 업데이트 (빠른 UI 반응성)
      setSchedules(schedules.map(s => {
        if (s.id === schedule.id) {
          if (isParticipating) {
            return { ...s, participants: s.participants.filter(p => p.uid !== currentUser.uid) };
          } else {
            return { ...s, participants: [...s.participants, currentUser] };
          }
        }
        return s;
      }));
    } catch (e) {
      console.error("참여 상태 변경 실패:", e);
      alert("처리 중 오류가 발생했습니다.");
    }
  };

  const executeDeleteSchedule = async () => {
    if (!scheduleToDelete) return;
    
    setIsDeleting(true);
    try {
      const schedule = schedules.find(s => s.id === scheduleToDelete);

      // 1. 데이터베이스에서 일정 삭제
      await deleteDoc(doc(db, "schedules", scheduleToDelete));
      
      // 2. 다른 참여자들에게 알림(Notification) 생성
      if (schedule && currentUser) {
        const others = schedule.participants.filter(p => p.uid !== currentUser.uid);
        for (const p of others) {
          await addDoc(collection(db, "notifications"), {
            userId: p.uid,
            message: `호스트가 일정을 취소하여 '${schedule.title}' 일정이 삭제되었습니다.`,
            createdAt: new Date().toISOString(),
          });
        }
      }

      setSchedules(schedules.filter(s => s.id !== scheduleToDelete));
      setScheduleToDelete(null);
    } catch (e) {
      console.error("일정 삭제 실패:", e);
      alert("일정 삭제 중 오류가 발생했습니다.");
    } finally {
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    if (!scheduleToDelete) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setScheduleToDelete(null);
      } else if (e.key === "Enter" && !e.isComposing && !isDeleting) {
        e.preventDefault();
        executeDeleteSchedule();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [scheduleToDelete, isDeleting, executeDeleteSchedule]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col pb-24">
      <header className="bg-white px-4 py-4 flex items-center justify-between border-b border-gray-100 sticky top-0 z-10 shadow-sm">
        <div className="flex items-center">
          <Link href="/main" className="p-2 -ml-2 rounded-full hover:bg-gray-100 transition-colors">
            <ArrowLeft className="w-6 h-6 text-gray-700" />
          </Link>
          <h1 className="text-xl font-bold text-gray-900 ml-2">일정 보기</h1>
        </div>
      </header>

      <main className="p-4 flex-1 max-w-lg w-full mx-auto">
        {schedules.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center animate-in fade-in">
            <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4">
              <CalendarIcon className="w-8 h-8 text-blue-300" />
            </div>
            <h3 className="text-lg font-bold text-gray-700 mb-2">예정된 일정이 없습니다</h3>
            <p className="text-sm text-gray-500">우측 하단의 + 버튼을 눌러<br/>새로운 캠핑 일정을 만들어보세요!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {schedules.map((s) => {
              const isParticipating = currentUser ? s.participants.some(p => p.uid === currentUser.uid) : false;
              
              return (
                <div key={s.id} className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 animate-in fade-in slide-in-from-bottom-4">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                      {s.title}
                      {currentUser && s.createdBy === currentUser.uid && (
                        <span className="bg-orange-100 text-orange-600 text-xs font-black px-2 py-1 rounded-lg">내 일정</span>
                      )}
                    </h3>
                    {currentUser && s.createdBy === currentUser.uid && (
                      <button 
                        onClick={() => setScheduleToDelete(s.id)}
                        className="p-2 -mr-2 -mt-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                        title="일정 삭제"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                  
                  <div className="flex justify-between items-center mb-6 bg-gray-50 p-4 rounded-2xl">
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center gap-3 text-gray-700 font-medium">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                          <CalendarIcon className="w-4 h-4 text-blue-600" />
                        </div>
                        <span>{s.date} <span className="text-gray-400 text-sm ml-1 font-normal">({s.tripType || "1박 2일"})</span></span>
                      </div>
                      <div className="flex items-center gap-3 text-gray-700 font-medium">
                        <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                          <MapPin className="w-4 h-4 text-green-600" />
                        </div>
                        <div className="flex flex-col">
                          <span>
                            {s.location} 
                            {s.siteName && (
                              <span className="text-green-700 font-bold ml-2 bg-green-100/80 border border-green-200 px-1.5 py-0.5 rounded text-[11px] shrink-0 tracking-wider">
                                {s.siteName}
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <WeatherWidget date={s.date} location={s.location} />
                  </div>
                  
                  {s.description && (
                    <div className="mb-6">
                      <p className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed">{s.description}</p>
                    </div>
                  )}
                  
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between border-t border-gray-100 pt-5 gap-4">
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-gray-500">
                        <Users className="w-3.5 h-3.5" />
                        <span>참여자 ({s.participants.length}명)</span>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1 pb-2">
                        {s.participants.map((p, i) => {
                          const isHost = p.uid === s.createdBy;
                          return (
                            <div key={i} className="relative group flex flex-col items-center">
                              <div className={isHost ? "ring-2 ring-orange-500 ring-offset-1 rounded-full shadow-sm" : ""}>
                                <UserAvatar name={p.avatarName} size="sm" />
                              </div>
                              {isHost && (
                                <div className="absolute -bottom-2.5 bg-white text-orange-600 border border-orange-500 text-[9px] font-black px-1.5 py-0.5 rounded-full shadow-sm z-10 whitespace-nowrap">
                                  호스트
                                </div>
                              )}
                            </div>
                          );
                        })}
                        {s.participants.length === 0 && (
                          <span className="text-xs text-gray-400 py-1 font-medium">아직 참여자가 없습니다</span>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto shrink-0 mt-2 sm:mt-0">
                      {isParticipating ? (
                        <div className="flex gap-2 w-full sm:w-auto">
                          <button
                            onClick={() => router.push(`/schedule/${s.id}`)}
                            className="flex-1 sm:flex-none px-6 py-3 rounded-xl font-bold text-sm transition-all bg-blue-600 text-white shadow-lg shadow-blue-200 hover:bg-blue-700 active:scale-95"
                          >
                            자세히 보기
                          </button>
                          <button
                            onClick={() => handleToggleParticipation(s)}
                            className="flex-1 sm:flex-none px-4 py-3 rounded-xl font-bold text-sm transition-all bg-gray-100 text-gray-500 hover:bg-gray-200 active:scale-95"
                          >
                            참여 취소
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-2 w-full sm:w-auto">
                          <button
                            onClick={() => router.push(`/schedule/${s.id}`)}
                            className="flex-1 sm:flex-none px-6 py-3 rounded-xl font-bold text-sm transition-all bg-blue-50 text-blue-600 border border-blue-200 hover:bg-blue-100 active:scale-95 shrink-0"
                          >
                            구경하기
                          </button>
                          <button
                            onClick={() => handleToggleParticipation(s)}
                            className="flex-1 sm:flex-none px-6 py-3 rounded-xl font-bold text-sm transition-all bg-blue-600 text-white shadow-lg shadow-blue-200 hover:bg-blue-700 active:scale-95 shrink-0"
                          >
                            참여하기
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* 플로팅 글쓰기 버튼 */}
      <button 
        onClick={() => setShowModal(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-blue-600 text-white rounded-full flex items-center justify-center shadow-lg shadow-blue-300 hover:bg-blue-700 hover:scale-105 active:scale-95 transition-all z-20"
      >
        <Plus className="w-7 h-7" />
      </button>

      {/* 새 일정 만들기 모달 */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl p-6 w-full max-w-md shadow-2xl animate-in slide-in-from-bottom-full sm:zoom-in-95 duration-300 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6 sticky top-0 bg-white z-10 py-2">
              <h3 className="text-xl font-bold text-gray-900">새 일정 만들기 ⛺️</h3>
              <button onClick={() => setShowModal(false)} className="p-2 text-gray-400 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">일정 제목 <span className="text-red-500">*</span></label>
                <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 bg-gray-50 focus:bg-white transition-all text-gray-900" placeholder="예: 봄맞이 바베큐 캠핑" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">날짜 <span className="text-red-500">*</span></label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 bg-gray-50 focus:bg-white transition-all text-gray-900" />
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">장소 (캠핑장명) <span className="text-red-500">*</span></label>
                  <input type="text" value={location} onChange={e => setLocation(e.target.value)} className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 bg-gray-50 focus:bg-white transition-all text-gray-900" placeholder="예: 거북섬 캠핑장" />
                </div>
                <div className="w-24 shrink-0">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">사이트명</label>
                  <input type="text" value={siteName} onChange={e => setSiteName(e.target.value)} maxLength={10} className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 bg-gray-50 focus:bg-white transition-all text-gray-900 text-center font-bold text-sm" placeholder="예: A-12" />
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">모임 유형 <span className="text-red-500">*</span></label>
                  <select value={tripType} onChange={e => setTripType(e.target.value)} className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 bg-gray-50 focus:bg-white transition-all text-gray-900">
                    <option value="당일치기">당일치기</option>
                    <option value="1박 2일">1박 2일</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">입실 시간 <span className="text-red-500">*</span></label>
                  <select value={checkInTime} onChange={e => setCheckInTime(e.target.value)} className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 bg-gray-50 focus:bg-white transition-all text-gray-900">
                    <option value="오전 11시">오전 11시</option>
                    <option value="오후 12시">오후 12시</option>
                    <option value="오후 1시">오후 1시</option>
                    <option value="오후 2시">오후 2시</option>
                    <option value="오후 3시">오후 3시</option>
                    <option value="오후 4시">오후 4시</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">진행 방식 (비용) <span className="text-red-500">*</span></label>
                  <select value={expenseRule} onChange={e => {
                    setExpenseRule(e.target.value);
                    setExpenseDetail("");
                  }} className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 bg-gray-50 focus:bg-white transition-all text-gray-900">
                    <option value="엔빵">비용 N빵 (더치페이)</option>
                    <option value="참가비">1인당 참가비</option>
                    <option value="자율">자율 (상세 내용 작성)</option>
                  </select>
                </div>
              </div>
              
              {expenseRule === "참가비" && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">참가비 금액 <span className="text-red-500">*</span></label>
                  <input type="text" value={expenseDetail} onChange={e => setExpenseDetail(e.target.value)} className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 bg-gray-50 focus:bg-white transition-all text-gray-900" placeholder="예: 30,000원" />
                </div>
              )}
              
              {expenseRule === "자율" && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">자율 진행 상세 내용 <span className="text-red-500">*</span></label>
                  <input type="text" value={expenseDetail} onChange={e => setExpenseDetail(e.target.value)} className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 bg-gray-50 focus:bg-white transition-all text-gray-900" placeholder="예: 각자 먹을 것만 챙겨오기, 음식 무료 제공 등" />
                </div>
              )}
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">상세 내용 (선택)</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 bg-gray-50 focus:bg-white transition-all resize-none text-gray-900" placeholder="준비물, 시간, 장소 등 추가 정보를 적어주세요." />
              </div>
              
              <button 
                onClick={handleCreateSchedule} 
                disabled={saving || !title || !date || !location || (expenseRule !== "엔빵" && !expenseDetail)}
                className="w-full bg-blue-600 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-blue-700 transition-all disabled:opacity-50 mt-6 shadow-lg shadow-blue-200 active:scale-95"
              >
                {saving ? "만드는 중..." : "일정 등록하기"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 커스텀 일정 삭제 확인 모달 */}
      {scheduleToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white border border-gray-100 rounded-3xl p-6 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mb-4">
              <Trash2 className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">일정 삭제</h3>
            <p className="text-sm text-gray-500 mb-6">
              정말 이 일정을 삭제하시겠습니까?<br/>
              참여자 목록을 포함한 모든 정보가 삭제되며 복구할 수 없습니다.
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setScheduleToDelete(null)}
                disabled={isDeleting}
                className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition-colors disabled:opacity-50"
              >
                취소
              </button>
              <button 
                onClick={executeDeleteSchedule}
                disabled={isDeleting}
                className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl transition-colors flex items-center justify-center disabled:opacity-50 shadow-md shadow-red-200"
              >
                {isDeleting ? "삭제 중..." : "일정 삭제"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
