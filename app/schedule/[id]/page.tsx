"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove, onSnapshot } from "firebase/firestore";
import { auth, db } from "../../../lib/firebase";
import { ArrowLeft, Utensils, Backpack, Receipt, Clock, Trash2, Plus, Minus, Settings, ShieldAlert } from "lucide-react";
import UserAvatar from "../../../components/UserAvatar";
import WeatherWidget from "../../../components/WeatherWidget";

interface Participant {
  uid: string;
  avatarName: string;
}

interface FoodItem {
  id: string;
  name: string;
  broughtBy: Participant;
  isTreat?: boolean;
}

interface EquipmentItem {
  id: string;
  name: string;
  broughtBy: Participant;
}

interface ExpenseItem {
  id: string;
  name: string;
  amount: number;
  paidBy: Participant;
}

export default function ScheduleDetailPage() {
  const router = useRouter();
  const params = useParams();
  const scheduleId = params.id as string;
  
  const [loading, setLoading] = useState(true);
  const [scheduleName, setScheduleName] = useState("일정 상세");
  const [tripType, setTripType] = useState("당일치기");
  const [checkInTime, setCheckInTime] = useState("오후 2시");
  const [expenseRule, setExpenseRule] = useState("엔빵");
  const [expenseDetail, setExpenseDetail] = useState("");
  const [hostId, setHostId] = useState("");
  const [place, setPlace] = useState("");
  const [date, setDate] = useState("");
  const [siteName, setSiteName] = useState("");
  const [currentUserId, setCurrentUserId] = useState("");

  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [newFood, setNewFood] = useState("");
  const [isTreat, setIsTreat] = useState(false);
  const [currentUserParticipant, setCurrentUserParticipant] = useState<Participant | null>(null);

  // 일정 수정 상태
  const [isEditingSchedule, setIsEditingSchedule] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editTripType, setEditTripType] = useState("");
  const [editCheckInTime, setEditCheckInTime] = useState("");
  const [editExpenseRule, setEditExpenseRule] = useState("");
  const [editExpenseDetail, setEditExpenseDetail] = useState("");
  const [editPlace, setEditPlace] = useState("");
  const [editSiteName, setEditSiteName] = useState("");

  // 음식 삭제 모달 상태
  const [foodToDelete, setFoodToDelete] = useState<FoodItem | null>(null);
  const [isDeletingFood, setIsDeletingFood] = useState(false);
  
  // 음식 추가 로딩 상태
  const [isAddingFood, setIsAddingFood] = useState(false);

  // 장비 분배 상태
  const [equipments, setEquipments] = useState<EquipmentItem[]>([]);
  const [newEquipment, setNewEquipment] = useState("");
  const [isAddingEquipment, setIsAddingEquipment] = useState(false);
  const [equipmentToDelete, setEquipmentToDelete] = useState<EquipmentItem | null>(null);
  const [isDeletingEquipment, setIsDeletingEquipment] = useState(false);

  // 비용 정산 상태
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [newExpenseName, setNewExpenseName] = useState("");
  const [newExpenseAmount, setNewExpenseAmount] = useState("");
  const [isAddingExpense, setIsAddingExpense] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<ExpenseItem | null>(null);
  const [isDeletingExpense, setIsDeletingExpense] = useState(false);

  // 참여자 목록 상태
  const [participants, setParticipants] = useState<Participant[]>([]);

  useEffect(() => {
    let unsubscribeSnapshot: (() => void) | undefined;
    
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.push("/");
        return;
      }
      
      try {
        setCurrentUserId(user.uid);
        
        // 실시간 동기화로 변경 (새로고침 불필요)
        unsubscribeSnapshot = onSnapshot(doc(db, "schedules", scheduleId), (scheduleDoc) => {
          if (scheduleDoc.exists()) {
            const data = scheduleDoc.data();
            setScheduleName(data.title);
            setTripType(data.tripType || "당일치기");
            setCheckInTime(data.checkInTime || "오후 2시");
            setExpenseRule(data.expenseRule || "엔빵");
            setExpenseDetail(data.expenseDetail || "");
            setFoods(data.foods || []);
            setEquipments(data.equipments || []);
            setExpenses(data.expenses || []);
            setParticipants(data.participants || []);
            setHostId(data.createdBy || "");
            setPlace(data.location || "");
            setDate(data.date || "");
            setSiteName(data.siteName || "");
            
            // 참여자 여부 확인
            const participantInfo = data.participants?.find((p: any) => p.uid === user.uid);
            setCurrentUserParticipant(participantInfo || null);
            setLoading(false);
          } else {
            alert("존재하지 않거나 삭제된 일정입니다.");
            router.push("/schedule");
          }
        }, (error) => {
          console.error("일정 상세 실시간 동기화 실패:", error);
          setLoading(false);
        });
      } catch (error) {
        console.error("인증 처리 실패:", error);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeSnapshot) unsubscribeSnapshot();
    };
  }, [scheduleId, router]);

  const executeEditSchedule = async () => {
    if (!editTitle.trim()) return;
    try {
      await updateDoc(doc(db, "schedules", scheduleId), {
        title: editTitle,
        tripType: editTripType,
        checkInTime: editCheckInTime,
        expenseRule: editExpenseRule,
        expenseDetail: editExpenseRule !== "엔빵" ? editExpenseDetail : "",
        place: editPlace,
        siteName: editSiteName
      });
      setScheduleName(editTitle);
      setTripType(editTripType);
      setCheckInTime(editCheckInTime);
      setExpenseRule(editExpenseRule);
      setExpenseDetail(editExpenseRule !== "엔빵" ? editExpenseDetail : "");
      setPlace(editPlace);
      setSiteName(editSiteName);
      setIsEditingSchedule(false);
    } catch (e) {
      console.error(e);
      alert("일정 정보 수정에 실패했습니다.");
    }
  };

  const handleAddFood = async () => {
    if (!newFood.trim() || !currentUserParticipant || isAddingFood) return;
    
    setIsAddingFood(true);
    const foodItem: FoodItem = {
      id: Date.now().toString(),
      name: newFood.trim(),
      broughtBy: currentUserParticipant,
      isTreat: isTreat
    };

    try {
      await updateDoc(doc(db, "schedules", scheduleId), {
        foods: arrayUnion(foodItem)
      });
      setFoods(prev => [...prev, foodItem]);
      setNewFood("");
      setIsTreat(false);
    } catch (e) {
      console.error("음식 추가 오류:", e);
      alert("추가 중 오류가 발생했습니다.");
    } finally {
      setIsAddingFood(false);
    }
  };

  const executeRemoveFood = async () => {
    if (!foodToDelete) return;
    setIsDeletingFood(true);
    try {
      await updateDoc(doc(db, "schedules", scheduleId), {
        foods: arrayRemove(foodToDelete)
      });
      setFoods(foods.filter(f => f.id !== foodToDelete.id));
      setFoodToDelete(null);
    } catch (e) {
      console.error("음식 삭제 오류:", e);
      alert("삭제 중 오류가 발생했습니다.");
    } finally {
      setIsDeletingFood(false);
    }
  };

  const handleAddEquipment = async () => {
    if (!newEquipment.trim() || !currentUserParticipant || isAddingEquipment) return;
    
    setIsAddingEquipment(true);
    const equipmentItem: EquipmentItem = {
      id: Date.now().toString(),
      name: newEquipment.trim(),
      broughtBy: currentUserParticipant
    };

    try {
      await updateDoc(doc(db, "schedules", scheduleId), {
        equipments: arrayUnion(equipmentItem)
      });
      setEquipments(prev => [...prev, equipmentItem]);
      setNewEquipment("");
    } catch (e) {
      console.error("장비 추가 오류:", e);
      alert("추가 중 오류가 발생했습니다.");
    } finally {
      setIsAddingEquipment(false);
    }
  };

  const executeRemoveEquipment = async () => {
    if (!equipmentToDelete) return;
    setIsDeletingEquipment(true);
    try {
      await updateDoc(doc(db, "schedules", scheduleId), {
        equipments: arrayRemove(equipmentToDelete)
      });
      setEquipments(equipments.filter(f => f.id !== equipmentToDelete.id));
      setEquipmentToDelete(null);
    } catch (e) {
      console.error("장비 삭제 오류:", e);
      alert("삭제 중 오류가 발생했습니다.");
    } finally {
      setIsDeletingEquipment(false);
    }
  };

  const handleAmountChange = (delta: number) => {
    let current = parseInt(newExpenseAmount, 10);
    if (isNaN(current)) current = 0;
    const nextAmount = current + delta;
    if (nextAmount >= 0) {
      setNewExpenseAmount(nextAmount.toString());
    } else {
      setNewExpenseAmount("0");
    }
  };

  const handleAddExpense = async () => {
    if (!newExpenseName.trim() || !newExpenseAmount || isAddingExpense || !currentUserParticipant) return;
    
    setIsAddingExpense(true);
    const expenseItem: ExpenseItem = {
      id: Date.now().toString(),
      name: newExpenseName.trim(),
      amount: parseInt(newExpenseAmount, 10),
      paidBy: currentUserParticipant
    };

    try {
      await updateDoc(doc(db, "schedules", scheduleId), {
        expenses: arrayUnion(expenseItem)
      });
      setExpenses(prev => [...prev, expenseItem]);
      setNewExpenseName("");
      setNewExpenseAmount("");
    } catch (e) {
      console.error("비용 추가 오류:", e);
      alert("추가 중 오류가 발생했습니다.");
    } finally {
      setIsAddingExpense(false);
    }
  };

  const executeRemoveExpense = async () => {
    if (!expenseToDelete) return;
    setIsDeletingExpense(true);
    try {
      await updateDoc(doc(db, "schedules", scheduleId), {
        expenses: arrayRemove(expenseToDelete)
      });
      setExpenses(expenses.filter(f => f.id !== expenseToDelete.id));
      setExpenseToDelete(null);
    } catch (e) {
      console.error("비용 삭제 오류:", e);
      alert("삭제 중 오류가 발생했습니다.");
    } finally {
      setIsDeletingExpense(false);
    }
  };

  useEffect(() => {
    if (!foodToDelete && !equipmentToDelete && !expenseToDelete) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (foodToDelete) setFoodToDelete(null);
        if (equipmentToDelete) setEquipmentToDelete(null);
        if (expenseToDelete) setExpenseToDelete(null);
      } else if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        if (foodToDelete && !isDeletingFood) executeRemoveFood();
        if (equipmentToDelete && !isDeletingEquipment) executeRemoveEquipment();
        if (expenseToDelete && !isDeletingExpense) executeRemoveExpense();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [foodToDelete, isDeletingFood, executeRemoveFood, equipmentToDelete, isDeletingEquipment, executeRemoveEquipment, expenseToDelete, isDeletingExpense, executeRemoveExpense]);

  const groupedEquipments = equipments.reduce((acc, eq) => {
    const uid = eq.broughtBy.uid;
    if (!acc[uid]) {
      acc[uid] = {
        participant: eq.broughtBy,
        items: []
      };
    }
    acc[uid].items.push(eq);
    return acc;
  }, {} as Record<string, { participant: Participant, items: EquipmentItem[] }>);

  const groupedEquipmentList = Object.values(groupedEquipments).sort((a, b) => {
    // 내 그룹을 무조건 가장 위로 올림
    if (a.participant.uid === currentUserParticipant?.uid) return -1;
    if (b.participant.uid === currentUserParticipant?.uid) return 1;
    return 0;
  });

  // 비용 정산 계산
  const totalExpense = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const totalParticipants = participants.length || 1;
  const perPersonExpense = Math.floor(totalExpense / totalParticipants);
  const myPaidAmount = expenses.filter(exp => exp.paidBy.uid === currentUserParticipant?.uid).reduce((sum, exp) => sum + exp.amount, 0);
  const mySettleAmount = myPaidAmount - perPersonExpense;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col pb-24">
      {/* 헤더 */}
      <header className="bg-white px-4 py-4 flex items-center justify-between border-b border-gray-100 sticky top-0 z-10 shadow-sm">
        <div className="flex items-center">
          <button onClick={() => router.push("/schedule")} className="p-2 -ml-2 rounded-full hover:bg-gray-100 transition-colors">
            <ArrowLeft className="w-6 h-6 text-gray-700" />
          </button>
          <h1 className="text-lg font-bold text-gray-900 ml-2 truncate max-w-[200px]">{scheduleName}</h1>
        </div>
        {hostId === currentUserId && (
          <button 
            onClick={() => {
              setEditTitle(scheduleName);
              setEditTripType(tripType);
              setEditCheckInTime(checkInTime);
              setEditExpenseRule(expenseRule);
              setEditExpenseDetail(expenseDetail);
              setEditPlace(place);
              setEditSiteName(siteName);
              setIsEditingSchedule(true);
            }}
            className="text-xs font-bold text-gray-500 hover:text-blue-600 bg-gray-100 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 active:scale-95"
          >
            <Settings className="w-3.5 h-3.5" /> 설정
          </button>
        )}
      </header>

      <main className="p-4 flex-1 max-w-lg w-full mx-auto animate-in fade-in slide-in-from-bottom-4 space-y-6">
        
        {/* 비참여자 안내 배너 */}
        {!currentUserParticipant && (
          <div className="bg-orange-50 border border-orange-200 p-4 rounded-2xl flex flex-col items-center justify-center text-center shadow-sm">
            <ShieldAlert className="w-6 h-6 text-orange-500 mb-2" />
            <h3 className="font-bold text-orange-900 text-sm mb-1">관전 모드로 보고 계십니다</h3>
            <p className="text-xs text-orange-700 leading-relaxed">
              이 일정의 참여자가 아니므로 조회만 가능합니다.<br/>항목을 추가하려면 목록에서 모임에 참석해 주세요!
            </p>
          </div>
        )}

        <div className="mt-1 pl-7">
          <WeatherWidget date={date} location={place} />
        </div>

        {/* 공지사항 배너 */}
        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex items-start gap-3 shadow-sm">
          <Clock className="w-5 h-5 text-blue-500 mt-0.5 shrink-0" />
          <div className="flex-1">
            <h4 className="font-bold text-blue-900 text-sm mb-1">모임 기본 안내</h4>
            <p className="text-xs text-blue-800 leading-relaxed mb-3">
              이번 모임은 <strong>{tripType}</strong>로 진행해요!<br/>
              캠핑장 입실 시간은 <strong>{checkInTime}</strong>부터이니 참고해 주세요.
            </p>
            <div className="bg-white/60 p-2.5 rounded-xl text-xs text-blue-900 flex items-center gap-2">
              <span className="bg-blue-200 text-blue-800 px-2 py-0.5 rounded text-[10px] font-bold shrink-0">비용 룰</span>
              {expenseRule === "엔빵" ? (
                <span>비용을 투명하게 <strong>N빵(더치페이)</strong> 합니다.</span>
              ) : expenseRule === "참가비" ? (
                <span>1인당 참가비는 <strong>{expenseDetail}</strong>입니다.</span>
              ) : (
                <span><strong>자율 진행:</strong> {expenseDetail}</span>
              )}
            </div>
          </div>
        </div>

        {/* 음식 포틀럭 섹션 */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center shrink-0">
              <Utensils className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">식단 및 음식 준비</h2>
              <p className="text-[11px] text-gray-500 mt-1">내가 먹고 싶은 음식을 직접 가져와서 나눠 먹어요!</p>
            </div>
          </div>

          {/* 음식 입력 폼 */}
          <div className="flex flex-col gap-2 mb-6">
            <div className="flex gap-2">
              <input 
                type="text" 
                value={newFood}
                onChange={e => setNewFood(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    handleAddFood();
                  }
                }}
                disabled={!currentUserParticipant || isAddingFood}
                className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none transition-all text-sm text-gray-900 disabled:opacity-50"
                placeholder={currentUserParticipant ? "예: 닭갈비, 새우, 타코 등" : "참석자만 입력할 수 있습니다"}
              />
              <button 
                onClick={handleAddFood}
                disabled={!currentUserParticipant || !newFood.trim() || isAddingFood}
                className="px-4 py-3 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-bold rounded-xl transition-all shadow-md shadow-orange-200 active:scale-95 flex items-center justify-center shrink-0"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            <label className="flex items-center gap-2 px-1 cursor-pointer w-fit group">
              <div className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${isTreat ? 'bg-orange-500 border-orange-500' : 'bg-white border-gray-300 group-hover:border-orange-400'}`}>
                {isTreat && <span className="text-white text-xs font-bold">✓</span>}
              </div>
              <input 
                type="checkbox" 
                checked={isTreat}
                onChange={e => setIsTreat(e.target.checked)}
                disabled={!currentUserParticipant}
                className="hidden"
              />
              <span className={`text-sm font-semibold ${isTreat ? 'text-orange-600' : 'text-gray-500'} ${!currentUserParticipant && 'opacity-50'}`}>이건 내가 온전히 쏠게! 💸 (N빵 제외)</span>
            </label>
          </div>

          {/* 음식 리스트 */}
          <div className="space-y-3">
            {foods.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 rounded-2xl border border-gray-200 border-dashed">
                <div className="text-3xl mb-2 opacity-50">🍽️</div>
                <p className="text-sm text-gray-400 font-medium">아직 등록된 메뉴가 없습니다.<br/>가장 먼저 먹고 싶은 메뉴를 등록해 보세요!</p>
              </div>
            ) : (
              foods.map(food => (
                <div key={food.id} className="flex items-center justify-between py-2 px-3 bg-white border border-gray-100 rounded-xl shadow-sm hover:border-orange-200 transition-colors">
                  <div className="flex items-center gap-3">
                    <UserAvatar name={food.broughtBy.avatarName} size="sm" />
                    <div className="flex flex-col">
                      <span className="font-bold text-gray-900 text-[15px]">{food.name}</span>
                      {food.isTreat && (
                        <span className="text-[10px] font-bold text-orange-600 bg-orange-50 border border-orange-200 px-1.5 py-0.5 rounded-md w-fit mt-0.5">내가 쏨! 💸</span>
                      )}
                    </div>
                  </div>
                  
                  {currentUserParticipant?.uid === food.broughtBy.uid && (
                    <button 
                      onClick={() => setFoodToDelete(food)}
                      className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                      title="메뉴 삭제"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* 장비 분배 체크리스트 섹션 */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center shrink-0">
              <Backpack className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">공용 장비 분배 체크리스트</h2>
              <p className="text-[11px] text-gray-500 mt-1">다같이 쓸 공용 장비를 누가 챙겨올지 역할을 분배해요!</p>
            </div>
          </div>

          {/* 장비 입력 폼 */}
          <div className="flex gap-2 mb-6">
            <input 
              type="text" 
              value={newEquipment}
              onChange={e => setNewEquipment(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  handleAddEquipment();
                }
              }}
              disabled={!currentUserParticipant || isAddingEquipment}
              className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 focus:bg-white outline-none transition-all text-sm text-gray-900 disabled:opacity-50"
              placeholder={currentUserParticipant ? "예: 대형 텐트, 화로대, 타프 등" : "참석자만 입력할 수 있습니다"}
            />
            <button 
              onClick={handleAddEquipment}
              disabled={!currentUserParticipant || !newEquipment.trim() || isAddingEquipment}
              className="px-4 py-3 bg-green-500 hover:bg-green-600 disabled:bg-green-300 text-white font-bold rounded-xl transition-all shadow-md shadow-green-200 active:scale-95 flex items-center justify-center shrink-0"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          {/* 장비 리스트 */}
          <div className="space-y-3">
            {equipments.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 rounded-2xl border border-gray-200 border-dashed">
                <div className="text-3xl mb-2 opacity-50">⛺️</div>
                <p className="text-sm text-gray-400 font-medium">아직 등록된 공용 장비가 없습니다.<br/>가장 먼저 챙길 공용 장비를 등록해 보세요!</p>
              </div>
            ) : (
              groupedEquipmentList.map((group) => {
                const isMe = group.participant.uid === currentUserParticipant?.uid;
                return (
                  <div key={group.participant.uid} className={`bg-white border ${isMe ? 'border-green-400 ring-2 ring-green-100' : 'border-gray-100'} rounded-xl overflow-hidden shadow-sm transition-all`}>
                    {/* 그룹 헤더 */}
                    <div className={`${isMe ? 'bg-green-50' : 'bg-gray-50/80'} px-3 py-2 flex items-center gap-2 border-b ${isMe ? 'border-green-100' : 'border-gray-100'}`}>
                      <UserAvatar name={group.participant.avatarName} size="xs" />
                      <span className={`font-bold ${isMe ? 'text-green-800' : 'text-gray-800'} text-[13px]`}>
                        {isMe ? `${group.participant.avatarName} (나)` : group.participant.avatarName}
                      </span>
                      <span className={`text-[11px] font-bold bg-white border ${isMe ? 'border-green-200 text-green-600' : 'border-gray-200 text-gray-500'} px-1.5 py-0.5 rounded-md ml-auto shadow-sm`}>
                        총 {group.items.length}개
                      </span>
                    </div>
                    {/* 장비 목록 (컴팩트 뷰) */}
                    <div className="p-1.5 space-y-0.5">
                      {group.items.map(eq => (
                        <div key={eq.id} className={`flex items-center justify-between py-1 px-2 ${isMe ? 'bg-green-50/30' : 'hover:bg-green-50/50'} rounded-lg transition-colors`}>
                          <span className={`text-[14px] ${isMe ? 'text-green-900 font-bold' : 'text-gray-700 font-medium'} flex items-center gap-2.5`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${isMe ? 'bg-green-500' : 'bg-green-400'}`}></span>
                            {eq.name}
                          </span>
                          
                          {isMe && (
                            <button 
                              onClick={() => setEquipmentToDelete(eq)}
                              className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                              title="장비 삭제"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 비용 N빵 정산 섹션 */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center shrink-0">
              <Receipt className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">비용 N빵 정산</h2>
              <p className="text-[11px] text-gray-500 mt-1">결제한 내역을 등록하면 자동으로 1인당 금액을 계산해줘요!</p>
            </div>
          </div>

          {/* 정산 요약 카드 */}
          <div className="bg-purple-50 rounded-2xl p-4 mb-6 border border-purple-100">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-bold text-purple-900">총 지출 금액</span>
              <span className="text-lg font-extrabold text-purple-700">{totalExpense.toLocaleString()}원</span>
            </div>
            <div className="flex justify-between items-center mb-4 pb-4 border-b border-purple-200/60">
              <span className="text-xs text-purple-700">1인당 부담금 ({totalParticipants}명)</span>
              <span className="text-sm font-bold text-purple-700">{perPersonExpense.toLocaleString()}원</span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-gray-800">나의 정산 결과</span>
              <div className="text-right">
                {mySettleAmount > 0 ? (
                  <span className="text-green-600 font-bold text-lg">받을 돈 {mySettleAmount.toLocaleString()}원</span>
                ) : mySettleAmount < 0 ? (
                  <span className="text-red-500 font-bold text-lg">낼 돈 {Math.abs(mySettleAmount).toLocaleString()}원</span>
                ) : (
                  <span className="text-gray-500 font-bold text-lg">정산 완료 (0원)</span>
                )}
                <p className="text-[10px] text-gray-500 mt-0.5">내가 결제한 총액: {myPaidAmount.toLocaleString()}원</p>
              </div>
            </div>
          </div>

          {/* 비용 입력 폼 */}
          <div className="flex flex-col gap-2 mb-6 bg-gray-50 p-3 rounded-2xl border border-gray-100">
            <input 
              type="text" 
              value={newExpenseName}
              onChange={e => setNewExpenseName(e.target.value)}
              disabled={isAddingExpense}
              className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none transition-all text-sm text-gray-900 disabled:opacity-50"
              placeholder="항목 (예: 캠핑장 예약금, 장작 등)"
            />
            <div className="flex gap-2">
              <div className="flex-1 flex items-center gap-1 bg-white border border-gray-200 rounded-xl px-1.5 py-1.5 focus-within:ring-2 focus-within:ring-purple-500 transition-all">
                <button 
                  onClick={() => handleAmountChange(-1000)}
                  disabled={isAddingExpense || Number(newExpenseAmount || 0) < 1000}
                  className="w-10 h-10 flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg shrink-0 disabled:opacity-50 active:scale-95"
                >
                  <Minus className="w-5 h-5" />
                </button>
                
                <input 
                  type="number" 
                  value={newExpenseAmount}
                  onChange={e => {
                    if (e.target.value === '') {
                      setNewExpenseAmount("");
                      return;
                    }
                    const val = parseInt(e.target.value, 10);
                    if (!isNaN(val) && val >= 0) {
                      setNewExpenseAmount(val.toString());
                    }
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                      handleAddExpense();
                    }
                  }}
                  disabled={isAddingExpense}
                  className="flex-1 w-full text-center outline-none text-[15px] font-bold text-gray-900 bg-transparent disabled:opacity-50 min-w-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none m-0"
                  placeholder="금액"
                />
                
                <button 
                  onClick={() => handleAmountChange(1000)}
                  disabled={isAddingExpense}
                  className="w-10 h-10 flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg shrink-0 disabled:opacity-50 active:scale-95"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              <button 
                onClick={handleAddExpense}
                disabled={!newExpenseName.trim() || !newExpenseAmount || isAddingExpense}
                className="px-5 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-300 text-white font-bold rounded-xl transition-all shadow-md shadow-purple-200 active:scale-95 whitespace-nowrap"
              >
                결제 등록 💳
              </button>
            </div>
          </div>

          {/* 비용 리스트 */}
          <div className="space-y-2">
            {expenses.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 rounded-2xl border border-gray-200 border-dashed">
                <div className="text-3xl mb-2 opacity-50">💸</div>
                <p className="text-sm text-gray-400 font-medium">아직 등록된 결제 내역이 없습니다.</p>
              </div>
            ) : (
              expenses.map(exp => (
                <div key={exp.id} className="flex items-center justify-between p-3 bg-white border border-gray-100 rounded-xl shadow-sm hover:border-purple-200 transition-colors">
                  <div className="flex items-center gap-3">
                    <UserAvatar name={exp.paidBy.avatarName} size="sm" />
                    <div>
                      <span className="font-bold text-gray-900 text-[14px] block mb-0.5">{exp.name}</span>
                      <span className="text-xs text-purple-600 font-bold">{exp.amount.toLocaleString()}원</span>
                    </div>
                  </div>
                  
                  {currentUserParticipant?.uid === exp.paidBy.uid && (
                    <button 
                      onClick={() => setExpenseToDelete(exp)}
                      className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                      title="내역 삭제"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
        
      </main>

      {/* 커스텀 메뉴 삭제 확인 모달 */}
      {foodToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white border border-gray-100 rounded-3xl p-6 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200 relative">
            <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mb-4">
              <Trash2 className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">메뉴 삭제</h3>
            <p className="text-sm text-gray-500 mb-6">
              정말 <strong>'{foodToDelete.name}'</strong> 메뉴를 삭제하시겠습니까?
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setFoodToDelete(null)}
                disabled={isDeletingFood}
                className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition-colors disabled:opacity-50"
              >
                취소
              </button>
              <button 
                onClick={executeRemoveFood}
                disabled={isDeletingFood}
                className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl transition-colors flex items-center justify-center disabled:opacity-50 shadow-md shadow-red-200"
              >
                {isDeletingFood ? "삭제 중..." : "삭제하기"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 커스텀 장비 삭제 확인 모달 */}
      {equipmentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white border border-gray-100 rounded-3xl p-6 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200 relative">
            <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mb-4">
              <Trash2 className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">장비 삭제</h3>
            <p className="text-sm text-gray-500 mb-6">
              정말 <strong>'{equipmentToDelete.name}'</strong>을(를) 장비 목록에서 삭제하시겠습니까?
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setEquipmentToDelete(null)}
                disabled={isDeletingEquipment}
                className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition-colors disabled:opacity-50"
              >
                취소
              </button>
              <button 
                onClick={executeRemoveEquipment}
                disabled={isDeletingEquipment}
                className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl transition-colors flex items-center justify-center disabled:opacity-50 shadow-md shadow-red-200"
              >
                {isDeletingEquipment ? "삭제 중..." : "삭제하기"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 커스텀 비용 삭제 확인 모달 */}
      {expenseToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white border border-gray-100 rounded-3xl p-6 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200 relative">
            <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mb-4">
              <Trash2 className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">결제 내역 삭제</h3>
            <p className="text-sm text-gray-500 mb-6">
              정말 <strong>'{expenseToDelete.name}'</strong> 내역을 삭제하시겠습니까?
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setExpenseToDelete(null)}
                disabled={isDeletingExpense}
                className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition-colors disabled:opacity-50"
              >
                취소
              </button>
              <button 
                onClick={executeRemoveExpense}
                disabled={isDeletingExpense}
                className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl transition-colors flex items-center justify-center disabled:opacity-50 shadow-md shadow-red-200"
              >
                {isDeletingExpense ? "삭제 중..." : "삭제하기"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 일정 수정 모달 (호스트 전용) */}
      {isEditingSchedule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white border border-gray-100 rounded-3xl p-6 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200 relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">일정 정보 수정</h3>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">모임 이름</label>
                <input 
                  type="text" 
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm text-gray-900"
                />
              </div>

              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-sm font-bold text-gray-700 mb-1">모임 장소</label>
                  <input 
                    type="text" 
                    value={editPlace}
                    onChange={e => setEditPlace(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm text-gray-900"
                  />
                </div>
                <div className="w-1/3">
                  <label className="block text-sm font-bold text-gray-700 mb-1">사이트명</label>
                  <input 
                    type="text" 
                    value={editSiteName}
                    onChange={e => setEditSiteName(e.target.value)}
                    maxLength={10}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm text-gray-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">모임 유형</label>
                  <select 
                    value={editTripType}
                    onChange={e => setEditTripType(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm text-gray-900"
                  >
                    <option value="당일치기">당일치기</option>
                    <option value="1박 2일">1박 2일</option>
                    <option value="2박 3일">2박 3일</option>
                    <option value="장기 캠핑">장기 캠핑</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">입실 시간</label>
                  <select 
                    value={editCheckInTime}
                    onChange={e => setEditCheckInTime(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm text-gray-900"
                  >
                    <option value="오후 12시">오후 12시</option>
                    <option value="오후 1시">오후 1시</option>
                    <option value="오후 2시">오후 2시</option>
                    <option value="오후 3시">오후 3시</option>
                    <option value="오후 4시">오후 4시</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">비용 룰</label>
                <div className="grid grid-cols-3 gap-2">
                  {["엔빵", "참가비", "자율"].map(rule => (
                    <button
                      key={rule}
                      onClick={() => setEditExpenseRule(rule)}
                      className={`py-3 rounded-xl text-sm font-bold transition-all ${editExpenseRule === rule ? 'bg-blue-500 text-white shadow-md' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                    >
                      {rule}
                    </button>
                  ))}
                </div>
              </div>

              {editExpenseRule !== "엔빵" && (
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">상세 내용</label>
                  <input 
                    type="text" 
                    value={editExpenseDetail}
                    onChange={e => setEditExpenseDetail(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm text-gray-900"
                    placeholder={editExpenseRule === "참가비" ? "예: 30,000원" : "예: 각자 지참"}
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-8">
              <button 
                onClick={() => setIsEditingSchedule(false)}
                className="flex-1 py-3.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition-colors"
              >
                취소
              </button>
              <button 
                onClick={executeEditSchedule}
                disabled={!editTitle.trim()}
                className="flex-1 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors disabled:opacity-50 shadow-md shadow-blue-200"
              >
                저장하기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
