"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, User, Phone, BookOpen, Search, X, Trash2, MessageCircle } from "lucide-react";

interface Student {
  id: string;
  name: string;
  gender: "남" | "여";
  contact: string;
  parentContact: string;
  ageGroup: string;
  notes: string;
}

export default function StudentsPage() {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const [formData, setFormData] = useState<{
    name: string;
    gender: "남" | "여";
    contact: string;
    parentContact: string;
    ageGroup: string;
    notes: string;
  }>({
    name: "",
    gender: "여",
    contact: "010-",
    parentContact: "",
    ageGroup: "10대",
    notes: ""
  });
  const [showParentContact, setShowParentContact] = useState(false);

  // 초기 데이터 불러오기 (로컬 스토리지 활용)
  useEffect(() => {
    const saved = localStorage.getItem("musicStudents");
    if (saved) {
      setStudents(JSON.parse(saved));
    } else {
      // 샘플 데이터
      const sampleData: Student[] = [
        { id: "1", name: "김지민", gender: "여", contact: "010-1234-5678", parentContact: "010-9876-5432", ageGroup: "10대", notes: "피아노 체르니 30번 진행중. 손가락 번호 주의할 것." },
        { id: "2", name: "이도현", gender: "남", contact: "010-2345-6789", parentContact: "", ageGroup: "20대", notes: "화성학 기초반. 코드 반주 위주로 레슨 원함." }
      ];
      setStudents(sampleData);
      localStorage.setItem("musicStudents", JSON.stringify(sampleData));
    }
  }, []);

  // 연락처 자동 포맷팅 함수 (010-XXXX-XXXX)
  const handlePhoneChange = (value: string, field: "contact" | "parentContact") => {
    // 드래그해서 모두 지웠을 경우
    if (value === "") {
      setFormData({ ...formData, [field]: "" });
      return;
    }

    // 숫자만 추출
    let numbers = value.replace(/[^0-9]/g, "");

    // 무조건 010으로 시작하도록 강제
    if (numbers.length < 3) {
      numbers = "010";
    } else if (!numbers.startsWith("010")) {
      // 010이 아닌 다른 숫자를 쳤을 때 010 뒤에 붙도록
      numbers = "010" + numbers;
    }

    // 포맷팅 (010-1234-5678)
    let formatted = "010-";
    if (numbers.length > 3) {
      formatted += numbers.substring(3, 7);
    }
    if (numbers.length > 7) {
      formatted += "-" + numbers.substring(7, 11);
    }

    setFormData({ ...formData, [field]: formatted });
  };

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.contact) {
      alert("이름, 연락처는 필수 항목입니다.");
      return;
    }

    if (editingId) {
      const updatedStudents = students.map(s => 
        s.id === editingId ? { ...s, ...formData } : s
      );
      setStudents(updatedStudents);
      localStorage.setItem("musicStudents", JSON.stringify(updatedStudents));
    } else {
      const newStudent: Student = {
        id: Date.now().toString(),
        ...formData
      };
      const updatedStudents = [...students, newStudent];
      setStudents(updatedStudents);
      localStorage.setItem("musicStudents", JSON.stringify(updatedStudents));
    }
    
    setIsModalOpen(false);
    setShowParentContact(false);
    setEditingId(null);
    setFormData({ name: "", gender: "여", contact: "010-", parentContact: "", ageGroup: "10대", notes: "" });
  };

  const filteredStudents = students.filter(s => 
    s.name.includes(searchTerm) || s.contact.includes(searchTerm)
  );

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white px-4 py-4 flex items-center justify-between shadow-sm sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push("/music/main")} className="p-2 -ml-2 rounded-full hover:bg-gray-100 transition-colors">
            <ArrowLeft className="w-6 h-6 text-gray-700" />
          </button>
          <h1 className="text-xl font-bold text-gray-900">레슨생 관리</h1>
        </div>
      </header>

      <main className="flex-1 p-4 max-w-5xl mx-auto w-full space-y-6">
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input 
            type="text" 
            placeholder="이름 또는 연락처로 검색" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3.5 bg-white rounded-2xl border-none shadow-sm focus:ring-2 focus:ring-purple-500 outline-none"
          />
        </div>

        {/* Student List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-sm font-bold text-gray-500">전체 수강생 ({filteredStudents.length}명)</h2>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center text-gray-500 shadow-sm">
              등록된 수강생이 없습니다.
            </div>
          ) : (
            filteredStudents.map((student) => (
              <div key={student.id} className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 flex flex-col gap-4 hover:border-purple-200 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center font-bold text-lg">
                      {student.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                        {student.name}
                        <span className={`text-xs px-2 py-0.5 rounded-full ${student.gender === '여' ? 'bg-pink-100 text-pink-600' : 'bg-blue-100 text-blue-600'}`}>
                          {student.gender}
                        </span>
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                          {student.ageGroup}
                        </span>
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        <p className="text-sm font-medium text-gray-600 tracking-wide">
                          {student.contact}
                        </p>
                        <div className="flex gap-1">
                          <a 
                            href={`tel:${student.contact.replace(/-/g, '')}`}
                            onClick={(e) => e.stopPropagation()}
                            className="p-1.5 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors"
                            title="전화걸기"
                          >
                            <Phone className="w-3.5 h-3.5 fill-current" />
                          </a>
                          <a 
                            href={`sms:${student.contact.replace(/-/g, '')}`}
                            onClick={(e) => e.stopPropagation()}
                            className="p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                            title="문자보내기"
                          >
                            <MessageCircle className="w-3.5 h-3.5 fill-current" />
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 items-center">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation(); // 이벤트 버블링 방지
                        setStudentToDelete(student);
                      }}
                      className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                      title="삭제"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => setSelectedStudent(student)}
                      className="px-4 py-2 text-xs font-semibold text-purple-600 bg-purple-50 rounded-xl hover:bg-purple-100 transition-colors"
                    >
                      상세보기
                    </button>
                  </div>
                </div>
                
                {(student.parentContact || student.notes) && (
                  <div className="bg-gray-50 rounded-2xl p-4 text-sm space-y-2">
                    {student.parentContact && (
                      <div className="flex items-start gap-2 text-gray-600">
                        <User className="w-4 h-4 mt-0.5 text-gray-400 shrink-0" />
                        <p><span className="font-semibold mr-1">부모님:</span>{student.parentContact}</p>
                      </div>
                    )}
                    {student.notes && (
                      <div className="flex items-start gap-2 text-gray-600">
                        <BookOpen className="w-4 h-4 mt-0.5 text-purple-400 shrink-0" />
                        <p><span className="font-semibold text-purple-700 mr-1">강사메모:</span>{student.notes}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </main>

      {/* Floating Action Button (Add Student) */}
      <button
        onClick={() => {
          setEditingId(null);
          setFormData({ name: "", gender: "여", contact: "010-", parentContact: "", ageGroup: "10대", notes: "" });
          setShowParentContact(false);
          setIsModalOpen(true);
        }}
        className="fixed bottom-6 right-6 bg-purple-600 text-white w-14 h-14 rounded-full flex items-center justify-center shadow-lg shadow-purple-300 hover:bg-purple-700 hover:scale-105 transition-all z-40 group"
        aria-label="수강생 추가"
      >
        <Plus className="w-7 h-7 group-hover:rotate-90 transition-transform" />
      </button>

      {/* Add Student Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl max-h-[90vh] overflow-y-auto animate-in slide-in-from-bottom-full sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-300">
            <div className="sticky top-0 bg-white p-4 border-b flex justify-between items-center z-10 rounded-t-3xl sm:rounded-t-3xl">
              <h2 className="text-xl font-bold text-gray-900">{editingId ? "수강생 정보 수정" : "새 수강생 등록"}</h2>
              <button 
                onClick={() => {
                  setIsModalOpen(false);
                  setShowParentContact(false);
                  setEditingId(null);
                  setFormData({ name: "", gender: "여", contact: "010-", parentContact: "", ageGroup: "10대", notes: "" });
                }} 
                className="p-2 bg-gray-100 rounded-full text-gray-500 hover:bg-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleAddStudent} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">이름 *</label>
                <input 
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-gray-50 focus:bg-white transition-colors"
                  placeholder="수강생 이름"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">성별 *</label>
                <div className="flex gap-3">
                  <button
                    type="button"
                    id="gender-female"
                    onClick={() => setFormData({...formData, gender: "여"})}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowRight") {
                        e.preventDefault();
                        setFormData({...formData, gender: "남"});
                        document.getElementById("gender-male")?.focus();
                      }
                    }}
                    className={`flex-1 py-3 rounded-xl border font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-pink-500 focus:ring-offset-1 ${formData.gender === "여" ? "bg-pink-50 border-pink-200 text-pink-600" : "bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100"}`}
                  >
                    여성
                  </button>
                  <button
                    type="button"
                    id="gender-male"
                    onClick={() => setFormData({...formData, gender: "남"})}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowLeft") {
                        e.preventDefault();
                        setFormData({...formData, gender: "여"});
                        document.getElementById("gender-female")?.focus();
                      }
                    }}
                    className={`flex-1 py-3 rounded-xl border font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 ${formData.gender === "남" ? "bg-blue-50 border-blue-200 text-blue-600" : "bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100"}`}
                  >
                    남성
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">연령대 *</label>
                <select
                  value={formData.ageGroup}
                  onChange={e => setFormData({...formData, ageGroup: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-gray-50 focus:bg-white transition-colors"
                >
                  <option value="10대 이하">10대 이하</option>
                  <option value="10대">10대</option>
                  <option value="20대">20대</option>
                  <option value="30대">30대</option>
                  <option value="40대">40대</option>
                  <option value="50대 이상">50대 이상</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">연락처 *</label>
                <input 
                  type="tel" 
                  value={formData.contact}
                  onChange={e => handlePhoneChange(e.target.value, "contact")}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-gray-50 focus:bg-white transition-colors"
                  placeholder="010-0000-0000"
                  maxLength={13}
                  required
                />
              </div>

              {!showParentContact ? (
                <button
                  type="button"
                  onClick={() => {
                    setShowParentContact(true);
                    setFormData({...formData, parentContact: "010-"});
                  }}
                  className="flex items-center text-sm font-medium text-purple-600 hover:text-purple-700 mt-2"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  부모님 연락처 추가
                </button>
              ) : (
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5 flex justify-between">
                    <span>부모님 연락처 <span className="text-xs font-normal text-gray-400 ml-1">(선택)</span></span>
                    <button 
                      type="button" 
                      onClick={() => {
                        setShowParentContact(false);
                        setFormData({...formData, parentContact: ""});
                      }}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </label>
                  <input 
                    type="tel" 
                    value={formData.parentContact}
                    onChange={e => handlePhoneChange(e.target.value, "parentContact")}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-gray-50 focus:bg-white transition-colors"
                    placeholder="010-0000-0000"
                    maxLength={13}
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">강사 전용 메모 <span className="text-xs font-normal text-purple-400 ml-1">(학생에게 보이지 않음)</span></label>
                <textarea 
                  value={formData.notes}
                  onChange={e => setFormData({...formData, notes: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-purple-50 focus:bg-white transition-colors min-h-[100px] resize-y"
                  placeholder="수강생의 특이사항이나 진도 메모를 작성하세요."
                />
              </div>

              <div className="pt-4 pb-6 sm:pb-0">
                <button
                  type="submit"
                  className="w-full bg-purple-600 text-white font-bold py-4 rounded-xl hover:bg-purple-700 active:bg-purple-800 transition-colors shadow-lg shadow-purple-200"
                >
                  {editingId ? "수정 완료" : "수강생 등록하기"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Detail Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="bg-purple-600 p-6 flex flex-col items-center relative text-white">
              <button 
                onClick={() => setSelectedStudent(null)} 
                className="absolute top-4 right-4 p-2 bg-white/20 rounded-full hover:bg-white/30 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center text-purple-600 text-3xl font-bold shadow-md mb-3">
                {selectedStudent.name.charAt(0)}
              </div>
              <h2 className="text-2xl font-bold flex items-center gap-2">
                {selectedStudent.name}
                <span className={`text-xs px-2 py-0.5 rounded-full bg-white/20`}>
                  {selectedStudent.gender}
                </span>
              </h2>
              <p className="text-purple-100 mt-1 font-medium">{selectedStudent.ageGroup}</p>
            </div>
            
            <div className="p-6 space-y-5">
              <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">학생 연락처</h3>
                <div className="flex items-center justify-between">
                  <p className="text-gray-900 font-bold text-lg tracking-wide">
                    {selectedStudent.contact}
                  </p>
                  <div className="flex gap-2">
                    <a 
                      href={`tel:${selectedStudent.contact.replace(/-/g, '')}`}
                      className="w-10 h-10 bg-green-50 text-green-600 rounded-full flex items-center justify-center hover:bg-green-100 transition-colors shadow-sm"
                      title="전화걸기"
                    >
                      <Phone className="w-4 h-4 fill-current" />
                    </a>
                    <a 
                      href={`sms:${selectedStudent.contact.replace(/-/g, '')}`}
                      className="w-10 h-10 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center hover:bg-blue-100 transition-colors shadow-sm"
                      title="문자보내기"
                    >
                      <MessageCircle className="w-4 h-4 fill-current" />
                    </a>
                  </div>
                </div>
              </div>

              {selectedStudent.parentContact && (
                <div>
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">부모님 연락처</h3>
                  <div className="flex items-center justify-between">
                    <p className="text-gray-900 font-bold text-lg tracking-wide">
                      {selectedStudent.parentContact}
                    </p>
                    <div className="flex gap-2">
                      <a 
                        href={`tel:${selectedStudent.parentContact.replace(/-/g, '')}`}
                        className="w-10 h-10 bg-green-50 text-green-600 rounded-full flex items-center justify-center hover:bg-green-100 transition-colors shadow-sm"
                        title="전화걸기"
                      >
                        <Phone className="w-4 h-4 fill-current" />
                      </a>
                      <a 
                        href={`sms:${selectedStudent.parentContact.replace(/-/g, '')}`}
                        className="w-10 h-10 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center hover:bg-blue-100 transition-colors shadow-sm"
                        title="문자보내기"
                      >
                        <MessageCircle className="w-4 h-4 fill-current" />
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {selectedStudent.notes && (
                <div>
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">강사 전용 메모</h3>
                  <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-700 leading-relaxed border border-gray-100">
                    {selectedStudent.notes}
                  </div>
                </div>
              )}

              <div className="pt-4 flex gap-3">
                <button 
                  onClick={() => {
                    setFormData({
                      name: selectedStudent.name,
                      gender: selectedStudent.gender,
                      contact: selectedStudent.contact,
                      parentContact: selectedStudent.parentContact || "",
                      ageGroup: selectedStudent.ageGroup,
                      notes: selectedStudent.notes || ""
                    });
                    setEditingId(selectedStudent.id);
                    setShowParentContact(!!selectedStudent.parentContact);
                    setIsModalOpen(true);
                    setSelectedStudent(null);
                  }}
                  className="flex-1 py-3 bg-purple-50 text-purple-600 font-semibold rounded-xl hover:bg-purple-100 transition-colors"
                >
                  수정하기
                </button>
                <button 
                  onClick={() => setSelectedStudent(null)}
                  className="flex-1 py-3 bg-gray-100 text-gray-700 font-semibold rounded-xl hover:bg-gray-200 transition-colors"
                >
                  닫기
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 커스텀 수강생 삭제 확인 모달 */}
      {studentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white border border-gray-100 rounded-3xl p-6 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mb-4">
              <Trash2 className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">수강생 삭제</h3>
            <p className="text-sm text-gray-500 mb-6">
              정말 <strong>{studentToDelete.name}</strong> 수강생을 삭제하시겠습니까?<br/>
              연락처 및 메모 등 모든 정보가 삭제되며 복구할 수 없습니다.
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setStudentToDelete(null)}
                className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition-colors"
              >
                취소
              </button>
              <button 
                onClick={() => {
                  const newStudents = students.filter(s => s.id !== studentToDelete.id);
                  setStudents(newStudents);
                  localStorage.setItem("musicStudents", JSON.stringify(newStudents));
                  if (selectedStudent?.id === studentToDelete.id) {
                    setSelectedStudent(null);
                  }
                  setStudentToDelete(null);
                }}
                className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl transition-colors flex items-center justify-center shadow-md shadow-red-200"
              >
                삭제하기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
